// Bazaar hour-choice recognition v1. All image processing runs in Cloudflare.
// No slot-to-name mappings are used in inference; fixture labels remain isolated.
// This is a shadow recognizer. No production card Worker is changed.
const ROOT="perception/node-choice/";
const IMAGE_WIDTH=512;
const CATALOG_KEY="catalogue/encounter-game-art-v1.json";
const EVENT_KEY="catalogue/node-event-seeds-v1.json";
const IMG_RE=/^[0-9a-f]{64}$/;
const SCREEN_VERSION="hour_choice_frame_pentagon_v1";
const RECOGNIZER_VERSION="node_choice_multifamily_convolution_pde_human_shift_v5_provisional";
async function getJSON(env,key){const x=await env.BENCHMARK_R2.get(key);return x?JSON.parse(await x.text()):null}
async function putJSON(env,key,x){await env.BENCHMARK_R2.put(key,JSON.stringify(x,null,2),{httpMetadata:{contentType:"application/json"}})}
const unb64=s=>{const t=atob(s),b=new Uint8Array(t.length);for(let i=0;i<t.length;i++)b[i]=t.charCodeAt(i);return b};
const b64=b=>{let s="";for(let i=0;i<b.length;i+=4096)s+=String.fromCharCode(...b.subarray(i,i+4096));return btoa(s)};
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
 if(!nch||depth!==8||interlace!==0||w<8||w>2048||h<8||h>2048)throw Error("unsupported PNG format");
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
async function resized(env,key,width,height=null,trim=null){
 const src=await env.BENCHMARK_R2.get(key);if(!src)throw Error("screenshot source missing: "+key);
 let inp=env.IMAGES.input(src.body);
 if(trim)inp=inp.transform({trim});
 const tr=height?{width,height,fit:"squeeze"}:{width};
 const pic=await inp.transform(tr).output({format:"image/png"});
 return parsePNG(await pic.response().arrayBuffer());
}
const clip=(v,a,b)=>Math.max(a,Math.min(b,v));
function scorePattern(rgb,w,h){
 const n=w*h,lum=new Float32Array(n),sat=new Float32Array(n),blur=new Float32Array(n);
 for(let i=0;i<n;i++){
  const k=i*3,r=rgb[k],g=rgb[k+1],b=rgb[k+2],hi=Math.max(r,g,b),lo=Math.min(r,g,b);
  lum[i]=.299*r+.587*g+.114*b;sat[i]=hi?255*(hi-lo)/hi:0;
 }
 // 3x3 Gaussian approximation before Canny-style gradient nonmax suppression.
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
  const i=y*w+x;blur[i]=(lum[i-w-1]+2*lum[i-w]+lum[i-w+1]+2*lum[i-1]+4*lum[i]+2*lum[i+1]+lum[i+w-1]+2*lum[i+w]+lum[i+w+1])/16;
 }
 const gx=new Float32Array(n),gy=new Float32Array(n),mag=new Float32Array(n),thin=new Uint8Array(n);
 for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
  const i=y*w+x;
  const dx=(blur[i-w+1]+2*blur[i+1]+blur[i+w+1])-(blur[i-w-1]+2*blur[i-1]+blur[i+w-1]);
  const dy=(blur[i+w-1]+2*blur[i+w]+blur[i+w+1])-(blur[i-w-1]+2*blur[i-w]+blur[i-w+1]);
  gx[i]=dx;gy[i]=dy;mag[i]=Math.abs(dx)+Math.abs(dy);
 }
 for(let y=3;y<h-3;y++)for(let x=3;x<w-3;x++){
  const i=y*w+x,dx=gx[i],dy=gy[i],absx=Math.abs(dx),absy=Math.abs(dy),m=mag[i];
  if(m<55)continue;
  let a,b;
  if(absy*.4142>=absx){a=mag[i-w];b=mag[i+w]}
  else if(absx*.4142>=absy){a=mag[i-1];b=mag[i+1]}
  else if(dx*dy>0){a=mag[i-w-1];b=mag[i+w+1]}
  else{a=mag[i-w+1];b=mag[i+w-1]}
  if(m>=a&&m>=b)thin[i]=m>=140?2:1;
 }
 // Canny hysteresis; store 1 for retained edge pixels.
 const stack=[];for(let i=0;i<n;i++)if(thin[i]===2)stack.push(i);
 for(let t=0;t<stack.length;t++){
  const i=stack[t];
  for(const off of [-w-1,-w,-w+1,-1,1,w-1,w,w+1]){
   const j=i+off;
   if(j<0||j>=n||thin[j]!==1)continue;
   thin[j]=2;stack.push(j);
  }
 }
 const edge=new Uint8Array(n);
 for(let y=3;y<h-3;y++)for(let x=3;x<w-3;x++){
  const i=y*w+x;if(thin[i]!==2)continue;
  for(let yy=-1;yy<=1;yy++)for(let xx=-1;xx<=1;xx++)edge[i+yy*w+xx]=1;
 }
 // Integral images for color/texture verification of filled portrait panels.
 const stride=w+1,N=(w+1)*(h+1),si=new Float64Array(N),li=new Float64Array(N),li2=new Float64Array(N);
 for(let y=1;y<=h;y++)for(let x=1;x<=w;x++){
  const i=(y-1)*w+x-1,k=y*stride+x,bright=lum[i];
  si[k]=sat[i]+si[k-stride]+si[k-1]-si[k-stride-1];
  li[k]=bright+li[k-stride]+li[k-1]-li[k-stride-1];
  li2[k]=bright*bright+li2[k-stride]+li2[k-1]-li2[k-stride-1];
 }
 const rect=(a,x,y,wid,hei)=>{
  const x1=clip(x,0,w),y1=clip(y,0,h),x2=clip(x+wid,0,w),y2=clip(y+hei,0,h);
  return a[y2*stride+x2]-a[y1*stride+x2]-a[y2*stride+x1]+a[y1*stride+x1];
 };
 return {edge,fill:(x,y,ww,hh)=>{
   const xa=x+7,ya=y+7,bw=ww-14,bh=hh-14;
   if(bw<8||bh<8)return {sat:0,std:0};
   const area=bw*bh,sa=rect(si,xa,ya,bw,bh)/area,
     av=rect(li,xa,ya,bw,bh)/area,
     av2=rect(li2,xa,ya,bw,bh)/area;
   return {sat:sa,std:Math.sqrt(Math.max(0,av2-av*av))};
 }};
}
const TEMPLATE_WIDTHS=[58,64,70,76,82,90],TEMPLATE_HEIGHTS=[52,60,68,76,84];
function pathPoints(w,h){
 const pts=[],append=(x1,y1,x2,y2)=>{
  const n=Math.ceil(Math.hypot(x2-x1,y2-y1)/2);
  for(let i=0;i<=n;i++){const t=i/n;pts.push([Math.round(x1+(x2-x1)*t),Math.round(y1+(y2-y1)*t)])}
 };
 const a=Math.round(h*.13);
 append(2,a,w/2,2);append(w/2,2,w-2,a);
 append(2,a,2,h-4);append(w-2,a,w-2,h-4);
 append(2,h-4,w-2,h-4);
 return pts;
}
function cyanBadgeEvidence(rgb,w,h,frame,medianH){
 const cx=Math.round(frame.center_x),bottom=Math.round(frame.center_y+medianH*.48);
 let cyan=0,pixels=0;
 for(let y=Math.max(0,bottom-14);y<=Math.min(h-1,bottom+5);y++)
  for(let x=Math.max(0,cx-12);x<=Math.min(w-1,cx+12);x++){
   const k=(y*w+x)*3,r=rgb[k],g=rgb[k+1],b=rgb[k+2];
   if(b>95&&g>70&&b>r*1.25&&g>r*1.2)cyan++;
   pixels++;
  }
 return {cyan_pixels:cyan,sampled_pixels:pixels,screen_x:cx,screen_bottom:bottom};
}
function frameBorderEvidence(edge,w,h,box){
 const px=clip(Math.round(box.x),3,w-4),py=clip(Math.round(box.y),3,h-4);
 const bw=clip(Math.round(box.width),20,w-px-3),bh=clip(Math.round(box.height),20,h-py-3);
 const vert=(x)=>{
  let n=0,total=0;
  for(let yy=py+Math.round(bh*.23);yy<py+Math.round(bh*.87);yy+=2){
   let on=false;
   for(let xx=x-3;xx<=x+3;xx++)if(edge[yy*w+xx]){on=true;break}
   n+=on?1:0;total++;
  }
  return total?n/total:0;
 };
 const horizontal=(y)=>{
  let n=0,total=0;
  for(let xx=px+Math.round(bw*.12);xx<px+Math.round(bw*.88);xx+=2){
   let on=false;
   for(let yy=y-3;yy<=y+3;yy++)if(edge[yy*w+xx]){on=true;break}
   n+=on?1:0;total++;
  }
  return total?n/total:0;
 };
 return {left:Number(vert(px).toFixed(3)),right:Number(vert(px+bw).toFixed(3)),
   bottom:Number(horizontal(py+bh).toFixed(3))};
}
function choiceBackdropEvidence(rgb,w,h){
 const x0=Math.round(w*.25),x1=Math.round(w*.75),
   y0=Math.round(h*.36),y1=Math.round(h*.45);
 let warm=0,cool=0,red=0,green=0,blue=0,n=0;
 for(let y=y0;y<y1;y+=2)for(let x=x0;x<x1;x+=2){
  const k=(y*w+x)*3,r=rgb[k],g=rgb[k+1],b=rgb[k+2];
  if(r>b*1.17&&g>b*1.0&&g>60)warm++;
  if(b>r*1.25)cool++;
  red+=r;green+=g;blue+=b;n++;
 }
 return {warm_neutral_fraction:Number((warm/n).toFixed(4)),
  cool_fraction:Number((cool/n).toFixed(4)),
  average_rgb:[red/n,green/n,blue/n].map(v=>Math.round(v)),
  sample_count:n,geometry:"middle_horizontal_band_36_to_45_percent_height"};
}
function proposeFrames(rgb,w,h){
 if(w!==IMAGE_WIDTH)return {screen_type:"unknown",reason:"unexpected analysis width",proposals:[]};
 const backdrop=choiceBackdropEvidence(rgb,w,h);
 // Hour-choice selection is shown against an open warm parchment field.
 // Item/shop panels use a filled multicolor board here. Classify unknown
 // rather than infer three selections from decorative edges on those screens.
 if(backdrop.warm_neutral_fraction<.60)
  return {screen_type:"unknown",reason:"hour_choice_context_not_present",
    backdrop_evidence:backdrop,proposals:[],detector_version:SCREEN_VERSION};
 const edge=scorePattern(rgb,w,h),found=[];
 for(const ww of TEMPLATE_WIDTHS)for(const hh of TEMPLATE_HEIGHTS){
  const pts=pathPoints(ww,hh),n=pts.length;
  for(let y=8;y<Math.min(78,Math.floor(h*.26));y+=3){
   if(y+hh>=h*.49)continue;
   for(let x=Math.floor(w*.10);x+ww<Math.floor(w*.92);x+=3){
    const f=edge.fill(x,y,ww,hh);
    if(f.sat<65||f.std<20)continue;
    let votes=0;
    for(const [dx,dy]of pts)votes+=edge.edge[(y+dy)*w+x+dx];
    const score=votes/n*(.65+Math.min(f.sat/120,1.5)*.25+Math.min(f.std/60,1.5)*.1);
    if(score>.19)found.push({score:Number(score.toFixed(5)),x,y,w:ww,h:hh,center_x:x+ww/2,center_y:y+hh/2,saturation:Number(f.sat.toFixed(1)),texture:Number(f.std.toFixed(1))});
   }
  }
 }
 found.sort((a,b)=>b.score-a.score);
 const peaks=[];
 for(const c of found){
  if(peaks.some(p=>Math.abs(p.center_x-c.center_x)<32&&Math.abs(p.center_y-c.center_y)<24))continue;
  peaks.push(c);
  if(peaks.length>=30)break;
 }
 // Three independently found frame peaks should share a row/arc and regular spacing.
 let best=null;
 for(let i=0;i<peaks.length;i++)for(let j=0;j<peaks.length;j++)for(let k=0;k<peaks.length;k++){
  const group=[peaks[i],peaks[j],peaks[k]].sort((a,b)=>a.center_x-b.center_x);
  if(new Set(group).size<3)continue;
  const dx1=group[1].center_x-group[0].center_x,dx2=group[2].center_x-group[1].center_x;
  if(dx1<55||dx1>134||dx2<55||dx2>134)continue;
  if(Math.abs(dx1-dx2)>55)continue;
  if(Math.max(...group.map(g=>g.center_y))-Math.min(...group.map(g=>g.center_y))>52)continue;
  // These are the centered, U-shaped hour-choice portraits, not the lower
  // side-aligned cards or merchant/shop frames of other game screens.
  // This is screen-family geometry; it does NOT map positions to identities.
  if(group[0].center_x<w*.31||group[0].center_x>w*.46)continue;
  if(group[1].center_x<w*.45||group[1].center_x>w*.64)continue;
  if(group[2].center_x<w*.64||group[2].center_x>w*.83)continue;
  const centerDrop=group[1].center_y-(group[0].center_y+group[2].center_y)/2;
  if(centerDrop<19||centerDrop>55)continue;
  // In a real hour-choice arch, the outer portrait frames share a baseline,
  // while the center portrait is lower. Flat/side-aligned shop UI differs.
  if(Math.abs(group[0].center_y-group[2].center_y)>10)continue;
  const widths=group.map(g=>g.w).sort((a,b)=>a-b),heights=group.map(g=>g.h).sort((a,b)=>a-b);
  const familyAspect=widths[1]/heights[1];
  if(familyAspect<.78||familyAspect>1.12)continue;
  const badge_evidence=group.map(g=>cyanBadgeEvidence(rgb,w,h,g,heights[1]));
  const quality=group.reduce((n,g)=>n+g.score,0)-Math.abs(dx1-dx2)*.00035;
  if(!best||quality>best.quality)best={group,quality,badge_evidence,familyAspect};
 }
 if(!best||best.quality<.58)return {screen_type:"unknown",reason:"three_node_frame_group_not_found",proposals:peaks.slice(0,8),detector_version:SCREEN_VERSION};
 const border_evidence=best.group.map((g,i)=>frameBorderEvidence(edge.edge,w,h,panelBox(g,best.group,i,w,h)));
 return {screen_type:"hour_choice",quality:Number(best.quality.toFixed(5)),
   group:best.group,backdrop_evidence:backdrop,border_evidence,badge_evidence:best.badge_evidence,frame_aspect:best.familyAspect,
   proposals:peaks.slice(0,10),detector_version:SCREEN_VERSION};
}
function panelBox(candidate,group,idx,srcW,srcH){
 const f=srcW/IMAGE_WIDTH,sorted=(values)=>[...values].sort((a,b)=>a-b);
 const medW=sorted(group.map(v=>v.w))[1],medH=sorted(group.map(v=>v.h))[1];
 // Use median FRAME family size rather than one noisy template's dimensions.
 const ww=clip(Math.round(medW*1.12*f),130,Math.round(srcW*.20)),
   hh=clip(Math.round(medH*.96*f),115,Math.round(srcH*.30));
 let cx=candidate.center_x;
 // Three choices share a horizontal alignment: stabilize center with neighbors.
 if(idx===1){
   const estimated=(group[0].center_x+group[2].center_x)/2;
   if(Math.abs(estimated-cx)<32)cx=.2*cx+.8*estimated;
 }
 const x=clip(Math.round(cx*f-ww/2),0,srcW-ww),
   y=clip(Math.round(candidate.center_y*f-hh/2),0,srcH-hh);
 return {x,y,width:ww,height:hh};
}
function artworkBox(box,srcW,srcH){
 const x=box.x+Math.round(box.width*.075),y=box.y+Math.round(box.height*.16),
   width=Math.round(box.width*.85),height=Math.round(box.height*.69);
 return {x:clip(x,0,srcW-2),y:clip(y,0,srcH-2),
   width:Math.min(width,srcW-x),height:Math.min(height,srcH-y)};
}
function rgbaToRGB(s){
 const r=unb64(s),o=new Uint8Array(3072);
 if(r.length!==4096)throw Error("wrong 32x32 RGBA ref");
 for(let i=0;i<1024;i++){
  const a=r[i*4+3]/255;for(let c=0;c<3;c++)o[i*3+c]=Math.round(r[i*4+c]*a);
 }
 return o;
}
function similarity(target,ref){
 if(target.length!==3072||ref.length!==3072)return 0;
 let sa=0,sb=0,sa2=0,sb2=0,sab=0,abs=0;
 const n=target.length;
 for(let i=0;i<n;i++){
  const a=target[i],b=ref[i];
  sa+=a;sb+=b;sa2+=a*a;sb2+=b*b;sab+=a*b;abs+=Math.abs(a-b);
 }
 const den=Math.sqrt((n*sa2-sa*sa)*(n*sb2-sb*sb));
 const corr=den>0?(n*sab-sa*sb)/den:0;
 let edgeA=0,edgeB=0,edgeA2=0,edgeB2=0,edgeAB=0,eN=0;
 const l=(a,i)=>.299*a[i*3]+.587*a[i*3+1]+.114*a[i*3+2];
 for(let y=1;y<31;y+=2)for(let x=1;x<31;x+=2){
  const idx=y*32+x;
  for(const dir of [1,32]){
   const a=l(target,idx+dir)-l(target,idx-dir),
     b=l(ref,idx+dir)-l(ref,idx-dir);
   edgeA+=a;edgeB+=b;edgeA2+=a*a;edgeB2+=b*b;edgeAB+=a*b;eN++;
  }
 }
 const edDen=Math.sqrt((eN*edgeA2-edgeA*edgeA)*(eN*edgeB2-edgeB*edgeB));
 const edgeCorr=edDen>0?(eN*edgeAB-edgeA*edgeB)/edDen:0;
 return Number((.47*(corr+1)/2+.43*(edgeCorr+1)/2+.10*(1-abs/(n*255))).toFixed(6));
}
function referenceList(merchants,events,human=[]){
 const out=[];
 for(const e of merchants.rows||[]){
  if(e.kind!=="merchant"||!e.entity_id||!e.rgba32)continue;
  out.push({entity_id:e.entity_id,name:e.name,kind:e.kind,reference_id:e.reference_id,
    reference_kind:"source_game_art",source_sha256:e.source_sha256,rgb:rgbaToRGB(e.rgba32)});
 }
 for(const e of events?.rows||[]){
  if(!e.entity_id||!e.rgb32)continue;
  out.push({entity_id:e.entity_id,name:e.name,kind:e.kind,reference_id:e.reference_id,
    reference_kind:"seed_from_human_labeled_screenshot",seed_sha256:e.seed_sha256,rgb:unb64(e.rgb32)});
 }
 out.push(...human);
 return out;
}
async function screenshotCrop(env,key,box){
 const png=await resized(env,key,32,32,{left:box.x,top:box.y,width:box.width,height:box.height});
 if(png.width!==32||png.height!==32)throw Error("unexpected crop size");
 return png.rgb;
}
async function writePrivateThumbnail(env,sha,key){
 const src=await env.BENCHMARK_R2.get(key);
 if(!src)throw Error("screenshot missing");
 const t=await env.IMAGES.input(src.body)
   .transform({width:768})
   .output({format:"image/jpeg"});
 const bytes=await t.response().arrayBuffer();
 const out="debug/node-choice-private-thumbnails/"+sha+".jpg";
 await env.BENCHMARK_R2.put(out,bytes,{httpMetadata:{contentType:"image/jpeg"}});
 return {status:"thumbnail_written",key:out,bytes:bytes.byteLength};
}
async function buildSeeds(env,sha,key){
 const fixture=await getJSON(env,ROOT+"fixtures/"+sha+".json");
 if(!fixture?.nodes||fixture.nodes.length!==3)throw Error("missing seed fixture");
 const rows=[];
 for(const entry of fixture.nodes){
  if(entry.kind!=="event")continue;
  const rgb=await screenshotCrop(env,key,entry.art_bbox);
  rows.push({reference_id:"event-seed-"+entry.canonical_id.split(":").at(-1),
    entity_id:entry.canonical_id,kind:entry.kind,name:entry.display_name,
    rgb32:b64(rgb),seed_sha256:sha,seed_bbox:entry.art_bbox,
    provenance:"user_confirmed_identity_screenshot_artwork",
    validation:"not_independent_of_seed_screenshot"});
 }
 const doc={schema_version:1,kind:"bazaar_event_node_art_seed_catalogue_v1",
  seed_source_sha256:sha,source_key:key,reference_count:rows.length,
  limitations:["Training art comes from the same labeled screenshot; this proves only seed retrieval, not generalization.",
    "Additional independent event artwork or screenshots are required before trustworthy accuracy claims."],
  rows};
 await putJSON(env,EVENT_KEY,doc);
 return {status:"seed_catalogue_built",count:rows.length,ids:rows.map(x=>x.entity_id)};
}

