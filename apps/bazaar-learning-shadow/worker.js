// Bazaar learning lab v1 — server-side, shadow-only, no autonomous model promotion.
// Human feedback drives a versioned in-game example library. It is NEVER fed into
// production v6/v6.1 inference. Source screenshots are only read from Cloudflare R2.
const ROOT="learning/shadow-v1/";
const FEEDBACK="annotations/feedback-v1/";
const SOURCE_MODELS=["v6","singlecrop-v61"];
const HEX64=/^[0-9a-f]{64}$/;
const ID=/^bazaar:item:[a-z0-9][a-z0-9-]*$/;
const FEATURE_VERSION="target-16x16-cloudflare-images-trim-v1";
const ALGORITHM_VERSION="in_game_exemplar_nearest_v2_shadow_gate_unapproved";
const CANDIDATE_ID_LIMIT=2000;
async function json(env,key){
  const value=await env.BENCHMARK_R2.get(key);
  if(!value)return null;
  return JSON.parse(await value.text());
}
async function putJson(env,key,value){
  await env.BENCHMARK_R2.put(key,JSON.stringify(value,null,2),{httpMetadata:{contentType:"application/json"}});
}
async function listAll(env,prefix,limitPages=12){
  const keys=[];let cursor;
  for(let n=0;n<limitPages;n++){
    const options={prefix,limit:1000};if(cursor)options.cursor=cursor;
    const page=await env.BENCHMARK_R2.list(options);
    for(const o of page.objects||[])keys.push(o.key);
    if(!page.truncated)return keys;
    cursor=page.cursor;
  }
  throw Error("prefix exceeds bounded listing "+prefix);
}
function stableSortEvents(events){
  return events.sort((a,b)=>
    (Number(a.feedback_revision)||0)-(Number(b.feedback_revision)||0)||
    (Number(a.feedback_order)||0)-(Number(b.feedback_order)||0)||
    String(a.recorded_at||"").localeCompare(String(b.recorded_at||""))||
    String(a.event_id||"").localeCompare(String(b.event_id||"")));
}
function b64(bytes){
  let result="";
  for(let i=0;i<bytes.length;i+=4096)
    result+=String.fromCharCode(...bytes.subarray(i,i+4096));
  return btoa(result);
}
function unb64(s){
  const raw=atob(s),result=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)result[i]=raw.charCodeAt(i);
  return result;
}
async function sha256(text){
  const data=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(text));
  return [...new Uint8Array(data)].map(c=>c.toString(16).padStart(2,"0")).join("");
}
async function png16(buffer){
  const b=new Uint8Array(buffer),sig=[137,80,78,71,13,10,26,10];
  for(let i=0;i<8;i++)if(b[i]!==sig[i])throw Error("invalid PNG");
  let off=8,width=0,height=0,depth=0,type=0,interlace=0;
  const chunks=[];
  const u32=(o)=>((b[o]<<24)|(b[o+1]<<16)|(b[o+2]<<8)|b[o+3])>>>0;
  while(off+12<=b.length){
    const len=u32(off);off+=4;
    const name=String.fromCharCode(b[off],b[off+1],b[off+2],b[off+3]);off+=4;
    if(off+len+4>b.length)throw Error("invalid PNG chunk");
    if(name==="IHDR"){width=u32(off);height=u32(off+4);depth=b[off+8];type=b[off+9];interlace=b[off+12];}
    if(name==="IDAT")chunks.push(b.subarray(off,off+len));
    off+=len+4;
    if(name==="IEND")break;
  }
  if(width!==16||height!==16||depth!==8||interlace!==0)throw Error("unexpected thumbnail format");
  const channels=type===6?4:type===2?3:type===4?2:type===0?1:0;
  if(!channels)throw Error("unsupported color mode");
  const total=chunks.reduce((n,x)=>n+x.length,0),compressed=new Uint8Array(total);
  let at=0;for(const c of chunks){compressed.set(c,at);at+=c.length;}
  const inflated=new Uint8Array(await new Response(new Blob([compressed]).stream()
    .pipeThrough(new DecompressionStream("deflate"))).arrayBuffer());
  const stride=width*channels,scan=new Uint8Array(height*stride);
  const paeth=(a,b,c)=>{const p=a+b-c,da=Math.abs(p-a),db=Math.abs(p-b),dc=Math.abs(p-c);return da<=db&&da<=dc?a:db<=dc?b:c;};
  let ii=0;
  for(let y=0;y<height;y++){
    const f=inflated[ii++],row=y*stride;
    for(let x=0;x<stride;x++){
      const v=inflated[ii++],l=x>=channels?scan[row+x-channels]:0,
        u=y?scan[row-stride+x]:0,ul=y&&x>=channels?scan[row-stride+x-channels]:0;
      scan[row+x]=(v+(f===0?0:f===1?l:f===2?u:f===3?Math.floor((l+u)/2):f===4?paeth(l,u,ul):(()=>{throw Error("bad PNG filter")})()))&255;
    }
  }
  const rgb=new Uint8Array(width*height*3);
  for(let i=0;i<width*height;i++){
    const n=i*channels,k=i*3;
    const alpha=(type===6?scan[n+3]:type===4?scan[n+1]:255)/255;
    if(type===6||type===2){for(let c=0;c<3;c++)rgb[k+c]=Math.round(scan[n+c]*alpha);}
    else{for(let c=0;c<3;c++)rgb[k+c]=Math.round(scan[n]*alpha);}
  }
  return rgb;
}
function block4(rgb){
  if(rgb.length!==16*16*3)throw Error("bad grid");
  const o=new Uint8Array(48);let at=0;
  for(let y=0;y<4;y++)for(let x=0;x<4;x++)
    for(let c=0;c<3;c++){
      let sum=0;
      for(let yy=0;yy<4;yy++)for(let xx=0;xx<4;xx++)
        sum+=rgb[((y*4+yy)*16+x*4+xx)*3+c];
      o[at++]=Math.round(sum/16);
    }
  return o;
}
function normBox(box,width,height){
  if(!box||!Number.isInteger(width)||!Number.isInteger(height))return null;
  const [x,y,w,h]=["x","y","width","height"].map(k=>Number(box[k]));
  if(![x,y,w,h].every(Number.isInteger)||x<0||y<0||w<16||h<16||x+w>width||y+h>height)return null;
  return {x,y,width:w,height:h};
}
function cropTrim(box,width,height){
  // Same target-padding convention as bzAffineGridV1 in the v6 Worker.
  const px=Math.max(3,box.width*.024),py=Math.max(3,box.height*.027);
  const left=Math.min(width-2,Math.max(0,Math.round(box.x+px))),
    top=Math.min(height-2,Math.max(0,Math.round(box.y+py)));
  return {left,top,width:Math.max(1,Math.min(width-left,Math.round(box.width-2*px))),
    height:Math.max(1,Math.min(height-top,Math.round(box.height-2*py)))};
}
async function extractRegion(env,sha,box,width,height){
  const png=await env.BENCHMARK_R2.get("perception/inputs/"+sha+".png");
  if(!png)throw Error("original screenshot missing");
  const trim=cropTrim(box,width,height);
  const output=await env.IMAGES.input(png.body)
    .transform({trim})
    .transform({width:16,height:16,fit:"squeeze"})
    .output({format:"image/png"});
  const rgb=await png16(await output.response().arrayBuffer());
  return {rgb16:b64(rgb),rgb4:b64(block4(rgb)),trim};
}
async function readReviews(env){
  const indexKeys=await listAll(env,FEEDBACK+"indexes/");
  const typed=await json(env,"catalogue/canonical-entity-types-v1.json");
  if(!typed?.records)throw Error("canonical catalogue absent");
  const legal=new Set(typed.records.filter(x=>x.entity_type==="item").map(x=>x.canonical_entity_id));
  // Ground truth may include externally verified newer items absent from old art corpus.
  // An overlay identity is eligible for learning ONLY after human-labelled pixels exist.
  const overlay=await json(env,"catalogue/verified-item-id-overlay-v1.json");
  if(overlay?.schema_version===1&&overlay.kind==="externally_verified_item_id_overlay_v1"&&Array.isArray(overlay.records))
    for(const x of overlay.records)
      if(x?.verified===true&&x.entity_type==="item"&&ID.test(x.canonical_entity_id))
        legal.add(x.canonical_entity_id);
  const accepted=[],negative=[],excluded=[],screenshots=[];
  for(const key of indexKeys.sort()){
    const sha=key.slice((FEEDBACK+"indexes/").length).replace(/\.json$/,"");
    if(!HEX64.test(sha))continue;
    const names=await listAll(env,FEEDBACK+sha+"/events/");
    const events=stableSortEvents((await Promise.all(names.map(n=>json(env,n)))).filter(Boolean));
    const latest=new Map();
    for(const e of events)if(e.type==="region"&&e.region_id)latest.set(e.region_id,e);
    // Reads the original untouched output. Never use learning predictions as labels.
    const marker=await json(env,"perception/singlecrop-routing-v61/"+sha+".json");
    const mode=marker?.mode==="singlecrop-v61"?"singlecrop-v61":"v6";
    const locationPrefix=mode==="v6"?"debug/region-hypotheses-coarse-v6/":"debug/region-hypotheses-singlecrop-v61/";
    const rankPrefix=mode==="v6"?"debug/region-fullcatalog-coarse-v6/":"debug/region-fullcatalog-singlecrop-v61/";
    const loc=await json(env,locationPrefix+sha+"/regions.json");
    const pred=await json(env,rankPrefix+sha+"/result.json");
    if(!loc?.regions||!pred?.regions){excluded.push({sha,reason:"missing_original_recognition"});continue;}
    const width=loc.width,height=loc.height;
    for(const [regionId,ev] of latest){
      const region=loc.regions.find(r=>r.region_id===regionId);
      const ranked=pred.regions.find(r=>r.region_id===regionId);
      if(ev.verdict==="not_card")continue;
      if(!region||!ranked||!["correct","incorrect"].includes(ev.verdict)){
        excluded.push({sha,region_id:regionId,reason:"region_or_verdict_mismatch"});continue;
      }
      const truth=ev.actual_canonical_id;
      const box=normBox(ev.bbox,width,height);
       const sourcePred=ev.prediction?.top1;
       // Unknown identity still proves this visual crop is not the predicted item.
       // It must never masquerade as a positive item identity.
       if(ev.verdict==="incorrect"&&!truth){
         if(!ID.test(sourcePred)||!legal.has(sourcePred)||!box||
            JSON.stringify(region.bbox)!==JSON.stringify(box)||
            JSON.stringify(ranked.bbox)!==JSON.stringify(box)){
           excluded.push({sha,region_id:regionId,reason:"invalid_unknown_identity_rejection"});continue;
         }
         negative.push({screenshot_sha256:sha,region_id:regionId,
           rejected_prediction:sourcePred,verdict:"incorrect",identity:null,
           box,width,height,source_event_id:ev.event_id,recorded_at:ev.recorded_at,source_mode:mode});
         continue;
       }
      if(!ID.test(truth)||!legal.has(truth)||!box||
         JSON.stringify(region.bbox)!==JSON.stringify(box)||
         JSON.stringify(ranked.bbox)!==JSON.stringify(box)){
        excluded.push({sha,region_id:regionId,reason:"invalid_identity_or_bbox"});continue;
      }
      
      if(ev.verdict==="correct"&&sourcePred!==truth){
        excluded.push({sha,region_id:regionId,reason:"correct_confirmation_inconsistent"});continue;
      }
      if(ev.verdict==="incorrect"&&sourcePred===truth){
        excluded.push({sha,region_id:regionId,reason:"incorrect_confirmation_inconsistent"});continue;
      }
      accepted.push({screenshot_sha256:sha,region_id:regionId,identity:truth,
        predicted:sourcePred||null,verdict:ev.verdict,box,width,height,
        source_event_id:ev.event_id,recorded_at:ev.recorded_at,source_mode:mode});
    }
    screenshots.push({sha,event_count:events.length,latest_region_reviews:latest.size});
  }
  if(accepted.length+negative.length>CANDIDATE_ID_LIMIT)throw Error("learning example limit exceeded");
  const byScreen=(a,b)=>a.screenshot_sha256.localeCompare(b.screenshot_sha256)||a.region_id.localeCompare(b.region_id);
   return {accepted:accepted.sort(byScreen),negative:negative.sort(byScreen),excluded,screenshots};
}
async function snapshot(env){
  const {accepted,negative,excluded,screenshots}=await readReviews(env);
  const rows=[],negativeRows=[];
  for(const entry of accepted){
    const key=ROOT+"features/"+entry.screenshot_sha256+"/"+entry.region_id+"-"+entry.source_event_id+".json";
    let feat=await json(env,key);
    if(!feat){
      const image=await extractRegion(env,entry.screenshot_sha256,entry.box,entry.width,entry.height);
      feat={schema_version:1,kind:"bazaar_verified_in_game_crop_v1",
        descriptor_version:FEATURE_VERSION,...entry,...image,
        source:"authenticated_human_feedback",
        prediction_is_not_ground_truth:true};
      await putJson(env,key,feat);
    }
    if(feat.source_event_id!==entry.source_event_id||feat.identity!==entry.identity||feat.rgb16?.length<900)
      throw Error("feature provenance mismatch");
    rows.push({...feat,feature_key:key});
  }
  for(const entry of negative){
     const key=ROOT+"negative-features/"+entry.screenshot_sha256+"/"+entry.region_id+"-"+entry.source_event_id+".json";
     let feat=await json(env,key);
     if(!feat){
       const image=await extractRegion(env,entry.screenshot_sha256,entry.box,entry.width,entry.height);
       feat={schema_version:1,kind:"bazaar_rejected_top1_in_game_crop_v1",
         descriptor_version:FEATURE_VERSION,...entry,...image,
         source:"authenticated_human_negative_feedback",
         no_positive_identity:true,prediction_is_not_ground_truth:true};
       await putJson(env,key,feat);
     }
     if(feat.source_event_id!==entry.source_event_id||
        feat.rejected_prediction!==entry.rejected_prediction||
        feat.identity!==null||feat.rgb16?.length<900)
       throw Error("negative feature provenance mismatch");
     negativeRows.push({...feat,feature_key:key});
   }
   const digest=await sha256(FEATURE_VERSION+"|"+ALGORITHM_VERSION+"|"+
    rows.map(x=>x.screenshot_sha256+":"+x.region_id+":"+x.source_event_id+":"+x.identity).join("|")+
     "|negative|"+negativeRows.map(x=>x.screenshot_sha256+":"+x.region_id+":"+x.source_event_id+":"+x.rejected_prediction).join("|"));
  const manifest={schema_version:1,kind:"bazaar_in_game_visual_examples_shadow_v1",
    version:digest,generated_at:new Date().toISOString(),
    status:"shadow_only_not_production_learning",
    descriptor_version:FEATURE_VERSION,algorithm:ALGORITHM_VERSION,
    source_feedback_root:FEEDBACK,
    screenshot_count:new Set([...rows,...negativeRows].map(x=>x.screenshot_sha256)).size,
    labeled_card_count:rows.length,correct_feedback_examples:rows.filter(x=>x.verdict==="correct").length,
    corrected_identity_examples:rows.filter(x=>x.verdict==="incorrect").length,
     negative_only_card_count:negativeRows.length,
     negative_label_policy:"rejected_prediction_only_no_positive_identity_no_production_suppression",
    excluded,source_screenshots:screenshots,
    entries:rows,negative_entries:negativeRows};
  const snapshotKey=ROOT+"snapshots/"+digest+"/manifest.json";
  const existing=await json(env,snapshotKey);
  if(existing?.version===digest)return existing; // immutable content-hashed snapshot
  await putJson(env,snapshotKey,manifest);
  await putJson(env,ROOT+"snapshot-latest.json",{schema_version:1,version:digest,
    manifest_key:ROOT+"snapshots/"+digest+"/manifest.json",
    labeled_card_count:rows.length,negative_only_card_count:negativeRows.length,generated_at:manifest.generated_at,
    promotion_status:"not_approved"});
  return manifest;
}
function corr(a,b){
  if(a.length!==b.length)return 0;
  let ma=0,mb=0;for(let i=0;i<a.length;i++){ma+=a[i];mb+=b[i];}
  ma/=a.length;mb/=b.length;let dot=0,x=0,y=0;
  for(let i=0;i<a.length;i++){let u=a[i]-ma,v=b[i]-mb;dot+=u*v;x+=u*u;y+=v*v;}
  return x*y>1e-9?dot/Math.sqrt(x*y):0;
}
function similarity(a,b){
  const x=unb64(a.rgb16),y=unb64(b.rgb16);
  if(x.length!==768||y.length!==768)throw Error("bad descriptor size");
  let mae=0;for(let i=0;i<768;i++)mae+=Math.abs(x[i]-y[i]);
  const scoreColor=(corr(x,y)+1)/2;
  const ga=[],gb=[];
  const lum=(z,i)=>.299*z[i*3]+.587*z[i*3+1]+.114*z[i*3+2];
  for(let row=1;row<15;row++)for(let col=1;col<15;col++){
    const at=row*16+col;
    ga.push(lum(x,at+1)-lum(x,at-1),lum(x,at+16)-lum(x,at-16));
    gb.push(lum(y,at+1)-lum(y,at-1),lum(y,at+16)-lum(y,at-16));
  }
  const scoreEdge=(corr(ga,gb)+1)/2;
  return Number((.30*scoreColor+.58*scoreEdge+.12*(1-mae/(768*255))).toFixed(6));
}
async function evaluate(env,manifest){
  const entries=manifest.entries,results=[];
  for(const entry of entries){
    // True leave-one-ENTIRE-SCREENSHOT-out. No examples from target image.
    const train=entries.filter(x=>x.screenshot_sha256!==entry.screenshot_sha256);
    if(!train.length)continue;
    const byId=new Map();
    for(const ex of train){
      const s=similarity(entry,ex);
      const p=byId.get(ex.identity);
      if(!p||s>p.similarity)byId.set(ex.identity,{id:ex.identity,similarity:s,
        example_sha256:ex.screenshot_sha256,example_region_id:ex.region_id});
    }
    const ordered=[...byId.values()].sort((a,b)=>b.similarity-a.similarity||a.id.localeCompare(b.id));
    const truthRank=ordered.findIndex(x=>x.id===entry.identity)+1;
    const evidence=ordered[0];
    results.push({screenshot_sha256:entry.screenshot_sha256,region_id:entry.region_id,
      truth:entry.identity,baseline_top1:entry.predicted,
      baseline_correct:entry.predicted===entry.identity,
      example_top1:evidence?.id||null,example_top3:ordered.slice(0,3),
      example_top1_correct:evidence?.id===entry.identity,
      example_truth_rank:truthRank||null,number_train_screenshots:new Set(train.map(x=>x.screenshot_sha256)).size,
      same_identity_training_examples:train.filter(x=>x.identity===entry.identity).length,
      exemplar_supports_correcting_baseline:entry.predicted!==entry.identity&&evidence?.id===entry.identity,
      exemplar_would_break_baseline:entry.predicted===entry.identity&&evidence?.id!==entry.identity});
  }
  const baseline=results.filter(x=>x.baseline_correct).length,nearest=results.filter(x=>x.example_top1_correct).length;
  // This is a SHADOW HYPOTHESIS selected on the current samples, not a validated
  // promotion policy. Re-evaluate on truly independent future screenshots.
  const suggestedGate={min_similarity:.89,min_winner_margin:.25};
  for(const row of results){
    const [best,runnerUp]=row.example_top3||[];
    const margin=best&&runnerUp?best.similarity-runnerUp.similarity:0;
    row.shadow_rule_eligible=!!best&&best.similarity>=suggestedGate.min_similarity&&margin>=suggestedGate.min_winner_margin;
    row.shadow_rule_top1=row.shadow_rule_eligible?best.id:row.baseline_top1;
    row.shadow_rule_correct=row.shadow_rule_top1===row.truth;
    row.shadow_rule_margin=Number(margin.toFixed(6));
  }
  const shadowCorrect=results.filter(x=>x.shadow_rule_correct).length,
    shadowChanges=results.filter(x=>x.shadow_rule_eligible&&x.shadow_rule_top1!==x.baseline_top1),
    shadowRescues=shadowChanges.filter(x=>x.shadow_rule_correct),
    shadowRegressions=shadowChanges.filter(x=>!x.shadow_rule_correct&&x.baseline_correct);
  const assists=results.filter(x=>x.exemplar_supports_correcting_baseline);
  const regressions=results.filter(x=>x.exemplar_would_break_baseline);
  const report={schema_version:1,kind:"bazaar_shadow_in_game_exemplar_loso_v1",
    dataset:manifest.version,descriptor_version:FEATURE_VERSION,algorithm:ALGORITHM_VERSION,
    created_at:new Date().toISOString(),heldout_unit:"entire_screenshot_sha256",
    measured_samples:results.length,train_screenshots:manifest.screenshot_count,
    baseline_top1_correct:baseline,
    exemplar_only_top1_correct:nearest,
    baseline_errors:results.length-baseline,
    exemplar_rescue_opportunities:assists.length,
    exemplar_only_regressions_against_baseline:regressions.length,
    hypothesis_gate:{...suggestedGate,selection_basis:"exploratory_tuned_on_same_31_reviewed_examples",
      not_validated_for_production:true,observed_top1_correct:shadowCorrect,
      observed_changes:shadowChanges.length,observed_rescues:shadowRescues.length,
      observed_regressions:shadowRegressions.length,changed_predictions:shadowChanges.map(x=>({
        screenshot_sha256:x.screenshot_sha256,region_id:x.region_id,
        from:x.baseline_top1,to:x.shadow_rule_top1,correct:x.shadow_rule_correct
      }))},
    assist_examples:assists,regression_examples:regressions,
    per_region:results,
    caveats:[
      "The target screenshot is excluded from its training set, but near-duplicate boards may be present.",
      "Original feedback covers partial screenshots and is not representative population accuracy.",
      "The example-only nearest-neighbor score is not calibrated or safe for unconditional overrides.",
      "No example is ever allowed to determine its own heldout label.",
      "Automatic production promotion is disabled. Evaluation alone does not change the v6 matcher."
    ],
    production_promotion:{allowed:false,reason:"held-out generalization and no-regression evidence required"}};
  const evalKey=ROOT+"evaluations/"+manifest.version+"/leave-one-screenshot-out.json";
  if(!await json(env,evalKey))await putJson(env,evalKey,report);
  await putJson(env,ROOT+"evaluation-latest.json",{version:manifest.version,
    evaluation_key:ROOT+"evaluations/"+manifest.version+"/leave-one-screenshot-out.json",
    baseline_top1_correct:baseline,exemplar_only_top1_correct:nearest,measured_samples:results.length,
    promotion_allowed:false});
  return report;
}
// Completely separate, previously human-confirmed legacy fixture.
// This screenshot is NOT in the learning feedback library. It never becomes a
// training example or tuning input; it is used only as an independent guard.
async function evaluateExternalGold(env,job){
 const sha=String(job.screenshot_sha256||"");
 if(!HEX64.test(sha)||!Array.isArray(job.regions)||job.regions.length<1||job.regions.length>30)
   throw Error("invalid external gold fixture");
 const pointer=await json(env,ROOT+"snapshot-latest.json");
 const manifest=await json(env,pointer?.manifest_key||"");
 if(!manifest?.entries?.length)throw Error("no learning snapshot available");
 if(manifest.entries.some(x=>x.screenshot_sha256===sha))throw Error("external holdout is present in training");
 const canonical=await json(env,"catalogue/canonical-entity-types-v1.json");
 const itemIds=new Map((canonical?.records||[]).filter(x=>x.entity_type==="item")
   .map(x=>[x.asset_path,x.canonical_entity_id]));
 const local=await json(env,"debug/region-hypotheses-coarse-v6/"+sha+"/regions.json");
 const baseline=await json(env,"debug/region-fullcatalog-coarse-v6/"+sha+"/result.json");
 if(!local?.regions||!baseline?.regions)throw Error("historical control missing");
 const samples=[];
 for(const gold of job.regions){
   const region=local.regions.find(x=>x.region_id===gold.region_id);
   const prior=baseline.regions.find(x=>x.region_id===gold.region_id);
   const truth=itemIds.get(gold.canonical_visual_asset);
   if(!ID.test(truth)||!region||!prior||
     JSON.stringify(region.bbox)!==JSON.stringify(gold.box)||
     JSON.stringify(prior.bbox)!==JSON.stringify(gold.box))
     throw Error("mismatched independent gold identity or geometry "+gold.region_id);
   const art=await extractRegion(env,sha,gold.box,local.width,local.height);
   const regionRef=await json(env,"debug/region-multiscale-coarse-v6/"+sha+"/"+gold.region_id+".json");
   const oldTop1=regionRef?.ranking?.fusion?.[0]?.canonical_entity_id||prior.ranked_top?.[0]?.canonical_entity_id;
   const nearby=new Map();
   for(const item of manifest.entries){
     const score=similarity(art,item);
     const old=nearby.get(item.identity);
     if(!old||score>old.score)nearby.set(item.identity,{id:item.identity,score,source_sha:item.screenshot_sha256});
   }
   const top=[...nearby.values()].sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
   const [best,next]=top,margin=best&&next?best.score-next.score:0;
   const gated=!!best&&best.score>=.89&&margin>=.25;
   const trialTop1=gated?best.id:oldTop1;
   samples.push({region_id:gold.region_id,truth,baseline_top1:oldTop1,
     baseline_correct:oldTop1===truth,
     feedback_top1:best?.id||null,
     feedback_score:best?.score||null,
     feedback_margin:Number(margin.toFixed(6)),
     gate_eligible:gated,
     gated_top1:trialTop1,gated_correct:trialTop1===truth,
     changed:trialTop1!==oldTop1,
     from_training_screenshot:false});
 }
 const result={schema_version:1,kind:"bazaar_independent_gold_shadow_learning_check_v1",
   input_png_sha256:sha,
   snapshot_version:manifest.version,verified_gold_source:job.gold_source||"external_explicit_labels",
   generated_at:new Date().toISOString(),heldout_from_training:true,
   reviewed_cards:samples.length,
   baseline_top1_correct:samples.filter(x=>x.baseline_correct).length,
   gated_top1_correct:samples.filter(x=>x.gated_correct).length,
   changed_predictions:samples.filter(x=>x.changed).length,
   regressions:samples.filter(x=>x.baseline_correct&&!x.gated_correct).length,
   samples,
   safety:"External holdout is never included in the reference library; no production promotion."};
 const key=ROOT+"heldout/"+sha+"/"+manifest.version+".json";
 if(!await json(env,key))await putJson(env,key,result);
 await putJson(env,ROOT+"heldout-latest.json",{key,version:manifest.version,
   baseline_correct:result.baseline_top1_correct,gated_correct:result.gated_top1_correct,
   regressions:result.regressions,promotion_allowed:false});
 return result;
}

