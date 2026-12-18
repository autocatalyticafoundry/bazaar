// Concise, server-rendered UTF-8 game-object export (v2).
// The browser only downloads the authenticated server response.
// Current objects come from persisted top-1 recognition and human corrections.
// Unknown/rejected identities are never presented as identified objects.
const BAZAAR_TEXT_EXPORT_VERSION="bazaar-selector-text/v2";
const BAZAAR_TEXT_FUTURE_SECTIONS=[
  ["skills","SKILLS"],
  ["day_hour","DAY & HOUR"],
  ["win_loss","WIN & LOSS"],
  ["gold","GOLD"],
  ["current_health","CURRENT HEALTH"],
  ["hero","HERO"]
];

function textExportName(id,lookup={}){
  if(!id)return "";
  const known=lookup[id];
  if(typeof known==="string"&&known.trim())return known.trim().replace(/[\r\n]+/g," ");
  return String(id).replace(/^bazaar:(?:item|skill|merchant|event|location|trainer):/,"")
    .split("-").map(s=>s?s[0].toUpperCase()+s.slice(1):"").join(" ");
}
function textExportValue(value){
  if(value===undefined||value===null)return "";
  if(typeof value==="string")return value.replace(/[\r\n\t]+/g," ").trim();
  if(typeof value==="number")return Number.isFinite(value)?String(value):"";
  if(typeof value==="boolean")return value?"Yes":"No";
  if(Array.isArray(value))return value.map(textExportValue).filter(Boolean).join(", ");
  return JSON.stringify(value);
}
function textExportChoice(annotation,top){
  if(annotation?.verdict==="not_card"||annotation?.verdict==="not_node")return null;
  if(annotation?.verdict==="incorrect"){
    // A negative label without its true identity is NOT a top-1 acceptance.
    return annotation.actual_canonical_id?{id:annotation.actual_canonical_id,status:"corrected"}:null;
  }
  if(annotation?.verdict==="correct"){
    const id=annotation.actual_canonical_id||top;
    return id?{id,status:"confirmed"}:null;
  }
  return top?{id:top,status:"predicted"}:null;
}
function textExportCaptured(lines,title,data){
  if(data===undefined||data===null)return;
  const entries=Array.isArray(data)?data:Object.entries(typeof data==="object"?data:{value:data});
  if(!entries.length)return;
  lines.push("",title);
  if(Array.isArray(data)){
    for(const entry of entries)lines.push("- "+textExportValue(entry));
  }else{
    for(const [field,value] of entries){
      const label=field.replace(/_/g," ").replace(/\b\w/g,c=>c.toUpperCase());
      lines.push(label+": "+textExportValue(value));
    }
  }
}
export function formatBazaarSelectorTextV1(snapshot){
  const s=snapshot||{},items=s.items||{},nodes=s.nodes||{},future=s.future||{},names=s.names||{};
  const lines=["BAZAAR — IDENTIFIED OBJECTS",""];
  const itemRows=[];
  if(items.present){
    for(const row of items.regions||[]){
      const r=row.region||{},m=row.refined||{};
      const top=m.ranking?.fusion?.[0]?.canonical_entity_id||r.ranked_top?.[0]?.canonical_entity_id||null;
      const decision=textExportChoice(items.feedback?.annotations?.[r.region_id],top);
      if(decision)itemRows.push({name:textExportName(decision.id,names),status:decision.status});
    }
    for(const missing of items.feedback?.missing||[]){
      if(missing.actual_canonical_id)
        itemRows.push({name:textExportName(missing.actual_canonical_id,names),status:"manually identified"});
    }
  }
  if(itemRows.length){
    lines.push("ITEMS");
    itemRows.forEach((r,i)=>lines.push((i+1)+". "+textExportValue(r.name)+" ("+r.status+")"));
  }

  // Position-matched manual annotations take precedence over node predictions.
  const drawn=nodes.manual_missing?.annotations||[];
  const drawnBySlot=new Map(drawn.filter(x=>x.slot).map(x=>[x.slot,x]));
  const nodeRows=[],coveredSlots=new Set();
  if(nodes.present){
    for(const choice of nodes.choices||[]){
      if(choice.slot)coveredSlots.add(choice.slot);
      const manual=drawnBySlot.get(choice.slot);
      if(manual){
        if(manual.actual_canonical_id||manual.name)
          nodeRows.push({slot:choice.slot,name:manual.name||textExportName(manual.actual_canonical_id,names),
            status:"manually identified"});
        continue;
      }
      const annotation=nodes.feedback?.annotations?.[choice.slot];
      const top=choice.predicted_id||choice.ranked_candidates?.[0]?.canonical_id||null;
      const decision=textExportChoice(annotation,top);
      if(decision)nodeRows.push({slot:choice.slot,
        name:decision.id===top&&choice.predicted_name?choice.predicted_name:textExportName(decision.id,names),
        status:decision.status});
    }
  }
  for(const manual of drawn){
    if(coveredSlots.has(manual.slot)||(!manual.actual_canonical_id&&!manual.name))continue;
    nodeRows.push({slot:manual.slot,name:manual.name||textExportName(manual.actual_canonical_id,names),
      status:"manually identified"});
  }
  if(nodeRows.length){
    if(itemRows.length)lines.push("");
    lines.push("NODES");
    for(const row of nodeRows)
      lines.push((row.slot?textExportValue(row.slot).toUpperCase()+": ":"")+textExportValue(row.name)+" ("+row.status+")");
  }

  // These sections remain schema-supported, but appear ONLY after real extraction.
  for(const [key,title] of BAZAAR_TEXT_FUTURE_SECTIONS){
    const section=future[key];
    if(section?.status==="captured")
      textExportCaptured(lines,title,section.data);
  }
  if(!itemRows.length&&!nodeRows.length&&!BAZAAR_TEXT_FUTURE_SECTIONS.some(([key])=>
    future[key]?.status==="captured"&&future[key]?.data!==undefined&&future[key]?.data!==null))
    lines.push("No identified objects available.");
  lines.push("");
  return lines.join("\n")+"\n";
}
export async function buildBazaarSelectorExportV1(env,sha){
  const run=await feedbackRun(env,sha);
  if(run&&!run.complete)return {status:409,error:"Wait for all 32px item rankings to finish before exporting."};
  const [rawNode,drawn,hud]=await Promise.all([
    readJSON(env.BENCHMARK_R2,nodeResultKey(sha)),
    nodeMissingState(env,sha),
    hudStateV2(env,sha).catch(error=>{
      console.error("Optional HUD parsing failed; preserving card and node export",String(error));
      return null;
    })
  ]);
  if(!run&&!rawNode&&!(drawn?.annotations||[]).length&&hud?.screen_layout!=="board_hud_detected")
    return {status:404,error:"No completed screenshot selector results found."};
  const [cardFeedback,nodeFeedback]=await Promise.all([
    run?feedbackPublicState(env,sha,run):Promise.resolve(null),
    rawNode?nodeFeedbackState(env,sha):Promise.resolve(null)
  ]);
  // No detailed candidate artifact reads, art previews or diagnostic output.
  const state={
    format:BAZAAR_TEXT_EXPORT_VERSION,sha256:sha,
    items:{present:!!run,regions:run?.runs||[],feedback:cardFeedback},
    nodes:{present:!!rawNode&&nodeRecognizedScreen(rawNode.screen_type),
      choices:rawNode?.choices||[],feedback:nodeFeedback,manual_missing:drawn},
    future:{
      skills:{status:hud?.skills?.some(x=>x.identity)?"captured":"not_captured",
        data:(hud?.skills||[]).filter(x=>x.identity).map(x=>x.identity)},
      day_hour:{status:Number.isInteger(hud?.day)||Number.isInteger(hud?.hour)?"captured":"not_captured",
        data:{...(Number.isInteger(hud?.day)?{day:hud.day}:{}),
          ...(Number.isInteger(hud?.hour)?{hour:hud.hour}:{})}},
      win_loss:{status:Number.isInteger(hud?.victories?.wins)?"captured":"not_captured",
        data:{...(Number.isInteger(hud?.victories?.wins)?{wins:hud.victories.wins}:{}),
          ...(Number.isInteger(hud?.victories?.losses)?{losses:hud.victories.losses}:{})}},
      gold:{status:Number.isInteger(hud?.bank?.gold)||Number.isInteger(hud?.bank?.income)?"captured":"not_captured",
        data:{...(Number.isInteger(hud?.bank?.gold)?{bank_gold:hud.bank.gold}:{}),
          ...(Number.isInteger(hud?.bank?.income)?{income:hud.bank.income}:{})}},
      current_health:{status:Number.isInteger(hud?.health?.current)?"captured":"not_captured",
        data:Number.isInteger(hud?.health?.current)?{current:hud.health.current}:null},
      hero:{status:(typeof hud?.hero?.identity==="string"&&!!hud.hero.identity)||
          Number.isInteger(hud?.hero?.level)?"captured":"not_captured",
        data:{...(typeof hud?.hero?.identity==="string"&&hud.hero.identity?{name:hud.hero.identity}:{}),
          ...(Number.isInteger(hud?.hero?.level)?{level:hud.hero.level}:{})}}
    }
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
