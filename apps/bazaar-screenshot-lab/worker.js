const PAGE_HTML = "<!doctype html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<meta name=\"color-scheme\" content=\"dark\">\n<title>Bazaar · Screenshot Lab</title>\n<style>\n:root{font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,\"Segoe UI\",sans-serif;color:#edecff;background:#0a0c19;font-synthesis:none}\n*{box-sizing:border-box}body{margin:0;min-height:100vh;background:radial-gradient(ellipse at 80% -25%,#35205e 0,transparent 52%),radial-gradient(ellipse at -10% 55%,#0c394c 0,transparent 48%),#0a0c19}\nmain{max-width:1160px;margin:0 auto;padding:24px 24px 90px}\nheader{display:flex;align-items:center;justify-content:space-between;gap:18px;padding:8px 0 32px}\n.brand{display:flex;align-items:center;gap:13px;font-weight:800;letter-spacing:.035em;font-size:18px}.brandmark{display:grid;place-items:center;width:42px;height:42px;border-radius:14px;background:linear-gradient(130deg,#a46aff,#50dac8);color:#11121d;font-size:22px;box-shadow:0 6px 30px #7f5dfa45}.tag{font-size:12px;border:1px solid #3a3c55;background:#15192b;border-radius:999px;padding:9px 12px;color:#aeb5cd}\nh1{font-size:clamp(31px,5.5vw,53px);letter-spacing:-.055em;line-height:1.05;margin:6px 0 14px;font-weight:800}\n.lead{max-width:750px;font-size:16px;line-height:1.7;color:#abb2ce;margin:0 0 30px}\n.gradient{background:linear-gradient(100deg,#e3baff,#93e5f5);background-clip:text;color:transparent}\n.layout{display:grid;grid-template-columns:1.05fr .95fr;gap:20px}\n.panel{background:linear-gradient(140deg,#181c30ee,#101526ee);border:1px solid #313753;border-radius:20px;padding:22px;box-shadow:0 12px 48px #05061238;min-width:0}\n.panel h2{font-size:16px;margin:0 0 18px;display:flex;align-items:center;gap:10px}.panel h2 .n{color:#858ba8;font-weight:500;font-size:13px}\n.drop{position:relative;border:1.5px dashed #687095;border-radius:17px;min-height:225px;padding:25px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;cursor:pointer;transition:.16s background,.16s border}\n.drop:hover,.drop.drag{border-color:#bea5ff;background:#a18afb12}.uploadicon{font-size:34px;line-height:1;margin-bottom:17px}.drop strong{font-size:17px}.drop small{display:block;color:#8f9cba;line-height:1.65;margin-top:9px}\ninput[type=file]{position:absolute;inset:0;opacity:0;width:100%;height:100%;cursor:pointer}\n.filemeta{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:14px;color:#b6bfd4;font-size:13px;word-break:break-all}\n.button{appearance:none;border:0;background:linear-gradient(115deg,#a981ff,#56d4dd);color:#111324;font-size:14px;font-weight:800;border-radius:12px;padding:15px 20px;cursor:pointer;transition:transform .1s;box-shadow:0 7px 24px #986bff33}\n.button:active{transform:scale(.985)}.button:disabled{opacity:.43;cursor:not-allowed;box-shadow:none}.secondary{background:#212a44;color:#ecedff;box-shadow:none;border:1px solid #434964}\n.actions{display:flex;gap:10px;margin-top:20px;flex-wrap:wrap;align-items:center}.muted{color:#8793af;font-size:12px;line-height:1.6}.actions .muted{margin-left:auto}\n.statusline{display:flex;align-items:center;justify-content:space-between;margin:0 0 12px;gap:14px}.pill{border:1px solid #415675;color:#afdbf3;background:#162d40;border-radius:40px;font-size:12px;font-weight:700;padding:7px 11px}.pill.good{border-color:#29695c;background:#143b35;color:#94ffdf}.pill.bad{border-color:#8c4655;background:#451f2d;color:#ffb6c2}\n.track{background:#252e45;border-radius:20px;height:9px;overflow:hidden;margin:15px 0 8px}.bar{height:100%;width:0%;background:linear-gradient(90deg,#8468e6,#72d4de);transition:width .4s ease}\n.steps{display:grid;grid-template-columns:repeat(4,1fr);gap:7px;margin:20px 0}.step{font-size:11px;text-align:center;padding:9px 4px;border-radius:8px;color:#8b93b4;background:#1a2034;border:1px solid #292e44}.step.active{color:#d9c6ff;background:#30244a;border-color:#654f9d}.step.done{color:#aff9dc;background:#1d3b39;border-color:#2a6763}\n.kv{display:grid;grid-template-columns:auto 1fr;gap:8px 14px;font-size:12px;margin-top:20px;color:#9ea8c6}.kv b{text-align:right;font-weight:600;color:#dce2f0;overflow-wrap:anywhere}\n.note{border-left:2px solid #7465bb;background:#24234448;padding:11px 13px;border-radius:0 9px 9px 0;margin:15px 0 0;color:#b1b9d0;font-size:12px;line-height:1.65}\n#notice{font-size:13px;color:#b7c2df;line-height:1.6;min-height:38px;margin:15px 0 0;overflow-wrap:anywhere}\n#notice.error{color:#ffaaa9}\n.results{margin-top:22px}.res-head{display:flex;justify-content:space-between;align-items:center;gap:16px;margin:0 0 13px;flex-wrap:wrap}.res-head h2{margin:0;font-size:18px}.res-count{color:#99a7c2;font-size:13px}\n.preview{position:relative;overflow:hidden;border-radius:13px;background:#090b14;border:1px solid #323852;line-height:0;width:100%}.preview img{width:100%;height:auto;display:block;max-height:none;object-fit:fill}.preview-overlay{position:absolute;inset:0;pointer-events:none}\n.outline{position:absolute;box-sizing:border-box;border:3px solid #00edff;background:rgba(0,244,255,.085);border-radius:5px;box-shadow:0 0 0 2px rgba(4,9,20,.96),inset 0 0 0 1px rgba(255,255,255,.72),0 0 15px rgba(0,238,255,.65);pointer-events:auto;cursor:pointer;transition:border-color .12s,box-shadow .12s,background .12s}\n.outline:before{content:attr(data-number);position:absolute;top:5px;left:5px;min-width:23px;height:23px;padding:0 5px;display:flex;align-items:center;justify-content:center;box-sizing:border-box;background:#00edff;color:#081323;border:1px solid #061522;border-radius:5px;font:900 12px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.02em;box-shadow:0 2px 8px #000a}\n.outline:hover,.outline:focus-visible{border-color:#fff;background:rgba(0,244,255,.15);box-shadow:0 0 0 3px #06111beb,inset 0 0 0 1px #fff,0 0 20px 4px rgba(0,238,255,.8);outline:none}\n.outline.focus{z-index:2;border:4px solid #ffda32;background:rgba(255,212,64,.13);box-shadow:0 0 0 3px rgba(5,8,20,.96),inset 0 0 0 1px #fff,0 0 20px 5px rgba(255,205,38,.85)}\n.outline.focus:before{background:#ffda32;color:#221500;border-color:#322300;box-shadow:0 0 0 2px #13111e,0 3px 12px #000b}\n.overlay-legend{display:inline-flex;align-items:center;gap:7px;color:#b6c6df;font-size:12px}\n.legend-swatch{display:inline-block;flex:none;width:13px;height:13px;border:3px solid #00edff;border-radius:3px;box-shadow:0 0 0 1px #081122}\n.legend-swatch.selected{border-color:#ffda32;margin-left:9px}\n\n.cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px;margin-top:16px}.card{padding:16px;background:#161c30;border:1px solid #333b57;border-radius:14px;cursor:pointer;transition:background .16s,border .16s}.card:hover,.card.selected{border-color:#b596f5;background:#241e3a}\n.card .eyebrow{font-size:11px;color:#8093bb;letter-spacing:.055em;text-transform:uppercase;margin-bottom:10px;display:flex;justify-content:space-between;gap:8px}\n.card .top{display:flex;align-items:baseline;justify-content:space-between;gap:8px}.card strong{font-size:15px;overflow-wrap:anywhere}.score{font-variant-numeric:tabular-nums;color:#95ebd6;font-size:13px;font-weight:700}.alternatives{font-size:12px;margin-top:9px;color:#a1acc8;line-height:1.6}.alt-score{font-variant-numeric:tabular-nums;color:#7986a6}\nfooter{color:#687792;font-size:12px;margin-top:36px;line-height:1.7}\n.access-row{display:flex;gap:8px;margin-top:8px}.access-row input{flex:1;min-width:0;padding:12px;border-radius:10px;background:#0d1120;border:1px solid #454b6b;color:#fff;font:inherit}\n.hidden{display:none!important}\n@media(max-width:850px){.layout{grid-template-columns:1fr}.cards{grid-template-columns:1fr}main{padding:16px 14px 65px}header{padding-bottom:25px}.panel{padding:18px}.steps{gap:4px}.step{font-size:10px}}\n\n/* Human-labelled ground truth: high-contrast accessible card controls. */\n.feedback-summary{display:flex;flex-wrap:wrap;gap:9px;align-items:center;margin:12px 0;padding:12px 14px;border:1px solid #45516e;background:#121c30;border-radius:12px;font-size:13px;color:#c6d4ee}\n.feedback-toolbar{display:flex;gap:9px;flex-wrap:wrap;align-items:center;margin:0 0 14px}\n.feedback-toolbar button{padding:10px 12px;font-size:12px;border-radius:9px}\n.feedback-toolbar .coverage-done{border-color:#51d9a6;color:#a2ffda}\n.feedback-status{font-size:11px;font-weight:800;color:#f7d77b;margin:9px 0 0}\n.feedback-status.correct{color:#7decc7}\n.feedback-status.incorrect{color:#ffce80}\n.feedback-status.not_card{color:#ff9da2}\n.feedback-actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:11px}\n.feedback-actions button,.candidate-option,.feedback-remove{background:#1e2b44;border:1px solid #536682;color:#e6f0ff;padding:7px 10px;border-radius:8px;font:700 11px/1.4 system-ui,sans-serif;cursor:pointer}\n.feedback-actions button:hover,.candidate-option:hover{border-color:#b3dffd;background:#2e4560}\n.feedback-actions button:disabled{opacity:.5;cursor:default}\n.feedback-actions .correct{border-color:#3e9076;color:#8ceac7}\n.feedback-actions .wrong{border-color:#b58b47;color:#ffe0a0}\n.feedback-actions .not-card{border-color:#a45b62;color:#ffb2bd}\n.feedback-correction{background:#101b31;border:1px solid #566584;padding:12px;border-radius:10px;margin-top:11px}\n.feedback-correction label{font-size:12px;color:#d3dff8;display:block;margin-bottom:7px}\n.feedback-input{width:100%;background:#0a1020;border:1px solid #596b90;border-radius:8px;color:#f1f5ff;font:inherit;padding:10px}\n.feedback-input:focus-visible{outline:2px solid #76d8e7}\n.feedback-suggestions{display:grid;gap:4px;margin:7px 0;max-height:205px;overflow:auto}\n.candidate-option{text-align:left;display:flex;justify-content:space-between;gap:6px}\n.candidate-option small{font-weight:400;color:#9eafcb;word-break:break-all}\n.feedback-help{font-size:11px;color:#a8b7d4;line-height:1.5;margin-top:6px}\n.missing-guide{margin:0 0 12px;padding:10px 12px;background:#392b16;border:1px solid #99703a;color:#ffe3ac;border-radius:9px;font-size:12px}\n.preview-overlay.draw-mode{pointer-events:auto;cursor:crosshair}\n.preview-overlay.draw-mode .outline{pointer-events:none}\n.outline.missing{border:3px dashed #ff914e;background:rgba(255,128,35,.08);box-shadow:0 0 0 2px rgba(7,8,18,.95),0 0 12px rgba(255,135,39,.58)}\n.outline.missing:before{background:#ff914e;color:#221101}\n.outline.missing-draft{border:3px dashed #ffc64d;background:rgba(255,200,70,.11);pointer-events:none;z-index:7}\n.outline.missing-draft:before{content:\"New\";background:#ffc64d;color:#151019}\n.missing-panel{padding:14px;border:1px solid #ab8844;background:#231d1a;border-radius:12px;margin:11px 0}\n.missing-list{display:flex;gap:7px;flex-wrap:wrap;margin:0 0 15px}\n.missing-list .missing-entry{background:#2f241c;border:1px solid #94744c;border-radius:10px;padding:8px 9px;font-size:12px;color:#f3d7b3;display:flex;align-items:center;gap:8px}\n.feedback-metrics{font-size:12px;color:#b6c7e1;line-height:1.55;margin:8px 0 16px}\n\n\n.feedback-status.pending{color:#d7c7ff}\n.feedback-actions button:focus-visible{outline:2px solid #9beeff;outline-offset:2px}\n.feedback-correction .feedback-input{font-size:16px;touch-action:manipulation}\n.feedback-correction .feedback-help{color:#d5e6ff}\n</style>\n</head>\n<body>\n<main>\n<header><div class=\"brand\"><div class=\"brandmark\">◈</div><span>BAZAAR <span style=\"color:#87c9dd\">/</span> Screenshot Lab</span></div><div class=\"tag\">Cloudflare · server-side recognition</div></header>\n<h1>From screenshot to <span class=\"gradient\">game data.</span></h1>\n<p class=\"lead\">Drop a screenshot from <em>The Bazaar</em>. The v4 frame detector finds playable cards. A new crop-aware matcher compares full, center-cropped and shifted reference artwork before convolution ranks the 1,078 playable item references. No manual cropping or client-side recognition.</p>\n<div class=\"layout\">\n<section class=\"panel\">\n<h2>01 <span class=\"n\">· Upload an image</span></h2>\n<div class=\"drop\" id=\"drop\"><div class=\"uploadicon\">↥</div><strong>Drop your screenshot here</strong><small>or click to choose an image<br>Any browser-supported image · uploads capped at 1 MB</small><input type=\"file\" id=\"file\" accept=\"image/*,.png,.jpg,.jpeg,.webp,.avif,.heic,.heif\" aria-label=\"Choose image screenshot\"></div>\n<div class=\"filemeta\"><span id=\"filename\">No image selected</span><span id=\"filesize\"></span></div>\n<div id=\"access\" class=\"hidden\"><label class=\"muted\" for=\"secret\">Private access key</label><div class=\"access-row\"><input id=\"secret\" type=\"password\" autocomplete=\"off\" placeholder=\"Enter access key\"><button id=\"savekey\" class=\"button secondary\" type=\"button\">Unlock</button></div></div>\n<div class=\"actions\"><button id=\"submit\" class=\"button\" type=\"button\" disabled>Process screenshot</button><button id=\"clear\" class=\"button secondary\" type=\"button\">Clear</button><button id=\"recent\" class=\"button secondary\" type=\"button\">Last run</button><span class=\"muted\">Automatic JPEG compression · ≤ 1 MB sent</span></div>\n<p id=\"notice\" aria-live=\"polite\">Select a screenshot to start.</p>\n</section>\n<section class=\"panel\">\n<h2>02 <span class=\"n\">· Processing status</span></h2>\n<div class=\"statusline\"><b id=\"phase\">Ready for an image</b><span id=\"phasepill\" class=\"pill\">Idle</span></div>\n<div class=\"track\"><div class=\"bar\" id=\"progress\"></div></div>\n<div class=\"steps\"><div class=\"step\" id=\"step-upload\">Upload</div><div class=\"step\" id=\"step-localize\">Localize</div><div class=\"step\" id=\"step-rank\">Rank 16px</div><div class=\"step\" id=\"step-refine\">Refine 32px</div></div>\n<div class=\"kv\"><span>Screenshot SHA-256</span><b id=\"sha\">—</b><span>Detected regions</span><b id=\"regioncount\">—</b><span>32px results</span><b id=\"multicount\">—</b><span>Matching scope</span><b>1,078 validated item references · repaired catalogue</b></div>\n<div class=\"note\">Scores are visual similarity measures, <strong>not probabilities</strong>. A top-ranked name is a candidate until independently confirmed. Enchantments are not decoded in this version.</div>\n</section>\n</div>\n<section class=\"panel results hidden\" id=\"results\">\n<div class=\"res-head\"><h2>Detected regions and item candidates</h2><div class=\"overlay-legend\"><span class=\"legend-swatch\" aria-hidden=\"true\"></span>Detected region <span class=\"legend-swatch selected\" aria-hidden=\"true\"></span>Selected region</div><div><span class=\"res-count\" id=\"resultlabel\"></span> <button id=\"export\" class=\"button secondary\" type=\"button\">Export JSON</button></div></div>\n<div id=\"feedbacksummary\" class=\"feedback-summary\" aria-live=\"polite\">Feedback for this screenshot has not been loaded.</div>\n<div class=\"feedback-toolbar\"><button class=\"button secondary\" id=\"confirmall\" type=\"button\">Confirm remaining correct</button><button class=\"button secondary\" id=\"markmissing\" type=\"button\">Mark a missed card</button><button class=\"button secondary\" id=\"exportfeedback\" type=\"button\">Export labeled fixture</button><button class=\"button secondary\" id=\"coverage\" type=\"button\">All card locations reviewed</button></div>\n<div id=\"missingguide\" class=\"missing-guide hidden\">Drag a rectangle around a missed card in the screenshot. The orange box will be saved as a localization miss.</div>\n<div id=\"missingpanel\" class=\"missing-panel hidden\"></div>\n<div id=\"missinglist\" class=\"missing-list\"></div>\n<div id=\"feedbackmetrics\" class=\"feedback-metrics\"></div>\n<div class=\"preview hidden\" id=\"preview\"><img alt=\"Uploaded game screenshot\" id=\"previewimg\"><div class=\"preview-overlay\" id=\"overlay\"></div></div>\n<div class=\"cards\" id=\"cards\"></div>\n</section>\n<footer>The browser converts your screenshot to a JPEG under 1 MB, then Cloudflare restores PNG pixels for v4 localization and convolution matching. Powered by Bazaar's existing Cloudflare Worker, R2 corpus and recognition queue. This is experimental vision retrieval, not guaranteed identification. Private access is required for uploads and results.</footer>\n</main>\n<script>\n(function(){\n\"use strict\";\nvar $=function(id){return document.getElementById(id)};\nvar key=\"\",file=null,url=null,sha=\"\",data=null,pollTimer=null,pollCount=0,lastRefine=0,activeRegion=\"\",feedbackState=null,feedbackBusy=false,feedbackPendingCount=0,feedbackQueued=Promise.resolve(),feedbackPendingRegions=new Map(),feedbackLastSaveError=\"\",catalogue=null,cataloguePromise=null,drawingMissing=false,drawStart=null,draftBox=null;\nfunction log(s,err){$(\"notice\").textContent=s;$(\"notice\").className=err?\"error\":\"\"}\nfunction auth(){return key?{\"Authorization\":\"Bearer \"+key}:{}}\nfunction setKey(k){key=(k||\"\").trim();if(key){sessionStorage.setItem(\"bazaar_lab_key\",key);$(\"access\").classList.add(\"hidden\");log(\"Access enabled. Select a screenshot.\");}else{$(\"access\").classList.remove(\"hidden\");log(\"Enter the private access key to use this uploader.\",true)}}\nvar hashkey=new URLSearchParams(location.hash.replace(/^#/,\"\")).get(\"key\");\nif(hashkey){setKey(hashkey);history.replaceState(null,\"\",location.pathname)}else{setKey(sessionStorage.getItem(\"bazaar_lab_key\")||\"\")}\n$(\"savekey\").onclick=function(){setKey($(\"secret\").value)};\nfunction resetDisplay(){data=null;feedbackState=null;feedbackLastSaveError=\"\";feedbackPendingRegions.clear();drawingMissing=false;draftBox=null;sha=\"\";activeRegion=\"\";$(\"results\").classList.add(\"hidden\");$(\"cards\").replaceChildren();$(\"overlay\").replaceChildren();$(\"missingpanel\").classList.add(\"hidden\");$(\"missingguide\").classList.add(\"hidden\");$(\"missinglist\").replaceChildren();$(\"feedbackmetrics\").textContent=\"\";$(\"feedbacksummary\").textContent=\"Feedback not loaded.\";$(\"sha\").textContent=\"—\";$(\"regioncount\").textContent=\"—\";$(\"multicount\").textContent=\"—\";$(\"phase\").textContent=\"Ready for an image\";$(\"phasepill\").textContent=\"Idle\";$(\"phasepill\").className=\"pill\";$(\"progress\").style.width=\"0%\";steps(0)}\nfunction steps(n){[\"upload\",\"localize\",\"rank\",\"refine\"].forEach(function(s,i){$(\"step-\"+s).className=\"step\"+(i<n?\" done\":i===n?\" active\":\"\")})}\nconst MAX_UPLOAD_BYTES=1000000,JPEG_TARGET_BYTES=970000,MAX_DECODED_PIXELS=12000000;\nfunction mb(n){return (n/1000000).toFixed(2)+\" MB\"}\nasync function sourceImage(f){\n if(typeof createImageBitmap===\"function\"){try{return await createImageBitmap(f,{imageOrientation:\"from-image\"})}catch(e){}}\n var u=URL.createObjectURL(f);try{return await new Promise(function(resolve,reject){var im=new Image();im.onload=function(){resolve(im)};im.onerror=function(){reject(new Error(\"This browser cannot decode the selected image. Try PNG, JPG or WebP.\"))};im.src=u})}finally{setTimeout(function(){URL.revokeObjectURL(u)},5000)}\n}\nfunction canvasJpeg(canvas,quality){return new Promise(function(resolve,reject){canvas.toBlob(function(blob){if(!blob||blob.type!==\"image/jpeg\")reject(new Error(\"Your browser could not encode this image as JPEG.\"));else resolve(blob)},\"image/jpeg\",quality)})}\nasync function compressToJpeg(f){\n var picture=await sourceImage(f);\n try{\n  var sw=picture.width||picture.naturalWidth,sh=picture.height||picture.naturalHeight;\n  if(!Number.isFinite(sw)||!Number.isFinite(sh)||sw<64||sh<64)throw new Error(\"The screenshot image is too small or invalid.\");\n  var scale=Math.min(1,Math.sqrt(MAX_DECODED_PIXELS/(sw*sh)),10000/sw,10000/sh);\n  var w=Math.max(64,Math.floor(sw*scale)),h=Math.max(64,Math.floor(sh*scale));\n  var canvas=document.createElement(\"canvas\"),ctx=canvas.getContext(\"2d\",{alpha:false});\n  if(!ctx)throw new Error(\"Image conversion requires a browser with Canvas support.\");\n  for(var attempt=0;attempt<13;attempt++){\n   canvas.width=w;canvas.height=h;\n   ctx.fillStyle=\"#ffffff\";ctx.fillRect(0,0,w,h);ctx.drawImage(picture,0,0,w,h);\n   var lo=0.28,hi=0.95,chosen=null;\n   for(var n=0;n<9;n++){\n    var quality=n===0?0.85:(lo+hi)/2;\n    var blob=await canvasJpeg(canvas,quality);\n    if(blob.size<=JPEG_TARGET_BYTES){chosen={blob:blob,quality:quality};lo=quality}\n    else hi=quality;\n   }\n   if(chosen&&chosen.blob.size<=MAX_UPLOAD_BYTES)return {blob:chosen.blob,width:w,height:h,quality:chosen.quality,original_bytes:f.size};\n   if(w<64||h<64)break;\n   w=Math.max(64,Math.floor(w*0.78));h=Math.max(64,Math.floor(h*0.78));\n  }\n  throw new Error(\"Could not compress this image below 1 MB. Try a smaller image.\");\n }finally{if(typeof picture.close===\"function\")picture.close()}\n}\nfunction select(f){if(!f)return;\n if(!f.type.startsWith(\"image/\")&&!/\\.(png|jpe?g|webp|avif|heic|heif|gif|bmp)$/i.test(f.name)){log(\"Choose a supported image file.\",true);return}\n file=f;if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(f);$(\"previewimg\").src=url;\n $(\"filename\").textContent=f.name;$(\"filesize\").textContent=mb(f.size)+\" source\";\n $(\"submit\").disabled=!key;resetDisplay();log(\"Ready to convert \"+f.name+\" to JPEG, then upload at most 1 MB.\");\n}\n$(\"file\").onchange=function(e){select(e.target.files&&e.target.files[0])};\nvar drop=$(\"drop\");\n[\"dragenter\",\"dragover\"].forEach(function(t){drop.addEventListener(t,function(e){e.preventDefault();drop.classList.add(\"drag\")})});\n[\"dragleave\",\"drop\"].forEach(function(t){drop.addEventListener(t,function(e){e.preventDefault();drop.classList.remove(\"drag\")})});\ndrop.addEventListener(\"drop\",function(e){select(e.dataTransfer.files&&e.dataTransfer.files[0])});\n$(\"recent\").onclick=async function(){\n try{\n  if(!key)throw new Error(\"Unlock the site first.\");\n  if(pollTimer)clearTimeout(pollTimer);pollTimer=null;pollCount=0;lastRefine=0;\n  var response=await api(\"/api/recent\");\n  if(!response.runs||!response.runs.length)throw new Error(\"No recent uploaded screenshot was found.\");\n  var run=response.runs[0];\n  if(url)URL.revokeObjectURL(url);url=null;file=null;$(\"file\").value=\"\";$(\"previewimg\").removeAttribute(\"src\");$(\"filename\").textContent=\"Most recent upload\";\n  $(\"filesize\").textContent=(run.width||\"?\")+\" × \"+(run.height||\"?\");\n  resetDisplay();sha=run.sha256;$(\"sha\").textContent=sha.slice(0,12)+\"…\"+sha.slice(-7);\n  if(run.source_jpeg_sha256){var pic=await fetch(\"/api/preview?jpeg=\"+encodeURIComponent(run.source_jpeg_sha256),{headers:auth(),cache:\"no-store\"});if(pic.ok){url=URL.createObjectURL(await pic.blob());$(\"previewimg\").src=url}}\n  log(\"Loaded your latest screenshot. Reading v6 crop-aware convolution results.\");\n  poll();\n }catch(e){log(\"Unable to open previous run: \"+e.message,true)}\n};\n$(\"clear\").onclick=function(){if(pollTimer)clearTimeout(pollTimer);pollTimer=null;file=null;if(url)URL.revokeObjectURL(url);url=null;$(\"file\").value=\"\";$(\"filename\").textContent=\"No image selected\";$(\"filesize\").textContent=\"\";$(\"submit\").disabled=true;resetDisplay();log(\"Select a screenshot to start.\")};\nasync function api(path,options){var r=await fetch(path,Object.assign({headers:auth(),cache:\"no-store\"},options||{}));var j=await r.json().catch(function(){return {error:\"Unexpected server response\"}});if(!r.ok)throw new Error(j.error||(\"HTTP \"+r.status));return j}\nfunction pretty(id){return (id||\"unknown\").replace(/^bazaar:item:/,\"\").split(\"-\").map(function(w){return w===\"ylw\"?\"YLW\":w.charAt(0).toUpperCase()+w.slice(1)}).join(\" \")}\nfunction showPhase(name,pill,progress,n){$(\"phase\").textContent=name;$(\"phasepill\").textContent=pill;$(\"phasepill\").className=\"pill\"+(pill===\"Complete\"?\" good\":\"\");$(\"progress\").style.width=String(progress)+\"%\";steps(n)}\nfunction rowSort(a,b){return (a.bbox.y-b.bbox.y)||a.bbox.x-b.bbox.x}\n\n// Human feedback is stored by Cloudflare R2, never inserted into recognition requests.\nfunction feedbackLabel(id){return catalogue?.find(x=>x.id===id)?.label||pretty(id)}\nasync function loadCatalogue(){\n if(catalogue)return catalogue;\n if(!cataloguePromise)cataloguePromise=api(\"/api/catalog\").then(x=>(catalogue=x.items||[])).catch(e=>{cataloguePromise=null;throw e});\n return cataloguePromise;\n}\nasync function loadFeedback(){\n if(!sha||!key||!data||data.phase!==\"complete\"||feedbackPendingCount)return;\n const expectedSha=sha;\n try{\n  const fresh=await api(\"/api/feedback?sha=\"+encodeURIComponent(expectedSha));\n  if(sha!==expectedSha||feedbackPendingCount)return;\n  feedbackState=fresh;refreshFeedbackLabels();\n }catch(e){log(\"Feedback could not be loaded: \"+e.message,true)}\n}\nfunction feedbackRegionStatus(annotation,regionId){\n if(!annotation)return {text:\"Not reviewed\",className:\"feedback-status\"};\n const base=annotation.verdict===\"correct\"?\"✓ Confirmed correct\":annotation.verdict===\"incorrect\"?\"✎ Correct identity: \"+pretty(annotation.actual_canonical_id):\"× Not a playable card\";\n const pending=(feedbackPendingRegions.get(regionId)||0)>0;\n return {text:base+(pending?\" · Saving…\":\"\"),className:\"feedback-status \"+annotation.verdict+(pending?\" pending\":\"\")};\n}\nfunction refreshFeedbackLabels(){\n document.querySelectorAll(\"#cards .card\").forEach(card=>{\n  const badge=card.querySelector(\".feedback-status\");\n  if(!badge)return;\n  const status=feedbackRegionStatus(feedbackState?.annotations?.[card.dataset.id],card.dataset.id);\n  badge.className=status.className;badge.textContent=status.text;\n });\n document.querySelectorAll(\"#overlay .outline.missing\").forEach(o=>o.remove());\n if(data&&feedbackState?.missing)drawMissingOverlay();\n updateFeedbackSummary();\n}\nfunction optimisticFeedback(annotations){\n if(!feedbackState)feedbackState={annotations:{},missing:[],coverage_confirmed:false,evaluation:null};\n if(!feedbackState.annotations)feedbackState.annotations={};\n if(!feedbackState.missing)feedbackState.missing=[];\n for(const a of annotations){\n  if(a.type===\"region\"){\n   const row=data.regions.find(r=>r.id===a.region_id);\n   if(!row)continue;\n   const rank=row.fusion?.length?row.fusion:row.top16||[];\n   const actual=a.verdict===\"correct\"?rank[0]?.canonical_entity_id||null:a.verdict===\"incorrect\"?a.actual_canonical_id:null;\n   feedbackState.annotations[a.region_id]={verdict:a.verdict,actual_canonical_id:actual,client_optimistic:true};\n   feedbackPendingRegions.set(a.region_id,(feedbackPendingRegions.get(a.region_id)||0)+1);\n  }else if(a.type===\"coverage\"){feedbackState.coverage_confirmed=a.complete}\n  else if(a.type===\"missing\"){\n   if(a.action===\"remove\")feedbackState.missing=feedbackState.missing.filter(v=>v.manual_id!==a.manual_id);\n   else feedbackState.missing.push({manual_id:\"pending-\"+Math.random().toString(36).slice(2),bbox:{...a.bbox},actual_canonical_id:a.actual_canonical_id||null});\n  }\n }\n}\nfunction quickFeedbackCounts(){\n const rows=data?.regions||[],annotations=feedbackState?.annotations||{},missing=feedbackState?.missing||[];\n const counts={detected_regions:rows.length,reviewed_detected:0,correct_top1:0,wrong_top1:0,false_positive_boxes:0,manual_missed_cards:missing.length,true_detected_reviews:0,truth_in_top3:0};\n for(const row of rows){\n  const a=annotations[row.id];if(!a)continue;\n  counts.reviewed_detected++;\n  if(a.verdict===\"not_card\"){counts.false_positive_boxes++;continue}\n  counts.true_detected_reviews++;\n  const rank=row.fusion?.length?row.fusion:row.top16||[];\n  if(rank[0]?.canonical_entity_id===a.actual_canonical_id)counts.correct_top1++;else counts.wrong_top1++;\n  if(rank.slice(0,3).some(x=>x.canonical_entity_id===a.actual_canonical_id))counts.truth_in_top3++;\n }\n return counts;\n}\n// Optimistic response is synchronous, but the R2 event must finish saving.\n// Serialize requests to retain human correction order. Never re-render another open editor on network completion.\nfunction saveFeedback(annotations){\n if(!sha||!data||data.phase!==\"complete\")return;\n const targetSha=sha,body=annotations.map(a=>({...a,...(a.bbox?{bbox:{...a.bbox}}:{})}));\n feedbackPendingCount++;feedbackLastSaveError=\"\";\n optimisticFeedback(body);draftBox=null;$(\"missingpanel\").classList.add(\"hidden\");\n render(data); // immediate visual result before the first network await\n feedbackQueued=feedbackQueued.catch(()=>{}).then(async()=>{\n  try{\n   const result=await api(\"/api/feedback\",{method:\"POST\",headers:Object.assign({\"Content-Type\":\"application/json\"},auth()),body:JSON.stringify({sha256:targetSha,annotations:body})});\n   if(!result?.ok||result.saved_events!==body.length)throw Error(\"The server did not confirm all annotations.\");\n   if(sha===targetSha)log(\"Saved \"+body.length+\" annotation\"+(body.length===1?\"\":\"s\")+\" to Cloudflare R2.\");\n  }catch(e){\n   feedbackLastSaveError=e.message;\n   if(sha===targetSha)log(\"Feedback save failed: \"+e.message+\". The unsaved label will be rechecked.\",true);\n  }finally{\n   feedbackPendingCount=Math.max(0,feedbackPendingCount-1);\n   for(const a of body)if(a.type===\"region\"){\n     const n=Math.max(0,(feedbackPendingRegions.get(a.region_id)||1)-1);\n     if(n)feedbackPendingRegions.set(a.region_id,n);else feedbackPendingRegions.delete(a.region_id);\n   }\n   if(sha===targetSha){\n     refreshFeedbackLabels();\n     if(!feedbackPendingCount){\n       try{await loadFeedback()}catch(_){}\n       if(feedbackLastSaveError)log(\"Some feedback could not be saved. Review the labels and retry.\",true);\n     }\n   }\n  }\n });\n}\nfunction makeFeedbackButton(text,cls,handler){\n const b=document.createElement(\"button\");b.type=\"button\";b.className=cls;b.textContent=text;\n b.onclick=function(e){e.preventDefault();e.stopPropagation();handler()};return b;\n}\nfunction normalizeItemName(text){\n return String(text||\"\").toLowerCase().normalize(\"NFKC\").replace(/[‐‑‒–—]/g,\"-\").replace(/[^a-z0-9]+/g,\" \").trim().replace(/\\s+/g,\" \");\n}\nfunction picker(parent,onChoose,onSubmit){\n const label=document.createElement(\"label\");label.textContent=\"Type a card name or choose a suggestion\";parent.append(label);\n const input=document.createElement(\"input\");input.className=\"feedback-input\";input.placeholder=\"e.g. Signet Ring\";input.autocomplete=\"off\";input.spellcheck=false;parent.append(input);\n const options=document.createElement(\"div\");options.className=\"feedback-suggestions\";parent.append(options);\n const info=document.createElement(\"p\");info.className=\"feedback-help\";info.textContent=\"Enter the full name, then press Enter or Save. Spaces work normally.\";parent.append(info);\n let chosen=null;\n function select(item){\n   chosen=item;input.value=item.label;options.replaceChildren();onChoose(chosen);\n   info.textContent=\"Selected: \"+item.label+\" · ready to save\";\n }\n function show(){\n   options.replaceChildren();\n   const text=normalizeItemName(input.value);\n   chosen=null;\n   if(!catalogue||!text){onChoose(null);return}\n   const exact=catalogue.find(x=>normalizeItemName(x.label)===text||normalizeItemName(x.id.replace(/^bazaar:item:/,\"\"))===text);\n   if(exact){chosen=exact;onChoose(exact);info.textContent=\"Exact card matched · press Enter or Save\";return}\n   onChoose(null);info.textContent=\"Select the matching result to save its canonical identity.\";\n   const results=catalogue.filter(x=>normalizeItemName(x.label).includes(text)||normalizeItemName(x.id).includes(text)).slice(0,8);\n   for(const item of results){\n     const b=document.createElement(\"button\");b.type=\"button\";b.className=\"candidate-option\";\n     const title=document.createElement(\"span\");title.textContent=item.label;\n     const id=document.createElement(\"small\");id.textContent=item.id;b.append(title,id);\n     b.onclick=e=>{e.preventDefault();e.stopPropagation();select(item)};options.append(b);\n   }\n }\n input.addEventListener(\"input\",show);\n input.addEventListener(\"keydown\",e=>{\n   e.stopPropagation(); // the parent card is a keyboard-activated button\n   if(e.key!==\"Enter\")return; e.preventDefault();\n   if(chosen){if(onSubmit)onSubmit(chosen);return}\n   const first=options.querySelector(\".candidate-option\");\n   if(first){first.click();if(onSubmit&&chosen)onSubmit(chosen)}\n });\n loadCatalogue().then(show).catch(e=>{info.textContent=\"Catalogue unavailable: \"+e.message});\n return {input,getSelected:()=>chosen};\n}\nfunction correctionEditor(item,card){\n document.querySelectorAll(\".feedback-correction\").forEach(x=>x.remove());\n const box=document.createElement(\"div\");box.className=\"feedback-correction\";\n box.onclick=e=>e.stopPropagation();box.onkeydown=e=>e.stopPropagation();\n let save;\n function submit(selected){\n   if(!selected)return;\n   const current=data?.regions?.find(x=>x.id===item.id);\n   const prediction=(current?.fusion?.length?current.fusion:current?.top16||[])[0]?.canonical_entity_id;\n   if(selected.id===prediction){\n     saveFeedback([{type:\"region\",region_id:item.id,verdict:\"correct\"}]);return;\n   }\n   saveFeedback([{type:\"region\",region_id:item.id,verdict:\"incorrect\",actual_canonical_id:selected.id}]);\n }\n const p=picker(box,chosen=>{if(save)save.disabled=!chosen},submit);\n save=makeFeedbackButton(\"Save corrected identity\",\"wrong\",()=>submit(p.getSelected()));\n save.disabled=true;\n const row=document.createElement(\"div\");row.className=\"feedback-actions\";row.append(save);\n row.append(makeFeedbackButton(\"Cancel\",\"\",()=>box.remove()));box.append(row);\n card.append(box);p.input.focus();\n}\nfunction drawMissingOverlay(){\n if(!data||!feedbackState?.missing)return;\n const W=data.width,H=data.height;\n for(const item of feedbackState.missing){\n   const o=document.createElement(\"div\");o.className=\"outline missing\";o.dataset.number=\"!\";\n   o.style.left=item.bbox.x/W*100+\"%\";o.style.top=item.bbox.y/H*100+\"%\";\n   o.style.width=item.bbox.width/W*100+\"%\";o.style.height=item.bbox.height/H*100+\"%\";\n   o.title=\"User-marked missed card: \"+(item.actual_canonical_id?pretty(item.actual_canonical_id):\"Unidentified\");\n   $(\"overlay\").append(o);\n }\n}\nfunction updateFeedbackSummary(){\n const el=$(\"feedbacksummary\");if(!el)return;\n const ev=feedbackState?.evaluation,counts=data?quickFeedbackCounts():null;\n const coverage=feedbackState?.coverage_confirmed===true;\n const fullyReviewed=counts?.reviewed_detected===counts?.detected_regions;\n const truthTotal=(counts?.true_detected_reviews||0)+(counts?.manual_missed_cards||0);\n const metrics={reviewed_top1_accuracy:counts?.true_detected_reviews?counts.correct_top1/counts.true_detected_reviews:null,localization_recall:coverage&&fullyReviewed&&truthTotal?counts.true_detected_reviews/truthTotal:null,evaluation_complete:coverage&&fullyReviewed&&!(feedbackState?.missing||[]).some(x=>!x.actual_canonical_id)};\n if(!counts){el.textContent=\"Review predictions: Correct / Incorrect / Not a card. Every response becomes a permanent evaluation fixture.\";return}\n let s=counts.reviewed_detected+\" / \"+counts.detected_regions+\" detected regions reviewed · \"+\n counts.correct_top1+\" correct · \"+counts.wrong_top1+\" incorrect · \"+\n counts.false_positive_boxes+\" not cards · \"+counts.manual_missed_cards+\" missed\";\n if(coverage)s+=\" · Full card coverage reviewed\";\n if(feedbackPendingCount)s+=\" · Saving \"+feedbackPendingCount+\"…\";\n el.textContent=s;\n const p=$(\"feedbackmetrics\");p.textContent=\"Evaluation: \"+\n (metrics.reviewed_top1_accuracy===null?\"No verified card identities yet\":(100*metrics.reviewed_top1_accuracy).toFixed(1)+\"% top-1 on reviewed real cards\")+\n (metrics.localization_recall===null?\" · Localization recall not yet confirmed\":\" · Localization recall \"+(100*metrics.localization_recall).toFixed(1)+\"%\")+\n \" · \"+(metrics.evaluation_complete?\"All regions and card locations reviewed\":\"Partial annotations; not an overall accuracy claim\")+\".\";\n $(\"coverage\").classList.toggle(\"coverage-done\",coverage);\n $(\"coverage\").textContent=coverage?\"Card locations reviewed ✓\":\"All card locations reviewed\";\n $(\"confirmall\").disabled=!data||data.phase!==\"complete\"||counts.reviewed_detected===counts.detected_regions;\n const list=$(\"missinglist\");list.replaceChildren();\n for(const m of feedbackState?.missing||[]){\n   const entry=document.createElement(\"div\");entry.className=\"missing-entry\";\n   const title=document.createElement(\"span\");title.textContent=\"Missed: \"+(m.actual_canonical_id?pretty(m.actual_canonical_id):\"Unidentified card\");\n   const remove=makeFeedbackButton(\"Remove\",\"feedback-remove\",()=>saveFeedback([{type:\"missing\",action:\"remove\",manual_id:m.manual_id}]));\n   entry.append(title,remove);list.append(entry);\n }\n}\nfunction addFeedbackToCard(item,card){\n const annotation=feedbackState?.annotations?.[item.id];\n const label=document.createElement(\"div\");\n const feedbackDisplay=feedbackRegionStatus(annotation,item.id);\n label.className=feedbackDisplay.className;label.textContent=feedbackDisplay.text;\n card.append(label);\n if(data?.phase!==\"complete\")return;\n const buttons=document.createElement(\"div\");buttons.className=\"feedback-actions\";\n buttons.append(makeFeedbackButton(\"✓ Correct\",\"correct\",()=>saveFeedback([{type:\"region\",region_id:item.id,verdict:\"correct\"}])));\n buttons.append(makeFeedbackButton(\"✎ Incorrect\",\"wrong\",()=>correctionEditor(item,card)));\n buttons.append(makeFeedbackButton(\"× Not a card\",\"not-card\",()=>saveFeedback([{type:\"region\",region_id:item.id,verdict:\"not_card\"}])));\n card.append(buttons);\n}\nfunction saveManualPanel(){\n const box=$(\"missingpanel\");box.replaceChildren();box.classList.remove(\"hidden\");\n const heading=document.createElement(\"p\");heading.textContent=\"Missed card box: \"+draftBox.width+\" × \"+draftBox.height+\" px\";box.append(heading);\n let selected=null;\n const pick=picker(box,choice=>{selected=choice});\n const info=document.createElement(\"p\");info.className=\"feedback-help\";info.textContent=\"Choose a canonical card if you know it. Otherwise save it as an unidentified missed card for follow-up.\";\n box.append(info);\n const buttons=document.createElement(\"div\");buttons.className=\"feedback-actions\";\n buttons.append(makeFeedbackButton(\"Save missed card\",\"wrong\",()=>saveFeedback([{type:\"missing\",action:\"add\",bbox:draftBox,actual_canonical_id:selected?.id||null}])));\n buttons.append(makeFeedbackButton(\"Cancel\",\"\",()=>{draftBox=null;box.classList.add(\"hidden\");render(data)}));\n box.append(buttons);pick.input.focus();\n}\nfunction enableMissingDraw(){\n if(!data||data.phase!==\"complete\"){log(\"Wait for completed recognition before marking missing cards.\",true);return}\n if(!$(\"previewimg\").naturalWidth){log(\"The screenshot preview is unavailable.\",true);return}\n drawingMissing=!drawingMissing;$(\"overlay\").classList.toggle(\"draw-mode\",drawingMissing);\n $(\"missingguide\").classList.toggle(\"hidden\",!drawingMissing);\n $(\"markmissing\").textContent=drawingMissing?\"Cancel drawing\":\"Mark a missed card\";\n}\nfunction mousePos(e,rect){\n return {x:Math.max(0,Math.min(rect.width,e.clientX-rect.left)),y:Math.max(0,Math.min(rect.height,e.clientY-rect.top))};\n}\n$(\"overlay\").addEventListener(\"pointerdown\",function(e){\n if(!drawingMissing||!data)return;\n e.preventDefault();const rect=this.getBoundingClientRect();drawStart=mousePos(e,rect);\n try{this.setPointerCapture(e.pointerId)}catch(_){}\n});\n$(\"overlay\").addEventListener(\"pointerup\",function(e){\n if(!drawingMissing||!drawStart||!data)return;\n e.preventDefault();\n const rect=this.getBoundingClientRect(),pos=mousePos(e,rect),sx=data.width/rect.width,sy=data.height/rect.height;\n const x=Math.round(Math.min(drawStart.x,pos.x)*sx),y=Math.round(Math.min(drawStart.y,pos.y)*sy);\n const width=Math.max(0,Math.round(Math.abs(drawStart.x-pos.x)*sx)),height=Math.max(0,Math.round(Math.abs(drawStart.y-pos.y)*sy));\n drawStart=null;enableMissingDraw();\n if(width<14||height<14){log(\"Draw a larger rectangle around the missed card.\",true);return}\n draftBox={x,y,width:Math.min(width,data.width-x),height:Math.min(height,data.height-y)};\n render(data);saveManualPanel();\n});\n$(\"confirmall\").onclick=function(){\n if(!data||data.phase!==\"complete\"||feedbackBusy)return;\n const unreviewed=data.regions.filter(x=>!feedbackState?.annotations?.[x.id]);\n if(!unreviewed.length){log(\"Every detected region has already been reviewed.\");return}\n if(!confirm(\"Confirm that all \"+unreviewed.length+\" unreviewed detected regions are correctly identified? This does not claim there are no missing cards.\"))return;\n saveFeedback(unreviewed.map(x=>({type:\"region\",region_id:x.id,verdict:\"correct\"})));\n};\n$(\"markmissing\").onclick=enableMissingDraw;\n$(\"coverage\").onclick=function(){\n if(feedbackBusy||!data||data.phase!==\"complete\")return;\n const active=feedbackState?.coverage_confirmed;\n if(!active&&!confirm(\"Have you checked the entire screenshot and marked every missed card? This confirms card-location review, separately from identity accuracy.\"))return;\n saveFeedback([{type:\"coverage\",complete:!active}]);\n};\n\nfunction render(r){\ndata=r;var rows=(r.regions||[]).slice().sort(rowSort);\nif(!rows.length)return;\n$(\"results\").classList.remove(\"hidden\");$(\"preview\").classList.toggle(\"hidden\",!url);\n$(\"resultlabel\").textContent=rows.length+\" regions · \"+(r.multiscale_count||0)+\" refined\"+(r.provisional_single_card_crop?\" · Provisional single-card crop — verify identity\":\"\");\n$(\"cards\").replaceChildren();$(\"overlay\").replaceChildren();\nrows.forEach(function(item,idx){\n var rank=item.fusion&&item.fusion.length?item.fusion:item.top16||[];\n var card=document.createElement(\"div\");card.className=\"card\";card.tabIndex=0;card.setAttribute(\"role\",\"button\");\n var eyebrow=document.createElement(\"div\");eyebrow.className=\"eyebrow\";eyebrow.textContent=\"Region \"+String(idx+1).padStart(2,\"0\")+\" · \"+(item.fusion&&item.fusion.length?\"16+32px\":\"16px\")+(item.localization_source===\"recovered_repeated_three_slot_frame_v4\"?\" · recovered wide frame\":item.localization_source===\"provisional_single_card_crop_v61\"?\" · provisional single-card crop\":\"\");\n var top=document.createElement(\"div\");top.className=\"top\";var bold=document.createElement(\"strong\");bold.textContent=rank.length?pretty(rank[0].canonical_entity_id):\"Pending\";var score=document.createElement(\"span\");score.className=\"score\";score.textContent=rank.length?Number(rank[0].score).toFixed(3):\"—\";top.append(bold,score);\n var alt=document.createElement(\"div\");alt.className=\"alternatives\";alt.textContent=rank.slice(1,3).map(function(v){return pretty(v.canonical_entity_id)+\" · \"+Number(v.score).toFixed(3)}).join(\"   /   \")||\"More candidates pending\";card.append(eyebrow,top,alt);\n addFeedbackToCard(item,card);\n card.onclick=function(){activeRegion=item.id;focus()};card.onkeydown=function(e){if(e.target!==card)return;if(e.key===\"Enter\"||e.key===\" \"){e.preventDefault();card.click()}};card.dataset.id=item.id;$(\"cards\").append(card);\n var img=$(\"previewimg\");var W=r.width||img.naturalWidth||2048,H=r.height||img.naturalHeight||1200;\n var outline=document.createElement(\"div\");outline.className=\"outline\";outline.dataset.id=item.id;outline.dataset.number=String(idx+1).padStart(2,\"0\");\n outline.setAttribute(\"role\",\"button\");outline.setAttribute(\"tabindex\",\"0\");outline.setAttribute(\"aria-label\",\"Highlight detected region \"+(idx+1)+(rank.length?\": \"+pretty(rank[0].canonical_entity_id):\"\"));outline.title=\"Region \"+(idx+1)+(rank.length?\" · \"+pretty(rank[0].canonical_entity_id):\"\");\n outline.style.left=(item.bbox.x/W*100)+\"%\";outline.style.top=(item.bbox.y/H*100)+\"%\";outline.style.width=(item.bbox.width/W*100)+\"%\";outline.style.height=(item.bbox.height/H*100)+\"%\";\n outline.onclick=function(){activeRegion=item.id;focus()};outline.onkeydown=function(e){if(e.key===\"Enter\"||e.key===\" \"){e.preventDefault();outline.click()}};$(\"overlay\").append(outline);\n});\ndrawMissingOverlay();updateFeedbackSummary();\nfocus();\n}\nfunction focus(){document.querySelectorAll(\".card\").forEach(function(e){e.classList.toggle(\"selected\",e.dataset.id===activeRegion)});document.querySelectorAll(\".outline\").forEach(function(e){e.classList.toggle(\"focus\",e.dataset.id===activeRegion)})}\nasync function refine(){if(!sha||!key)return;var now=Date.now();if(now-lastRefine<45000)return;lastRefine=now;try{await api(\"/api/multiscale\",{method:\"POST\",headers:Object.assign({\"Content-Type\":\"application/json\"},auth()),body:JSON.stringify({sha256:sha})})}catch(e){log(\"Refinement: \"+e.message,true)}}\nasync function poll(){if(!sha)return;try{var r=await api(\"/api/status?sha=\"+encodeURIComponent(sha));$(\"regioncount\").textContent=String(r.region_count||0);$(\"multicount\").textContent=String(r.multiscale_count||0)+\" / \"+String(r.region_count||0);if(r.regions&&r.regions.length)render(r);\n if(r.phase===\"failed\"){showPhase(r.reason||\"Recognition failed\",\"Failed\",100,4);log(\"Recognition stopped: \"+(r.reason||r.error_code||\"Unknown processing error\"),true);$(\"submit\").disabled=false;if(pollTimer){clearTimeout(pollTimer);pollTimer=null;}return}\n if(r.phase===\"complete\"){showPhase(\"Full-catalogue recognition complete\",\"Complete\",100,4);log(\"All \"+r.region_count+\" regions ranked. Click a result to highlight the detected artwork. Confirm or correct each card to help improve the matcher.\");$(\"submit\").disabled=false;if(!feedbackState)await loadFeedback();return}\n if(r.phase===\"ranked\"){showPhase(\"Refining matches at 32px\",\"Refining\",75+Math.round(24*(r.multiscale_count||0)/Math.max(1,r.region_count)),3);await refine()}\n else if(r.phase===\"localizing\"){showPhase(\"Locating card boundaries\",\"Detecting\",35,1)}\n else if(r.phase===\"ranking\"){showPhase(\"Matching against item catalogue\",\"Ranking\",55,2)}\n else{showPhase(\"Queued for Cloudflare recognition\",\"Queued\",25,1)}\n pollCount++;pollTimer=setTimeout(poll,4000);\n }catch(e){pollCount++;log(\"Status check failed: \"+e.message,true);if(pollCount<100)pollTimer=setTimeout(poll,7000);else $(\"submit\").disabled=false}}\n$(\"submit\").onclick=async function(){\n if(!file||!key){log(\"Choose an image and enter your private access key.\",true);return}\n if(pollTimer)clearTimeout(pollTimer);pollTimer=null;pollCount=0;lastRefine=0;\n $(\"submit\").disabled=true;resetDisplay();showPhase(\"Compressing image to JPEG\",\"Compressing\",5,0);\n var selected=file;\n try{\n  var compressed=await compressToJpeg(selected);\n  if(selected!==file)return;\n  if(compressed.blob.type!==\"image/jpeg\"||compressed.blob.size>MAX_UPLOAD_BYTES)throw new Error(\"JPEG exceeded the 1 MB upload limit.\");\n  if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(compressed.blob);$(\"previewimg\").src=url;\n  $(\"filesize\").textContent=mb(selected.size)+\" → \"+mb(compressed.blob.size)+\" JPEG\";\n  showPhase(\"Uploading JPEG (under 1 MB)\",\"Uploading\",12,0);\n  log(\"Compressed \"+mb(selected.size)+\" to \"+mb(compressed.blob.size)+\" JPEG at \"+compressed.width+\" × \"+compressed.height+\". Uploading to Bazaar...\");\n  var r=await api(\"/api/upload\",{method:\"POST\",headers:Object.assign({\"Content-Type\":\"image/jpeg\"},auth()),body:compressed.blob});\n  sha=r.sha256;$(\"sha\").textContent=sha.slice(0,12)+\"…\"+sha.slice(-7);\n  showPhase(\"Screenshot converted for recognition\",\"Queued\",25,1);\n  log(\"Uploaded \"+mb(r.uploaded_bytes)+\" JPEG. Server prepared PNG pixels; Cloudflare recognition started.\");\n  poll();\n }catch(e){log(\"Conversion or upload failed: \"+e.message,true);showPhase(\"Upload unsuccessful\",\"Error\",0,0);$(\"phasepill\").className=\"pill bad\";$(\"submit\").disabled=false}\n};\n$(\"exportfeedback\").onclick=function(){\n if(!feedbackState?.evaluation){log(\"No saved feedback is available to export yet.\",true);return}\n const result={schema_version:1,kind:\"bazaar_exported_human_labeled_fixture_v1\",screenshot_sha256:sha,\n  recognition:data,annotations:feedbackState.annotations,missing:feedbackState.missing,\n  coverage_confirmed:feedbackState.coverage_confirmed,evaluation:feedbackState.evaluation,\n  source:\"authenticated_bazaar_screenshot_lab\",note:\"Only human-reviewed regions have ground-truth labels. All other predictions remain unverified.\"};\n const blob=new Blob([JSON.stringify(result,null,2)],{type:\"application/json\"}),u=URL.createObjectURL(blob),a=document.createElement(\"a\");\n a.href=u;a.download=\"bazaar-labeled-\"+sha.slice(0,12)+\".json\";a.click();setTimeout(()=>URL.revokeObjectURL(u),4000);\n};\n$(\"export\").onclick=function(){if(!data)return;var blob=new Blob([JSON.stringify(data,null,2)],{type:\"application/json\"});var u=URL.createObjectURL(blob);var a=document.createElement(\"a\");a.href=u;a.download=\"bazaar-\"+(sha||\"results\")+\".json\";a.click();setTimeout(function(){URL.revokeObjectURL(u)},4000)};\n})();\n</script>\n</body>\n</html>";
const LIMIT_BYTES=1000000;
const TXT={"content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff","referrer-policy":"no-referrer"};
function send(v,status=200){return new Response(JSON.stringify(v),{status,headers:TXT})}
function err(message,status){return send({error:message},status)}
async function authorized(request,env){const h=String(request.headers.get("Authorization")||"");if(!env.ACCESS_HASH||!/^Bearer [a-f0-9]{64}$/.test(h))return false;const dig=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(h.slice(7)));const actual=Array.from(new Uint8Array(dig),v=>v.toString(16).padStart(2,"0")).join("");let diff=0;for(let i=0;i<actual.length;i++)diff|=actual.charCodeAt(i)^String(env.ACCESS_HASH).charCodeAt(i);return diff===0}
function idok(s){return /^[a-f0-9]{64}$/.test(s||"")}
function singleCropDimensions(w,h){
 return Number.isInteger(w)&&Number.isInteger(h)&&w>=160&&w<=720&&h>=260&&h<=1200&&(w/h)>=.42&&(w/h)<=.78;
}
function modeMarkerKey(sha){return "perception/singlecrop-routing-v61/"+sha+".json"}
async function resolveRecognitionMode(env,sha){
 const marker=await readJSON(env.BENCHMARK_R2,modeMarkerKey(sha));
 return marker?.mode==="singlecrop-v61"?"singlecrop-v61":"v6";
}
function objBase(sha,mode="v6"){return (mode==="singlecrop-v61"?"debug/region-fullcatalog-singlecrop-v61/":"debug/region-fullcatalog-coarse-v6/")+sha+"/"}
function msBase(sha,mode="v6"){return (mode==="singlecrop-v61"?"debug/region-multiscale-singlecrop-v61/":"debug/region-multiscale-coarse-v6/")+sha+"/"}
function localizationBase(sha,mode="v6"){return (mode==="singlecrop-v61"?"debug/region-hypotheses-singlecrop-v61/":"debug/region-hypotheses-coarse-v6/")+sha+"/"}
async function readJSON(bucket,key){const v=await bucket.get(key);if(!v)return null;try{return await v.json()}catch{return null}}
function rank(x){return (Array.isArray(x)?x:[]).slice(0,3).map(v=>({canonical_entity_id:v.canonical_entity_id,score:v.score,canonical_visual_asset:v.canonical_visual_asset||null}))}
async function sha256Hex(buffer){const h=await crypto.subtle.digest("SHA-256",buffer);return Array.from(new Uint8Array(h),v=>v.toString(16).padStart(2,"0")).join("")}
async function upload(req,env){
 const len=Number(req.headers.get("content-length")||0);
 if(len>LIMIT_BYTES)return err("Uploaded JPEG must be 1 MB or smaller.",413);
 if(!String(req.headers.get("content-type")||"").toLowerCase().startsWith("image/jpeg"))return err("The website must convert images to JPEG before upload.",415);
 const bytes=await req.arrayBuffer();
 if(bytes.byteLength<64||bytes.byteLength>LIMIT_BYTES)return err("JPEG upload exceeds 1 MB or is invalid.",413);
 const b=new Uint8Array(bytes);
 if(b[0]!==255||b[1]!==216||b[2]!==255||b[b.length-2]!==255||b[b.length-1]!==217)return err("Invalid JPEG image data.",400);
 if(!env.IMAGES)return err("Server-side JPEG-to-PNG converter is unavailable.",503);
 const jpegSha=await sha256Hex(bytes);
 const imageKey="perception/upload-jpeg-v1/"+jpegSha+".jpg";
 const indexKey="perception/jpeg-to-png-v1/"+jpegSha+".json";
 let meta=await readJSON(env.BENCHMARK_R2,indexKey);
 let sha=meta?.png_sha256;
 let width=meta?.width,height=meta?.height,pngSize=meta?.png_bytes||0;
 if(!idok(sha)||!await env.BENCHMARK_R2.head("perception/inputs/"+sha+".png")){
  let output;
  try{const transformed=await env.IMAGES.input(new Blob([bytes],{type:"image/jpeg"}).stream()).output({format:"image/png"});output=await transformed.response().arrayBuffer()}
  catch(e){console.error("JPEG transform failed",String(e));return err("Cloudflare was unable to convert this JPEG for recognition.",422)}
  if(output.byteLength<33||output.byteLength>60000000)return err("Converted recognition PNG has an invalid size.",422);
  const png=new Uint8Array(output),signature=[137,80,78,71,13,10,26,10];
  if(signature.some((v,i)=>png[i]!==v)||String.fromCharCode(...png.slice(12,16))!=="IHDR")return err("Converter did not produce a valid PNG.",502);
  const view=new DataView(output);width=view.getUint32(16);height=view.getUint32(20);
  if(width<64||height<64||width>10000||height>10000||width*height>12500000)return err("Unsupported converted image dimensions.",422);
  sha=await sha256Hex(output);pngSize=output.byteLength;
  const pngKey="perception/inputs/"+sha+".png";
  if(!await env.BENCHMARK_R2.head(pngKey))await env.BENCHMARK_R2.put(pngKey,output,{httpMetadata:{contentType:"image/png"},customMetadata:{uploaded_by:"bazaar_screenshot_lab_jpeg_v2",source_jpeg_sha256:jpegSha}});
  await env.BENCHMARK_R2.put(indexKey,JSON.stringify({schema_version:1,source_jpeg_sha256:jpegSha,png_sha256:sha,width,height,uploaded_jpeg_bytes:bytes.byteLength,png_bytes:pngSize,created_at:new Date().toISOString()}),{httpMetadata:{contentType:"application/json"}});
 }
 if(!await env.BENCHMARK_R2.head(imageKey))await env.BENCHMARK_R2.put(imageKey,bytes,{httpMetadata:{contentType:"image/jpeg"},customMetadata:{recognition_png_sha256:sha}});
 const pngKey="perception/inputs/"+sha+".png";
 const mode=singleCropDimensions(width,height)?"singlecrop-v61":"v6";
 if(mode==="singlecrop-v61"){
   if(!env.SINGLE_CROP_QUEUE)return err("Single-card recognition queue unavailable.",503);
   await env.BENCHMARK_R2.put(modeMarkerKey(sha),JSON.stringify({schema_version:1,sha256:sha,mode,width,height,provisional:true,created_at:new Date().toISOString()}),{httpMetadata:{contentType:"application/json"}});
 }
 const base=objBase(sha,mode);
 const already=await env.BENCHMARK_R2.head(base+"result.json");
 const queue=mode==="singlecrop-v61"?env.SINGLE_CROP_QUEUE:env.REGION_QUEUE;
 if(!already)await queue.send({kind:"fullcatalog_start_v2",input_key:pngKey,output_key:base+"error-start.json"});
 return send({ok:true,sha256:sha,uploaded_jpeg_sha256:jpegSha,width,height,uploaded_bytes:bytes.byteLength,recognition_png_bytes:pngSize,input_key:pngKey,recognition:already?"already_ranked":"queued",recognition_mode:mode,server_side:true,uploaded_mime:"image/jpeg"});
}
async function preview(req,env){
 const jpegSha=new URL(req.url).searchParams.get("jpeg")||"";
 if(!idok(jpegSha))return err("Invalid source JPEG identifier.",400);
 const object=await env.BENCHMARK_R2.get("perception/upload-jpeg-v1/"+jpegSha+".jpg");
 if(!object)return err("Preview image unavailable.",404);
 return new Response(object.body,{headers:{"content-type":"image/jpeg","cache-control":"private, no-store","x-content-type-options":"nosniff","referrer-policy":"no-referrer","content-security-policy":"default-src 'none'"}});
}
async function recent(req,env){
 const listing=await env.BENCHMARK_R2.list({prefix:"perception/jpeg-to-png-v1/",limit:100});
 const candidates=(listing.objects||[]).sort((a,b)=>new Date(b.uploaded)-new Date(a.uploaded)).slice(0,10);
 const docs=await Promise.all(candidates.map(v=>readJSON(env.BENCHMARK_R2,v.key)));
 return send({runs:docs.filter(v=>v&&idok(v.png_sha256)).map(v=>({sha256:v.png_sha256,width:v.width,height:v.height,uploaded_jpeg_bytes:v.uploaded_jpeg_bytes,source_jpeg_sha256:v.source_jpeg_sha256,created_at:v.created_at})).slice(0,10)});
}
async function status(req,env){
 const sha=new URL(req.url).searchParams.get("sha")||"";
 if(!idok(sha))return err("A valid screenshot SHA-256 is required.",400);
 const mode=await resolveRecognitionMode(env,sha);
 const base=objBase(sha,mode);
 const output=await readJSON(env.BENCHMARK_R2,base+"result.json");
 const workflow=await readJSON(env.BENCHMARK_R2,base+"workflow-latest.json");
 const localized=await readJSON(env.BENCHMARK_R2,localizationBase(sha,mode)+"regions.json");
 const failure=output?null:await readJSON(env.BENCHMARK_R2,base+"error-start.json");
 const count=output?.region_count||workflow?.region_count||localized?.regions?.length||0;
 if(!output&&failure?.error){
   const code=String(failure.error||"").slice(0,160);
   const reason=code==="no_card_regions_detected"
     ?"No card regions detected in this image. Try a full game screenshot with visible item cards."
     :"Recognition stopped: "+code.replace(/_/g," ")+".";
   return send({sha256:sha,phase:"failed",reason,error_code:code,width:localized?.width||0,height:localized?.height||0,region_count:count,ranked_count:0,multiscale_count:0,regions:[],terminal:true,recognition_mode:mode});
 }
 if(!output)return send({sha256:sha,phase:!count?"queued":workflow?"ranking":"localizing",region_count:count,ranked_count:workflow?.completed_count||0,multiscale_count:0,regions:[],recognition_mode:mode});
 const regionIds=output.regions.map(r=>r.region_id);
 const found=await Promise.all(regionIds.map(id=>readJSON(env.BENCHMARK_R2,msBase(sha,mode)+id+".json")));
 const rows=output.regions.map((base,i)=>{
   const m=found[i];return {id:base.region_id,bbox:base.bbox,localization_source:localized?.regions?.find(x=>x.region_id===base.region_id)?.source||"ordinary",top16:rank(base.ranked_top),top32:m?rank(m.ranking?.res32):[],fusion:m?rank(m.ranking?.fusion):[],scored_16:base.compared,scored_32:m?.compared||0};
 });
 const done=found.filter(x=>x&&x.ranking?.fusion?.length).length;
 return send({sha256:sha,width:workflow?.width||localized?.width||0,height:workflow?.height||localized?.height||0,phase:done===regionIds.length?"complete":"ranked",recognition_mode:mode,provisional_single_card_crop:localized?.provisional_single_card_crop===true,region_count:regionIds.length,ranked_count:regionIds.length,multiscale_count:done,regions:rows,candidate_universe:output.candidate_universe,calibrated_probabilities:false,ground_truth_confirmed:false});
}
async function multiscale(req,env){
 const {sha256:sha}=await req.json().catch(()=>({}));
 if(!idok(sha))return err("Invalid SHA-256.",400);
 const mode=await resolveRecognitionMode(env,sha);
 const result=await readJSON(env.BENCHMARK_R2,objBase(sha,mode)+"result.json");
 if(!result||!Array.isArray(result.regions))return err("Initial item matching is still running.",409);
 if(result.regions.length>30)return err("Too many regions.",400);
 const markKey=msBase(sha,mode)+"ui-dispatch.json";
 const marker=await readJSON(env.BENCHMARK_R2,markKey);
 const now=Date.now();
 if(marker&&now-(marker.time||0)<45000)return send({ok:true,status:"already_queued",pending:marker.pending});
 const presence=await Promise.all(result.regions.map(r=>env.BENCHMARK_R2.head(msBase(sha,mode)+r.region_id+".json")));
 const missing=result.regions.filter((r,i)=>!presence[i]);
 const messages=missing.map(r=>({body:{kind:"multiscale_region_v1",input_key:"perception/inputs/"+sha+".png",region_id:r.region_id,output_key:msBase(sha,mode)+"error-"+r.region_id+".json"}}));
 const queue=mode==="singlecrop-v61"?env.SINGLE_CROP_QUEUE:env.REGION_QUEUE;
 if(!queue)return err("Recognition queue unavailable.",503);
 for(let i=0;i<messages.length;i+=10)await queue.sendBatch(messages.slice(i,i+10));
 await env.BENCHMARK_R2.put(markKey,JSON.stringify({time:now,pending:missing.length}),{httpMetadata:{contentType:"application/json"}});
 return send({ok:true,status:"queued",pending:missing.length});
}
// Bazaar human-feedback v1. Append-only R2 events + automatically rebuilt evaluation.
// Human labels are strictly excluded from the inference/matcher path.
const FEEDBACK_ROOT="annotations/feedback-v1/";
const FEEDBACK_ENGINE="bazaar-recognition-coarse-v6-20261204";
const FEEDBACK_CATALOG="catalogue/canonical-entity-types-v1.json";
const FEEDBACK_MAX_BATCH=40;
// Immutable recognition artifacts and canonical IDs can be reused across feedback requests.
// Keep bounded per-isolate caches, never cache mutable human labels/evaluations.
const FEEDBACK_RUN_CACHE=new Map();
let FEEDBACK_CATALOG_CACHE=null;

