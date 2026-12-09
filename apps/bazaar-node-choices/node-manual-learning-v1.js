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
