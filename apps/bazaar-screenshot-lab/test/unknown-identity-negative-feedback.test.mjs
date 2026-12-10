import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {webcrypto} from "node:crypto";
import vm from "node:vm";

const file=(name)=>new URL(name,import.meta.url);
const sha="a".repeat(64);
const bbox={x:10,y:30,width:90,height:90};
const wrong="bazaar:item:chocolate-bar",actual="bazaar:item:mecha-dragon";
const core=readFileSync(file("../feedback-v1.js"),"utf8");
const worker=readFileSync(file("../worker.js"),"utf8");
const learning=readFileSync(file("../../bazaar-learning-shadow/worker.js"),"utf8");
const region={region_id:"region-01",bbox,ranked_top:[{canonical_entity_id:wrong,score:.75}]};
const run={runs:[{region,refined:{ranking:{fusion:[{canonical_entity_id:wrong,score:.81}],res32:[{canonical_entity_id:wrong,score:.81}]}}}],
  complete:true,located:{width:200,height:200},base:"rank/",multiscale_base:"multi/",location_base:"local/",mode:"v6"};

function storeEnv(initial={}){
 const memory=new Map(Object.entries(initial).map(([k,v])=>[k,JSON.stringify(v)])),queued=[];
 const bucket={
  get:async key=>memory.has(key)?{text:async()=>memory.get(key)}:null,
  put:async(key,value)=>{memory.set(key,String(value))},
  head:async()=>({}),
  list:async({prefix})=>({objects:[...memory.keys()].filter(key=>key.startsWith(prefix)).map(key=>({key})),truncated:false})
 };
 return {memory,queued,env:{BENCHMARK_R2:bucket,LEARNING_QUEUE:{send:async msg=>{queued.push(msg)}}}};
}
function getFeedbackHarness(){
 const sandbox={crypto:webcrypto,URL,Response,Request,console,
   send:(value,status=200)=>Response.json(value,{status}),
   err:(message,status)=>Response.json({error:message},{status}),
   idok:value=>value===sha,
   readJSON:async(env,key)=>{const v=await env.BENCHMARK_R2.get(key);return v?JSON.parse(await v.text()):null}
 };
 vm.createContext(sandbox);
 vm.runInContext(core+`
 feedbackRun=async()=>globalThis.fixtureRun;
 feedbackCatalog=async()=>({ids:new Set(["${wrong}","${actual}"]),items:[]});
 globalThis.api={post:feedbackPost,evaluate:feedbackEvaluate};
 `,sandbox);
 sandbox.fixtureRun=run;
 return sandbox.api;
}

test("incorrect without a replacement name writes an immutable negative label, never a guessed identity",async()=>{
 const {memory,queued,env}=storeEnv(),api=getFeedbackHarness(),pending=[];
 const request=new Request("https://lab.test/api/feedback",{method:"POST",
  body:JSON.stringify({sha256:sha,annotations:[{type:"region",region_id:"region-01",verdict:"incorrect"}]})});
 const response=await api.post(request,env,{waitUntil:p=>pending.push(p)});
 assert.equal(response.status,200);
 const payload=await response.json();
 assert.equal(payload.saved_events,1);
 assert.equal(payload.annotations_written[0].actual_canonical_id,null);
 await Promise.all(pending);
 const saved=JSON.parse(memory.get(payload.annotation_event_keys[0]));
 assert.equal(saved.verdict,"incorrect");
 assert.equal(saved.actual_canonical_id,null);
 assert.equal(saved.prediction.top1,wrong);
 const evalKey="annotations/feedback-v1/"+sha+"/evaluation-latest.json";
 const evaluation=JSON.parse(memory.get(evalKey));
 assert.equal(evaluation.counts.wrong_top1,1);
 assert.equal(evaluation.counts.wrong_identity_unknown,1);
 assert.equal(evaluation.counts.known_identity_reviews,0);
 assert.equal(evaluation.metrics.reviewed_top3_recall,null);
 assert.equal(evaluation.metrics.identity_label_complete,false);
 assert.equal(evaluation.region_diagnostics[0].stage,"top1_rejected_identity_unknown");
 assert.equal(evaluation.region_diagnostics[0].truth,null);
 assert.equal(evaluation.region_diagnostics[0].top3_contains_truth,null);
 assert.equal(queued.length,1);
});

