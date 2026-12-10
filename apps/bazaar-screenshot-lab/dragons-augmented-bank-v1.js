// Staged, non-destructive The Dragons visual-reference extension.
// Does NOT modify any active production R2 key or current recognizer outputs.
const LEGACY="catalogue/item-native-rgba32-repaired-v2.json";
const TYPED="catalogue/canonical-entity-types-v1.json";
const DRAGONS="catalogue/the-dragons-patch203-art-bank-v1-item.json";
const OUTPUT="catalogue/item-native-rgba32-dragons-shadow-v1.json";
const TYPE_OUTPUT="catalogue/canonical-entity-types-dragons-shadow-v1.json";
const idok=/^bazaar:item:[a-z0-9][a-z0-9-]*$/;
async function get(env,key){const o=await env.BENCHMARK_R2.get(key);if(!o)throw Error("Missing "+key);return await o.json()}
async function write(env,key,document){await env.BENCHMARK_R2.put(key,JSON.stringify(document),{httpMetadata:{contentType:"application/json"}})}
function safeAppend(old,types,bank){
 if(old.record_count!==1078||old.rows?.length!==1078||bank.entity_type!=="item"||
  bank.source_count!==180||bank.reference_count!==180||
  !bank.complete||bank.matcher_eligible_count!==117||!Array.isArray(types.records))
  throw Error("Versioned bank/source invariants failed; refusing promotion");
 const oldIds=new Set(types.records.filter(x=>x.entity_type==="item").map(x=>x.canonical_entity_id)),
   oldPaths=new Set(old.rows.map(x=>x.asset_path)),
   additions=bank.rows.filter(x=>x.matcher_eligible);
 const itemIds=new Set(),artPaths=new Set(),outRefs=[],outTypes=[];
 for(const row of additions){
  const itemId=row.entity_id,asset=row.raw_art_key;
  if(!idok.test(itemId)||oldIds.has(itemId)||itemIds.has(itemId)||
   !asset?.startsWith("corpus/images/providers/bazaardb/items/")||
   !asset.endsWith(".webp")||oldPaths.has(asset)||artPaths.has(asset)||
   row.kind!=="bazaar_dragons_independent_art_descriptor_v1"||
   row.sample_quality?.usable!==true||
   !row.source_sha256||!row.rgba32||atob(row.rgba32).length!==4096||
   !row.rgb32||atob(row.rgb32).length!==3072)
   throw Error("Unsafe or duplicate Dragons art reference "+String(itemId));
  itemIds.add(itemId);artPaths.add(asset);
  outRefs.push({asset_path:asset,source_sha256:row.source_sha256,
   render_mode:"card_art",quality:{source:row.provenance,
    descriptor_stddev:row.sample_quality.stddev,
    matcher_validation_status:"shadow_unverified"},rgba32:row.rgba32});
  outTypes.push({asset_path:asset,entity_type:"item",canonical_entity_id:itemId});
 }
 if(outRefs.length!==117||itemIds.size!==117)throw Error("Expected exactly 117 unique safe Dragons item references");
 const combined={...old,schema_version:1,
   kind:"typed_item_native_rgba32_corpus_dragons_shadow_v1",
   record_count:old.rows.length+outRefs.length,
   base_record_count:old.rows.length,additional_dragons_refs:outRefs.length,
   image_provenance:DRAGONS,shadow_only:true,
   warning:"Not approved as production recognition reference until independent hold-out validation.",
   rows:[...old.rows,...outRefs]};
 const typed={...types,kind:"canonical_entity_type_asset_map_dragons_shadow_v1",
   shadow_only:true,
   base_record_count:types.records.length,
   added_dragons_item_ids:outTypes.length,
   records:[...types.records,...outTypes]};
 return {combined,typed,addition_count:outRefs.length,
   legacy_reference_count:old.rows.length,legacy_type_count:types.records.length};
}
async function stage(env){
 const [old,types,bank]=await Promise.all([get(env,LEGACY),get(env,TYPED),get(env,DRAGONS)]);
 const d=safeAppend(old,types,bank);
 await write(env,OUTPUT,d.combined);
 await write(env,TYPE_OUTPUT,d.typed);
 return {ok:true,shadow_only:true,reference_key:OUTPUT,type_key:TYPE_OUTPUT,
  reference_count:d.combined.record_count,legacy_reference_count:d.legacy_reference_count,
  newly_staged_dragons_references:d.addition_count,
  typed_record_count:d.typed.records.length,legacy_type_count:d.legacy_type_count,
  production_recognition_unchanged:true};
}
export default {async fetch(req,env){
 if(req.method!=="GET"||new URL(req.url).pathname!=="/stage")return new Response("Not found",{status:404});
 try{return Response.json(await stage(env))}catch(e){return Response.json({ok:false,error:String(e)},{status:500})}
}};
export {safeAppend,stage};
