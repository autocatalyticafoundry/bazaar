// Independent external-art benchmark: never uses screenshot-derived references.
const PUBLIC_ART_EVAL_ROOT="eval/node-external-art-v2/";
async function benchmarkPublicNodeArt(env,screenshotShas){
 const bank=await readNodeArtBank(env);
 if(!bank.refs.length)throw Error("Public art bank is not finalized");
 const results=[],scenes=[];
 for(const sha of screenshotShas){
  if(!IMG_RE.test(sha))throw Error("Invalid screenshot SHA");
  const run=await getJSON(env,ROOT+"results/"+sha+"/result.json");
  if(run?.screen_type!=="hour_choice"||run.screenshot_sha256!==sha)continue;
  const key=run.source_key;
  if(typeof key!=="string"||!(key.startsWith(ROOT+"inputs/")||key.startsWith("perception/inputs/")))
   throw Error("Invalid stored input key");
  const source=await env.BENCHMARK_R2.get(key);
  if(!source)throw Error("Missing benchmark screenshot");
  const bytes=await source.arrayBuffer();
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),
   x=>x.toString(16).padStart(2,"0")).join("");
  if(digest!==sha)throw Error("Incorrect screenshot checksum in evaluation");
  const reduced=await resized(env,key,IMAGE_WIDTH);
  const fingerprint=sceneFingerprint(reduced.rgb,reduced.width,reduced.height);
  const duplicate=scenes.some(s=>hexDistance(s.fingerprint,fingerprint)<=6);
  const feedback=latestNodeLabels(await nodeFeedbackHistory(env,sha),sha);
  const labels=[];
  for(const choice of run.choices||[]){
   const annotation=feedback.get(choice.slot);
   if(!annotation||annotation.verdict==="not_node")continue;
   const actual=annotation.actual_canonical_id;
   if(!NODE_ART_ID.test(actual||"")||!validArtworkBox(choice.art_bbox,run.image_dimensions.width,run.image_dimensions.height))continue;
   const image=await screenshotCrop(env,key,choice.art_bbox);
   const ranked=rankNodeCandidates(image,bank.refs);
   const index=ranked.scores.findIndex(row=>row.canonical_id===actual);
   labels.push({slot:choice.slot,kind:actual.split(":")[1],
     expected_canonical_id:actual,prediction:ranked.scores[0]?.canonical_id||null,
     expected_rank:index>=0?index+1:null,covered:index>=0,hit_top1:index===0,hit_top3:index>=0&&index<3,
     expected_similarity:index>=0?ranked.scores[index].similarity:null,
     top_similarity:ranked.scores[0]?.similarity||null,
     candidate_count:ranked.scores.length,
     top_kind:ranked.kind_scores[0]?.kind||null,kind_margin:ranked.kind_margin});
  }
  results.push({sha256:sha,scene_fingerprint:fingerprint,near_duplicate_of_other_scene:duplicate,
   labels_count:labels.length,labels});
  if(!duplicate)scenes.push({sha,fingerprint});
 }
 const unique=results.filter(x=>!x.near_duplicate_of_other_scene);
 const labels=unique.flatMap(x=>x.labels);
 const covered=labels.filter(x=>x.covered);
 const kindCounts=Object.fromEntries(NODE_ART_KINDS.map(kind=>[kind,{
  reviewed:labels.filter(x=>x.kind===kind).length,
  covered:covered.filter(x=>x.kind===kind).length,
  top1:labels.filter(x=>x.kind===kind&&x.hit_top1).length,
  top3:labels.filter(x=>x.kind===kind&&x.hit_top3).length
 }]));
 const report={schema_version:2,kind:"bazaar_external_node_art_independent_scene_benchmark_v2",
  created_at:new Date().toISOString(),public_reference_count:bank.count,
  excludes:["human_screenshot_exemplars","same_scene_seeds","all screenshot-derived model references"],
  protocol:"Authenticated user labels and SHA-verified pixels; only independently sourced public artwork considered for candidate ranking.",
  scenes_considered:results.length,distinct_scenes:unique.length,
  reviewed_labeled_nodes:labels.length,visually_covered_nodes:covered.length,
  top1_count:labels.filter(x=>x.hit_top1).length,top3_count:labels.filter(x=>x.hit_top3).length,
  top1_over_all_reviewed:labels.length?labels.filter(x=>x.hit_top1).length/labels.length:null,
  top3_over_all_reviewed:labels.length?labels.filter(x=>x.hit_top3).length/labels.length:null,
  per_kind:kindCounts,results,
  limitations:"Small opportunistic human-feedback sample; not an unseen-screenshot accuracy guarantee. Artwork crop and game UI differences may depress scores."};
 const key=PUBLIC_ART_EVAL_ROOT+"latest.json";
 await putJSON(env,key,report);
 return {key,report};
}
