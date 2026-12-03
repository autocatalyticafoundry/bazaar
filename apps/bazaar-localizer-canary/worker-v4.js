// Isolated canary: NOV-10 frame-family-consistency-v3 localization only.
// Does NOT replace the existing recognizer or write production localization artifacts.
// Decoder copied from preserved proof worker; localizer from isolated experiment.
// GitHub origin: autocatalyticafoundry/bazaar, experiment/localization-adjacent-weak-row-20261110, src/recognition/region-hypotheses-v1.js
function readU32(bytes, off) {
  return ((bytes[off] << 24) | (bytes[off+1] << 16) | (bytes[off+2] << 8) | bytes[off+3]) >>> 0;
}
function paeth(a,b,c) {
  const p=a+b-c, pa=Math.abs(p-a), pb=Math.abs(p-b), pc=Math.abs(p-c);
  return pa<=pb && pa<=pc ? a : pb<=pc ? b : c;
}
async function decodePng(buffer) {
  const bytes = new Uint8Array(buffer);
  const sig = [137,80,78,71,13,10,26,10];
  for (let i=0;i<8;i++) if (bytes[i]!==sig[i]) throw new Error("invalid PNG signature");
  let off=8, width=0, height=0, bitDepth=0, colorType=0, interlace=0;
  const idats=[];
  while (off+12<=bytes.length) {
    const len=readU32(bytes,off); off+=4;
    const type=String.fromCharCode(bytes[off],bytes[off+1],bytes[off+2],bytes[off+3]); off+=4;
    const data=bytes.subarray(off,off+len); off+=len+4;
    if (type==="IHDR") {
      width=readU32(data,0); height=readU32(data,4); bitDepth=data[8]; colorType=data[9]; interlace=data[12];
    } else if (type==="IDAT") idats.push(data);
    else if (type==="IEND") break;
  }
  if (!width || !height) throw new Error("PNG missing IHDR");
  if (bitDepth!==8) throw new Error("proof decoder only supports 8-bit PNG; got "+bitDepth);
  if (interlace!==0) throw new Error("proof decoder requires non-interlaced PNG");
  const channels = colorType===6 ? 4 : colorType===2 ? 3 : colorType===4 ? 2 : colorType===0 ? 1 : 0;
  if (!channels) throw new Error("unsupported PNG color type "+colorType);
  let total=0; for (const x of idats) total+=x.length;
  const compressed=new Uint8Array(total); let at=0;
  for (const x of idats) { compressed.set(x,at); at+=x.length; }
  const ds=new DecompressionStream("deflate");
  const raw=new Uint8Array(await new Response(new Blob([compressed]).stream().pipeThrough(ds)).arrayBuffer());
  const stride=width*channels, expected=height*(stride+1);
  if (raw.length<expected) throw new Error("inflated PNG shorter than expected");
  const scan=new Uint8Array(height*stride);
  let ri=0, oi=0;
  for (let y=0;y<height;y++) {
    const filter=raw[ri++];
    for (let x=0;x<stride;x++) {
      const v=raw[ri++], left=x>=channels?scan[oi+x-channels]:0;
      const up=y>0?scan[oi-stride+x]:0;
      const ul=y>0&&x>=channels?scan[oi-stride+x-channels]:0;
      let out;
      if (filter===0) out=v;
      else if (filter===1) out=(v+left)&255;
      else if (filter===2) out=(v+up)&255;
      else if (filter===3) out=(v+Math.floor((left+up)/2))&255;
      else if (filter===4) out=(v+paeth(left,up,ul))&255;
      else throw new Error("unsupported PNG filter "+filter);
      scan[oi+x]=out;
    }
    oi+=stride;
  }
  const rgba=new Uint8ClampedArray(width*height*4);
  for (let p=0,q=0,r=0;p<width*height;p++,q+=channels,r+=4) {
    if (colorType===6) { rgba[r]=scan[q]; rgba[r+1]=scan[q+1]; rgba[r+2]=scan[q+2]; rgba[r+3]=scan[q+3]; }
    else if (colorType===2) { rgba[r]=scan[q]; rgba[r+1]=scan[q+1]; rgba[r+2]=scan[q+2]; rgba[r+3]=255; }
    else if (colorType===4) { rgba[r]=rgba[r+1]=rgba[r+2]=scan[q]; rgba[r+3]=scan[q+1]; }
    else { rgba[r]=rgba[r+1]=rgba[r+2]=scan[q]; rgba[r+3]=255; }
  }
  return {width,height,rgba,colorType,bitDepth};
}

