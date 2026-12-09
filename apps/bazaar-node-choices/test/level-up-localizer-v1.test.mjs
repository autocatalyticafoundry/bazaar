import test from "node:test";
import assert from "node:assert/strict";
import {proposeLevelUpPedestals,levelSourceBox,nodeRegionIoU} from "../worker.js";

const W=512,H=326;
function image({count=2,header=true,badges=true,frames=true}={}){
 const rgb=new Uint8Array(W*H*3);
 function fill(x,y,ww,hh,color){
  for(let yy=Math.max(0,Math.floor(y));yy<Math.min(H,Math.ceil(y+hh));yy++)
   for(let xx=Math.max(0,Math.floor(x));xx<Math.min(W,Math.ceil(x+ww));xx++){
    const p=(yy*W+xx)*3;rgb[p]=color[0];rgb[p+1]=color[1];rgb[p+2]=color[2];
   }
 }
 fill(0,0,W,H,[36,32,29]);
 if(header){
  fill(120,7,300,58,[224,171,50]);
  fill(72,66,380,5,[251,180,41]);
 }
 const xcoords=count===3?[142,234,326]:count===1?[197]:[197,296],y=81,w=76,h=64;
 if(frames)for(const x of xcoords){
  const cyan=[55,201,240];
  fill(x,y,6,h,cyan);fill(x+w-6,y,6,h,cyan);
  fill(x+6,y,w-12,6,cyan);fill(x+4,y+h-6,w-8,6,cyan);
  fill(x+7,y+7,w-14,h-14,[80,87,107]);
  if(badges){
   fill(x+w/2-11,y+h,22,19,[45,178,227]);
   fill(x+w/2-3,y+h+3,6,10,[247,251,248]);
  }
 }
 return rgb;
}
test("level-up localizer discovers two portrait frames without identity or drawing input",()=>{
 const r=proposeLevelUpPedestals(image(),W,H);
 assert.equal(r.screen_type,"level_up_choices",JSON.stringify(r));
 assert.equal(r.group.length,2);
 assert.ok(r.quality>.24);
 assert.ok(r.group[0].center_x<r.group[1].center_x);
 assert.ok(r.group.every(x=>x.badge>.11));
 const a=levelSourceBox(r.group[0],2938,1874);
 assert.ok(nodeRegionIoU(a,{x:1130,y:464,width:438,height:367})>.5,JSON.stringify(a));
});
test("level-up supports a third cyan portrait when independently present",()=>{
 const r=proposeLevelUpPedestals(image({count:3}),W,H);
 assert.equal(r.screen_type,"level_up_choices",JSON.stringify(r));
 assert.equal(r.group.length,3,JSON.stringify(r.group));
 for(let i=1;i<r.group.length;i++)
  assert.ok(r.group[i].center_x>r.group[i-1].center_x);
});
test("cyan frames without a gold Level Up title do not become selectable nodes",()=>{
 const r=proposeLevelUpPedestals(image({header:false}),W,H);
 assert.equal(r.screen_type,"unknown");
 assert.equal(r.reason,"levelup_gold_header_not_found");
});
test("a gold Level Up header without a valid pair is not sufficient",()=>{
 for(const opts of [{frames:false},{count:1}]){
  const r=proposeLevelUpPedestals(image(opts),W,H);
  assert.equal(r.screen_type,"unknown",JSON.stringify(r));
 }
});
test("reject cyan portraits without independent question-mark badge support",()=>{
 const r=proposeLevelUpPedestals(image({badges:false}),W,H);
 assert.equal(r.screen_type,"unknown",JSON.stringify(r));
});
test("geometry derives from detected pixels and actual original dimensions",()=>{
 const frame={x:198,y:80,w:74,h:64},actual=levelSourceBox(frame,2938,1874);
 assert.deepEqual(actual,{x:1136,y:459,width:425,height:367});
 assert.ok(nodeRegionIoU(actual,{x:1140,y:489,width:418,height:360})>.85);
});
