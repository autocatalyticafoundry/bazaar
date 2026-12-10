import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {validRecord,imageQuality} from "../dragons-art-import-v1.js";
const m=JSON.parse(fs.readFileSync("catalogue/the-dragons-patch203-source-v1.json","utf8"));
test("complete patch-20.3 Dragons hero inventory is source-backed and type-safe",()=>{
 assert.equal(m.kind,"bazaar_dragons_patch203_external_corpus_v1");
 assert.equal(m.counts.item_source_records,180);
 assert.equal(m.counts.skill_source_records,155);
 assert.equal(m.counts.distinct_item_names,142);
 assert.equal(m.counts.distinct_skill_names,155);
 for(const [kind,rows] of [["item",m.items],["skill",m.skills]]){
  assert.equal(new Set(rows.map(x=>x.source_card_id)).size,rows.length);
  for(const x of rows){
   assert.ok(validRecord(x,kind),x.name);
   assert.ok(x.source_page.startsWith("https://bazaardb.gg/card/"));
   assert.ok(x.art_url.startsWith("https://s.bazaardb.gg/v1/z20.0/"));
  }
 }
});
test("shared merchant packages must be quarantined from exact image identity matching",()=>{
 const names=new Map(),hashes=new Map();
 for(const x of m.items){
  names.set(x.canonical_entity_id,(names.get(x.canonical_entity_id)||0)+1);
  if(!hashes.has(x.art_hash))hashes.set(x.art_hash,new Set());
  hashes.get(x.art_hash).add(x.canonical_entity_id);
 }
 assert.equal([...names].filter(x=>x[1]>1).length,25);
 const safe=m.items.filter(x=>names.get(x.canonical_entity_id)===1&&hashes.get(x.art_hash).size===1);
 assert.equal(safe.length,117);
 const shared=m.items.filter(x=>hashes.get(x.art_hash).size>1);
 assert.ok(shared.length>=25);
 for(const x of shared)assert.match(x.name,/Package/);
});
test("source-name canonical IDs are not invented by appending unverified variants",()=>{
 for(const x of m.items)assert.match(x.canonical_entity_id,/^bazaar:item:[a-z0-9][a-z0-9-]*$/);
 for(const x of m.skills)assert.match(x.canonical_entity_id,/^bazaar:skill:[a-z0-9][a-z0-9-]*$/);
 assert.equal(m.items.find(x=>x.name==="Event Poster").canonical_entity_id,"bazaar:item:event-poster");
 assert.equal(m.items.find(x=>x.name==="Mecha Dragon").canonical_entity_id,"bazaar:item:mecha-dragon");
 assert.equal(m.items.find(x=>x.name==="Dragon Statue").canonical_entity_id,"bazaar:item:dragon-statue");
});
test("art ingestion rejects malformed URLs, item/skill confusion and blank descriptors",()=>{
 const entry=m.items.find(x=>x.name==="Event Poster");
 assert.ok(entry&&validRecord(entry,"item"));
 assert.equal(validRecord({...entry,art_url:"https://evil.example.com/rogue.png"},"item"),false);
 assert.equal(validRecord({...entry,canonical_entity_id:"bazaar:skill:event-poster"},"item"),false);
 assert.equal(validRecord({...entry,name:"Untrusted Name"},"item"),false);
 assert.equal(imageQuality(new Uint8Array(3072)).usable,false);
 const meaningful=new Uint8Array(3072);
 for(let i=0;i<meaningful.length;i++)meaningful[i]=i%2?12:240;
 assert.equal(imageQuality(meaningful).usable,true);
});