// External game-art references. No human screenshot is ever treated as public art.
// Cloudflare Images does the compositing; a reference is admitted only after both
// CDN layers were fetched, transformed, decoded, hashed and stored in R2.
const NODE_ART_MANIFEST="catalogue/node-art-source-manifest-v2.json";
const NODE_ART_BANK="catalogue/node-art-bank-v2.json";
const NODE_ART_PREFIX="catalogue/node-art-descriptors-v2/";
const NODE_ART_IMAGE_PREFIX="catalogue/node-art-composites-v2/";
const NODE_ART_KINDS=["event","merchant","trainer","location"];
const NODE_ART_ID=/^bazaar:(event|merchant|trainer|location):([a-z0-9][a-z0-9-]{1,63})$/;
const NODE_ART_URL=/^https:\/\/s\.bazaardb\.gg\/v1\/z20\.0\/([a-f0-9]{40})(?:_p)?@256\.webp\?v=8$/;
function nodeArtLocator(id){
 const match=NODE_ART_ID.exec(id||"");
 if(!match)return null;
 return {kind:match[1],slug:match[2],key:NODE_ART_PREFIX+match[1]+"/"+match[2]+".json",
 image_key:NODE_ART_IMAGE_PREFIX+match[1]+"/"+match[2]+".png"};
}
function nodeArtSourceOk(row){
 const loc=nodeArtLocator(row?.entity_id);
 if(!loc||row.kind!==loc.kind||typeof row.name!=="string"||row.name.length<2||
    typeof row.asset_hash!=="string")return false;
 const bg=NODE_ART_URL.exec(row.background_url||"");
 const fg=NODE_ART_URL.exec(row.foreground_url||"");
 return !!(bg&&fg&&bg[1]===row.asset_hash&&fg[1]===row.asset_hash&&
   !row.background_url.includes("_p@")&&row.foreground_url.includes("_p@"));
}
async function nodeArtFetch(url){
 if(!NODE_ART_URL.test(url))throw Error("Non-allowlisted artwork URL");
 const response=await fetch(url,{redirect:"manual",signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw Error("Artwork CDN returned HTTP "+response.status);
 const declared=Number(response.headers.get("content-length")||0);
 if(declared>1500000)throw Error("Artwork source exceeds 1.5 MB");
 const data=await response.arrayBuffer();
 if(data.byteLength<64||data.byteLength>1500000)throw Error("Artwork bytes not valid");
 return data;
}
function nodeArtRgb32(rgb,w,h){
 if(w!==128||h!==128||rgb.length!==128*128*3)throw Error("Unexpected normalized art dimensions");
 const output=new Uint8Array(3072);
 for(let y=0;y<32;y++)for(let x=0;x<32;x++){
  let sr=0,sg=0,sb=0;
  for(let yy=0;yy<4;yy++)for(let xx=0;xx<4;xx++){
   const j=((y*4+yy)*128+x*4+xx)*3;
   sr+=rgb[j];sg+=rgb[j+1];sb+=rgb[j+2];
  }
  const i=(y*32+x)*3;
  output[i]=Math.round(sr/16);output[i+1]=Math.round(sg/16);output[i+2]=Math.round(sb/16);
 }
 return output;
}
async function ingestNodeArt(env,id){
 const loc=nodeArtLocator(id);
 if(!loc)throw Error("Invalid canonical art entity ID");
 const manifest=await getJSON(env,NODE_ART_MANIFEST);
 if(manifest?.kind!=="bazaar_node_art_source_manifest_v2"||!Array.isArray(manifest.records))throw Error("Node art source manifest unavailable");
 const row=manifest.records.find(x=>x.entity_id===id);
 if(!nodeArtSourceOk(row))throw Error("Node artwork source missing or invalid: "+id);
 const previous=await getJSON(env,loc.key);
 if(previous?.source_asset_hash===row.asset_hash&&previous?.rgb32&&await env.BENCHMARK_R2.head(loc.image_key))
   return {status:"already_ingested",entity_id:id};
 const [bg,fg]=await Promise.all([nodeArtFetch(row.background_url),nodeArtFetch(row.foreground_url)]);
 const output=await env.IMAGES.input(new Blob([bg],{type:"image/webp"}).stream())
  .draw(env.IMAGES.input(new Blob([fg],{type:"image/webp"}).stream()),{left:0,top:0})
  .transform({width:128,height:128,fit:"squeeze"})
  .output({format:"image/png"});
 const image=await output.response().arrayBuffer();
 const pixels=await parsePNG(image);
 const rgb32=nodeArtRgb32(pixels.rgb,pixels.width,pixels.height);
 const checksum=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",image)),
   x=>x.toString(16).padStart(2,"0")).join("");
 await env.BENCHMARK_R2.put(loc.image_key,image,{
  httpMetadata:{contentType:"image/png"},
  customMetadata:{entity_id:id,source_asset_hash:row.asset_hash,origin:"public_bazaardb_game_art"}});
 const descriptor={schema_version:2,kind:"bazaar_node_external_game_art_v2",
  entity_id:id,name:row.name,node_kind:row.kind,
  reference_id:"public-art-"+row.asset_hash,reference_kind:"source_game_art_composited",
  source_page:row.source_page,background_url:row.background_url,foreground_url:row.foreground_url,
  source_asset_hash:row.asset_hash,composite_sha256:checksum,
  composite_image_key:loc.image_key,composite_width:128,composite_height:128,
  rgb32:b64(rgb32),grounded_in:"independent_external_game_art_not_user_screenshot",
  source_screenshot_sha256:null,created_at:new Date().toISOString()};
 await putJSON(env,loc.key,descriptor);
 return {status:"ingested",entity_id:id,composite_sha256:checksum,png_bytes:image.byteLength};
}
const NODE_ART_SHARDS=16;
const NODE_ART_SHARD_ROOT="catalogue/node-art-final-shards-v2/";
const nodeArtShardKey=i=>NODE_ART_SHARD_ROOT+String(i).padStart(2,"0")+".json";
function nodeArtAmbiguitySet(manifest){
 const groups=new Map();
 for(const row of manifest.records||[]){
  if(!nodeArtSourceOk(row))continue;
  const ids=groups.get(row.asset_hash)||new Set();
  ids.add(row.entity_id);groups.set(row.asset_hash,ids);
 }
 const exclusions=new Set();
 for(const ids of groups.values())if(ids.size>1)for(const id of ids)exclusions.add(id);
 return exclusions;
}
async function finalizeNodeArtShard(env,index){
 if(!Number.isInteger(index)||index<0||index>=NODE_ART_SHARDS)throw Error("Invalid bounded art shard");
 const manifest=await getJSON(env,NODE_ART_MANIFEST);
 if(manifest?.kind!=="bazaar_node_art_source_manifest_v2"||!Array.isArray(manifest.records))
   throw Error("Node art source manifest unavailable");
 const rows=[],missing=[],excluded_shared_art=[];
 const nondiscriminative=nodeArtAmbiguitySet(manifest);
 for(let i=index;i<manifest.records.length;i+=NODE_ART_SHARDS){
  const record=manifest.records[i],loc=nodeArtLocator(record.entity_id);
  if(nondiscriminative.has(record.entity_id)){excluded_shared_art.push(record.entity_id);continue}
  if(!loc||!nodeArtSourceOk(record)){missing.push(record.entity_id||"invalid");continue}
  const row=await getJSON(env,loc.key);
  if(row?.kind!=="bazaar_node_external_game_art_v2"||
     row.entity_id!==record.entity_id||row.node_kind!==record.kind||
     row.source_asset_hash!==record.asset_hash||unb64(row.rgb32||"").length!==3072||
     !await env.BENCHMARK_R2.head(loc.image_key)){
     missing.push(record.entity_id);continue;
  }
  rows.push({entity_id:row.entity_id,name:row.name,kind:row.node_kind,
    reference_id:row.reference_id,reference_kind:row.reference_kind,rgb32:row.rgb32,
    composite_sha256:row.composite_sha256,composite_image_key:loc.image_key,
    source_page:row.source_page,source_asset_hash:row.source_asset_hash});
 }
 const doc={schema_version:2,kind:"bazaar_node_external_art_bank_shard_v2",
   shard:index,source_manifest_count:manifest.records.length,reference_count:rows.length,
   missing,excluded_shared_art,rows,generated_at:new Date().toISOString()};
 await putJSON(env,nodeArtShardKey(index),doc);
 return {status:"shard_finalized",shard:index,refs:rows.length,missing:missing.length};
}
async function finalizeNodeArtBank(env){
 const manifest=await getJSON(env,NODE_ART_MANIFEST);
 if(manifest?.kind!=="bazaar_node_art_source_manifest_v2"||!Array.isArray(manifest.records))
   throw Error("Node art source manifest unavailable");
 // Sixteen compact R2 reads rather than hundreds in a single Free Worker request.
 const shards=await Promise.all(Array.from({length:NODE_ART_SHARDS},(_,i)=>
   getJSON(env,nodeArtShardKey(i))));
 if(shards.some((s,i)=>s?.kind!=="bazaar_node_external_art_bank_shard_v2"||
   s.shard!==i||s.source_manifest_count!==manifest.records.length))
   throw Error("One or more validated node art shards are missing; cannot publish bank");
 const all=shards.flatMap(x=>x.rows||[]);
 const byId=new Map(all.map(x=>[x.entity_id,x]));
 if(byId.size!==all.length)throw Error("Duplicate identity across bank shards");
 const rows=[...byId.values()].sort((a,b)=>a.entity_id.localeCompare(b.entity_id));
 const nondiscriminative=nodeArtAmbiguitySet(manifest);
 const excluded_shared_art_ids=[...nondiscriminative].sort();
 const missing=manifest.records.filter(x=>!nondiscriminative.has(x.entity_id)&&!byId.has(x.entity_id)).map(x=>x.entity_id);
 const bank={schema_version:2,kind:"bazaar_node_external_art_bank_v2",
  created_at:new Date().toISOString(),source_manifest:NODE_ART_MANIFEST,
  reference_count:rows.length,source_manifest_count:manifest.records.length,
  shard_count:NODE_ART_SHARDS,missing_references:missing,
  excluded_shared_art_ids,excluded_shared_art_count:excluded_shared_art_ids.length,
  eligible_visual_identity_count:manifest.records.length-excluded_shared_art_ids.length,
  counts:Object.fromEntries(NODE_ART_KINDS.map(k=>[k,rows.filter(x=>x.kind===k).length])),
  provenance:"independent_public_game_art_not_human_screenshot",rows};
 await putJSON(env,NODE_ART_BANK,bank);
 return {status:"finalized",references:rows.length,missing:missing.length,excluded_shared_art:excluded_shared_art_ids.length,counts:bank.counts};
}
async function readNodeArtBank(env){
 const bank=await getJSON(env,NODE_ART_BANK);
 if(bank?.kind!=="bazaar_node_external_art_bank_v2"||!Array.isArray(bank.rows))
   return {refs:[],count:0,warning:"external_node_art_bank_not_ready"};
 const refs=[];
 for(const row of bank.rows){
  if(!nodeArtLocator(row?.entity_id)||row.entity_id.split(":")[1]!==row.kind)continue;
  const rgb=unb64(row.rgb32||"");if(rgb.length!==3072)continue;
  refs.push({entity_id:row.entity_id,name:row.name,kind:row.kind,
    reference_id:row.reference_id,reference_kind:"source_game_art_composited",
    source_sha256:row.composite_sha256,rgb});
 }
 return {refs,count:refs.length,source_manifest_count:bank.source_manifest_count,
  missing:bank.missing_references?.length||0,
  excluded_shared_art_count:bank.excluded_shared_art_count||0};
}

const HUMAN_EXEMPLARS="catalogue/node-human-exemplars-v1/";
const NODE_ANNOTATIONS="annotations/node-choice-v1/";
function sceneFingerprint(rgb,w,h){
 const lum=(x,y)=>{const ix=(Math.max(0,Math.min(h-1,y))*w+Math.max(0,Math.min(w-1,x)))*3;
   return .299*rgb[ix]+.587*rgb[ix+1]+.114*rgb[ix+2]};
 let bits="";
 for(let y=0;y<8;y++)for(let x=0;x<8;x++){
  const py=Math.floor((y+.5)*h/8),px=Math.floor((x+.5)*w/9),nx=Math.floor((x+1.5)*w/9);
  bits+=lum(px,py)>lum(nx,py)?"1":"0";
 }
 let out="";for(let i=0;i<bits.length;i+=4)out+=parseInt(bits.slice(i,i+4),2).toString(16);
 return out;
}
function hexDistance(a,b){
 if(!/^[a-f0-9]{16}$/.test(a||"")||!/^[a-f0-9]{16}$/.test(b||""))return 64;
 let d=0;for(let i=0;i<16;i++){let x=parseInt(a[i],16)^parseInt(b[i],16);while(x){d+=x&1;x>>=1}}
 return d;
}
function latestNodeLabels(events,sha){
 const state=new Map();
 for(const e of [...events].filter(e=>e?.kind==="human_node_choice_feedback_v1"&&e.source==="authenticated_screenshot_lab"&&e.screenshot_sha256===sha
   &&["left","middle","right"].includes(e.slot)&&["correct","incorrect","not_node"].includes(e.verdict)
   &&typeof e.recorded_at==="string"&&typeof e.event_id==="string")
   .sort((a,b)=>a.recorded_at.localeCompare(b.recorded_at)||a.event_id.localeCompare(b.event_id))){
  state.set(e.slot,e);
 }
 return state;
}
function latestReferenceRevisions(docs){
 const bySha=new Map();
 for(const d of docs){
  if(!IMG_RE.test(d?.source_screenshot_sha256||"")||typeof d?.revision_at!=="string"||!Array.isArray(d?.rows))continue;
  const prior=bySha.get(d.source_screenshot_sha256);
  if(!prior||d.revision_at>prior.revision_at||(d.revision_at===prior.revision_at&&String(d.revision_id)>String(prior.revision_id))){
   bySha.set(d.source_screenshot_sha256,d);
  }
 }
 return [...bySha.values()];
}
function validArtworkBox(box,width,height){
 if(!box||!["x","y","width","height"].every(k=>Number.isInteger(box[k])))return false;
 return box.x>=0&&box.y>=0&&box.width>=16&&box.height>=16&&box.x+box.width<=width&&box.y+box.height<=height;
}
async function nodeFeedbackHistory(env,sha){
 const page=await env.BENCHMARK_R2.list({prefix:NODE_ANNOTATIONS+sha+"/events/",limit:1000});
 if(page.truncated)throw Error("Node feedback exceeds bounded learning limit");
 const rows=await Promise.all((page.objects||[]).map(x=>getJSON(env,x.key)));
 return rows.filter(x=>x&&x.screenshot_sha256===sha);
}
async function discoveredNodeEntities(env){
 const page=await env.BENCHMARK_R2.list({prefix:"catalogue/node-human-discoveries-v1/",limit:1000});
 if(page.truncated)throw Error("Human node discovery catalogue exceeds bounded limit");
 const nodes=await Promise.all((page.objects||[]).map(x=>getJSON(env,x.key)));
 return nodes.filter(x=>x?.record_type==="authenticated_node_entity_discovery_v1"&&x.entity_id&&x.name
   &&["merchant","event","location","trainer"].includes(x.kind));
}
function nodeLearningIdentityMap(merchants,seeds,discovered,publicNames){
 const named=publicNames?.kind==="bazaar_node_name_catalogue_v2"&&Array.isArray(publicNames.entries)
   ?publicNames.entries.map(x=>({entity_id:x.id,name:x.name,kind:x.kind})):[];
 const entities=[...(merchants?.rows||[]),...(seeds?.rows||[]),...discovered,...named]
   .filter(x=>NODE_ART_ID.test(x?.entity_id||"")&&x.kind===x.entity_id.split(":")[1]);
 return new Map(entities.map(x=>[x.entity_id,x]));
}
// Read authenticated manual node-art rectangles from an append-only R2 event log.
// This is *training input only*. No human labels are loaded by the image matcher.
const NODE_DRAW_ROOT="annotations/node-choice-missing-v1/";
const NODE_DRAW_SLOTS=["left","middle","right"];
async function nodeDrawHistory(env,sha){
 const page=await env.BENCHMARK_R2.list({prefix:NODE_DRAW_ROOT+sha+"/events/",limit:1000});
 if(page.truncated)throw Error("Node-draw learning events exceeded bounded R2 list");
 const events=await Promise.all((page.objects||[]).map(x=>getJSON(env,x.key)));
 return events.filter(x=>x?.kind==="human_node_choice_missing_region_v1"&&
   x.source==="authenticated_screenshot_lab"&&x.screenshot_sha256===sha&&
   NODE_DRAW_SLOTS.includes(x.slot)&&["save","clear"].includes(x.action)&&
   typeof x.recorded_at==="string"&&typeof x.event_id==="string");
}
function latestNodeDrawings(events,sha){
 const out=new Map();
 for(const e of [...events].filter(x=>x?.screenshot_sha256===sha)
     .sort((a,b)=>a.recorded_at.localeCompare(b.recorded_at)||a.event_id.localeCompare(b.event_id)))
   out.set(e.slot,e);
 return out;
}
function nodeDrawNormalizedBox(b,w,h){
 return {x:Number((b.x/w).toFixed(6)),y:Number((b.y/h).toFixed(6)),
   width:Number((b.width/w).toFixed(6)),height:Number((b.height/h).toFixed(6))};
}

function nodeRegionIoU(a,b){
 if(!a||!b||![a.x,a.y,a.width,a.height,b.x,b.y,b.width,b.height]
    .every(Number.isFinite))return 0;
 const width=Math.max(0,Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x)),
   height=Math.max(0,Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y)),
   intersection=width*height,
   union=a.width*a.height+b.width*b.height-intersection;
 return union>0?intersection/union:0;
}
async function buildHumanExemplars(env,sha,key){
 const run=await getJSON(env,ROOT+"results/"+sha+"/result.json");
 if(run?.screenshot_sha256!==sha||!run.image_dimensions)
   throw Error("No matching SHA-backed node-screen analysis");
 const object=await env.BENCHMARK_R2.get(key);
 if(!object)throw Error("Missing screenshot for node learning");
 const bytes=await object.arrayBuffer();
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),
   v=>v.toString(16).padStart(2,"0")).join("");
 if(digest!==sha)throw Error("Node learning source checksum mismatch");
 const [normalEvents,manualEvents]=await Promise.all([
   nodeFeedbackHistory(env,sha),nodeDrawHistory(env,sha)]);
 const latest=latestNodeLabels(normalEvents,sha),
       manual=latestNodeDrawings(manualEvents,sha);
 if(!latest.size&&!manual.size)return {status:"no_human_node_feedback",count:0};
 const [merchants,seeds,discovered,publicNames]=await Promise.all([
   getJSON(env,CATALOG_KEY),getJSON(env,EVENT_KEY),discoveredNodeEntities(env),
   getJSON(env,"catalogue/node-name-catalogue-v2.json")
 ]);
 const byCanonical=nodeLearningIdentityMap(merchants,seeds,discovered,publicNames);
 const original=run.image_dimensions,low=await resized(env,key,IMAGE_WIDTH),
   fingerprint=sceneFingerprint(low.rgb,low.width,low.height),rows=[];
 for(const slot of NODE_DRAW_SLOTS){
  const override=manual.get(slot);
  const isManual=override?.action==="save";
  // An explicit cleared manual box restores the ordinary per-slot feedback,
  // if any; a saved manual crop takes precedence over the model-derived crop.
  const choice=(run.choices||[]).find(x=>x.slot===slot);
  const normal=latest.get(slot);
  if(!isManual&&(!choice||!normal||normal.verdict==="not_node"))continue;
  const e=isManual?override:normal,
    id=e.actual_canonical_id,
    bbox=isManual?e.source_art_bbox:choice.art_bbox;
  if(!byCanonical.has(id)||!validArtworkBox(bbox,original.width,original.height))
    continue;
  const rgb=await screenshotCrop(env,key,bbox),entity=byCanonical.get(id);
  rows.push({entity_id:id,name:entity.name,kind:entity.kind,
    reference_id:"human-"+sha.slice(0,16)+"-"+slot,
    source_screenshot_sha256:sha,source_scene_fingerprint:fingerprint,
    source_feedback_event_id:e.event_id,source_slot:slot,
    reference_kind:"authenticated_human_feedback",
    source_crop_kind:isManual?"manually_drawn_node_art":"programmatic_crop_reviewed_identity",
    source_art_bbox:bbox,
    source_art_bbox_normalized:nodeDrawNormalizedBox(bbox,original.width,original.height),
    source_screen_type:run.screen_type,
    source_detector_reason:run.detector?.reason||null,
    rgb32:b64(rgb)});
 }
 const revisions=[...latest.values(),...manual.values()]
   .filter(x=>typeof x?.recorded_at==="string"&&typeof x?.event_id==="string")
   .sort((a,b)=>b.recorded_at.localeCompare(a.recorded_at)||b.event_id.localeCompare(a.event_id));
 const last=revisions[0];
 if(!last)return {status:"no_human_node_feedback",count:0};
 const manualRows=rows.filter(x=>x.source_crop_kind==="manually_drawn_node_art");
 const doc={schema_version:2,kind:"bazaar_node_human_exemplars_v1",
   source_screenshot_sha256:sha,source_key:key,source_scene_fingerprint:fingerprint,
   revision_at:last.recorded_at,revision_id:last.event_id,
   grounded_in:"authenticated_immutable_node_feedback",
   rows,reference_count:rows.length,
   manually_localized_region_count:manualRows.length,
   localization_gold:manualRows.map(x=>({slot:x.source_slot,
     bbox:x.source_art_bbox,normalized_bbox:x.source_art_bbox_normalized,
     entity_id:x.entity_id,original_detector_reason:x.source_detector_reason})),
   localization_gold_is_training_not_model_prediction:true,
   validation_status:"human_labelled_training_not_independent_evaluation",
   warning:"Never evaluate with source screenshot or perceptual near-duplicate."};
 const safeStamp=last.recorded_at.replace(/[^0-9TZ-]/g,"-");
 const path=HUMAN_EXEMPLARS+sha+"/"+safeStamp+"-"+last.event_id+".json";
 await putJSON(env,path,doc);
 const metricsKey="eval/node-human-localization-v1/"+sha+".json";
 const detections=run.choices||[];
 const localizationResults=manualRows.map(item=>{
   const matches=detections.map(c=>({slot:c.slot,
     iou:nodeRegionIoU(item.source_art_bbox,c.art_bbox)}))
     .sort((a,b)=>b.iou-a.iou);
   const top=matches[0]||null;
   return {manual_slot:item.source_slot,ground_truth_bbox:item.source_art_bbox,
     nearest_detection_slot:top?.slot||null,
     best_detection_iou:Number((top?.iou||0).toFixed(5)),
     localized_iou_50:!!top&&top.iou>=.5,
     localized_iou_25:!!top&&top.iou>=.25};
 });
 await putJSON(env,metricsKey,{schema_version:2,source_sha256:sha,
   status:"human_ground_truth_localization_evaluation_not_live_prediction",
   original_screen_type:run.screen_type,
   independently_detected_regions:detections.length,
   human_drawn_regions:manualRows.length,
   localized_at_iou_50:localizationResults.filter(x=>x.localized_iou_50).length,
   localized_at_iou_25:localizationResults.filter(x=>x.localized_iou_25).length,
   localization_results:localizationResults,
   localization_gold:doc.localization_gold,
   source_example_bank_key:path});
 return {status:"human_exemplars_written",count:rows.length,
   manually_drawn:manualRows.length,reference_key:path,
   localization_gold_key:metricsKey,source_scene_fingerprint:fingerprint};
}
async function readHumanExemplars(env,sha,sceneHash){
 const page=await env.BENCHMARK_R2.list({prefix:HUMAN_EXEMPLARS,limit:1000});
 if(page.truncated)return {refs:[],excluded:0,warning:"feedback_reference_bank_too_large"};
 const docs=await Promise.all((page.objects||[]).map(x=>getJSON(env,x.key)));
 const revisions=latestReferenceRevisions(docs.filter(Boolean));
 let excluded=0;const refs=[];
 for(const doc of revisions){
  const duplicate=doc.source_screenshot_sha256===sha||hexDistance(sceneHash,doc.source_scene_fingerprint)<=6;
  if(duplicate){excluded+=(doc.rows||[]).length;continue}
  for(const row of doc.rows||[]){
   const rgb=unb64(row.rgb32||"");
   if(rgb.length!==3072||!/^bazaar:(merchant|event|location|trainer):[a-z0-9-]+$/.test(row.entity_id||""))continue;
   refs.push({entity_id:row.entity_id,name:row.name,kind:row.kind,reference_id:row.reference_id,
     reference_kind:"authenticated_human_feedback",source_sha256:doc.source_screenshot_sha256,rgb});
  }
 }
 return {refs,excluded,reference_screenshots:revisions.length};
}

