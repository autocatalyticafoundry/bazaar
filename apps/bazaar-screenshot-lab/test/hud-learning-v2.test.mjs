import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {dirname,resolve} from "node:path";
import {randomUUID} from "node:crypto";

const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const moduleSource=readFileSync(resolve(root,"hud-learning-v2.js"),"utf8");
const worker=readFileSync(resolve(root,"worker.js"),"utf8");
const sha="a".repeat(64),other="b".repeat(64);
const fakeGlyph=new Uint8Array(240);
for(let i=0;i<240;i++)fakeGlyph[i]=i%12>=8||i>220?1:0;
const maskComp={x:0,y:0,width:12,height:20,area:110,mask:fakeGlyph,w:12,h:20};
function testingEnvironment(overrides={}){
 const memory=new Map(),baseline=overrides.baseline===undefined?{
  screen_layout:"board_hud_detected",
  day:3,hour:null,victories:{wins:2,losses:null},bank:{gold:2,income:6},
  health:{current:750,max:null},prestige:null,
  hero:{portrait_detected:true,identity:null,level:null},skills:[{slot:1,identity:null}]
 }:overrides.baseline;
 const bucket={
  get:async key=>memory.has(key)?{
    json:async()=>JSON.parse(memory.get(key)),
    arrayBuffer:async()=>new ArrayBuffer(0)
  }:key==="perception/inputs/"+sha+".png"?{arrayBuffer:async()=>new ArrayBuffer(0)}:null,
  put:async(key,value)=>memory.set(key,typeof value==="string"?value:JSON.stringify(value)),
  delete:async key=>{memory.delete(key)},
  list:async ({prefix})=>({objects:[...memory.keys()].filter(key=>key.startsWith(prefix))
     .map(key=>({key})),truncated:false})
 };
 const fakeImg={width:2048,height:1472,rgb:new Uint8Array(0)};
 const sandbox={
  console,URL,Request,Response,BigInt,Uint8Array,Int32Array,
  crypto:{randomUUID},Number,
  idok:s=>/^[a-f0-9]{64}$/.test(s),
  err:(message,status)=>Response.json({error:message},{status}),
  send:(value)=>Response.json(value),
  readJSON:async(bucket,key)=>memory.has(key)?JSON.parse(memory.get(key)):null,
  hudReadOrAnalyzeV1:async(env,key)=>key===sha?baseline:null,
  parsePNG:async()=>fakeImg,
  hudRGB:(img,x,y)=>[112,128,144],
  hudRect:(img,box)=>box,
  hudComponents:()=>overrides.noSegments?[]:[maskComp],
  hudGlyphBits:c=>c.mask,
  hudTemplateBits:hex=>Array.from({length:240},(_,i)=>Number((BigInt("0x"+hex)>>BigInt(239-i))&1n))
 };
 vm.runInNewContext(moduleSource.replace(/^export /gm,"")+
  ";globalThis.api={hudFeedbackPostV2,hudFeedbackReadV2,hudFeedbackLatestV2,hudApplyFeedbackV2,"+
  "hudLearningExamplesV2,hudLearningSummaryV2,hudLearnSampleV2,hudLearnedDigitPredictionV2,"+
  "hudVisualShadowV2,hudNameSignatureV2,hudHashSceneV2,hudSceneDistanceV2,hudScoreBitsV2,hudHexFromBits,hudStateV2,hudIconScoreV2};",sandbox);
 return {api:sandbox.api,env:{BENCHMARK_R2:bucket},memory,baseline,fakeImg};
}
function post(env,body){
 return new Request("https://lab.test/api/hud-feedback",{method:"POST",
  headers:{"content-type":"application/json"},body:JSON.stringify({sha256:sha,...body})});
}
test("corrected numbers become immutable feedback and learning glyphs only after count agreement",async()=>{
 const {api,env,memory}=testingEnvironment();
 const r=await api.hudFeedbackPostV2(post(env,{field:"day",verdict:"corrected",value:7}),env);
 assert.equal(r.status,200);
 const data=await r.json();
 assert.equal(data.annotations.day.value,7);
 assert.equal(data.training_status,"quarantined_glyph_examples");
 const keys=[...memory.keys()];
 const eventKey=keys.find(x=>x.includes("/events/")),sampleKey=keys.find(x=>x.includes("/examples/"));
 assert.ok(eventKey&&sampleKey);
 const sample=JSON.parse(memory.get(sampleKey));
 assert.equal(sample.truth,7);
 assert.equal(sample.glyphs.length,1);
 assert.equal(sample.glyphs[0].digit,"7");
 assert.equal(sample.glyphs[0].bits.length,60);
 assert.equal(sample.source_sha256,sha);
 const again=await api.hudFeedbackPostV2(post(env,{field:"day",verdict:"not_readable"}),env);
 assert.equal(again.status,200);
 assert.equal([...memory.keys()].filter(x=>x.includes("/events/")).length,2);
 assert.equal(memory.has(sampleKey),false);
 const current=await api.hudFeedbackReadV2(new Request("https://lab.test/api/hud-feedback?sha="+sha),env);
 const state=await current.json();
 assert.equal(state.annotations.day.verdict,"not_readable");
 assert.equal(state.total_immutable_events,2);
});