const FEEDBACK_ID=/^bazaar:item:[a-z0-9][a-z0-9-]*$/;
function feedbackPretty(id){return String(id||"").replace(/^bazaar:item:/,"").split("-").map(x=>x.charAt(0).toUpperCase()+x.slice(1)).join(" ")}
function feedbackBox(x,width,height){
 if(!x||!Number.isFinite(width)||!Number.isFinite(height))return null;
 const vals=["x","y","width","height"].map(k=>Number(x[k]));
 if(!vals.every(Number.isInteger))return null;
 const [px,py,w,h]=vals;
 if(px<0||py<0||w<14||h<14||px+w>width+1||py+h>height+1)return null;
 return {x:px,y:py,width:w,height:h};
}
async function feedbackCatalog(env){
 if(FEEDBACK_CATALOG_CACHE)return FEEDBACK_CATALOG_CACHE;
 FEEDBACK_CATALOG_CACHE=(async()=>{
   const doc=await readJSON(env.BENCHMARK_R2,FEEDBACK_CATALOG);
   if(!doc?.records)throw new Error("Canonical catalogue unavailable");
   const items=doc.records.filter(x=>x.entity_type==="item"&&FEEDBACK_ID.test(x.canonical_entity_id));
   const list=items.map(x=>({id:x.canonical_entity_id,label:feedbackPretty(x.canonical_entity_id)})).sort((a,b)=>a.label.localeCompare(b.label));
   return {items:list,ids:new Set(list.map(x=>x.id))};
 })().catch(e=>{FEEDBACK_CATALOG_CACHE=null;throw e});
 return FEEDBACK_CATALOG_CACHE;
}
async function feedbackRun(env,sha){
 if(!idok(sha))return null;
 if(FEEDBACK_RUN_CACHE.has(sha))return FEEDBACK_RUN_CACHE.get(sha);
 const promise=(async()=>{
 const mode=await resolveRecognitionMode(env,sha);
 const base=objBase(sha,mode),multiscale_base=msBase(sha,mode);
 const location_base=localizationBase(sha,mode);
 const result=await readJSON(env.BENCHMARK_R2,base+"result.json");
 if(!result?.regions?.length)return null;
 const located=await readJSON(env.BENCHMARK_R2,location_base+"regions.json");
 if(!located?.width||!located?.height)return null;
 const refined=await Promise.all(result.regions.map(r=>readJSON(env.BENCHMARK_R2,multiscale_base+r.region_id+".json")));
 const runs=result.regions.map((r,i)=>({region:r,refined:refined[i]}));
 return {result,located,runs,mode,base,multiscale_base,location_base,complete:runs.every(r=>r.refined?.ranking?.fusion?.length)};
 })();
 FEEDBACK_RUN_CACHE.set(sha,promise);
 if(FEEDBACK_RUN_CACHE.size>8)FEEDBACK_RUN_CACHE.delete(FEEDBACK_RUN_CACHE.keys().next().value);
 try{const value=await promise;if(!value||!value.complete)FEEDBACK_RUN_CACHE.delete(sha);return value}
 catch(e){FEEDBACK_RUN_CACHE.delete(sha);throw e}
}
function feedbackPrediction(runRegion){
 const r=runRegion.region,m=runRegion.refined;
 const fusion=m?.ranking?.fusion||[];
 const winner=fusion[0]||r.ranked_top?.[0];
 return {top1:winner?.canonical_entity_id||null,
   top1_similarity:typeof winner?.score==="number"?winner.score:null,
   top3:(fusion.length?fusion:r.ranked_top||[]).slice(0,3).map(x=>({id:x.canonical_entity_id,similarity:x.score})),
   top16:r.ranked_top?.[0]?.canonical_entity_id||null,
   top32:m?.ranking?.res32?.[0]?.canonical_entity_id||null};
}
function feedbackLatest(events){
 const byRegion=new Map(),missing=new Map();let coverage=null;
 const sorted=[...events].sort((a,b)=>String(a.recorded_at||"").localeCompare(String(b.recorded_at||""))||String(a.event_id||"").localeCompare(String(b.event_id||"")));
 for(const e of sorted){
   if(e.type==="region")byRegion.set(e.region_id,e);
   if(e.type==="missing"){if(e.action==="remove")missing.delete(e.manual_id);else missing.set(e.manual_id,e);}
   if(e.type==="coverage")coverage=e;
 }
 return {byRegion,missing,coverage,event_count:events.length};
}
async function feedbackEvents(env,sha){
 const prefix=FEEDBACK_ROOT+sha+"/events/";
 const records=[];let cursor=null,rounds=0;
 do{
   const page=await env.BENCHMARK_R2.list({prefix,limit:1000,...(cursor?{cursor}:{})});
   const values=await Promise.all((page.objects||[]).map(o=>readJSON(env.BENCHMARK_R2,o.key)));
   for(const v of values)if(v?.event_id&&v.screenshot_sha256===sha)records.push(v);
   cursor=page.truncated?page.cursor:null;
   if(++rounds>10)throw new Error("Feedback history too large for this endpoint");
 }while(cursor);
 return records;
}
function feedbackDiagnostic(actual,reg,ms){
 const sixteen=reg?.top||reg?.ranked_top||[];
 const thirtytwo=ms?.ranking?.res32||[];
 const fusion=ms?.ranking?.fusion||[];
 const idx=a=>a.findIndex(x=>x.canonical_entity_id===actual)+1;
 const rank16=idx(sixteen),rank32=idx(thirtytwo),rankFusion=idx(fusion);
 let cause="unclassified";
 if(!rank16&&!rank32)cause="not_retrieved_by_shortlists";
 else if(!rank16&&rank32)cause="missed_16px_shortlist_recovered_32px";
 else if(rank16&&!rank32)cause="missing_from_32px_candidates";
 else if(rank16===1&&rankFusion!==1)cause="32px_fusion_regression";
 else if(rank16>1&&rankFusion>1)cause="fine_scoring_or_fusion_rank_error";
 else if(rankFusion>1)cause="fusion_rank_error";
 return {stage:cause,rank16:rank16||null,rank32:rank32||null,rank_fusion:rankFusion||null};
}
async function feedbackEvaluate(env,sha,run,events){
 const latest=feedbackLatest(events);
 const userEntries=[];
 const counts={detected_regions:run.runs.length,reviewed_detected:0,correct_top1:0,wrong_top1:0,false_positive_boxes:0,manual_missed_cards:latest.missing.size,manual_missed_with_identity:0,true_detected_reviews:0,truth_in_top3:0,shortlist_misses:0,refinement_regressions:0};
 const stageCounts={};
 for(const {region:r,refined:m} of run.runs){
   const ev=latest.byRegion.get(r.region_id);
   if(!ev)continue;
   counts.reviewed_detected++;
   const prediction=feedbackPrediction({region:r,refined:m});
   if(ev.verdict==="not_card"){
     counts.false_positive_boxes++;userEntries.push({region_id:r.region_id,verdict:"not_card",bbox:r.bbox,predicted:prediction.top1,stage:"localization_false_positive",event_id:ev.event_id});
     stageCounts.localization_false_positive=(stageCounts.localization_false_positive||0)+1;continue;
   }
   counts.true_detected_reviews++;
   const truth=ev.actual_canonical_id;
   const correct=prediction.top1===truth;
   if(correct)counts.correct_top1++;else counts.wrong_top1++;
   if(prediction.top3.some(x=>x.id===truth))counts.truth_in_top3++;
   let diagnostic={stage:"correct",rank16:null,rank32:null,rank_fusion:1};
   if(!correct){
     const candidate=await readJSON(env.BENCHMARK_R2,run.base+r.region_id+".json");
     diagnostic=feedbackDiagnostic(truth,candidate,m);
     if(!diagnostic.rank16&&!diagnostic.rank32)counts.shortlist_misses++;
     if(diagnostic.stage==="32px_fusion_regression")counts.refinement_regressions++;
   }
   stageCounts[diagnostic.stage]=(stageCounts[diagnostic.stage]||0)+1;
   userEntries.push({region_id:r.region_id,verdict:ev.verdict,bbox:r.bbox,truth,predicted:prediction.top1,correct,top3_contains_truth:prediction.top3.some(x=>x.id===truth),...diagnostic,event_id:ev.event_id});
 }
 const manual=[...latest.missing.values()].map(e=>({manual_id:e.manual_id,bbox:e.bbox,actual_canonical_id:e.actual_canonical_id||null,created_at:e.recorded_at}));
 counts.manual_missed_with_identity=manual.filter(x=>x.actual_canonical_id).length;
 const coverage_confirmed=latest.coverage?.complete===true;
 const fully_reviewed=counts.reviewed_detected===counts.detected_regions;
 const all_labeled=manual.every(x=>!!x.actual_canonical_id);
 const evaluation_complete=fully_reviewed&&coverage_confirmed&&all_labeled;
 const denom=counts.true_detected_reviews;
 const precisionDenom=counts.reviewed_detected;
 const truthTotal=counts.true_detected_reviews+counts.manual_missed_cards;
 const metrics={
  reviewed_top1_accuracy:denom?counts.correct_top1/denom:null,
  reviewed_top3_recall:denom?counts.truth_in_top3/denom:null,
  localization_precision:fully_reviewed&&precisionDenom?counts.true_detected_reviews/precisionDenom:null,
  localization_recall:coverage_confirmed&&fully_reviewed&&truthTotal?counts.true_detected_reviews/truthTotal:null,
  all_detection_labels_present:fully_reviewed,
  coverage_confirmed,
  missing_card_labels_complete:all_labeled,
  evaluation_complete,
  metrics_scope:evaluation_complete?"fully_reviewed_screenshot":"partial_human_labels_not_population_accuracy"
 };
 return {
  schema_version:1,kind:"bazaar_human_feedback_evaluation_v1",screenshot_sha256:sha,
  matcher_version:run.mode==="singlecrop-v61"?"bazaar-recognition-singlecrop-v61-20261204":FEEDBACK_ENGINE,reference_catalogue:"repaired-v3",generated_at:new Date().toISOString(),
  run_source:{first_stage:run.base+"result.json",localized:run.location_base+"regions.json",refined_prefix:run.multiscale_base},
  total_immutable_feedback_events:latest.event_count,
  counts,metrics,stage_failures:stageCounts,region_diagnostics:userEntries,manual_missing:manual,
  label_integrity:"Ground truth comes only from authenticated feedback events. No labels are passed to the inference Worker.",
  caution:"Do not use partial reviewed-card accuracy as overall recognition accuracy. This evaluation does not retrain or alter the matcher."
 };
}
async function feedbackPublicState(env,sha,run){
 const events=await feedbackEvents(env,sha),latest=feedbackLatest(events);
 const evaluation=await feedbackEvaluate(env,sha,run,events);
 const annotations=Object.fromEntries([...latest.byRegion].map(([key,x])=>[key,{verdict:x.verdict,actual_canonical_id:x.actual_canonical_id||null,recorded_at:x.recorded_at,event_id:x.event_id}]));
 return {sha256:sha,annotations,missing:[...latest.missing.values()].map(x=>({manual_id:x.manual_id,bbox:x.bbox,actual_canonical_id:x.actual_canonical_id||null})),coverage_confirmed:latest.coverage?.complete===true,coverage_reviewed:!!latest.coverage,evaluation};
}
async function feedbackRead(req,env){
 const sha=new URL(req.url).searchParams.get("sha")||"";
 const run=await feedbackRun(env,sha);if(!run)return err("Screenshot has no complete recognition output yet.",404);
 return send(await feedbackPublicState(env,sha,run));
}
async function feedbackCatalogApi(req,env){
 const c=await feedbackCatalog(env);
 return send({schema_version:1,item_count:c.items.length,items:c.items});
}
async function feedbackPost(req,env,ctx){
 const raw=await req.text();
 if(raw.length>64000)return err("Feedback request is too large.",413);
 let payload;try{payload=JSON.parse(raw)}catch{return err("Invalid feedback JSON.",400)}
 const sha=String(payload?.sha256||"");
 const run=await feedbackRun(env,sha);
 if(!run)return err("Screenshot must have completed recognition first.",409);
 if(!run.complete)return err("Wait for all 32px refinements before recording ground truth.",409);
 let submissions=payload?.annotations;
 if(!Array.isArray(submissions)||!submissions.length||submissions.length>FEEDBACK_MAX_BATCH)return err("Provide 1 to 40 feedback annotations.",400);
 const catalog=await feedbackCatalog(env);
 const ids=catalog.ids;
 const latest=submissions.some(x=>x?.type==="missing"&&x.action==="remove")?feedbackLatest(await feedbackEvents(env,sha)):{missing:new Map()};
 const regionMap=new Map(run.runs.map(x=>[x.region.region_id,x]));
 const width=run.located.width,height=run.located.height;
 const validated=[];
 for(const input of submissions){
   const type=input?.type;
   if(type==="region"){
     const id=String(input.region_id||"");
     const r=regionMap.get(id);
     if(!r)return err("Unknown region ID: "+id,400);
     const verdict=input.verdict;
     if(!["correct","incorrect","not_card"].includes(verdict))return err("Invalid region feedback decision.",400);
     const prediction=feedbackPrediction(r);
     let actual=null;
     if(verdict==="correct")actual=prediction.top1;
     if(verdict==="incorrect")actual=String(input.actual_canonical_id||"");
     if(verdict!=="not_card"&&!ids.has(actual))return err("Select a known canonical item ID.",400);
     if(verdict==="incorrect"&&actual===prediction.top1)return err("The corrected identity is already the top prediction; mark it correct.",400);
     validated.push({type,region_id:id,verdict,actual_canonical_id:actual,bbox:r.region.bbox,prediction});
   }else if(type==="missing"){
     const action=input.action==="remove"?"remove":"add";
     if(action==="remove"){
       const id=String(input.manual_id||"");
       const exists=latest.missing.has(id)||validated.some(v=>v.type==="missing"&&v.manual_id===id&&v.action==="add");
       if(!/^missing-[a-f0-9-]{36}$/.test(id)||!exists)return err("Unknown missing-card annotation.",400);
       validated.push({type,action,manual_id:id});
     }else{
       const box=feedbackBox(input.bbox,width,height);
       if(!box)return err("Draw a valid bounding box inside the screenshot.",400);
       const actual=input.actual_canonical_id?String(input.actual_canonical_id):null;
       if(actual&&!ids.has(actual))return err("Missing-card identity is not canonical.",400);
       validated.push({type,action,manual_id:"missing-"+crypto.randomUUID(),bbox:box,actual_canonical_id:actual});
     }
   }else if(type==="coverage"){
     if(typeof input.complete!=="boolean")return err("Coverage confirmation must be true or false.",400);
     validated.push({type,complete:input.complete});
   }else return err("Unknown feedback type.",400);
 }
 if(validated.length>40)return err("Too many annotations.",400);
 const image=await env.BENCHMARK_R2.head("perception/inputs/"+sha+".png");
 if(!image)return err("Original screenshot evidence is missing.",409);
 const meta={schema_version:1,screenshot_sha256:sha,image_dimensions:{width,height},
  recognition_worker:run.mode==="singlecrop-v61"?"bazaar-recognition-singlecrop-v61-20261204":FEEDBACK_ENGINE,reference_catalogue:"repaired-v3",coarse_retrieval:"crop-aware-cover-v6",
  recorded_via:"authenticated_screenshot_lab_ui",evidence_source:"human_annotation",inference_label_leakage:false};
 const keys=[];
 for(const item of validated){
   const timestamp=new Date().toISOString();
   const event_id=crypto.randomUUID();
   const event={...meta,event_id,recorded_at:timestamp,...item};
   const key=FEEDBACK_ROOT+sha+"/events/"+timestamp.replace(/[:.]/g,"-")+"-"+event_id+".json";
   await env.BENCHMARK_R2.put(key,JSON.stringify(event),{httpMetadata:{contentType:"application/json"},customMetadata:{kind:"human_ground_truth_feedback_v1",recognition_sha256:sha}});
   keys.push(key);
 }
 // Acknowledging an annotation must not wait for expensive stage diagnostics
 // or a corpus-wide R2 aggregation. Those run within the Cloudflare Worker lifetime.
 const newest=new Date().toISOString();
 await env.BENCHMARK_R2.put(FEEDBACK_ROOT+"indexes/"+sha+".json",JSON.stringify({sha256:sha,latest_feedback_at:newest,latest_event_key:keys.at(-1)}),{httpMetadata:{contentType:"application/json"}});
 const update=async()=>{
   const state=await feedbackPublicState(env,sha,run);
   const evaluation=state.evaluation,json=JSON.stringify(evaluation,null,2);
   const evalKey=FEEDBACK_ROOT+sha+"/evaluations/"+new Date().toISOString().replace(/[:.]/g,"-")+"-"+crypto.randomUUID()+".json";
   await env.BENCHMARK_R2.put(evalKey,json,{httpMetadata:{contentType:"application/json"}});
   // Avoid an earlier background task overwriting the newer evaluation pointer.
   const index=await readJSON(env.BENCHMARK_R2,FEEDBACK_ROOT+"indexes/"+sha+".json");
   if(index?.latest_event_key===keys.at(-1)){
     await env.BENCHMARK_R2.put(FEEDBACK_ROOT+sha+"/evaluation-latest.json",json,{httpMetadata:{contentType:"application/json"}});
     await env.BENCHMARK_R2.put(FEEDBACK_ROOT+"indexes/"+sha+".json",JSON.stringify({...index,latest_evaluation_key:evalKey}),{httpMetadata:{contentType:"application/json"}});
     const corpus_summary=await feedbackCorpusSummary(env);
     await env.BENCHMARK_R2.put(FEEDBACK_ROOT+"corpus-summary-latest.json",JSON.stringify(corpus_summary,null,2),{httpMetadata:{contentType:"application/json"}});
   }
 };
 if(ctx?.waitUntil){
   ctx.waitUntil(update().catch(e=>console.error("Feedback background evaluation failed",String(e))));
   // The learning queue sees only a screenshot hash; it rereads authenticated,
   // immutable human feedback in R2 and cannot change production predictions.
   if(env.LEARNING_QUEUE)ctx.waitUntil(
     env.LEARNING_QUEUE.send({kind:"learning_rebuild_v1",trigger_sha256:sha,
       trigger_event_key:keys.at(-1),requested_at:new Date().toISOString()})
     .catch(e=>console.error("Learning shadow enqueue failed",String(e))));
 }else{
   await update();
   if(env.LEARNING_QUEUE)await env.LEARNING_QUEUE.send({kind:"learning_rebuild_v1",trigger_sha256:sha});
 }
 return send({ok:true,saved_events:keys.length,annotation_event_keys:keys,evaluation_status:"updating",annotations_written:validated});
}

