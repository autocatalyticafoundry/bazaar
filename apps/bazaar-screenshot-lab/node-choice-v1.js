// Bazaar node-choice integration v1: isolated screen recognition, human feedback.
// This module is embedded into the Screenshot Lab Worker. It never changes v6 item output.
const NODE_ROOT="perception/node-choice/";
const NODE_EVENTS="annotations/node-choice-v1/";
function nodeRecognizedScreen(t){return t==="hour_choice"||t==="level_up_choices"}

function nodeResultKey(sha){return NODE_ROOT+"results/"+sha+"/result.json"}
function nodeRequestKey(sha){return NODE_ROOT+"requests/"+sha+".json"}
function nodeInputKeys(sha){return ["perception/inputs/"+sha+".png",NODE_ROOT+"inputs/"+sha+".webp"]}
async function nodeInput(env,sha){
 for(const key of nodeInputKeys(sha))if(await env.BENCHMARK_R2.head(key))return key;
 return null;
}
const NODE_DISCOVERIES="catalogue/node-human-discoveries-v1/";
const NODE_PUBLIC_NAMES="catalogue/node-name-catalogue-v2.json";
const NODE_KINDS=["event","merchant","location","trainer"];
const NODE_ID_RE=/^bazaar:(event|merchant|location|trainer):[a-z0-9][a-z0-9-]{1,63}$/;
function nodeIdKind(id){return NODE_ID_RE.exec(String(id||""))?.[1]||null}
function nodeNormalizeName(text){
 return String(text||"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"")
   .toLowerCase().replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," ");
}
async function nodeDiscoveredEntities(env){
 const page=await env.BENCHMARK_R2.list({prefix:NODE_DISCOVERIES,limit:1000});
 if(page.truncated)throw Error("Node discovery catalogue too large for bounded read");
 const rows=await Promise.all((page.objects||[]).map(o=>readJSON(env.BENCHMARK_R2,o.key)));
 return rows.filter(x=>x?.record_type==="authenticated_node_entity_discovery_v1"&&x.entity_id&&x.name
   &&NODE_KINDS.includes(x.kind)&&nodeIdKind(x.entity_id)===x.kind);
}
async function nodeCatalogue(env){
 const [merchants,events,discovered,publicNames]=await Promise.all([
   readJSON(env.BENCHMARK_R2,"catalogue/encounter-game-art-v1.json"),
   readJSON(env.BENCHMARK_R2,"catalogue/node-event-seeds-v1.json"),
   nodeDiscoveredEntities(env),
   readJSON(env.BENCHMARK_R2,NODE_PUBLIC_NAMES)
 ]);
 if(publicNames?.kind!=="bazaar_node_name_catalogue_v2"||!Array.isArray(publicNames.entries))
   throw Error("Curated node name catalogue unavailable; refusing an incomplete type picker");
 const byId=new Map();
 function add(row,origin){
   const id=String(row?.id||row?.entity_id||"");
   const kind=String(row?.kind||"");
   const name=String(row?.name||"").trim().replace(/\s+/g," ");
   if(!NODE_KINDS.includes(kind)||nodeIdKind(id)!==kind||name.length<2||name.length>80)return;
   const old=byId.get(id);
   if(old){if(origin==="original_game_art"||origin==="original_event_seed")old.name=name;
     old.sources.push(origin);
   }else byId.set(id,{id,name,kind,sources:[origin]});
 }
 for(const row of publicNames.entries)add(row,"curated_name_index");
 for(const row of merchants?.rows||[])add(row,"original_game_art");
 for(const row of events?.rows||[])add(row,"original_event_seed");
 for(const row of discovered)add(row,"human_provisional_discovery");
 return [...byId.values()].sort((a,b)=>a.kind.localeCompare(b.kind)||a.name.localeCompare(b.name));
}
async function nodeStart(req,env){
 const value=await req.json().catch(()=>({})),sha=String(value.sha256||"");
 if(!idok(sha))return err("Invalid screenshot ID.",400);
 if(!env.NODE_QUEUE)return err("Node recognition queue unavailable.",503);
 const key=await nodeInput(env,sha);
 if(!key)return err("Original screenshot not found.",404);
 const result=await readJSON(env.BENCHMARK_R2,nodeResultKey(sha));
 const force=value.force===true&&!nodeRecognizedScreen(result?.screen_type);
 if(result&&!force)return send({ok:true,phase:nodeRecognizedScreen(result.screen_type)?"complete":"not_hour_choice",sha256:sha,already_processed:true});
 const request={schema_version:1,sha256:sha,source_key:key,kind:"node_choice_analyze_v1",
   force_reanalysis:force,queued_at:new Date().toISOString()};
 await env.NODE_QUEUE.send({kind:"node_choice_analyze_v1",sha256:sha,input_key:key});
 await env.BENCHMARK_R2.put(nodeRequestKey(sha),JSON.stringify(request),{httpMetadata:{contentType:"application/json"}});
 return send({ok:true,phase:"queued",sha256:sha,forced:force});
}
async function nodeStatus(req,env){
 const sha=new URL(req.url).searchParams.get("sha")||"";
 if(!idok(sha))return err("Invalid screenshot ID.",400);
 const [result,request]=await Promise.all([
   readJSON(env.BENCHMARK_R2,nodeResultKey(sha)),
   readJSON(env.BENCHMARK_R2,nodeRequestKey(sha))
 ]);
 // A forced retry must not immediately return an older "unknown" result:
 // expose the queued state until the replacement run has been written.
 const stale=result&&request?.force_reanalysis===true&&
   Number.isFinite(Date.parse(request.queued_at))&&
   Date.parse(request.queued_at)>Date.parse(result.generated_at||"");
 if(result&&!stale){
   if(nodeRecognizedScreen(result.screen_type))return send({
     ok:true,sha256:sha,phase:"complete",screen_type:result.screen_type,
     recognizer_version:result.recognizer_version,
     width:result.image_dimensions?.width,height:result.image_dimensions?.height,
     references:result.reference_catalogue,
     choices:result.choices||[],
     ground_truth_confirmed:false,
     message:"Node identities are unverified model predictions from reference artwork.",
     evaluation_scope:"human_review_required_for_accuracy"
   });
   return send({ok:true,sha256:sha,phase:"not_hour_choice",screen_type:"unknown",
     reason:result.detector?.reason||"No supported hour-choice layout detected.",choices:[],
     width:result.image_dimensions?.width,height:result.image_dimensions?.height,
     recognizer_version:result.recognizer_version});
 }
 const error=await readJSON(env.BENCHMARK_R2,NODE_ROOT+"jobs/"+sha+"/error-latest.json");
 if(error&&(!request?.queued_at||!error.at||error.at>=request.queued_at))
   return send({ok:true,sha256:sha,phase:"failed",terminal:true,
     reason:String(error.error||"Node processing failed.").slice(0,200)});
 return send({ok:true,sha256:sha,phase:request?"queued":"not_started",choices:[],
   reanalysis_pending:!!stale});
}
const NODE_SCREEN_MISSES="annotations/node-choice-screen-misses-v1/";
async function nodeReportScreenMiss(req,env){
 const value=await req.json().catch(()=>({})),sha=String(value.sha256||"");
 if(!idok(sha))return err("Invalid screenshot ID.",400);
 const run=await readJSON(env.BENCHMARK_R2,nodeResultKey(sha));
 if(!run)return err("Node screening has not finished.",409);
 if(nodeRecognizedScreen(run.screen_type))return err("This screen already has a node-review interface.",409);
 if(!await nodeInput(env,sha))return err("Original screenshot unavailable.",404);
 const recorded_at=new Date().toISOString(),id=crypto.randomUUID();
 const record={schema_version:1,kind:"human_reported_node_screen_false_negative_v1",
   screenshot_sha256:sha,reported_at:recorded_at,event_id:id,
   claim:"user_reports_three_selectable_nodes_visible",
   source:"authenticated_screenshot_lab",reported_model:run.recognizer_version,
   original_detector_reason:run.detector?.reason||"unknown",
   labels_and_node_identities_provided:false,
   automatic_identity_override:false};
 const key=NODE_SCREEN_MISSES+sha+"/"+recorded_at.replace(/[:.]/g,"-")+"-"+id+".json";
 await env.BENCHMARK_R2.put(key,JSON.stringify(record),{httpMetadata:{contentType:"application/json"}});
 return send({ok:true,saved:true,screenshot_sha256:sha,
   message:"Missed node-choice screen recorded for localization review; no node identities were invented."});
}
async function nodePreview(req,env){
 const sha=new URL(req.url).searchParams.get("sha")||"";
 if(!idok(sha))return err("Invalid screenshot ID.",400);
 const key=await nodeInput(env,sha);
 if(!key)return err("Screenshot unavailable.",404);
 const object=await env.BENCHMARK_R2.get(key);
 if(!object)return err("Screenshot unavailable.",404);
 return new Response(object.body,{headers:{
   "content-type":key.endsWith(".webp")?"image/webp":"image/png",
   "cache-control":"private, no-store","x-content-type-options":"nosniff",
   "referrer-policy":"no-referrer","content-security-policy":"default-src 'none'"
 }});
}
async function nodeFeedbackEvents(env,sha){
 let page, cursor=null, events=[],iterations=0;
 do{
   page=await env.BENCHMARK_R2.list({prefix:NODE_EVENTS+sha+"/events/",limit:1000,...(cursor?{cursor}:{})});
   const arr=await Promise.all((page.objects||[]).map(x=>readJSON(env.BENCHMARK_R2,x.key)));
   events.push(...arr.filter(x=>x?.event_id&&x.screenshot_sha256===sha));
   cursor=page.truncated?page.cursor:null;
   if(++iterations>10)throw Error("Node feedback history exceeds bounded limit");
 }while(cursor);
 return events.sort((a,b)=>String(a.recorded_at).localeCompare(String(b.recorded_at))||
   String(a.event_id).localeCompare(String(b.event_id)));
}
function nodeCurrentFeedback(events){
 const current={};
 for(const x of events)if(["left","middle","right"].includes(x.slot))current[x.slot]=x;
 return current;
}
async function nodeFeedbackState(env,sha){
 const [run,events]=await Promise.all([
   readJSON(env.BENCHMARK_R2,nodeResultKey(sha)),
   nodeFeedbackEvents(env,sha)
 ]);
 if(!run||!nodeRecognizedScreen(run.screen_type))return null;
 const annotations=nodeCurrentFeedback(events);
 const outcomes=[];
 for(const choice of run.choices){
   const label=annotations[choice.slot];
   if(!label)continue;
   outcomes.push({slot:choice.slot,verdict:label.verdict,
     truth:label.actual_canonical_id,
     predicted:choice.predicted_id,
     correct:label.verdict==="correct"||
       (label.verdict==="incorrect"&&label.actual_canonical_id===choice.predicted_id),
     top3_contains_truth:choice.ranked_candidates?.slice(0,3)
       .some(x=>x.canonical_id===label.actual_canonical_id)||false,
     event_id:label.event_id});
 }
 const trueNodes=outcomes.filter(x=>x.verdict!=="not_node"),
   count=outcomes.length;
 return {sha256:sha,annotations:Object.fromEntries(Object.entries(annotations).map(([slot,x])=>[slot,{
     verdict:x.verdict,actual_canonical_id:x.actual_canonical_id,event_id:x.event_id,
     recorded_at:x.recorded_at
   }])),
   evaluation:{schema_version:1,kind:"bazaar_node_choices_human_evaluation_v1",
     screen_type:run.screen_type,reviewed_slots:count,detected_slots:run.choices.length,
     real_nodes_reviewed:trueNodes.length,
     correct_top1:trueNodes.filter(x=>x.correct).length,
     true_identity_in_top3:trueNodes.filter(x=>x.top3_contains_truth).length,
     false_positive_node_regions:outcomes.filter(x=>x.verdict==="not_node").length,
     complete_review:count===run.choices.length,
     source:"authenticated_human_reviews_only",
     note:"Partial labels never constitute full screenshot accuracy.",
     outcomes},total_immutable_events:events.length
 };
}
async function nodeFeedbackGet(req,env){
 const sha=new URL(req.url).searchParams.get("sha")||"";
 if(!idok(sha))return err("Invalid screenshot ID.",400);
 const data=await nodeFeedbackState(env,sha);
 return data?send({ok:true,...data}):err("Selectable-node output not found.",404);
}
async function nodeFeedbackPost(req,env,ctx){
 const raw=await req.text();
 if(raw.length>8192)return err("Node feedback payload too large.",413);
 let value;try{value=JSON.parse(raw)}catch{return err("Invalid JSON.",400)}
 const sha=String(value.sha256||""),slot=String(value.slot||""),verdict=value.verdict;
 if(!idok(sha)||!["left","middle","right"].includes(slot)||
   !["correct","incorrect","not_node"].includes(verdict))return err("Invalid node annotation.",400);
 const run=await readJSON(env.BENCHMARK_R2,nodeResultKey(sha));
 if(!run||!nodeRecognizedScreen(run.screen_type))return err("Selectable-node recognition not ready.",409);
 const choice=(run.choices||[]).find(x=>x.slot===slot);
 if(!choice)return err("Unknown choice slot.",400);
 const catalogue=await nodeCatalogue(env);
 const byId=new Map(catalogue.map(x=>[x.id,x]));
 const ids=new Set(byId.keys());
 const typedName=typeof value.new_entity_name==="string"?value.new_entity_name.trim().replace(/\s+/g," "):"";
 const creating=verdict==="incorrect"&&typedName.length>0;
 const newKind=String(value.new_entity_kind||"");
 const selectedKind=String(value.selected_kind||"");
 const slug=typedName.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase()
   .replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
 if(creating&&(!NODE_KINDS.includes(newKind)||typedName.length<2||
   typedName.length>80||slug.length<2||slug.length>64))
   return err("Enter a valid new node name and type.",400);
 if(creating){
   const sameName=catalogue.filter(x=>nodeNormalizeName(x.name)===nodeNormalizeName(typedName));
   const sameKind=sameName.find(x=>x.kind===newKind);
   if(sameKind)return err("This "+newKind+" already exists. Select it from the "+newKind+" dropdown.",400);
   if(sameName.length)return err("This name belongs to "+[...new Set(sameName.map(x=>x.kind))].join(" or ")+
     ", not "+newKind+". Change the node type.",400);
 }
 const newId=creating?"bazaar:"+newKind+":"+slug:null;
 const actual=verdict==="correct"?choice.predicted_id:
   verdict==="incorrect"?(creating?newId:String(value.actual_canonical_id||"")):null;
 const found=byId.get(actual);
 if(verdict!=="not_node"&&!creating&&!found)
   return err("Choose an identity from the matching type dropdown.",400);
 if(!creating&&selectedKind&&(!NODE_KINDS.includes(selectedKind)||found?.kind!==selectedKind))
   return err("The chosen name does not belong to the selected node type.",400);
 if(verdict==="incorrect"&&actual===choice.predicted_id)
   return err("The entered identity is already predicted; mark Correct.",400);
 if(creating){
  const path=NODE_DISCOVERIES+newKind+"/"+slug+".json";
  const existing=await readJSON(env.BENCHMARK_R2,path);
  if(existing&&(existing.entity_id!==actual||existing.name!==typedName))
   return err("Conflicting existing node name; select its canonical entry.",409);
  if(!existing)await env.BENCHMARK_R2.put(path,JSON.stringify({
   schema_version:1,record_type:"authenticated_node_entity_discovery_v1",
   entity_id:actual,name:typedName,kind:newKind,first_source_screenshot_sha256:sha,
   recorded_at:new Date().toISOString(),validation_status:"human_named_not_independently_verified"
  }),{httpMetadata:{contentType:"application/json"}});
 }
 const event_id=crypto.randomUUID(),recorded_at=new Date().toISOString();
 const event={schema_version:1,kind:"human_node_choice_feedback_v1",event_id,recorded_at,
   screenshot_sha256:sha,slot,slot_index:choice.slot_index,verdict,
   actual_canonical_id:actual,actual_kind:creating?newKind:byId.get(actual)?.kind||null,predicted_canonical_id:choice.predicted_id,
   new_entity_name:creating?typedName:null,new_entity_kind:creating?newKind:null,
   predicted_reference_kind:choice.predicted_reference_kind,
   source_bbox:choice.bbox,source_art_bbox:choice.art_bbox,
   candidate_ranking:choice.ranked_candidates,
   model_version:run.recognizer_version,
   feedback_is_not_inference_input:true,
   source:"authenticated_screenshot_lab"};
 const key=NODE_EVENTS+sha+"/events/"+recorded_at.replace(/[:.]/g,"-")+"-"+event_id+".json";
 await env.BENCHMARK_R2.put(key,JSON.stringify(event),{httpMetadata:{contentType:"application/json"}});
 const state=await nodeFeedbackState(env,sha);
 const evaluationKey=NODE_EVENTS+sha+"/evaluations/"+recorded_at.replace(/[:.]/g,"-")+"-"+event_id+".json";
 await env.BENCHMARK_R2.put(evaluationKey,JSON.stringify(state.evaluation,null,2),{
   httpMetadata:{contentType:"application/json"}
 });
 await env.BENCHMARK_R2.put(NODE_EVENTS+sha+"/evaluation-latest.json",JSON.stringify(state.evaluation,null,2),{
   httpMetadata:{contentType:"application/json"}
 });
 // New human corrections become provenance-tagged visual references on the isolated node track.
 if(env.NODE_QUEUE){
  const sourceKey=await nodeInput(env,sha);
  if(sourceKey){
   const pending=env.NODE_QUEUE.send({kind:"node_choice_learn_from_feedback_v1",sha256:sha,
     input_key:sourceKey,trigger_event_id:event_id});
   if(ctx?.waitUntil)ctx.waitUntil(pending.catch(e=>console.error("Node learning enqueue failed",String(e))));
   else await pending;
  }
 }
 return send({ok:true,saved:true,event_key:key,evaluation_key:evaluationKey,...state});
}
async function nodeCatalogueApi(req,env){
 const values=await nodeCatalogue(env);
 const counts=Object.fromEntries(NODE_KINDS.map(kind=>[kind,values.filter(x=>x.kind===kind).length]));
 return send({schema_version:2,entry_count:values.length,counts,types:NODE_KINDS,scope:"complete_browsable_known_catalogue_not_complete_game",items:values});
}