// Exact conceptual port of the Bazaar card pipeline: compare
// src/recognition/fullcatalog-convolution-v1.js and
// src/recognition/convolution-affine-pde-v1.js on experiment/dense-rarity-20261023,
// and src/recognition/coarse-cover-aware-v6.js on main.
// Zero screenshot labels enter inference. Not a calibrated likelihood.
const NODE_CONV_VERSION="node_fullcatalog_4x4_gaussian_pde_hog_16_32_cover_v3";
const nodeConvClamp=(v,min,max)=>Math.max(min,Math.min(max,v));
function nodeConvCorr(a,b){
 if(a.length!==b.length||!a.length)throw Error("bad convolution vector lengths");
 let ma=0,mb=0;
 for(let i=0;i<a.length;i++){ma+=a[i];mb+=b[i]}
 ma/=a.length;mb/=b.length;
 let aa=0,bb=0,ab=0;
 for(let i=0;i<a.length;i++){const x=a[i]-ma,y=b[i]-mb;aa+=x*x;bb+=y*y;ab+=x*y}
 return aa*bb>1e-9?ab/Math.sqrt(aa*bb):0;
}
function nodeConvSample(b,x,y){
 x=nodeConvClamp(x,0,31);y=nodeConvClamp(y,0,31);
 const x0=Math.floor(x),y0=Math.floor(y),x1=Math.min(31,x0+1),y1=Math.min(31,y0+1),
       u=x-x0,v=y-y0;
 const indices=[(y0*32+x0)*3,(y0*32+x1)*3,(y1*32+x0)*3,(y1*32+x1)*3];
 return [0,1,2].map(j=>(
   (b[indices[0]+j]*(1-u)+b[indices[1]+j]*u)*(1-v)+
   (b[indices[2]+j]*(1-u)+b[indices[3]+j]*u)*v
 )/255);
}
function nodeConvGrid(rgb,N,aspect=1,mode="stretch",shift=0,target=false){
 if(!rgb||rgb.length!==3072||![4,16,32].includes(N)||
    !Number.isFinite(aspect)||aspect<=0)throw Error("invalid node convolution grid request");
 let ox=0,oy=0,cw=32,ch=32;
 if(mode==="cover"){
  if(aspect<1){cw=32*aspect;ox=(32-cw)*(.5+shift)}
  else{ch=32/aspect;oy=(32-ch)*(.5+shift)}
 }
 const padx=target?32*.024:0,pady=target?32*.027:0;
 const result=new Float32Array(N*N*3);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const u=(x+.5)/N,v=(y+.5)/N;
  const col=nodeConvSample(rgb,
    target?padx+u*(32-2*padx):ox+u*cw,
    target?pady+v*(32-2*pady):oy+v*ch);
  const i=(y*N+x)*3;result[i]=col[0];result[i+1]=col[1];result[i+2]=col[2];
 }
 return result;
}
function nodeConvColor(a,b){
 let dist=0;
 for(let i=0;i<a.length;i++)dist+=Math.abs(a[i]-b[i]);
 return .55*(1-nodeConvClamp((dist/a.length)*1.25,0,1))+
   .45*(nodeConvCorr(a,b)+1)*.5;
}
function nodeConvGray(rgb){
 const out=new Float32Array(rgb.length/3);
 for(let i=0;i<out.length;i++)out[i]=rgb[3*i]*.299+rgb[3*i+1]*.587+rgb[3*i+2]*.114;
 return out;
}
function nodeConvGaussian(gray,N){
 const tmp=new Float32Array(gray.length),out=new Float32Array(gray.length);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const p=y*N+x;
  tmp[p]=(gray[y*N+Math.max(0,x-1)]+2*gray[p]+gray[y*N+Math.min(N-1,x+1)])*.25;
 }
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const p=y*N+x;
  out[p]=(tmp[Math.max(0,y-1)*N+x]+2*tmp[p]+tmp[Math.min(N-1,y+1)*N+x])*.25;
 }
 return out;
}
function nodeConvDiffusion(gray,N){
 // Four explicit Perona–Malik iterations; dt=.16 (< the 4-neighbor .25 bound).
 let u=new Float32Array(gray);
 const kappa=.09,dt=.16;
 for(let iteration=0;iteration<4;iteration++){
  const out=new Float32Array(u.length);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   const i=y*N+x,mid=u[i];
   const indices=[y?i-N:i,y<N-1?i+N:i,x?i-1:i,x<N-1?i+1:i];
   let flow=0;
   for(const j of indices){const d=u[j]-mid;flow+=d/(1+(d/kappa)*(d/kappa))}
   out[i]=nodeConvClamp(mid+dt*flow,0,1);
  }
  u=out;
 }
 return u;
}
function nodeConvHog(gray,N){
 // 4x6 spatial cells and eight unsigned angle bins, as in the card implementation.
 const cellsX=4,cellsY=6,bins=8,h=new Float32Array(cellsX*cellsY*bins);
 for(let y=1;y<N-1;y++)for(let x=1;x<N-1;x++){
  const p=y*N+x,dx=gray[p+1]-gray[p-1],dy=gray[p+N]-gray[p-N],
        mag=Math.hypot(dx,dy);
  if(mag<.001)continue;
  const angle=(Math.atan2(dy,dx)+Math.PI)%Math.PI,
        bin=Math.min(bins-1,Math.floor(bins*angle/Math.PI)),
        cx=Math.min(cellsX-1,Math.floor(x*cellsX/N)),
        cy=Math.min(cellsY-1,Math.floor(y*cellsY/N));
  h[(cy*cellsX+cx)*bins+bin]+=mag;
 }
 for(let c=0;c<cellsX*cellsY;c++){
  let n=.0001;for(let j=0;j<bins;j++)n+=h[c*bins+j]**2;
  n=Math.sqrt(n);for(let j=0;j<bins;j++)h[c*bins+j]/=n;
 }
 return h;
}
function nodeConvCosine(a,b){
 let dot=0,aa=0,bb=0;
 for(let i=0;i<a.length;i++){dot+=a[i]*b[i];aa+=a[i]**2;bb+=b[i]**2}
 return dot/Math.sqrt((aa+.000001)*(bb+.000001));
}
function nodeConvChroma(rgb){
 const a=new Float32Array(rgb.length);
 for(let i=0;i<rgb.length;i+=3){
  const mean=(rgb[i]+rgb[i+1]+rgb[i+2])/3;
  a[i]=rgb[i]-mean;a[i+1]=rgb[i+1]-mean;a[i+2]=rgb[i+2]-mean;
 }
 return a;
}
function nodeConvSummary(grid,N){
 const gray=nodeConvGaussian(nodeConvGray(grid),N),pde=nodeConvDiffusion(gray,N);
 return {gray,pde,hog:nodeConvHog(gray,N),pdeHog:nodeConvHog(pde,N),
   chroma:nodeConvChroma(grid)};
}
function nodeConvCompare(x,y){
 const ga=(nodeConvCorr(x.gray,y.gray)+1)*.5,
       chroma=(nodeConvCorr(x.chroma,y.chroma)+1)*.5,
       hog=nodeConvCosine(x.hog,y.hog),
       pde_hog=nodeConvCosine(x.pdeHog,y.pdeHog),
       pde_correlation=(nodeConvCorr(x.pde,y.pde)+1)*.5;
 return {score:.28*ga+.22*chroma+.24*hog+.13*pde_hog+.13*pde_correlation,
   ga,chroma,hog,pde_hog,pde_correlation};
}
function nodeConvDetailed(target,ref,aspect,N){
 const t=nodeConvSummary(nodeConvGrid(target,N,aspect,"stretch",0,true),N);
 let best=null;
 for(const [mode,shift] of [["stretch",0],["cover",0],["cover",-.16],["cover",.16]]){
  const r=nodeConvSummary(nodeConvGrid(ref,N,aspect,mode,shift,false),N);
  const c=nodeConvCompare(t,r);
  if(!best||c.score>best.score)best={...c,mode,shift};
 }
 return best;
}
function rankNodeCandidatesConvolutionV3(target,refs,box,{maxDetailed=64}={}){
 if(!target||target.length!==3072)throw Error("invalid 32px screenshot target");
 if(!Number.isFinite(box?.width)||!Number.isFinite(box?.height)||
    box.width<=0||box.height<=0)throw Error("invalid node portrait geometry");
 const aspect=nodeConvClamp(box.width/box.height,.55,1.8);
 const t4=nodeConvGrid(target,4,aspect,"stretch",0,true);
 const coarse=[];
 for(const ref of refs){
  if(!ref?.rgb||ref.rgb.length!==3072||!NODE_ART_ID.test(ref.entity_id||"")||
     ref.entity_id.split(":")[1]!==ref.kind)continue;
  const legacy=nodeConvColor(t4,nodeConvGrid(ref.rgb,4,aspect,"stretch",0,false));
  let best=legacy,mode="stretch";
  for(const [shift,label] of [[0,"cover_center"],[-.16,"cover_left"],[.16,"cover_right"]]){
   const score=nodeConvColor(t4,nodeConvGrid(ref.rgb,4,aspect,"cover",shift,false));
   if(score>best){best=score;mode=label}
  }
  coarse.push({ref,coarse_score:best,legacy_score:legacy,coarse_mode:mode,
    old_score:similarity(target,ref.rgb)});
 }
 coarse.sort((a,b)=>b.coarse_score-a.coarse_score||
  a.ref.entity_id.localeCompare(b.ref.entity_id));
 const legacy=[...coarse].sort((a,b)=>b.legacy_score-a.legacy_score||
  a.ref.entity_id.localeCompare(b.ref.entity_id));
 const original=[...coarse].sort((a,b)=>b.old_score-a.old_score||
  a.ref.entity_id.localeCompare(b.ref.entity_id));
 const selected=[],seen=new Set();
 function add(x,reason){
  if(!x||selected.length>=maxDetailed||seen.has(x.ref.reference_id))return;
  seen.add(x.ref.reference_id);selected.push({...x,shortlist_source:reason});
 }
 // Like cards: protect the best full-catalogue coarse hits, legacy stretch hits
 // and previous ranked hits; additionally guarantee type breadth.
 for(const row of coarse.slice(0,36))add(row,"cover_aware_top36");
 for(const row of legacy.slice(0,12))add(row,"protected_stretch_top12");
 for(const row of original.slice(0,8))add(row,"protected_v2_top8");
 for(const kind of NODE_ART_KINDS)
  for(const row of coarse.filter(x=>x.ref.kind===kind).slice(0,4))
   add(row,"per_kind_top4");
 for(const row of coarse)add(row,"coarse_fill");
 const perEntity=new Map();
 for(const entry of selected){
  const ref=entry.ref;
  const s16=nodeConvDetailed(target,ref.rgb,aspect,16);
  const s32=nodeConvDetailed(target,ref.rgb,aspect,32);
  const score=.4*s16.score+.6*s32.score;
  const candidate={canonical_id:ref.entity_id,name:ref.name,kind:ref.kind,
   reference_id:ref.reference_id,source:ref.reference_kind,
   similarity:Number(score.toFixed(6)),
   score16:Number(s16.score.toFixed(6)),score32:Number(s32.score.toFixed(6)),
   coarse_score:Number(entry.coarse_score.toFixed(6)),
   previous_score:Number(entry.old_score.toFixed(6)),
   warp_mode:s32.mode,cover_shift:s32.shift,
   shortlist_source:entry.shortlist_source,
   components:{gaussian_correlation:Number(s32.ga.toFixed(5)),
    chroma_correlation:Number(s32.chroma.toFixed(5)),
    gaussian_hog:Number(s32.hog.toFixed(5)),
    pde_hog:Number(s32.pde_hog.toFixed(5)),
    pde_correlation:Number(s32.pde_correlation.toFixed(5))}};
  const prior=perEntity.get(candidate.canonical_id);
  if(!prior||candidate.similarity>prior.similarity)perEntity.set(candidate.canonical_id,candidate);
 }
 const scores=[...perEntity.values()].sort((a,b)=>b.similarity-a.similarity||
   a.canonical_id.localeCompare(b.canonical_id));
 const type_rankings=Object.fromEntries(NODE_ART_KINDS.map(kind=>[kind,
  scores.filter(x=>x.kind===kind).slice(0,5)]));
 const kind_scores=NODE_ART_KINDS.filter(kind=>type_rankings[kind].length)
  .map(kind=>({kind,best_similarity:type_rankings[kind][0].similarity,
   candidate_count:scores.filter(x=>x.kind===kind).length}))
  .sort((a,b)=>b.best_similarity-a.best_similarity||a.kind.localeCompare(b.kind));
 const kind_margin=kind_scores.length>1?
  Number((kind_scores[0].best_similarity-kind_scores[1].best_similarity).toFixed(6)):null;
 return {scores,type_rankings,kind_scores,kind_margin,
  diagnostics:{algorithm:NODE_CONV_VERSION,
   source_reference_count:refs.length,valid_reference_count:coarse.length,
   detailed_reference_count:selected.length,detailed_canonical_id_count:scores.length,
   coarse_shortlist_count:Math.min(coarse.length,36),
   original_top1:original[0]?.ref.entity_id||null,
   coarse_top1:coarse[0]?.ref.entity_id||null,
   geometry_aspect:aspect,
   semantics:"Uncalibrated Gaussian/PDE/HOG score; do not treat as posterior probability."}};
}

