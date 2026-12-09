// Screenshot Lab node-choice reviewer. Recognition and feedback both run server-side.
// The browser renders the saved node boxes; it never assigns a canonical ID itself.
function nodePretty(id){
 return String(id||"unknown").replace(/^bazaar:(merchant|event|location|trainer):/,"")
  .split("-").map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join(" ");
}
function nodeText(text,cls,tag="div"){
 const e=document.createElement(tag);if(cls)e.className=cls;e.textContent=text;return e;
}
function nodeMessage(message,error=false){
 const e=$("nodephase");e.textContent=message;
 e.classList.toggle("error",error);
}
function nodeReset(){
 if(nodePollTimer)clearTimeout(nodePollTimer);
 nodePollTimer=null;nodeData=null;nodeFeedback=null;nodeActiveSlot="";nodeSavingSlots.clear();
 $("nodepanel").classList.add("hidden");
 $("nodeoverlay").replaceChildren();$("nodecards").replaceChildren();
 $("nodephase").textContent="";
 $("node-analyze").classList.remove("hidden");
 $("nodeimage").removeAttribute("src");
 if(nodeFixtureUrl){URL.revokeObjectURL(nodeFixtureUrl);nodeFixtureUrl=null}
}
async function nodeImageForCurrent(currentSha){
 if(!currentSha||currentSha!==sha)return;
 if(url){$("nodeimage").src=url;return}
 try{
  const pic=await fetch("/api/node-choices/preview?sha="+encodeURIComponent(currentSha),
    {headers:auth(),cache:"no-store"});
  if(!pic.ok)throw Error("Screenshot preview unavailable");
  const next=URL.createObjectURL(await pic.blob());
  if(sha!==currentSha){URL.revokeObjectURL(next);return}
  if(nodeFixtureUrl)URL.revokeObjectURL(nodeFixtureUrl);
  nodeFixtureUrl=next;$("nodeimage").src=next;
 }catch(e){nodeMessage("Node results are available, but the screenshot preview failed: "+e.message,true)}
}
async function nodeLoadCatalogue(){
 if(nodeCatalogueEntries)return nodeCatalogueEntries;
 if(!nodeCataloguePromise)nodeCataloguePromise=
  api("/api/node-catalog").then(v=>(nodeCatalogueEntries=v.items||[]))
   .catch(e=>{nodeCataloguePromise=null;throw e});
 return nodeCataloguePromise;
}
async function nodeFetchFeedback(currentSha){
 try{
  const response=await api("/api/node-feedback?sha="+encodeURIComponent(currentSha));
  if(sha!==currentSha)return;
  nodeFeedback=response;nodeRender();
 }catch(e){if(sha===currentSha)nodeMessage("Node feedback could not load: "+e.message,true)}
}
function nodeVerdictText(slot){
 const item=nodeFeedback?.annotations?.[slot];
 if(!item)return "Not reviewed";
 const s=item.verdict==="correct"?"✓ Confirmed correct":
   item.verdict==="incorrect"?"✓ Corrected to "+nodePretty(item.actual_canonical_id):
   "× Not a node choice";
 return s+(nodeSavingSlots.has(slot)?" · Saving…":"");
}
function nodeButton(label,handler,className=""){
 const b=document.createElement("button");b.type="button";b.className="button secondary "+className;b.textContent=label;
 b.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();handler()});
 return b;
}
function nodeSubmitFeedback(slot,verdict,actual=null,extra=null){
 const current=sha,choice=nodeData?.choices?.find(x=>x.slot===slot);
 if(!current||!choice)return;
 const old=nodeFeedback?.annotations?.[slot]||null;
 if(!nodeFeedback)nodeFeedback={annotations:{},evaluation:null};
 if(!nodeFeedback.annotations)nodeFeedback.annotations={};
 const canonical=verdict==="correct"?choice.predicted_id:verdict==="incorrect"?actual:null;
 nodeFeedback.annotations[slot]={verdict,actual_canonical_id:canonical,pending:true};
 nodeSavingSlots.add(slot);nodeRender();nodeMessage("Saving "+slot+" node feedback…");
 const payload=Object.assign({sha256:current,slot,verdict,actual_canonical_id:actual},extra||{});
 api("/api/node-feedback",{method:"POST",
  headers:Object.assign({"Content-Type":"application/json"},auth()),
  body:JSON.stringify(payload)})
 .then(result=>{
   if(sha!==current)return;
   nodeFeedback=result;nodeSavingSlots.delete(slot);
   if(extra?.new_entity_name){nodeCatalogueEntries=null;nodeCataloguePromise=null;}
   nodeMessage("Saved "+slot+" node feedback permanently in Cloudflare R2.");
   nodeRender();
 }).catch(e=>{
   if(sha!==current)return;
   if(old)nodeFeedback.annotations[slot]=old;
   else delete nodeFeedback.annotations[slot];
   nodeSavingSlots.delete(slot);nodeMessage("Save failed: "+e.message,true);nodeRender();
 });
}
function nodeCorrectionEditor(choice,card){
 document.querySelectorAll(".node-correction").forEach(x=>x.remove());
 const panel=document.createElement("div");panel.className="node-correction";
 panel.onclick=e=>e.stopPropagation();panel.onkeydown=e=>e.stopPropagation();
 const input=document.createElement("input");input.type="text";input.className="feedback-input";
 input.autocomplete="off";input.placeholder="Search, or type a new merchant/event name…";
 const caption=nodeText("Select an existing identity, or create a new human-labeled node.","feedback-help");
 const matches=document.createElement("div");matches.className="feedback-suggestions";
 const creation=document.createElement("div");creation.className="feedback-actions";
 const kinds=document.createElement("select");kinds.className="feedback-input";kinds.setAttribute("aria-label","New node type");
 for(const value of ["event","merchant","location","trainer"]){
  const option=document.createElement("option");option.value=value;option.textContent=value;kinds.append(option);
 }
 let selected=null;
 const submitSelected=()=>{
  if(!selected)return;
  if(selected.isNew){nodeSubmitFeedback(choice.slot,"incorrect",null,
    {new_entity_name:selected.name,new_entity_kind:selected.kind});return}
  nodeSubmitFeedback(choice.slot,selected.id===choice.predicted_id?"correct":"incorrect",
    selected.id===choice.predicted_id?null:selected.id);
 };
 const create=nodeButton("Use new name",()=>{
  const name=input.value.trim().replace(/\s+/g," ");
  if(name.length<2||name.length>80)return;
  selected={name,kind:kinds.value,isNew:true};matches.replaceChildren();save.disabled=false;
  caption.textContent="New "+kinds.value+": "+name+" — will be added as a human-labeled node";
 });
 create.disabled=true;
 creation.append(kinds,create);
 const actions=document.createElement("div");actions.className="feedback-actions";
 const save=nodeButton("Save correction",submitSelected);save.disabled=true;
 const cancel=nodeButton("Cancel",()=>panel.remove());
 actions.append(save,cancel);
 panel.append(input,caption,matches,creation,actions);card.append(panel);
 const norm=x=>String(x).toLowerCase().replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," ");
 const select=item=>{
  selected=item;input.value=item.name;matches.replaceChildren();save.disabled=false;
  caption.textContent="Selected "+item.name+" ("+item.kind+")";
 };
 const search=()=>{
  selected=null;save.disabled=true;matches.replaceChildren();
  const q=norm(input.value);
  create.disabled=input.value.trim().length<2||input.value.trim().length>80;
  if(!q)return;
  const exact=(nodeCatalogueEntries||[]).find(x=>norm(x.name)===q||
    norm(x.id.replace(/^bazaar:(merchant|event|location|trainer):/,""))===q);
  if(exact){select(exact);return}
  for(const item of (nodeCatalogueEntries||[]).filter(x=>norm(x.name).includes(q)).slice(0,8)){
   const button=nodeButton(item.name+" · "+item.kind,()=>select(item),"candidate-option");
   matches.append(button);
  }
 };
 input.addEventListener("input",search);
 kinds.addEventListener("change",()=>{if(selected?.isNew){selected.kind=kinds.value;
   caption.textContent="New "+kinds.value+": "+selected.name+" — will be added as a human-labeled node"}});
 input.addEventListener("keydown",e=>{
  e.stopPropagation();if(e.key!=="Enter")return;e.preventDefault();
  if(selected){submitSelected();return}
  const first=matches.querySelector(".candidate-option");
  if(first)first.click();else if(!create.disabled)create.click();
 });
 nodeLoadCatalogue().then(search).catch(e=>{caption.textContent="Catalogue unavailable: "+e.message+
   ". You can still create a new human-labeled node."});
 input.focus();
}
function nodeRender(){
 if(!nodeData||nodeData.screen_type!=="hour_choice")return;
 const container=$("nodecards"),overlay=$("nodeoverlay");
 container.replaceChildren();overlay.replaceChildren();
 const W=nodeData.width||2048,H=nodeData.height||1253;
 for(const choice of nodeData.choices){
   const selected=nodeActiveSlot===choice.slot;
   const card=document.createElement("article");card.className="node-card"+(selected?" selected":"");
   card.dataset.slot=choice.slot;card.tabIndex=0;
   const head=document.createElement("div");head.className="node-card-head";
   head.append(nodeText(choice.slot.toUpperCase()+" · "+(choice.predicted_kind||"unknown"),"node-slot"),
     nodeText(choice.ranked_candidates?.[0]?.similarity?.toFixed(3)||"—","node-sim"));
   card.append(head,nodeText(choice.predicted_name||"Unknown choice","node-name"));
   const provenance=choice.predicted_reference_kind==="seed_from_human_labeled_screenshot"
     ?"Screenshot-seeded event art (not independently validated)"
     :choice.predicted_reference_kind==="authenticated_human_feedback"
     ?"Human-reviewed example from a different scene (not calibrated accuracy)"
     :"Existing original merchant game-art catalogue";
   card.append(nodeText(provenance,"node-provenance"));
   const alternatives=choice.ranked_candidates?.slice(1,4)
       .map(x=>x.name+" · "+Number(x.similarity).toFixed(3)).join("  /  ")||"No alternatives";
   card.append(nodeText("Alternatives: "+alternatives,"node-alt"));
   const label=nodeText(nodeVerdictText(choice.slot),
     "node-feedback-label"+(nodeSavingSlots.has(choice.slot)?" saving":""));
   card.append(label);
   const controls=document.createElement("div");controls.className="feedback-actions";
   controls.append(nodeButton("✓ Correct",()=>nodeSubmitFeedback(choice.slot,"correct"),"node-correct"),
     nodeButton("✎ Incorrect",()=>nodeCorrectionEditor(choice,card),"node-corrected"),
     nodeButton("× Not a node",()=>nodeSubmitFeedback(choice.slot,"not_node"),"node-not"));
   card.append(controls);
   card.addEventListener("click",e=>{if(e.target===card||e.target.closest(".node-card-head,.node-name")){
     nodeActiveSlot=choice.slot;nodeRender()}});
   card.addEventListener("keydown",e=>{
     if(e.target!==card||!["Enter"," "].includes(e.key))return;
     e.preventDefault();nodeActiveSlot=choice.slot;nodeRender();
   });
   container.append(card);
   if(choice.bbox){
     const box=document.createElement("button");box.type="button";
     box.className="node-outline"+(selected?" focus":"");
     box.style.left=choice.bbox.x/W*100+"%";box.style.top=choice.bbox.y/H*100+"%";
     box.style.width=choice.bbox.width/W*100+"%";box.style.height=choice.bbox.height/H*100+"%";
     box.textContent="N"+(choice.slot_index+1);
     box.title=(choice.predicted_name||"Unknown")+" · "+choice.slot;
     box.onclick=()=>{nodeActiveSlot=choice.slot;nodeRender()};
     overlay.append(box);
   }
 }
 const ev=nodeFeedback?.evaluation;
 $("nodemetrics").textContent=ev?
   "Reviewed "+ev.reviewed_slots+" / "+ev.detected_slots+
   " choices · "+ev.correct_top1+" correct top-1 among reviewed real nodes":
   "Unreviewed predictions; raw similarity scores are not calibrated confidence.";
}
async function nodePoll(currentSha,tries=0){
 if(!currentSha||sha!==currentSha)return;
 try{
  const r=await api("/api/node-choices?sha="+encodeURIComponent(currentSha));
  if(sha!==currentSha)return;
  if(r.phase==="not_started"){
    nodeMessage("Checking for selectable choices…");
    await api("/api/node-choices/start",{method:"POST",
       headers:Object.assign({"Content-Type":"application/json"},auth()),
       body:JSON.stringify({sha256:currentSha})});
    if(sha!==currentSha)return;
  }else if(r.phase==="complete"){
    nodeData=r;nodeActiveSlot="";
    $("nodepanel").classList.remove("hidden");$("node-analyze").classList.add("hidden");
    nodeMessage("Three selectable nodes detected · identities require review");
    nodeRender();
    await nodeImageForCurrent(currentSha);
    await nodeFetchFeedback(currentSha);
    return;
  }else if(r.phase==="not_hour_choice"){
    $("nodepanel").classList.add("hidden");return;
  }else if(r.phase==="failed"){
    $("nodepanel").classList.remove("hidden");
    nodeMessage("Node recognition failed: "+r.reason,true);
    $("node-analyze").classList.remove("hidden");return;
  }else{
    $("nodepanel").classList.remove("hidden");
    nodeMessage("Checking for selectable hour-choice nodes…");
  }
  if(tries<30)nodePollTimer=setTimeout(()=>nodePoll(currentSha,tries+1),3000);
  else nodeMessage("Node processing has not finished. Use Analyze nodes to retry.",true);
 }catch(e){
  if(sha!==currentSha)return;
  nodeMessage("Node lookup failed: "+e.message,true);
  if(tries<12)nodePollTimer=setTimeout(()=>nodePoll(currentSha,tries+1),5000);
 }
}
function nodeWatch(){
 if(!sha||!key)return;
 if(nodePollTimer)clearTimeout(nodePollTimer);nodePollTimer=null;
 nodePoll(sha);
}
async function nodeLoadExample(currentSha){
 try{
  if(!key)throw Error("Unlock the site first.");
  if(!/^[0-9a-f]{64}$/.test(currentSha))throw Error("Invalid example identifier");
  if(pollTimer)clearTimeout(pollTimer);pollTimer=null;
  resetDisplay();sha=currentSha;
  $("sha").textContent=sha.slice(0,12)+"…"+sha.slice(-7);
  $("filename").textContent="Hour-choice reference screenshot";
  $("filesize").textContent="Original screenshot · private R2";
  $("results").classList.add("hidden");
  showPhase("Checking node-choice screen","Nodes",40,1);
  log("Opening the labeled hour-choice example. Node predictions are generated by the server.");
  nodeWatch();
 }catch(e){log("Node example unavailable: "+e.message,true)}
}
$("node-analyze").onclick=function(){
 if(!sha)return nodeMessage("Upload or open a screenshot first.",true);
 nodeMessage("Restarting node-choice analysis…");
 api("/api/node-choices/start",{method:"POST",
   headers:Object.assign({"Content-Type":"application/json"},auth()),
   body:JSON.stringify({sha256:sha})})
 .then(()=>nodeWatch()).catch(e=>nodeMessage("Analysis could not start: "+e.message,true));
};
const requestedNodeSha=new URLSearchParams(location.search).get("node_sha");
if(requestedNodeSha){
 if(key)setTimeout(()=>nodeLoadExample(requestedNodeSha),0);
 else log("Unlock the site, then reopen the linked node example.",true);
}
