import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {resolve,dirname} from "node:path";

const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const source=readFileSync(resolve(root,"hud-v1.js"),"utf8");
const worker=readFileSync(resolve(root,"worker.js"),"utf8");
function api(){
 const sandbox={console,Uint8Array,Int32Array,BigInt,Response,Blob,URL,
  readJSON:async()=>null};
 vm.runInNewContext(source.replace(/^export /gm,"")+
  ";globalThis.api={hudRecognizePixelsV1,hudIdentifyDigit,hudApiV1,hudReadOrAnalyzeV1};",sandbox);
 return sandbox.api;
}
function syntheticBoard(){
 const width=2048,height=1472,rgb=new Uint8Array(width*height*3);
 function paint(x,y,w,h,color){
  for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++){
   const i=(yy*width+xx)*3;for(let c=0;c<3;c++)rgb[i+c]=color[c];
  }
 }
 paint(0,0,width,height,[90,65,50]);
 paint(700,1125,990,43,[40,177,43]);
 const patterns={7:"fff7ff3ff3ff06f00e00e01e01e03c0380380780700f00e00e01e01c03c0",
  5:"ffeffe7ff7ff7f87807807f07f87fe3ff0bf00700700700700f7ff7feffc",
  0:"1ff1ff3ff3ff7c3f81f81f81f81f81f81f81f81f83f837e33ff3ff1ff",
  2:"1f01f83fc3fe38e70f00f00e00e01e03c03c0780f01e01c03c07ff7ff3fe",
  6:"3fc3fc3fe3fe7c0f00f00ff0ff8ffeffff2ff07f07f07f077df7ff3fe3fc",
  3:"ffcffeffe7ff3fe07c07c07c0fc0fe0ff0ff00f00f00f7ff7ffffcff8"};
 const bits=digit=>Array.from({length:240},(_,k)=>Number((BigInt("0x"+patterns[digit])>>BigInt(239-k))&1n));
 function digit(d,x0,y0,w,h,color){
  const bin=bits(d);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const xx=Math.floor(x*12/w),yy=Math.floor(y*20/h);
   if(bin[yy*12+xx])paint(x0+x,y0+y,1,1,color);
  }
 }
 paint(158,650,35,51,[202,160,113]);
 digit(3,164,660,18,30,[45,34,27]);
 digit(7,1144,1135,23,32,[252,250,230]);
 digit(5,1171,1135,19,32,[252,250,230]);
 digit(0,1193,1135,17,32,[252,250,230]);
 digit(6,1795,1143,18,29,[235,170,55]);
 digit(2,1964,1138,23,34,[235,170,55]);
 paint(112,591,14,22,[32,174,215]);
 paint(127,587,14,22,[32,174,215]);
 paint(710,1225,44,42,[30,169,225]); // localized skill icon / cyan outline proxy
 return {width,height,rgb};
}
test("server-side bounded HUD digit recognizer extracts sample numeric fields from pixels",()=>{
 const result=api().hudRecognizePixelsV1(syntheticBoard());
 assert.equal(result.screen_layout,"board_hud_detected");
 assert.equal(result.day,3);
 assert.equal(result.victories?.wins,2);
 assert.equal(result.health?.current,750);
 assert.equal(result.bank?.gold,2);
 assert.equal(result.bank?.income,6);
 assert.equal(result.hour,null);
 assert.equal(result.hour_visual_semantics.measurement,"lit_clock_ticks");
 assert.equal(result.hour_visual_semantics.not_digit_ocr,true);
 assert.equal(result.victories?.losses,1);
 assert.equal(result.victories?.losses_source,"derived_day_minus_victories");
 assert.equal(Object.hasOwn(result.health,"max"),false);
 assert.equal(result.hero?.identity,null);
 assert.equal(result.skills?.length,1);
 assert.equal(result.numeric_diagnostics.day.reason,"matched_reference_glyphs");
});
test("negative layout suppresses numeric guesses on unsupported screens",()=>{
 const img=syntheticBoard();
 // Destroy the entire green-bar band, not just one scanline: the v2
 // detector must tolerate vertical displacement and isolated damage.
 for(let y=1125;y<1168;y++)for(const x of [750,850,950,1040,1340,1520,1630]){
  const p=(y*img.width+x)*3;
  for(let c=0;c<3;c++)img.rgb[p+c]=0;
 }
 const result=api().hudRecognizePixelsV1(img);
 assert.equal(result.screen_layout,"unsupported_or_unlocalized");
 assert.equal(result.day,null);
 assert.equal(result.bank,null);
 assert.equal(result.victories,null);
});
test("vertically shifted green health bar is accepted without fixed-row dependence",()=>{
 const img=syntheticBoard();
 for(let y=1125;y<1168;y++)for(let x=700;x<1690;x++){
  const p=(y*img.width+x)*3;
  img.rgb[p]=0;img.rgb[p+1]=0;img.rgb[p+2]=0;
 }
 for(let y=1075;y<1118;y++)for(let x=700;x<1690;x++){
  const p=(y*img.width+x)*3;
  img.rgb[p]=40;img.rgb[p+1]=177;img.rgb[p+2]=43;
 }
 const result=api().hudRecognizePixelsV1(img);
 assert.equal(result.screen_layout,"board_hud_detected");
 assert.equal(result.layout_evidence.method,"adaptive_green_health_bar_v2");
 assert.ok(result.layout_evidence.supporting_horizontal_rows>=2);
});
test("module remains fully server-side; compiled route follows authentication",()=>{
 assert.ok(worker.includes(source.replace(/^export /gm,"")),
  "Production Worker must contain exact reviewed HUD implementation");
 assert.match(worker,/if\(path==="\/api\/hud"&&req\.method==="GET"\)return await hudStateApiV2\(req,env\)/);
 assert.ok(worker.indexOf("if(!await authorized(req,env))")<
  worker.indexOf('if(path==="/api/hud"'));
 assert.match(worker,/hud_recognition:"reference-glyph-layout-v2"/);
 const html=JSON.parse(worker.match(/^const PAGE_HTML = ("(?:\\.|[^"\\])*");/s)[1]);
 assert.ok(html.includes('id="hudpanel"'));
 assert.ok(html.includes('id="hudfields"'));
 assert.ok(html.includes('fetch("/api/hud?sha="')||html.includes('api("/api/hud?sha="'));
});