test("unknown/new screenshot spoof, malformed numbers and confirmation of null are rejected",async()=>{
 const {api,env,memory}=testingEnvironment();
 const bad=await api.hudFeedbackPostV2(post(env,{field:"day",verdict:"corrected",value:9999}),env);
 assert.equal(bad.status,400);
 const guess=await api.hudFeedbackPostV2(post(env,{field:"hour",verdict:"confirmed"}),env);
 assert.equal(guess.status,400);
 const spoof=await api.hudFeedbackPostV2(new Request("https://lab.test/api/hud-feedback",{
  method:"POST",body:JSON.stringify({sha256:other,field:"day",verdict:"corrected",value:5})}),env);
 assert.equal(spoof.status,404);
 assert.equal(memory.size,0);
});

test("ambiguous glyph segmentation never creates a positive training example",async()=>{
 const {api,env,memory}=testingEnvironment({noSegments:true});
 const r=await api.hudFeedbackPostV2(post(env,{field:"day",verdict:"corrected",value:9}),env);
 assert.equal(r.status,200);
 const data=await r.json();
 assert.equal(data.training_status,"glyph_count_mismatch_not_trained");
 assert.equal([...memory.keys()].filter(x=>x.includes("/examples/")).length,0);
 assert.equal([...memory.keys()].filter(x=>x.includes("/events/")).length,1);
});

test("hero/skill names with spaces become source-validated but provisional visual examples",async()=>{
 const {api,env,memory}=testingEnvironment();
 const r=await api.hudFeedbackPostV2(post(env,{field:"hero",verdict:"corrected",value:"Lord Arken"}),env);
 assert.equal(r.status,200);
 const data=await r.json();
 assert.equal(data.annotations.hero.value,"Lord Arken");
 assert.equal(data.training_status,"quarantined_icon_example");
 const example=JSON.parse(memory.get("annotations/hud-v2/examples/hero/"+sha+".json"));
 assert.equal(example.truth,"Lord Arken");
 assert.equal(example.icon_16_rgb4.length,768);
 const r2=await api.hudFeedbackPostV2(post(env,{field:"skill_1",verdict:"corrected",value:"A Major"}),env);
 assert.equal(r2.status,200);
 const data2=await r2.json();
 assert.equal(data2.annotations.skill_1.value,"A Major");
 const updated=api.hudApplyFeedbackV2({screen_layout:"board_hud_detected",hero:{identity:null},skills:[{identity:null}]},
  {hero:{field:"hero",verdict:"corrected",value:"Lord Arken"},
   skill_1:{field:"skill_1",verdict:"corrected",value:"A Major"}});
 assert.equal(updated.hero.identity,"Lord Arken");
 assert.equal(updated.skills[0].identity,"A Major");
});

test("learned numeric templates transfer to different verified scenes, never same or near-duplicate scene",()=>{
 const {api}=testingEnvironment();
 const sample=(scene,source,digit)=>({source_sha256:source,scene_signature:scene,
  glyphs:[{digit,bits:api.hudHexFromBits(fakeGlyph)}]});
 const first=sample("0".repeat(16),other,"1");
 const second=sample("f".repeat(16),"c".repeat(64),"1");
 const target="5".repeat(16),source="d".repeat(64);
 assert.equal(api.hudLearnedDigitPredictionV2([maskComp],[first],source,target),null);
 const prediction=api.hudLearnedDigitPredictionV2([maskComp],[first,second],source,target);
 assert.equal(prediction.value,1);
 assert.equal(prediction.model,"human_feedback_shadow_unpromoted_v2");
 assert.equal(api.hudLearnedDigitPredictionV2([maskComp],[first,second],other,target),null);
 const nearScene=sample("0".repeat(16),"e".repeat(64),"1");
 assert.equal(api.hudLearnedDigitPredictionV2([maskComp],[first,nearScene],source,target),null);
});

