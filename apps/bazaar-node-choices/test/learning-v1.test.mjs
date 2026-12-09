import test from "node:test";
import assert from "node:assert/strict";
import {sceneFingerprint,hexDistance,latestNodeLabels,latestReferenceRevisions,validArtworkBox} from "../worker.js";
const sha="a".repeat(64), other="b".repeat(64);

test("scene hash remains stable across near-identical encoding",()=>{
 const w=90,h=80,a=new Uint8Array(w*h*3);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=(y*w+x)*3;
  a[i]=Math.floor(x*2.5);
  a[i+1]=Math.floor(y*2.5);
  a[i+2]=(x+y)%255;
 }
 const b=a.map(value=>Math.min(255,value+1));
 assert.equal(sceneFingerprint(a,w,h),sceneFingerprint(b,w,h));
 assert.equal(hexDistance(sceneFingerprint(a,w,h),sceneFingerprint(b,w,h)),0);
});
test("near-duplicate fingerprint Hamming distance",()=>{
 assert.equal(hexDistance("0000000000000000","0000000000000001"),1);
 assert.equal(hexDistance("0000000000000000","ffffffffffffffff"),64);
 assert.equal(hexDistance("bad","ffffffffffffffff"),64);
});
test("human feedback uses newest verdict per slot, not other screenshots",()=>{
 const event=(id,slot,verdict,time,source=sha)=>({
  kind:"human_node_choice_feedback_v1",source:"authenticated_screenshot_lab",screenshot_sha256:source,slot,verdict,
  recorded_at:time,event_id:id
 });
 const labels=latestNodeLabels([
  event("old","left","correct","2026-12-08T02:00:00Z"),
  event("new","left","not_node","2026-12-08T03:00:00Z"),
  event("wrong-screen","middle","correct","2026-12-08T04:00:00Z",other)
 ],sha);
 assert.equal(labels.get("left").verdict,"not_node");
 assert.equal(labels.size,1);
});
test("only newest revision of each screenshot contributes references",()=>{
 const d=(source,stamp,id)=>({source_screenshot_sha256:source,revision_at:stamp,revision_id:id,rows:[]});
 const docs=latestReferenceRevisions([
  d(sha,"2026-12-08T01:00:00Z","first"),
  d(other,"2026-12-08T01:00:00Z","other"),
  d(sha,"2026-12-08T02:00:00Z","newest")
 ]);
 assert.equal(docs.length,2);
 assert.equal(docs.find(x=>x.source_screenshot_sha256===sha).revision_id,"newest");
});
test("a revision with no confirmed nodes supersedes an earlier positive",()=>{
 const versions=latestReferenceRevisions([
  {source_screenshot_sha256:sha,revision_at:"2026-12-08T01:00:00Z",revision_id:"yes",rows:[{entity_id:"bazaar:event:security-center"}]},
  {source_screenshot_sha256:sha,revision_at:"2026-12-08T02:00:00Z",revision_id:"no",rows:[]}
 ]);
 assert.equal(versions[0].rows.length,0);
});
test("artwork boxes must be fully inside verified source image",()=>{
 assert.equal(validArtworkBox({x:1,y:1,width:32,height:32},100,100),true);
 assert.equal(validArtworkBox({x:80,y:1,width:32,height:32},100,100),false);
 assert.equal(validArtworkBox({x:0,y:0,width:3,height:32},100,100),false);
});

test("untrusted test feedback never enters production human labels",()=>{
 const labels=latestNodeLabels([{
  kind:"human_node_choice_feedback_v1",source:"synthetic_canary_test_only",
  screenshot_sha256:sha,slot:"left",verdict:"correct",
  recorded_at:"2026-12-08T01:00:00Z",event_id:"fake"
 }],sha);
 assert.equal(labels.size,0);
});
