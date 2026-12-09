import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {nodeMissingPost,nodeMissingGet,nodeMissingBoxValid,nodeMissingState} from "./worker.js";
import {latestNodeDrawings} from "../bazaar-node-choices/worker.js";
const sha="a".repeat(64),base="perception/node-choice/results/"+sha+"/result.json",
  input="perception/inputs/"+sha+".png",root="annotations/node-choice-missing-v1/";
function testEnv(){
 const catalogue={kind:"bazaar_node_name_catalogue_v2",entries:[
   {id:"bazaar:merchant:kina",kind:"merchant",name:"Kina"},
   {id:"bazaar:event:a-strange-mushroom",kind:"event",name:"A Strange Mushroom"},
   {id:"bazaar:event:security-center",kind:"event",name:"Security Center"},
   {id:"bazaar:trainer:pip",kind:"trainer",name:"Pip"}
 ]};
 const store=new Map([
  [base,{screenshot_sha256:sha,screen_type:"unknown",
    image_dimensions:{width:2800,height:1850},recognizer_version:"node_v3",
    generated_at:"2026-12-09T18:00:00Z",
    detector:{reason:"hour_choice_context_not_present"},choices:[]}],
  [input,"raw-image-bytes"],["catalogue/node-name-catalogue-v2.json",catalogue]
 ]);
 const queue=[],env={NODE_QUEUE:{async send(body){queue.push(body)}},BENCHMARK_R2:{
  async get(key){return store.has(key)?{json:async()=>store.get(key)}:null},
  async put(key,bytes){store.set(key,JSON.parse(bytes))},
  async head(key){return store.has(key)?{key}:null},
  async list({prefix}){return {objects:[...store.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key})),truncated:false}}
 }};
 return {store,queue,env};
}
function req(path,body){return new Request("https://lab.test"+path,{
 method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)})}