// Gated cross-screenshot node portrait alignment. Human reference readers already
// exclude this exact screenshot and perceptually near-identical scenes. Matcher
// does not see any correctness annotations for the screenshot being analyzed.
// Similarities are not probabilities or confirmed identities.
const NODE_HUMAN_ALIGN_VERSION="node_human_grayscale_translation_alignment_v1";
const NODE_HUMAN_ALIGN_MIN=.81,NODE_HUMAN_ALIGN_MARGIN=.08,NODE_HUMAN_ALIGN_MAX_REFS=160;
function nodeHumanGray(rgb){
 if(!rgb||rgb.length!==3072)throw Error("Invalid 32px node portrait descriptor");
 const out=new Float32Array(1024);
 for(let i=0;i<1024;i++)out[i]=.299*rgb[i*3]+.587*rgb[i*3+1]+.114*rgb[i*3+2];
 return out;
}
function nodeHumanAlignedSimilarity(a,b){
 if(a.length!==1024||b.length!==1024)throw Error("Invalid node alignment pixels");
 let best=-1,bestShift=null;
 for(let dy=-12;dy<=12;dy+=2)for(let dx=-12;dx<=12;dx+=2){
  let sa=0,sb=0,saa=0,sbb=0,sab=0,diff=0,n=0;
  for(let y=Math.max(0,-dy);y<Math.min(32,32-dy);y++)
   for(let x=Math.max(0,-dx);x<Math.min(32,32-dx);x++){
    const v=a[y*32+x],w=b[(y+dy)*32+x+dx];
    sa+=v;sb+=w;saa+=v*v;sbb+=w*w;sab+=v*w;
    diff+=Math.abs(v-w);n++;
   }
  const den=Math.sqrt((n*saa-sa*sa)*(n*sbb-sb*sb));
  const corr=den>0?(n*sab-sa*sb)/den:0;
  const score=.8*(corr+1)/2+.2*(1-diff/(n*255))
    -.08*(Math.abs(dx)+Math.abs(dy))/24;
  if(score>best){best=score;bestShift={dx,dy}}
 }
 return {score:best,shift:bestShift};
}
function nodeHumanVisualMatch(target,reviewedReferences){
 if(!target||target.length!==3072||!Array.isArray(reviewedReferences)||
    reviewedReferences.length<2||reviewedReferences.length>NODE_HUMAN_ALIGN_MAX_REFS)
  return null;
 const targetGray=nodeHumanGray(target),bestByIdentity=new Map();
 for(const ref of reviewedReferences){
  if(!NODE_ART_ID.test(ref?.entity_id||"")||
    !NODE_ART_KINDS.includes(ref.kind)||ref.entity_id.split(":")[1]!==ref.kind||
    ref.reference_kind!=="authenticated_human_feedback"||
    !ref.rgb||ref.rgb.length!==3072)continue;
  const alignment=nodeHumanAlignedSimilarity(targetGray,nodeHumanGray(ref.rgb));
  if(!Number.isFinite(alignment.score))continue;
  const prior=bestByIdentity.get(ref.entity_id);
  if(!prior||alignment.score>prior.score)
   bestByIdentity.set(ref.entity_id,{canonical_id:ref.entity_id,name:ref.name,
    kind:ref.kind,reference_id:ref.reference_id,source_sha256:ref.source_sha256,
    score:alignment.score,shift:alignment.shift});
 }
 const ranked=[...bestByIdentity.values()].sort((a,b)=>b.score-a.score||
   a.canonical_id.localeCompare(b.canonical_id));
 if(ranked.length<2||ranked[0].score<NODE_HUMAN_ALIGN_MIN||
    ranked[0].score-ranked[1].score<NODE_HUMAN_ALIGN_MARGIN)return null;
 return {...ranked[0],margin:ranked[0].score-ranked[1].score,
   reference_competitors:ranked.length,method:NODE_HUMAN_ALIGN_VERSION,
   source:"authenticated_human_cross_scene_shift_alignment",
   validation_status:"provisional_cross_scene_match_not_ground_truth"};
}
function nodeHumanRankedOverride(scores,aligned){
 if(!aligned||scores[0]?.canonical_id===aligned.canonical_id)return scores.slice(0,8);
 const same=scores.find(x=>x.canonical_id===aligned.canonical_id);
 const override=same?{...same,source:"authenticated_human_cross_scene_shift_alignment",
    raw_convolution_similarity:same.similarity,similarity:Number(aligned.score.toFixed(6)),
    human_alignment_score:Number(aligned.score.toFixed(6)),
    human_alignment_margin:Number(aligned.margin.toFixed(6)),
    human_source_sha256:aligned.source_sha256}:
   {canonical_id:aligned.canonical_id,name:aligned.name,kind:aligned.kind,
    reference_id:aligned.reference_id,source:"authenticated_human_cross_scene_shift_alignment",
    similarity:Number(aligned.score.toFixed(6)),score16:null,score32:null,
    coarse_score:null,previous_score:null,
    human_alignment_score:Number(aligned.score.toFixed(6)),
    human_alignment_margin:Number(aligned.margin.toFixed(6)),
    human_source_sha256:aligned.source_sha256};
 return [override,...scores.filter(x=>x.canonical_id!==aligned.canonical_id).slice(0,7)];
}

