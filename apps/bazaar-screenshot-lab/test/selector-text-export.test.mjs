import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {resolve,dirname} from "node:path";

const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const moduleSource=readFileSync(resolve(root,"export-text-v1.js"),"utf8");
const workerSource=readFileSync(resolve(root,"worker.js"),"utf8");
const sha="a".repeat(64);
const PREVIEW_KEY="catalogue/the-dragons-patch203-gameplay-previews-v1.json";
const ITEM_ID="bazaar:item:dragon-statue";
const OTHER_ID="bazaar:item:panpipes";
const NODE_ID="bazaar:event:celestial-conduit";
const region01={
 region_id:"region-01",bbox:{x:100,y:200,width:120,height:240},
 ranked_top:[{canonical_entity_id:ITEM_ID,score:0.8,canonical_visual_asset:"art/dragon.webp"}]
};
const region02={
 region_id:"region-02",bbox:{x:300,y:200,width:120,height:240},
 ranked_top:[{canonical_entity_id:"bazaar:item:wolf",score:0.6,canonical_visual_asset:"art/wolf.webp"}]
};
const refine=id=>({ranking:{
 fusion:[{canonical_entity_id:id,score:0.83}],
 res32:[{canonical_entity_id:id,score:0.84}],
 res16:[{canonical_entity_id:id,score:0.79}],
 no_pde32:[{canonical_entity_id:id,score:0.8}],
 pde_only32:[{canonical_entity_id:id,score:0.78}]
},component_details:[{asset:"art",components32:{gaussian:0.9}}],compared:42});
const fixtureRun={
 complete:true,mode:"v6",base:"debug/screen/"+sha+"/",located:{
 width:2862,height:1930,regions:[
 {region_id:"region-01",source:"ordinary"},
 {region_id:"region-02",source:"ordinary"}]},
 result:{version:"region-fullcatalog-convolution-typed-item-v2",
 type_manifest_key:"catalogue/canonical-entity-types-dragons-active-v1.json",candidate_universe:1195},
 runs:[{region:region01,refined:refine(ITEM_ID)},{region:region02,refined:refine("bazaar:item:wolf")}]
};
const feedback={
 coverage_confirmed:true,
 annotations:{"region-01":{verdict:"correct",actual_canonical_id:ITEM_ID,recorded_at:"2026-12-17T22:00:00Z"},
 "region-02":{verdict:"incorrect",actual_canonical_id:null,recorded_at:"2026-12-17T22:01:00Z"}},
 missing:[{manual_id:"missing-123",bbox:{x:1000,y:400,width:150,height:220},actual_canonical_id:OTHER_ID}],
 evaluation:{total_immutable_feedback_events:4,counts:{reviewed_detected:2,correct_top1:1,wrong_top1:1,wrong_identity_unknown:1}}
};
const node={
 screen_type:"hour_choice",recognizer_version:"bazaar-node-v4",reference_catalogue:"reference-nodes-v1",
 choices:[{slot:"left",predicted_id:NODE_ID,bbox:{x:30,y:40,width:100,height:150},
 ranked_candidates:[{canonical_id:NODE_ID,score:0.74}]}]
};
const nodeFeedback={
 annotations:{left:{verdict:"incorrect",actual_canonical_id:"bazaar:event:mossy-ridge",recorded_at:"2026-12-17T22:00:00Z"}}
};
const R2={
 [PREVIEW_KEY]:{items:[{canonical_entity_id:ITEM_ID,name:"Dragon Statue",source_card_id:"db-id",source_tier_marker:"GOLD",
 listing_effects_preview:"A source gameplay preview",source_text_truncated_at_320_chars:false}]},
 ["debug/screen/"+sha+"/region-01.json"]:{top:region01.ranked_top,coarse_top:[["art/dragon.webp",0.81]],compared:48},
 ["debug/screen/"+sha+"/region-02.json"]:{top:region02.ranked_top,coarse_top:[],compared:48}
};

