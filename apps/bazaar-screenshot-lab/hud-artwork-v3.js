// Server-side, category-aware HUD portrait and skill-art matching v3.
// All human exemplars are excluded when they originate in the current or a
// perceptually near-duplicate screenshot. No human label from this screenshot
// enters inference. All results are UNVERIFIED candidates, never ground truth.
const HUD_VISUAL_V3_VERSION="hud_hero_skill_cross_scene_art_v3_provisional";
const HUD_SKILL_ART_R2_KEY="catalogue/hud-skill-art-rgb16-v1.json";
const HUD_HERO_NAMES_V3=new Set(["Vanessa","Pygmalien","Dooley","Mak","Stelle",
  "Jules","Karnok","The Dragons"]);
let hudSkillArtCacheV3=null;
function hudVisualIdV3(field,name){
 if(typeof name!=="string"||!name.trim())return null;
 const clean=name.trim().normalize("NFKC").replace(/\s+/g," ");
 if(field==="hero"){
  const exact=[...HUD_HERO_NAMES_V3].find(x=>x.toLowerCase()===clean.toLowerCase());
  return exact?"bazaar:hero:"+exact.toLowerCase().replace(/\s+/g,"-"):null;
 }
 if(!/^skill_[1-8]$/.test(field))return null;
 const fixed=clean.toLowerCase()==="karnoks rage"?"Karnok's Rage":clean;
 const slug=fixed.toLowerCase().replace(/['’]/g,"-").replace(/[^a-z0-9]+/g,"-")
   .replace(/-+/g,"-").replace(/^-|-$/g,"");
 return slug?"bazaar:skill:"+slug:null;
}
function hudVisualOtherScenesV3(examples,sha,scene,field=null){
 return (Array.isArray(examples)?examples:[]).filter(x=>
   (field===null||x.field===field)&&
   x?.source_sha256!==sha&&/^[a-f0-9]{64}$/.test(x?.source_sha256||"")&&
   x?.scene_signature&&hudSceneDistanceV2(x.scene_signature,scene)>10&&
   x?.bbox&&Number.isFinite(x.bbox.x)&&Number.isFinite(x.bbox.width)&&
   x?.image_size?.width>0&&x?.image_size?.height>0&&
   typeof x.truth==="string"&&x.truth.length>0);
}
function hudVisualMedianV3(a){
 if(!a.length)return null;
 const sorted=a.slice().sort((x,y)=>x-y),n=sorted.length;
 return n%2?sorted[n>>1]:(sorted[n/2-1]+sorted[n/2])/2;
}
function hudVisualAnchorV3(examples,img){
 if(!examples.length)return null;
 const props={};
 for(const p of ["x","y","width","height"]){
  const dimension=p==="x"||p==="width"?"width":"height";
  props[p]=Math.round(img[dimension]*hudVisualMedianV3(examples.map(x=>
    x.bbox[p]/x.image_size[dimension])));
 }
 return props.width>=10&&props.height>=10?props:null;
}
function hudVisualBoxV3(img,box,dx,dy,scale=1){
 const width=Math.round(box.width*scale),height=Math.round(box.height*scale);
 const x=Math.round(box.x+dx*img.width+(box.width-width)/2);
 const y=Math.round(box.y+dy*img.height+(box.height-height)/2);
 return x>=0&&y>=0&&width>=10&&height>=10&&x+width<=img.width&&
   y+height<=img.height?{x,y,width,height}:null;
}
function hudVisualRGB16V3(img,box,inside=.7){
 const out=new Uint8Array(768);
 const width=box.width*inside,height=box.height*inside;
 const x0=box.x+(box.width-width)/2,y0=box.y+(box.height-height)/2;
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){
  const px=Math.min(img.width-1,Math.max(0,Math.floor(x0+(x+.5)*width/16)));
  const py=Math.min(img.height-1,Math.max(0,Math.floor(y0+(y+.5)*height/16)));
  const src=(py*img.width+px)*3,dst=(y*16+x)*3;
  out[dst]=img.rgb[src];out[dst+1]=img.rgb[src+1];out[dst+2]=img.rgb[src+2];
 }
 return out;
}
function hudVisualGray32V3(rgb){
 if(!rgb||rgb.length!==3072)return null;
 const g=new Float32Array(1024);
 for(let i=0;i<1024;i++)g[i]=.299*rgb[i*3]+.587*rgb[i*3+1]+.114*rgb[i*3+2];
 return g;
}
function hudVisualAlignedV3(a,b){
 if(!a||!b||a.length!==1024||b.length!==1024)return -1;
 let best=-1;
 // Same representation as the cross-scene node matcher, but with 4px instead
 // of 2px translation steps to bound CPU in the interactive HUD request.
 for(let dy=-12;dy<=12;dy+=2)for(let dx=-12;dx<=12;dx+=2){
  let sa=0,sb=0,saa=0,sbb=0,sab=0,dist=0,n=0;
  for(let y=Math.max(0,-dy);y<Math.min(32,32-dy);y++)
   for(let x=Math.max(0,-dx);x<Math.min(32,32-dx);x++){
    const v=a[y*32+x],w=b[(y+dy)*32+x+dx];
    sa+=v;sb+=w;saa+=v*v;sbb+=w*w;sab+=v*w;dist+=Math.abs(v-w);n++;
   }
  const den=Math.sqrt((n*saa-sa*sa)*(n*sbb-sb*sb));
  const corr=den>0?(n*sab-sa*sb)/den:0;
  const score=.8*(corr+1)/2+.2*(1-dist/(n*255))
    -.08*(Math.abs(dx)+Math.abs(dy))/24;
  if(score>best)best=score;
 }
 return best;
}
function hudVisualRGB8DecodeV3(b64,expected){
 if(typeof b64!=="string")return null;
 let bytes;try{bytes=atob(b64)}catch{return null}
 if(bytes.length!==expected)return null;
 return Uint8Array.from(bytes,c=>c.charCodeAt(0));
}
function hudHeroVisualCandidatesV3(img,examples,sha,scene){
 const refs=hudVisualOtherScenesV3(examples,sha,scene,"hero")
   .filter(x=>hudVisualIdV3("hero",x.truth)&&x.icon_32_rgb8_b64);
 const eligible=[];
 for(const x of refs){
  const rgb=hudVisualRGB8DecodeV3(x.icon_32_rgb8_b64,3072);
  if(rgb)eligible.push({ref:x,id:hudVisualIdV3("hero",x.truth),
    pixels:hudVisualGray32V3(rgb)});
 }
 if(new Set(eligible.map(x=>x.ref.source_sha256)).size<2)return null;
 const refsForAnchor=eligible.map(x=>x.ref);
 const bbox=hudVisualAnchorV3(refsForAnchor,img);
 if(bbox)for(const p of ["x","y","width","height"]){
  const dim=p==="x"||p==="width"?"width":"height";
  bbox[p]=Math.round(img[dim]*refsForAnchor.reduce((n,x)=>
    n+x.bbox[p]/x.image_size[dim],0)/refsForAnchor.length);
 }
 if(!bbox)return null;
 const best={score:-1},byId=new Map();
 for(const dx of [-.018,0,.018])for(const dy of [-.020,0,.020])for(const scale of [.88,1,1.12]){
  const variant=hudVisualBoxV3(img,bbox,dx,dy,scale);if(!variant)continue;
  const rgb=hudVisualRGB8DecodeV3(hudArtworkRGB32V3(img,"hero",variant),3072);
  const g=hudVisualGray32V3(rgb);
  for(const entry of eligible){
   const score=hudVisualAlignedV3(g,entry.pixels);
   const list=byId.get(entry.id)||new Map();
   const prev=list.get(entry.ref.source_sha256)||-Infinity;
   if(score>prev)list.set(entry.ref.source_sha256,score);
   byId.set(entry.id,list);
   if(score>best.score){best.score=score;best.id=entry.id;
     best.bbox=variant;best.source_sha256=entry.ref.source_sha256;}
  }
 }
 const grouped=[...byId.entries()].map(([id,scores])=>({id,
   sorted:[...scores.values()].sort((a,b)=>b-a)})).sort((a,b)=>b.sorted[0]-a.sorted[0]);
 if(!grouped.length||best.score<.86)return null;
 const winner=grouped[0],runner=grouped[1];
 if(runner&&winner.sorted[0]-runner.sorted[0]<.08)return null;
 if(winner.sorted.filter(v=>v>=.74).length<2)return null;
 const name=[...HUD_HERO_NAMES_V3].find(x=>hudVisualIdV3("hero",x)===winner.id);
 return {canonical_id:winner.id,name,bbox:best.bbox,
   score:Number(winner.sorted[0].toFixed(6)),
   supporting_different_scenes:winner.sorted.filter(v=>v>=.74).length,
   competitor_margin:runner?Number((winner.sorted[0]-runner.sorted[0]).toFixed(6)):null,
   reference_hero_classes:grouped.length,
   is_single_class_bank:grouped.length===1,
   verification:"provisional_not_ground_truth",method:"shift_aligned_rgb32_from_other_scenes"};
}
function hudSkillRefScoreV3(target,reference){
 if(!target||target.length!==768||!reference?.rgb||reference.rgb.length!==768)return -1;
 let sumA=0,squareA=0,sumAB=0,diff=0;
 const a=target,b=reference.rgb;
 for(let i=0;i<768;i++){
  const x=a[i],y=b[i];
  sumA+=x;squareA+=x*x;sumAB+=x*y;diff+=Math.abs(x-y);
 }
 const varA=768*squareA-sumA*sumA;
 const varB=reference.varB;
 const corr=varA>0&&varB>0?(768*sumAB-sumA*reference.sumB)/
   Math.sqrt(varA*varB):0;
 return .75*(corr+1)/2+.25*(1-diff/(768*255));
}
function hudSkillBuildBankV3(doc){
 if(!doc||doc.kind!=="bazaar_hud_skill_art_16px_canonical_reference_v1"||
    !Array.isArray(doc.reference_rows)||doc.reference_rows.length>500)return null;
 const blocked=new Set((doc.exact_duplicate_art_id_groups||[]).flat());
 const refs=[];
 for(const row of doc.reference_rows){
  if(blocked.has(row.canonical_id)||!/^bazaar:skill:[a-z0-9-]+$/.test(row.canonical_id))continue;
  const rgb=hudVisualRGB8DecodeV3(row.rgb16,768);if(!rgb)continue;
  let sumB=0,squareB=0;
  for(const y of rgb){sumB+=y;squareB+=y*y}
  refs.push({id:row.canonical_id,name:row.display_name,rgb,sumB,
    varB:768*squareB-sumB*sumB});
 }
 return refs.length>=300?refs:null;
}
async function hudSkillArtReferencesV3(env){
 if(hudSkillArtCacheV3)return hudSkillArtCacheV3;
 const doc=await readJSON(env.BENCHMARK_R2,HUD_SKILL_ART_R2_KEY);
 const refs=hudSkillBuildBankV3(doc);
 if(refs)hudSkillArtCacheV3=refs;
 return refs;
}
function hudSkillVisualRankV3(img,box,refs){
 const target=hudVisualRGB16V3(img,box,.7);
 const ranked=refs.map(r=>({id:r.id,name:r.name,
   score:hudSkillRefScoreV3(target,r)}));
 ranked.sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
 return ranked.slice(0,3);
}
// Circular-border detection gates skill locations. Matching background
// decoration to skill artwork must not be enough to claim an identity.
function hudSkillFrameScoreV3(img,box){
 const cx=box.x+box.width/2,cy=box.y+box.height/2;
 const radius=Math.min(box.width,box.height)/2;
 let best={edge:0,high:0};
 for(const frac of [.55,.65,.75,.85,.95,1.05]){
  const r=radius*frac;let sum=0,high=0,valid=true;
  for(let j=0;j<24;j++){
   const t=j*Math.PI/12,ux=Math.cos(t),uy=Math.sin(t);
   const xi=Math.round(cx+r*ux),yi=Math.round(cy+r*uy);
   const xo=Math.round(cx+(r+15)*ux),yo=Math.round(cy+(r+15)*uy);
   if(xi<0||yi<0||xo<0||yo<0||xi>=img.width||xo>=img.width||
      yi>=img.height||yo>=img.height){valid=false;break}
   const k=(yi*img.width+xi)*3,l=(yo*img.width+xo)*3;
   const d=(Math.abs(img.rgb[k]-img.rgb[l])+
      Math.abs(img.rgb[k+1]-img.rgb[l+1])+
      Math.abs(img.rgb[k+2]-img.rgb[l+2]))/3;
   sum+=d;if(d>35)high++;
  }
  if(valid&&sum/24>best.edge)best={edge:sum/24,high:high/24};
 }
 return best;
}
function hudSkillVisualCandidatesV3(img,examples,sha,scene,refs){
 if(!refs?.length)return [];
 const candidates=[];
 for(let slot=1;slot<=8;slot++){
  const field="skill_"+slot;
  const independent=hudVisualOtherScenesV3(examples,sha,scene,field);
  if(!independent.length)continue;
  const anchor=hudVisualAnchorV3(independent,img);if(!anchor)continue;
  const boxes=[];
  // Learned layout is only a proposal. Search ±5% width, ±4% height, and
  // 3 scales, validating real circular edges before artwork matching.
  for(const dx of [-.052,-.035,-.017,0,.017,.035,.052])
   for(const dy of [-.040,-.020,0,.020,.040])
    for(const scale of [.88,1,1.12]){
     const box=hudVisualBoxV3(img,anchor,dx,dy,scale);if(!box)continue;
     const cx=(box.x+box.width/2)/img.width;
     if(cx>.48&&cx<.63)continue; // Center Hero isn't a skill.
     const frame=hudSkillFrameScoreV3(img,box);
     if(frame.edge<42||frame.high<.47)continue;
     const quality=frame.edge+frame.high*15-
       18*Math.hypot(dx*img.width,dy*img.height)/anchor.width;
     boxes.push({box,frame,quality});
    }
  boxes.sort((a,b)=>b.quality-a.quality);
  const selected=[];
  for(const x of boxes){
   const cx=x.box.x+x.box.width/2,cy=x.box.y+x.box.height/2;
   if(selected.some(y=>Math.hypot(cx-y.box.x-y.box.width/2,
     cy-y.box.y-y.box.height/2)<Math.min(anchor.width,anchor.height)*.13))continue;
   selected.push(x);if(selected.length===9)break;
  }
  const bestById=new Map();
  for(const x of selected){
   const scores=hudSkillVisualRankV3(img,x.box,refs);
   for(const item of scores){
    const prev=bestById.get(item.id);
    if(!prev||item.score>prev.score)
      bestById.set(item.id,{...item,bbox:x.box,frame:x.frame});
   }
  }
  const ranking=[...bestById.values()].sort((a,b)=>b.score-a.score||
    a.id.localeCompare(b.id));
  const top=ranking[0],second=ranking[1];
  if(!top)continue;
  const margin=second?top.score-second.score:0;
  const recognized=top.score>=.77&&margin>=.035;
  candidates.push({slot,field,bbox:top.bbox,frame_evidence:{
      radial_edge:Number(top.frame.edge.toFixed(2)),
      high_contrast_fraction:Number(top.frame.high.toFixed(2))},
    top:recognized?{canonical_id:top.id,name:top.name,
      score:Number(top.score.toFixed(6)),
      margin:Number(margin.toFixed(6))}:null,
    ranking:ranking.slice(0,3).map(x=>({canonical_id:x.id,name:x.name,
      score:Number(x.score.toFixed(6))})),
    tentative_region:true,source:"cross_scene_adaptive_ring_localization",
    source_other_screenshots:new Set(independent.map(x=>x.source_sha256)).size,
    recognition_status:recognized?"provisional_artwork_match":"unidentified_candidate_region"});
 }
 // Prevent distinct proposals from counting the same physical icon twice.
 return candidates.sort((a,b)=>a.slot-b.slot).filter((x,i,list)=>
   !list.some((other,j)=>j<i&&other.top&&x.top&&
     Math.abs(other.bbox.x+other.bbox.width/2-x.bbox.x-x.bbox.width/2)<
       Math.min(other.bbox.width,x.bbox.width)*.50&&
     Math.abs(other.bbox.y+other.bbox.height/2-x.bbox.y-x.bbox.height/2)<
       Math.min(other.bbox.height,x.bbox.height)*.50));
}
async function hudVisualCandidatesV3(img,examples,sha,env){
 if(!img||!img.rgb||!sha)return {status:"unavailable"};
 const scene=hudHashSceneV2(img);
 const hero=hudHeroVisualCandidatesV3(img,examples,sha,scene);
 let skillRefs=null,bankError=null;
 try{skillRefs=await hudSkillArtReferencesV3(env)}
 catch(e){bankError="canonical_skill_reference_bank_unavailable"}
 const skills=hudSkillVisualCandidatesV3(img,examples,sha,scene,skillRefs);
 return {model:HUD_VISUAL_V3_VERSION,hero,skills,
   canonical_skill_art_reference_count:skillRefs?.length||0,
   skill_bank_error:bankError,
   inference_uses_current_screenshot_human_labels:false,
   provisional_not_trusted:true,
   unlocalized_skill_slots_remain_unknown:true};
}


// Authenticated, non-mutating matcher for user-drawn skill artwork. Requires
// original server-held PNG pixels, validates the rectangle, and returns only
// typed skill candidates. The caller still must explicitly correct/confirm.
async function hudSkillRegionRankApiV3(req,env){
 const raw=await req.text();
 if(raw.length>2048)return err("Skill matching request too large",413);
 let payload;try{payload=JSON.parse(raw)}catch{return err("Malformed JSON",400)}
 const sha=String(payload?.sha256||""),field=String(payload?.field||"");
 if(!idok(sha)||!/^skill_[1-8]$/.test(field))
   return err("Invalid screenshot or skill slot",400);
 const base=await hudReadOrAnalyzeV1(env,sha);
 if(!base)return err("Screenshot unavailable",404);
 if(!hudValidBoxV3(payload.bbox,base.pixel_size))
   return err("Draw a valid skill icon rectangle on this screenshot first",400);
 const object=await env.BENCHMARK_R2.get("perception/inputs/"+sha+".png");
 if(!object)return err("Original screenshot PNG missing",404);
 const refs=await hudSkillArtReferencesV3(env);
 if(!refs)return err("Verified skill artwork reference bank unavailable",503);
 const img=await parsePNG(await object.arrayBuffer());
 const results=hudSkillVisualRankV3(img,payload.bbox,refs);
 return send({schema_version:3,kind:"bazaar_manual_hud_skill_visual_candidates_v3",
   sha256:sha,field,bbox:hudSourceBoxV3(payload.bbox),
   model:HUD_VISUAL_V3_VERSION,reference_count:refs.length,
   visual_only:true,not_ground_truth:true,not_saved:true,
   top3:results.map(x=>({canonical_id:x.id,name:x.name,
     similarity:Number(x.score.toFixed(6))})),
   caution:"The crop may include a circular frame; suggestions are unverified until you review them."});
}
