// Server-only structured Bazaar HUD recognizer v1. No human labels passed into inference.
// The initial digit reference bank contains observed glyphs only; unseen digits must remain unknown.
// Sample templates extracted from December 18 2026 screenshot crops, not calibrated unseen accuracy.
const HUD_SCHEMA_VERSION="bazaar_hud_v1";
const HUD_ROOT="perception/hud-v2/results/";
const HUD_GLYPHS={"0":[{"source":"health","shape":[17,32],"bits":"1ff1ff3ff3ff7c3f81f81f81f81f81f81f81f81f83f837e33ff3ff1ff"}],"2":[{"source":"bank","shape":[23,34],"bits":"1f01f83fc3fe38e70f00f00e00e01e03c03c0780f01e01c03c07ff7ff3fe"}],"3":[{"source":"day","shape":[18,30],"bits":"ffcffeffe7ff3fe07c07c07c0fc0fe0ff0ff00f00f00f7ff7ffffcff8"}],"5":[{"source":"health","shape":[19,32],"bits":"ffeffe7ff7ff7f87807807f07f87fe3ff0bf00700700700700f7ff7feffc"}],"6":[{"source":"income","shape":[18,29],"bits":"3fc3fc3fe3fe7c0f00f00ff0ff8ffeffff2ff07f07f07f077df7ff3fe3fc"}],"7":[{"source":"health","shape":[23,32],"bits":"fff7ff3ff3ff06f00e00e01e01e03c0380380780700f00e00e01e01c03c0"}]};
async function parsePNG(arrayBuffer){
 const b=new Uint8Array(arrayBuffer),sig=[137,80,78,71,13,10,26,10];
 if(b.length<40||sig.some((v,i)=>b[i]!==v))throw Error("invalid PNG image");
 const u32=i=>((b[i]<<24)|(b[i+1]<<16)|(b[i+2]<<8)|b[i+3])>>>0;
 let off=8,w=0,h=0,depth=0,type=0,interlace=0,parts=[];
 while(off+12<=b.length){
  const len=u32(off);off+=4;const name=String.fromCharCode(...b.subarray(off,off+4));off+=4;
  if(off+len+4>b.length)throw Error("truncated PNG");
  if(name==="IHDR"){w=u32(off);h=u32(off+4);depth=b[off+8];type=b[off+9];interlace=b[off+12]}
  if(name==="IDAT")parts.push(b.subarray(off,off+len));
  off+=len+4;if(name==="IEND")break;
 }
 const nch={0:1,2:3,4:2,6:4}[type];
 if(!nch||depth!==8||interlace!==0||w<8||w>4096||h<8||h>4096||w*h>12000000)throw Error("unsupported PNG format");
 const n=parts.reduce((v,p)=>v+p.length,0),compressed=new Uint8Array(n);let at=0;
 for(const p of parts){compressed.set(p,at);at+=p.length}
 const raw=new Uint8Array(await new Response(new Blob([compressed]).stream()
    .pipeThrough(new DecompressionStream("deflate"))).arrayBuffer());
 const stride=w*nch,data=new Uint8Array(h*stride);
 const paeth=(a,b,c)=>{const p=a+b-c,da=Math.abs(p-a),db=Math.abs(p-b),dc=Math.abs(p-c);return da<=db&&da<=dc?a:db<=dc?b:c};
 let ix=0;
 for(let y=0;y<h;y++){
  const filter=raw[ix++],row=y*stride;
  for(let x=0;x<stride;x++){
   const a=x>=nch?data[row+x-nch]:0,
     b=y?data[row-stride+x]:0,
     c=y&&x>=nch?data[row-stride+x-nch]:0;
   const f=filter===0?0:filter===1?a:filter===2?b:filter===3?Math.floor((a+b)/2):filter===4?paeth(a,b,c):null;
   if(f===null)throw Error("PNG unsupported scanline filter");
   data[row+x]=(raw[ix++]+f)&255;
  }
 }
 const rgb=new Uint8Array(w*h*3);
 for(let i=0;i<w*h;i++){
  const t=i*nch,k=i*3,alpha=(type===6?data[t+3]:type===4?data[t+1]:255)/255;
  if(type===2||type===6){for(let j=0;j<3;j++)rgb[k+j]=Math.round(data[t+j]*alpha)}
  else{for(let j=0;j<3;j++)rgb[k+j]=Math.round(data[t]*alpha)}
 }
 return {width:w,height:h,rgb};
}
function hudRGB(img,x,y){
  const xi=Math.max(0,Math.min(img.width-1,Math.round(x)));
  const yi=Math.max(0,Math.min(img.height-1,Math.round(y)));
  const i=(yi*img.width+xi)*3;
  return [img.rgb[i],img.rgb[i+1],img.rgb[i+2]];
}
function hudRect(img,nativeBox){
  return nativeBox.map((n,i)=>Math.round(n*(i%2===0?img.width/2048:img.height/1472)));
}
function hudMask([r,g,b],kind){
  if(kind==="white")return r>180&&g>180&&b>140&&Math.abs(r-g)<55;
  if(kind==="yellow")return r>135&&g>97&&r>b*1.35&&g>b*1.16;
  if(kind==="dark")return r<105&&g<95&&b<85;
  if(kind==="cyan")return b>100&&b>r*1.30&&g>r*1.10;
  return false;
}
function hudComponents(img,rect,kind){
  const [x0,y0,x1,y1]=rect.map(Math.round),w=Math.max(0,x1-x0),h=Math.max(0,y1-y0);
  if(w===0||h===0||w*h>150000)return [];
  const mask=new Uint8Array(w*h),visited=new Uint8Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const [r,g,b]=hudRGB(img,x0+x,y0+y);
    mask[y*w+x]=hudMask([r,g,b],kind)?1:0;
  }
  const queue=new Int32Array(w*h),found=[];
  for(let seed=0;seed<mask.length;seed++){
    if(!mask[seed]||visited[seed])continue;
    let front=0,back=0,area=0,xmin=w,ymin=h,xmax=0,ymax=0;
    queue[back++]=seed;visited[seed]=1;
    while(front<back){
      const p=queue[front++],x=p%w,y=Math.floor(p/w);area++;
      xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);ymin=Math.min(ymin,y);ymax=Math.max(ymax,y);
      for(const delta of [-1,1,-w,w,-w-1,-w+1,w-1,w+1]){
        const q=p+delta;if(q<0||q>=mask.length||visited[q]||!mask[q])continue;
        const qx=q%w,qy=Math.floor(q/w);
        if(Math.abs(qx-x)>1||Math.abs(qy-y)>1)continue;
        visited[q]=1;queue[back++]=q;
      }
    }
    found.push({x:xmin,y:ymin,width:xmax-xmin+1,height:ymax-ymin+1,area,mask,w,h});
  }
  return found.sort((a,b)=>a.x-b.x);
}
function hudGlyphBits(component){
  const bits=new Uint8Array(240);
  for(let y=0;y<20;y++)for(let x=0;x<12;x++){
    const xx=component.x+Math.min(component.width-1,Math.floor((x+.5)*component.width/12));
    const yy=component.y+Math.min(component.height-1,Math.floor((y+.5)*component.height/20));
    bits[y*12+x]=component.mask[yy*component.w+xx];
  }
  return bits;
}
function hudTemplateBits(hex){
  const bits=new Uint8Array(240),value=BigInt("0x"+hex);
  for(let i=0;i<240;i++)bits[i]=Number((value>>BigInt(239-i))&1n);
  return bits;
}
const HUD_DIGIT_TEMPLATES=Object.entries(HUD_GLYPHS).flatMap(([digit,variants])=>variants.map(v=>({
  digit,shape:v.shape,bits:hudTemplateBits(v.bits)
})));
function hudIdentifyDigit(component){
  const bits=hudGlyphBits(component);let first=null,second=null;
  for(const template of HUD_DIGIT_TEMPLATES){
    let intersection=0,union=0,disagree=0;
    for(let i=0;i<bits.length;i++){
      if(bits[i]&&template.bits[i])intersection++;
      if(bits[i]||template.bits[i])union++;
      if(bits[i]!==template.bits[i])disagree++;
    }
    const intersectionScore=union?intersection/union:0;
    const similarity=.65*intersectionScore+.35*(1-disagree/bits.length);
    if(!first||similarity>first.score){second=first;first={digit:template.digit,score:similarity};}
    else if(!second||similarity>second.score)second={digit:template.digit,score:similarity};
  }
  // This is a deliberately conservative closed-set recognizer: unfamiliar glyphs
  // and visually ambiguous best-vs-second candidates are not converted to numbers.
  return first&&first.score>=.78&&(!second||first.score-second.score>=.035)?first:null;
}
function hudReadDigits(img,box,kind,expectedMin=1,expectedMax=3){
  const [x0,y0,x1,y1]=hudRect(img,box),sx=img.width/2048,sy=img.height/1472;
  const components=hudComponents(img,[x0,y0,x1,y1],kind).filter(c=>
    c.width>=Math.max(6,Math.round(8*sx))&&c.height>=Math.max(13,Math.round(16*sy))&&
    c.width<=Math.round(37*sx)&&c.height<=Math.round(40*sy)&&
    c.area>=Math.round(75*sx*sy)
  );
  if(components.length<expectedMin||components.length>expectedMax)return {value:null,reason:"glyph_count_unverified",components:components.length};
  let digits="",minScore=1;
  for(const c of components){
    const result=hudIdentifyDigit(c);
    if(!result)return {value:null,reason:"unrecognized_or_ambiguous_digit",components:components.length};
    digits+=result.digit;minScore=Math.min(minScore,result.score);
  }
  const value=Number(digits);
  return {value:Number.isSafeInteger(value)?value:null,reason:"matched_reference_glyphs",glyph_match:minScore,components:components.length};
}
function hudCountVictories(img){
  const [x0,y0,x1,y1]=hudRect(img,[85,565,290,663]),sx=img.width/2048,sy=img.height/1472;
  const found=hudComponents(img,[x0,y0,x1,y1],"cyan").filter(c=>
    c.area>=Math.round(110*sx*sy)&&c.width>=Math.round(8*sx)&&c.width<=Math.round(24*sx)&&
    c.height>=Math.round(15*sy)&&c.height<=Math.round(33*sy)
  );
  if(found.length>10)return null;
  return found.length?found.length:null;
}
function hudLayoutGuard(img){
 // The green HP bar can move vertically as the game layout scales and shifts.
 // Preserve horizontal evidence but search within a bounded vertical band.
 const points=[750,850,950,1040,1340,1520,1630];
 let peak=0,matchingRows=0,peakY=null;
 for(let i=-9;i<=9;i++){
  const y=(1149/1472+i*.0075)*img.height;
  let green=0;
  for(const x of points){
   const [r,g,b]=hudRGB(img,x*img.width/2048,y);
   if(g>85&&g>r*1.30&&g>b*.89)green++;
  }
  if(green>peak){peak=green;peakY=Math.round(y)}
  if(green>=5)matchingRows++;
 }
 return {passed:peak>=5&&matchingRows>=2,
  health_bar_green_points:peak,sampled_points:points.length,
  supporting_horizontal_rows:matchingRows,bar_y_px:peakY,
  method:"adaptive_green_health_bar_v2"};
}
export function hudRecognizePixelsV1(img){
  if(!img||!img.width||!img.height||!img.rgb||img.width*img.height>12000000)
    throw Error("Invalid HUD image pixel buffer");
  const guard=hudLayoutGuard(img);
  const base={schema_version:1,kind:HUD_SCHEMA_VERSION,pixel_size:{width:img.width,height:img.height},
    screen_layout:guard.passed?"board_hud_detected":"unsupported_or_unlocalized",
    layout_evidence:guard,stage:"reference_glyph_matching_v2_dynamic_bar",
    hour_visual_semantics:{measurement:"lit_clock_ticks",not_digit_ocr:true,state:"unrecognized"},
    limitations:["Glyph references currently cover digits 0,2,3,5,6,7 only.",
      "Hour is the count of lit clock ticks, not an OCR numeral; tick recognition is unverified.",
      "Losses derive from Day minus Victories; do not perform independent loss recognition.",
      "Skill and hero identities need independent artwork references.",
      "Values have not been validated on independent screenshots."]};
  if(!guard.passed)return {...base,day:null,hour:null,victories:null,bank:null,health:null,prestige:null,hero:null,skills:[]};
  const day=hudReadDigits(img,[158,650,193,701],"dark",1,2);
  const health=hudReadDigits(img,[1140,1127,1210,1174],"white",1,5);
  const gold=hudReadDigits(img,[1954,1129,1995,1179],"yellow",1,3);
  const income=hudReadDigits(img,[1787,1130,1824,1177],"yellow",1,3);
  const victories=hudCountVictories(img);
  // These regions are deliberately not assigned unverified semantic identities.
  const hero={portrait_detected:true,identity:null,level:null,
    bbox:hudRect(img,[1050,1178,1340,1437]),status:"portrait_visible_identity_unverified"};
  const skillProbe=hudComponents(img,hudRect(img,[659,1195,818,1352]),"cyan")
    .filter(c=>c.area>40*(img.width/2048)*(img.height/1472));
  const skills=skillProbe.length?[{slot:1,identity:null,bbox:hudRect(img,[665,1200,807,1340]),
    status:"visible_icon_identity_unverified"}]:[];
  return {...base,
    day:day.value,hour:null,
    victories:victories===null?null:{wins:victories,
      losses:Number.isSafeInteger(day.value)&&day.value>=victories?day.value-victories:null,
      losses_source:"derived_day_minus_victories",source:"filled_trophy_markers"},
    prestige:null,
    bank:{gold:gold.value,income:income.value,
      warning:"Distinct visible bank balance and +income fields; unreadable numbers remain null"},
    health:{current:health.value},
    hero,skills,
    numeric_diagnostics:{day,health,gold,income}
  };
}
export async function hudReadOrAnalyzeV1(env,sha){
  if(!/^[a-f0-9]{64}$/.test(sha))throw Error("Invalid screenshot identifier");
  const key=HUD_ROOT+sha+"/result.json";
  const cached=await readJSON(env.BENCHMARK_R2,key);
  if(cached?.kind===HUD_SCHEMA_VERSION)return cached;
  const input=await env.BENCHMARK_R2.get("perception/inputs/"+sha+".png");
  if(!input)return null;
  const source=await parsePNG(await input.arrayBuffer());
  const data={...hudRecognizePixelsV1(source),sha256:sha,generated_at:new Date().toISOString()};
  await env.BENCHMARK_R2.put(key,JSON.stringify(data),{httpMetadata:{contentType:"application/json"}});
  return data;
}
export async function hudApiV1(req,env){
  const sha=new URL(req.url).searchParams.get("sha")||"";
  if(!/^[a-f0-9]{64}$/.test(sha))return err("Invalid screenshot SHA-256",400);
  const output=await hudReadOrAnalyzeV1(env,sha);
  if(!output)return err("Screenshot pixels unavailable",404);
  return send(output);
}