function harness(config={}){
 const sandbox={
  console,Request,Response,URL,TextEncoder,
  idok:s=>/^[a-f0-9]{64}$/.test(s),
  err:(message,status)=>Response.json({error:message},{status}),
  feedbackRun:async()=>config.run===undefined?fixtureRun:config.run,
  feedbackPublicState:async()=>feedback,
  nodeResultKey:id=>"node/results/"+id+".json",
  nodeMissingState:async()=>config.missing===undefined?({annotations:[{slot:"middle",bbox:{x:20,y:30,width:100,height:120},actual_canonical_id:"bazaar:location:mossy-ridge",name:"Mossy Ridge"}]}):config.missing,
  nodeRecognizedScreen:kind=>kind==="hour_choice"||kind==="level_up_choices",
  nodeFeedbackState:async()=>nodeFeedback,
  hudReadOrAnalyzeV1:async()=>{if(config.hudError)throw Error("simulated PNG decoding failure");return config.hud||null},
  readJSON:async(bucket,key)=>key==="node/results/"+sha+".json"?(config.node===undefined?node:config.node):(R2[key]??null)
 };
 const source=moduleSource.replace(/^export /gm,"");
 vm.runInNewContext(source+"\nglobalThis.api={formatBazaarSelectorTextV1,buildBazaarSelectorExportV1,bazaarSelectorTextExportV1};",sandbox);
 return sandbox.api;
}

function exampleSnapshot(options={}){
 const selectedFeedback=options.feedback===undefined?feedback:options.feedback;
 const selectedNode=options.node===undefined?node:options.node;
 const selectedNodeFeedback=options.nodeFeedback===undefined?nodeFeedback:options.nodeFeedback;
 const selectedDrawn=options.drawn===undefined?{
  annotations:[{slot:"middle",name:"Mossy Ridge",actual_canonical_id:"bazaar:location:mossy-ridge",
   bbox:{x:1,y:2,width:3,height:4}}]}:options.drawn;
 return {
  sha256:sha,generated_at:"2026-12-17T22:00:00Z",
  names:{[ITEM_ID]:"Dragon Statue"},
  previews:{[ITEM_ID]:R2[PREVIEW_KEY].items[0]},
  items:{present:true,mode:"v6",result:fixtureRun.result,width:2862,height:1930,
   complete:true,feedback:selectedFeedback,regions:fixtureRun.runs.map((r,i)=>({
    ...r,detail:R2["debug/screen/"+sha+"/region-0"+(i+1)+".json"],localization_source:"ordinary"}))},
  nodes:{present:true,screen_type:"hour_choice",raw:selectedNode,choices:selectedNode?.choices||[],
   feedback:selectedNodeFeedback,manual_missing:selectedDrawn},
  future:options.future||{skills:{status:"not_captured"},day_hour:{status:"not_captured"},
   win_loss:{status:"not_captured"},gold:{status:"not_captured"}}
 };
}

test("TXT contains only top identified objects, human corrections, and named misses",()=>{
 const report=harness().formatBazaarSelectorTextV1(exampleSnapshot());
 assert.match(report,/BAZAAR — IDENTIFIED OBJECTS/);
 assert.match(report,/ITEMS\n1\. Dragon Statue \(confirmed\)\n2\. Panpipes \(manually identified\)/);
 assert.match(report,/NODES\nLEFT: Mossy Ridge \(corrected\)\nMIDDLE: Mossy Ridge \(manually identified\)/);
 assert.doesNotMatch(report,/Wolf/); // incorrect without a true identity MUST NOT be returned
 for(const needle of [
  "bazaar:item:","ranked candidates","shortlist","similarity","score","Bounding box",
  "coarse","Preview","art/dragon","recognizer_version","Generated","SHA-256",
  "manually drawn","Status: Not captured","32px","END OF BAZAAR"])assert.ok(
   !report.includes(needle),"Unexpected diagnostic data: "+needle);
 for(const future of ["SKILLS","DAY & HOUR","WIN & LOSS","GOLD"])assert.ok(
   !report.includes(future),"Empty future category must be omitted: "+future);
 assert.ok(report.length<400,"Object list must be concise, not a diagnostic dump");
});

