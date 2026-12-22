import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const game=JSON.parse(readFileSync("catalogue/patch-21-0-gameplay-delta-v1.json","utf8"));
const identities=JSON.parse(readFileSync("catalogue/patch-21-0-human-identities-v1.json","utf8"));
const source=readFileSync("apps/bazaar-screenshot-lab/patch21-gameplay-v1.js","utf8");
const worker=readFileSync("apps/bazaar-screenshot-lab/worker.js","utf8");

function call(){
 const context={URL,Request,Response,console,Set,
  readJSON:async (_bucket,key)=>key==="catalogue/patch-21-0-gameplay-delta-v1.json"?game:null,
  err:(error,status)=>Response.json({error},{status}),
  send:data=>Response.json(data)};
 vm.runInNewContext(source+
   ";globalThis.exports={patch21ReadGameplay,patch21EntityView,patch21GameDataApi,patch21CatalogueApi};",context);
 return {api:context.exports,env:{BENCHMARK_R2:{}}};
}
test("official patch 21.0 manifest has complete and unique new identities",()=>{
 assert.equal(game.patch.id,"21.0");
 assert.equal(game.patch.published_date,"2026-12-21");
 assert.equal(game.additions.length,12);
 assert.equal(game.updates.length,73);
 assert.equal(new Set(game.updates.map(x=>x.canonical_entity_id)).size,72);
 assert.equal(new Set(game.additions.map(x=>x.canonical_entity_id)).size,12);
 assert.ok(game.additions.every(x=>x.entity_type==="item"&&x.visual_matcher_eligible===false));
 assert.ok(game.additions.every(x=>x.art_reference_status==="not_yet_ingested"));
 assert.equal(game.scope.new_skill_entities,0);
});
test("the 12 new names and three missing older item IDs are valid for manual correction but never visual inference",()=>{
 assert.equal(identities.record_count,15);
 assert.equal(identities.new_item_count,12);
 assert.equal(identities.records.length,15);
 assert.equal(identities.records.filter(x=>x.game_added_patch==="21.0").length,12);
 assert.equal(identities.records.filter(x=>x.game_changed_patch==="21.0").length,3);
 assert.ok(identities.records.every(x=>x.verified===true&&
  x.production_visual_matcher_status==="not_eligible"));
 assert.equal(new Set(identities.records.map(x=>x.canonical_entity_id)).size,15);
 assert.deepEqual(identities.skills.map(x=>x.canonical_entity_id),["bazaar:skill:catch-of-the-day"]);
 assert.deepEqual(identities.skills[0].hero_availability,["Jules","Vanessa"]);
});
test("new item records retain all announced details, not guessed art, tier order or mechanics",()=>{
 const byId=new Map(game.additions.map(x=>[x.canonical_entity_id,x]));
 const chord=byId.get("bazaar:item:chord-blaster");
 assert.equal(chord.stats.damage_raw,"10/20/40/80");
 assert.equal(chord.effects.length,3);
 assert.match(chord.effects[0],/B Note/);
 assert.match(chord.effects[1],/D Note/);
 assert.match(chord.effects[2],/F Note/);
 const cranberry=byId.get("bazaar:item:cranberries");
 assert.match(cranberry.effects[1],/Cranberry Muffin/);
 assert.match(cranberry.effects[2],/Sorbet/);
 assert.equal(byId.get("bazaar:item:premium-blue-piggles").minimum_tier,null);
 assert.equal(byId.get("bazaar:item:eye-patch").stats.max_health_modifier_percent_raw,"-10");
 assert.equal(byId.get("bazaar:item:dragon-s-tongue").stats.cooldown_increase_seconds_raw,"2");
});
test("existing skills and shared Catch of the Day identity are updated without duplicating a skill",()=>{
 const catchChanges=game.updates.filter(x=>x.canonical_entity_id==="bazaar:skill:catch-of-the-day");
 assert.equal(catchChanges.length,2);
 assert.deepEqual(catchChanges.map(x=>x.hero),["Jules","Vanessa"]);
 assert.equal(catchChanges[0].changes.find(x=>x.field==="crit_chance_percent_per_food_or_aquatic").current,"[2/3/4/5]");
 assert.equal(catchChanges[1].changes.find(x=>x.field==="hero_availability_add").current,"Vanessa");
 const updated=game.updates.find(x=>x.canonical_entity_id==="bazaar:skill:scramble-fighters");
 assert.equal(updated.changes.find(x=>x.field==="passive").current,"Your Vehicles and Drones have +50% Crit Chance.");
});
test("critical gameplay regressions are represented explicitly",()=>{
 const lookup=id=>game.updates.find(x=>x.canonical_entity_id===id);
 assert.equal(lookup("bazaar:item:dog").changes.find(x=>x.field==="damage").current,"[50/100/200/400]");
 assert.equal(lookup("bazaar:item:golf-clubs").changes.find(x=>x.field==="added_tag").current,"Toy");
 assert.equal(lookup("bazaar:item:green-screen").changes.find(x=>x.field==="transformation_copy").current,"Makes an exact copy of the transformed-into item");
 assert.equal(lookup("bazaar:item:equipment-van").changes.find(x=>x.field==="passive").current,"Merchants sell items for 1 less Gold.");
 assert.equal(lookup("bazaar:merchant:travel-agent").changes.find(x=>x.field==="spawn_days").current,"Day 4–9");
 assert.equal(game.global_rules.chests.earnable,false);
 assert.equal(game.global_rules.hero_rental.runs_per_hero_rental,3);
});
test("read-only data API exposes the full new item and updates only changed properties for older cards",async()=>{
 const {api,env}=call();
 const full=await api.patch21ReadGameplay(env);
 assert.equal(full.additions.length,12);
 const newItem=api.patch21EntityView(full,"bazaar:item:eye-patch");
 assert.equal(newItem.full_new_entity_definition.name,"Eye Patch");
 assert.equal(newItem.full_new_entity_definition.visual_matcher_eligible,false);
 const changed=api.patch21EntityView(full,"bazaar:item:bomb-squad");
 assert.equal(changed.new_entity_in_patch,false);
 assert.equal(changed.not_full_preexisting_entity_definition,true);
 assert.equal(changed.patch_changes.find(x=>x.field==="cooldown_seconds").current,"7");
 const shared=api.patch21EntityView(full,"bazaar:skill:catch-of-the-day");
 assert.equal(shared.heroes.length,2);
 assert.equal(shared.patch_changes.length,4);
 assert.equal(api.patch21EntityView(full,"bazaar:item:fictional"),null);
 const req=new Request("https://lab.example/api/game-data?id=bazaar:item:chord-blaster");
 const response=await api.patch21GameDataApi(req,env);
 assert.equal(response.status,200);
 assert.equal((await response.json()).name,"Chord Blaster");
 const notChanged=await api.patch21GameDataApi(new Request("https://lab.example/api/game-data?id=bazaar:item:fictional"),env);
 assert.equal(notChanged.status,404);
 const listing=await api.patch21CatalogueApi(new Request("https://lab.example/api/game-data/patch"),env);
 assert.equal((await listing.json()).new_items.length,12);
});
test("production Worker bundles the exact module, routes after authorization and retains existing item matcher corpus",()=>{
 assert.ok(worker.includes(source));
 for(const route of ['/api/game-data"','/api/game-data/patch"'])
  assert.ok(worker.includes(route));
 assert.ok(worker.indexOf("if(!await authorized(req,env))")<worker.indexOf('if(path==="/api/game-data"'));
 assert.ok(worker.includes('reference_corpus:"dragons-active-v1"'));
 assert.ok(worker.includes('item_reference_count:1195'));
 assert.ok(worker.includes('const FEEDBACK_PATCH21_IDENTITIES="catalogue/patch-21-0-human-identities-v1.json";'));
 assert.ok(worker.includes('x.production_visual_matcher_status!=="not_eligible"'));
});
