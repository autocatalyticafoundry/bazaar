import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {nodeArtSourceOk,nodeArtRgb32,rankNodeCandidates} from "../worker.js";
const source=JSON.parse(fs.readFileSync(new URL("../../../catalogue/node-art-source-manifest-v2.json",import.meta.url),"utf8"));
const catalogue=JSON.parse(fs.readFileSync(new URL("../../../catalogue/node-name-catalogue-v2.json",import.meta.url),"utf8"));
const names=new Map(catalogue.entries.map(x=>[x.id,x]));
test("source-backed art corpus has 242 valid, strictly typed, distinct references",()=>{
 assert.equal(source.records.length,242);
 const expected={event:166,merchant:52,trainer:24,location:0};
 assert.deepEqual(source.counts,expected);
 const seen=new Set();
 for(const row of source.records){
  assert.ok(nodeArtSourceOk(row),row.entity_id);
  assert.equal(row.kind,row.entity_id.split(":")[1]);
  assert.equal(names.get(row.entity_id)?.kind,row.kind);
  assert.ok(!seen.has(row.entity_id),"Duplicate identity");
  seen.add(row.entity_id);
  assert.ok(row.source_page.startsWith("https://bazaardb.gg/card/"));
 }
 assert.equal(seen.has("bazaar:event:a-strange-mushroom"),true);
 assert.equal(seen.has("bazaar:merchant:kina"),true);
 assert.equal(seen.has("bazaar:event:security-center"),true);
 assert.equal(seen.has("bazaar:trainer:pip"),true);
});
test("reference URL validation rejects kind forgery and non-provenance URLs",()=>{
 const ref=source.records[0];
 assert.equal(nodeArtSourceOk({...ref,kind:"trainer"}),false);
 assert.equal(nodeArtSourceOk({...ref,foreground_url:"https://attacker.example/evil.webp"}),false);
 assert.equal(nodeArtSourceOk({...ref,asset_hash:"deadbeef"}),false);
 assert.equal(nodeArtSourceOk({...ref,entity_id:"bazaar:location:a-strange-mushroom"}),false);
});
test("128px Cloudflare RGB art becomes 32px normalized art without browser pixels",()=>{
 const rgb=new Uint8Array(128*128*3);
 for(let i=0;i<rgb.length;i+=3){rgb[i]=123;rgb[i+1]=77;rgb[i+2]=255}
 const out=nodeArtRgb32(rgb,128,128);
 assert.equal(out.length,3072);assert.deepEqual([...out.slice(0,6)],[123,77,255,123,77,255]);
 assert.throws(()=>nodeArtRgb32(rgb,32,32),/Unexpected/);
});
test("category-aware matcher deduplicates entity references and ranks type separately",()=>{
 const make=(v)=>Uint8Array.from({length:3072},(_,i)=>(i*11+v+Math.floor(i/3)*17)%256);
 const target=make(0),merchant=make(127),event=make(0);
 const refs=[
  {entity_id:"bazaar:event:a-strange-mushroom",name:"A Strange Mushroom",kind:"event",reference_id:"external",reference_kind:"source_game_art_composited",rgb:event},
  {entity_id:"bazaar:event:a-strange-mushroom",name:"A Strange Mushroom",kind:"event",reference_id:"old-seed",reference_kind:"seed_from_human_labeled_screenshot",rgb:merchant},
  {entity_id:"bazaar:merchant:kina",name:"Kina",kind:"merchant",reference_id:"merchant-art",reference_kind:"source_game_art",rgb:merchant},
  {entity_id:"bazaar:trainer:pip",name:"Pip",kind:"trainer",reference_id:"trainer-art",reference_kind:"source_game_art_composited",rgb:make(95)},
  {entity_id:"bazaar:location:fake",name:"Forgery",kind:"trainer",reference_id:"invalid",rgb:event}
 ];
 const out=rankNodeCandidates(target,refs);
 assert.equal(out.scores.length,3);
 assert.equal(out.scores[0].canonical_id,"bazaar:event:a-strange-mushroom");
 assert.equal(out.scores[0].reference_id,"external");
 assert.equal(out.type_rankings.event.length,1);
 assert.equal(out.type_rankings.merchant.length,1);
 assert.equal(out.type_rankings.trainer.length,1);
 assert.equal(out.type_rankings.location.length,0);
 assert.equal(out.kind_scores[0].kind,"event");
 assert.ok(out.kind_margin>0);
});
