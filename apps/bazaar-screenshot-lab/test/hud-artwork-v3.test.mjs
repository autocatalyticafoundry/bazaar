import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import {dirname,resolve} from "node:path";
import {fileURLToPath} from "node:url";
const folder=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const source=readFileSync(resolve(folder,"hud-artwork-v3.js"),"utf8");
const worker=readFileSync(resolve(folder,"worker.js"),"utf8");
function setup(){
 const sha="a".repeat(64),other="b".repeat(64);
 const bank=()=>({kind:"bazaar_hud_skill_art_16px_canonical_reference_v1",
  reference_rows:Array.from({length:310},(_,i)=>({
   canonical_id:"bazaar:skill:skill-"+i,display_name:"Skill "+i,
   rgb16:btoa(String.fromCharCode(...Array.from({length:768},(_,k)=>(i*19+k*7)%256)))
  })),exact_duplicate_art_id_groups:[]});
 const img={width:300,height:200,rgb:new Uint8Array(300*200*3)};
 for(let y=0;y<img.height;y++)for(let x=0;x<img.width;x++){
  const p=(y*img.width+x)*3;
  img.rgb[p]=Math.round((x*9+y*3)%256);
  img.rgb[p+1]=Math.round((y*11+x*2)%256);
  img.rgb[p+2]=Math.round((x*5+y*7)%256);
 }
 const storage={get:async()=>({arrayBuffer:async()=>new ArrayBuffer(0)})};
 const sandbox={console,Uint8Array,Float32Array,BigInt,Request,Response,
  atob,btoa,URL,Number,Date,Map,Set,
  idok:x=>/^[0-9a-f]{64}$/.test(x),
  err:(msg,status)=>Response.json({error:msg},{status}),
  send:obj=>Response.json(obj),
  hudValidBoxV3:(box,size)=>box&&size&&box.x>=0&&box.y>=0&&box.width>=10&&
    box.height>=10&&box.x+box.width<=size.width&&box.y+box.height<=size.height,
  hudSourceBoxV3:x=>({...x}),
  hudReadOrAnalyzeV1:async()=>({pixel_size:{width:300,height:200}}),
  parsePNG:async()=>img,
  readJSON:async()=>bank(),
  hudSceneDistanceV2:(a,b)=>{let v=BigInt("0x"+a)^BigInt("0x"+b),n=0;while(v){v&=v-1n;n++}return n},
  hudHashSceneV2:()=> "a".repeat(16),
  hudArtworkRGB32V3:()=>btoa(String.fromCharCode(...new Uint8Array(3072)))
 };
 vm.runInNewContext(source+";globalThis.api={hudVisualIdV3,hudVisualOtherScenesV3,"+
  "hudVisualRGB16V3,hudSkillRefScoreV3,hudSkillBuildBankV3,hudSkillVisualRankV3,"+
  "hudSkillFrameScoreV3,hudVisualCandidatesV3,hudSkillRegionRankApiV3,hudVisualBoxV3};",sandbox);
 return {api:sandbox.api,sha,other,img,bank,storage};
}
test("hero and skill identities are typed, whitelist-limited, apostrophe aware",()=>{
 const {api}=setup();
 assert.equal(api.hudVisualIdV3("hero","Karnok"),"bazaar:hero:karnok");
 assert.equal(api.hudVisualIdV3("hero","Lord Arken"),null);
 assert.equal(api.hudVisualIdV3("skill_1","Karnok's Rage"),"bazaar:skill:karnok-s-rage");
 assert.equal(api.hudVisualIdV3("skill_8","Karnoks Rage"),"bazaar:skill:karnok-s-rage");
 assert.equal(api.hudVisualIdV3("skill_9","Karnok's Rage"),null);
});
test("current screenshot and near-duplicate scene never become recognition references",()=>{
 const {api,sha,other}=setup();
 const rows=[
  {field:"hero",source_sha256:sha,scene_signature:"f".repeat(16),truth:"Karnok",bbox:{x:2,width:20},image_size:{width:300,height:200}},
  {field:"hero",source_sha256:other,scene_signature:"a".repeat(16),truth:"Karnok",bbox:{x:2,width:20},image_size:{width:300,height:200}},
  {field:"hero",source_sha256:"c".repeat(64),scene_signature:"f".repeat(16),truth:"Karnok",bbox:{x:2,width:20},image_size:{width:300,height:200}}
 ];
 const result=api.hudVisualOtherScenesV3(rows,sha,"a".repeat(16),"hero");
 assert.equal(result.length,1);
 assert.equal(result[0].source_sha256,"c".repeat(64));
});
test("16px artwork matcher ranks an exact skill before unrelated artwork",()=>{
 const {api,img}=setup(),box={x:90,y:60,width:100,height:80};
 const pixel=api.hudVisualRGB16V3(img,box,.7);
 let sum=0,square=0;for(const v of pixel){sum+=v;square+=v*v}
 const exact={id:"bazaar:skill:initial-dose",name:"Initial Dose",rgb:pixel,
  sumB:sum,varB:768*square-sum*sum};
 const blank={id:"bazaar:skill:other",name:"Other",rgb:new Uint8Array(768),sumB:0,varB:0};
 const ranked=api.hudSkillVisualRankV3(img,box,[blank,exact]);
 assert.equal(ranked[0].id,"bazaar:skill:initial-dose");
 assert.ok(ranked[0].score>.999999);
 assert.ok(ranked[0].score-ranked[1].score>.1);
});
test("circular-frame evidence rejects empty texture and detects a deliberately drawn ring",()=>{
 const {api}=setup(),w=320,h=260,img={width:w,height:h,rgb:new Uint8Array(w*h*3)};
 img.rgb.fill(42);
 const box={x:110,y:70,width:100,height:100};
 assert.equal(api.hudSkillFrameScoreV3(img,box).edge,0);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const r=Math.hypot(x-160,y-120);
  if(r>=35&&r<=44){
   const k=(y*w+x)*3;img.rgb[k]=15;img.rgb[k+1]=195;img.rgb[k+2]=255;
  }
 }
 const signal=api.hudSkillFrameScoreV3(img,box);
 assert.ok(signal.edge>42,"Expected circular rim, got "+signal.edge);
});
test("bank rejects invalid references and shared artwork identities",()=>{
 const {api,bank}=setup(),doc=bank();
 doc.exact_duplicate_art_id_groups=[["bazaar:skill:skill-1","bazaar:skill:skill-2"]];
 const refs=api.hudSkillBuildBankV3(doc);
 assert.equal(refs.length,308);
 assert.equal(refs.some(x=>x.id==="bazaar:skill:skill-1"),false);
 assert.equal(api.hudSkillBuildBankV3({kind:"wrong",reference_rows:[]}),null);
});
test("authenticated matcher API returns only provisional candidates and rejects invalid boxes",async()=>{
 const {api,sha,storage}=setup();
 const req=(field,box)=>new Request("https://lab.test/api/hud-skill-rank",{method:"POST",
  body:JSON.stringify({sha256:sha,field,bbox:box})});
 assert.equal((await api.hudSkillRegionRankApiV3(req("hero",{x:20,y:20,width:70,height:70}),
  {BENCHMARK_R2:storage})).status,400);
 assert.equal((await api.hudSkillRegionRankApiV3(req("skill_1",{x:280,y:180,width:70,height:70}),
  {BENCHMARK_R2:storage})).status,400);
 const result=await api.hudSkillRegionRankApiV3(req("skill_2",{x:50,y:30,width:100,height:100}),
  {BENCHMARK_R2:storage});
 assert.equal(result.status,200);
 const data=await result.json();
 assert.equal(data.not_ground_truth,true);
 assert.equal(data.not_saved,true);
 assert.equal(data.top3.length,3);
 assert.equal(data.top3[0].canonical_id.startsWith("bazaar:skill:"),true);
});
test("Worker includes exact module and routes authenticated skill matching",()=>{
 assert.ok(worker.includes(source),"worker must contain reviewed exact module");
 assert.ok(worker.includes('if(path==="/api/hud-skill-rank"&&req.method==="POST")return await hudSkillRegionRankApiV3(req,env);'));
 assert.ok(worker.indexOf("if(!await authorized(req,env))")<
   worker.indexOf('if(path==="/api/hud-skill-rank"'));
});