test("cross-scene icon matching creates shadow suggestions, not promoted truth",()=>{
 const {api,fakeImg}=testingEnvironment();
 const sig=api.hudNameSignatureV2(fakeImg,"hero");
 const examples=[
  {source_sha256:other,field:"hero",truth:"Lord Arken",scene_signature:"f".repeat(16),icon_16_rgb4:sig},
  {source_sha256:"c".repeat(64),field:"hero",truth:"Lord Arken",scene_signature:"a".repeat(16),icon_16_rgb4:sig}
 ];
 const predictions=api.hudVisualShadowV2(fakeImg,examples,"d".repeat(64));
 assert.equal(predictions.hero.value,"Lord Arken");
 assert.match(predictions.hero.source,/shadow_not_trusted/);
 const own=api.hudVisualShadowV2(fakeImg,examples,other);
 assert.equal(own.hero,undefined);
});

test("HUD state applies saved reviews to displayed numbers and reports only isolated shadow hypotheses",async()=>{
 const {api,env}=testingEnvironment();
 await api.hudFeedbackPostV2(post(env,{field:"health_current",verdict:"corrected",value:800}),env);
 await api.hudFeedbackPostV2(post(env,{field:"bank_gold",verdict:"not_readable"}),env);
 const snapshot=await api.hudStateV2(env,sha);
 assert.equal(snapshot.health.current,800);
 assert.equal(snapshot.bank.gold,null);
 assert.equal(snapshot.bank.income,6);
 assert.equal(snapshot.human_review_status.health_current,"authenticated_human_review");
 assert.equal(snapshot.shadow_hypotheses_not_trusted,true);
 assert.equal(snapshot.learned_labels_never_used_on_same_screenshot,true);
});

test("compiled Worker includes exact v2 module, routes are authenticated, and name UI permits spaces",()=>{
 assert.ok(worker.includes(moduleSource.replace(/^export /gm,"")),"Worker bundle must match HUD learning source");
 for(const method of ["hud","hud-feedback","hud-learning"])
   assert.ok(worker.includes('path==="/api/'+method+'"'));
 assert.ok(worker.indexOf("if(!await authorized(req,env))")<
  worker.indexOf('if(path==="/api/hud-feedback"'));
 const html=JSON.parse(worker.match(/^const PAGE_HTML = ("(?:\\.|[^"\\])*");/s)[1]);
 for(const id of ["hudreview","hudreviewform","hudfield","hudvalue","hudsave","hudconfirm",
  "hudunreadable","hudclear","hudlearning"])assert.ok(html.includes('id="'+id+'"'));
 assert.ok(html.includes('async function hudSubmitReview(verdict)'));
 assert.ok(html.includes('hudSubmitReview("corrected")'));
 assert.ok(html.includes('type="text"'));
});

test("an unrecognized but real uploaded screenshot accepts correction without creating unsafe training samples",async()=>{
 const baseline={screen_layout:"unsupported_or_unlocalized",day:null,hour:null,
  victories:null,bank:null,health:null,prestige:null,hero:null,skills:[]};
 const {api,env,memory}=testingEnvironment({baseline});
 const r=await api.hudFeedbackPostV2(post(env,{field:"day",verdict:"corrected",value:8}),env);
 assert.equal(r.status,200);
 const reply=await r.json();
 assert.equal(reply.annotations.day.value,8);
 assert.equal(reply.training_status,"quarantined_unrecognized_layout_no_visual_training");
 assert.equal([...memory.keys()].filter(x=>x.includes("/events/")).length,1);
 assert.equal([...memory.keys()].filter(x=>x.includes("/examples/")).length,0);
 const state=await api.hudStateV2(env,sha);
 assert.equal(state.day,8);
 assert.equal(state.screen_layout,"unsupported_or_unlocalized");
 assert.equal(state.shadow_hypotheses_not_trusted,true);
});
test("the Lab displays Game-state HUD before upload and allows corrections even on unrecognized HUD scenes",()=>{
 const html=JSON.parse(worker.match(/^const PAGE_HTML = ("(?:\\.|[^"\\])*");/s)[1]);
 assert.ok(html.includes('<section class="panel" id="hudpanel"'),"HUD must not begin hidden");
 assert.ok(!html.includes('<section class="panel hidden" id="hudpanel"'));
 assert.ok(html.includes('href="#hudpanel" class="hud-jump"'),"Discoverable jump link");
 assert.ok(html.includes('id="hudstatus"'),"Visible feedback on empty or unsupported screenshots");
 assert.ok(html.includes('id="hudlast"'),"Direct last-screenshot action");
 assert.ok(html.includes('hudData=report;'));
 assert.ok(!html.includes('if(report.screen_layout!=="board_hud_detected")return;'));
 assert.ok(html.includes('HUD layout not recognized. You can still correct visible values'));
 assert.ok(html.includes('hudData={screen_layout:"unavailable"}'));
 assert.ok(html.includes('hudreview").disabled=false'));
 assert.ok(worker.includes('hud_interface:"always-visible-review-v3"'));
});
