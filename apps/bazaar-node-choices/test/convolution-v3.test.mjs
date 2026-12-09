import test from "node:test";
import assert from "node:assert/strict";
import {rankNodeCandidatesConvolutionV3,nodeConvGrid,nodeConvSummary,nodeConvCompare} from "../worker.js";
const make=(seed)=>Uint8Array.from({length:3072},(_,i)=>
  (seed*37+Math.floor(i/3)*13+Math.floor(i/(32*3))*19+
    ((i%97)*seed)%101)%256);
const ref=(kind,name,seed)=>({entity_id:"bazaar:"+kind+":"+name,name,kind,
  reference_id:"public-art-"+name,reference_kind:"source_game_art_composited",rgb:make(seed)});
test("4px coarse grid and 16/32px convolution are well-formed",()=>{
 const a=make(19);
 for(const n of [4,16,32]){
  const g=nodeConvGrid(a,n,.88,"cover",-.16);
  assert.equal(g.length,n*n*3);
  assert.ok([...g].every(x=>x>=0&&x<=1));
  const s=nodeConvSummary(g,n);
  assert.equal(s.gray.length,n*n);assert.equal(s.pde.length,n*n);
  assert.equal(s.hog.length,192);assert.equal(s.pdeHog.length,192);
  const self=nodeConvCompare(s,s);
  assert.ok(self.score>.99,"Identical features must compare highly");
 }
});
test("full coarse-corpus search retrieves a target outside an arbitrary legacy shortlist",()=>{
 const refs=[];
 for(let i=1;i<=85;i++)refs.push(ref("merchant","dummy-"+i,i));
 refs.push(ref("trainer","pip",199));
 const expected=refs.at(-1);
 const r=rankNodeCandidatesConvolutionV3(new Uint8Array(expected.rgb),refs,{width:85,height:85});
 assert.equal(r.diagnostics.valid_reference_count,86);
 assert.ok(r.diagnostics.detailed_reference_count<=64);
 assert.equal(r.scores[0].canonical_id,expected.entity_id);
 assert.equal(r.type_rankings.trainer[0].canonical_id,expected.entity_id);
 assert.ok(r.scores[0].score16>0&&r.scores[0].score16<=1);
 assert.ok(r.scores[0].score32>0&&r.scores[0].score32<=1);
 // The card matcher intentionally trims target edges but not reference edges;
 // even identical source pixels therefore do not yield exactly 1.0.
 assert.equal(r.scores[0].source,"source_game_art_composited");
});
test("strict kind checks and canonical dedup are preserved after convolution",()=>{
 const a=ref("event","a-strange-mushroom",22);
 const same={...a,reference_id:"duplicate-portrait",rgb:make(81)};
 const bad={...a,entity_id:"bazaar:trainer:forgery",kind:"merchant",reference_id:"forgery"};
 const r=rankNodeCandidatesConvolutionV3(new Uint8Array(a.rgb),
   [a,same,bad,ref("merchant","kina",60),ref("trainer","pip",80)],{width:80,height:105});
 assert.equal(r.scores.length,3);
 assert.equal(r.scores.filter(x=>x.canonical_id===a.entity_id).length,1);
 assert.equal(r.type_rankings.location.length,0);
 assert.equal(r.kind_scores.length,3);
 assert.ok(r.kind_margin!==null);
 assert.throws(()=>rankNodeCandidatesConvolutionV3(new Uint8Array(300),[a],{width:1,height:1}),/invalid 32px/);
});
test("cover views change appearance rather than reusing stretched samples",()=>{
 const r=make(11);
 const stretch=nodeConvGrid(r,16,.68,"stretch",0);
 const center=nodeConvGrid(r,16,.68,"cover",0);
 const side=nodeConvGrid(r,16,.68,"cover",.16);
 assert.notDeepEqual([...stretch],[...center]);
 assert.notDeepEqual([...center],[...side]);
});