test("human corrections outrank automatic top-1; false positives excluded; duplicates preserved",()=>{
 const base=exampleSnapshot({feedback:{
  annotations:{"region-01":{verdict:"incorrect",actual_canonical_id:OTHER_ID}},
  missing:[],coverage_confirmed:false}});
 const corrected=harness().formatBazaarSelectorTextV1(base);
 assert.match(corrected,/1\. Panpipes \(corrected\)/);
 assert.match(corrected,/2\. Wolf \(predicted\)/);
 assert.doesNotMatch(corrected,/Dragon Statue/);
 const noCard=harness().formatBazaarSelectorTextV1(exampleSnapshot({feedback:{
  annotations:{"region-01":{verdict:"not_card"},"region-02":{verdict:"not_card"}},
  missing:[]}}));
 assert.doesNotMatch(noCard,/ITEMS/);
 assert.doesNotMatch(noCard,/Dragon Statue|Wolf/);
 const duplicate=exampleSnapshot({feedback:{annotations:{},missing:[]}});
 duplicate.items.regions.push(duplicate.items.regions[0]);
 const names=harness().formatBazaarSelectorTextV1(duplicate);
 assert.match(names,/1\. Dragon Statue \(predicted\)/);
 assert.match(names,/3\. Dragon Statue \(predicted\)/);
});

test("node manual selection overrides matching slot; unknown rejected nodes are omitted",()=>{
 const leftManuallyDrawn=exampleSnapshot({drawn:{annotations:[
  {slot:"left",name:"Kina",actual_canonical_id:"bazaar:merchant:kina"},
  {slot:"right",name:"Celestial Conduit",actual_canonical_id:"bazaar:event:celestial-conduit"}
 ]}});
 const report=harness().formatBazaarSelectorTextV1(leftManuallyDrawn);
 assert.match(report,/LEFT: Kina \(manually identified\)/);
 assert.match(report,/RIGHT: Celestial Conduit \(manually identified\)/);
 assert.doesNotMatch(report,/LEFT: Mossy Ridge/);
 const rejected=exampleSnapshot({nodeFeedback:{annotations:{left:{verdict:"incorrect",actual_canonical_id:null}}},
 drawn:{annotations:[]}});
 const txt=harness().formatBazaarSelectorTextV1(rejected);
 assert.doesNotMatch(txt,/NODES/);
 assert.doesNotMatch(txt,/Celestial Conduit/);
});

test("only actually captured future game-state values appear",()=>{
 const result=harness().formatBazaarSelectorTextV1({
 sha256:sha,future:{
 skills:{status:"captured",data:["A Major","B Major"]},
 day_hour:{status:"captured",data:{day:6,hour:11}},
 win_loss:{status:"captured",data:{wins:3,losses:2}},
 gold:{status:"captured",data:{amount:24}}
 }});
 assert.match(result,/SKILLS\n- A Major\n- B Major/);
 assert.match(result,/DAY & HOUR\nDay: 6\nHour: 11/);
 assert.match(result,/WIN & LOSS\nWins: 3\nLosses: 2/);
 assert.match(result,/GOLD\nAmount: 24/);
 assert.doesNotMatch(result,/Status: Captured|Not captured|Not available/);
});

test("authenticated handler downloads a short recognized-object list, not candidate diagnostics",async()=>{
 const handler=harness().bazaarSelectorTextExportV1;
 const res=await handler(new Request("https://bazaar.test/api/export.txt?sha="+sha),{BENCHMARK_R2:{}});
 assert.equal(res.status,200);
 assert.match(res.headers.get("content-type"),/^text\/plain; charset=utf-8/);
 assert.match(res.headers.get("content-disposition"),/attachment; filename="bazaar-selector-aaaaaaaaaaaa\.txt"/);
 assert.equal(res.headers.get("cache-control"),"private, no-store");
 const txt=await res.text();
 assert.match(txt,/BAZAAR — IDENTIFIED OBJECTS/);
 assert.match(txt,/Dragon Statue \(confirmed\)/);
 assert.match(txt,/Panpipes \(manually identified\)/);
 assert.match(txt,/LEFT: Mossy Ridge \(corrected\)/);
 assert.doesNotMatch(txt,/top16|coarse|score|rank|SHA-256|source_art_url/);
 assert.ok(txt.length<500);
});

