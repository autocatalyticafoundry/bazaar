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
  readJSON:async(bucket,key)=>key==="node/results/"+sha+".json"?(config.node===undefined?node:config.node):(R2[key]??null)
 };
 const source=moduleSource.replace(/^export /gm,"");
 vm.runInNewContext(source+"\nglobalThis.api={formatBazaarSelectorTextV1,buildBazaarSelectorExportV1,bazaarSelectorTextExportV1};",sandbox);
 return sandbox.api;
}

test("complete .txt contains all card decisions and source gameplay preview",()=>{
 const report=harness().formatBazaarSelectorTextV1({
 sha256:sha,generated_at:"2026-12-17T22:00:00Z",
 names:{[ITEM_ID]:"Dragon Statue"},previews:{[ITEM_ID]:R2[PREVIEW_KEY].items[0]},
 items:{present:true,mode:"v6",result:fixtureRun.result,width:2862,height:1930,
 complete:true,feedback,regions:fixtureRun.runs.map((r,i)=>({
 ...r,detail:R2["debug/screen/"+sha+"/region-0"+(i+1)+".json"],localization_source:"ordinary"}))},
 nodes:{present:true,screen_type:"hour_choice",raw:node,choices:node.choices,feedback:nodeFeedback,
 manual_missing:{annotations:[{slot:"middle",name:"Mossy Ridge",actual_canonical_id:"bazaar:location:mossy-ridge",bbox:{x:1,y:2,width:3,height:4}}]}},
 future:{skills:{status:"not_captured"},day_hour:{status:"not_captured"},win_loss:{status:"not_captured"},gold:{status:"not_captured"}}
 });
 assert.match(report,/BAZAAR \| SCREENSHOT SELECTOR EXPORT/);
 assert.match(report,/Human confirmed prediction/);
 assert.match(report,/Human rejected prediction; true identity unknown/);
 assert.match(report,/Dragon Statue \[bazaar:item:dragon-statue\]/);
 assert.match(report,/Panpipes \[bazaar:item:panpipes\]/);
 assert.match(report,/A source gameplay preview/);
 assert.match(report,/full stored list/);
 assert.match(report,/Fused final ranked candidates/);
 assert.match(report,/Coarse 4px prefilter shortlist/);
 assert.match(report,/=== SELECTABLE NODES \/ EVENTS ===/);
 assert.match(report,/Mossy Ridge/);
 for(const title of ["SKILLS","DAY & HOUR","WIN & LOSS","GOLD"]){
  assert.ok(report.includes("["+title+"]"));
 }
 assert.match(report,/Not captured by the current screenshot pipeline/);
 assert.doesNotMatch(report,/Bearer /);
});

test("future sections accept actual captured structured data without format migration",()=>{
 const result=harness().formatBazaarSelectorTextV1({
 sha256:sha,future:{
 skills:{status:"captured",data:{names:["A Major","B Major"]}},
 day_hour:{status:"captured",data:{day:6,hour:11}},
 win_loss:{status:"captured",data:{wins:3,losses:2}},
 gold:{status:"captured",data:{amount:24}}
 }});
 assert.match(result,/names: \["A Major","B Major"\]/);
 assert.match(result,/day: 6/);
 assert.match(result,/hour: 11/);
 assert.match(result,/wins: 3/);
 assert.match(result,/losses: 2/);
 assert.match(result,/amount: 24/);
 assert.equal((result.match(/Status: Captured/g)||[]).length,4);
});

test("authenticated handler creates downloadable text server-side with no-store headers",async()=>{
 const handler=harness().bazaarSelectorTextExportV1;
 const res=await handler(new Request("https://bazaar.test/api/export.txt?sha="+sha),{BENCHMARK_R2:{}});
 assert.equal(res.status,200);
 assert.match(res.headers.get("content-type"),/^text\/plain; charset=utf-8/);
 assert.match(res.headers.get("content-disposition"),/attachment; filename="bazaar-selector-aaaaaaaaaaaa\.txt"/);
 assert.equal(res.headers.get("cache-control"),"private, no-store");
 const txt=await res.text();
 assert.match(txt,/Dragon Statue/);
 assert.match(txt,/Node choices detected: 1/);
 assert.match(txt,/Human feedback events: 4/);
 assert.match(txt,/END OF BAZAAR SELECTOR EXPORT/);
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
 assert.match(await drawnNodeOnly.text(),/Manually drawn node regions: 1/);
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
});
