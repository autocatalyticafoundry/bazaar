// Stable, server-rendered UTF-8 screenshot selector export.
// The UI only requests the already-authenticated download; it does not assemble game state.
// Canonical item identity, corrections, stage scores and node labels are sourced from R2.
// Future categories have explicit "not captured" sections; no values are inferred.

const BAZAAR_TEXT_EXPORT_VERSION="bazaar-selector-text/v1";
const BAZAAR_TEXT_EXPORT_PREVIEWS="catalogue/the-dragons-patch203-gameplay-previews-v1.json";
const BAZAAR_TEXT_FUTURE_SECTIONS=[
  ["skills","SKILLS"],
  ["day_hour","DAY & HOUR"],
  ["win_loss","WIN & LOSS"],
  ["gold","GOLD"]
];

function textExportName(id,lookup={}){
  if(!id)return "Unknown";
  const known=lookup[id];
  if(known)return String(known);
  return String(id).replace(/^bazaar:(?:item|skill|merchant|event|location|trainer):/,"")
    .split("-").map(s=>s?s[0].toUpperCase()+s.slice(1):"").join(" ");
}
function textExportValue(value){
  if(value===undefined||value===null)return "Not available";
  if(typeof value==="string")return value.replace(/\r\n?/g,"\n").replace(/\n/g," ⏎ ").trim()||"(empty)";
  if(typeof value==="number")return Number.isFinite(value)?String(value):"Not available";
  if(typeof value==="boolean")return value?"Yes":"No";
  return JSON.stringify(value);
}
function textExportBox(box){
  if(!box)return "Not available";
  return ["x","y","width","height"].map(k=>k+"="+textExportValue(box[k])).join(", ");
}
function textExportFields(lines,obj,indent="  ",skip=[]){
  if(!obj||typeof obj!=="object")return;
  for(const [key,value] of Object.entries(obj)){
    if(skip.includes(key))continue;
    lines.push(indent+key+": "+textExportValue(value));
  }
}
function textExportCandidateRows(lines,label,ranked,lookup){
  const rows=Array.isArray(ranked)?ranked:[];
  lines.push("  "+label+" ("+rows.length+" candidates):");
  if(!rows.length){lines.push("    Not available");return;}
  rows.forEach((candidate,index)=>{
    const id=candidate?.canonical_entity_id||candidate?.canonical_id||candidate?.id||null;
    lines.push("    "+String(index+1).padStart(2,"0")+". "+
      (id?textExportName(id,lookup)+" ["+id+"]":"Reference only")+
      " | visual similarity="+textExportValue(candidate?.score??candidate?.similarity??candidate?.similarity_score));
    textExportFields(lines,candidate,"       ",["canonical_entity_id","canonical_id","id","score","similarity","similarity_score","rank"]);
  });
}
function textExportSection(lines,title){
  lines.push("","");
  lines.push("=== "+title+" ===");
}
function textExportReview(annotation,topId,lookup){
  if(!annotation)return {status:"Unreviewed — prediction is not ground truth",identity:null};
  if(annotation.verdict==="not_card")return {status:"Human marked: not a card",identity:null};
  if(annotation.verdict==="correct")return {status:"Human confirmed prediction",identity:annotation.actual_canonical_id||topId||null};
  if(annotation.verdict==="incorrect"&&annotation.actual_canonical_id)
    return {status:"Human corrected incorrect prediction",identity:annotation.actual_canonical_id};
  if(annotation.verdict==="incorrect")
    return {status:"Human rejected prediction; true identity unknown",identity:null};
  return {status:"Unrecognized review status",identity:null};
}

