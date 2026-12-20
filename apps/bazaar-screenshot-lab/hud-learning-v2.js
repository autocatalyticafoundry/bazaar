// Cloudflare-only HUD human review, append-only R2 events, and cross-scene visual learning.
// No inference may use the ground truth for its own screenshot.
// No zero-shot guesses for unverified digits, skills, heroes, or clock states.

const HUD_REVIEW_PREFIX="annotations/hud-v2/";
const HUD_EXAMPLE_PREFIX=HUD_REVIEW_PREFIX+"examples/";
const HUD_NUMERIC_FIELDS={
 day:{min:1,max:99,box:[158,650,193,701],color:"dark"},
 hour:{min:0,max:24},
 wins:{min:0,max:20},
 prestige_current:{min:0,max:99},
 prestige_max:{min:1,max:99},
 bank_gold:{min:0,max:999999,box:[1954,1129,1995,1179],color:"yellow"},
 bank_income:{min:0,max:999999,box:[1787,1130,1824,1177],color:"yellow"},
 health_current:{min:0,max:999999,box:[1140,1127,1210,1174],color:"white"},
 hero_level:{min:1,max:50}
};
const HUD_NAME_FIELDS=new Set(["hero",...Array.from({length:8},(_,i)=>"skill_"+(i+1))]);
const HUD_VISUAL_NUMERIC_FIELDS={hour:[60,700,300,902],wins:[85,565,290,663],prestige_current:[110,865,322,935],prestige_max:[110,865,322,935],hero_level:[1050,1350,1150,1440]};
const HUD_FIELDS=[...Object.keys(HUD_NUMERIC_FIELDS),...HUD_NAME_FIELDS];
const HUD_REVIEW_VERDICTS=new Set(["confirmed","corrected","not_readable","located","clear"]);
// User-drawn coordinates refer to the *original normalized screenshot PNG*,
// never a CSS-scaled preview or a different screenshot. Bound both geometry and
// area so a malicious client cannot train on whole images or off-image pixels.
function hudValidBoxV3(box,size){
  if(!box||typeof box!=="object"||Array.isArray(box)||!size)return false;
  const {width:W,height:H}=size,{x,y,width,height}=box;
  return [W,H,x,y,width,height].every(Number.isSafeInteger)&&W>=64&&H>=64&&
    x>=0&&y>=0&&width>=10&&height>=10&&x+width<=W&&y+height<=H&&
    width<=W*.8&&height<=H*.8&&width*height<=W*H*.45;
}
function hudSourceBoxV3(box){
  return box?{x:box.x,y:box.y,width:box.width,height:box.height}:null;
}
const HUD_TEXT_NAME=/^[\p{L}\p{N}][\p{L}\p{N} .'’()/-]{1,79}$/u;
function hudFieldPrediction(raw,field){
  if(!raw)return null;
  const path={
   day:raw.day,hour:raw.hour,wins:raw.victories?.wins,
   prestige_current:raw.prestige?.current,prestige_max:raw.prestige?.max,
   bank_gold:raw.bank?.gold,bank_income:raw.bank?.income,
   health_current:raw.health?.current,
   hero_level:raw.hero?.level,hero:raw.hero?.identity,
  };
  const match=/^skill_([1-8])$/.exec(field);
  const value=match?raw.skills?.[Number(match[1])-1]?.identity:path[field];
  return value===undefined?null:value;
}
function hudReviewValue(field,verdict,provided,prediction){
  if(verdict==="clear"||verdict==="not_readable"||verdict==="located")return null;
  const source=verdict==="confirmed"?prediction:provided;
  if(field in HUD_NUMERIC_FIELDS){
    const {min,max}=HUD_NUMERIC_FIELDS[field];
    if(typeof source!=="number"||!Number.isSafeInteger(source)||source<min||source>max)
      return {error:"Provide an integer within the allowed range for "+field+"."};
    return {value:source};
  }
  const clean=typeof source==="string"?source.normalize("NFC").replace(/\s+/g," ").trim():"";
  if(!HUD_NAME_FIELDS.has(field)||!HUD_TEXT_NAME.test(clean))
    return {error:"Provide a readable hero or skill name (2–80 letters/numbers)."};
  return {value:clean};
}
async function hudFeedbackEventsV2(env,sha){
  const events=[];let cursor=null,rounds=0;
  do{
    const page=await env.BENCHMARK_R2.list({prefix:HUD_REVIEW_PREFIX+sha+"/events/",limit:1000,...(cursor?{cursor}:{})});
    for(const record of await Promise.all((page.objects||[]).map(x=>readJSON(env.BENCHMARK_R2,x.key))))
      if(record?.kind==="bazaar_hud_human_review_v2"&&record.screenshot_sha256===sha&&HUD_FIELDS.includes(record.field))
        events.push(record);
    cursor=page.truncated?page.cursor:null;
    if(++rounds>10)throw Error("HUD feedback history too large; refusing silent truncation");
  }while(cursor);
  return events.sort((a,b)=>String(a.recorded_at).localeCompare(String(b.recorded_at))||
    String(a.event_id).localeCompare(String(b.event_id)));
}
function hudFeedbackLatestV2(events){
  const latest={};
  for(const e of events){
    if(e.verdict==="clear")delete latest[e.field];
    else latest[e.field]={field:e.field,verdict:e.verdict,value:e.value??null,
      recorded_at:e.recorded_at,event_id:e.event_id,training_status:e.training_status||"not_applicable",
      bbox:hudSourceBoxV3(e.bbox)};
  }
  return latest;
}
async function hudFeedbackReadV2(req,env){
  const sha=new URL(req.url).searchParams.get("sha")||"";
  if(!idok(sha))return err("Invalid screenshot ID",400);
  const events=await hudFeedbackEventsV2(env,sha);
  return send({schema_version:2,screenshot_sha256:sha,annotations:hudFeedbackLatestV2(events),
    total_immutable_events:events.length});
}
function hudHexFromBits(bits){
  let hex="";
  for(let i=0;i<240;i+=4){
    let nibble=0;
    for(let j=0;j<4;j++)nibble=(nibble<<1)|Number(bits[i+j]===1);
    hex+=nibble.toString(16);
  }
  return hex;
}
function hudHashSceneV2(img){
  // 64-bit perceptual sign signature of screenshot background; stable for close
  // re-encodings, unlike the SHA of raw screenshot bytes.
  const arr=[];
  for(let y=0;y<8;y++)for(let x=0;x<9;x++){
    const [r,g,b]=hudRGB(img,Math.round(img.width*(.22+x*.065)),Math.round(img.height*(.10+y*.070)));
    arr.push(Math.round(.299*r+.587*g+.114*b));
  }
  let bits="";
  for(let y=0;y<8;y++)for(let x=0;x<8;x++)bits+=arr[y*9+x]>arr[y*9+x+1]?"1":"0";
  return BigInt("0b"+bits).toString(16).padStart(16,"0");
}
function hudSceneDistanceV2(a,b){
  if(!/^[a-f0-9]{16}$/.test(a||"")||!/^[a-f0-9]{16}$/.test(b||""))return 64;
  let x=BigInt("0x"+a)^BigInt("0x"+b),n=0;
  while(x){n+=Number(x&1n);x>>=1n;}return n;
}
function hudNumericComponentsV2(img,field,selectedBox=null){
  const cfg=HUD_NUMERIC_FIELDS[field];
  if(!cfg?.color||(!cfg.box&&!selectedBox))return null;
  const [x0,y0,x1,y1]=selectedBox?
    [selectedBox.x,selectedBox.y,selectedBox.x+selectedBox.width,selectedBox.y+selectedBox.height]:
    hudRect(img,cfg.box);
  const sx=img.width/2048,sy=img.height/1472;
  return hudComponents(img,[x0,y0,x1,y1],cfg.color).filter(c=>
    c.width>=Math.max(6,Math.round(8*sx))&&c.height>=Math.max(13,Math.round(16*sy))&&
    c.width<=Math.round(37*sx)&&c.height<=Math.round(40*sy)&&
    c.area>=Math.round(75*sx*sy));
}
function hudNameSignatureV2(img,field,selectedBox=null){
  const boxes={hero:[1050,1178,1340,1437],skill_1:[665,1200,807,1340],...HUD_VISUAL_NUMERIC_FIELDS},box=boxes[field];
  if(!box&&!selectedBox)return null;
  const [x0,y0,x1,y1]=selectedBox?
    [selectedBox.x,selectedBox.y,selectedBox.x+selectedBox.width,selectedBox.y+selectedBox.height]:
    hudRect(img,box);
  const cells=[];
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){
    const [r,g,b]=hudRGB(img,x0+(x+.5)*(x1-x0)/16,y0+(y+.5)*(y1-y0)/16);
    cells.push((Math.min(15,Math.floor(r/16))).toString(16),(Math.min(15,Math.floor(g/16))).toString(16),(Math.min(15,Math.floor(b/16))).toString(16));
  }
  return cells.join("");
}
// Preserve 32x32 antialiased server-extracted portrait/skill artwork for
// the item-style matcher. The earlier 16px sample stays available as fallback.
function hudArtworkRGB32V3(img,field,selectedBox=null){
 const boxes={hero:[1050,1178,1340,1437],skill_1:[665,1200,807,1340]};
 const native=boxes[field];
 if(!selectedBox&&!native)return null;
 const [x0,y0,x1,y1]=selectedBox?
   [selectedBox.x,selectedBox.y,selectedBox.x+selectedBox.width,selectedBox.y+selectedBox.height]:
   hudRect(img,native);
 const w=x1-x0,h=y1-y0;
 if(!Number.isFinite(w)||!Number.isFinite(h)||w<10||h<10)return null;
 const rgb=new Uint8Array(3072);
 for(let y=0;y<32;y++)for(let x=0;x<32;x++){
  const rgbSum=[0,0,0];
  for(const dy of [.25,.75])for(const dx of [.25,.75]){
   const pixel=hudRGB(img,x0+(x+dx)*w/32,y0+(y+dy)*h/32);
   for(let c=0;c<3;c++)rgbSum[c]+=pixel[c];
  }
  for(let c=0;c<3;c++)rgb[(y*32+x)*3+c]=Math.round(rgbSum[c]/4);
 }
 return btoa(String.fromCharCode(...rgb));
}

