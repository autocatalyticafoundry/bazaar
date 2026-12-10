// Bazaar human-feedback v1. Append-only R2 events + automatically rebuilt evaluation.
// Human labels are strictly excluded from the inference/matcher path.
const FEEDBACK_ROOT="annotations/feedback-v1/";
const FEEDBACK_ENGINE="bazaar-recognition-coarse-v6-20261204";
const FEEDBACK_CATALOG="catalogue/canonical-entity-types-v1.json";
const FEEDBACK_VERIFIED_OVERLAY="catalogue/verified-item-id-overlay-v1.json";
const FEEDBACK_MAX_BATCH=40;
// Immutable recognition artifacts and canonical IDs can be reused across feedback requests.
// Keep bounded per-isolate caches, never cache mutable human labels/evaluations.
const FEEDBACK_RUN_CACHE=new Map();
let FEEDBACK_CATALOG_CACHE=null;

const FEEDBACK_ID=/^bazaar:item:[a-z0-9][a-z0-9-]*$/;
function feedbackRunCatalogue(run){
 return run?.result?.type_manifest_key==="catalogue/canonical-entity-types-dragons-active-v1.json"?"dragons-active-v1":"repaired-v3";
}
function feedbackPretty(id){return String(id||"").replace(/^bazaar:item:/,"").split("-").map(x=>x.charAt(0).toUpperCase()+x.slice(1)).join(" ")}
function feedbackBox(x,width,height){
 if(!x||!Number.isFinite(width)||!Number.isFinite(height))return null;
 const vals=["x","y","width","height"].map(k=>Number(x[k]));
 if(!vals.every(Number.isInteger))return null;
 const [px,py,w,h]=vals;
 if(px<0||py<0||w<14||h<14||px+w>width+1||py+h>height+1)return null;
 return {x:px,y:py,width:w,height:h};
}
async function feedbackCatalog(env){
 if(FEEDBACK_CATALOG_CACHE)return FEEDBACK_CATALOG_CACHE;
 FEEDBACK_CATALOG_CACHE=(async()=>{
   const doc=await readJSON(env.BENCHMARK_R2,FEEDBACK_CATALOG);
   if(!doc?.records)throw new Error("Canonical catalogue unavailable");
   const items=doc.records.filter(x=>x.entity_type==="item"&&FEEDBACK_ID.test(x.canonical_entity_id));
   const byId=new Map(items.map(x=>[x.canonical_entity_id,{id:x.canonical_entity_id,label:feedbackPretty(x.canonical_entity_id)}]));
   // Independently verified new game items may predate the visual-art corpus.
   // These IDs are valid human corrections, but not extra production matcher references.
   const overlay=await readJSON(env.BENCHMARK_R2,FEEDBACK_VERIFIED_OVERLAY);
   if(overlay?.schema_version===1&&overlay.kind==="externally_verified_item_id_overlay_v1"&&Array.isArray(overlay.records)){
     for(const x of overlay.records){
       if(x?.verified===true&&x.entity_type==="item"&&FEEDBACK_ID.test(x.canonical_entity_id)&&!byId.has(x.canonical_entity_id))
         byId.set(x.canonical_entity_id,{id:x.canonical_entity_id,label:typeof x.label==="string"&&x.label.trim()?x.label.trim():feedbackPretty(x.canonical_entity_id)});
     }
   }
   const list=[...byId.values()].sort((a,b)=>a.label.localeCompare(b.label));
   return {items:list,ids:new Set(byId.keys())};
 })().catch(e=>{FEEDBACK_CATALOG_CACHE=null;throw e});
 return FEEDBACK_CATALOG_CACHE;
}
async function feedbackRun(env,sha){
 if(!idok(sha))return null;
 if(FEEDBACK_RUN_CACHE.has(sha))return FEEDBACK_RUN_CACHE.get(sha);
 const promise=(async()=>{
 const mode=await resolveRecognitionMode(env,sha);
 const base=objBase(sha,mode),multiscale_base=msBase(sha,mode);
 const location_base=localizationBase(sha,mode);
 const result=await readJSON(env.BENCHMARK_R2,base+"result.json");
 if(!result?.regions?.length)return null;
 const located=await readJSON(env.BENCHMARK_R2,location_base+"regions.json");
 if(!located?.width||!located?.height)return null;
 const refined=await Promise.all(result.regions.map(r=>readJSON(env.BENCHMARK_R2,multiscale_base+r.region_id+".json")));
 const runs=result.regions.map((r,i)=>({region:r,refined:refined[i]}));
 return {result,located,runs,mode,base,multiscale_base,location_base,complete:runs.every(r=>r.refined?.ranking?.fusion?.length)};
 })();
 FEEDBACK_RUN_CACHE.set(sha,promise);
 if(FEEDBACK_RUN_CACHE.size>8)FEEDBACK_RUN_CACHE.delete(FEEDBACK_RUN_CACHE.keys().next().value);
 try{const value=await promise;if(!value||!value.complete)FEEDBACK_RUN_CACHE.delete(sha);return value}
 catch(e){FEEDBACK_RUN_CACHE.delete(sha);throw e}
}
function feedbackPrediction(runRegion){
 const r=runRegion.region,m=runRegion.refined;
 const fusion=m?.ranking?.fusion||[];
 const winner=fusion[0]||r.ranked_top?.[0];
 return {top1:winner?.canonical_entity_id||null,
   top1_similarity:typeof winner?.score==="number"?winner.score:null,
   top3:(fusion.length?fusion:r.ranked_top||[]).slice(0,3).map(x=>({id:x.canonical_entity_id,similarity:x.score})),
   top16:r.ranked_top?.[0]?.canonical_entity_id||null,
   top32:m?.ranking?.res32?.[0]?.canonical_entity_id||null};
}
function feedbackLatest(events){
 const byRegion=new Map(),missing=new Map();let coverage=null;
 const sorted=[...events].sort((a,b)=>(Number(a.feedback_revision)||0)-(Number(b.feedback_revision)||0)||
   (Number(a.feedback_order)||0)-(Number(b.feedback_order)||0)||
   String(a.recorded_at||"").localeCompare(String(b.recorded_at||""))||String(a.event_id||"").localeCompare(String(b.event_id||"")));
 for(const e of sorted){
   if(e.type==="region")byRegion.set(e.region_id,e);
   if(e.type==="missing"){if(e.action==="remove")missing.delete(e.manual_id);else missing.set(e.manual_id,e);}
   if(e.type==="coverage")coverage=e;
 }
 return {byRegion,missing,coverage,event_count:events.length};
}
async function feedbackEvents(env,sha){
 const prefix=FEEDBACK_ROOT+sha+"/events/";
 const records=[];let cursor=null,rounds=0;
 do{
   const page=await env.BENCHMARK_R2.list({prefix,limit:1000,...(cursor?{cursor}:{})});
   const values=await Promise.all((page.objects||[]).map(o=>readJSON(env.BENCHMARK_R2,o.key)));
   for(const v of values)if(v?.event_id&&v.screenshot_sha256===sha)records.push(v);
   cursor=page.truncated?page.cursor:null;
   if(++rounds>10)throw new Error("Feedback history too large for this endpoint");
 }while(cursor);
 return records;
}
function feedbackDiagnostic(actual,reg,ms){
 const sixteen=reg?.top||reg?.ranked_top||[];
 const thirtytwo=ms?.ranking?.res32||[];
 const fusion=ms?.ranking?.fusion||[];
 const idx=a=>a.findIndex(x=>x.canonical_entity_id===actual)+1;
 const rank16=idx(sixteen),rank32=idx(thirtytwo),rankFusion=idx(fusion);
 let cause="unclassified";
 if(!rank16&&!rank32)cause="not_retrieved_by_shortlists";
 else if(!rank16&&rank32)cause="missed_16px_shortlist_recovered_32px";
 else if(rank16&&!rank32)cause="missing_from_32px_candidates";
 else if(rank16===1&&rankFusion!==1)cause="32px_fusion_regression";
 else if(rank16>1&&rankFusion>1)cause="fine_scoring_or_fusion_rank_error";
 else if(rankFusion>1)cause="fusion_rank_error";
 return {stage:cause,rank16:rank16||null,rank32:rank32||null,rank_fusion:rankFusion||null};
}
async function feedbackEvaluate(env,sha,run,events){
 const latest=feedbackLatest(events);
 const userEntries=[];
 const counts={detected_regions:run.runs.length,reviewed_detected:0,correct_top1:0,wrong_top1:0,wrong_identity_unknown:0,known_identity_reviews:0,false_positive_boxes:0,manual_missed_cards:latest.missing.size,manual_missed_with_identity:0,true_detected_reviews:0,truth_in_top3:0,shortlist_misses:0,refinement_regressions:0};
 const stageCounts={};
 for(const {region:r,refined:m} of run.runs){
   const ev=latest.byRegion.get(r.region_id);
   if(!ev)continue;
   counts.reviewed_detected++;
   const prediction=feedbackPrediction({region:r,refined:m});
   if(ev.verdict==="not_card"){
     counts.false_positive_boxes++;userEntries.push({region_id:r.region_id,verdict:"not_card",bbox:r.bbox,predicted:prediction.top1,stage:"localization_false_positive",event_id:ev.event_id});
     stageCounts.localization_false_positive=(stageCounts.localization_false_positive||0)+1;continue;
   }
   counts.true_detected_reviews++;
   // A rejection without a replacement ID is a verified negative example,
    // never an invented positive identity or a shortlist retrieval failure.
    if(ev.verdict==="incorrect"&&!ev.actual_canonical_id){
      counts.wrong_top1++;counts.wrong_identity_unknown++;
      stageCounts.top1_rejected_identity_unknown=(stageCounts.top1_rejected_identity_unknown||0)+1;
      userEntries.push({region_id:r.region_id,verdict:"incorrect",bbox:r.bbox,
        truth:null,known_identity:false,predicted:prediction.top1,correct:false,
        top3_contains_truth:null,stage:"top1_rejected_identity_unknown",
        rank16:null,rank32:null,rank_fusion:null,event_id:ev.event_id});
      continue;
    }
    counts.known_identity_reviews++;
    const truth=ev.actual_canonical_id;
   const correct=prediction.top1===truth;
   if(correct)counts.correct_top1++;else counts.wrong_top1++;
   if(prediction.top3.some(x=>x.id===truth))counts.truth_in_top3++;
   let diagnostic={stage:"correct",rank16:null,rank32:null,rank_fusion:1};
   if(!correct){
     const candidate=await readJSON(env.BENCHMARK_R2,run.base+r.region_id+".json");
     diagnostic=feedbackDiagnostic(truth,candidate,m);
     if(!diagnostic.rank16&&!diagnostic.rank32)counts.shortlist_misses++;
     if(diagnostic.stage==="32px_fusion_regression")counts.refinement_regressions++;
   }
   stageCounts[diagnostic.stage]=(stageCounts[diagnostic.stage]||0)+1;
   userEntries.push({region_id:r.region_id,verdict:ev.verdict,bbox:r.bbox,truth,predicted:prediction.top1,correct,top3_contains_truth:prediction.top3.some(x=>x.id===truth),...diagnostic,event_id:ev.event_id});
 }
 const manual=[...latest.missing.values()].map(e=>({manual_id:e.manual_id,bbox:e.bbox,actual_canonical_id:e.actual_canonical_id||null,created_at:e.recorded_at}));
 counts.manual_missed_with_identity=manual.filter(x=>x.actual_canonical_id).length;
 const coverage_confirmed=latest.coverage?.complete===true;
 const fully_reviewed=counts.reviewed_detected===counts.detected_regions;
 const all_labeled=manual.every(x=>!!x.actual_canonical_id);
 const visual_review_complete=fully_reviewed&&coverage_confirmed;
 const identity_label_complete=all_labeled&&counts.wrong_identity_unknown===0;
 const evaluation_complete=visual_review_complete&&identity_label_complete;
 const denom=counts.true_detected_reviews;
 const precisionDenom=counts.reviewed_detected;
 const truthTotal=counts.true_detected_reviews+counts.manual_missed_cards;
 const metrics={
  reviewed_top1_accuracy:denom?counts.correct_top1/denom:null,
  reviewed_top3_recall:counts.known_identity_reviews?counts.truth_in_top3/counts.known_identity_reviews:null,
  localization_precision:fully_reviewed&&precisionDenom?counts.true_detected_reviews/precisionDenom:null,
  localization_recall:coverage_confirmed&&fully_reviewed&&truthTotal?counts.true_detected_reviews/truthTotal:null,
  all_detection_labels_present:fully_reviewed,
  coverage_confirmed,
  missing_card_labels_complete:all_labeled,
   visual_review_complete,
   identity_label_complete,
  evaluation_complete,
  metrics_scope:evaluation_complete?"fully_reviewed_screenshot":"partial_human_labels_not_population_accuracy"
 };
 return {
  schema_version:1,kind:"bazaar_human_feedback_evaluation_v1",screenshot_sha256:sha,
  matcher_version:run.mode==="singlecrop-v61"?"bazaar-recognition-singlecrop-v61-20261204":FEEDBACK_ENGINE,reference_catalogue:feedbackRunCatalogue(run),generated_at:new Date().toISOString(),
  run_source:{first_stage:run.base+"result.json",localized:run.location_base+"regions.json",refined_prefix:run.multiscale_base},
  total_immutable_feedback_events:latest.event_count,
  counts,metrics,stage_failures:stageCounts,region_diagnostics:userEntries,manual_missing:manual,
  label_integrity:"Ground truth comes only from authenticated feedback events. No labels are passed to the inference Worker.",
  caution:"Do not use partial reviewed-card accuracy as overall recognition accuracy. This evaluation does not retrain or alter the matcher."
 };
}
async function feedbackPublicState(env,sha,run){
 const events=await feedbackEvents(env,sha),latest=feedbackLatest(events);
 const evaluation=await feedbackEvaluate(env,sha,run,events);
 const annotations=Object.fromEntries([...latest.byRegion].map(([key,x])=>[key,{verdict:x.verdict,actual_canonical_id:x.actual_canonical_id||null,recorded_at:x.recorded_at,event_id:x.event_id}]));
 return {sha256:sha,annotations,missing:[...latest.missing.values()].map(x=>({manual_id:x.manual_id,bbox:x.bbox,actual_canonical_id:x.actual_canonical_id||null})),coverage_confirmed:latest.coverage?.complete===true,coverage_reviewed:!!latest.coverage,evaluation};
}
async function feedbackRead(req,env){
 const sha=new URL(req.url).searchParams.get("sha")||"";
 const run=await feedbackRun(env,sha);if(!run)return err("Screenshot has no complete recognition output yet.",404);
 return send(await feedbackPublicState(env,sha,run));
}
async function feedbackCatalogApi(req,env){
 const c=await feedbackCatalog(env);
 return send({schema_version:1,item_count:c.items.length,items:c.items});
}
async function feedbackPost(req,env,ctx){
 const raw=await req.text();
 if(raw.length>64000)return err("Feedback request is too large.",413);
 let payload;try{payload=JSON.parse(raw)}catch{return err("Invalid feedback JSON.",400)}
 const sha=String(payload?.sha256||"");
 const run=await feedbackRun(env,sha);
 if(!run)return err("Screenshot must have completed recognition first.",409);
 if(!run.complete)return err("Wait for all 32px refinements before recording ground truth.",409);
 let submissions=payload?.annotations;
 if(!Array.isArray(submissions)||!submissions.length||submissions.length>FEEDBACK_MAX_BATCH)return err("Provide 1 to 40 feedback annotations.",400);
 const catalog=await feedbackCatalog(env);
 const ids=catalog.ids;
 const latest=submissions.some(x=>x?.type==="missing"&&x.action==="remove")?feedbackLatest(await feedbackEvents(env,sha)):{missing:new Map()};
 const regionMap=new Map(run.runs.map(x=>[x.region.region_id,x]));
 const width=run.located.width,height=run.located.height;
 const validated=[];
 for(const input of submissions){
   const type=input?.type;
   if(type==="region"){
     const id=String(input.region_id||"");
     const r=regionMap.get(id);
     if(!r)return err("Unknown region ID: "+id,400);
     const verdict=input.verdict;
     if(!["correct","incorrect","not_card"].includes(verdict))return err("Invalid region feedback decision.",400);
     const prediction=feedbackPrediction(r);
     let actual=null;
     if(verdict==="correct")actual=prediction.top1;
     if(verdict==="incorrect")actual=input.actual_canonical_id?String(input.actual_canonical_id):null;
     if(verdict==="correct"&&!ids.has(actual))return err("Predicted item is not in the canonical item catalogue.",400);
     if(verdict==="incorrect"&&actual!==null&&!ids.has(actual))return err("Select a canonical item ID or leave the identity unknown.",400);
     if(verdict==="incorrect"&&actual===prediction.top1)return err("The corrected identity is already the top prediction; mark it correct.",400);
     validated.push({type,region_id:id,verdict,actual_canonical_id:actual,bbox:r.region.bbox,prediction});
   }else if(type==="missing"){
     const action=input.action==="remove"?"remove":"add";
     if(action==="remove"){
       const id=String(input.manual_id||"");
       const exists=latest.missing.has(id)||validated.some(v=>v.type==="missing"&&v.manual_id===id&&v.action==="add");
       if(!/^missing-[a-f0-9-]{36}$/.test(id)||!exists)return err("Unknown missing-card annotation.",400);
       validated.push({type,action,manual_id:id});
     }else{
       const box=feedbackBox(input.bbox,width,height);
       if(!box)return err("Draw a valid bounding box inside the screenshot.",400);
       const actual=input.actual_canonical_id?String(input.actual_canonical_id):null;
       if(actual&&!ids.has(actual))return err("Missing-card identity is not canonical.",400);
       validated.push({type,action,manual_id:"missing-"+crypto.randomUUID(),bbox:box,actual_canonical_id:actual});
     }
   }else if(type==="coverage"){
     if(typeof input.complete!=="boolean")return err("Coverage confirmation must be true or false.",400);
     validated.push({type,complete:input.complete});
   }else return err("Unknown feedback type.",400);
 }
 if(validated.length>40)return err("Too many annotations.",400);
 const image=await env.BENCHMARK_R2.head("perception/inputs/"+sha+".png");
 if(!image)return err("Original screenshot evidence is missing.",409);
 const meta={schema_version:1,screenshot_sha256:sha,image_dimensions:{width,height},
  recognition_worker:run.mode==="singlecrop-v61"?"bazaar-recognition-singlecrop-v61-20261204":FEEDBACK_ENGINE,reference_catalogue:feedbackRunCatalogue(run),coarse_retrieval:"crop-aware-cover-v6",
  recorded_via:"authenticated_screenshot_lab_ui",evidence_source:"human_annotation",inference_label_leakage:false};
 const keys=[];
 const indexKey=FEEDBACK_ROOT+"indexes/"+sha+".json";
 const priorIndex=await readJSON(env.BENCHMARK_R2,indexKey);
 const feedbackRevision=(Number(priorIndex?.feedback_revision)||0)+1;
 for(const [feedbackOrder,item] of validated.entries()){
   const timestamp=new Date().toISOString();
   const event_id=crypto.randomUUID();
   const event={...meta,event_id,recorded_at:timestamp,feedback_revision:feedbackRevision,feedback_order:feedbackOrder,...item};
   const key=FEEDBACK_ROOT+sha+"/events/"+timestamp.replace(/[:.]/g,"-")+"-"+event_id+".json";
   await env.BENCHMARK_R2.put(key,JSON.stringify(event),{httpMetadata:{contentType:"application/json"},customMetadata:{kind:"human_ground_truth_feedback_v1",recognition_sha256:sha}});
   keys.push(key);
 }
 // Acknowledging an annotation must not wait for expensive stage diagnostics
 // or a corpus-wide R2 aggregation. Those run within the Cloudflare Worker lifetime.
 const newest=new Date().toISOString();
 await env.BENCHMARK_R2.put(indexKey,JSON.stringify({sha256:sha,latest_feedback_at:newest,latest_event_key:keys.at(-1),feedback_revision:feedbackRevision}),{httpMetadata:{contentType:"application/json"}});
 const update=async()=>{
   const state=await feedbackPublicState(env,sha,run);
   const evaluation=state.evaluation,json=JSON.stringify(evaluation,null,2);
   const evalKey=FEEDBACK_ROOT+sha+"/evaluations/"+new Date().toISOString().replace(/[:.]/g,"-")+"-"+crypto.randomUUID()+".json";
   await env.BENCHMARK_R2.put(evalKey,json,{httpMetadata:{contentType:"application/json"}});
   // Avoid an earlier background task overwriting the newer evaluation pointer.
   const index=await readJSON(env.BENCHMARK_R2,FEEDBACK_ROOT+"indexes/"+sha+".json");
   if(index?.latest_event_key===keys.at(-1)){
     await env.BENCHMARK_R2.put(FEEDBACK_ROOT+sha+"/evaluation-latest.json",json,{httpMetadata:{contentType:"application/json"}});
     await env.BENCHMARK_R2.put(FEEDBACK_ROOT+"indexes/"+sha+".json",JSON.stringify({...index,latest_evaluation_key:evalKey}),{httpMetadata:{contentType:"application/json"}});
     const corpus_summary=await feedbackCorpusSummary(env);
     await env.BENCHMARK_R2.put(FEEDBACK_ROOT+"corpus-summary-latest.json",JSON.stringify(corpus_summary,null,2),{httpMetadata:{contentType:"application/json"}});
   }
 };
 if(ctx?.waitUntil){
   ctx.waitUntil(update().catch(e=>console.error("Feedback background evaluation failed",String(e))));
   // The learning queue sees only a screenshot hash; it rereads authenticated,
   // immutable human feedback in R2 and cannot change production predictions.
   if(env.LEARNING_QUEUE)ctx.waitUntil(
     env.LEARNING_QUEUE.send({kind:"learning_rebuild_v1",trigger_sha256:sha,
       trigger_event_key:keys.at(-1),requested_at:new Date().toISOString()})
     .catch(e=>console.error("Learning shadow enqueue failed",String(e))));
 }else{
   await update();
   if(env.LEARNING_QUEUE)await env.LEARNING_QUEUE.send({kind:"learning_rebuild_v1",trigger_sha256:sha});
 }
 return send({ok:true,saved_events:keys.length,annotation_event_keys:keys,evaluation_status:"updating",annotations_written:validated});
}

