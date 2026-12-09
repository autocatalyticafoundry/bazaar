const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const src=fs.readFileSync("apps/bazaar-screenshot-lab/feedback-v1.js","utf8");
const work=fs.readFileSync("apps/bazaar-screenshot-lab/worker.js","utf8");
const learner=fs.readFileSync("apps/bazaar-learning-shadow/worker.js","utf8");
const overlay=JSON.parse(fs.readFileSync("catalogue/verified-item-id-overlay-v1.json","utf8"));
assert.equal(overlay.kind,"externally_verified_item_id_overlay_v1");
assert.equal(overlay.records.length,1);
assert.equal(overlay.records[0].canonical_entity_id,"bazaar:item:starfish");
assert.equal(overlay.records[0].verified,true);
assert.equal(overlay.records[0].reference_art_status,"not_ingested");
assert.ok(work.includes('const FEEDBACK_VERIFIED_OVERLAY="catalogue/verified-item-id-overlay-v1.json";'));
assert.ok(work.includes('overlay?.schema_version===1&&overlay.kind==="externally_verified_item_id_overlay_v1"'));
assert.ok(learner.includes('legal.add(x.canonical_entity_id)'));
const cutoff=src.indexOf("async function feedbackRun");
assert.ok(cutoff>0);
async function catalogueFor(manual){
 const doc={records:[{entity_type:"item",canonical_entity_id:"bazaar:item:catfish"}]};
 const ctx={readJSON:async(_bucket,key)=>key==="catalogue/canonical-entity-types-v1.json"?doc:manual};
 vm.createContext(ctx);
 vm.runInContext(src.slice(0,cutoff)+"\nthis.readCatalogue=feedbackCatalog;",ctx);
 return ctx.readCatalogue({BENCHMARK_R2:{}});
}
(async()=>{
 let c=await catalogueFor(overlay);
 assert.deepEqual([...c.ids].sort(),["bazaar:item:catfish","bazaar:item:starfish"]);
 assert.equal(c.items.find(x=>x.id==="bazaar:item:starfish").label,"Starfish");
 c=await catalogueFor({...overlay,records:[{...overlay.records[0],verified:false}]});
 assert.equal(c.ids.has("bazaar:item:starfish"),false,"Unverified identities must not enter the catalogue");
 c=await catalogueFor({...overlay,records:[{...overlay.records[0],canonical_entity_id:"bazaar:item:catfish"}]});
 assert.equal(c.items.length,1,"An overlay must not duplicate existing catalogue records");
 c=await catalogueFor(null);
 assert.equal(c.items.length,1,"Missing overlay must retain the existing catalogue");
 console.log("Verified item overlay tests passed");
})().catch(e=>{console.error(e);process.exit(1)});
