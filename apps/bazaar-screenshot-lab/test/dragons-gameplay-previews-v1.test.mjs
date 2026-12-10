import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const source=JSON.parse(fs.readFileSync("catalogue/the-dragons-patch203-source-v1.json","utf8")),
 previews=JSON.parse(fs.readFileSync("catalogue/the-dragons-patch203-gameplay-previews-v1.json","utf8"));
test("The Dragons gameplay previews cover all 180 item and 155 skill source records",()=>{
 assert.equal(previews.schema_version,1);
 assert.equal(previews.counts.item_source_records,180);
 assert.equal(previews.counts.skill_source_records,155);
 assert.equal(previews.items.length,source.items.length);
 assert.equal(previews.skills.length,source.skills.length);
 for(const kind of ["items","skills"]){
  const known=new Map(source[kind].map(x=>[x.source_card_id,x]));
  assert.equal(new Set(previews[kind].map(x=>x.source_card_id)).size,known.size);
  for(const x of previews[kind]){
   const canonical=known.get(x.source_card_id);
   assert.ok(canonical,kind+" unknown "+x.source_card_id);
   assert.equal(x.canonical_entity_id,canonical.canonical_entity_id);
   assert.equal(x.source_page,canonical.source_page);
   assert.equal(x.name,canonical.name);
   assert.ok(x.listing_effects_preview.startsWith(x.name),x.name);
   assert.ok(x.listing_effects_preview.length>8&&x.listing_effects_preview.length<=320);
  }
 }
 const truncated=[...previews.items,...previews.skills].filter(x=>x.source_text_truncated_at_320_chars);
 assert.equal(truncated.length,previews.counts.rows_truncated_320_chars);
 assert.ok(truncated.length<=2);
});
test("Tier labels derive from source text and no new gameplay numbers are synthesized",()=>{
 for(const x of [...previews.items,...previews.skills]){
  if(x.source_tier_marker!==null)assert.ok(x.listing_effects_preview.includes(x.source_tier_marker));
  assert.ok(!("parsed_ability" in x));
 }
 const poster=previews.items.find(x=>x.name==="Event Poster");
 assert.ok(poster);
 assert.ok(poster.listing_effects_preview.includes("Dragon"));
 const amplifier=previews.items.find(x=>x.name==="Amp");
 assert.ok(amplifier.listing_effects_preview.includes("Haste"));
});
