// Bazaar canonical-reference diagnostic — isolated, no production mutations.
// Only reads the existing original AVIF assets and writes proof under debug/.
const PREFIX="corpus/images/providers/bazaarplanner/items/";
function hex(buf){return Array.from(new Uint8Array(buf),v=>v.toString(16).padStart(2,"0")).join("")}
function u32(x,i){return (x[i]*16777216 + x[i+1]*65536 + x[i+2]*256 + x[i+3])>>>0}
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
     else if(task.save_debug_png===true)await env.BENCHMARK_R2.put("debug/catalogue-reference-decode-audit-v1/"+name+".png",png,{httpMetadata:{contentType:"image/png"}});
   }catch(e){proof.error=String(e?.message||e).slice(0,500);}
   try{await env.BENCHMARK_R2.put(outKey,JSON.stringify(proof),{httpMetadata:{contentType:"application/json"}});m.ack()}
   catch(e){console.error("audit_r2_write_error",String(e));m.retry()}
  }
 }
};