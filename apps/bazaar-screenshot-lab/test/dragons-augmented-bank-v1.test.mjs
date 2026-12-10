import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {safeAppend} from "../dragons-augmented-bank-v1.js";
const overlay=JSON.parse(fs.readFileSync("catalogue/verified-item-id-overlay-v1.json","utf8")),
 source=JSON.parse(fs.readFileSync("catalogue/the-dragons-patch203-source-v1.json","utf8"));
test("Dragons item overlay distinguishes ready-to-evaluate references from shared images",()=>{
 const dragons=overlay.records.filter(x=>x.hero==="The Dragons");
 assert.equal(dragons.length,142);
 assert.equal(dragons.filter(x=>x.reference_art_status==="ingested_shadow_unbenchmarked").length,117);
 assert.equal(dragons.filter(x=>x.reference_art_status==="shared_art_quarantined").length,25);
 for(const x of dragons){
  assert.equal(x.production_visual_matcher_status,"not_yet_promoted");
  assert.equal(x.source_art_descriptor_keys.length,x.source_record_count);
  assert.equal(x.source_art_raw_keys.length,x.source_record_count);
 }
});
test("shadow merge preserves all 1,078 native rows and 1,533 type records without promoting shared package art",()=>{
 const baseline={record_count:1078,rows:Array.from({length:1078},(_,i)=>({asset_path:"legacy/"+i+".avif",rgba32:"legacy"}))};
 const types={records:Array.from({length:1533},(_,i)=>({entity_type:i<1078?"item":"skill",canonical_entity_id:"bazaar:item:legacy-"+i,asset_path:"legacy/"+i+".avif"}))};
 const counts=new Map();
 for(const x of source.items)counts.set(x.canonical_entity_id,(counts.get(x.canonical_entity_id)||0)+1);
 const eligible=source.items.filter(x=>counts.get(x.canonical_entity_id)===1);
 assert.equal(eligible.length,117);
 const rgb=btoa("a".repeat(3072)),rgba=btoa("b".repeat(4096));
 const rows=source.items.map((x,i)=>({
  kind:"bazaar_dragons_independent_art_descriptor_v1",
  entity_id:x.canonical_entity_id,source_card_id:x.source_card_id,
  source_sha256:"c".repeat(64),
  raw_art_key:"corpus/images/providers/bazaardb/items/"+x.source_card_id+".webp",
  rgb32:rgb,rgba32:rgba,sample_quality:{usable:true,stddev:55},
  matcher_eligible:counts.get(x.canonical_entity_id)===1
 }));
 const bank={entity_type:"item",source_count:180,reference_count:180,complete:true,matcher_eligible_count:117,rows};
 const out=safeAppend(baseline,types,bank);
 assert.equal(out.combined.record_count,1195);
 assert.equal(out.typed.records.length,1650);
 assert.equal(out.combined.shadow_only,true);
 assert.equal(out.combined.rows[0].asset_path,"legacy/0.avif");
 assert.equal(out.combined.rows[1077].asset_path,"legacy/1077.avif");
 assert.equal(out.combined.rows[1078].asset_path,"corpus/images/providers/bazaardb/items/"+eligible[0].source_card_id+".webp");
 assert.equal(out.typed.records[1533].canonical_entity_id,eligible[0].canonical_entity_id);
 const dup={...bank,rows:[...bank.rows]};
 dup.rows[0]={...dup.rows[0],entity_id:"bazaar:item:legacy-0"};
 assert.throws(()=>safeAppend(baseline,types,dup),/duplicate/i);
});