function hudLearnSampleV2(img,sha,field,value,event,selectedBox=null){
  const scene_signature=hudHashSceneV2(img);
  const region_metadata={bbox:hudSourceBoxV3(selectedBox),
    region_source:selectedBox?"human_drawn":"static_hud_layout_v1",
    image_size:{width:img.width,height:img.height}};
  if(field in HUD_NUMERIC_FIELDS){
    const components=hudNumericComponentsV2(img,field,selectedBox);
    const str=String(value);
    if(!components){
      const icon=hudNameSignatureV2(img,field,selectedBox);
      if(!icon)return {training_status:"no_validated_visual_region",sample:null};
      return {training_status:"quarantined_non_ocr_visual_example",sample:{
        schema_version:2,kind:"authenticated_hud_visual_example_v2",field,source_sha256:sha,
        scene_signature,truth:value,truth_source_event_id:event.event_id,
        recorded_at:event.recorded_at,source:"human_reviewed_numeric_visual_state",
        ...region_metadata,icon_16_rgb4:icon
      }};
    }
    if(components.length!==str.length)
      return {training_status:"glyph_count_mismatch_not_trained",sample:null};
    return {training_status:"quarantined_glyph_examples",sample:{
      schema_version:2,kind:"authenticated_hud_visual_example_v2",field,source_sha256:sha,
      scene_signature,truth:value,truth_source_event_id:event.event_id,
      recorded_at:event.recorded_at,source:"human_review_with_verified_segmentation",
      ...region_metadata,glyphs:components.map((c,i)=>({digit:str[i],bits:hudHexFromBits(hudGlyphBits(c)),
        width:c.width,height:c.height,area:c.area}))}};
  }
  if(HUD_NAME_FIELDS.has(field)){
    const pixels=hudNameSignatureV2(img,field,selectedBox);
    if(!pixels)return {training_status:"no_icon_region",sample:null};
    return {training_status:"quarantined_icon_example",sample:{
      schema_version:2,kind:"authenticated_hud_visual_example_v2",field,source_sha256:sha,
      scene_signature,truth:value,truth_source_event_id:event.event_id,
      recorded_at:event.recorded_at,source:"human_named_icon_provisional",
      ...region_metadata,icon_16_rgb4:pixels,
      icon_32_rgb8_b64:hudArtworkRGB32V3(img,field,selectedBox),
      artwork_descriptor_version:"hud_artwork_rgb32_v3"}};
  }
  return {training_status:"not_visual_trainable_yet",sample:null};
}
async function hudFeedbackPostV2(req,env){
  const text=await req.text();
  if(text.length>4096)return err("HUD review payload too large",413);
  let payload;try{payload=JSON.parse(text)}catch{return err("Malformed JSON",400)}
  const sha=String(payload?.sha256||""),field=String(payload?.field||""),verdict=payload?.verdict;
  if(!idok(sha)||!HUD_FIELDS.includes(field)||!HUD_REVIEW_VERDICTS.has(verdict))
    return err("Invalid screenshot, HUD field or review verdict",400);
  // The screenshot must exist in the private R2 input corpus. Do not require
  // the experimental HUD layout classifier to succeed before accepting a human
  // correction: unknown layouts are precisely what corrections should cover.
  const baseline=await hudReadOrAnalyzeV1(env,sha);
  if(!baseline)return err("Uploaded screenshot pixels were not found",404);
  const layoutVerified=baseline.screen_layout==="board_hud_detected";
  const hasBox=Object.prototype.hasOwnProperty.call(payload,"bbox");
  if(hasBox&&payload.bbox!==null&&!hudValidBoxV3(payload.bbox,baseline.pixel_size))
    return err("Invalid drawn HUD region. Draw inside this screenshot, at least 10 × 10 pixels.",400);
  const bbox=hasBox?hudSourceBoxV3(payload.bbox):null;
  if(verdict==="located"&&!bbox)
    return err("Draw a HUD rectangle before saving its location.",400);
  const validated=hudReviewValue(field,verdict,payload?.value,hudFieldPrediction(baseline,field));
  if(validated?.error)return err(validated.error,400);
  const now=new Date().toISOString(),uuid=crypto.randomUUID();
  const event={schema_version:2,kind:"bazaar_hud_human_review_v2",screenshot_sha256:sha,
    field,verdict,value:validated?.value??null,recorded_at:now,event_id:uuid,
    predicted_before_review:hudFieldPrediction(baseline,field),
    layout_status_at_review:baseline.screen_layout,bbox,
    source:"authenticated_screenshot_lab",training_status:"not_applicable"};
  let sample=null;
  if((verdict==="corrected"||verdict==="confirmed")&&validated?.value!==undefined&&!layoutVerified&&!bbox)
    event.training_status="quarantined_unrecognized_layout_no_visual_training";
  if((verdict==="corrected"||verdict==="confirmed")&&validated?.value!==undefined&&(layoutVerified||bbox)){
    // Image processing and learned examples remain on the Worker, not the browser.
    const object=await env.BENCHMARK_R2.get("perception/inputs/"+sha+".png");
    if(!object)return err("Original screenshot PNG unavailable for review",404);
    const img=await parsePNG(await object.arrayBuffer());
    const learned=hudLearnSampleV2(img,sha,field,validated.value,event,bbox);
    sample=learned.sample;event.training_status=learned.training_status;
  }
  const key=HUD_REVIEW_PREFIX+sha+"/events/"+now.replace(/[:.]/g,"-")+"-"+uuid+".json";
  // Commit immutable feedback first. A sample may be superseded by a future review;
  // the sample keyed by source+field is the active representative.
  await env.BENCHMARK_R2.put(key,JSON.stringify(event),
    {httpMetadata:{contentType:"application/json"}});
  const sampleKey=HUD_EXAMPLE_PREFIX+field+"/"+sha+".json";
  if(sample&&verdict!=="not_readable"){
    await env.BENCHMARK_R2.put(sampleKey,JSON.stringify(sample),
      {httpMetadata:{contentType:"application/json"}});
  }else{
    // Unknown or cleared labels must invalidate previously trained positive samples.
    await env.BENCHMARK_R2.delete(sampleKey);
  }
  const events=await hudFeedbackEventsV2(env,sha);
  return send({ok:true,saved:true,event_id:uuid,review:event,
    training_queued:false,training_status:event.training_status,
    annotations:hudFeedbackLatestV2(events),total_immutable_events:events.length});
}
function hudApplyFeedbackV2(base,annotations){
  const copy={...base,victories:base?.victories?{...base.victories}:null,
    bank:base?.bank?{...base.bank}:null,health:base?.health?{...base.health}:null,
    prestige:base?.prestige?{...base.prestige}:null,hero:base?.hero?{...base.hero}:null,
    skills:base?.skills?[...base.skills.map(x=>({...x}))]:[]};
  const status={};
  for(const [field,record] of Object.entries(annotations||{})){
    const value=record.verdict==="not_readable"?null:record.value;
    if(record.verdict==="clear"||record.verdict==="located")continue;
    const key={
      day:["day"],hour:["hour"],wins:["victories","wins"],
      prestige_current:["prestige","current"],prestige_max:["prestige","max"],
      bank_gold:["bank","gold"],bank_income:["bank","income"],
      health_current:["health","current"],
      hero:["hero","identity"],hero_level:["hero","level"]
    }[field]||(/^skill_[1-8]$/.test(field)?
      ["skills",Number(field.split("_")[1])-1,"identity"]:null);
    if(!key)continue;
    if(key.length===1)copy[key[0]]=value;
    else if(key.length===2){
      if(!copy[key[0]])copy[key[0]]={};
      copy[key[0]][key[1]]=value;
    }else{
      while(copy.skills.length<=key[1])
        copy.skills.push({slot:copy.skills.length+1,identity:null,status:"human_provisional"});
      copy.skills[key[1]].identity=value;
    }
    status[field]=record.verdict==="not_readable"?"human_marked_unreadable":"authenticated_human_review";
  }
  // Losses are not recognized from pixels. A reported loss count must be
  // recomputed from the final reviewed Day and Victories, never inherited
  // from legacy cached HUD JSON or old independently edited loss labels.
  if(copy.victories){
    copy.victories.losses=Number.isSafeInteger(copy.day)&&
      Number.isSafeInteger(copy.victories.wins)&&copy.day>=copy.victories.wins?
        copy.day-copy.victories.wins:null;
    copy.victories.losses_source="derived_day_minus_victories";
  }
  if(copy.health)copy.health={current:copy.health.current??null};
  copy.hour_visual_semantics={measurement:"lit_clock_ticks",not_digit_ocr:true,
    state:copy.hour===null?"unrecognized":"human_reviewed_or_visual_candidate"};
  return {...copy,human_review_status:status};
}
async function hudLearningExamplesV2(env){
  // Strictly bounded; no silent truncation of learned data.
  const page=await env.BENCHMARK_R2.list({prefix:HUD_EXAMPLE_PREFIX,limit:1000});
  if(page.truncated)throw Error("HUD example bank exceeded bounded read");
  const samples=await Promise.all((page.objects||[]).map(x=>readJSON(env.BENCHMARK_R2,x.key)));
  return samples.filter(x=>x?.kind==="authenticated_hud_visual_example_v2"&&[
    "human_review_with_verified_segmentation",
    "human_named_icon_provisional",
    "human_reviewed_numeric_visual_state"
  ].includes(x.source));
}
function hudScoreBitsV2(a,b){
  const aa=hudTemplateBits(a),bb=hudTemplateBits(b);let same=0,inter=0,union=0;
  for(let i=0;i<240;i++){
    if(aa[i]===bb[i])same++;
    if(aa[i]&&bb[i])inter++;
    if(aa[i]||bb[i])union++;
  }
  return .65*(union?inter/union:0)+.35*same/240;
}
function hudLearnedDigitPredictionV2(components,examples,sha,scene){
  if(!Array.isArray(components)||!components.length)return null;
  const pool=examples.filter(x=>x.glyphs?.length&&x.source_sha256!==sha&&
    hudSceneDistanceV2(x.scene_signature,scene)>10);
  const predictions=[],lookup={};
  // Every digit must have at least TWO cross-scene verified examples.
  for(const example of pool)for(const g of example.glyphs||[]){
    const group=lookup[g.digit]||(lookup[g.digit]=[]);
    if(!group.some(x=>hudSceneDistanceV2(x.scene_signature,example.scene_signature)<=10))
      group.push({bits:g.bits,scene_signature:example.scene_signature,source_sha256:example.source_sha256});
  }
  const validated=Object.entries(lookup).filter(([digit,list])=>list.length>=2).map(([digit,list])=>({digit,list}));
  if(!validated.length)return null;
  for(const c of components){
    const hex=hudHexFromBits(hudGlyphBits(c));
    const ranked=validated.map(({digit,list})=>({digit,score:Math.max(...list.map(x=>hudScoreBitsV2(hex,x.bits)))}))
      .sort((a,b)=>b.score-a.score);
    if(!ranked.length||ranked[0].score<.83||(ranked[1]&&ranked[0].score-ranked[1].score<.07))
      return null;
    predictions.push(ranked[0].digit);
  }
  return {value:Number(predictions.join("")),support:"at_least_two_other_visual_scenes",
    model:"human_feedback_shadow_unpromoted_v2"};
}
function hudNumericShadowV2(img,examples,sha){
  const scene=hudHashSceneV2(img),results={};
  for(const field of Object.keys(HUD_NUMERIC_FIELDS)){
    const comps=hudNumericComponentsV2(img,field);
    if(!comps||comps.length>6)continue;
    const match=hudLearnedDigitPredictionV2(comps,examples,sha,scene);
    if(match)results[field]=match;
  }
  return results;
}
function hudIconScoreV2(a,b){
  if(typeof a!=="string"||typeof b!=="string"||a.length!==768||b.length!==768||!/^[0-9a-f]{1536}$/.test(a+b))return -1;
  let diff=0;
  for(let i=0;i<768;i++){
    const av=parseInt(a[i],16),bv=parseInt(b[i],16),d=av-bv;
    diff+=d*d;
  }
  return 1-Math.sqrt(diff/(768*225));
}
function hudVisualShadowV2(img,examples,sha){
  const scene=hudHashSceneV2(img),results={};
  for(const field of [...HUD_NAME_FIELDS,...Object.keys(HUD_VISUAL_NUMERIC_FIELDS)]){
    const signature=hudNameSignatureV2(img,field);
    if(!signature)continue;
    const group={};
    for(const ref of examples){
      if(ref.field!==field||!ref.icon_16_rgb4||ref.source_sha256===sha||
        hudSceneDistanceV2(ref.scene_signature,scene)<=10)continue;
      const key=String(ref.truth),score=hudIconScoreV2(signature,ref.icon_16_rgb4);
      if(score<.93)continue;
      const list=group[key]||(group[key]=[]);
      if(!list.some(x=>hudSceneDistanceV2(x.scene,ref.scene_signature)<=10))
        list.push({scene:ref.scene_signature,score});
    }
    const ranked=Object.entries(group).filter(([_,list])=>list.length>=2)
      .map(([name,list])=>({name,score:Math.min(...list.map(x=>x.score)),support:list.length}))
      .sort((a,b)=>b.score-a.score);
    if(ranked.length&&ranked[0].score>=.945&&(!ranked[1]||ranked[0].score-ranked[1].score>=.07)){
      const value=field in HUD_NUMERIC_FIELDS?Number(ranked[0].name):ranked[0].name;
      if(typeof value==="string"||Number.isSafeInteger(value))
        results[field]={value,source:"other_scene_visual_shadow_not_trusted",
          independently_different_scenes:ranked[0].support};
    }
  }
  return results;
}
async function hudStateV2(env,sha){
  if(!idok(sha))return null;
  const baseline=await hudReadOrAnalyzeV1(env,sha);
  if(!baseline)return null;
  const events=await hudFeedbackEventsV2(env,sha);
  const annotations=hudFeedbackLatestV2(events);
  const effective=hudApplyFeedbackV2(baseline,annotations);
  // Shadow: trained on verified OTHER scenes, never own corrections.
  // Never silently promotes a shadow guess into downstream game state.
  let shadow={},visualCandidates=null;
  if(baseline.screen_layout==="board_hud_detected"){
    try{
      const examples=await hudLearningExamplesV2(env);
      if(examples.length){
        const object=await env.BENCHMARK_R2.get("perception/inputs/"+sha+".png");
        if(object){
          const img=await parsePNG(await object.arrayBuffer());
          shadow={...hudNumericShadowV2(img,examples,sha),...hudVisualShadowV2(img,examples,sha)};
          if(typeof hudVisualCandidatesV3==="function"){
            try{visualCandidates=await hudVisualCandidatesV3(img,examples,sha,env);}
            catch(e){console.error("HUD artwork matcher failed safely",String(e));}
          }
        }
      }
    }catch(e){console.error("HUD shadow learning unavailable",String(e));}
  }
  return {...effective,feedback:{annotations,total_immutable_events:events.length},
    shadow_hypotheses:shadow,shadow_hypotheses_not_trusted:true,
    visual_recognition_candidates:visualCandidates,visual_recognition_candidates_not_trusted:true,
    learned_labels_never_used_on_same_screenshot:true};
}
async function hudStateApiV2(req,env){
  const sha=new URL(req.url).searchParams.get("sha")||"";
  if(!idok(sha))return err("Invalid screenshot SHA-256",400);
  const state=await hudStateV2(env,sha);
  return state?send(state):err("Screenshot pixels unavailable",404);
}
async function hudLearningSummaryV2(req,env){
  const examples=await hudLearningExamplesV2(env);
  const byField={};
  for(const x of examples){
    const row=byField[x.field]||(byField[x.field]={human_verified_screenshots:0,distinct_scene_signatures:new Set(),glyphs:0,icon_examples:0});
    row.human_verified_screenshots++;
    row.distinct_scene_signatures.add(x.scene_signature);
    row.glyphs+=(x.glyphs||[]).length;
    row.icon_examples+=x.icon_16_rgb4?1:0;
  }
  return send({schema_version:2,kind:"bazaar_hud_learning_corpus_summary_v2",
    input:"human_corrected_screenshot_regions_only",source_examples:examples.length,
    fields:Object.fromEntries(Object.entries(byField).map(([k,v])=>[k,{
      human_verified_screenshots:v.human_verified_screenshots,
      distinct_scene_signatures:v.distinct_scene_signatures.size,
      glyphs:v.glyphs,icon_examples:v.icon_examples
    }])),
    inference_status:"shadow_proposals_exclude_own_and_near_identical_scenes",
    promotion_status:"await_independently_verified_holdout_replay",
    caution:"Example counts do not imply recognition accuracy or automatic promotion."});
}