async function feedbackCorpusSummary(env){
 const page=await env.BENCHMARK_R2.list({prefix:FEEDBACK_ROOT+"indexes/",limit:1000});
 const indexed=(page.objects||[]).filter(x=>/\/[a-f0-9]{64}\.json$/.test(x.key));
 const evals=await Promise.all(indexed.map(o=>{
   const sha=o.key.split("/").at(-1).replace(/\.json$/,"");
   return readJSON(env.BENCHMARK_R2,FEEDBACK_ROOT+sha+"/evaluation-latest.json");
 }));
 const summary={schema_version:1,kind:"bazaar_feedback_corpus_summary_v1",generated_at:new Date().toISOString(),
  screenshot_count:indexed.length,fully_reviewed_screenshots:0,partially_reviewed_screenshots:0,
  reviewed_real_cards:0,reviewed_correct_top1:0,reviewed_top3_hits:0,
  identified_localization_false_positives:0,identified_localization_misses:0,
  complete_screenshot_true_cards:0,complete_screenshot_correct_top1:0,
  stage_failures:{},metrics:{},truncated:!!page.truncated};
 for(const e of evals){
   if(!e?.counts)continue;
   const c=e.counts;
   if(e.metrics?.evaluation_complete){summary.fully_reviewed_screenshots++;summary.complete_screenshot_true_cards+=c.true_detected_reviews;summary.complete_screenshot_correct_top1+=c.correct_top1;}
   else summary.partially_reviewed_screenshots++;
   summary.reviewed_real_cards+=c.true_detected_reviews;
   summary.reviewed_correct_top1+=c.correct_top1;
   summary.reviewed_top3_hits+=c.truth_in_top3;
   summary.identified_localization_false_positives+=c.false_positive_boxes;
   summary.identified_localization_misses+=c.manual_missed_cards;
   for(const [k,n] of Object.entries(e.stage_failures||{}))summary.stage_failures[k]=(summary.stage_failures[k]||0)+n;
 }
 summary.metrics={
  reviewed_top1_accuracy:summary.reviewed_real_cards?summary.reviewed_correct_top1/summary.reviewed_real_cards:null,
  reviewed_top3_recall:summary.reviewed_real_cards?summary.reviewed_top3_hits/summary.reviewed_real_cards:null,
  completely_reviewed_top1_accuracy:summary.complete_screenshot_true_cards?summary.complete_screenshot_correct_top1/summary.complete_screenshot_true_cards:null,
  caveat:"Review-derived metrics are not unbiased estimates of general screenshot accuracy. Unreviewed cards never count as correct."
 };
 return summary;
}
async function feedbackSummaryApi(req,env){return send(await feedbackCorpusSummary(env))}