function rankNodeCandidates(img,refs){
 const byEntity=new Map();
 for(const ref of refs){
  if(!NODE_ART_ID.test(ref.entity_id||"")||!NODE_ART_KINDS.includes(ref.kind)||
     !ref.entity_id.startsWith("bazaar:"+ref.kind+":")||!ref.rgb||ref.rgb.length!==3072)continue;
  const candidate={canonical_id:ref.entity_id,name:ref.name,kind:ref.kind,
    reference_id:ref.reference_id,source:ref.reference_kind,
    similarity:similarity(img,ref.rgb)};
  const existing=byEntity.get(ref.entity_id);
  if(!existing||candidate.similarity>existing.similarity)byEntity.set(ref.entity_id,candidate);
 }
 const scores=[...byEntity.values()].sort((a,b)=>b.similarity-a.similarity||
   a.canonical_id.localeCompare(b.canonical_id));
 const type_rankings=Object.fromEntries(NODE_ART_KINDS.map(kind=>[kind,
   scores.filter(x=>x.kind===kind).slice(0,5)]));
 const kind_scores=NODE_ART_KINDS.filter(k=>type_rankings[k].length)
   .map(kind=>({kind,best_similarity:type_rankings[kind][0].similarity,
    candidate_count:scores.filter(x=>x.kind===kind).length}))
   .sort((a,b)=>b.best_similarity-a.best_similarity||a.kind.localeCompare(b.kind));
 const kind_margin=kind_scores.length>1?
   Number((kind_scores[0].best_similarity-kind_scores[1].best_similarity).toFixed(6)):null;
 return {scores,type_rankings,kind_scores,kind_margin};
}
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
 const badge=levelFraction(cyan,w,h,x+fw*.35,y+fh+4,fw*.30,Math.max(11,fh*.24));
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
    if(c.score<.15||c.outline<.095||c.badge<.22||
       c.left<.055||c.right<.055||c.top<.085||c.bottom<.20)continue;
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