export function formatBazaarSelectorTextV1(snapshot){
  const lines=[],s=snapshot||{},items=s.items||{},node=s.nodes||{},future=s.future||{};
  const lookup=s.names||{},previews=s.previews||{},regions=items.regions||[];
  lines.push("BAZAAR | SCREENSHOT SELECTOR EXPORT");
  lines.push("Format: "+BAZAAR_TEXT_EXPORT_VERSION);
  lines.push("Generated (UTC): "+textExportValue(s.generated_at));
  lines.push("Screenshot SHA-256: "+textExportValue(s.sha256));
  lines.push("Source: authenticated Screenshot Lab / Cloudflare R2");
  lines.push("Scope: captured pixel recognition, candidate rankings, human reviews and available source previews");
  lines.push("Important: similarity scores are NOT calibrated probabilities. Unreviewed names are predictions.");
  lines.push("Important: a source gameplay preview is not verified in-game instance state or complete mechanics.");
  textExportSection(lines,"ITEMS / CARDS");
  lines.push("Status: "+(items.present?"Available":"Not captured / recognition results unavailable"));
  if(items.present){
    lines.push("Recognition mode: "+textExportValue(items.mode));
    lines.push("Recognition version: "+textExportValue(items.result?.version));
    lines.push("Reference type catalogue: "+textExportValue(items.result?.type_manifest_key));
    lines.push("Reference universe (reported): "+textExportValue(items.result?.candidate_universe));
    lines.push("Screenshot dimensions: "+textExportBox({x:0,y:0,width:items.width,height:items.height}));
    lines.push("Detected regions: "+regions.length);
    lines.push("32px refinement: "+(items.complete?"Complete":"Incomplete"));
    lines.push("Human card locations reviewed: "+textExportValue(items.feedback?.coverage_confirmed??false));
    lines.push("Human feedback events: "+textExportValue(items.feedback?.evaluation?.total_immutable_feedback_events));
    if(items.feedback?.evaluation?.counts){
      lines.push("Reviewed detected regions: "+textExportValue(items.feedback.evaluation.counts.reviewed_detected));
      lines.push("Correct top-1 on reviewed detected regions: "+textExportValue(items.feedback.evaluation.counts.correct_top1));
      lines.push("Incorrect top-1 on reviewed detected regions: "+textExportValue(items.feedback.evaluation.counts.wrong_top1));
      lines.push("Wrong identity still unknown: "+textExportValue(items.feedback.evaluation.counts.wrong_identity_unknown));
    }
    regions.forEach((region,index)=>{
      const r=region.region||{},m=region.refined||{},detail=region.detail||{};
      const top=m.ranking?.fusion?.[0]?.canonical_entity_id||r.ranked_top?.[0]?.canonical_entity_id||null;
      const annotation=items.feedback?.annotations?.[r.region_id]||null;
      const decision=textExportReview(annotation,top,lookup);
      lines.push("","");
      lines.push("-- ITEM "+String(index+1).padStart(2,"0")+" / "+textExportValue(r.region_id)+" --");
      lines.push("Detected bounding box: "+textExportBox(r.bbox));
      lines.push("Localization source: "+textExportValue(region.localization_source));
      lines.push("Review status: "+decision.status);
      lines.push("Final human-supported identity: "+(decision.identity?textExportName(decision.identity,lookup)+" ["+decision.identity+"]":"Not established"));
      lines.push("Automatic top-1 candidate: "+(top?textExportName(top,lookup)+" ["+top+"]":"Not available"));
      if(annotation)textExportFields(lines,annotation,"  Review ",[]);
      const chosen=decision.identity||top;
      if(chosen&&previews[chosen]){
        lines.push("Available source gameplay preview for "+textExportName(chosen,lookup)+":");
        textExportFields(lines,previews[chosen],"  Preview ");
        if(previews[chosen]?.source_text_truncated_at_320_chars)
          lines.push("  Warning: source preview was truncated upstream.");
      }else{
        lines.push("Available source gameplay preview: Not available for this item.");
      }
      textExportCandidateRows(lines,"16px ranked candidates (full stored list)",detail.top||r.ranked_top,lookup);
      textExportCandidateRows(lines,"32px ranked candidates",m.ranking?.res32,lookup);
      textExportCandidateRows(lines,"Fused final ranked candidates",m.ranking?.fusion,lookup);
      textExportCandidateRows(lines,"32px no-PDE ablation candidates",m.ranking?.no_pde32,lookup);
      textExportCandidateRows(lines,"32px PDE-only ablation candidates",m.ranking?.pde_only32,lookup);
      textExportCandidateRows(lines,"16px multiscale ablation candidates",m.ranking?.res16,lookup);
      lines.push("  Coarse 4px prefilter shortlist ("+(detail.coarse_top?.length||0)+"):");
      for(const entry of detail.coarse_top||[])
        lines.push("    "+textExportValue(entry[0])+" | similarity="+textExportValue(entry[1]));
      lines.push("  Detailed comparison metadata:");
      textExportFields(lines,detail,"    ",["top","coarse_top"]);
      lines.push("  Refinement metadata:");
      textExportFields(lines,m,"    ",["ranking","component_details"]);
      if(m.component_details?.length){
        lines.push("  Fine-score component details ("+m.component_details.length+"):");
        m.component_details.forEach((entry,i)=>lines.push("    "+(i+1)+". "+textExportValue(entry)));
      }
    });
    const missing=items.feedback?.missing||[];
    textExportSection(lines,"MANUALLY DRAWN MISSED CARDS");
    lines.push("Count: "+missing.length);
    for(const miss of missing){
      lines.push("Manual region: "+textExportValue(miss.manual_id));
      lines.push("  Bounding box: "+textExportBox(miss.bbox));
      const id=miss.actual_canonical_id;
      lines.push("  Human identity: "+(id?textExportName(id,lookup)+" ["+id+"]":"Unknown"));
      textExportFields(lines,miss,"  ",["manual_id","bbox","actual_canonical_id"]);
    }
  }
  textExportSection(lines,"SELECTABLE NODES / EVENTS");
  lines.push("Status: "+(node.present?textExportValue(node.screen_type):"No recognized node-choice result available"));
  if(node.present){
    lines.push("Recognizer: "+textExportValue(node.raw?.recognizer_version));
    lines.push("Node reference catalogue: "+textExportValue(node.raw?.reference_catalogue));
    lines.push("Node choices detected: "+(node.choices?.length||0));
    for(const [i,c] of (node.choices||[]).entries()){
      lines.push("","");
      lines.push("-- NODE "+String(i+1).padStart(2,"0")+" / "+textExportValue(c.slot)+" --");
      const a=node.feedback?.annotations?.[c.slot];
      lines.push("Predicted identity: "+textExportValue(c.predicted_id));
      lines.push("Human review: "+(a?.verdict||"Unreviewed"));
      lines.push("Human identity: "+(a?.actual_canonical_id||"Not established"));
      textExportFields(lines,c,"  ",["ranked_candidates"]);
      textExportCandidateRows(lines,"Node ranked candidates",c.ranked_candidates,lookup);
      if(a)textExportFields(lines,a,"  Human ");
    }
    textExportFields(lines,node.raw,"  Screen ",["choices","reference_catalogue","recognizer_version","screen_type"]);
  }
  const drawn=node.manual_missing?.annotations||[];
  lines.push("Manually drawn node regions: "+drawn.length);
  for(const a of drawn){
    lines.push("  "+textExportValue(a.slot)+" / "+textExportBox(a.bbox)+
      " / "+textExportValue(a.name||a.actual_canonical_id));
    textExportFields(lines,a,"    ",["slot","bbox","name","actual_canonical_id"]);
  }
  textExportSection(lines,"RESERVED GAME-STATE FIELDS / FUTURE EXTENSIONS");
  for(const [key,title] of BAZAAR_TEXT_FUTURE_SECTIONS){
    lines.push("","");
    lines.push("["+title+"]");
    const section=future[key];
    if(section?.status==="captured"&&section.data!==undefined&&section.data!==null){
      lines.push("Status: Captured");
      if(typeof section.data==="object")textExportFields(lines,section.data,"  ");
      else lines.push("Value: "+textExportValue(section.data));
    }else{
      lines.push("Status: Not captured by the current screenshot pipeline.");
      lines.push("Value: Not available (not inferred).");
    }
  }
  lines.push("","");
  lines.push("END OF BAZAAR SELECTOR EXPORT");
  return lines.join("\n")+"\n";
}

