"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const path=require("node:path");
const policy=require("./deployment-runtime-policy.json");
const {buildDeploymentMetadata}=require("./build-deployment-metadata.cjs");
const source=fs.readFileSync(path.join(__dirname,"worker.js"),"utf8");
assert.ok(Date.parse(policy.compatibility_date)>=Date.parse("2022-11-30"));
assert.ok(Date.parse(policy.minimum_streams_date)>=Date.parse("2022-11-30"));
assert.ok(source.includes("image_streams_ready:imageStreamConstructorsReady()"));
assert.ok(source.includes("streams_enable_constructors"));
assert.ok(source.includes("IMAGES_TRANSFORM_ERROR 9422"));
assert.ok(source.includes("IMAGES_TRANSFORM_ERROR 9516"));
const frag=source.match(/function imageStreamConstructorsReady\(\)\{[\s\S]*?\n\}/)?.[0];
assert.ok(frag,"runtime feature probe missing");
function evalProbe(Ctor){
 const context={ReadableStream:Ctor};
 vm.createContext(context);
 vm.runInContext(frag+"\nthis.probe=imageStreamConstructorsReady",context);
 return context.probe();
}
assert.equal(evalProbe(ReadableStream),true);
assert.equal(evalProbe(class DisabledStream{constructor(){throw Error("Stream constructor unavailable")}}),false);
for(const [name,config] of Object.entries(policy.workers)){
 const fakeBindings=config.required_bindings.map(n=>({type:n==="IMAGES"?"images":"r2_bucket",name:n,text:"do-not-log"}));
 const meta=buildDeploymentMetadata(name,{bindings:fakeBindings});
 assert.equal(meta.compatibility_date,policy.compatibility_date);
 assert.equal(meta.main_module,"worker.js");
 assert.equal(meta.bindings,fakeBindings,"preserve original binding records");
 assert.deepEqual(meta.compatibility_flags,[]);
 assert.throws(()=>buildDeploymentMetadata(name,{bindings:fakeBindings.slice(1)}),/Missing required live binding/);
}
assert.throws(()=>buildDeploymentMetadata("unknown",{}),/Unknown protected/);
console.log("Cloudflare image runtime compatibility and deployment-metadata regression tests passed");