test("manual region bounds require verified integer in-screen artwork, not oversized frame",()=>{
 assert.ok(nodeMissingBoxValid({x:640,y:120,width:310,height:310},{width:2800,height:1850}));
 for(const b of [{x:-1,y:22,width:200,height:200},{x:0,y:0,width:4,height:200},
  {x:2500,y:0,width:400,height:200},{x:2,y:2,width:10000,height:100},
  {x:.5,y:10,width:40,height:40}]){
  assert.equal(nodeMissingBoxValid(b,{width:2800,height:1850}),false);
 }
});
test("authenticated manual boxes on detector-rejected screen store immutable provenance and enqueue real learning",async()=>{
 const {env,store,queue}=testEnv();
 const response=await nodeMissingPost(req("/api/node-missing",{
  sha256:sha,slot:"left",action:"save",bbox:{x:620,y:80,width:340,height:290},
  actual_canonical_id:"bazaar:merchant:kina"}),env);
 assert.equal(response.status,200);
 const data=await response.json();
 assert.equal(data.saved,true);assert.equal(data.annotations.length,1);
 assert.equal(data.annotations[0].actual_kind,"merchant");
 assert.equal(data.annotations[0].provenance,"human_drawn_and_authenticated");
 assert.equal(queue.length,1);
 assert.deepEqual(queue[0],{kind:"node_choice_learn_from_feedback_v1",
   sha256:sha,input_key:input,trigger_event_id:data.annotations[0].event_id,
   source:"authenticated_manual_node_box"});
 const event=[...store.entries()].filter(([k])=>k.startsWith(root+sha+"/events/"));
 assert.equal(event.length,1);
 assert.equal(event[0][1].not_pipeline_detection,true);
 assert.equal(event[0][1].original_detector_reason,"hour_choice_context_not_present");
 const get=await nodeMissingGet(new Request("https://lab.test/api/node-missing?sha="+sha),env);
 assert.equal((await get.json()).annotations.length,1);
});
test("manual node corrections create new revisions and clears remove visual training source",async()=>{
 const {env,queue}=testEnv();
 for(const [x,name] of [[620,"bazaar:merchant:kina"],[680,"bazaar:trainer:pip"]]){
  const r=await nodeMissingPost(req("/api/node-missing",{sha256:sha,slot:"left",
   bbox:{x,y:80,width:290,height:300},actual_canonical_id:name}),env);
  assert.equal(r.status,200);
 }
 const after=await nodeMissingState(env,sha);
 assert.equal(after.total_immutable_events,2);
 assert.equal(after.annotations[0].actual_canonical_id,"bazaar:trainer:pip");
 const cleared=await nodeMissingPost(req("/api/node-missing",{
  sha256:sha,slot:"left",action:"clear"}),env);
 assert.equal(cleared.status,200);
 assert.equal((await nodeMissingState(env,sha)).annotations.length,0);
 assert.equal(queue.length,3);
});
test("manual annotations reject unknown IDs and overlapping independent slots",async()=>{
 const {env}=testEnv(),box={x:620,y:80,width:300,height:290};
 let r=await nodeMissingPost(req("/api/node-missing",{sha256:sha,slot:"left",bbox:box,
  actual_canonical_id:"bazaar:merchant:does-not-exist"}),env);
 assert.equal(r.status,400);
 r=await nodeMissingPost(req("/api/node-missing",{sha256:sha,slot:"left",bbox:box,
  actual_canonical_id:"bazaar:merchant:kina"}),env);
 assert.equal(r.status,200);
 r=await nodeMissingPost(req("/api/node-missing",{sha256:sha,slot:"middle",bbox:box,
  actual_canonical_id:"bazaar:event:a-strange-mushroom"}),env);
 assert.equal(r.status,400);
});
test("new named node can be proposed without changing item names or impersonating existing kinds",async()=>{
 const {env,store}=testEnv();
 let r=await nodeMissingPost(req("/api/node-missing",{sha256:sha,slot:"right",
   bbox:{x:1780,y:160,width:300,height:280},new_entity_name:"Mysterious Lantern",
   new_entity_kind:"event"}),env);
 assert.equal(r.status,200);
 assert.equal((await r.json()).annotations[0].actual_canonical_id,"bazaar:event:mysterious-lantern");
 assert.equal(store.has("catalogue/node-human-discoveries-v1/event/mysterious-lantern.json"),true);
 r=await nodeMissingPost(req("/api/node-missing",{sha256:sha,slot:"left",
   bbox:{x:180,y:160,width:280,height:280},new_entity_name:"Kina",
   new_entity_kind:"event"}),env);
 assert.equal(r.status,400);
});
test("only newest human manual revision per slot is active and never used as a model prediction",()=>{
 const first={screenshot_sha256:sha,slot:"left",recorded_at:"2026-12-09T12:00:00Z",
  event_id:"a",action:"save",actual_canonical_id:"bazaar:merchant:kina"};
 const clear={...first,recorded_at:"2026-12-09T13:00:00Z",event_id:"b",action:"clear"};
 assert.equal(latestNodeDrawings([clear,first],sha).get("left").action,"clear");
 const built=fs.readFileSync(new URL("../bazaar-node-choices/worker.js",import.meta.url),"utf8");
 assert.ok(built.includes('source_crop_kind:isManual?"manually_drawn_node_art"'));
 assert.ok(built.includes('run?.screenshot_sha256!==sha||!run.image_dimensions'));
 assert.ok(built.includes("source_art_bbox_normalized"));
 assert.ok(built.includes("source_scene_fingerprint"));
 assert.ok(built.includes("const duplicate=doc.source_screenshot_sha256===sha||hexDistance"));
});
test("compiled Lab has the real draw-on-screenshot UI and backend action",()=>{
 const compiled=fs.readFileSync(new URL("worker.js",import.meta.url),"utf8");
 for(const file of ["node-choice-ui-v1.js"]){
  const src=fs.readFileSync(new URL(file,import.meta.url),"utf8");
  assert.ok(compiled.includes(JSON.stringify(src).slice(1,-1)));
 }
 for(const token of ["/api/node-missing","nodeMissingPost(req,env,ctx)",
   'nodeDrawLoad(currentSha,r)','node-draw-layer','Draw missing node'])
  assert.ok(compiled.includes(token),token);
});