function bzRegionBaseV1(sha){return "debug/region-hypotheses-v1/"+sha+"/";}
function bzRegionImageShaV1(inputKey){
  const m=/^perception\/inputs\/([a-f0-9]{64})\.png$/.exec(String(inputKey));
  if(!m)throw new Error("region recognizer requires immutable PNG input SHA");
  return m[1];
}
function bzMedianV1(values){
  const a=[...values].sort((x,y)=>x-y);
  return a.length?a[Math.floor(a.length/2)]:0;
}
// Recover a coherent contiguous card run from a weak-edge row without
// accepting spurious separated or unusually wide spans. This is geometry
// evidence only; no item identity, screen, or screenshot hash enters the rule.
function bzContiguousWeakSubrowV2(b,anchor,w){
  if(!anchor||b.regions.length<2||b.frame_edges.length<3)return [];
  const frameRatio=b.medianL/anchor.medianL;
  if(frameRatio<.87||frameRatio>1.15||
      b.edge_votes<Math.max(5,anchor.edge_votes*.20))return [];
  const ordered=[...b.regions].sort((a,b)=>a.bbox.x-b.bbox.x);
  const isAdjacent=(a,c)=>{
    if(!a.border_evidence||!c.border_evidence)return false;
    if(Math.abs(a.border_evidence.right_x-c.border_evidence.left_x)>
        Math.max(4,Math.round(w*.002)))return false;
    const gap=c.bbox.x-(a.bbox.x+a.bbox.width);
    if(gap<0||gap>Math.max(24,Math.round(w*.012)))return false;
    const wa=a.bbox.width,wc=c.bbox.width;
    if(Math.max(wa,wc)/Math.min(wa,wc)>1.35)return false;
    return true;
  };
  const runs=[];
  let start=0;
  for(let i=0;i<ordered.length-1;i++){
    if(isAdjacent(ordered[i],ordered[i+1]))continue;
    if(i+1-start>=2)runs.push(ordered.slice(start,i+1));
    start=i+1;
  }
  if(ordered.length-start>=2)runs.push(ordered.slice(start));
  runs.sort((a,b)=>b.length-a.length||a[0].bbox.x-b[0].bbox.x);
  // Ambiguous repeated runs are unsafe to promote as cards.
  return runs.length>0&&(!runs[1]||runs[0].length>runs[1].length)?
    runs[0]:[];
}

