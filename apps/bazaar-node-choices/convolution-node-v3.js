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
