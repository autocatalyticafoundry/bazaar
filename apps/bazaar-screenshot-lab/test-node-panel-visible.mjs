import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {nodeStart,nodeStatus,nodeReportScreenMiss} from "./worker.js";
const latestSha="3f31fb94d45370f808baf2fa2618b5f7d188cb87e734e309c3058874fbd76367";
const root="perception/node-choice/";
function fixture(){
 const sha=latestSha,input="perception/inputs/"+sha+".png",writes=[],queue=[];
 const store=new Map([
  [input,{input:true}],
  [root+"results/"+sha+"/result.json",{
   screen_type:"unknown",generated_at:"2026-12-09T18:16:27.464Z",
   recognizer_version:"node_choice_fullcatalog_convolution_pde_v3_unverified",
   detector:{reason:"hour_choice_context_not_present"},choices:[]
  }],
  [root+"requests/"+sha+".json",{queued_at:"2026-12-09T18:16:23.254Z",force_reanalysis:false}]
 ]);
 const env={BENCHMARK_R2:{
   async get(key){return store.has(key)?{json:async()=>store.get(key)}:null},
   async head(key){return store.has(key)?{key}:null},
   async put(key,content){const row=JSON.parse(content);store.set(key,row);writes.push(key)}
 },NODE_QUEUE:{async send(x){queue.push(x)}}};
 return {env,store,writes,queue,sha};
}
const request=(path,body)=>new Request("https://lab.test"+path,{method:"POST",
 headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
test("latest verified negative choice classification remains visible and explains the reason",async()=>{
 const {env,sha}=fixture();
 const status=await (await nodeStatus(new Request("https://lab.test/api/node-choices?sha="+sha),env)).json();
 assert.equal(status.phase,"not_hour_choice");
 assert.equal(status.reason,"hour_choice_context_not_present");
 assert.equal(status.recognizer_version,"node_choice_fullcatalog_convolution_pde_v3_unverified");
 const html=fs.readFileSync(new URL("worker.js",import.meta.url),"utf8");
 const ui=fs.readFileSync(new URL("node-choice-ui-v1.js",import.meta.url),"utf8");
 assert.ok(html.includes(JSON.stringify(ui).slice(1,-1)),"Compiled Lab must embed the complete current node UI");
 assert.ok(ui.includes('nodeLastPhase="not_hour_choice"'));
 assert.ok(ui.includes('nodeMessage("No selectable choices detected in the supported hour-choice or level-up pedestal layouts.'));
 assert.ok(ui.includes('$("nodepanel").classList.remove("hidden");'));
 assert.ok(ui.includes("Report missed node choices"));
 assert.ok(!ui.includes('}else if(r.phase==="not_hour_choice"){\n    $("nodepanel").classList.add("hidden")'));
});
test("forced recheck bypasses cached unknown only; status stays queued until actual newer result",async()=>{
 const {env,store,queue,sha}=fixture();
 const old=await (await nodeStart(request("/api/node-choices/start",{sha256:sha}),env)).json();
 assert.equal(old.already_processed,true);assert.equal(old.phase,"not_hour_choice");
 assert.equal(queue.length,0);
 const started=await (await nodeStart(request("/api/node-choices/start",{sha256:sha,force:true}),env)).json();
 assert.equal(started.phase,"queued");assert.equal(started.forced,true);
 assert.equal(queue.length,1);assert.equal(queue[0].kind,"node_choice_analyze_v1");
 const pending=await (await nodeStatus(new Request("https://lab.test/api/node-choices?sha="+sha),env)).json();
 assert.equal(pending.phase,"queued");assert.equal(pending.reanalysis_pending,true);
 const prev=store.get(root+"results/"+sha+"/result.json");
 store.set(root+"results/"+sha+"/result.json",{...prev,generated_at:"2099-01-01T00:00:00Z"});
 const complete=await (await nodeStatus(new Request("https://lab.test/api/node-choices?sha="+sha),env)).json();
 assert.equal(complete.phase,"not_hour_choice");
});
test("reporting a missed screen persists provenance without fabricating nodes",async()=>{
 const {env,store,sha}=fixture();
 const saved=await (await nodeReportScreenMiss(request("/api/node-screen-miss",{sha256:sha}),env)).json();
 assert.equal(saved.saved,true);
 const entries=[...store.entries()].filter(([key])=>key.startsWith("annotations/node-choice-screen-misses-v1/"+sha+"/"));
 assert.equal(entries.length,1);
 const record=entries[0][1];
 assert.equal(record.source,"authenticated_screenshot_lab");
 assert.equal(record.claim,"user_reports_three_selectable_nodes_visible");
 assert.equal(record.original_detector_reason,"hour_choice_context_not_present");
 assert.equal(record.automatic_identity_override,false);
 assert.equal(record.labels_and_node_identities_provided,false);
});
test("report does not falsely record a missed choice on an already detected choice screen",async()=>{
 const {env,store,sha}=fixture();
 store.set(root+"results/"+sha+"/result.json",{screen_type:"hour_choice",choices:[{slot:"left"}]});
 const response=await nodeReportScreenMiss(request("/api/node-screen-miss",{sha256:sha}),env);
 assert.equal(response.status,409);
 const body=await response.json();
 assert.match(body.error,/already has a node-review/);
});

test("a two-pedestal Level Up screen is a complete reviewable node result, not a missing hour-choice layout",async()=>{
 const {env,store,queue,sha}=fixture();
 const previous=store.get(root+"results/"+sha+"/result.json");
 store.set(root+"results/"+sha+"/result.json",{...previous,
  generated_at:"2099-01-01T00:00:00Z",
  screen_type:"level_up_choices",
  localizer_version:"levelup_cyan_pedestal_border_pair_v1",
  choices:[
   {slot:"left",slot_index:0,predicted_id:"bazaar:event:mossy-ridge",ranked_candidates:[]},
   {slot:"middle",slot_index:1,predicted_id:"bazaar:event:celestial-conduit",ranked_candidates:[]}
  ],
  image_dimensions:{width:2938,height:1874}});
 const status=await (await nodeStatus(new Request("https://lab.test/api/node-choices?sha="+sha),env)).json();
 assert.equal(status.phase,"complete");
 assert.equal(status.screen_type,"level_up_choices");
 assert.equal(status.choices.length,2);
 const start=await (await nodeStart(request("/api/node-choices/start",{sha256:sha,force:true}),env)).json();
 assert.equal(start.phase,"complete");
 assert.equal(queue.length,0,"Previously accepted level-up results should not be requeued as unknown");
 const miss=await nodeReportScreenMiss(request("/api/node-screen-miss",{sha256:sha}),env);
 assert.equal(miss.status,409);
});
