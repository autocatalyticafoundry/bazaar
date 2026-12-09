"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const publicIndex=JSON.parse(fs.readFileSync("catalogue/node-name-catalogue-v2.json","utf8"));
const source=fs.readFileSync("apps/bazaar-screenshot-lab/node-choice-v1.js","utf8");
const ui=fs.readFileSync("apps/bazaar-screenshot-lab/node-choice-ui-v1.js","utf8");
const deployed=fs.readFileSync("apps/bazaar-screenshot-lab/worker.js","utf8");
assert.equal(publicIndex.kind,"bazaar_node_name_catalogue_v2");
const permitted=new Set(["merchant","event","location","trainer"]);
assert.equal(publicIndex.entries.length,publicIndex.counts.event+publicIndex.counts.merchant+
 publicIndex.counts.trainer+publicIndex.counts.location);
const ids=new Set();
for(const x of publicIndex.entries){
 assert.ok(permitted.has(x.kind));
 assert.match(x.id,/^bazaar:(event|merchant|location|trainer):[a-z0-9][a-z0-9-]*$/);
 assert.equal(x.id.split(":")[1],x.kind,"canonical ID must match its type");
 assert.ok(x.name&&x.sources?.length);
 assert.ok(!ids.has(x.id),"Duplicate node names in an identity type");
 ids.add(x.id);
}
assert.ok(ids.has("bazaar:merchant:kina"));
assert.ok(ids.has("bazaar:trainer:pip"));
assert.ok(ids.has("bazaar:event:a-strange-mushroom"));
assert.ok(ids.has("bazaar:event:security-center"));
assert.ok(!ids.has("bazaar:event:kina"));
assert.ok(!ids.has("bazaar:merchant:pip"));
assert.ok(!ids.has("bazaar:trainer:security-center"));
assert.ok(ui.includes('dropdown.replaceChildren()'));
assert.ok(ui.includes('for(const item of filtered)'));
assert.ok(!ui.includes('slice(0,8)'),"Full dropdown must not truncate to top eight");
assert.ok(ui.includes('x.kind===kinds.value'),"Filter by selected type");
assert.ok(ui.includes('other.length&&!same'),"Explain a wrong-type name");
const htmlLiteral=deployed.slice("const PAGE_HTML = ".length,deployed.indexOf('";\n// Cloudflare')+1);
const html=JSON.parse(htmlLiteral);
assert.ok(html.includes(ui),"Deployed HTML must contain exact node editor source");
assert.ok(deployed.includes(source),"Deployed Worker must contain exact backend node module");

const sha="a".repeat(64);
const run={screen_type:"hour_choice",screenshot_sha256:sha,recognizer_version:"test",
 choices:[{slot:"left",slot_index:0,predicted_id:"bazaar:merchant:kina",
 predicted_reference_kind:"original_game_art",bbox:{x:1,y:1,width:120,height:120},
 art_bbox:{x:2,y:2,width:80,height:80},ranked_candidates:[]}]};
const known={...publicIndex};
const storage=new Map();
const response=(v,status=200)=>({status,data:v});
const ctx={
 readJSON:async (_bucket,key)=>{
  if(key==="catalogue/encounter-game-art-v1.json")return {rows:[{kind:"merchant",entity_id:"bazaar:merchant:kina",name:"Kina"}]};
  if(key==="catalogue/node-event-seeds-v1.json")return {rows:[{kind:"event",entity_id:"bazaar:event:security-center",name:"Security Center"}]};
  if(key==="catalogue/node-name-catalogue-v2.json")return known;
  if(key==="perception/node-choice/results/"+sha+"/result.json")return run;
  return storage.has(key)?JSON.parse(storage.get(key)):null;
 },
 err:(message,status)=>response({error:message},status),
 send:(payload,status=200)=>response(payload,status),
 idok:v=>/^[a-f0-9]{64}$/.test(v||""),
 crypto:{randomUUID:()=>"b".repeat(36)},
};
vm.createContext(ctx);
vm.runInContext(source+"\nthis.__catalogue=nodeCatalogue;this.__feedback=nodeFeedbackPost;",ctx);
const R2={
 async list({prefix}){return {truncated:false,objects:[...storage.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key}))}},
 async put(key,value){storage.set(key,String(value))},
 async head(){return null}
};
const env={BENCHMARK_R2:R2};
const req=body=>({text:async()=>JSON.stringify({sha256:sha,slot:"left",...body})});
(async()=>{
 const entries=await ctx.__catalogue(env);
 assert.equal(entries.filter(x=>x.id==="bazaar:trainer:pip").length,1);
 assert.equal(entries.length,publicIndex.entries.length);
 let result=await ctx.__feedback(req({verdict:"incorrect",new_entity_name:"Kina",new_entity_kind:"event"}),env,{});
 assert.equal(result.status,400,"Known merchant cannot be newly created as event");
 assert.match(result.data.error,/belongs to merchant/);
 result=await ctx.__feedback(req({verdict:"incorrect",new_entity_name:"Pip",new_entity_kind:"location"}),env,{});
 assert.equal(result.status,400,"Known trainer cannot be created as location");
 assert.match(result.data.error,/belongs to trainer/);
 result=await ctx.__feedback(req({verdict:"incorrect",actual_canonical_id:"bazaar:event:security-center",selected_kind:"merchant"}),env,{});
 assert.equal(result.status,400,"Cannot select an event while merchant is chosen");
 assert.match(result.data.error,/does not belong to the selected node type/);
 result=await ctx.__feedback(req({verdict:"incorrect",new_entity_name:"Security Center",new_entity_kind:"event"}),env,{});
 assert.equal(result.status,400,"Must use existing canonical event");
 assert.match(result.data.error,/already exists/);
 result=await ctx.__feedback(req({verdict:"incorrect",actual_canonical_id:"bazaar:event:security-center",selected_kind:"event"}),env,{});
 assert.equal(result.status,200,"Valid typed event correction should be saved");
 assert.equal(result.data.saved,true);
 const event=[...storage].find(([key])=>key.includes("/events/"))?.[1];
 assert.equal(JSON.parse(event).actual_kind,"event");
 assert.ok([...storage.keys()].every(k=>!k.includes("/discoveries/")),"No type-mismatch discovery written");
 console.log("Node catalogue "+publicIndex.entries.length+" entries, dropdown parity, type-safe server correction tests passed");
})().catch(e=>{console.error(e);process.exit(1)});
