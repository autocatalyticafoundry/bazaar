import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {finalizeNodeArtShard,finalizeNodeArtBank} from "../worker.js";
const source=JSON.parse(fs.readFileSync(new URL("../../../catalogue/node-art-source-manifest-v2.json",import.meta.url)));
test("16 bounded shards build exactly 242 sourced references within Free Worker subrequest budget",async()=>{
 const objects=new Map(),keys=new Set();
 const json=x=>({text:async()=>JSON.stringify(x)});
 const references=source.records;
 objects.set("catalogue/node-art-source-manifest-v2.json",source);
 for(const row of references){
  const slug=row.entity_id.split(":")[2],kind=row.kind;
  const image="catalogue/node-art-composites-v2/"+kind+"/"+slug+".png";
  keys.add(image);
  objects.set("catalogue/node-art-descriptors-v2/"+kind+"/"+slug+".json",{
   kind:"bazaar_node_external_game_art_v2",entity_id:row.entity_id,
   node_kind:kind,name:row.name,source_asset_hash:row.asset_hash,
   rgb32:Buffer.alloc(3072,127).toString("base64"),reference_id:"test-"+slug,
   reference_kind:"source_game_art_composited",composite_sha256:"a".repeat(64),
   composite_image_key:image,source_page:row.source_page
  });
 }
 let r2calls=0;
 const env={BENCHMARK_R2:{
   async get(key){r2calls++;return objects.has(key)?json(objects.get(key)):null},
   async head(key){r2calls++;return keys.has(key)?{key}:null},
   async put(key,value){r2calls++;objects.set(key,JSON.parse(value))}
 }};
 for(let shard=0;shard<16;shard++){
  r2calls=0;
  const result=await finalizeNodeArtShard(env,shard);
  assert.equal(result.status,"shard_finalized");
  assert.ok(r2calls<=40,"Too many Free Worker R2 subrequests for shard "+shard+": "+r2calls);
 }
 r2calls=0;
 const result=await finalizeNodeArtBank(env);
 assert.equal(result.references,206);assert.equal(result.missing,0);
 assert.equal(result.excluded_shared_art,36);
 assert.equal(result.counts.event,130);assert.equal(result.counts.merchant,52);
 assert.equal(result.counts.trainer,24);assert.equal(result.counts.location,0);
 assert.ok(r2calls<25,"Master finalization exceeds bounded R2 operations");
 const bank=objects.get("catalogue/node-art-bank-v2.json");
 assert.equal(bank.rows.length,206);assert.equal(bank.shard_count,16);
 assert.equal(bank.excluded_shared_art_count,36);
 assert.equal(bank.eligible_visual_identity_count,206);
 // Missing shard must fail rather than create a false-complete bank.
 objects.delete("catalogue/node-art-final-shards-v2/03.json");
 await assert.rejects(()=>finalizeNodeArtBank(env),/missing/);
});