async function analyze(env,sha,key){
 const original=await env.BENCHMARK_R2.get(key);
 if(!original)throw Error("screenshot unavailable");
 const buf=await original.arrayBuffer(),u8=new Uint8Array(buf);
 const sig=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",u8)),x=>x.toString(16).padStart(2,"0")).join("");
 if(sig!==sha)throw Error("screenshot SHA-256 mismatch");
 // Infer original dimensions from Images (not filename or fixture).
 const low=await resized(env,key,IMAGE_WIDTH);
 const size=await env.IMAGES.info(new Blob([u8],{type:"image/webp"}).stream());
 const width=size.width,height=size.height;
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<256||height<200)throw Error("invalid original dimensions");
 const hour=proposeFrames(low.rgb,low.width,low.height);
 const level=hour.screen_type==="hour_choice"?null:proposeLevelUpPedestals(low.rgb,low.width,low.height);
 const local=level?.screen_type==="level_up_choices"?level:hour;
 const report={schema_version:1,kind:"bazaar_node_choice_recognition_v1",
   screenshot_sha256:sha,source_key:key,recognizer_version:RECOGNIZER_VERSION,generated_at:new Date().toISOString(),
   localizer_version:local.screen_type==="level_up_choices"?LEVELUP_VERSION:SCREEN_VERSION,
   screen_type:local.screen_type,
   image_dimensions:{width,height},source_pixel_integrity_verified:true,
   detector:local.screen_type==="hour_choice"?{quality:local.quality,selected_frame_peaks:local.group,backdrop_evidence:local.backdrop_evidence,border_evidence:local.border_evidence,badge_evidence:local.badge_evidence,frame_aspect:local.frame_aspect,raw_frame_peaks:local.proposals}:
     local.screen_type==="level_up_choices"?{quality:local.quality,
       selected_frame_peaks:local.group,header_evidence:local.header_evidence,
       source:local.source,raw_frame_peaks:local.proposals,layout:"level_up_cyan_pedestals"}:
       {reason:local.reason,backdrop_evidence:local.backdrop_evidence||null,
        raw_frame_peaks:local.proposals,levelup_rejection:level?.reason||null,
        levelup_header_evidence:level?.header_evidence||null},
   choices:[],warnings:[],identity_accuracy_verified:false,
   constructed_from_fixture_labels:false,
   gold_labels_not_used_for_inference:true};
 if(local.screen_type==="hour_choice"||local.screen_type==="level_up_choices"){
  const [merchantRefs,eventRefs,human,publicArt]=await Promise.all([
    getJSON(env,CATALOG_KEY),getJSON(env,EVENT_KEY),
    readHumanExemplars(env,sha,sceneFingerprint(low.rgb,low.width,low.height)),
    readNodeArtBank(env)]);
  // Legacy event seeds came from labelled screenshot pixels and can overfit
  // the original capture. External source artwork now covers those identities:
  // do not inject seeds into new inference, even when the SHA differs.
  const refs=referenceList(merchantRefs,null,[...human.refs,...publicArt.refs]);
  report.reference_catalogue={merchant_references:merchantRefs?.rows?.length||0,
    legacy_event_seed_references:eventRefs?.rows?.length||0,
    excluded_screenshot_derived_event_seed_references:eventRefs?.rows?.length||0,
    independent_external_game_art_references:publicArt.count,
    external_game_art_manifest_count:publicArt.source_manifest_count||0,
    external_game_art_missing:publicArt.missing||0,
    excluded_shared_art_identities:publicArt.excluded_shared_art_count||0,
    human_verified_references:human.refs.length,
    excluded_same_scene_human_references:human.excluded,
    reference_screenshots:human.reference_screenshots||0,total:refs.length,
    independently_sourced_art_bank_ready:publicArt.count>0,
    visual_matching_method:NODE_CONV_VERSION,
    location_visual_coverage_missing:!publicArt.refs.some(x=>x.kind==="location")};
  if(human.warning)report.warnings.push(human.warning);
  if(publicArt.warning)report.warnings.push(publicArt.warning);
  for(let idx=0;idx<local.group.length;idx++){
   const frame=local.group[idx],
     bbox=local.screen_type==="level_up_choices"?levelSourceBox(frame,width,height):
       panelBox(frame,local.group,idx,width,height),
     artwork=local.screen_type==="level_up_choices"?bbox:artworkBox(bbox,width,height);
   const img=await screenshotCrop(env,key,artwork);
   const oldRank=rankNodeCandidates(img,refs);
   const {scores,type_rankings,kind_scores,kind_margin,diagnostics}=
     rankNodeCandidatesConvolutionV3(img,refs,artwork);
   // Strong cross-scene human portrait evidence can override an uncertain
   // canonical art ranking, while remaining an explicitly unverified candidate.
   const humanMatch=nodeHumanVisualMatch(img,human.refs);
   const rankWithAlignedHuman=nodeHumanRankedOverride(scores,humanMatch);
   const top=rankWithAlignedHuman[0]||null;
   report.choices.push({slot_index:idx,slot:["left","middle","right"][idx],
     bbox,art_bbox:artwork,frame_score:frame.score,
     selected:false,selectable:true,
     predicted_id:top?.canonical_id||null,predicted_name:top?.name||null,
     predicted_kind:top?.kind||null,accepted_identity:null,
     predicted_reference_kind:top?.source||null,
     ranked_candidates:rankWithAlignedHuman,
     human_shift_alignment:humanMatch?{method:humanMatch.method,
       id:humanMatch.canonical_id,score:Number(humanMatch.score.toFixed(6)),
       margin:Number(humanMatch.margin.toFixed(6)),
       reference_competitors:humanMatch.reference_competitors,
       cross_scene_reference_sha256:humanMatch.source_sha256,
       source_art_warp:humanMatch.shift,
       changed_v3_top1:humanMatch.canonical_id!==scores[0]?.canonical_id,
       uncalibrated:true,independent_accuracy_not_established:true}:null,
     ranked_candidates_by_kind:type_rankings,
     convolution_pde_diagnostics:diagnostics,
     previous_rgb_candidates:oldRank.scores.slice(0,5),
     score_is_calibrated_probability:false,
     candidate_kind_scores:kind_scores,kind_margin,
     unknown_or_ambiguous:!top||top.similarity<.56,
     validation_status:humanMatch&&humanMatch.canonical_id===top?.canonical_id?
       "provisional_cross_scene_match_not_ground_truth":"unverified_candidate"});
  }
 }
 const out=ROOT+"results/"+sha+"/result.json";
 await putJSON(env,out,report);
 return {status:"complete",screen_type:report.screen_type,region_count:report.choices.length,
  predictions:report.choices.map(x=>({slot:x.slot,id:x.predicted_id,similarity:x.ranked_candidates[0]?.similarity})),result_key:out};
}
// Independent comparison on human-reviewed screenshots. Labels are loaded ONLY
// after both matchers return their rankings; never passed to either matcher.
// This deliberately does not write over the old v2 benchmark or predictions.
const NODE_V3_EVAL_ROOT="eval/node-convolution-v3/";
async function benchmarkNodeConvolutionV3(env,sha){
 if(!IMG_RE.test(sha))throw Error("invalid benchmark screenshot sha");
 const run=await getJSON(env,ROOT+"results/"+sha+"/result.json");
 if(run?.screen_type!=="hour_choice"||run.screenshot_sha256!==sha||
    !Array.isArray(run.choices))throw Error("source verified node result absent");
 const key=run.source_key;
 if(typeof key!=="string"||!(key.startsWith(ROOT+"inputs/")||key.startsWith("perception/inputs/")))
   throw Error("bad input reference in result");
 const object=await env.BENCHMARK_R2.get(key);
 if(!object)throw Error("screenshot object missing");
 const bytes=await object.arrayBuffer();
 const actualSha=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),
   v=>v.toString(16).padStart(2,"0")).join("");
 if(actualSha!==sha)throw Error("screenshot checksum mismatch");
 const publicArt=await readNodeArtBank(env);
 if(publicArt.count<200)throw Error("incomplete independently sourced node artwork bank");
 const ranked=[];
 // No knowledge of the expected identity during image extraction or inference.
 for(const choice of run.choices){
  if(!validArtworkBox(choice.art_bbox,run.image_dimensions.width,run.image_dimensions.height))
   continue;
  const img=await screenshotCrop(env,key,choice.art_bbox);
  const baseline=rankNodeCandidates(img,publicArt.refs);
  const convolution=rankNodeCandidatesConvolutionV3(img,publicArt.refs,choice.art_bbox);
  ranked.push({slot:choice.slot,
    baseline_top:baseline.scores.slice(0,8),
    convolution_top:convolution.scores.slice(0,8),
    convolution_all_ids:convolution.scores.map(r=>r.canonical_id),
    baseline_all_ids:baseline.scores.map(r=>r.canonical_id),
    convolution_diagnostics:convolution.diagnostics});
 }
 const gold=latestNodeLabels(await nodeFeedbackHistory(env,sha),sha);
 const results=ranked.map(p=>{
  const label=gold.get(p.slot);
  const expected=label?.verdict==="not_node"?null:label?.actual_canonical_id;
  const valid=!!(expected&&NODE_ART_ID.test(expected));
  const baselineRank=valid?p.baseline_all_ids.indexOf(expected):-1,
        convolutionRank=valid?p.convolution_all_ids.indexOf(expected):-1;
  return {slot:p.slot,expected:valid?expected:null,kind:valid?expected.split(":")[1]:null,
   baseline_top1:p.baseline_top[0]?.canonical_id||null,
   convolution_top1:p.convolution_top[0]?.canonical_id||null,
   baseline_rank:baselineRank<0?null:baselineRank+1,
   convolution_rank:convolutionRank<0?null:convolutionRank+1,
   baseline_top3:baselineRank>=0&&baselineRank<3,
   convolution_top3:convolutionRank>=0&&convolutionRank<3,
   convolution_diagnostics:p.convolution_diagnostics,
   convolution_top:p.convolution_top.slice(0,5).map(r=>({
    id:r.canonical_id,score:r.similarity,kind:r.kind,warp:r.warp_mode,shift:r.cover_shift,
    gaussian_hog:r.components.gaussian_hog,pde_hog:r.components.pde_hog
   }))};
 });
 const reviewed=results.filter(x=>x.expected);
 const summarize=method=>({
  top1:reviewed.filter(x=>x[method+"_rank"]===1).length,
  top3:reviewed.filter(x=>x[method+"_top3"]).length,
  covered:reviewed.filter(x=>x.baseline_rank!==null).length,
  reviewed:reviewed.length
 });
 const report={schema_version:3,kind:"bazaar_node_convolution_vs_rgb_correlation",
  sha256:sha,source_key:key,created_at:new Date().toISOString(),
  evaluated_using:"only independently sourced composited game artwork",
  no_human_exemplars:true,no_scene_seed_refs:true,
  scoring_method:NODE_CONV_VERSION,reference_count:publicArt.count,
  baseline:summarize("baseline"),convolution:summarize("convolution"),
  results,limitations:"Small, non-held-out convenience sample; not a guarantee of generalization."};
 const output=NODE_V3_EVAL_ROOT+sha+".json";
 await putJSON(env,output,report);
 return {output_key:output,reference_count:report.reference_count,
  baseline:report.baseline,convolution:report.convolution,
  by_slot:results.map(r=>({slot:r.slot,expected:r.expected,
   baseline_top1:r.baseline_top1,convolution_top1:r.convolution_top1,
   baseline_rank:r.baseline_rank,convolution_rank:r.convolution_rank,
   convolution_detail_count:r.convolution_diagnostics.detailed_reference_count}))};
}

