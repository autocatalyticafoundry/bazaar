import test from 'node:test';
import assert from 'node:assert/strict';
import {promoteRecognitionSource,validateReleaseArtifacts,DRAGONS_RELEASE} from '../dragons-reference-promotion-v1.mjs';

const source=[
'const SNAPSHOT_KEY = "catalogue/visual-catalogue-screen-native-repaired-v3.json";',
'const BZ_CANONICAL_TYPES_V1="catalogue/canonical-entity-types-v1.json";',
'if(manifest.kind!=="canonical_entity_type_asset_map_v1") throw Error("typed");',
'const source="catalogue/item-native-rgba32-repaired-v2.json";',
'if(catalog.kind!=="typed_item_native_rgba32_corpus_repaired_v2") throw Error("bank");',
'if(d.quality!=="native_rgba32"){excluded.push({asset:ref.asset_path,error:"non_native_32px_descriptor"});continue;}',
'const source_32="catalogue/item-native-rgba32-repaired-v2.json";',
'candidate_universe:loc.regions.length?1483:null',
'r.coarse_count||1483',
'const score_semantics="over all 1078 items";',
'async function bzFullConvRegionV1(){}',
'async function bzMultiscaleRegionV1(){}',
'export default {}',
'/* '+'.'.repeat(101000)+' */'
].join('\n');

test('actual promotion rewires 16px, 32px, typed references and accurate counts',()=>{
 const out=promoteRecognitionSource(source);
 for(const key of [DRAGONS_RELEASE.active_16,DRAGONS_RELEASE.active_32,DRAGONS_RELEASE.active_types]){
  assert.ok(out.includes(key));
 }
 assert.ok(out.includes('validated_shadow_replay_v1'));
 assert.ok(out.includes('candidate_universe:loc.regions.length?1195:null'));
 assert.ok(out.includes('over all 1195 items'));
 assert.doesNotMatch(out,/catalogue\/item-native-rgba32-repaired-v2/);
 assert.doesNotMatch(out,/catalogue\/canonical-entity-types-v1/);
 assert.throws(()=>promoteRecognitionSource(out),/Unsafe production patch/);
});

test('patch refuses unexpected recognizer source and stale source format',()=>{
 assert.throws(()=>promoteRecognitionSource('hello'),/Unexpected compiled/);
 assert.throws(()=>promoteRecognitionSource(source.replace('over all 1078 items','over all 1000 items')),/Unsafe production patch/);
});

test('release artifacts require independent screenshot gains, no known regressions and complete references',()=>{
 const fingerprints={fingerprints:new Array(1805),shadow_only:false};
 const art32={rows:Array.from({length:1195},(_,i)=>({asset_path:'art-'+i,quality:i>=1078?{matcher_validation_status:'validated_shadow_replay_v1'}:'native_rgba32'})),shadow_only:false,kind:'typed_item_native_rgba32_corpus_dragons_active_v1'};
 const types={records:new Array(1650),shadow_only:false,kind:'canonical_entity_type_asset_map_dragons_active_v1'};
 const benchmark={kind:'dragons_augmented_actual_screenshot_shadow_benchmark_v1',reviewed_region_count:52,screenshot_count:8,previously_correct_preserved:44,newly_correct:4,baseline_would_regress:0};
 assert.equal(validateReleaseArtifacts({fingerprints,art32,types,benchmark}).ok,true);
 assert.throws(()=>validateReleaseArtifacts({fingerprints,art32,types,benchmark:{...benchmark,baseline_would_regress:1}}),/benchmark/);
 assert.throws(()=>validateReleaseArtifacts({fingerprints,art32:{...art32,rows:art32.rows.slice(1)},types,benchmark}),/invariants/);
});