// Recover a missing ordinary-width frame when its actual left and right
// borders surround one weak internal art edge. Both real borders must already
// neighbor accepted card frames, so this does not synthesize isolated cards.
function bzInterruptedFrameBridgesV1(b,admittedRegions,w,h){
  if(!Array.isArray(admittedRegions)||admittedRegions.length<2)return [];
  const centers=b.frame_edges||[],minSpan=Math.max(65,Math.round(w*.049)),
    inX=Math.max(3,Math.round(w*.0034)),
    inY=Math.max(3,Math.round(h*.006));
  const found=[];
  for(let i=0;i+2<centers.length;i++){
    const a=centers[i],mid=centers[i+1],z=centers[i+2];
    const leftWidth=mid.x-a.x,rightWidth=z.x-mid.x,total=z.x-a.x;
    if(leftWidth>=minSpan||rightWidth>=minSpan||
        total<minSpan||total>2*minSpan)continue;
    const left=admittedRegions.find(r=>r.border_evidence?.right_x===a.x),
      right=admittedRegions.find(r=>r.border_evidence?.left_x===z.x);
    if(!left||!right||left===right)continue;
    const neighborWidths=[
      left.border_evidence.right_x-left.border_evidence.left_x,
      right.border_evidence.right_x-right.border_evidence.left_x
    ];
    if(neighborWidths.some(v=>total/v<.72||total/v>1.35))continue;
    if(a.count<2||z.count<2||
        mid.mass>=Math.min(a.mass,z.mass)*.65)continue;
    const bbox={x:a.x+inX,y:b.y+inY,
      width:total-2*inX,
      height:Math.min(h-b.y-inY,b.medianL-Math.round(h*.011))};
    if(bbox.width<55||bbox.height<80)continue;
    found.push({bbox,source:"interrupted_frame_bridge_v1",
      border_evidence:{left_x:a.x,right_x:z.x,row_y:b.y,
        segment_height:b.medianL},
      split_edge_evidence:{inner_x:mid.x,inner_mass:mid.mass,
        left_mass:a.mass,right_mass:z.mass}});
  }
  return found;
}
function bzRegionsFromPixelsV1(im){
  const {width:w,height:h,rgba:data}=im;
  if(w<320||h<320||w*h>24000000)throw new Error("unsupported region localization dimensions");
  const gray=new Uint8Array(w*h),lineSegments=[];
  for(let p=0;p<gray.length;p++){
    const k=p*4;gray[p]=Math.round(0.299*data[k]+0.587*data[k+1]+0.114*data[k+2]);
  }
  const stepX=Math.max(1,Math.round(w/683)),gapY=Math.max(6,Math.round(h*.012));
  const minL=Math.max(75,Math.round(h*.127)),maxL=Math.round(h*.30);
  for(let x=4;x<w-4;x+=stepX){
    let first=-1,prev=-1,n=0;
    const finish=()=>{
      if(first<0)return;
      const len=prev-first;
      if(len>=minL&&len<=maxL&&n/(len+1)>.40)
        lineSegments.push({x,y0:first,y1:prev,len,n});
    };
    for(let y=0;y<h;y++){
      const p=y*w+x;
      if(Math.abs(gray[p-2]-gray[p+2])<40)continue;
      if(prev>=0&&y-prev>gapY){finish();first=y;n=0;}
      if(first<0)first=y;
      prev=y;n++;
    }
    finish();
  }
  const yHalf=Math.max(6,Math.round(h*.0105)),votes=new Float32Array(h);
  for(const seg of lineSegments){
    const v=seg.n/(seg.len+1);
    for(let y=Math.max(0,seg.y0-yHalf);y<=Math.min(h-1,seg.y0+yHalf);y++)votes[y]+=v;
  }
  const minPeakDistance=Math.max(45,Math.round(h*.067));
  const peaks=[];
  for(let y=1;y<h-1;y++)if(votes[y]>=2.5&&votes[y]>=votes[y-1]&&votes[y]>votes[y+1])
    peaks.push({y,v:votes[y]});
  peaks.sort((a,b)=>b.v-a.v||a.y-b.y);
  const chosen=[];
  for(const peak of peaks){
    if(chosen.length>=10)break;
    if(chosen.every(p=>Math.abs(p.y-peak.y)>=minPeakDistance))chosen.push(peak);
  }
  const proposals=[],bands=[],rejectedBands=[],bandCandidates=[];
  for(const peak of chosen.sort((a,b)=>a.y-b.y)){
    const yBand=peak.y,near=Math.max(14,Math.round(h*.024));
    const s0=lineSegments.filter(t=>Math.abs(t.y0-yBand)<=near);
    if(s0.length<5)continue;
    const medianL=bzMedianV1(s0.map(t=>t.len));
    const consistent=s0.filter(t=>Math.abs(t.len-medianL)<=Math.max(24,Math.round(h*.045)))
      .sort((a,b)=>a.x-b.x);
    const groups=[],nearX=Math.max(9,Math.round(w*.0115));
    for(const t of consistent){
      if(!groups.length||t.x-groups[groups.length-1].at(-1).x>nearX)groups.push([t]);
      else groups[groups.length-1].push(t);
    }
    const centers=groups.map(g=>{
      const mass=g.reduce((z,t)=>z+t.n,0);
      return {x:Math.round(g.reduce((z,t)=>z+t.x*t.n,0)/mass),
        mass,count:g.length,y0:bzMedianV1(g.map(t=>t.y0)),
        y1:bzMedianV1(g.map(t=>t.y1))};
    }).sort((a,b)=>a.x-b.x);
    // Preserve conservative primary output. Expose cadence-supported wider
    // spans for diagnostic ranking only; no card identity or location rules.
    const regions=[],wideSpans=[];
    const minSpan=Math.max(65,Math.round(w*.049)),maxOrdinary=Math.round(w*.205);
    const ordinaryWidths=centers.slice(1).map((c,i)=>c.x-centers[i].x)
      .filter(v=>v>=minSpan&&v<=maxOrdinary);
    // Infer pitch from the median usable frame width. The previous narrow-only
    // pitch estimate missed a legitimate multi-slot frame on sparse rows.
    const unitWidth=bzMedianV1(ordinaryWidths);
    for(let k=0;k<centers.length-1;k++){
      const a=centers[k],b=centers[k+1],span=b.x-a.x;
      const wide=span>maxOrdinary;
      // A medium-wide span that agrees with the row pitch can be an ordinary
      // playable frame. Truly anomalous wide gaps stay diagnostic only.
      const coherentWide=wide&&!!unitWidth&&span<=Math.round(w*.27)&&
        span/unitWidth<=1.85;
      if(span<minSpan||span>Math.round(w*.33))continue;
      if(wide&&!coherentWide&&
        (!unitWidth||span/unitWidth<2.35||span/unitWidth>4.1))continue;
      // The frame boundary contains ornaments; take the artwork interior.
      const inX=Math.max(3,Math.round(w*.0034)),inY=Math.max(3,Math.round(h*.006));
      const box={x:Math.max(0,a.x+inX),y:Math.max(0,yBand+inY),
        width:Math.min(w-a.x-inX,span-2*inX),
        height:Math.min(h-yBand-inY,medianL-Math.round(h*.011))};
      if(box.width<55||box.height<80)continue;
      // Local gray variance distinguishes textured art from empty backdrop.
      let count=0,sum=0,sq=0,edge=0;
      const sx=Math.max(1,Math.floor(box.width/42)),sy=Math.max(1,Math.floor(box.height/48));
      for(let y=box.y+3;y<box.y+box.height-3;y+=sy)
        for(let x=box.x+3;x<box.x+box.width-3;x+=sx){
          const p=y*w+x,g=gray[p];sum+=g;sq+=g*g;edge+=Math.abs(g-gray[p-2]);
          count++;
        }
      const deviation=Math.sqrt(Math.max(0,sq/count-(sum/count)**2)),
        edgeContrast=edge/count;
      if(deviation<24||edgeContrast<2)continue;
      const region={bbox:box,proposal_score:Number((deviation+2*edgeContrast).toFixed(3)),
        border_evidence:{left_x:a.x,right_x:b.x,row_y:yBand,segment_height:medianL},
        texture_stddev:Number(deviation.toFixed(3))};
      if(wide&&!coherentWide)wideSpans.push({...region,
        source:"wide_cadence_frame_span",inferred_unit_width:unitWidth,
        span_in_units:Number((span/unitWidth).toFixed(3))});
      else regions.push(region);
    }
    // Keep ALL candidate bands until we have compared them to the dominant
    // repeated frame geometry. This avoids mistaking short HUD decorations for
    // cards and admits coherent two-card rows instead of discarding them.
    bandCandidates.push({y:yBand,medianL,edge_votes:Number(peak.v.toFixed(3)),
      regions,wide_spans:wideSpans,
      frame_edges:centers.map(c=>({x:c.x,count:c.count,mass:c.mass,
        y0:c.y0,y1:c.y1})),
      candidate_spans:centers.slice(1).map((c,i)=>({
        left:centers[i].x,right:c.x,width:c.x-centers[i].x}))});
  }
  const anchor=[...bandCandidates].filter(b=>b.regions.length>=2)
    .sort((a,b)=>b.regions.length-a.regions.length||
      b.edge_votes-a.edge_votes)[0]||null;
  for(const b of bandCandidates){
    const ratio=anchor?b.medianL/anchor.medianL:0;
    const sameFrameFamily=anchor&&ratio>=.87&&ratio<=1.15;
    const enoughEdgeSupport=anchor&&b.edge_votes>=
      Math.max(7,anchor.edge_votes*.25);
    const recoveredWeakSubrow=bzContiguousWeakSubrowV2(b,anchor,w);
    const admittedRegions=enoughEdgeSupport?b.regions:recoveredWeakSubrow;
    const accepted=!!(admittedRegions.length>=2&&sameFrameFamily);
    if(!accepted){
      rejectedBands.push({y:b.y,proposal_count:b.regions.length,
        edge_votes:b.edge_votes,frame_edges:b.frame_edges,
        candidates:b.regions.map(p=>p.bbox),wide_spans:b.wide_spans,
        rejection_reason:b.regions.length<2?"insufficient_frame_repetition":
          !sameFrameFamily?"frame_height_mismatch":"weak_row_edge_support",
        anchor_height:anchor?.medianL||null,frame_height:b.medianL});
      continue;
    }
    // An internal vertical artwork edge can divide one ordinary card frame
    // into two undersized spans. Recover it only between already accepted
    // neighboring frame boundaries and only when its artwork is textured.
    const bridged=[];
    for(const b0 of bzInterruptedFrameBridgesV1(b,admittedRegions,w,h)){
      const box=b0.bbox;
      const sx=Math.max(1,Math.floor(box.width/42)),
        sy=Math.max(1,Math.floor(box.height/48));
      let count=0,sum=0,sq=0,edge=0;
      for(let y=box.y+3;y<box.y+box.height-3;y+=sy)
        for(let x=box.x+3;x<box.x+box.width-3;x+=sx){
          const p=y*w+x,g=gray[p];
          sum+=g;sq+=g*g;edge+=Math.abs(g-gray[p-2]);count++;
        }
      if(!count)continue;
      const deviation=Math.sqrt(Math.max(0,sq/count-(sum/count)**2)),
        edgeContrast=edge/count;
      if(deviation<24||edgeContrast<2)continue;
      bridged.push({...b0,
        proposal_score:Number((deviation+2*edgeContrast).toFixed(3)),
        texture_stddev:Number(deviation.toFixed(3))});
    }
    bands.push({y:b.y,proposal_count:admittedRegions.length+bridged.length,
      edge_votes:b.edge_votes,frame_edges:b.frame_edges,
      candidate_spans:b.candidate_spans,wide_spans:b.wide_spans,
      frame_height:b.medianL,anchor_height:anchor.medianL,
      recovery:!enoughEdgeSupport?"contiguous_weak_subrow_v2":null,
      omitted_weak_regions:!enoughEdgeSupport?
        b.regions.filter(p=>!admittedRegions.includes(p)).map(p=>p.bbox):[],
      interrupted_frame_bridges:bridged.map(p=>p.bbox)});
    // v4: promote only repeated three-slot frames inside an accepted row.
    // Require TWO separate coherent, textured wide frames with measured borders;
    // never infer a frame from missing grid lines or a lone backdrop gap.
    const tripleWide=(b.wide_spans||[]).filter(p=>
      p.source==="wide_cadence_frame_span"&&
      p.span_in_units>=2.65&&p.span_in_units<=3.35&&
      p.proposal_score>=34&&
      p.border_evidence?.left_x>=0&&p.border_evidence?.right_x>p.border_evidence?.left_x);
    const coherentTriple=admittedRegions.length>=3&&tripleWide.length>=2&&
      tripleWide.every(p=>tripleWide.some(q=>q!==p&&
        Math.abs(p.span_in_units-q.span_in_units)<=.26&&
        Math.abs(p.bbox.height-q.bbox.height)<=Math.max(6,Math.round(h*.015))));
    const promotedWide=coherentTriple?tripleWide.map(p=>({
      ...p,source:"recovered_repeated_three_slot_frame_v4",
      recovered_from:"wide_cadence_frame_span",
      geometry_confirmed:true
    })):[];
    if(promotedWide.length){
      bands[bands.length-1].recovered_wide_frames=promotedWide.map(p=>p.bbox);
      bands[bands.length-1].proposal_count+=promotedWide.length;
    }
    proposals.push(...admittedRegions,...bridged,...promotedWide);
  }
  proposals.sort((a,b)=>a.bbox.y-b.bbox.y||a.bbox.x-b.bbox.x);
  const unique=[];
  for(const p of proposals){
    const b=p.bbox;
    if(unique.some(q=>{
      const c=q.bbox,x=Math.max(0,Math.min(b.x+b.width,c.x+c.width)-Math.max(b.x,c.x)),
        y=Math.max(0,Math.min(b.y+b.height,c.y+c.height)-Math.max(b.y,c.y));
      return x*y/(b.width*b.height+c.width*c.height-x*y)>0.66;
    }))continue;
    unique.push({...p,region_id:"region-"+String(unique.length+1).padStart(2,"0")});
  }
  return {regions:unique.slice(0,36),bands,rejected_bands:rejectedBands,
    diagnostics:{vertical_segments:lineSegments.length,band_candidates:chosen.length,
      accepted_row_bands:bands.length,
      recovered_weak_row_bands:bands.filter(b=>b.recovery).length,
      recovered_split_frames:bands.reduce((n,b)=>n+b.interrupted_frame_bridges.length,0),
      wide_span_probes:bands.reduce((n,b)=>n+(b.wide_spans?.length||0),0),promoted_wide_frames:bands.reduce((n,b)=>n+(b.recovered_wide_frames?.length||0),0),anchor_band_y:anchor?.y??null,anchor_frame_height:anchor?.medianL??null,method:"frame-family-consistency-v3-contiguous-and-interrupted-frames"}};
}

