import test from "node:test";
import assert from "node:assert/strict";
import {
  nodeHumanGray,nodeHumanAlignedSimilarity,nodeHumanVisualMatch,nodeHumanRankedOverride
} from "../worker.js";

function pattern(seed=9){
 const rgb=new Uint8Array(3072);
 for(let y=0;y<32;y++)for(let x=0;x<32;x++){
  const t=(y*32+x)*3,blob=Math.sin((x+seed)/3)*62+Math.cos((y-seed)/4)*54;
  rgb[t]=Math.max(0,Math.min(255,Math.round(100+blob+(seed*x)%29)));
  rgb[t+1]=Math.max(0,Math.min(255,Math.round(110+.64*blob+(seed*y)%37)));
  rgb[t+2]=Math.max(0,Math.min(255,Math.round(127-.35*blob+(x*y)%23)));
 }
 return rgb;
}
function shifted(source,dx,dy){
 const result=new Uint8Array(3072);
 for(let y=0;y<32;y++)for(let x=0;x<32;x++){
  const t=(y*32+x)*3,sx=x-dx,sy=y-dy;
  if(sx<0||sx>=32||sy<0||sy>=32){
   result[t]=40;result[t+1]=46;result[t+2]=32;
  }else result.set(source.subarray((sy*32+sx)*3,(sy*32+sx)*3+3),t);
 }
 return result;
}
function ref(id,rgb,extras={}){
 const [_,kind]=id.split(":");
 return {entity_id:id,kind,name:id.split(":").at(-1),rgb,
   reference_id:"human-verification-"+id,
   reference_kind:"authenticated_human_feedback",
   source_sha256:"b".repeat(64),...extras};
}
test("translation-tolerant grayscale matcher aligns independently shifted 32px portraits",()=>{
 const source=pattern(9),target=shifted(source,10,-4);
 const aligned=nodeHumanAlignedSimilarity(nodeHumanGray(target),nodeHumanGray(source));
 assert.ok(aligned.score>.82,"Shifted artwork should still correlate: "+aligned.score);
 assert.ok(Math.abs(aligned.shift.dx)>=6,"Best alignment must actually translate");
 assert.throws(()=>nodeHumanAlignedSimilarity(new Uint8Array(20),new Uint8Array(1024)),/Invalid/);
});
test("only a strong distinctive human-source hit changes the baseline identity",()=>{
 const source=pattern(9),target=shifted(source,8,-4);
 const references=[ref("bazaar:event:the-lost-crate",source),
   ref("bazaar:event:the-docks",pattern(73)),
   ref("bazaar:merchant:shelter-shelby",pattern(117))];
 const proposal=nodeHumanVisualMatch(target,references);
 assert.ok(proposal,"Expected strong human match");
 assert.equal(proposal.canonical_id,"bazaar:event:the-lost-crate");
 assert.ok(proposal.score>=.81);
 assert.ok(proposal.margin>=.08);
 assert.equal(proposal.source,"authenticated_human_cross_scene_shift_alignment");
 assert.match(proposal.validation_status,/provisional/);
 const baseline=[
  {canonical_id:"bazaar:merchant:tok-s-clocks",name:"Tok's Clocks",kind:"merchant",similarity:.69},
  {canonical_id:"bazaar:event:the-docks",name:"The Docks",kind:"event",similarity:.64}
 ];
 const reordered=nodeHumanRankedOverride(baseline,proposal);
 assert.equal(reordered[0].canonical_id,"bazaar:event:the-lost-crate");
 assert.equal(reordered[0].source,"authenticated_human_cross_scene_shift_alignment");
 assert.equal(reordered[1].canonical_id,baseline[0].canonical_id);
 assert.equal(baseline[0].canonical_id,"bazaar:merchant:tok-s-clocks");
});
test("ambiguous, single-class, invalid-type or oversized human banks do not override",()=>{
 const base=pattern(14),duplicate=ref("bazaar:event:the-docks",base);
 const wrongType=ref("bazaar:event:the-lost-crate",pattern(5),{kind:"merchant"});
 assert.equal(nodeHumanVisualMatch(base,[duplicate,{...duplicate,reference_id:"same-id-other"}]),null);
 assert.equal(nodeHumanVisualMatch(base,[duplicate,wrongType]),null);
 const ambiguous=[duplicate,ref("bazaar:event:the-lost-crate",new Uint8Array(base))];
 assert.equal(nodeHumanVisualMatch(base,ambiguous),null);
 assert.equal(nodeHumanVisualMatch(base,Array.from({length:161},()=>duplicate)),null);
 assert.deepEqual(nodeHumanRankedOverride([{canonical_id:"old"}],null),[{canonical_id:"old"}]);
});
test("an already-correct top candidate is not needlessly disturbed",()=>{
 const original=[{canonical_id:"bazaar:event:the-lost-crate",similarity:.71,source:"source_game_art"},
   {canonical_id:"bazaar:merchant:tok-s-clocks",similarity:.69}];
 const aligned={canonical_id:"bazaar:event:the-lost-crate",score:.85,margin:.12};
 assert.deepEqual(nodeHumanRankedOverride(original,aligned),original);
});
test("an existing lower-ranked identity moves to first and retains old score for evaluation",()=>{
 const original=[{canonical_id:"bazaar:event:apothecary",similarity:.70},
   {canonical_id:"bazaar:merchant:kina",name:"Kina",kind:"merchant",similarity:.60}];
 const candidate={canonical_id:"bazaar:merchant:kina",score:.85,margin:.14,source_sha256:"f".repeat(64)};
 const result=nodeHumanRankedOverride(original,candidate);
 assert.equal(result[0].canonical_id,"bazaar:merchant:kina");
 assert.equal(result[0].raw_convolution_similarity,.60);
 assert.equal(result[0].similarity,.85);
 assert.equal(result[1].canonical_id,"bazaar:event:apothecary");
});
