// Bazaar canonical-reference diagnostic — isolated, no production mutations.
// Only reads the existing original AVIF assets and writes proof under debug/.
const PREFIX="corpus/images/providers/bazaarplanner/items/";
function hex(buf){return Array.from(new Uint8Array(buf),v=>v.toString(16).padStart(2,"0")).join("")}
function u32(x,i){return (x[i]*16777216 + x[i+1]*65536 + x[i+2]*256 + x[i+3])>>>0}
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

function base64(bytes){let str="";for(let i=0;i<bytes.length;i+=4096)str+=String.fromCharCode(...bytes.subarray(i,i+4096));return btoa(str)}
function createReferenceDescriptor(asset,sha,image){
 if(image.width!==32||image.height!==32)throw Error("wrong descriptor canvas");
 const rgba32=new Uint8Array(4096),rgb16=new Uint8Array(768);
 let mean=[0,0,0];
 for(let p=0;p<1024;p++){const a=image.rgba[4*p+3]/255;for(let c=0;c<3;c++)rgba32[4*p+c]=Math.round(image.rgba[4*p+c]*a);rgba32[4*p+3]=255}
 for(let y=0;y<16;y++)for(let x=0;x<16;x++)for(let c=0;c<3;c++){
  const p=(2*y*32+2*x)*4+c;
  const v=Math.round((rgba32[p]+rgba32[p+4]+rgba32[p+128]+rgba32[p+132])/4);
  rgb16[(y*16+x)*3+c]=v;mean[c]+=v;
 }
 return {asset_path:asset,source_sha256:sha,render_mode:"card_art",quality:"recovered_images_binding_rgba32_black_matte_v1",grid_size:32,
    rgb16:base64(rgb16),rgba32:base64(rgba32),
    mean_r:mean[0]/256,mean_g:mean[1]/256,mean_b:mean[2]/256};
}
export default {
 async fetch(){return new Response("Bazaar reference decoder diagnostic; no public image access.",{headers:{"content-type":"text/plain","cache-control":"no-store"}})},
 async queue(batch,env){
  for(const m of batch.messages){const task=m.body||{},asset=String(task.asset_path||"");
   if(task.kind!=="reference_decode_probe_v1"||!asset.startsWith(PREFIX)||!/\.avif$/.test(asset)||asset.includes("..")){m.ack();continue;}
   const name=asset.slice(PREFIX.length).replace(/[^a-zA-Z0-9_.-]/g,"_"),outKey="debug/catalogue-reference-decode-audit-v1/"+name+".json";
   let proof={kind:"reference_decode_probe_v1",asset_path:asset,source_bucket:"bazaar-reference-assets",image_binding:"IMAGES",processed_at:new Date().toISOString(),success:false};
   try{
     const o=await env.REFERENCE_ASSETS.get(asset);if(!o)throw Error("original_reference_absent");
     const source=await o.arrayBuffer(),sha=hex(await crypto.subtle.digest("SHA-256",source));
     proof.source_sha256=sha;proof.source_bytes=source.byteLength;
     if(task.expected_sha256&&task.expected_sha256!==sha)throw Error("source_sha256_mismatch");
     const handle=await env.IMAGES.input(new Blob([source],{type:"image/avif"}).stream()).transform({width:32,height:32,fit:"squeeze"}).output({format:"image/png"});
     const resp=await handle.response(),png=new Uint8Array(await resp.arrayBuffer());
     if(png.length<33||[137,80,78,71,13,10,26,10].some((v,i)=>png[i]!==v)||String.fromCharCode(...png.slice(12,16))!=="IHDR")throw Error("no_valid_png_from_cloudflare_images");
     proof.width=u32(png,16);proof.height=u32(png,20);proof.png_color_type=png[25];proof.png_bytes=png.length;proof.success=proof.width===32&&proof.height===32;
     if(!proof.success)proof.error="dimensions_mismatch";
     else{
       const image=await decodePng(png.buffer);
       const descriptor=createReferenceDescriptor(asset,sha,image);
       const out="debug/catalogue-reference-decode-audit-v1/"+name+".descriptor.json";
       await env.BENCHMARK_R2.put(out,JSON.stringify(descriptor),{httpMetadata:{contentType:"application/json"}});
       proof.descriptor_key=out;proof.reference_render_mode=descriptor.render_mode;
     }
     else if(task.save_debug_png===true)await env.BENCHMARK_R2.put("debug/catalogue-reference-decode-audit-v1/"+name+".png",png,{httpMetadata:{contentType:"image/png"}});
   }catch(e){proof.error=String(e?.message||e).slice(0,500);}
   try{await env.BENCHMARK_R2.put(outKey,JSON.stringify(proof),{httpMetadata:{contentType:"application/json"}});m.ack()}
   catch(e){console.error("audit_r2_write_error",String(e));m.retry()}
  }
 }
};