async function run(env){
  const manifest=await snapshot(env);
  const report=await evaluate(env,manifest);
  await putJson(env,ROOT+"status-latest.json",{schema_version:1,state:"completed",
    completed_at:new Date().toISOString(),snapshot_version:manifest.version,
    examples:manifest.labeled_card_count,source_screenshots:manifest.screenshot_count,
    baseline_correct:report.baseline_top1_correct,
    shadow_gate_correct:report.hypothesis_gate?.observed_top1_correct||null,
    promotion_allowed:false,
    note:"Previous error-latest records are historical, not the latest processing state."});
  return {version:manifest.version,examples:manifest.labeled_card_count,
    corrected:manifest.corrected_identity_examples,measured:report.measured_samples,
    baseline_top1_correct:report.baseline_top1_correct,
    exemplar_only_top1_correct:report.exemplar_only_top1_correct,
    rescue_opportunities:report.exemplar_rescue_opportunities,
    regressions:report.exemplar_only_regressions_against_baseline,
    shadow_rule_correct:report.hypothesis_gate.observed_top1_correct,
    production_changed:false};
}
export default {
  async fetch(request){
    if(new URL(request.url).pathname==="/health")
      return new Response(JSON.stringify({ok:true,mode:"learning_shadow_only",
        production_inference_unchanged:true}),{headers:{"content-type":"application/json"}});
    return new Response("Not found",{status:404});
  },
  async queue(batch,env){
    for(const message of batch.messages){
      try{
        const b=message.body||{};
        if(b.kind==="learning_rebuild_v1")await run(env);
        else if(b.kind==="learning_eval_external_gold_v1")await evaluateExternalGold(env,b);
        else throw Error("unsupported queue message");
        message.ack();
      }catch(e){
        console.error("learning worker job failed",String(e));
        try{await putJson(env,ROOT+"error-latest.json",{error:String(e),stack:e?.stack||null,at:new Date().toISOString(),kind:message.body?.kind||null});}catch(_){/* log already recorded */}
        message.retry();
      }
    }
  }
};