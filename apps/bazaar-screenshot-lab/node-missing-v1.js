// Manually drawn node artwork regions are immutable human ground truth, not model detections.
// Supported on recognized hour-choice screens and on screens rejected by the localizer.
// All image crop extraction and learning occur in the node Worker, never the browser.
const NODE_MISSING_ROOT="annotations/node-choice-missing-v1/";
const NODE_MISSING_SLOTS=["left","middle","right"];
function nodeMissingBoxValid(box,dimensions){
 if(!dimensions||!Number.isInteger(dimensions.width)||!Number.isInteger(dimensions.height)||
    !box||!["x","y","width","height"].every(k=>Number.isInteger(box[k])))return false;
 return box.x>=0&&box.y>=0&&box.width>=24&&box.height>=24&&
   box.x+box.width<=dimensions.width&&box.y+box.height<=dimensions.height&&
   box.width<=dimensions.width*.45&&box.height<=dimensions.height*.65;
}
async function nodeMissingHistory(env,sha){
 const page=await env.BENCHMARK_R2.list({prefix:NODE_MISSING_ROOT+sha+"/events/",limit:1000});
 if(page.truncated)throw Error("Manual node annotations exceed bounded read; cannot silently truncate");
 const docs=await Promise.all((page.objects||[]).map(x=>readJSON(env.BENCHMARK_R2,x.key)));
 return docs.filter(x=>x?.kind==="human_node_choice_missing_region_v1"&&
   x.source==="authenticated_screenshot_lab"&&x.screenshot_sha256===sha&&
   NODE_MISSING_SLOTS.includes(x.slot)&&["save","clear"].includes(x.action)&&
   typeof x.recorded_at==="string"&&typeof x.event_id==="string");
}
function nodeMissingLatest(events){
 const bySlot=new Map();
 for(const x of [...events].sort((a,b)=>a.recorded_at.localeCompare(b.recorded_at)||
   a.event_id.localeCompare(b.event_id)))bySlot.set(x.slot,x);
 return bySlot;
}
async function nodeMissingState(env,sha){
 const history=await nodeMissingHistory(env,sha);
 return {ok:true,sha256:sha,
  annotations:[...nodeMissingLatest(history).values()]
    .filter(e=>e.action==="save").sort((a,b)=>NODE_MISSING_SLOTS.indexOf(a.slot)-NODE_MISSING_SLOTS.indexOf(b.slot))
    .map(e=>({slot:e.slot,bbox:e.source_art_bbox,actual_canonical_id:e.actual_canonical_id,
      actual_kind:e.actual_kind,name:e.actual_name,event_id:e.event_id,recorded_at:e.recorded_at,
      provenance:"human_drawn_and_authenticated",learning_status:"queued_or_processed"})),
  total_immutable_events:history.length};
}
async function nodeMissingGet(req,env){
 const sha=new URL(req.url).searchParams.get("sha")||"";
 if(!idok(sha))return err("Invalid screenshot identifier.",400);
 return send(await nodeMissingState(env,sha));
}
function nodeMissingOverlap(a,b){
 const x=Math.max(0,Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x)),
   y=Math.max(0,Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y)),
   inter=x*y;
 return inter/(a.width*a.height+b.width*b.height-inter);
}
async function nodeMissingPost(req,env,ctx){
 const text=await req.text();if(text.length>4096)return err("Manual node annotation is too large.",413);
 let input;try{input=JSON.parse(text)}catch{return err("Invalid JSON.",400)}
 const sha=String(input.sha256||""),slot=String(input.slot||""),action=String(input.action||"save");
 if(!idok(sha)||!NODE_MISSING_SLOTS.includes(slot)||!["save","clear"].includes(action))
   return err("Invalid screenshot, slot or action.",400);
 const run=await readJSON(env.BENCHMARK_R2,nodeResultKey(sha));
 if(!run||run.screenshot_sha256!==sha||!run.image_dimensions)
   return err("Server-side screenshot screening must finish before drawing annotations can be saved.",409);
 const sourceKey=await nodeInput(env,sha);
 if(!sourceKey)return err("Original screenshot is missing.",404);
 const prior=await nodeMissingHistory(env,sha),current=nodeMissingLatest(prior);
 if(action==="clear"&&current.get(slot)?.action!=="save")
   return err("There is no current manual annotation for this slot.",409);
 let bbox=null,actual=null,kind=null,name=null;
 if(action==="save"){
   bbox=input.bbox;
   if(!nodeMissingBoxValid(bbox,run.image_dimensions))
     return err("Draw a valid portrait rectangle within the actual screenshot.",400);
   actual=String(input.actual_canonical_id||"");
   const catalogue=await nodeCatalogue(env);
   let entity=catalogue.find(x=>x.id===actual);
   const proposed=typeof input.new_entity_name==="string"?input.new_entity_name.trim().replace(/\s+/g," "):"";
   if(!entity&&proposed){
     kind=String(input.new_entity_kind||"");
     const slug=proposed.normalize("NFKD").replace(/[\u0300-\u036f]/g,"")
       .toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
     const normal=x=>String(x||"").normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
     if(!NODE_KINDS.includes(kind)||proposed.length<2||proposed.length>80||
        slug.length<2||slug.length>64||catalogue.some(x=>normal(x.name)===normal(proposed)))
       return err("Use an existing name from the dropdown, or enter a valid genuinely missing node name.",400);
     actual="bazaar:"+kind+":"+slug;
     if(catalogue.some(x=>x.id===actual))return err("This canonical identity already exists. Select it.",400);
     const discoveryKey=NODE_DISCOVERIES+kind+"/"+slug+".json";
     const prior=await readJSON(env.BENCHMARK_R2,discoveryKey);
     if(prior&&(prior.entity_id!==actual||prior.name!==proposed))
       return err("Conflicting previously discovered name.",409);
     if(!prior)await env.BENCHMARK_R2.put(discoveryKey,JSON.stringify({
       schema_version:1,record_type:"authenticated_node_entity_discovery_v1",
       entity_id:actual,name:proposed,kind,first_source_screenshot_sha256:sha,
       recorded_at:new Date().toISOString(),validation_status:"human_named_not_independently_verified"
     }),{httpMetadata:{contentType:"application/json"}});
     entity={id:actual,kind,name:proposed};
   }
   if(!entity||nodeIdKind(actual)!==entity.kind)
     return err("Choose a known node identity or propose a new missing name and its type.",400);
   kind=entity.kind;name=entity.name;
   for(const [otherSlot,old] of current){
     if(otherSlot!==slot&&old.action==="save"&&
       nodeMissingOverlap(bbox,old.source_art_bbox)>.32)
       return err("This drawing overlaps another saved node. Select the correct slot or redraw.",400);
   }
 }
 const previousTime=prior.reduce((mx,e)=>Math.max(mx,Date.parse(e.recorded_at)||0),0);\n const recorded_at=new Date(Math.max(Date.now(),previousTime+1)).toISOString(),event_id=crypto.randomUUID();
 const record={schema_version:1,kind:"human_node_choice_missing_region_v1",
   screenshot_sha256:sha,source:"authenticated_screenshot_lab",
   action,slot,slot_index:NODE_MISSING_SLOTS.indexOf(slot),
   source_art_bbox:bbox,actual_canonical_id:actual,actual_kind:kind,actual_name:name,
   source_recognizer_version:run.recognizer_version,
   screenshot_screen_type:run.screen_type,
   original_detector_reason:run.detector?.reason||null,
   region_provenance:"drawn_on_original_uploaded_screenshot",
   source_feedback_only:true,not_pipeline_detection:true,
   recorded_at,event_id};
 const key=NODE_MISSING_ROOT+sha+"/events/"+recorded_at.replace(/[:.]/g,"-")+"-"+event_id+".json";
 await env.BENCHMARK_R2.put(key,JSON.stringify(record),{httpMetadata:{contentType:"application/json"}});
 // Persist first, then trigger bounded server-side crop learning. Cloudflare Queues
 // performs the work; duplicate/same-scene references are blocked at inference.
 if(env.NODE_QUEUE){
   const promise=env.NODE_QUEUE.send({kind:"node_choice_learn_from_feedback_v1",
     sha256:sha,input_key:sourceKey,trigger_event_id:event_id,
     source:"authenticated_manual_node_box"});
   if(ctx?.waitUntil)ctx.waitUntil(promise.catch(e=>console.error("Manual node learning dispatch failed",String(e))));
   else await promise;
 }
 return send({saved:true,event_key:key,action,learning_queued:!!env.NODE_QUEUE,
   ...await nodeMissingState(env,sha)});
}