async function feedbackEvaluation(req,env){
 const sha=new URL(req.url).searchParams.get("sha")||"";
 const run=await feedbackRun(env,sha);if(!run)return err("Recognition run unavailable.",404);
 return send(await feedbackEvaluate(env,sha,run,await feedbackEvents(env,sha)));
}

export default {
 async fetch(req,env,ctx){
  const path=new URL(req.url).pathname;
  if(req.method==="GET"&&(path==="/"||path==="/index.html"))return new Response(PAGE_HTML,{headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff","referrer-policy":"no-referrer","content-security-policy":"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src blob: data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"}});
  if(path==="/api/health"&&req.method==="GET")return send({ok:true,service:"bazaar-screenshot-lab",version:"1.9",feedback:"instant-optimistic-r2-v2",learning:"shadow-verified-exemplars-v1-no-promotion",single_card_routing:"isolated-singlecrop-v61",localizer:"frame-family-consistency-v4",reference_corpus:"repaired-v3",coarse_retrieval:"crop-aware-cover-v6",item_reference_count:1078,recognition:"cloudflare_fullcatalog_convolution",upload_auth_required:true,max_upload_bytes:1000000,accepted_upload_format:"image/jpeg",has_bindings:!!env.BENCHMARK_R2&&!!env.REGION_QUEUE&&!!env.SINGLE_CROP_QUEUE&&!!env.IMAGES,learning_shadow_queue_connected:!!env.LEARNING_QUEUE});
  if(!path.startsWith("/api/"))return err("Not found.",404);
  if(!env.ACCESS_HASH)return err("Access key has not been configured for this site.",503);
  if(!await authorized(req,env))return err("Private access key required.",401);
  if(!env.BENCHMARK_R2||!env.REGION_QUEUE||!env.IMAGES)return err("Recognition backend bindings unavailable.",503);
  try{
   if(path==="/api/upload"&&req.method==="POST")return await upload(req,env);
   if(path==="/api/status"&&req.method==="GET")return await status(req,env);
   if(path==="/api/recent"&&req.method==="GET")return await recent(req,env);
   if(path==="/api/preview"&&req.method==="GET")return await preview(req,env);
   if(path==="/api/multiscale"&&req.method==="POST")return await multiscale(req,env);
   if(path==="/api/catalog"&&req.method==="GET")return await feedbackCatalogApi(req,env);
   if(path==="/api/feedback"&&req.method==="GET")return await feedbackRead(req,env);
   if(path==="/api/feedback"&&req.method==="POST")return await feedbackPost(req,env,ctx);
   if(path==="/api/evaluation"&&req.method==="GET")return await feedbackEvaluation(req,env);
   if(path==="/api/evaluation/summary"&&req.method==="GET")return await feedbackSummaryApi(req,env);
   return err("Unsupported endpoint.",404);
  }catch(e){console.error("Bazaar Screenshot Lab error",String(e));return err("Server processing error. The screenshot may remain saved; try again.",500)}
 }
};