const CANARY_VERSION="frame-family-consistency-v4-repeated-three-slot-frames";
function saneSha(v){return typeof v==="string"&&/^[a-f0-9]{64}$/.test(v);}
async function fromR2(bucket,key){const o=await bucket.get(key);return o?await o.json():null;}
export default {
 async fetch(request){return new Response(JSON.stringify({service:"bazaar-localizer-v4-canary",version:CANARY_VERSION,public_data:false}),{headers:{"content-type":"application/json","cache-control":"no-store"}});},
 async queue(batch,env){
  for(const message of batch.messages){
   const job=message.body||{};
   if(job.kind!=="canary_localize_v4"||!saneSha(job.sha256)){message.ack();continue;}
   const sha=job.sha256, inputKey="perception/inputs/"+sha+".png",outRoot="debug/region-hypotheses-canary-v4/"+sha+"/";
   try {
    const input=await env.BENCHMARK_R2.get(inputKey);if(!input)throw Error("Missing input PNG "+inputKey);
    const img=await decodePng(await input.arrayBuffer());
    const result=bzRegionsFromPixelsV1(img);
    const baseline=await fromR2(env.BENCHMARK_R2,"debug/region-hypotheses-v1/"+sha+"/regions.json");
    const record={schema_version:1,detector_version:CANARY_VERSION,input_key:inputKey,sha256:sha,width:img.width,height:img.height,...result,
     baseline:{detector:baseline?.detector_version||null,regions:baseline?.regions?.length||0,accepted_bands:baseline?.bands?.length||0,rejected_bands:baseline?.rejected_bands?.length||0},
     generated_at:new Date().toISOString(),is_canary:true};
    await env.BENCHMARK_R2.put(outRoot+"regions.json",JSON.stringify(record),{httpMetadata:{contentType:"application/json"},customMetadata:{artifact:"canary-region-localization-v3",region_count:String(result.regions.length)}});
    console.log("CANARY_LOCALIZATION_COMPLETED",sha,result.regions.length,baseline?.regions?.length);
    message.ack();
   }catch(ex){
    const error=String(ex?.message||ex);
    await env.BENCHMARK_R2.put(outRoot+"error.json",JSON.stringify({error,sha,generated_at:new Date().toISOString()}),{httpMetadata:{contentType:"application/json"}});
    console.error("CANARY_LOCALIZATION_ERROR",error);
    message.ack();
   }
  }
 }
};