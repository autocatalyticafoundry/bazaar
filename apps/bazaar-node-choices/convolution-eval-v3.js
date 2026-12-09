// Independent comparison on human-reviewed screenshots. Labels are loaded ONLY
// after both matchers return their rankings; never passed to either matcher.
// This deliberately does not write over the old v2 benchmark or predictions.
const NODE_V3_EVAL_ROOT="eval/node-convolution-v3/";
async function benchmarkNodeConvolutionV3(env,sha){
 if(!IMG_RE.test(sha))throw Error("invalid benchmark screenshot sha");
 const run=await getJSON(env,ROOT+"results/"+sha+"/result.json");
 if(run?.screen_type!=="hour_choice"||run.screenshot_sha256!==sha||
    !Array.isArray(run.choices))throw Error("source verified node result absent");
 const key=run.source_key;
 if(typeof key!=="string"||!(key.startsWith(ROOT+"inputs/")||key.startsWith("perception/inputs/")))
   throw Error("bad input reference in result");
 const object=await env.BENCHMARK_R2.get(key);
 if(!object)throw Error("screenshot object missing");
 const bytes=await object.arrayBuffer();
 const actualSha=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),
   v=>v.toString(16).padStart(2,"0")).join("");
 if(actualSha!==sha)throw Error("screenshot checksum mismatch");
 const publicArt=await readNodeArtBank(env);
 if(publicArt.count<200)throw Error("incomplete independently sourced node artwork bank");
 const ranked=[];
 // No knowledge of the expected identity during image extraction or inference.
 for(const choice of run.choices){
  if(!validArtworkBox(choice.art_bbox,run.image_dimensions.width,run.image_dimensions.height))
   continue;
  const img=await screenshotCrop(env,key,choice.art_bbox);
  const baseline=rankNodeCandidates(img,publicArt.refs);
  const convolution=rankNodeCandidatesConvolutionV3(img,publicArt.refs,choice.art_bbox);
  ranked.push({slot:choice.slot,
    baseline_top:baseline.scores.slice(0,8),
    convolution_top:convolution.scores.slice(0,8),
    convolution_all_ids:convolution.scores.map(r=>r.canonical_id),
    baseline_all_ids:baseline.scores.map(r=>r.canonical_id),
    convolution_diagnostics:convolution.diagnostics});
 }
 const gold=latestNodeLabels(await nodeFeedbackHistory(env,sha),sha);
 const results=ranked.map(p=>{
  const label=gold.get(p.slot);
  const expected=label?.verdict==="not_node"?null:label?.actual_canonical_id;
  const valid=!!(expected&&NODE_ART_ID.test(expected));
  const baselineRank=valid?p.baseline_all_ids.indexOf(expected):-1,
        convolutionRank=valid?p.convolution_all_ids.indexOf(expected):-1;
  return {slot:p.slot,expected:valid?expected:null,kind:valid?expected.split(":")[1]:null,
   baseline_top1:p.baseline_top[0]?.canonical_id||null,
   convolution_top1:p.convolution_top[0]?.canonical_id||null,
   baseline_rank:baselineRank<0?null:baselineRank+1,
   convolution_rank:convolutionRank<0?null:convolutionRank+1,
   baseline_top3:baselineRank>=0&&baselineRank<3,
   convolution_top3:convolutionRank>=0&&convolutionRank<3,
   convolution_diagnostics:p.convolution_diagnostics,
   convolution_top:p.convolution_top.slice(0,5).map(r=>({
    id:r.canonical_id,score:r.similarity,kind:r.kind,warp:r.warp_mode,shift:r.cover_shift,
    gaussian_hog:r.components.gaussian_hog,pde_hog:r.components.pde_hog
   }))};
 });
 const reviewed=results.filter(x=>x.expected);
 const summarize=method=>({
  top1:reviewed.filter(x=>x[method+"_rank"]===1).length,
  top3:reviewed.filter(x=>x[method+"_top3"]).length,
  covered:reviewed.filter(x=>x.baseline_rank!==null).length,
  reviewed:reviewed.length
 });
 const report={schema_version:3,kind:"bazaar_node_convolution_vs_rgb_correlation",
  sha256:sha,source_key:key,created_at:new Date().toISOString(),
  evaluated_using:"only independently sourced composited game artwork",
  no_human_exemplars:true,no_scene_seed_refs:true,
  scoring_method:NODE_CONV_VERSION,reference_count:publicArt.count,
  baseline:summarize("baseline"),convolution:summarize("convolution"),
  results,limitations:"Small, non-held-out convenience sample; not a guarantee of generalization."};
 const output=NODE_V3_EVAL_ROOT+sha+".json";
 await putJSON(env,output,report);
 return {output_key:output,reference_count:report.reference_count,
  baseline:report.baseline,convolution:report.convolution,
  by_slot:results.map(r=>({slot:r.slot,expected:r.expected,
   baseline_top1:r.baseline_top1,convolution_top1:r.convolution_top1,
   baseline_rank:r.baseline_rank,convolution_rank:r.convolution_rank,
   convolution_detail_count:r.convolution_diagnostics.detailed_reference_count}))};
}
