import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {dirname,resolve} from "node:path";
import {randomUUID} from "node:crypto";

const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const moduleSource=readFileSync(resolve(root,"hud-learning-v2.js"),"utf8");
const compiledHud=readFileSync(resolve(root,"worker.js"),"utf8");
const worker=readFileSync(resolve(root,"worker.js"),"utf8");
const sha="a".repeat(64),other="b".repeat(64);
const fakeGlyph=new Uint8Array(240);
for(let i=0;i<240;i++)fakeGlyph[i]=i%12>=8||i>220?1:0;
const maskComp={x:0,y:0,width:12,height:20,area:110,mask:fakeGlyph,w:12,h:20};
function testingEnvironment(overrides={}){
 const memory=new Map(),baseline=overrides.baseline===undefined?{
  screen_layout:"board_hud_detected",pixel_size:{width:2048,height:1472},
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
  console,URL,Request,Response,BigInt,Uint8Array,Int32Array,btoa,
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
  "hudVisualShadowV2,hudNameSignatureV2,hudHashSceneV2,hudSceneDistanceV2,hudScoreBitsV2,hudHexFromBits,hudStateV2,hudIconScoreV2,hudValidBoxV3};",sandbox);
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
 assert.equal(atob(example.icon_32_rgb8_b64).length,3072);
 assert.equal(example.artwork_descriptor_version,"hud_artwork_rgb32_v3");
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
 const baseline={screen_layout:"unsupported_or_unlocalized",pixel_size:{width:2048,height:1472},day:null,hour:null,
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


test("a drawn HUD region is kept in immutable feedback and extracts the chosen glyph pixels",async()=>{
 const {api,env,memory}=testingEnvironment();
 const bbox={x:156,y:652,width:36,height:48};
 const response=await api.hudFeedbackPostV2(post(env,{field:"day",verdict:"corrected",value:8,bbox}),env);
 assert.equal(response.status,200);
 const result=await response.json();
 assert.equal(result.annotations.day.bbox.x,156);
 assert.equal(result.annotations.day.bbox.width,36);
 const sample=JSON.parse(memory.get("annotations/hud-v2/examples/day/"+sha+".json"));
 assert.equal(sample.region_source,"human_drawn");
 assert.equal(sample.bbox.x,156);
 assert.equal(sample.bbox.y,652);
 assert.equal(sample.glyphs[0].digit,"8");
 assert.equal(sample.image_size.width,2048);
 const state=await api.hudStateV2(env,sha);
 assert.equal(state.feedback.annotations.day.bbox.width,36);
 assert.equal(state.day,8);
});
test("HUD rectangles are bounded to the original screenshot and impossible boxes cannot poison corpus",async()=>{
 const {api,env,memory}=testingEnvironment();
 for(const bbox of [
  {x:-2,y:30,width:20,height:20},
  {x:2000,y:1400,width:100,height:100},
  {x:40,y:30,width:0,height:20},
  {x:0,y:0,width:2048,height:1472},
  {x:2.3,y:30,width:35,height:50},
  {x:50,y:40,width:10,height:10,extra:"ignored"},
 ]){
  const r=await api.hudFeedbackPostV2(post(env,{field:"day",verdict:"corrected",value:3,
   bbox}),env);
  assert.equal(r.status,bbox.extra?200:400);
 }
 assert.equal([...memory.keys()].filter(x=>x.includes("/events/")).length,1);
 const saved=JSON.parse([...memory.entries()].find(([k])=>k.includes("/events/"))[1]);
 assert.equal(saved.bbox.x,50);
 assert.equal(saved.bbox.extra,undefined);
});
test("a location without a known value saves a real rectangle, never a fabricated identity or positive training",async()=>{
 const {api,env,memory}=testingEnvironment();
 const box={x:900,y:300,width:88,height:90};
 const noBox=await api.hudFeedbackPostV2(post(env,{field:"skill_1",verdict:"located"}),env);
 assert.equal(noBox.status,400);
 const r=await api.hudFeedbackPostV2(post(env,{field:"skill_1",verdict:"located",bbox:box}),env);
 assert.equal(r.status,200);
 const payload=await r.json();
 assert.equal(payload.annotations.skill_1.value,null);
 assert.equal(payload.annotations.skill_1.verdict,"located");
 assert.equal(payload.annotations.skill_1.bbox.width,88);
 assert.equal([...memory.keys()].filter(k=>k.includes("/examples/")).length,0);
 const state=await api.hudStateV2(env,sha);
 assert.equal(state.skills[0].identity,null);
});
test("human bounding box on unsupported screen is quarantined but can seed a correctly labeled visual example",async()=>{
 const baseline={screen_layout:"unsupported_or_unlocalized",pixel_size:{width:2048,height:1472},
  day:null,hour:null,victories:null,bank:null,health:null,prestige:null,hero:null,skills:[]};
 const {api,env,memory}=testingEnvironment({baseline});
 const box={x:1012,y:1100,width:120,height:145};
 const r=await api.hudFeedbackPostV2(post(env,{field:"hero",verdict:"corrected",value:"Lord Arken",bbox:box}),env);
 assert.equal(r.status,200);
 const result=await r.json();
 assert.equal(result.annotations.hero.bbox.width,120);
 const sample=JSON.parse(memory.get("annotations/hud-v2/examples/hero/"+sha+".json"));
 assert.equal(sample.region_source,"human_drawn");
 assert.equal(sample.source,"human_named_icon_provisional");
 assert.equal(sample.truth,"Lord Arken");
 assert.equal(sample.icon_16_rgb4.length,768);
 // This is an untrusted example, not silently promoted to the recognizer.
 assert.equal((await api.hudStateV2(env,sha)).shadow_hypotheses_not_trusted,true);
});
test("the active HUD interface provides a real screenshot pointer layer and persists its boxes",()=>{
 const html=JSON.parse(compiledHud.match(/^const PAGE_HTML = ("(?:\\.|[^"\\])*");/s)[1]);
 for(const id of ["huddraw","hudworkspace","hudimage","hud-draw-layer","huddrawstatus","hudlocate"])
  assert.ok(html.includes('id="'+id+'"'),"Missing visual HUD drawing UI: "+id);
 for(const token of ['hudDrawPoint(e)','hudDrawRender()','hudLayer.addEventListener("pointerdown"',
  'hudLayer.addEventListener("pointermove"','hudLayer.addEventListener("pointerup"',
  'hudDrawBoxForField(field)','hudSubmitReview("located")',
  'bbox:hudDrawBoxForField(field)','hudShowImage(currentSha)'])
  assert.ok(html.includes(token),"Missing HUD drawing behavior: "+token);
 // The html is embedded as a string. Verify its script is syntactically valid.
 const script=html.split("<script>")[1]?.split("</script>")[0];
 assert.ok(script);
 assert.doesNotThrow(()=>new vm.Script(script),"HUD inline JavaScript must compile");
 assert.match(compiledHud,/hudValidBoxV3/);
});


test("multiple skill icons have separately drawn regions, names, and isolated training samples",async()=>{
 const {api,env,memory}=testingEnvironment();
 const second={x:615,y:1120,width:75,height:75};
 const eighth={x:1280,y:1120,width:75,height:75};
 const a=await api.hudFeedbackPostV2(post(env,{field:"skill_2",verdict:"corrected",
  value:"First Aid",bbox:second}),env);
 const b=await api.hudFeedbackPostV2(post(env,{field:"skill_8",verdict:"corrected",
  value:"Last Stand",bbox:eighth}),env);
 assert.equal(a.status,200);
 assert.equal(b.status,200);
 const report=await api.hudStateV2(env,sha);
 assert.equal(report.skills[1].identity,"First Aid");
 assert.equal(report.skills[7].identity,"Last Stand");
 assert.equal(report.feedback.annotations.skill_2.bbox.x,615);
 assert.equal(report.feedback.annotations.skill_8.bbox.x,1280);
 assert.equal(JSON.parse(memory.get("annotations/hud-v2/examples/skill_2/"+sha+".json")).truth,"First Aid");
 assert.equal(JSON.parse(memory.get("annotations/hud-v2/examples/skill_8/"+sha+".json")).region_source,"human_drawn");
 const html=JSON.parse(worker.match(/^const PAGE_HTML = ("(?:\\.|[^"\\])*");/s)[1]);
 for(let i=1;i<=8;i++)assert.ok(html.includes('<option value="skill_'+i+'">Skill '+i+' name</option>'));
 assert.ok(html.includes('const slot=/^skill_([1-8])$/.exec(field)'));
});

test("losses are calculated from final reviewed Day minus Victories, never hand-entered",async()=>{
 const {api,env}=testingEnvironment();
 const d=await api.hudFeedbackPostV2(post(env,{field:"day",verdict:"corrected",value:5}),env);
 assert.equal(d.status,200);
 const w=await api.hudFeedbackPostV2(post(env,{field:"wins",verdict:"corrected",value:2}),env);
 assert.equal(w.status,200);
 const state=api.hudApplyFeedbackV2({day:3,hour:null,victories:{wins:1,losses:99},
   health:{current:750,max:1500}}, {
   day:{field:"day",verdict:"corrected",value:5},
   wins:{field:"wins",verdict:"corrected",value:2}
 });
 assert.equal(state.victories.losses,3);
 assert.equal(state.victories.losses_source,"derived_day_minus_victories");
 assert.deepEqual(Object.keys(state.health),["current"]);
 assert.equal(state.hour_visual_semantics.measurement,"lit_clock_ticks");
 assert.equal(state.hour_visual_semantics.not_digit_ocr,true);
 const noLoss=await api.hudFeedbackPostV2(post(env,{field:"losses",verdict:"corrected",value:2}),env);
 assert.equal(noLoss.status,400);
 const noMax=await api.hudFeedbackPostV2(post(env,{field:"health_max",verdict:"corrected",value:1000}),env);
 assert.equal(noMax.status,400);
});
test("hour is a visual tick count, not an OCR glyph; it can still be corrected by review",async()=>{
 const {api,env}=testingEnvironment();
 const result=await api.hudFeedbackPostV2(post(env,{field:"hour",verdict:"corrected",value:6,
   bbox:{x:100,y:800,width:220,height:260}}),env);
 assert.equal(result.status,200);
 const state=api.hudApplyFeedbackV2({hour:null,day:null}, {
   hour:{field:"hour",verdict:"corrected",value:6}
 });
 assert.equal(state.hour,6);
 assert.equal(state.hour_visual_semantics.measurement,"lit_clock_ticks");
 assert.equal(state.hour_visual_semantics.state,"human_reviewed_or_visual_candidate");
 const feedback=await result.json();
 assert.equal(feedback.annotations.hour.value,6);
 assert.equal(feedback.training_status,"quarantined_non_ocr_visual_example");
});
