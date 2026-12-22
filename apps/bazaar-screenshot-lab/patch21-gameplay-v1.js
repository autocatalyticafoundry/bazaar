// Canonical Patch 21.0 game data on R2. This is a versioned gameplay-data
// overlay, NOT a visual reference. An update is a partial delta; unmentioned
// effects must be inherited from any historical complete entity record.
const PATCH21_GAMEPLAY_R2="catalogue/patch-21-0-gameplay-delta-v1.json";
const PATCH21_IDENTITY_R2="catalogue/patch-21-0-human-identities-v1.json";
const PATCH21_ITEM_ID=/^bazaar:(?:item|skill|merchant|monster):[a-z0-9][a-z0-9-]*$/;
let patch21Cached=null;
async function patch21ReadGameplay(env){
 if(patch21Cached)return patch21Cached;
 const doc=await readJSON(env.BENCHMARK_R2,PATCH21_GAMEPLAY_R2);
 if(!doc||doc.kind!=="bazaar_patch21_official_gameplay_delta_v1"||
  doc.patch?.id!=="21.0"||!Array.isArray(doc.additions)||
  !Array.isArray(doc.updates)||doc.additions.length!==12||
  doc.updates.length!==73)throw Error("Official Patch 21.0 gameplay manifest absent or incomplete");
 const added=new Set(),changed=new Set();
 for(const row of doc.additions){
  if(row.entity_type!=="item"||!PATCH21_ITEM_ID.test(row.canonical_entity_id)||
    added.has(row.canonical_entity_id)||row.art_reference_status!=="not_yet_ingested"||
    row.visual_matcher_eligible!==false)throw Error("Unsafe Patch 21.0 addition");
  added.add(row.canonical_entity_id);
 }
 for(const row of doc.updates){
  if(!PATCH21_ITEM_ID.test(row.canonical_entity_id)||!Array.isArray(row.changes)||
    !row.changes.length||row.changes.some(c=>!c.field||
    typeof c.current!=="string"))throw Error("Invalid Patch 21.0 delta");
  changed.add(row.canonical_entity_id);
 }
 if(changed.size!==72)throw Error("Incorrect Patch 21.0 shared-skill handling");
 patch21Cached=doc;return doc;
}
function patch21EntityView(doc,id){
 if(!PATCH21_ITEM_ID.test(id))return null;
 const added=doc.additions.find(x=>x.canonical_entity_id===id)||null;
 const deltas=doc.updates.filter(x=>x.canonical_entity_id===id);
 if(!added&&!deltas.length)return null;
 const descriptions=deltas.flatMap(x=>x.changes.map(c=>({...c,source_hero_context:x.hero})));
 const heroes=[...new Set([...(added?[added.hero]:[]),...deltas.map(x=>x.hero)])];
 return {schema_version:1,kind:"bazaar_patch21_canonical_entity_gameplay_v1",
  patch:"21.0",canonical_entity_id:id,entity_type:id.split(":")[1],
  name:added?.name||deltas[0]?.name,heroes,
  new_entity_in_patch:!!added,full_new_entity_definition:added,
  patch_changes:descriptions,
  patch_scope:added?"publisher_listed_addition":"updated_fields_only",
  not_full_preexisting_entity_definition:!added,
  visual_reference_status:added?"not_yet_ingested":"unchanged_by_gameplay_patch",
  primary_source:doc.patch.source_url,
  interpreted_tier_order:false,
  applies_from:"2026-12-21"};
}
async function patch21GameDataApi(req,env){
 const query=new URL(req.url).searchParams;
 const id=query.get("id")||"";
 if(!PATCH21_ITEM_ID.test(id))return err("Use ?id=bazaar:item:... or bazaar:skill:...",400);
 const doc=await patch21ReadGameplay(env);
 const result=patch21EntityView(doc,id);
 return result?send(result):err("Canonical entity not changed by Patch 21.0",404);
}
async function patch21CatalogueApi(req,env){
 const doc=await patch21ReadGameplay(env),query=new URL(req.url).searchParams;
 if(query.get("full")==="1")
  return new Response(JSON.stringify(doc),{headers:{"Content-Type":"application/json; charset=utf-8",
    "Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
 return send({schema_version:1,kind:doc.kind,patch:doc.patch,
  counts:doc.scope,versioned_r2_key:PATCH21_GAMEPLAY_R2,
  new_items:doc.additions.map(x=>({id:x.canonical_entity_id,name:x.name,hero:x.hero})),
  changed_entity_ids:[...new Set(doc.updates.map(x=>x.canonical_entity_id))],
  typed_visual_references_unchanged:true});
}