export default {
 async fetch(request){
  if(new URL(request.url).pathname==="/health")
   return new Response(JSON.stringify({ok:true,track:"hour_choice_nodes",model:RECOGNIZER_VERSION,
     does_not_modify_card_recognition:true}),{headers:{"content-type":"application/json"}});
  return new Response("Not found",{status:404});
 },
 async queue(batch,env){
  for(const msg of batch.messages){
   try{
    const b=msg.body||{},sha=String(b.sha256||""),key=String(b.input_key||"");
    const artJob=["node_art_ingest_v2","node_art_finalize_shard_v2","node_art_finalize_v2"].includes(b.kind);
    let result;
    if(artJob){
     result=b.kind==="node_art_ingest_v2"?
       await ingestNodeArt(env,String(b.entity_id||"")):
       b.kind==="node_art_finalize_shard_v2"?
       await finalizeNodeArtShard(env,Number(b.shard_index)):await finalizeNodeArtBank(env);
     const completion=b.kind==="node_art_ingest_v2"?
       "debug/node-art-ingest-v2/jobs/"+String(b.entity_id||"").replace(/[^a-z0-9-]+/gi,"-")+".json":
       b.kind==="node_art_finalize_shard_v2"?
       "debug/node-art-ingest-v2/shards/"+String(b.shard_index)+".json":
       "debug/node-art-ingest-v2/finalize-latest.json";
     await putJSON(env,completion,result);
    }else{
     if(!IMG_RE.test(sha)||!(key.startsWith(ROOT+"inputs/")||key.startsWith("perception/inputs/")))
       throw Error("invalid input locator");
     result=b.kind==="node_choice_learn_from_feedback_v1"
       ?await buildHumanExemplars(env,sha,key)
       :b.kind==="node_choice_seed_v1"
       ?await buildSeeds(env,sha,key)
       :b.kind==="node_choice_analyze_v1"
       ?await analyze(env,sha,key)
       :b.kind==="node_choice_private_thumbnail_v1"
       ?await writePrivateThumbnail(env,sha,key)
       :(()=>{throw Error("unknown job")})();
     await putJSON(env,ROOT+"jobs/"+sha+"/"+b.kind+"-complete.json",result);
    }
    msg.ack();
   }catch(e){
    const b=msg.body||{},sha=IMG_RE.test(b.sha256)?b.sha256:"unknown";
    const failure=b.kind?.startsWith("node_art_")?
     "debug/node-art-ingest-v2/errors/"+String(b.entity_id||(b.kind+"-"+b.shard_index)).replace(/[^a-z0-9-]+/gi,"-")+".json":
     ROOT+"jobs/"+sha+"/error-latest.json";
    try{await putJSON(env,failure,{error:String(e),stack:String(e?.stack||"").slice(0,1600),kind:b.kind,at:new Date().toISOString()})}catch(_){}
    console.error("node-choice analysis failed",String(e));
    msg.retry();
   }
  }
 }
};
export {sceneFingerprint,hexDistance,latestNodeLabels,latestReferenceRevisions,validArtworkBox,rankNodeCandidates,rankNodeCandidatesConvolutionV3,nodeHumanGray,nodeHumanAlignedSimilarity,nodeHumanVisualMatch,nodeHumanRankedOverride,nodeConvGrid,nodeConvSummary,nodeConvCompare,nodeArtSourceOk,nodeArtRgb32,finalizeNodeArtShard,finalizeNodeArtBank,nodeLearningIdentityMap,nodeDrawHistory,latestNodeDrawings,buildHumanExemplars,nodeRegionIoU,proposeLevelUpPedestals,levelFrameScore,levelHeaderEvidence,levelSourceBox};
