import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {nodeLearningIdentityMap} from "../worker.js";
const names=JSON.parse(fs.readFileSync(new URL("../../../catalogue/node-name-catalogue-v2.json",import.meta.url),"utf8"));
test("all typed public catalogue identities are eligible for real human-labelled learning",()=>{
 const map=nodeLearningIdentityMap({rows:[{entity_id:"bazaar:merchant:kina",kind:"merchant",name:"Kina"}]},
   {rows:[{entity_id:"bazaar:event:security-center",kind:"event",name:"Security Center"}]},[],names);
 assert.ok(map.size>=255);
 for(const item of names.entries){assert.equal(map.get(item.id)?.kind,item.kind,item.id)}
 assert.equal(map.get("bazaar:trainer:pip")?.kind,"trainer");
 assert.equal(map.get("bazaar:event:abandoned-property")?.kind,"event");
 assert.equal(map.get("bazaar:location:security-center"),undefined);
});
test("wrong-type identity prefixes, malformed names and incorrect public catalogue type are rejected",()=>{
 const corrupted={...names,entries:[
  {id:"bazaar:event:kina",kind:"merchant",name:"Kina"},
  {id:"bazaar:trainer:pip",kind:"trainer",name:"Pip"},
  {id:"bazaar:event:wrong-id!",kind:"event",name:"Invalid"},
  {id:"bazaar:location:a-strange-mushroom",kind:"event",name:"A Strange Mushroom"}]};
 const result=nodeLearningIdentityMap({rows:[]},{rows:[]},[],corrupted);
 assert.equal(result.size,1);
 assert.equal(result.get("bazaar:trainer:pip")?.name,"Pip");
});
test("human provisional location discovery remains eligible, without fake catalogued location references",()=>{
 const result=nodeLearningIdentityMap(null,null,[{entity_id:"bazaar:location:custom-place",kind:"location",name:"Custom Place"}],names);
 assert.equal(result.get("bazaar:location:custom-place").kind,"location");
});
