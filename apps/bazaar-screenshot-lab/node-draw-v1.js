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