export async function buildBazaarSelectorExportV1(env,sha){
  const run=await feedbackRun(env,sha);
  if(run&&!run.complete)return {status:409,error:"Wait for all 32px item rankings to finish before exporting."};
  const [rawNode,drawn]=await Promise.all([
    readJSON(env.BENCHMARK_R2,nodeResultKey(sha)),
    nodeMissingState(env,sha)
  ]);
  if(!run&&!rawNode&&!(drawn?.annotations||[]).length)
    return {status:404,error:"No completed screenshot selector results found."};
  const [cardFeedback,nodeFeedback,previewsDoc]=await Promise.all([
    run?feedbackPublicState(env,sha,run):Promise.resolve(null),
    rawNode?nodeFeedbackState(env,sha):Promise.resolve(null),
    readJSON(env.BENCHMARK_R2,BAZAAR_TEXT_EXPORT_PREVIEWS)
  ]);
  const previews={};
  const names={};
  for(const r of previewsDoc?.items||[]){
    if(typeof r.canonical_entity_id==="string"&&r.canonical_entity_id.startsWith("bazaar:item:")){
      previews[r.canonical_entity_id]=r;
      names[r.canonical_entity_id]=r.name;
    }
  }
  const detailed=run?await Promise.all(run.runs.map(x=>readJSON(env.BENCHMARK_R2,run.base+x.region.region_id+".json"))):[];
  const regions=run?run.runs.map((x,i)=>({
    ...x,detail:detailed[i],
    localization_source:run.located?.regions?.find(z=>z.region_id===x.region.region_id)?.source||"ordinary"
  })):[];
  const state={
    schema_version:1,format:BAZAAR_TEXT_EXPORT_VERSION,
    generated_at:new Date().toISOString(),sha256:sha,names,previews,
    items:{present:!!run,mode:run?.mode,result:run?.result,width:run?.located?.width,
      height:run?.located?.height,complete:run?.complete,feedback:cardFeedback,regions},
    nodes:{present:!!rawNode&&nodeRecognizedScreen(rawNode.screen_type),
      screen_type:rawNode?.screen_type,raw:rawNode,choices:rawNode?.choices||[],
      feedback:nodeFeedback,manual_missing:drawn},
    future:{skills:{status:"not_captured"},day_hour:{status:"not_captured"},
      win_loss:{status:"not_captured"},gold:{status:"not_captured"}}
  };
  return {status:200,body:formatBazaarSelectorTextV1(state)};
}

export async function bazaarSelectorTextExportV1(request,env){
  const sha=new URL(request.url).searchParams.get("sha")||"";
  if(!idok(sha))return err("A valid screenshot SHA-256 is required.",400);
  const exported=await buildBazaarSelectorExportV1(env,sha);
  if(exported.status!==200)return err(exported.error,exported.status);
  return new Response(exported.body,{status:200,headers:{
    "content-type":"text/plain; charset=utf-8",
    "content-disposition":'attachment; filename="bazaar-selector-'+sha.slice(0,12)+'.txt"',
    "cache-control":"private, no-store","x-content-type-options":"nosniff",
    "referrer-policy":"no-referrer","content-security-policy":"default-src 'none'"
  }});
}
