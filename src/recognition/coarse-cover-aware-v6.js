// Bazaar v6 experiment: crop-aware *reference* coarse retrieval.
// The target screenshot crop and all downstream convolution/PDE scoring remain unchanged.
// Reference sampling reproduces bzAffineGridV1's cover geometry at 4x4 resolution.
// No labels or ground-truth information are used in inference.
function bzFullConvRefCoarseViewV6(ref,box,shift){
  const rgb=ref.rgb16;
  if(!rgb||rgb.length!==16*16*3)throw new Error("invalid_rgb16_for_coarse_cover");
  const aspect=box.width/box.height;
  if(!Number.isFinite(aspect)||aspect<=0)throw new Error("invalid_coarse_region_aspect");
  let ox=0,oy=0,cw=16,ch=16;
  if(aspect<1){cw=16*aspect;ox=(16-cw)*(.5+shift);}
  else{ch=16/aspect;oy=(16-ch)*(.5+shift);}
  const out=new Uint8Array(4*4*3);
  let at=0;
  for(let y=0;y<4;y++)for(let x=0;x<4;x++){
    let xx=Math.max(0,Math.min(15,ox+(x+.5)*cw/4));
    let yy=Math.max(0,Math.min(15,oy+(y+.5)*ch/4));
    const x0=Math.floor(xx),y0=Math.floor(yy),
      x1=Math.min(15,x0+1),y1=Math.min(15,y0+1),u=xx-x0,v=yy-y0;
    for(let c=0;c<3;c++){
      const a=rgb[(y0*16+x0)*3+c],b=rgb[(y0*16+x1)*3+c],
        d=rgb[(y1*16+x0)*3+c],e=rgb[(y1*16+x1)*3+c];
      out[at++]=Math.round(((a*(1-u)+b*u)*(1-v)+(d*(1-u)+e*u)*v));
    }
  }
  return out;
}
function bzFullConvCoarseCandidatesV6(target4,eligibleRefs,box){
  const coarse=[];
  for(const ref of eligibleRefs){
    if(!ref.rgb4||ref.rgb4.length!==48)continue;
    const stretch=bzFullConvColorDistanceV1(target4,ref.rgb4);
    let score=stretch,mode="stretch";
    for(const [shift,name] of [[0,"cover_center"],[-.16,"cover_left"],[.16,"cover_right"]]){
      const image=bzFullConvRefCoarseViewV6(ref,box,shift);
      const variant=bzFullConvColorDistanceV1(target4,image);
      if(variant>score){score=variant;mode=name;}
    }
    coarse.push({ref,score,legacy_score:stretch,best_mode:mode});
  }
  coarse.sort((a,b)=>b.score-a.score||a.ref.asset_path.localeCompare(b.ref.asset_path));
  // Preserve a small guaranteed legacy shortlist while promoting strongly matched
  // cover views; the 16x16 matcher still tests cover + stretch as before.
  const legacy=[...coarse].sort((a,b)=>b.legacy_score-a.legacy_score||
    a.ref.asset_path.localeCompare(b.ref.asset_path));
  const selected=[],seen=new Set();
  function add(row,source){
    if(!row||seen.has(row.ref.asset_path))return;
    selected.push({...row,source});seen.add(row.ref.asset_path);
  }
  for(const row of coarse.slice(0,36))add(row,"cover_aware_top36_v6");
  for(const row of legacy.slice(0,12))add(row,"protected_stretch_top12_v6");
  for(const row of coarse)if(selected.length<48)add(row,"cover_aware_fill_v6");
  return {coarse,selected,legacy_overlap:coarse.slice(0,48).filter(row=>
    legacy.slice(0,48).some(old=>old.ref.asset_path===row.ref.asset_path)).length};
}
