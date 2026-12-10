// Provenance-preserving The Dragons patch-20.3 artwork ingestion.
// Cloudflare Images performs all image processing on the server.
// Never promote same-name merchant package variants to independent visual IDs.
// This administrative importer requires IMPORT_ADMIN_SECRET and is not a public Lab route.
const SOURCE="catalogue/the-dragons-patch203-source-v1.json";
const PREFIX="catalogue/the-dragons-patch203-descriptors-v1/";
const BANK="catalogue/the-dragons-patch203-art-bank-v1.json";
const canon=/^bazaar:(item|skill):[a-z0-9][a-z0-9-]*$/;
const normalize=s=>String(s||"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const enc=b=>{let s="";for(let i=0;i<b.length;i+=4096)s+=String.fromCharCode(...b.subarray(i,i+4096));return btoa(s)};
const hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,"0")).join("");
async function read(env,k){const x=await env.BENCHMARK_R2.get(k);return x?await x.json():null}
async function write(env,k,x){await env.BENCHMARK_R2.put(k,JSON.stringify(x),{httpMetadata:{contentType:"application/json"}})}
function validRecord(row,kind){
 return row?.entity_type===kind&&canon.test(row.canonical_entity_id)&&
  row.canonical_entity_id==="bazaar:"+kind+":"+normalize(row.name)&&
  /^[a-z0-9]{20,40}$/.test(row.source_card_id||"")&&
  /^[a-f0-9]{40}$/.test(row.art_hash||"")&&
  row.art_url==="https://s.bazaardb.gg/v1/z20.0/"+row.art_hash+"@256.webp?v=8"&&
  row.source_page==="https://bazaardb.gg/card/"+row.source_card_id;
}
function imageQuality(rgb){
 let mean=0,second=0;
 for(const v of rgb){mean+=v;second+=v*v}
 mean/=rgb.length;const stddev=Math.sqrt(Math.max(0,second/rgb.length-mean*mean));
 return {mean:Number(mean.toFixed(3)),stddev:Number(stddev.toFixed(3)),
   usable:stddev>=5};
}
async function parsePNG(arrayBuffer){
 const b=new Uint8Array(arrayBuffer),sig=[137,80,78,71,13,10,26,10];
 if(b.length<40||sig.some((v,i)=>b[i]!==v))throw Error("invalid PNG image");
 const u32=i=>((b[i]<<24)|(b[i+1]<<16)|(b[i+2]<<8)|b[i+3])>>>0;
 let off=8,w=0,h=0,depth=0,type=0,interlace=0,parts=[];
 while(off+12<=b.length){
  const len=u32(off);off+=4;const name=String.fromCharCode(...b.subarray(off,off+4));off+=4;
  if(off+len+4>b.length)throw Error("truncated PNG");
  if(name==="IHDR"){w=u32(off);h=u32(off+4);depth=b[off+8];type=b[off+9];interlace=b[off+12]}
  if(name==="IDAT")parts.push(b.subarray(off,off+len));
  off+=len+4;if(name==="IEND")break;
 }
 const nch={0:1,2:3,4:2,6:4}[type];
 if(!nch||depth!==8||interlace!==0||w<8||w>2048||h<8||h>2048)throw Error("unsupported PNG format");
 const n=parts.reduce((v,p)=>v+p.length,0),compressed=new Uint8Array(n);let at=0;
 for(const p of parts){compressed.set(p,at);at+=p.length}
 const raw=new Uint8Array(await new Response(new Blob([compressed]).stream()
    .pipeThrough(new DecompressionStream("deflate"))).arrayBuffer());
 const stride=w*nch,data=new Uint8Array(h*stride);
 const paeth=(a,b,c)=>{const p=a+b-c,da=Math.abs(p-a),db=Math.abs(p-b),dc=Math.abs(p-c);return da<=db&&da<=dc?a:db<=dc?b:c};
 let ix=0;
 for(let y=0;y<h;y++){
  const filter=raw[ix++],row=y*stride;
  for(let x=0;x<stride;x++){
   const a=x>=nch?data[row+x-nch]:0,
     b=y?data[row-stride+x]:0,
     c=y&&x>=nch?data[row-stride+x-nch]:0;
   const f=filter===0?0:filter===1?a:filter===2?b:filter===3?Math.floor((a+b)/2):filter===4?paeth(a,b,c):null;
   if(f===null)throw Error("PNG unsupported scanline filter");
   data[row+x]=(raw[ix++]+f)&255;
  }
 }
 const rgb=new Uint8Array(w*h*3);
 for(let i=0;i<w*h;i++){
  const t=i*nch,k=i*3,alpha=(type===6?data[t+3]:type===4?data[t+1]:255)/255;
  if(type===2||type===6){for(let j=0;j<3;j++)rgb[k+j]=Math.round(data[t+j]*alpha)}
  else{for(let j=0;j<3;j++)rgb[k+j]=Math.round(data[t]*alpha)}
 }
 return {width:w,height:h,rgb};
}
async function importBatch(env,kind,offset,count){
 const manifest=await read(env,SOURCE);
 if(!manifest||manifest.kind!=="bazaar_dragons_patch203_external_corpus_v1"||
    manifest.counts.item_source_records!==180||manifest.counts.skill_source_records!==155)
   throw Error("Verified patch-20.3 source manifest absent or incomplete");
 const all=kind==="item"?manifest.items:manifest.skills;
 if(!["item","skill"].includes(kind)||!Number.isInteger(offset)||!Number.isInteger(count)||
    offset<0||offset>=all.length||count<1||count>12)throw Error("Invalid bounded import request");
 const status={kind,offset,count,imported:[],already_present:[],failures:[]};
 for(const row of all.slice(offset,offset+count)){
  const key=PREFIX+kind+"/"+row.source_card_id+".json";
  try{
   if(!validRecord(row,kind))throw Error("Unverified art origin/canonical ID");
   if(await env.BENCHMARK_R2.head(key)){status.already_present.push(row.source_card_id);continue}
   const response=await fetch(row.art_url);
   if(!response.ok||!/^image\/(webp|png)/.test(response.headers.get("content-type")||""))
     throw Error("Invalid source response: "+response.status);
   const bytes=await response.arrayBuffer();
   if(bytes.byteLength<150||bytes.byteLength>800000)throw Error("Unexpected art source byte count");
   const sourceSHA=hex(await crypto.subtle.digest("SHA-256",bytes));
   const original=await env.IMAGES.info(new Uint8Array(bytes));
   if(original.width<32||original.height<32||original.width>4096||original.height>4096)
     throw Error("Unexpected artwork dimensions");
   const png=await env.IMAGES.input(new Uint8Array(bytes))
     .transform({width:32,height:32,fit:"squeeze"}).output({format:"image/png"});
   const sample=await parsePNG(await png.response().arrayBuffer());
   if(sample.width!==32||sample.height!==32||sample.rgb.length!==3072)
     throw Error("Invalid 32x32 RGB descriptor");
   const quality=imageQuality(sample.rgb);if(!quality.usable)throw Error("Low-information art");
   const rgba=new Uint8Array(4096);
   for(let i=0;i<1024;i++){rgba.set(sample.rgb.subarray(i*3,i*3+3),i*4);rgba[i*4+3]=255}
   const artifactKey="corpus/images/providers/bazaardb/items/"+row.source_card_id+".webp";
   // Raw file content is retained for reproducibility; source is immutable.
   await env.BENCHMARK_R2.put(artifactKey,bytes,{httpMetadata:{contentType:"image/webp"}});
   await write(env,key,{schema_version:1,kind:"bazaar_dragons_independent_art_descriptor_v1",
     entity_type:kind,entity_id:row.canonical_entity_id,name:row.name,
     source_card_id:row.source_card_id,source_page:row.source_page,
     source_art_url:row.art_url,source_art_hash:row.art_hash,source_sha256:sourceSHA,
     original_dimensions:{width:original.width,height:original.height},
     descriptor_dimensions:{width:32,height:32},sample_quality:quality,
     rgb32:enc(sample.rgb),rgba32:enc(rgba),raw_art_key:artifactKey,
     provenance:"independent_bazaardb_game_art",
     patch:"20.3",visibility:"candidate_not_independently_benchmarked"});
   status.imported.push(row.source_card_id);
  }catch(e){status.failures.push({id:row.source_card_id,name:row.name,error:String(e).slice(0,200)})}
 }
 return status;
}
async function finalize(env,kind){
 if(!["item","skill"].includes(kind))throw Error("Invalid type");
 const manifest=await read(env,SOURCE);if(!manifest)throw Error("Missing source");
 const all=kind==="item"?manifest.items:manifest.skills;
 const names=new Map();const hashes=new Map();
 for(const x of all){names.set(x.canonical_entity_id,(names.get(x.canonical_entity_id)||0)+1);
  if(!hashes.has(x.art_hash))hashes.set(x.art_hash,new Set());
  hashes.get(x.art_hash).add(x.canonical_entity_id)}
 const refs=[];const missing=[],invalid=[];
 for(const row of all){
  const doc=await read(env,PREFIX+kind+"/"+row.source_card_id+".json");
  if(!doc){missing.push(row.source_card_id);continue}
  if(doc.entity_id!==row.canonical_entity_id||doc.source_art_hash!==row.art_hash||
     !doc.sample_quality?.usable||!doc.rgba32||!doc.rgb32){invalid.push(row.source_card_id);continue}
  const independent=names.get(row.canonical_entity_id)===1&&hashes.get(row.art_hash).size===1;
  refs.push({...doc,matcher_eligible:independent,
    reason_not_eligible:independent?null:"ambiguous_shared_art_or_same_name_variants"});
 }
 const complete=missing.length===0&&invalid.length===0;
 const bank={schema_version:1,kind:"bazaar_dragons_independent_art_bank_v1",
  source_key:SOURCE,source_patch:"20.3",generated_at:new Date().toISOString(),
  entity_type:kind,source_count:all.length,reference_count:refs.length,
  unique_name_count:names.size,matcher_eligible_count:refs.filter(x=>x.matcher_eligible).length,
  missing,invalid,complete,
  provenance:"public_bazaardb_source_art_not_from_user_screenshots",
  automatic_recognition_accuracy:"not_yet_benchmarked",
  rows:refs};
 if(complete)await write(env,BANK.replace(".json","-"+kind+".json"),bank);
 return {complete,source_count:all.length,reference_count:refs.length,
  matcher_eligible_count:bank.matcher_eligible_count,missing,invalid,
  bank_key:complete?BANK.replace(".json","-"+kind+".json"):null};
}
export default {async fetch(request,env){
 if(!env.IMPORT_ADMIN_SECRET||
    request.headers.get("Authorization")!=="Bearer "+env.IMPORT_ADMIN_SECRET)
   return new Response("Unauthorized",{status:401});
 const path=new URL(request.url).pathname;
 if(request.method!=="POST"||!["/batch","/finalize"].includes(path))
   return new Response("Not found",{status:404});
 try{
  const body=await request.json();
  const result=path==="/batch"?
    await importBatch(env,String(body.kind||""),body.offset,body.count):
    await finalize(env,String(body.kind||""));
  return Response.json({ok:true,...result});
 }catch(e){return Response.json({ok:false,error:String(e),stack:String(e.stack||"").slice(0,400)},{status:400})}
}};
export {importBatch,finalize,validRecord,imageQuality};
