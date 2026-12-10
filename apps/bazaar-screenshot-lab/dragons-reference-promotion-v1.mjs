// Production promotion of validated The Dragons references.
// Pure transformation: input is the currently deployed recognition Worker source.
// Never mutates baseline R2 data; all catalogue keys are versioned and rollbackable.
export const DRAGONS_RELEASE = Object.freeze({
  release: "dragons_item_reference_v1",
  reference_count_before: 1078,
  reference_count_after: 1195,
  added_dragons: 117,
  benchmark_key: "eval/runs/2026-12-09-dragons-augmented-shadow-real-screens-v1.json",
  benchmark_screens: 8,
  benchmark_human_labels: 52,
  previously_correct_preserved: 44,
  improvements: 4,
  regressions: 0,
  active_16: "catalogue/visual-catalogue-screen-native-dragons-active-v1.json",
  active_32: "catalogue/item-native-rgba32-dragons-active-v1.json",
  active_types: "catalogue/canonical-entity-types-dragons-active-v1.json"
});

function replaceExactly(source, before, after, expected=1){
  const occurrences=source.split(before).length-1;
  if(occurrences!==expected)throw new Error("Unsafe production patch: expected "+expected+
    " matches, found "+occurrences+" for "+before.slice(0,90));
  return source.split(before).join(after);
}

export function promoteRecognitionSource(source){
  if(typeof source!=="string"||source.length<100000||
     !source.includes("async function bzFullConvRegionV1")||
     !source.includes("async function bzMultiscaleRegionV1")||
     !source.includes("export default"))
    throw new Error("Unexpected compiled recognizer source; refusing promotion");
  let out=source;
  out=replaceExactly(out,
    'const SNAPSHOT_KEY = "catalogue/visual-catalogue-screen-native-repaired-v3.json";',
    'const SNAPSHOT_KEY = "'+DRAGONS_RELEASE.active_16+'";');
  out=replaceExactly(out,
    'const BZ_CANONICAL_TYPES_V1="catalogue/canonical-entity-types-v1.json";',
    'const BZ_CANONICAL_TYPES_V1="'+DRAGONS_RELEASE.active_types+'";');
  out=replaceExactly(out,
    'manifest.kind!=="canonical_entity_type_asset_map_v1"',
    'manifest.kind!=="canonical_entity_type_asset_map_dragons_active_v1"');
  out=replaceExactly(out,
    '"catalogue/item-native-rgba32-repaired-v2.json"',
    '"'+DRAGONS_RELEASE.active_32+'"',2);
  out=replaceExactly(out,
    'catalog.kind!=="typed_item_native_rgba32_corpus_repaired_v2"',
    'catalog.kind!=="typed_item_native_rgba32_corpus_dragons_active_v1"');
  out=replaceExactly(out,
    'if(d.quality!=="native_rgba32"){excluded.push({asset:ref.asset_path,error:"non_native_32px_descriptor"});continue;}',
    'if(!(d.quality==="native_rgba32"||(d.quality?.matcher_validation_status==="validated_shadow_replay_v1"&&d.render_mode==="card_art"))){excluded.push({asset:ref.asset_path,error:"non_native_32px_descriptor"});continue;}');
  // Replace hardcoded old catalogue count in output metadata; no scoring change.
  out=replaceExactly(out,
    'candidate_universe:loc.regions.length?1483:null',
    'candidate_universe:loc.regions.length?1195:null');
  out=replaceExactly(out,
    'r.coarse_count||1483','r.coarse_count||1195');
  out=replaceExactly(out,
    'over all 1078 items','over all 1195 items');
  return out;
}

export function validateReleaseArtifacts({fingerprints,art32,types,benchmark}){
  if(fingerprints?.fingerprints?.length!==1805||
     art32?.rows?.length!==1195||
     types?.records?.length!==1650||
     fingerprints.shadow_only!==false||art32.shadow_only!==false||types.shadow_only!==false||
     art32.kind!=="typed_item_native_rgba32_corpus_dragons_active_v1"||
     types.kind!=="canonical_entity_type_asset_map_dragons_active_v1")
     throw new Error("Active reference bank invariants failed");
  const additions=art32.rows.filter(x=>x.quality?.matcher_validation_status==="validated_shadow_replay_v1");
  if(additions.length!==117||new Set(additions.map(x=>x.asset_path)).size!==117)
    throw new Error("Expected 117 distinct validated art descriptors");
  if(benchmark?.kind!=="dragons_augmented_actual_screenshot_shadow_benchmark_v1"||
     benchmark?.reviewed_region_count!==52||benchmark?.screenshot_count!==8||
     benchmark?.previously_correct_preserved!==44||
     benchmark?.newly_correct!==4||benchmark?.baseline_would_regress!==0)
    throw new Error("Held reference benchmark did not pass");
  return {ok:true,references:1195,added:117,benchmark_examples:52};
}