test("valid identity corrections are still accepted and unknown labels can later be replaced",async()=>{
 const {memory,env}=storeEnv(),api=getFeedbackHarness(),pending=[];
 for(const a of [
  {type:"region",region_id:"region-01",verdict:"incorrect"},
  {type:"region",region_id:"region-01",verdict:"incorrect",actual_canonical_id:actual}
 ]){
  const req=new Request("https://lab.test/api/feedback",{method:"POST",
    body:JSON.stringify({sha256:sha,annotations:[a]})});
  const resp=await api.post(req,env,{waitUntil:p=>pending.push(p)});
  assert.equal(resp.status,200);
 }
 await Promise.all(pending);
 const events=[...memory].filter(([k])=>k.includes("/events/")).map(([,v])=>JSON.parse(v));
 assert.equal(events.length,2);
 assert.equal(events.filter(x=>x.actual_canonical_id===null).length,1);
 assert.equal(events.filter(x=>x.actual_canonical_id===actual).length,1);
 const state=JSON.parse(memory.get("annotations/feedback-v1/"+sha+"/evaluation-latest.json"));
 assert.equal(state.counts.known_identity_reviews,1);
 assert.equal(state.counts.wrong_identity_unknown,0);
});

test("unknown arbitrary noncanonical corrections still fail validation",async()=>{
 const {env}=storeEnv(),api=getFeedbackHarness();
 const req=new Request("https://lab.test/api/feedback",{method:"POST",
  body:JSON.stringify({sha256:sha,annotations:[{type:"region",region_id:"region-01",verdict:"incorrect",actual_canonical_id:"arbitrary fake"}]})});
 const resp=await api.post(req,env,{waitUntil:()=>{}});
 assert.equal(resp.status,400);
});

test("UI exposes one-click unknown and bulk rejection without interfering with name selection",()=>{
 const page=JSON.parse(worker.match(/^const PAGE_HTML = ("(?:\\.|[^"\\])*");/s)[1]);
 assert.match(page,/Wrong · name unknown/);
 assert.match(page,/id="rejectremaining"/);
 assert.match(page,/Pick correct name/);
 assert.match(page,/top1_rejected_identity_unknown|Wrong · name unknown/);
 assert.match(worker,/unknown_identity_negative_feedback:true/);
});

test("shadow learning retains rejected top-1 as a negative crop without positive identity",async()=>{
 const code=learning.slice(0,learning.indexOf("export default"));
 assert.ok(code.length>10000);
 const files={
  ["annotations/feedback-v1/indexes/"+sha+".json"]:{sha256:sha},
  ["annotations/feedback-v1/"+sha+"/events/test.json"]:{
   screenshot_sha256:sha,type:"region",region_id:"region-01",verdict:"incorrect",
   actual_canonical_id:null,bbox,prediction:{top1:wrong},event_id:"event-1",recorded_at:"2026-12-09T00:00:00Z"
  },
  ["catalogue/canonical-entity-types-v1.json"]:{records:[{entity_type:"item",canonical_entity_id:wrong}]},
  ["debug/region-hypotheses-coarse-v6/"+sha+"/regions.json"]:{width:200,height:200,regions:[region]},
  ["debug/region-fullcatalog-coarse-v6/"+sha+"/result.json"]:{regions:[region]}
 };
 const {env}=storeEnv(files);
 const sandbox={crypto:webcrypto,URL,Response,TextEncoder,console,atob,btoa};
 vm.createContext(sandbox);
 vm.runInContext(code+";globalThis.read=readReviews;",sandbox);
 const result=await sandbox.read(env);
 assert.equal(result.accepted.length,0);
 assert.equal(result.negative.length,1);
 assert.equal(result.negative[0].rejected_prediction,wrong);
 assert.equal(result.negative[0].identity,null);
 assert.match(code,/negative_entries:negativeRows/);
 assert.match(code,/no_positive_identity:true/);
});
