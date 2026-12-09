// External game-art references. No human screenshot is ever treated as public art.
// Cloudflare Images does the compositing; a reference is admitted only after both
// CDN layers were fetched, transformed, decoded, hashed and stored in R2.
const NODE_ART_MANIFEST="catalogue/node-art-source-manifest-v2.json";
const NODE_ART_BANK="catalogue/node-art-bank-v2.json";
const NODE_ART_PREFIX="catalogue/node-art-descriptors-v2/";
const NODE_ART_IMAGE_PREFIX="catalogue/node-art-composites-v2/";
const NODE_ART_KINDS=["event","merchant","trainer","location"];
const NODE_ART_ID=/^bazaar:(event|merchant|trainer|location):([a-z0-9][a-z0-9-]{1,63})$/;
const NODE_ART_URL=/^https:\/\/s\.bazaardb\.gg\/v1\/z20\.0\/([a-f0-9]{40})(?:_p)?@256\.webp\?v=8$/;
function nodeArtLocator(id){
 const match=NODE_ART_ID.exec(id||"");
 if(!match)return null;
 return {kind:match[1],slug:match[2],key:NODE_ART_PREFIX+match[1]+"/"+match[2]+".json",
 image_key:NODE_ART_IMAGE_PREFIX+match[1]+"/"+match[2]+".png"};
}
function nodeArtSourceOk(row){
 const loc=nodeArtLocator(row?.entity_id);
 if(!loc||row.kind!==loc.kind||typeof row.name!=="string"||row.name.length<2||
    typeof row.asset_hash!=="string")return false;
 const bg=NODE_ART_URL.exec(row.background_url||"");
 const fg=NODE_ART_URL.exec(row.foreground_url||"");
 return !!(bg&&fg&&bg[1]===row.asset_hash&&fg[1]===row.asset_hash&&
   !row.background_url.includes("_p@")&&row.foreground_url.includes("_p@"));
}
async function nodeArtFetch(url){
 if(!NODE_ART_URL.test(url))throw Error("Non-allowlisted artwork URL");
 const response=await fetch(url,{redirect:"manual",signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw Error("Artwork CDN returned HTTP "+response.status);
 const declared=Number(response.headers.get("content-length")||0);
 if(declared>1500000)throw Error("Artwork source exceeds 1.5 MB");
 const data=await response.arrayBuffer();
 if(data.byteLength<64||data.byteLength>1500000)throw Error("Artwork bytes not valid");
 return data;
}
function nodeArtRgb32(rgb,w,h){
 if(w!==128||h!==128||rgb.length!==128*128*3)throw Error("Unexpected normalized art dimensions");
 const output=new Uint8Array(3072);
 for(let y=0;y<32;y++)for(let x=0;x<32;x++){
  let sr=0,sg=0,sb=0;
  for(let yy=0;yy<4;yy++)for(let xx=0;xx<4;xx++){
   const j=((y*4+yy)*128+x*4+xx)*3;
   sr+=rgb[j];sg+=rgb[j+1];sb+=rgb[j+2];
  }
  const i=(y*32+x)*3;
  output[i]=Math.round(sr/16);output[i+1]=Math.round(sg/16);output[i+2]=Math.round(sb/16);
 }
 return output;
}
async function ingestNodeArt(env,id){
 const loc=nodeArtLocator(id);
 if(!loc)throw Error("Invalid canonical art entity ID");
 const manifest=await getJSON(env,NODE_ART_MANIFEST);
 if(manifest?.kind!=="bazaar_node_art_source_manifest_v2"||!Array.isArray(manifest.records))throw Error("Node art source manifest unavailable");
 const row=manifest.records.find(x=>x.entity_id===id);
 if(!nodeArtSourceOk(row))throw Error("Node artwork source missing or invalid: "+id);
 const previous=await getJSON(env,loc.key);
 if(previous?.source_asset_hash===row.asset_hash&&previous?.rgb32&&await env.BENCHMARK_R2.head(loc.image_key))
   return {status:"already_ingested",entity_id:id};
 const [bg,fg]=await Promise.all([nodeArtFetch(row.background_url),nodeArtFetch(row.foreground_url)]);
 const output=await env.IMAGES.input(new Blob([bg],{type:"image/webp"}).stream())
  .draw(env.IMAGES.input(new Blob([fg],{type:"image/webp"}).stream()),{left:0,top:0})
  .transform({width:128,height:128,fit:"squeeze"})
  .output({format:"image/png"});
 const image=await output.response().arrayBuffer();
 const pixels=await parsePNG(image);
 const rgb32=nodeArtRgb32(pixels.rgb,pixels.width,pixels.height);
 const checksum=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",image)),
   x=>x.toString(16).padStart(2,"0")).join("");
 await env.BENCHMARK_R2.put(loc.image_key,image,{
  httpMetadata:{contentType:"image/png"},
  customMetadata:{entity_id:id,source_asset_hash:row.asset_hash,origin:"public_bazaardb_game_art"}});
 const descriptor={schema_version:2,kind:"bazaar_node_external_game_art_v2",
  entity_id:id,name:row.name,node_kind:row.kind,
  reference_id:"public-art-"+row.asset_hash,reference_kind:"source_game_art_composited",
  source_page:row.source_page,background_url:row.background_url,foreground_url:row.foreground_url,
  source_asset_hash:row.asset_hash,composite_sha256:checksum,
  composite_image_key:loc.image_key,composite_width:128,composite_height:128,
  rgb32:b64(rgb32),grounded_in:"independent_external_game_art_not_user_screenshot",
  source_screenshot_sha256:null,created_at:new Date().toISOString()};
 await putJSON(env,loc.key,descriptor);
 return {status:"ingested",entity_id:id,composite_sha256:checksum,png_bytes:image.byteLength};
}
const NODE_ART_SHARDS=16;
const NODE_ART_SHARD_ROOT="catalogue/node-art-final-shards-v2/";
const nodeArtShardKey=i=>NODE_ART_SHARD_ROOT+String(i).padStart(2,"0")+".json";
function nodeArtAmbiguitySet(manifest){
 const groups=new Map();
 for(const row of manifest.records||[]){
  if(!nodeArtSourceOk(row))continue;
  const ids=groups.get(row.asset_hash)||new Set();
  ids.add(row.entity_id);groups.set(row.asset_hash,ids);
 }
 const exclusions=new Set();
 for(const ids of groups.values())if(ids.size>1)for(const id of ids)exclusions.add(id);
 return exclusions;
}
async function finalizeNodeArtShard(env,index){
 if(!Number.isInteger(index)||index<0||index>=NODE_ART_SHARDS)throw Error("Invalid bounded art shard");
 const manifest=await getJSON(env,NODE_ART_MANIFEST);
 if(manifest?.kind!=="bazaar_node_art_source_manifest_v2"||!Array.isArray(manifest.records))
   throw Error("Node art source manifest unavailable");
 const rows=[],missing=[],excluded_shared_art=[];
 const nondiscriminative=nodeArtAmbiguitySet(manifest);
 for(let i=index;i<manifest.records.length;i+=NODE_ART_SHARDS){
  const record=manifest.records[i],loc=nodeArtLocator(record.entity_id);
  if(nondiscriminative.has(record.entity_id)){excluded_shared_art.push(record.entity_id);continue}
  if(!loc||!nodeArtSourceOk(record)){missing.push(record.entity_id||"invalid");continue}
  const row=await getJSON(env,loc.key);
  if(row?.kind!=="bazaar_node_external_game_art_v2"||
     row.entity_id!==record.entity_id||row.node_kind!==record.kind||
     row.source_asset_hash!==record.asset_hash||unb64(row.rgb32||"").length!==3072||
     !await env.BENCHMARK_R2.head(loc.image_key)){
     missing.push(record.entity_id);continue;
  }
  rows.push({entity_id:row.entity_id,name:row.name,kind:row.node_kind,
    reference_id:row.reference_id,reference_kind:row.reference_kind,rgb32:row.rgb32,
    composite_sha256:row.composite_sha256,composite_image_key:loc.image_key,
    source_page:row.source_page,source_asset_hash:row.source_asset_hash});
 }
 const doc={schema_version:2,kind:"bazaar_node_external_art_bank_shard_v2",
   shard:index,source_manifest_count:manifest.records.length,reference_count:rows.length,
   missing,excluded_shared_art,rows,generated_at:new Date().toISOString()};
 await putJSON(env,nodeArtShardKey(index),doc);
 return {status:"shard_finalized",shard:index,refs:rows.length,missing:missing.length};
}
async function finalizeNodeArtBank(env){
 const manifest=await getJSON(env,NODE_ART_MANIFEST);
 if(manifest?.kind!=="bazaar_node_art_source_manifest_v2"||!Array.isArray(manifest.records))
   throw Error("Node art source manifest unavailable");
 // Sixteen compact R2 reads rather than hundreds in a single Free Worker request.
 const shards=await Promise.all(Array.from({length:NODE_ART_SHARDS},(_,i)=>
   getJSON(env,nodeArtShardKey(i))));
 if(shards.some((s,i)=>s?.kind!=="bazaar_node_external_art_bank_shard_v2"||
   s.shard!==i||s.source_manifest_count!==manifest.records.length))
   throw Error("One or more validated node art shards are missing; cannot publish bank");
 const all=shards.flatMap(x=>x.rows||[]);
 const byId=new Map(all.map(x=>[x.entity_id,x]));
 if(byId.size!==all.length)throw Error("Duplicate identity across bank shards");
 const rows=[...byId.values()].sort((a,b)=>a.entity_id.localeCompare(b.entity_id));
 const nondiscriminative=nodeArtAmbiguitySet(manifest);
 const excluded_shared_art_ids=[...nondiscriminative].sort();
 const missing=manifest.records.filter(x=>!nondiscriminative.has(x.entity_id)&&!byId.has(x.entity_id)).map(x=>x.entity_id);
 const bank={schema_version:2,kind:"bazaar_node_external_art_bank_v2",
  created_at:new Date().toISOString(),source_manifest:NODE_ART_MANIFEST,
  reference_count:rows.length,source_manifest_count:manifest.records.length,
  shard_count:NODE_ART_SHARDS,missing_references:missing,
  excluded_shared_art_ids,excluded_shared_art_count:excluded_shared_art_ids.length,
  eligible_visual_identity_count:manifest.records.length-excluded_shared_art_ids.length,
  counts:Object.fromEntries(NODE_ART_KINDS.map(k=>[k,rows.filter(x=>x.kind===k).length])),
  provenance:"independent_public_game_art_not_human_screenshot",rows};
 await putJSON(env,NODE_ART_BANK,bank);
 return {status:"finalized",references:rows.length,missing:missing.length,excluded_shared_art:excluded_shared_art_ids.length,counts:bank.counts};
}
async function readNodeArtBank(env){
 const bank=await getJSON(env,NODE_ART_BANK);
 if(bank?.kind!=="bazaar_node_external_art_bank_v2"||!Array.isArray(bank.rows))
   return {refs:[],count:0,warning:"external_node_art_bank_not_ready"};
 const refs=[];
 for(const row of bank.rows){
  if(!nodeArtLocator(row?.entity_id)||row.entity_id.split(":")[1]!==row.kind)continue;
  const rgb=unb64(row.rgb32||"");if(rgb.length!==3072)continue;
  refs.push({entity_id:row.entity_id,name:row.name,kind:row.kind,
    reference_id:row.reference_id,reference_kind:"source_game_art_composited",
    source_sha256:row.composite_sha256,rgb});
 }
 return {refs,count:refs.length,source_manifest_count:bank.source_manifest_count,
  missing:bank.missing_references?.length||0,
  excluded_shared_art_count:bank.excluded_shared_art_count||0};
}