test("rejects invalid SHA, incomplete item job, absent screenshot",async()=>{
 const invalid=await harness().bazaarSelectorTextExportV1(new Request("https://bazaar.test/api/export.txt?sha=abc"),{BENCHMARK_R2:{}});
 assert.equal(invalid.status,400);
 const pending=await harness({run:{...fixtureRun,complete:false}}).bazaarSelectorTextExportV1(new Request("https://bazaar.test/api/export.txt?sha="+sha),{BENCHMARK_R2:{}});
 assert.equal(pending.status,409);
 const absent=await harness({run:null,node:null,missing:{annotations:[]}}).bazaarSelectorTextExportV1(new Request("https://bazaar.test/api/export.txt?sha="+sha),{BENCHMARK_R2:{}});
 assert.equal(absent.status,404);
 const drawnNodeOnly=await harness({run:null,node:null}).bazaarSelectorTextExportV1(new Request("https://bazaar.test/api/export.txt?sha="+sha),{BENCHMARK_R2:{}});
 assert.equal(drawnNodeOnly.status,200);
 assert.match(await drawnNodeOnly.text(),/MIDDLE: Mossy Ridge \(manually identified\)/);
});

test("compiled Worker keeps server module intact and export behind private authorization",()=>{
 const embedded=moduleSource.replace(/^export /gm,"");
 assert.ok(workerSource.includes(embedded),"Compiled Worker must contain the identical versioned export core");
 assert.match(workerSource,/if\(path==="\/api\/export\.txt"&&req\.method==="GET"\)return await bazaarSelectorTextExportV1\(req,env\)/);
 assert.ok(workerSource.indexOf("if(!await authorized(req,env))")<workerSource.indexOf('if(path==="/api/export.txt"'));
 const html=JSON.parse(workerSource.match(/^const PAGE_HTML = ("(?:\\.|[^"\\])*");/s)[1]);
 assert.ok(html.includes('id="downloadtxt"'));
 assert.ok(html.includes('Download .txt'));
 assert.ok(html.includes('fetch("/api/export.txt?sha="'));
 assert.ok(html.includes('headers:auth()'));
 assert.ok(html.includes('await response.blob()'));
 assert.ok(html.includes('await feedbackQueued.catch(()=>{})'));
 assert.ok(html.includes("The .txt lists only identified items and nodes"));
 assert.ok(workerSource.includes('selector_text_export:"identified-objects-v2"'));
});

test("TXT uses recognized HUD facts without diagnostics or invented unknown values",async()=>{
 const recognized={screen_layout:"board_hud_detected",day:3,hour:null,victories:{wins:2,losses:null},
  bank:{gold:2,income:6},health:{current:750,max:null},hero:{identity:null},skills:[{identity:null}]};
 const handler=harness({hud:recognized}).bazaarSelectorTextExportV1;
 const response=await handler(new Request("https://bazaar.test/api/export.txt?sha="+sha),{BENCHMARK_R2:{}});
 assert.equal(response.status,200);
 const txt=await response.text();
 assert.match(txt,/DAY & HOUR\nDay: 3/);
 assert.match(txt,/WIN & LOSS\nWins: 2/);
 assert.match(txt,/GOLD\nBank Gold: 2\nIncome: 6/);
 assert.match(txt,/CURRENT HEALTH\nCurrent: 750/);
 assert.doesNotMatch(txt,/SKILLS\n|HERO\n|Hour:|Losses:|Max:|bounding box|diagnostics/);
});

test("optional HUD decoding failures never block the existing card and node TXT",async()=>{
 const r=await harness({hudError:true}).bazaarSelectorTextExportV1(new Request("https://bazaar.test/api/export.txt?sha="+sha),{BENCHMARK_R2:{}});
 assert.equal(r.status,200);
 const txt=await r.text();
 assert.match(txt,/ITEMS/);
 assert.match(txt,/Dragon Statue/);
 assert.match(txt,/NODES/);
 assert.doesNotMatch(txt,/DAY & HOUR|CURRENT HEALTH|GOLD\n/);
});
