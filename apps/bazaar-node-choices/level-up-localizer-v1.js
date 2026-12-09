// Level-up reward / enchantment pedestal selector. Independent of the warm parchment
// three-choice hour detector. Pure image geometry; no screenshot SHA, human boxes,
// canonical names or training feedback enter this localizer.
const LEVELUP_VERSION="levelup_cyan_pedestal_border_pair_v1";
function levelIntegralMask(rgb,w,h,kind){
 const width=w+1,table=new Uint32Array(width*(h+1));
 for(let y=0;y<h;y++){
  let sum=0;
  for(let x=0;x<w;x++){
   const p=(y*w+x)*3,r=rgb[p],g=rgb[p+1],b=rgb[p+2];
   const cyan= b>150&&g>95&&b>r*1.16&&g>r*1.06&&b>g*.89;
   const gold= r>135&&g>80&&r>g*1.06&&g>b*1.15;
   sum+=(kind==="cyan"?cyan:gold)?1:0;
   table[(y+1)*width+x+1]=table[y*width+x+1]+sum;
  }
 }
 return table;
}
function levelSum(table,w,h,x,y,ww,hh){
 const x0=Math.max(0,Math.min(w,Math.round(x))),x1=Math.max(x0,Math.min(w,Math.round(x+ww))),
       y0=Math.max(0,Math.min(h,Math.round(y))),y1=Math.max(y0,Math.min(h,Math.round(y+hh))),
       k=w+1;
 return table[y1*k+x1]-table[y0*k+x1]-table[y1*k+x0]+table[y0*k+x0];
}
function levelFraction(table,w,h,x,y,ww,hh){
 const x0=Math.max(0,Math.min(w,Math.round(x))),x1=Math.max(x0,Math.min(w,Math.round(x+ww))),
       y0=Math.max(0,Math.min(h,Math.round(y))),y1=Math.max(y0,Math.min(h,Math.round(y+hh)));
 return levelSum(table,w,h,x,y,ww,hh)/Math.max(1,(x1-x0)*(y1-y0));
}
function levelHeaderEvidence(gold,w,h){
 // Gold "Level Up" title and wide gold separator above reward pedestals.
 const band=levelFraction(gold,w,h,w*.24,h*.018,w*.56,h*.20);
 let maxLine=0;
 for(let y=Math.round(h*.14);y<Math.round(h*.245);y+=2)
  maxLine=Math.max(maxLine,levelFraction(gold,w,h,w*.16,y,w*.68,3));
 return {gold_title_fraction:Number(band.toFixed(4)),
   horizontal_gold_line_fraction:Number(maxLine.toFixed(4))};
}
function levelFrameScore(cyan,w,h,x,y,fw,fh){
 const bw=Math.max(3,Math.round(fw*.075)),bh=Math.max(3,Math.round(fh*.09));
 const left=levelFraction(cyan,w,h,x,y+fh*.12,bw,fh*.76),
       right=levelFraction(cyan,w,h,x+fw-bw,y+fh*.12,bw,fh*.76),
       top=levelFraction(cyan,w,h,x+fw*.10,y,fw*.80,bh),
       bottom=levelFraction(cyan,w,h,x+fw*.08,y+fh-bh,fw*.84,bh);
 // Blue '?' badge is centered immediately below each portrait.
 const badge=levelFraction(cyan,w,h,x+fw*.35,y+fh-1,fw*.30,Math.max(11,fh*.26));
 const outline=(left+right+top+bottom)/4;
 const score=.21*left+.21*right+.15*top+.13*bottom+.30*badge;
 return {x,y,w:fw,h:fh,score:Number(score.toFixed(5)),
   outline:Number(outline.toFixed(4)),badge:Number(badge.toFixed(4)),
   left:Number(left.toFixed(4)),right:Number(right.toFixed(4)),
   top:Number(top.toFixed(4)),bottom:Number(bottom.toFixed(4)),
   center_x:x+fw/2,center_y:y+fh/2};
}
function levelSamePortrait(a,b){
 const dx=Math.abs(a.center_x-b.center_x),dy=Math.abs(a.center_y-b.center_y);
 return dx<Math.min(a.w,b.w)*.75&&dy<Math.min(a.h,b.h)*.72;
}
function proposeLevelUpPedestals(rgb,w,h){
 if(w!==512||!rgb||rgb.length!==w*h*3)
  return {screen_type:"unknown",reason:"levelup_invalid_pixels",proposals:[]};
 const gold=levelIntegralMask(rgb,w,h,"gold"),head=levelHeaderEvidence(gold,w,h);
 if(head.gold_title_fraction<.50||head.horizontal_gold_line_fraction<.50)
  return {screen_type:"unknown",reason:"levelup_gold_header_not_found",header_evidence:head,proposals:[]};
 const cyan=levelIntegralMask(rgb,w,h,"cyan"),ranked=[];
 const fwSet=[58,66,74,82,90,98],fhSet=[48,56,64,72,80];
 for(const fw of fwSet)for(const fh of fhSet){
  for(let y=Math.round(h*.18);y<Math.round(h*.385);y+=3){
   if(y+fh>h*.55)continue;
   for(let x=Math.round(w*.20);x+fw<Math.round(w*.87);x+=4){
    const c=levelFrameScore(cyan,w,h,x,y,fw,fh);
    if(c.score<.15||c.outline<.095||c.badge<.11||
       c.left<.055||c.right<.055||c.top<.025||c.bottom<.025)continue;
    ranked.push(c);
   }
  }
 }
 ranked.sort((a,b)=>b.score-a.score);
 const peaks=[];
 for(const c of ranked){
  if(peaks.some(p=>levelSamePortrait(c,p)))continue;
  peaks.push(c);if(peaks.length>=20)break;
 }
 let best=null;
 for(let i=0;i<peaks.length;i++)for(let j=i+1;j<peaks.length;j++){
  const pair=[peaks[i],peaks[j]].sort((a,b)=>a.center_x-b.center_x),
    left=pair[0],right=pair[1],dx=right.center_x-left.center_x,
    dy=Math.abs(right.center_y-left.center_y);
  if(dx<w*.105||dx>w*.37||dy>h*.072||
     Math.abs(left.w-right.w)>27||Math.abs(left.h-right.h)>26||
     left.center_x<w*.25||right.center_x>w*.83)continue;
  const average=(left.score+right.score)/2,
    score=average-.0007*dy-.0003*Math.abs(left.w-right.w)-.0003*Math.abs(left.h-right.h);
  if(!best||score>best.quality)best={group:pair,quality:score};
 }
 if(!best||best.quality<.24)
  return {screen_type:"unknown",reason:"levelup_pedestal_pair_not_found",
   header_evidence:head,proposals:peaks.slice(0,8),detector_version:LEVELUP_VERSION};
 // Optional third portrait, when visually supported; do not infer slot count from HUD.
 const pair=best.group;
 const third=peaks.filter(p=>!pair.some(g=>levelSamePortrait(g,p))&&
   Math.abs(p.center_y-pair[0].center_y)<h*.07&&
   p.score>.22&&
   (Math.abs(p.center_x-pair[0].center_x)>w*.10)&&
   (Math.abs(p.center_x-pair[1].center_x)>w*.10))
   .sort((a,b)=>b.score-a.score)[0];
 let group=pair;
 if(third){
  const trial=[...pair,third].sort((a,b)=>a.center_x-b.center_x);
  const dx1=trial[1].center_x-trial[0].center_x,dx2=trial[2].center_x-trial[1].center_x;
  if(dx1>w*.09&&dx2>w*.09&&Math.abs(dx1-dx2)<w*.045)group=trial;
 }
 return {screen_type:"level_up_choices",quality:Number(best.quality.toFixed(5)),
  group,header_evidence:head,proposals:peaks.slice(0,8),
  detector_version:LEVELUP_VERSION,choice_count:group.length,
  source:"image_detected_cyan_pedestal_border_and_level_up_header"};
}
function levelSourceBox(frame,sourceW,sourceH){
 const scale=sourceW/512;
 return {x:Math.max(0,Math.round(frame.x*scale)),
  y:Math.max(0,Math.round(frame.y*scale)),
  width:Math.min(sourceW-Math.round(frame.x*scale),Math.round(frame.w*scale)),
  height:Math.min(sourceH-Math.round(frame.y*scale),Math.round(frame.h*scale))};
}
