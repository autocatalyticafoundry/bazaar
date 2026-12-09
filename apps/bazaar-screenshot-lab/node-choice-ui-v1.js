// Screenshot Lab node-choice reviewer. Recognition and feedback both run server-side.
// The browser renders the saved node boxes; it never assigns a canonical ID itself.
let nodeLastPhase="idle";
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
 nodeDrawReset();
 if(nodePollTimer)clearTimeout(nodePollTimer);
 nodePollTimer=null;nodeData=null;nodeFeedback=null;nodeActiveSlot="";nodeSavingSlots.clear();nodeLastPhase="idle";
 $("nodepanel").classList.add("hidden");
 $("node-analyze").textContent="Analyze nodes";
 const miss=$("node-report-miss");if(miss){miss.classList.add("hidden");miss.disabled=false;}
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
 const kinds=document.createElement("select");kinds.className="feedback-input";
 kinds.setAttribute("aria-label","Node type");
 for(const value of ["event","merchant","location","trainer"]){
   const option=document.createElement("option");option.value=value;
   option.textContent=value.charAt(0).toUpperCase()+value.slice(1);kinds.append(option);
 }
 if(["event","merchant","location","trainer"].includes(choice.predicted_kind))kinds.value=choice.predicted_kind;
 const heading=nodeText("Node type","feedback-help","label");
 const nameLabel=nodeText("Browse all names in this type","feedback-help","label");
 const dropdown=document.createElement("select");dropdown.className="feedback-input";
 dropdown.setAttribute("aria-label","All known node names for selected type");
 const searchLabel=nodeText("Filter names (optional)","feedback-help","label");
 const input=document.createElement("input");input.type="search";input.className="feedback-input";
 input.autocomplete="off";input.placeholder="Search, or leave blank to browse every name";
 const caption=nodeText("Choose a type, then open the complete name dropdown.","feedback-help");
 const counts=nodeText("Loading node names…","feedback-help");
 const proposed=nodeText("Missing from the list? Propose a new name. It will be marked provisional.","feedback-help");
 const actions=document.createElement("div");actions.className="feedback-actions";
 const save=nodeButton("Save selected identity",()=>submit());save.disabled=true;
 const create=nodeButton("Propose missing name",()=>makeNew());create.disabled=true;
 const clear=nodeButton("Clear search",()=>{input.value="";updateOptions();input.focus()});
 const cancel=nodeButton("Cancel",()=>panel.remove());
 actions.append(save,create,clear,cancel);
 panel.append(heading,kinds,nameLabel,dropdown,searchLabel,input,counts,caption,proposed,actions);
 card.append(panel);
 let selected=null,loaded=false;
 const norm=x=>String(x||"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"")
   .toLowerCase().replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," ");
 function matchesByType(){return (nodeCatalogueEntries||[]).filter(x=>x.kind===kinds.value)}
 function submit(){
   if(!selected)return;
   if(selected.isNew){
     nodeSubmitFeedback(choice.slot,"incorrect",null,
       {new_entity_name:selected.name,new_entity_kind:selected.kind,selected_kind:selected.kind});return;
   }
   const correct=selected.id===choice.predicted_id;
   nodeSubmitFeedback(choice.slot,correct?"correct":"incorrect",
     correct?null:selected.id,{selected_kind:selected.kind});
 }
 function selectExisting(item){
   selected=item;dropdown.value=item.id;save.disabled=false;create.disabled=true;
   save.textContent=item.id===choice.predicted_id?"Confirm correct identity":"Save corrected identity";
   caption.textContent="Selected "+item.name+" ("+item.kind+").";
 }
 function makeNew(){
   if(create.disabled)return;
   const name=input.value.trim().replace(/\s+/g," ");
   selected={isNew:true,name,kind:kinds.value};
   save.disabled=false;create.disabled=true;dropdown.selectedIndex=0;
   caption.textContent="Provisional "+kinds.value+" name: "+name+
     ". Save only if this is a real "+kinds.value+" encounter.";
 }
 function updateOptions(){
   const typed=norm(input.value),kind=kinds.value;
   const subset=matchesByType();
   const filtered=typed?subset.filter(x=>norm(x.name).includes(typed)):subset;
   selected=null;save.disabled=true;save.textContent="Save selected identity";
   dropdown.replaceChildren();
   const placeholder=document.createElement("option");placeholder.value="";
   placeholder.textContent="Choose from "+filtered.length+" "+kind+" name"+(filtered.length===1?"":"s")+"…";
   dropdown.append(placeholder);
   for(const item of filtered){
     const o=document.createElement("option");o.value=item.id;o.textContent=item.name;
     dropdown.append(o);
   }
   dropdown.value="";dropdown.disabled=!filtered.length;
   counts.textContent=subset.length+" "+kind+" names available · "+
     (typed?filtered.length+" match search":"all shown in the dropdown")+
     " · source list may not cover every game patch.";
   caption.textContent=filtered.length?"Open the dropdown to see every matching "+kind+" name.":
     "No matching "+kind+" names. Clear the search or propose a truly missing name.";
   const exact=(nodeCatalogueEntries||[]).filter(x=>norm(x.name)===typed);
   const same=exact.find(x=>x.kind===kind);
   const other=exact.filter(x=>x.kind!==kind);
   const newName=input.value.trim().replace(/\s+/g," ");
   create.disabled=!loaded||newName.length<2||newName.length>80||
     !norm(newName)||exact.length>0;
   if(other.length&&!same){
     caption.textContent="\""+newName+"\" is catalogued as "+[...new Set(other.map(x=>x.kind))].join(" / ")+
       ", not "+kind+". Change the type to use that name.";
   }
   if(same){selectExisting(same)}
   if(subset.length===0&&!typed)caption.textContent="No independently catalogued "+kind+
     " identities yet. You may propose a genuinely missing name as provisional.";
 }
 dropdown.addEventListener("change",()=>{
   const item=matchesByType().find(x=>x.id===dropdown.value);
   if(item)selectExisting(item);
   else {selected=null;save.disabled=true}
 });
 input.addEventListener("input",updateOptions);
 kinds.addEventListener("change",updateOptions);
 input.addEventListener("keydown",e=>{
   e.stopPropagation();
   if(e.key!=="Enter")return;
   e.preventDefault();
   if(selected)submit();
   else if(dropdown.options.length===2){
     const only=matchesByType().find(x=>x.id===dropdown.options[1].value);
     if(only)selectExisting(only);
   }
 });
 nodeLoadCatalogue().then(items=>{
   if(!panel.isConnected)return;
   loaded=true;updateOptions();
 }).catch(e=>{
   counts.textContent="Node catalogue unavailable: "+e.message;
   caption.textContent="Cannot safely select or create a node without the validated catalogue.";
   create.disabled=true;save.disabled=true;dropdown.disabled=true;
 });
 input.focus();
}
function nodeRender(){
 if(!nodeData||!["hour_choice","level_up_choices"].includes(nodeData.screen_type))return;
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
     :choice.predicted_reference_kind==="source_game_art_composited"
     ?"Independent public game artwork · Gaussian/PDE matcher (unverified)"
     :"Original merchant game-art catalogue";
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
    nodeLastPhase="complete";nodeData=r;nodeActiveSlot="";
    $("node-report-miss").classList.add("hidden");
    $("node-analyze").textContent="Analyze nodes";
    $("nodepanel").classList.remove("hidden");$("node-analyze").classList.add("hidden");
    nodeMessage(String(r.choices?.length||0)+" "+(r.screen_type==="level_up_choices"?
      "level-up pedestal choices detected":"hour-choice nodes detected")+
      " · identities are unverified until reviewed");
    nodeRender();
    await nodeImageForCurrent(currentSha);
    await nodeDrawLoad(currentSha,r);
    await nodeFetchFeedback(currentSha);
    return;
  }else if(r.phase==="not_hour_choice"){
    nodeLastPhase="not_hour_choice";nodeData=null;nodeFeedback=null;
    $("nodepanel").classList.remove("hidden");
    $("nodecards").replaceChildren();$("nodeoverlay").replaceChildren();
    $("node-analyze").classList.remove("hidden");
    $("node-analyze").textContent="Recheck node detection";
    const reason=r.reason==="hour_choice_context_not_present"
      ?"The layout does not resemble the three-choice hour screen."
      :r.reason==="three_node_frame_group_not_found"
      ?"The detector could not locate a three-portrait choice group."
      :String(r.reason||"No supported node-choice layout found.").replace(/_/g," ");
    nodeMessage("No selectable choices detected in the supported hour-choice or level-up pedestal layouts. "+reason+
      " If this screenshot has choices, draw their portraits below.",false);
    $("nodemetrics").textContent="Node identities have not been inferred for this image. Card results are processed separately.";
    const miss=$("node-report-miss");miss.classList.remove("hidden");miss.disabled=false;
    await nodeImageForCurrent(currentSha);
    await nodeDrawLoad(currentSha,r);
    return;
  }else if(r.phase==="failed"){
    nodeLastPhase="failed";$("nodepanel").classList.remove("hidden");
    $("node-report-miss").classList.add("hidden");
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
 nodeLastPhase="checking";$("nodepanel").classList.remove("hidden");
 $("node-report-miss").classList.add("hidden");
 nodeMessage("Checking this screenshot for selectable hour-choice nodes…");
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
const nodeReportMissButton=nodeButton("Report missed node choices",()=>{
 const current=sha;
 if(!current)return nodeMessage("Open a screenshot first.",true);
 nodeReportMissButton.disabled=true;
 nodeMessage("Recording your report of missed node choices…");
 api("/api/node-screen-miss",{method:"POST",
   headers:Object.assign({"Content-Type":"application/json"},auth()),
   body:JSON.stringify({sha256:current})})
 .then(()=>{
   if(sha!==current)return;
   nodeMessage("Missed node-choice screen reported. The screenshot is preserved for localization review; no identities were invented.");
   nodeReportMissButton.textContent="Miss reported";
 }).catch(e=>{
   if(sha!==current)return;
   nodeReportMissButton.disabled=false;
   nodeMessage("Could not save missed-screen report: "+e.message,true);
 });
});
nodeReportMissButton.id="node-report-miss";
nodeReportMissButton.classList.add("hidden");
$("node-analyze").parentElement.append(nodeReportMissButton);
$("node-analyze").onclick=function(){
 if(!sha)return nodeMessage("Upload or open a screenshot first.",true);
 const current=sha,force=nodeLastPhase==="not_hour_choice";
 nodeMessage(force?"Rechecking the same screenshot for three-choice nodes…":"Starting node-choice analysis…");
 api("/api/node-choices/start",{method:"POST",
   headers:Object.assign({"Content-Type":"application/json"},auth()),
   body:JSON.stringify({sha256:current,force})})
 .then(()=>{if(sha===current)nodeWatch()}).catch(e=>nodeMessage("Analysis could not start: "+e.message,true));
};
const requestedNodeSha=new URLSearchParams(location.search).get("node_sha");
if(requestedNodeSha){
 if(key)setTimeout(()=>nodeLoadExample(requestedNodeSha),0);
 else log("Unlock the site, then reopen the linked node example.",true);
}

// Draw a missing node artwork region directly on the screenshot. The browser
// transmits coordinates and human-selected identity only: all feature extraction
// and future image matching happen on the separate server-side node Worker.
let nodeDrawMode=false,nodeDrawOrigin=null,nodeDrawDraft=null,
    nodeDrawDims=null,nodeDrawSaved=[],nodeDrawActiveSha="";
const nodeDrawSlots=["left","middle","right"];
const nodeDrawLayer=document.createElement("div");
nodeDrawLayer.id="node-draw-layer";nodeDrawLayer.setAttribute("aria-label","Draw node artwork bounds");
$("nodeimage").parentElement.append(nodeDrawLayer);
const nodeDrawActions=document.createElement("div");
nodeDrawActions.id="node-draw-actions";
$("nodepanel").insertBefore(nodeDrawActions,$("nodemetrics"));
const nodeDrawEditor=document.createElement("div");
nodeDrawEditor.id="node-draw-editor";nodeDrawEditor.className="hidden";
nodeDrawActions.append(nodeDrawEditor);
const nodeDrawSavedList=document.createElement("div");
nodeDrawSavedList.id="node-draw-saved-list";
nodeDrawActions.append(nodeDrawSavedList);
const nodeDrawToggle=nodeButton("Draw missing node",()=>nodeDrawSetMode(!nodeDrawMode),"node-draw-toggle");
nodeDrawToggle.id="node-draw-toggle";
nodeDrawToggle.classList.add("hidden");
$("node-analyze").parentElement.append(nodeDrawToggle);
function nodeDrawReset(){
 nodeDrawMode=false;nodeDrawOrigin=null;nodeDrawDraft=null;nodeDrawDims=null;
 nodeDrawSaved=[];nodeDrawActiveSha="";
 nodeDrawLayer.classList.remove("active");nodeDrawLayer.replaceChildren();
 nodeDrawEditor.classList.add("hidden");nodeDrawEditor.replaceChildren();
 nodeDrawSavedList.replaceChildren();
 nodeDrawToggle.textContent="Draw missing node";
 nodeDrawToggle.classList.add("hidden");
}
function nodeDrawSetMode(enable){
 if(!sha||!nodeDrawDims||!$("nodeimage").getAttribute("src"))
  return nodeMessage("Load the screenshot before drawing a node.",true);
 nodeDrawMode=!!enable;
 nodeDrawLayer.classList.toggle("active",nodeDrawMode);
 nodeDrawToggle.textContent=nodeDrawMode?"Cancel drawing":"Draw missing node";
 nodeDrawEditor.classList.add("hidden");nodeDrawEditor.replaceChildren();
 if(nodeDrawMode)nodeMessage("Drag a rectangle around the node PORTRAIT ART (not the card label). Choose the slot and identity after drawing.");
 else nodeMessage("Drawing cancelled. Saved node annotations remain available.");
 nodeDrawRenderSaved();
}
function nodeDrawPoint(event){
 const rect=nodeDrawLayer.getBoundingClientRect();
 if(!rect.width||!rect.height||!nodeDrawDims)return null;
 return {
  x:Math.max(0,Math.min(nodeDrawDims.width,
    Math.round((event.clientX-rect.left)*nodeDrawDims.width/rect.width))),
  y:Math.max(0,Math.min(nodeDrawDims.height,
    Math.round((event.clientY-rect.top)*nodeDrawDims.height/rect.height)))
 };
}
function nodeDrawRegion(a,b){
 if(!a||!b)return null;
 return {x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),
  width:Math.abs(a.x-b.x),height:Math.abs(a.y-b.y)};
}
function nodeDrawOverlayBox(box,text,isDraft=false){
 if(!box||!nodeDrawDims)return null;
 const el=document.createElement("div");
 el.className=isDraft?"node-draw-draft":"node-draw-saved";
 el.style.left=box.x/nodeDrawDims.width*100+"%";
 el.style.top=box.y/nodeDrawDims.height*100+"%";
 el.style.width=box.width/nodeDrawDims.width*100+"%";
 el.style.height=box.height/nodeDrawDims.height*100+"%";
 el.textContent=text||"";
 return el;
}
function nodeDrawRenderSaved(){
 nodeDrawLayer.replaceChildren();
 for(const item of nodeDrawSaved){
  const box=nodeDrawOverlayBox(item.bbox,item.slot.toUpperCase()+": "+item.name);
  if(box)nodeDrawLayer.append(box);
 }
 if(nodeDrawDraft){
  const draft=nodeDrawOverlayBox(nodeDrawDraft,"New node",true);
  if(draft)nodeDrawLayer.append(draft);
 }
 nodeDrawSavedList.replaceChildren();
 if(nodeDrawSaved.length){
  nodeDrawSavedList.append(nodeText("Manually identified node regions ("+nodeDrawSaved.length+" / 3)",
    "feedback-help","h3"));
  for(const item of nodeDrawSaved){
   const row=document.createElement("div");row.className="node-draw-saved-row";
   row.append(nodeText(item.slot.toUpperCase()+" · "+item.name+
     " · "+item.bbox.width+"×"+item.bbox.height+" pixels","feedback-help"));
   const remove=nodeButton("Remove box",()=>nodeDrawRemove(item.slot),"node-draw-remove");
   row.append(remove);nodeDrawSavedList.append(row);
  }
 }
}
nodeDrawLayer.addEventListener("pointerdown",event=>{
 if(!nodeDrawMode||!nodeDrawDims||event.button!==0)return;
 const origin=nodeDrawPoint(event);if(!origin)return;
 event.preventDefault();nodeDrawOrigin={point:origin,pointerId:event.pointerId};
 nodeDrawDraft={x:origin.x,y:origin.y,width:0,height:0};
 nodeDrawLayer.setPointerCapture(event.pointerId);
 nodeDrawRenderSaved();
});
nodeDrawLayer.addEventListener("pointermove",event=>{
 if(!nodeDrawMode||!nodeDrawOrigin||nodeDrawOrigin.pointerId!==event.pointerId)return;
 const p=nodeDrawPoint(event);if(!p)return;
 event.preventDefault();nodeDrawDraft=nodeDrawRegion(nodeDrawOrigin.point,p);
 nodeDrawRenderSaved();
});
nodeDrawLayer.addEventListener("pointercancel",event=>{
 if(!nodeDrawOrigin||nodeDrawOrigin.pointerId!==event.pointerId)return;
 nodeDrawOrigin=null;nodeDrawDraft=null;nodeDrawRenderSaved();
});
nodeDrawLayer.addEventListener("pointerup",event=>{
 if(!nodeDrawMode||!nodeDrawOrigin||nodeDrawOrigin.pointerId!==event.pointerId)return;
 const p=nodeDrawPoint(event),box=nodeDrawRegion(nodeDrawOrigin.point,p);
 nodeDrawOrigin=null;nodeDrawDraft=null;
 if(nodeDrawLayer.hasPointerCapture(event.pointerId))nodeDrawLayer.releasePointerCapture(event.pointerId);
 if(!box||box.width<24||box.height<24){
  nodeMessage("The rectangle is too small. Drag around the complete node portrait.",true);
  nodeDrawRenderSaved();return;
 }
 nodeDrawMode=false;nodeDrawLayer.classList.remove("active");
 nodeDrawToggle.textContent="Draw missing node";
 nodeDrawRenderSaved();
 nodeDrawShowEditor(box);
});
async function nodeDrawLoad(currentSha,screen){
 if(!currentSha||currentSha!==sha)return;
 nodeDrawDims=(screen?.width>0&&screen?.height>0)?{width:screen.width,height:screen.height}:
   (nodeData?.width>0&&nodeData?.height>0)?{width:nodeData.width,height:nodeData.height}:null;
 nodeDrawActiveSha=currentSha;
 nodeDrawToggle.classList.remove("hidden");
 try{
  const response=await api("/api/node-missing?sha="+encodeURIComponent(currentSha));
  if(sha!==currentSha)return;
  nodeDrawSaved=response.annotations||[];
  nodeDrawRenderSaved();
 }catch(e){
  if(sha===currentSha)nodeMessage("Could not load saved node drawings: "+e.message,true);
 }
}
async function nodeDrawRemove(slot){
 const current=sha;
 if(!nodeDrawSlots.includes(slot)||!current)return;
 if(!confirm("Remove the manual "+slot+" node box? A revision remains in the audit history."))return;
 try{
  const result=await api("/api/node-missing",{method:"POST",
   headers:Object.assign({"Content-Type":"application/json"},auth()),
   body:JSON.stringify({sha256:current,slot,action:"clear"})});
  if(sha!==current)return;
  nodeDrawSaved=result.annotations||[];nodeDrawRenderSaved();
  nodeMessage("Manual "+slot+" box cleared. The server-side reference bank is being rebuilt.");
 }catch(e){if(sha===current)nodeMessage("Could not remove node box: "+e.message,true)}
}
function nodeDrawShowEditor(box){
 const parent=nodeDrawEditor;parent.replaceChildren();parent.classList.remove("hidden");
 const title=nodeText("Identify the node you just drew","node-draw-title","h3");
 const help=nodeText("The box will be stored as localization ground truth; its name becomes a server-side visual training example for OTHER scenes.","feedback-help");
 const form=document.createElement("div");form.className="node-draw-form";
 const slotLabel=nodeText("Node position","feedback-help","label");
 const slots=document.createElement("select");slots.className="feedback-input";slots.setAttribute("aria-label","Drawn node position");
 for(const slot of nodeDrawSlots){const o=document.createElement("option");o.value=slot;o.textContent=slot.toUpperCase();slots.append(o)}
 const suggested=nodeDrawSlots.find(x=>!nodeDrawSaved.some(y=>y.slot===x));
 if(suggested)slots.value=suggested;
 const kindLabel=nodeText("Node type","feedback-help","label");
 const kinds=document.createElement("select");kinds.className="feedback-input";kinds.setAttribute("aria-label","Drawn node type");
 for(const kind of ["event","merchant","trainer","location"]){const o=document.createElement("option");o.value=kind;o.textContent=kind[0].toUpperCase()+kind.slice(1);kinds.append(o)}
 const searchLabel=nodeText("Find a node by name","feedback-help","label");
 const search=document.createElement("input");search.type="search";search.className="feedback-input";
 search.placeholder="Filter names; spaces are allowed";search.setAttribute("aria-label","Search node identity");
 const idLabel=nodeText("Choose identity from catalogue","feedback-help","label");
 const identities=document.createElement("select");identities.className="feedback-input";
 identities.setAttribute("aria-label","Drawn node canonical identity");
 const info=nodeText("Loading canonical node names…","feedback-help");
 const controls=document.createElement("div");controls.className="feedback-actions";
 const save=nodeButton("Save drawn node",()=>submit(false));save.disabled=true;
 const propose=nodeButton("Propose new node name",()=>submit(true));propose.disabled=true;
 const cancel=nodeButton("Cancel",()=>{parent.classList.add("hidden");parent.replaceChildren();nodeMessage("Unsaved drawing discarded.")});
 controls.append(save,propose,cancel);
 form.append(slotLabel,slots,kindLabel,kinds,searchLabel,search,idLabel,identities,info,controls);
 parent.append(title,help,form);
 let entries=[],loaded=false;
 const norm=x=>String(x||"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"")
   .toLowerCase().replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," ");
 function filter(){
  const subset=entries.filter(x=>x.kind===kinds.value),
    text=norm(search.value),matches=text?subset.filter(x=>norm(x.name).includes(text)):subset;
  identities.replaceChildren();
  const empty=document.createElement("option");empty.value="";empty.textContent="Select a "+kinds.value+" identity";
  identities.append(empty);
  for(const x of matches){const o=document.createElement("option");o.value=x.id;o.textContent=x.name;identities.append(o)}
  identities.value="";
  info.textContent=matches.length+" matching "+kinds.value+" identities"+
    (nodeDrawSaved.some(x=>x.slot===slots.value)?" · this slot will replace the previous manual annotation":"")+
    " · source-art references are only used on other screenshots.";
  save.disabled=true;
  propose.disabled=!loaded||search.value.trim().length<2||search.value.trim().length>80||
    entries.some(x=>norm(x.name)===text);
 }
 function selectedChanged(){save.disabled=!identities.value}
 async function submit(isNew){
  if(!sha||sha!==nodeDrawActiveSha)return;
  const body={sha256:sha,slot:slots.value,bbox:box,action:"save"};
  if(isNew){body.new_entity_name=search.value.trim();body.new_entity_kind=kinds.value}
  else {body.actual_canonical_id=identities.value;if(!body.actual_canonical_id)return}
  save.disabled=true;propose.disabled=true;nodeMessage("Saving the drawn node and scheduling Cloudflare learning…");
  const current=sha;
  try{
   const result=await api("/api/node-missing",{method:"POST",
    headers:Object.assign({"Content-Type":"application/json"},auth()),
    body:JSON.stringify(body)});
   if(sha!==current)return;
   nodeDrawSaved=result.annotations||[];nodeDrawRenderSaved();
   parent.replaceChildren();parent.classList.add("hidden");
   if(isNew){nodeCatalogueEntries=null;nodeCataloguePromise=null}
   nodeMessage("Saved "+slots.value+" node: "+(isNew?body.new_entity_name:nodePretty(body.actual_canonical_id))+
     ". Cloudflare is learning the pictured artwork and its location for future scenes.");
  }catch(e){
   if(sha!==current)return;
   nodeMessage("Drawn node was not saved: "+e.message,true);
   save.disabled=!identities.value;propose.disabled=!isNew;
  }
 }
 kinds.addEventListener("change",filter);
 search.addEventListener("input",filter);
 slots.addEventListener("change",filter);
 identities.addEventListener("change",selectedChanged);
 for(const el of [search,slots,kinds,identities]){
  el.addEventListener("keydown",e=>e.stopPropagation());
 }
 nodeLoadCatalogue().then(data=>{
  if(!parent.isConnected||parent.classList.contains("hidden"))return;
  entries=data;loaded=true;filter();search.focus();
 }).catch(e=>{
  info.textContent="Canonical catalogue unavailable: "+e.message;
  save.disabled=true;propose.disabled=true;
 });
}