async function feedbackCorpusSummary(env){
 const page=await env.BENCHMARK_R2.list({prefix:FEEDBACK_ROOT+"indexes/",limit:1000});
 const indexed=(page.objects||[]).filter(x=>/\/[a-f0-9]{64}\.json$/.test(x.key));
 const evals=await Promise.all(indexed.map(o=>{
   const sha=o.key.split("/").at(-1).replace(/\.json$/,"");
   return readJSON(env.BENCHMARK_R2,FEEDBACK_ROOT+sha+"/evaluation-latest.json");
 }));
 const summary={schema_version:1,kind:"bazaar_feedback_corpus_summary_v1",generated_at:new Date().toISOString(),
  screenshot_count:indexed.length,fully_reviewed_screenshots:0,partially_reviewed_screenshots:0,
  reviewed_real_cards:0,reviewed_correct_top1:0,reviewed_top3_hits:0,reviewed_known_identity_cards:0,reviewed_unknown_identity_rejections:0,
  identified_localization_false_positives:0,identified_localization_misses:0,
  complete_screenshot_true_cards:0,complete_screenshot_correct_top1:0,
  stage_failures:{},metrics:{},truncated:!!page.truncated};
 for(const e of evals){
   if(!e?.counts)continue;
   const c=e.counts;
   if(e.metrics?.evaluation_complete){summary.fully_reviewed_screenshots++;summary.complete_screenshot_true_cards+=c.true_detected_reviews;summary.complete_screenshot_correct_top1+=c.correct_top1;}
   else summary.partially_reviewed_screenshots++;
   summary.reviewed_real_cards+=c.true_detected_reviews;
   summary.reviewed_correct_top1+=c.correct_top1;
   summary.reviewed_top3_hits+=c.truth_in_top3;
   summary.reviewed_known_identity_cards+=c.known_identity_reviews??c.true_detected_reviews;
   summary.reviewed_unknown_identity_rejections+=c.wrong_identity_unknown||0;
   summary.identified_localization_false_positives+=c.false_positive_boxes;
   summary.identified_localization_misses+=c.manual_missed_cards;
   for(const [k,n] of Object.entries(e.stage_failures||{}))summary.stage_failures[k]=(summary.stage_failures[k]||0)+n;
 }
 summary.metrics={
  reviewed_top1_accuracy:summary.reviewed_real_cards?summary.reviewed_correct_top1/summary.reviewed_real_cards:null,
  reviewed_top3_recall:summary.reviewed_known_identity_cards?summary.reviewed_top3_hits/summary.reviewed_known_identity_cards:null,
  completely_reviewed_top1_accuracy:summary.complete_screenshot_true_cards?summary.complete_screenshot_correct_top1/summary.complete_screenshot_true_cards:null,
  caveat:"Review-derived metrics are not unbiased estimates of general screenshot accuracy. Unreviewed cards never count as correct."
 };
 return summary;
}
async function feedbackSummaryApi(req,env){return send(await feedbackCorpusSummary(env))}

async function feedbackEvaluation(req,env){
 const sha=new URL(req.url).searchParams.get("sha")||"";
 const run=await feedbackRun(env,sha);if(!run)return err("Recognition run unavailable.",404);
 return send(await feedbackEvaluate(env,sha,run,await feedbackEvents(env,sha)));
}
