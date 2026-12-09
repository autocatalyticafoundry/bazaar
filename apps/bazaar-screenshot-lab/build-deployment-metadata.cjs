"use strict";
const policy=require("./deployment-runtime-policy.json");
function buildDeploymentMetadata(workerName,liveSettings){
 const config=policy.workers[workerName];
 if(!config)throw Error("Unknown protected Worker: "+workerName);
 if(Date.parse(policy.compatibility_date)<Date.parse(policy.minimum_streams_date))throw Error("Cloudflare Streams compatibility date is too old");
 const bindings=liveSettings?.bindings;
 if(!Array.isArray(bindings))throw Error("Live Worker bindings must be fetched before deployment");
 const names=bindings.map(x=>x.name);
 if(names.length!==new Set(names).size)throw Error("Duplicate Worker binding names");
 for(const n of config.required_bindings)
   if(!names.includes(n))throw Error("Missing required live binding "+n);
 // Do not reconstruct or print private binding values. Reuse the live settings.
 return {main_module:config.main_module,compatibility_date:policy.compatibility_date,
   compatibility_flags:[...policy.compatibility_flags],bindings};
}
module.exports={buildDeploymentMetadata};
