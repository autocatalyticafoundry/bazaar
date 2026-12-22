const PAGE_HTML = "<!doctype html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<meta name=\"color-scheme\" content=\"dark\">\n<title>Bazaar · Screenshot Lab</title>\n<style>\n:root{font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,\"Segoe UI\",sans-serif;color:#edecff;background:#0a0c19;font-synthesis:none}\n*{box-sizing:border-box}body{margin:0;min-height:100vh;background:radial-gradient(ellipse at 80% -25%,#35205e 0,transparent 52%),radial-gradient(ellipse at -10% 55%,#0c394c 0,transparent 48%),#0a0c19}\nmain{max-width:1160px;margin:0 auto;padding:24px 24px 90px}\nheader{display:flex;align-items:center;justify-content:space-between;gap:18px;padding:8px 0 32px}\n.brand{display:flex;align-items:center;gap:13px;font-weight:800;letter-spacing:.035em;font-size:18px}.brandmark{display:grid;place-items:center;width:42px;height:42px;border-radius:14px;background:linear-gradient(130deg,#a46aff,#50dac8);color:#11121d;font-size:22px;box-shadow:0 6px 30px #7f5dfa45}.tag{font-size:12px;border:1px solid #3a3c55;background:#15192b;border-radius:999px;padding:9px 12px;color:#aeb5cd}\nh1{font-size:clamp(31px,5.5vw,53px);letter-spacing:-.055em;line-height:1.05;margin:6px 0 14px;font-weight:800}\n.lead{max-width:750px;font-size:16px;line-height:1.7;color:#abb2ce;margin:0 0 30px}\n.gradient{background:linear-gradient(100deg,#e3baff,#93e5f5);background-clip:text;color:transparent}\n.layout{display:grid;grid-template-columns:1.05fr .95fr;gap:20px}\n.panel{background:linear-gradient(140deg,#181c30ee,#101526ee);border:1px solid #313753;border-radius:20px;padding:22px;box-shadow:0 12px 48px #05061238;min-width:0}\n.panel h2{font-size:16px;margin:0 0 18px;display:flex;align-items:center;gap:10px}.panel h2 .n{color:#858ba8;font-weight:500;font-size:13px}\n.drop{position:relative;border:1.5px dashed #687095;border-radius:17px;min-height:225px;padding:25px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;cursor:pointer;transition:.16s background,.16s border}\n.drop:hover,.drop.drag{border-color:#bea5ff;background:#a18afb12}.uploadicon{font-size:34px;line-height:1;margin-bottom:17px}.drop strong{font-size:17px}.drop small{display:block;color:#8f9cba;line-height:1.65;margin-top:9px}\ninput[type=file]{position:absolute;inset:0;opacity:0;width:100%;height:100%;cursor:pointer}\n.filemeta{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:14px;color:#b6bfd4;font-size:13px;word-break:break-all}\n.button{appearance:none;border:0;background:linear-gradient(115deg,#a981ff,#56d4dd);color:#111324;font-size:14px;font-weight:800;border-radius:12px;padding:15px 20px;cursor:pointer;transition:transform .1s;box-shadow:0 7px 24px #986bff33}\n.button:active{transform:scale(.985)}.button:disabled{opacity:.43;cursor:not-allowed;box-shadow:none}.secondary{background:#212a44;color:#ecedff;box-shadow:none;border:1px solid #434964}\n.actions{display:flex;gap:10px;margin-top:20px;flex-wrap:wrap;align-items:center}.muted{color:#8793af;font-size:12px;line-height:1.6}.actions .muted{margin-left:auto}\n.statusline{display:flex;align-items:center;justify-content:space-between;margin:0 0 12px;gap:14px}.pill{border:1px solid #415675;color:#afdbf3;background:#162d40;border-radius:40px;font-size:12px;font-weight:700;padding:7px 11px}.pill.good{border-color:#29695c;background:#143b35;color:#94ffdf}.pill.bad{border-color:#8c4655;background:#451f2d;color:#ffb6c2}\n.track{background:#252e45;border-radius:20px;height:9px;overflow:hidden;margin:15px 0 8px}.bar{height:100%;width:0%;background:linear-gradient(90deg,#8468e6,#72d4de);transition:width .4s ease}\n.steps{display:grid;grid-template-columns:repeat(4,1fr);gap:7px;margin:20px 0}.step{font-size:11px;text-align:center;padding:9px 4px;border-radius:8px;color:#8b93b4;background:#1a2034;border:1px solid #292e44}.step.active{color:#d9c6ff;background:#30244a;border-color:#654f9d}.step.done{color:#aff9dc;background:#1d3b39;border-color:#2a6763}\n.kv{display:grid;grid-template-columns:auto 1fr;gap:8px 14px;font-size:12px;margin-top:20px;color:#9ea8c6}.kv b{text-align:right;font-weight:600;color:#dce2f0;overflow-wrap:anywhere}\n.note{border-left:2px solid #7465bb;background:#24234448;padding:11px 13px;border-radius:0 9px 9px 0;margin:15px 0 0;color:#b1b9d0;font-size:12px;line-height:1.65}\n#notice{font-size:13px;color:#b7c2df;line-height:1.6;min-height:38px;margin:15px 0 0;overflow-wrap:anywhere}\n#notice.error{color:#ffaaa9}\n.results{margin-top:22px}.res-head{display:flex;justify-content:space-between;align-items:center;gap:16px;margin:0 0 13px;flex-wrap:wrap}.res-head h2{margin:0;font-size:18px}.res-count{color:#99a7c2;font-size:13px}\n.preview{position:relative;overflow:hidden;border-radius:13px;background:#090b14;border:1px solid #323852;line-height:0;width:100%}.preview img{width:100%;height:auto;display:block;max-height:none;object-fit:fill}.preview-overlay{position:absolute;inset:0;pointer-events:none}\n.outline{position:absolute;box-sizing:border-box;border:3px solid #00edff;background:rgba(0,244,255,.085);border-radius:5px;box-shadow:0 0 0 2px rgba(4,9,20,.96),inset 0 0 0 1px rgba(255,255,255,.72),0 0 15px rgba(0,238,255,.65);pointer-events:auto;cursor:pointer;transition:border-color .12s,box-shadow .12s,background .12s}\n.outline:before{content:attr(data-number);position:absolute;top:5px;left:5px;min-width:23px;height:23px;padding:0 5px;display:flex;align-items:center;justify-content:center;box-sizing:border-box;background:#00edff;color:#081323;border:1px solid #061522;border-radius:5px;font:900 12px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.02em;box-shadow:0 2px 8px #000a}\n.outline:hover,.outline:focus-visible{border-color:#fff;background:rgba(0,244,255,.15);box-shadow:0 0 0 3px #06111beb,inset 0 0 0 1px #fff,0 0 20px 4px rgba(0,238,255,.8);outline:none}\n.outline.focus{z-index:2;border:4px solid #ffda32;background:rgba(255,212,64,.13);box-shadow:0 0 0 3px rgba(5,8,20,.96),inset 0 0 0 1px #fff,0 0 20px 5px rgba(255,205,38,.85)}\n.outline.focus:before{background:#ffda32;color:#221500;border-color:#322300;box-shadow:0 0 0 2px #13111e,0 3px 12px #000b}\n.overlay-legend{display:inline-flex;align-items:center;gap:7px;color:#b6c6df;font-size:12px}\n.legend-swatch{display:inline-block;flex:none;width:13px;height:13px;border:3px solid #00edff;border-radius:3px;box-shadow:0 0 0 1px #081122}\n.legend-swatch.selected{border-color:#ffda32;margin-left:9px}\n\n.cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px;margin-top:16px}.card{padding:16px;background:#161c30;border:1px solid #333b57;border-radius:14px;cursor:pointer;transition:background .16s,border .16s}.card:hover,.card.selected{border-color:#b596f5;background:#241e3a}\n.card .eyebrow{font-size:11px;color:#8093bb;letter-spacing:.055em;text-transform:uppercase;margin-bottom:10px;display:flex;justify-content:space-between;gap:8px}\n.card .top{display:flex;align-items:baseline;justify-content:space-between;gap:8px}.card strong{font-size:15px;overflow-wrap:anywhere}.score{font-variant-numeric:tabular-nums;color:#95ebd6;font-size:13px;font-weight:700}.alternatives{font-size:12px;margin-top:9px;color:#a1acc8;line-height:1.6}.alt-score{font-variant-numeric:tabular-nums;color:#7986a6}\nfooter{color:#687792;font-size:12px;margin-top:36px;line-height:1.7}\n.access-row{display:flex;gap:8px;margin-top:8px}.access-row input{flex:1;min-width:0;padding:12px;border-radius:10px;background:#0d1120;border:1px solid #454b6b;color:#fff;font:inherit}\n.hidden{display:none!important}\n@media(max-width:850px){.layout{grid-template-columns:1fr}.cards{grid-template-columns:1fr}main{padding:16px 14px 65px}header{padding-bottom:25px}.panel{padding:18px}.steps{gap:4px}.step{font-size:10px}}\n\n/* Human-labelled ground truth: high-contrast accessible card controls. */\n.feedback-summary{display:flex;flex-wrap:wrap;gap:9px;align-items:center;margin:12px 0;padding:12px 14px;border:1px solid #45516e;background:#121c30;border-radius:12px;font-size:13px;color:#c6d4ee}\n.feedback-toolbar{display:flex;gap:9px;flex-wrap:wrap;align-items:center;margin:0 0 14px}\n.feedback-toolbar button{padding:10px 12px;font-size:12px;border-radius:9px}\n.feedback-toolbar .coverage-done{border-color:#51d9a6;color:#a2ffda}\n.feedback-status{font-size:11px;font-weight:800;color:#f7d77b;margin:9px 0 0}\n.feedback-status.correct{color:#7decc7}\n.feedback-status.incorrect{color:#ffce80}\n.feedback-status.incorrect.unknown{color:#ffc88f}\n.feedback-actions .wrong-unknown,.feedback-toolbar .rejectremaining{border-color:#d69249;color:#ffebc7;background:#382916}\n.feedback-status.not_card{color:#ff9da2}\n.feedback-actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:11px}\n.feedback-actions button,.candidate-option,.feedback-remove{background:#1e2b44;border:1px solid #536682;color:#e6f0ff;padding:7px 10px;border-radius:8px;font:700 11px/1.4 system-ui,sans-serif;cursor:pointer}\n.feedback-actions button:hover,.candidate-option:hover{border-color:#b3dffd;background:#2e4560}\n.feedback-actions button:disabled{opacity:.5;cursor:default}\n.feedback-actions .correct{border-color:#3e9076;color:#8ceac7}\n.feedback-actions .wrong{border-color:#b58b47;color:#ffe0a0}\n.feedback-actions .not-card{border-color:#a45b62;color:#ffb2bd}\n.feedback-correction{background:#101b31;border:1px solid #566584;padding:12px;border-radius:10px;margin-top:11px}\n.feedback-correction label{font-size:12px;color:#d3dff8;display:block;margin-bottom:7px}\n.feedback-input{width:100%;background:#0a1020;border:1px solid #596b90;border-radius:8px;color:#f1f5ff;font:inherit;padding:10px}\n.feedback-input:focus-visible{outline:2px solid #76d8e7}\n.feedback-suggestions{display:grid;gap:4px;margin:7px 0;max-height:205px;overflow:auto}\n.candidate-option{text-align:left;display:flex;justify-content:space-between;gap:6px}\n.candidate-option small{font-weight:400;color:#9eafcb;word-break:break-all}\n.feedback-help{font-size:11px;color:#a8b7d4;line-height:1.5;margin-top:6px}\n.missing-guide{margin:0 0 12px;padding:10px 12px;background:#392b16;border:1px solid #99703a;color:#ffe3ac;border-radius:9px;font-size:12px}\n.preview-overlay.draw-mode{pointer-events:auto;cursor:crosshair}\n.preview-overlay.draw-mode .outline{pointer-events:none}\n.outline.missing{border:3px dashed #ff914e;background:rgba(255,128,35,.08);box-shadow:0 0 0 2px rgba(7,8,18,.95),0 0 12px rgba(255,135,39,.58)}\n.outline.missing:before{background:#ff914e;color:#221101}\n.outline.missing-draft{border:3px dashed #ffc64d;background:rgba(255,200,70,.11);pointer-events:none;z-index:7}\n.outline.missing-draft:before{content:\"New\";background:#ffc64d;color:#151019}\n.missing-panel{padding:14px;border:1px solid #ab8844;background:#231d1a;border-radius:12px;margin:11px 0}\n.missing-list{display:flex;gap:7px;flex-wrap:wrap;margin:0 0 15px}\n.missing-list .missing-entry{background:#2f241c;border:1px solid #94744c;border-radius:10px;padding:8px 9px;font-size:12px;color:#f3d7b3;display:flex;align-items:center;gap:8px}\n.feedback-metrics{font-size:12px;color:#b6c7e1;line-height:1.55;margin:8px 0 16px}\n\n\n.feedback-status.pending{color:#d7c7ff}\n.feedback-actions button:focus-visible{outline:2px solid #9beeff;outline-offset:2px}\n.feedback-correction .feedback-input{font-size:16px;touch-action:manipulation}\n.feedback-correction .feedback-help{color:#d5e6ff}\n\n.node-panel{margin-top:16px;border:1px solid #81643f;background:linear-gradient(175deg,#201d28,#151b2d)}\n.node-panel h2{margin-bottom:9px}\n.node-lead{font-size:12px;color:#b4c6df;margin:0 0 14px;line-height:1.6}\n.node-workspace{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(260px,1fr);gap:15px;align-items:start}\n.node-image-wrap{position:relative;background:#10141c;border:1px solid #546681;border-radius:11px;overflow:hidden;min-height:90px}\n.node-image-wrap img{width:100%;height:auto;display:block}\n.node-overlay{position:absolute;inset:0;pointer-events:none}\n.node-outline{position:absolute;pointer-events:auto;background:rgba(245,160,50,.04);border:3px solid #ffb350;color:#18110a;cursor:pointer;font-size:11px;font-weight:900;padding:0;text-align:left;box-shadow:0 0 0 2px #0a121e,0 0 7px #b78a4d}\n.node-outline.focus,.node-outline:hover,.node-outline:focus-visible{border-width:4px;border-color:#fff0a2;outline:2px solid #2b9bda;outline-offset:1px}\n.node-cards{display:grid;gap:10px}\n.node-card{border-radius:10px;padding:12px;border:1px solid #4a5870;background:#151f32;min-width:0}\n.node-card.selected{border-color:#ffcc71}\n.node-card-head{display:flex;justify-content:space-between;gap:12px;color:#95acca;font-size:11px;text-transform:uppercase;letter-spacing:.05em}\n.node-name{font-size:17px;font-weight:800;color:#f5f7ff;margin:6px 0}\n.node-provenance{font-size:11px;color:#b9c6dc;line-height:1.5;margin-bottom:6px}\n.node-alt{font-size:11px;color:#94aecb;line-height:1.5}\n.node-feedback-label{margin-top:8px;font-size:12px;font-weight:700;color:#ffdf96}\n.node-feedback-label.saving{color:#d5b9ff}\n.node-correction{margin-top:10px;border:1px solid #7083aa;border-radius:9px;padding:10px;background:#101629}\n.node-correction input{font-size:16px}\n.node-feedback-tools{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:10px 0}\n.node-feedback-tools button{font-size:12px}\n#nodephase{font-size:12px;color:#f3dcb4;margin:5px 0 11px;line-height:1.5}\n#nodephase.error{color:#ff9c9c}\n#nodemetrics{font-size:12px;color:#b8c8e2;margin-top:10px}\n@media(max-width:800px){.node-workspace{grid-template-columns:1fr}}\n\n\n#node-draw-layer{position:absolute;inset:0;z-index:5;pointer-events:none}\n#node-draw-layer.active{pointer-events:auto;touch-action:none;cursor:crosshair;background:rgba(5,20,35,.12)}\n.node-draw-draft,.node-draw-saved{position:absolute;box-sizing:border-box;border:3px solid #53edbb;background:rgba(54,209,145,.12);border-radius:4px;pointer-events:none;box-shadow:0 0 0 1px #031620}\n.node-draw-draft{border:3px dashed #ffce75;background:rgba(255,200,70,.18)}\n.node-draw-saved{color:#091920;font-weight:900;font-size:10px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;background:rgba(61,223,168,.33)}\n#node-draw-actions{margin:12px 0}\n#node-draw-editor{border:1px solid #718cc0;border-radius:10px;background:#101b2c;padding:13px;margin-top:12px}\n#node-draw-editor h3{font-size:16px;margin:0 0 8px}\n.node-draw-form{display:grid;grid-template-columns:1fr;gap:7px;max-width:620px;margin-top:12px}\n.node-draw-form select,.node-draw-form input{width:100%;min-width:0;box-sizing:border-box;font-size:16px}\n#node-draw-saved-list{margin-top:12px}\n.node-draw-saved-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:7px 0;border-bottom:1px solid #37425a}\n.node-draw-saved-row button{font-size:11px}\n.feature-nav{margin:10px 0 20px;display:flex;flex-wrap:wrap;gap:8px}\n.hud-jump{display:inline-flex;align-items:center;border:1px solid #5bb4dc;border-radius:9px;padding:10px 14px;background:#102f48;color:#cff5ff;font-weight:700;text-decoration:none}\n.hud-jump:hover,.hud-jump:focus-visible{background:#1a496b;outline:2px solid #72c3ff;outline-offset:2px}\n#hudpanel{scroll-margin-top:18px}\n#hudpanel .hud-status{margin:10px 0;color:#b8cee4}\n#hudreviewform{border:1px solid #4e7295;border-radius:9px;padding:14px;margin-top:12px}\n#hudreviewform select,#hudreviewform input{width:min(100%,520px);box-sizing:border-box;display:block;margin:7px 0 10px;font-size:16px}\n.hud-image-workspace{margin:14px 0 10px}\n.hud-image-wrap{position:relative;width:100%;max-width:100%;border:1px solid #6587a7;border-radius:10px;overflow:hidden;background:#0b182a}\n#hudimage{display:block;width:100%;height:auto;user-select:none;-webkit-user-drag:none}\n#hud-draw-layer{position:absolute;inset:0;z-index:5;pointer-events:none}\n#hud-draw-layer.active{pointer-events:auto;touch-action:none;cursor:crosshair;background:rgba(15,25,44,.19)}\n.hud-draw-box{position:absolute;box-sizing:border-box;border:2px solid #58f4bb;background:rgba(57,223,162,.15);border-radius:3px;pointer-events:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:1px 3px;font-weight:800;font-size:11px;color:#e9fff8;text-shadow:0 1px 3px #000}\n.hud-draw-box.current{border-color:#ffdc70;background:rgba(255,215,73,.18)}\n.hud-draw-box.suggested{border-color:#c3a1ff;border-style:dashed;background:rgba(137,83,226,.16);color:#f1e8ff}\n.hud-draw-box.draft{border:3px dashed #ffe28d;background:rgba(255,215,73,.23)}\n#huddrawstatus{margin:8px 0;color:#cde3fb;font-size:13px}\n#huddrawlist{display:flex;flex-wrap:wrap;gap:6px}\n.hud-draw-chip{border:1px solid #466c84;border-radius:7px;background:#16263a;color:#d2eafa;padding:5px 8px;font-size:11px}\n#huddraw:disabled{opacity:.48}\n</style>\n</head>\n<body>\n<main>\n<header><div class=\"brand\"><div class=\"brandmark\">◈</div><span>BAZAAR <span style=\"color:#87c9dd\">/</span> Screenshot Lab</span></div><div class=\"tag\">Cloudflare · server-side recognition</div></header>\n<h1>From screenshot to <span class=\"gradient\">game data.</span></h1>\n<nav class=\"feature-nav\" aria-label=\"Screenshot Lab features\"><a href=\"#hudpanel\" class=\"hud-jump\">Game-state HUD · View &amp; correct Day, Gold, health, hero &amp; skills</a></nav>\n<p class=\"lead\">Drop a screenshot from <em>The Bazaar</em>. The v4 frame detector finds playable cards. A new crop-aware matcher compares full, center-cropped and shifted reference artwork before convolution ranks the 1,195 playable item references. No manual cropping or client-side recognition.</p>\n<div class=\"layout\">\n<section class=\"panel\">\n<h2>01 <span class=\"n\">· Upload an image</span></h2>\n<div class=\"drop\" id=\"drop\"><div class=\"uploadicon\">↥</div><strong>Drop your screenshot here</strong><small>or click to choose an image<br>Any browser-supported image · uploads capped at 1 MB</small><input type=\"file\" id=\"file\" accept=\"image/*,.png,.jpg,.jpeg,.webp,.avif,.heic,.heif\" aria-label=\"Choose image screenshot\"></div>\n<div class=\"filemeta\"><span id=\"filename\">No image selected</span><span id=\"filesize\"></span></div>\n<div id=\"access\" class=\"hidden\"><label class=\"muted\" for=\"secret\">Private access key</label><div class=\"access-row\"><input id=\"secret\" type=\"password\" autocomplete=\"off\" placeholder=\"Enter access key\"><button id=\"savekey\" class=\"button secondary\" type=\"button\">Unlock</button></div></div>\n<div class=\"actions\"><button id=\"submit\" class=\"button\" type=\"button\" disabled>Process screenshot</button><button id=\"clear\" class=\"button secondary\" type=\"button\">Clear</button><button id=\"recent\" class=\"button secondary\" type=\"button\">Last run</button><button id=\"downloadtxt\" class=\"button secondary\" type=\"button\" disabled aria-label=\"Download identified items and nodes as text\">Download .txt</button><span class=\"muted\">Automatic JPEG compression · ≤ 1 MB sent</span></div>\n<p id=\"notice\" aria-live=\"polite\">Select a screenshot to start.</p><p class=\"muted\">The .txt lists only identified items and nodes, using your corrections when available. Unverified top predictions are labeled; unknown or rejected identities are not listed. Skills, Day/clock-tick Hour, derived Losses and Gold appear when captured.</p>\n</section>\n<section class=\"panel\">\n<h2>02 <span class=\"n\">· Processing status</span></h2>\n<div class=\"statusline\"><b id=\"phase\">Ready for an image</b><span id=\"phasepill\" class=\"pill\">Idle</span></div>\n<div class=\"track\"><div class=\"bar\" id=\"progress\"></div></div>\n<div class=\"steps\"><div class=\"step\" id=\"step-upload\">Upload</div><div class=\"step\" id=\"step-localize\">Localize</div><div class=\"step\" id=\"step-rank\">Rank 16px</div><div class=\"step\" id=\"step-refine\">Refine 32px</div></div>\n<div class=\"kv\"><span>Screenshot SHA-256</span><b id=\"sha\">—</b><span>Detected regions</span><b id=\"regioncount\">—</b><span>32px results</span><b id=\"multicount\">—</b><span>Matching scope</span><b>1,195 active item references · 117 Dragons artwork references active</b></div>\n<div class=\"note\">Scores are visual similarity measures, <strong>not probabilities</strong>. A top-ranked name is a candidate until independently confirmed. Enchantments are not decoded in this version.</div>\n</section>\n</div>\n<section class=\"panel\" id=\"hudpanel\" aria-label=\"Game-state HUD recognition\">\n<h2>Game-state HUD <span class=\"n\">· Day / wins / Bank / hero / skills / health</span></h2>\n<p class=\"node-lead\">Hour means illuminated clock ticks (not a printed number). Losses = Day − Victories, never a separate visual field. Only Current Health is tracked. Unknown visual values remain unknown.</p>\n<p class=\"hud-status\" id=\"hudstatus\" role=\"status\" aria-live=\"polite\">No screenshot loaded yet. Process an image or select Last run to review its HUD.</p>\n<div class=\"kv\" id=\"hudfields\" aria-live=\"polite\"><span>HUD status</span><b>Waiting for a screenshot</b></div>\n<div class=\"feedback-toolbar\">\n<button class=\"button secondary\" id=\"hudreview\" type=\"button\" disabled>Review / correct HUD</button>\n<button class=\"button secondary\" id=\"huddraw\" type=\"button\" disabled>Draw HUD region</button>\n<button class=\"button secondary\" id=\"hudlast\" type=\"button\">Load last screenshot</button>\n<button class=\"button secondary\" id=\"hudlearning\" type=\"button\">HUD learning corpus</button>\n</div>\n<div class=\"hud-image-workspace hidden\" id=\"hudworkspace\">\n<p id=\"huddrawstatus\" role=\"status\" aria-live=\"polite\">Choose a HUD field, then draw its rectangle on this screenshot.</p>\n<div class=\"hud-image-wrap\"><img id=\"hudimage\" alt=\"Full screenshot for drawing HUD element locations\" draggable=\"false\"><div id=\"hud-draw-layer\" aria-label=\"Draw HUD field bounds on screenshot\"></div></div>\n<div id=\"huddrawlist\" aria-label=\"Saved HUD field locations\"></div>\n</div>\n<div id=\"hudreviewform\" class=\"hidden\">\n<label class=\"feedback-help\" for=\"hudfield\">HUD field to review</label>\n<select id=\"hudfield\" class=\"feedback-input\" aria-label=\"HUD field to review\">\n<option value=\"day\">Day</option><option value=\"hour\">Hour (lit clock ticks)</option><option value=\"wins\">Victories</option>\n<option value=\"prestige_current\">Prestige (current)</option>\n<option value=\"prestige_max\">Prestige (maximum)</option><option value=\"bank_gold\">Bank Gold</option>\n<option value=\"bank_income\">Bank income</option><option value=\"health_current\">Current health</option>\n<option value=\"hero_level\">Hero level</option>\n<option value=\"hero\">Hero name</option><option value=\"skill_1\">Skill 1 name</option><option value=\"skill_2\">Skill 2 name</option><option value=\"skill_3\">Skill 3 name</option><option value=\"skill_4\">Skill 4 name</option><option value=\"skill_5\">Skill 5 name</option><option value=\"skill_6\">Skill 6 name</option><option value=\"skill_7\">Skill 7 name</option><option value=\"skill_8\">Skill 8 name</option>\n</select>\n<p class=\"feedback-help\">Choose a field and click <strong>Draw HUD region</strong>, then drag around its visible number, icon, clock, or portrait. This location will be saved with your correction. If you cannot identify it yet, use <strong>Save location only</strong>.</p>\n<label class=\"feedback-help\" for=\"hudvalue\">Correct number or name (spaces are supported)</label>\n<input id=\"hudvalue\" type=\"text\" class=\"feedback-input\" autocomplete=\"off\" spellcheck=\"false\" placeholder=\"Enter the actual value shown\">\n<div class=\"feedback-actions\">\n<button class=\"button secondary\" id=\"hudsave\" type=\"button\">Save correction + location</button>\n<button class=\"button secondary\" id=\"hudlocate\" type=\"button\">Save location only</button>\n<button class=\"button secondary hidden\" id=\"hudskillsuggest\" type=\"button\">Match drawn skill artwork</button>\n<button class=\"button secondary\" id=\"hudconfirm\" type=\"button\">Confirm displayed value</button>\n<button class=\"button secondary\" id=\"hudunreadable\" type=\"button\">Not readable</button>\n<button class=\"button secondary\" id=\"hudclear\" type=\"button\">Undo review</button>\n</div>\n<p id=\"hudreviewstatus\" class=\"feedback-help\" role=\"status\" aria-live=\"polite\"></p><div id=\"hudskillmatches\" class=\"feedback-help\" aria-live=\"polite\"></div>\n</div>\n<p id=\"hudnote\" class=\"feedback-help\"></p>\n</section>\n<section class=\"panel node-panel hidden\" id=\"nodepanel\" aria-label=\"Selectable hour-choice nodes\">\n<h2>Selectable nodes <span class=\"n\">· Hour choice / Level up</span></h2>\n<p class=\"node-lead\">Select a node portrait or level-up pedestal to review its identity. Missing choices can be drawn on the screenshot.</p>\n<p id=\"nodephase\" role=\"status\" aria-live=\"polite\"></p>\n<div class=\"node-feedback-tools\"><button class=\"button secondary\" id=\"node-analyze\" type=\"button\">Analyze nodes</button><span class=\"muted\">Node reference bank · 206 independent visual identities · 4 node kinds</span></div>\n<div class=\"node-workspace\">\n <div class=\"node-image-wrap\"><img id=\"nodeimage\" alt=\"Screenshot displaying selectable node choices\"><div id=\"nodeoverlay\" class=\"node-overlay\"></div></div>\n <div class=\"node-cards\" id=\"nodecards\"></div>\n</div>\n<div id=\"nodemetrics\"></div>\n</section>\n<section class=\"panel results hidden\" id=\"results\">\n<div class=\"res-head\"><h2>Detected regions and item candidates</h2><div class=\"overlay-legend\"><span class=\"legend-swatch\" aria-hidden=\"true\"></span>Detected region <span class=\"legend-swatch selected\" aria-hidden=\"true\"></span>Selected region</div><div><span class=\"res-count\" id=\"resultlabel\"></span> <button id=\"export\" class=\"button secondary\" type=\"button\">Export JSON</button></div></div>\n<div id=\"feedbacksummary\" class=\"feedback-summary\" aria-live=\"polite\">Feedback for this screenshot has not been loaded.</div>\n<div class=\"feedback-toolbar\"><button class=\"button secondary\" id=\"confirmall\" type=\"button\">Confirm remaining correct</button><button class=\"button secondary rejectremaining\" id=\"rejectremaining\" type=\"button\">Mark remaining incorrect</button><button class=\"button secondary\" id=\"markmissing\" type=\"button\">Mark a missed card</button><button class=\"button secondary\" id=\"exportfeedback\" type=\"button\">Export labeled fixture</button><button class=\"button secondary\" id=\"coverage\" type=\"button\">All card locations reviewed</button></div>\n<p class=\"feedback-help\">Wrong name? Choose <strong>Wrong · name unknown</strong> once; this saves a negative training example immediately. You can identify the card later.</p>\n<div id=\"missingguide\" class=\"missing-guide hidden\">Drag a rectangle around a missed card in the screenshot. The orange box will be saved as a localization miss.</div>\n<div id=\"missingpanel\" class=\"missing-panel hidden\"></div>\n<div id=\"missinglist\" class=\"missing-list\"></div>\n<div id=\"feedbackmetrics\" class=\"feedback-metrics\"></div>\n<div class=\"preview hidden\" id=\"preview\"><img alt=\"Uploaded game screenshot\" id=\"previewimg\"><div class=\"preview-overlay\" id=\"overlay\"></div></div>\n<div class=\"cards\" id=\"cards\"></div>\n</section>\n<footer>The browser converts your screenshot to a JPEG under 1 MB, then Cloudflare restores PNG pixels for v4 localization and convolution matching. Powered by Bazaar's existing Cloudflare Worker, R2 corpus and recognition queue. This is experimental vision retrieval, not guaranteed identification. Private access is required for uploads and results.</footer>\n</main>\n<script>\n(function(){\n\"use strict\";\nvar $=function(id){return document.getElementById(id)};\nvar nodeData=null,nodeFeedback=null,nodePollTimer=null,nodeActiveSlot=\"\",nodeCatalogueEntries=null,nodeCataloguePromise=null,nodeFixtureUrl=null,nodeSavingSlots=new Set();\nvar hudData=null,hudReviewSaving=false;var key=\"\",file=null,url=null,sha=\"\",data=null,pollTimer=null,pollCount=0,lastRefine=0,activeRegion=\"\",feedbackState=null,feedbackBusy=false,feedbackPendingCount=0,feedbackQueued=Promise.resolve(),feedbackPendingRegions=new Map(),feedbackLastSaveError=\"\",catalogue=null,cataloguePromise=null,drawingMissing=false,drawStart=null,draftBox=null;\nfunction log(s,err){$(\"notice\").textContent=s;$(\"notice\").className=err?\"error\":\"\"}\nfunction auth(){return key?{\"Authorization\":\"Bearer \"+key}:{}}\nfunction setKey(k){key=(k||\"\").trim();if(key){sessionStorage.setItem(\"bazaar_lab_key\",key);$(\"access\").classList.add(\"hidden\");log(\"Access enabled. Select a screenshot.\");}else{$(\"access\").classList.remove(\"hidden\");log(\"Enter the private access key to use this uploader.\",true)}}\nvar hashkey=new URLSearchParams(location.hash.replace(/^#/,\"\")).get(\"key\");\nif(hashkey){setKey(hashkey);history.replaceState(null,\"\",location.pathname+location.search)}else{setKey(sessionStorage.getItem(\"bazaar_lab_key\")||\"\")}\n$(\"savekey\").onclick=function(){setKey($(\"secret\").value)};\nfunction resetDisplay(){hudDrawReset();hudData=null;hudReviewSaving=false;$(\"huddraw\").disabled=true;$(\"hudreview\").disabled=true;$(\"hudstatus\").textContent=\"No screenshot loaded yet. Process an image or select Last run to review its HUD.\";$(\"hudreviewform\").classList.add(\"hidden\");$(\"hudreviewstatus\").textContent=\"\";$(\"hudvalue\").value=\"\";$(\"hudpanel\").classList.remove(\"hidden\");$(\"hudfields\").replaceChildren();$(\"hudnote\").textContent=\"Correction controls become available after processing a screenshot.\";$(\"downloadtxt\").disabled=true;nodeReset();data=null;feedbackState=null;feedbackLastSaveError=\"\";feedbackPendingRegions.clear();drawingMissing=false;draftBox=null;sha=\"\";activeRegion=\"\";$(\"results\").classList.add(\"hidden\");$(\"cards\").replaceChildren();$(\"overlay\").replaceChildren();$(\"missingpanel\").classList.add(\"hidden\");$(\"missingguide\").classList.add(\"hidden\");$(\"missinglist\").replaceChildren();$(\"feedbackmetrics\").textContent=\"\";$(\"feedbacksummary\").textContent=\"Feedback not loaded.\";$(\"sha\").textContent=\"—\";$(\"regioncount\").textContent=\"—\";$(\"multicount\").textContent=\"—\";$(\"phase\").textContent=\"Ready for an image\";$(\"phasepill\").textContent=\"Idle\";$(\"phasepill\").className=\"pill\";$(\"progress\").style.width=\"0%\";steps(0)}\nfunction steps(n){[\"upload\",\"localize\",\"rank\",\"refine\"].forEach(function(s,i){$(\"step-\"+s).className=\"step\"+(i<n?\" done\":i===n?\" active\":\"\")})}\nconst MAX_UPLOAD_BYTES=1000000,JPEG_TARGET_BYTES=970000,MAX_DECODED_PIXELS=12000000;\nfunction mb(n){return (n/1000000).toFixed(2)+\" MB\"}\nasync function sourceImage(f){\n if(typeof createImageBitmap===\"function\"){try{return await createImageBitmap(f,{imageOrientation:\"from-image\"})}catch(e){}}\n var u=URL.createObjectURL(f);try{return await new Promise(function(resolve,reject){var im=new Image();im.onload=function(){resolve(im)};im.onerror=function(){reject(new Error(\"This browser cannot decode the selected image. Try PNG, JPG or WebP.\"))};im.src=u})}finally{setTimeout(function(){URL.revokeObjectURL(u)},5000)}\n}\nfunction canvasJpeg(canvas,quality){return new Promise(function(resolve,reject){canvas.toBlob(function(blob){if(!blob||blob.type!==\"image/jpeg\")reject(new Error(\"Your browser could not encode this image as JPEG.\"));else resolve(blob)},\"image/jpeg\",quality)})}\nasync function compressToJpeg(f){\n var picture=await sourceImage(f);\n try{\n  var sw=picture.width||picture.naturalWidth,sh=picture.height||picture.naturalHeight;\n  if(!Number.isFinite(sw)||!Number.isFinite(sh)||sw<64||sh<64)throw new Error(\"The screenshot image is too small or invalid.\");\n  var scale=Math.min(1,Math.sqrt(MAX_DECODED_PIXELS/(sw*sh)),10000/sw,10000/sh);\n  var w=Math.max(64,Math.floor(sw*scale)),h=Math.max(64,Math.floor(sh*scale));\n  var canvas=document.createElement(\"canvas\"),ctx=canvas.getContext(\"2d\",{alpha:false});\n  if(!ctx)throw new Error(\"Image conversion requires a browser with Canvas support.\");\n  for(var attempt=0;attempt<13;attempt++){\n   canvas.width=w;canvas.height=h;\n   ctx.fillStyle=\"#ffffff\";ctx.fillRect(0,0,w,h);ctx.drawImage(picture,0,0,w,h);\n   var lo=0.28,hi=0.95,chosen=null;\n   for(var n=0;n<9;n++){\n    var quality=n===0?0.85:(lo+hi)/2;\n    var blob=await canvasJpeg(canvas,quality);\n    if(blob.size<=JPEG_TARGET_BYTES){chosen={blob:blob,quality:quality};lo=quality}\n    else hi=quality;\n   }\n   if(chosen&&chosen.blob.size<=MAX_UPLOAD_BYTES)return {blob:chosen.blob,width:w,height:h,quality:chosen.quality,original_bytes:f.size};\n   if(w<64||h<64)break;\n   w=Math.max(64,Math.floor(w*0.78));h=Math.max(64,Math.floor(h*0.78));\n  }\n  throw new Error(\"Could not compress this image below 1 MB. Try a smaller image.\");\n }finally{if(typeof picture.close===\"function\")picture.close()}\n}\nfunction select(f){if(!f)return;\n if(!f.type.startsWith(\"image/\")&&!/\\.(png|jpe?g|webp|avif|heic|heif|gif|bmp)$/i.test(f.name)){log(\"Choose a supported image file.\",true);return}\n file=f;if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(f);$(\"previewimg\").src=url;\n $(\"filename\").textContent=f.name;$(\"filesize\").textContent=mb(f.size)+\" source\";\n $(\"submit\").disabled=!key;resetDisplay();log(\"Ready to convert \"+f.name+\" to JPEG, then upload at most 1 MB.\");\n}\n$(\"file\").onchange=function(e){select(e.target.files&&e.target.files[0])};\nvar drop=$(\"drop\");\n[\"dragenter\",\"dragover\"].forEach(function(t){drop.addEventListener(t,function(e){e.preventDefault();drop.classList.add(\"drag\")})});\n[\"dragleave\",\"drop\"].forEach(function(t){drop.addEventListener(t,function(e){e.preventDefault();drop.classList.remove(\"drag\")})});\ndrop.addEventListener(\"drop\",function(e){select(e.dataTransfer.files&&e.dataTransfer.files[0])});\n$(\"recent\").onclick=async function(){\n try{\n  if(!key)throw new Error(\"Unlock the site first.\");\n  if(pollTimer)clearTimeout(pollTimer);pollTimer=null;pollCount=0;lastRefine=0;\n  var response=await api(\"/api/recent\");\n  if(!response.runs||!response.runs.length)throw new Error(\"No recent uploaded screenshot was found.\");\n  var run=response.runs[0];\n  if(url)URL.revokeObjectURL(url);url=null;file=null;$(\"file\").value=\"\";$(\"previewimg\").removeAttribute(\"src\");$(\"filename\").textContent=\"Most recent upload\";\n  $(\"filesize\").textContent=(run.width||\"?\")+\" × \"+(run.height||\"?\");\n  resetDisplay();sha=run.sha256;$(\"sha\").textContent=sha.slice(0,12)+\"…\"+sha.slice(-7);\n  if(run.source_jpeg_sha256){var pic=await fetch(\"/api/preview?jpeg=\"+encodeURIComponent(run.source_jpeg_sha256),{headers:auth(),cache:\"no-store\"});if(pic.ok){url=URL.createObjectURL(await pic.blob());$(\"previewimg\").src=url}}\n  log(\"Loaded your latest screenshot. Reading recognition results for cards and selectable nodes.\");\n  nodeWatch();poll();loadHud(sha);\n }catch(e){log(\"Unable to open previous run: \"+e.message,true)}\n};\n$(\"clear\").onclick=function(){if(pollTimer)clearTimeout(pollTimer);pollTimer=null;file=null;if(url)URL.revokeObjectURL(url);url=null;$(\"file\").value=\"\";$(\"filename\").textContent=\"No image selected\";$(\"filesize\").textContent=\"\";$(\"submit\").disabled=true;resetDisplay();log(\"Select a screenshot to start.\")};\n// The overlay collects image-space coordinates only. All crop extraction and\n// training happen on Cloudflare from the original screenshot PNG.\nlet hudDrawMode=false,hudDrawOrigin=null,hudDrawDraft=null,hudDrawDraftField=null,\n    hudDrawDims=null,hudDrawActiveSha=\"\",hudFallbackUrl=null;\nfunction hudDrawReset(){\n hudDrawMode=false;hudDrawOrigin=null;hudDrawDraft=null;hudDrawDraftField=null;\n hudDrawDims=null;hudDrawActiveSha=\"\";\n $(\"huddraw\").textContent=\"Draw HUD region\";\n $(\"hud-draw-layer\").classList.remove(\"active\");$(\"hud-draw-layer\").replaceChildren();\n $(\"huddrawlist\").replaceChildren();$(\"hudworkspace\").classList.add(\"hidden\");\n $(\"hudimage\").removeAttribute(\"src\");\n if(hudFallbackUrl){URL.revokeObjectURL(hudFallbackUrl);hudFallbackUrl=null}\n}\nasync function hudShowImage(currentSha){\n if(!currentSha||currentSha!==sha)return;\n try{\n  if(url){$(\"hudimage\").src=url;$(\"hudworkspace\").classList.remove(\"hidden\");return}\n  const r=await fetch(\"/api/node-choices/preview?sha=\"+encodeURIComponent(currentSha),{\n   headers:auth(),cache:\"no-store\"});\n  if(!r.ok)throw Error(\"No screenshot preview is available\");\n  const blob=await r.blob(),next=URL.createObjectURL(blob);\n  if(currentSha!==sha){URL.revokeObjectURL(next);return}\n  if(hudFallbackUrl)URL.revokeObjectURL(hudFallbackUrl);\n  hudFallbackUrl=next;$(\"hudimage\").src=next;$(\"hudworkspace\").classList.remove(\"hidden\");\n }catch(e){\n  if(currentSha===sha)$(\"huddrawstatus\").textContent=\"HUD screenshot preview unavailable: \"+e.message;\n }\n}\n$(\"hudimage\").onload=function(){\n if(!hudDrawDims&&this.naturalWidth>0&&this.naturalHeight>0)\n   hudDrawDims={width:this.naturalWidth,height:this.naturalHeight};\n hudDrawRender();\n};\nfunction hudDrawBoxForField(field){\n if(hudDrawDraft&&hudDrawDraftField===field)return {...hudDrawDraft};\n const b=hudData?.feedback?.annotations?.[field]?.bbox;\n return b?{x:b.x,y:b.y,width:b.width,height:b.height}:null;\n}\nfunction hudDrawLabel(field){\n return $(\"hudfield\").querySelector('option[value=\"'+field+'\"]')?.textContent||field.replaceAll(\"_\",\" \");\n}\nfunction hudDrawSetMode(enabled){\n hudDrawMode=!!enabled;hudDrawOrigin=null;\n $(\"hud-draw-layer\").classList.toggle(\"active\",hudDrawMode);\n $(\"huddraw\").textContent=hudDrawMode?\"Cancel HUD drawing\":\"Draw HUD region\";\n hudDrawRender();\n}\nfunction hudDrawStart(){\n if(!sha||!key){$(\"hudstatus\").textContent=\"Load and unlock a screenshot before drawing its HUD.\";return}\n if(!$(\"hudimage\").naturalWidth){\n   $(\"huddrawstatus\").textContent=\"The screenshot preview has not loaded. Use Load last screenshot or process an image.\";return;\n }\n if($(\"hudreviewform\").classList.contains(\"hidden\")){\n  $(\"hudreviewform\").classList.remove(\"hidden\");hudSelectField();\n }\n const activate=!hudDrawMode;hudDrawSetMode(activate);\n if(activate){\n  $(\"hudworkspace\").classList.remove(\"hidden\");\n  $(\"huddrawstatus\").textContent=\"Drag around the \"+hudDrawLabel($(\"hudfield\").value)+\n   \" visual on the screenshot. Then save its value or choose Save location only.\";\n  $(\"hudimage\").scrollIntoView({block:\"center\",behavior:\"auto\"});\n }else $(\"huddrawstatus\").textContent=\"Drawing cancelled. Previous saved boxes remain.\";\n}\n$(\"huddraw\").onclick=hudDrawStart;\nfunction hudDrawPoint(e){\n const rect=$(\"hud-draw-layer\").getBoundingClientRect();\n if(!hudDrawDims||!rect.width||!rect.height)return null;\n return {\n  x:Math.max(0,Math.min(hudDrawDims.width,\n    Math.round((e.clientX-rect.left)*hudDrawDims.width/rect.width))),\n  y:Math.max(0,Math.min(hudDrawDims.height,\n    Math.round((e.clientY-rect.top)*hudDrawDims.height/rect.height)))\n };\n}\nfunction hudDrawRegion(a,b){\n return a&&b?{x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),\n  width:Math.abs(a.x-b.x),height:Math.abs(a.y-b.y)}:null;\n}\nfunction hudDrawRender(){\n const layer=$(\"hud-draw-layer\"),list=$(\"huddrawlist\");\n layer.replaceChildren();list.replaceChildren();\n if(!hudDrawDims?.width||!hudDrawDims?.height)return;\n const annotations=hudData?.feedback?.annotations||{},field=$(\"hudfield\").value;\n function addBox(b,label,cls){\n  if(!b)return;\n  const el=document.createElement(\"div\");el.className=\"hud-draw-box \"+cls;\n  el.textContent=label;\n  el.style.left=b.x/hudDrawDims.width*100+\"%\";\n  el.style.top=b.y/hudDrawDims.height*100+\"%\";\n  el.style.width=b.width/hudDrawDims.width*100+\"%\";\n  el.style.height=b.height/hudDrawDims.height*100+\"%\";\n  layer.append(el);\n }\n for(const [name,annotation] of Object.entries(annotations)){\n  if(!annotation?.bbox)continue;\n  addBox(annotation.bbox,hudDrawLabel(name),name===field?\"current\":\"saved\");\n  const chip=document.createElement(\"span\");chip.className=\"hud-draw-chip\";\n  chip.textContent=hudDrawLabel(name)+\" · saved\";list.append(chip);\n }\n const vision=hudData?.visual_recognition_candidates;\n if(vision?.hero?.bbox&&!annotations.hero?.bbox)\n   addBox(vision.hero.bbox,\"? \"+vision.hero.name,\"suggested\");\n for(const candidate of vision?.skills||[]){\n   if(candidate.top?.name&&candidate.bbox&&!annotations[candidate.field]?.bbox)\n     addBox(candidate.bbox,\"? \"+candidate.top.name,\"suggested\");\n }\n if(hudDrawDraft&&hudDrawDraftField===field)\n  addBox(hudDrawDraft,\"NEW: \"+hudDrawLabel(field),\"draft\");\n}\nconst hudLayer=$(\"hud-draw-layer\");\nhudLayer.addEventListener(\"pointerdown\",e=>{\n if(!hudDrawMode||e.button!==0||!hudDrawDims)return;\n const p=hudDrawPoint(e);if(!p)return;\n e.preventDefault();hudDrawOrigin={point:p,pointerId:e.pointerId};\n hudDrawDraft={x:p.x,y:p.y,width:0,height:0};hudDrawDraftField=$(\"hudfield\").value;\n hudLayer.setPointerCapture(e.pointerId);hudDrawRender();\n});\nhudLayer.addEventListener(\"pointermove\",e=>{\n if(!hudDrawMode||!hudDrawOrigin||hudDrawOrigin.pointerId!==e.pointerId)return;\n const p=hudDrawPoint(e);if(!p)return;\n e.preventDefault();hudDrawDraft=hudDrawRegion(hudDrawOrigin.point,p);hudDrawRender();\n});\nhudLayer.addEventListener(\"pointercancel\",e=>{\n if(!hudDrawOrigin||hudDrawOrigin.pointerId!==e.pointerId)return;\n hudDrawOrigin=null;hudDrawDraft=null;hudDrawDraftField=null;hudDrawSetMode(false);\n});\nhudLayer.addEventListener(\"pointerup\",e=>{\n if(!hudDrawMode||!hudDrawOrigin||hudDrawOrigin.pointerId!==e.pointerId)return;\n const p=hudDrawPoint(e),b=hudDrawRegion(hudDrawOrigin.point,p);\n hudDrawOrigin=null;\n if(hudLayer.hasPointerCapture(e.pointerId))hudLayer.releasePointerCapture(e.pointerId);\n if(!b||b.width<10||b.height<10){\n  hudDrawDraft=null;hudDrawDraftField=null;hudDrawSetMode(false);\n  $(\"huddrawstatus\").textContent=\"Rectangle too small. Draw at least 10 × 10 screenshot pixels.\";\n  return;\n }\n hudDrawDraft=b;hudDrawDraftField=$(\"hudfield\").value;hudDrawSetMode(false);\n $(\"huddrawstatus\").textContent=\"Unsaved \"+hudDrawLabel(hudDrawDraftField)+\n  \" rectangle: \"+b.width+\" × \"+b.height+\n  \" pixels. Enter its value and Save correction + location, or Save location only.\";\n $(\"hudvalue\").focus();\n});\n\nasync function loadHud(currentSha){\n if(!currentSha||!key)return;\n $(\"hudstatus\").textContent=\"Reading HUD recognition for screenshot \"+currentSha.slice(0,12)+\"…\";\n $(\"hudreview\").disabled=false;$(\"huddraw\").disabled=false;\n hudData={screen_layout:\"loading\"};hudDrawActiveSha=currentSha;\n void hudShowImage(currentSha);\n try{\n   const report=await api(\"/api/hud?sha=\"+encodeURIComponent(currentSha));\n   if(sha!==currentSha)return;\n   hudData=report;\n   if(report.pixel_size?.width>0&&report.pixel_size?.height>0)\n     hudDrawDims={width:report.pixel_size.width,height:report.pixel_size.height};\n   hudDrawRender();\n   $(\"hudstatus\").textContent=report.screen_layout===\"board_hud_detected\"\n     ?\"HUD results loaded. Review any incorrect or missing values below.\"\n     :\"HUD layout not recognized. You can still correct visible values; training examples for unknown layouts are quarantined.\";\n   const fields=$(\"hudfields\");fields.replaceChildren();\n   function row(title,value){\n     const name=document.createElement(\"span\"),result=document.createElement(\"b\");\n     name.textContent=title;result.textContent=value;\n     fields.append(name,result);\n   }\n   function v(n){return Number.isInteger(n)?String(n):\"Unknown\"}\n   row(\"Day\",v(report.day));\n   row(\"Hour · clock ticks\",v(report.hour));\n   row(\"Victories\",v(report.victories?.wins));\n   row(\"Losses · calculated from Day − Victories\",v(report.victories?.losses));\n   row(\"Prestige\",Number.isInteger(report.prestige?.current)?v(report.prestige.current)+\n     (Number.isInteger(report.prestige?.max)?\"/\"+report.prestige.max:\"\"):\"Unknown\");\n   row(\"Bank · Gold\",v(report.bank?.gold));\n   row(\"Bank · Income\",Number.isInteger(report.bank?.income)?\"+\"+report.bank.income:\"Unknown\");\n   row(\"Current health\",v(report.health?.current));\n   const vision=report.visual_recognition_candidates;\n   row(\"Character\",report.hero?.identity||(vision?.hero?.name?\n     vision.hero.name+\" · unverified visual candidate\":\"Not identified\"));\n   row(\"Hero level\",v(report.hero?.level));\n   const skillNames=new Map();\n   (report.skills||[]).forEach((x,i)=>{if(x.identity)skillNames.set(i+1,x.identity)});\n   for(const candidate of vision?.skills||[]){\n     if(candidate.top?.name&&!skillNames.has(candidate.slot))\n       skillNames.set(candidate.slot,candidate.top.name+\" · unverified visual candidate\");\n   }\n   row(\"Skills\",skillNames.size?[...skillNames.entries()].sort((a,b)=>a[0]-b[0])\n     .map(([slot,name])=>\"Skill \"+slot+\": \"+name).join(\"; \"):\"Not yet identified\");\n   const reviewed=Object.keys(report.feedback?.annotations||{});\n   $(\"hudreviewstatus\").textContent=reviewed.length?\n     reviewed.length+\" field(s) reviewed and saved.\":\"No HUD fields reviewed yet.\";\n   $(\"hudnote\").textContent=\"Hour is a clock-tick count. Losses are calculated, not separately recognized. Hero and skill art matches are unverified visual suggestions from other screenshots. \"+\n     Object.keys(report.shadow_hypotheses||{}).length+\" shadow suggestion(s).\";\n }catch(e){\n   if(sha===currentSha){\n     hudData={screen_layout:\"unavailable\"};\n     $(\"hudfields\").replaceChildren();\n     $(\"hudstatus\").textContent=\"HUD extraction returned an error. You can still attempt a manual review.\";\n     $(\"hudnote\").textContent=\"HUD extraction unavailable: \"+e.message;\n     $(\"hudreview\").disabled=false;\n     $(\"huddraw\").disabled=false;\n   }\n }\n}\nfunction hudValueFromReport(field){\n const r=hudData;if(!r)return null;\n const map={day:r.day,hour:r.hour,wins:r.victories?.wins,\n  prestige_current:r.prestige?.current,prestige_max:r.prestige?.max,bank_gold:r.bank?.gold,\n  bank_income:r.bank?.income,health_current:r.health?.current,\n  hero_level:r.hero?.level,hero:r.hero?.identity,skill_1:r.skills?.[0]?.identity};\n const slot=/^skill_([1-8])$/.exec(field);\n return slot?r.skills?.[Number(slot[1])-1]?.identity??null:map[field]??null;\n}\nfunction hudSelectField(){\n const field=$(\"hudfield\").value,actual=hudData?.feedback?.annotations?.[field];\n const value=actual?.value??hudValueFromReport(field);\n $(\"hudvalue\").value=value===null||value===undefined?\"\":String(value);\n $(\"hudvalue\").placeholder=field===\"hero\"||field.startsWith(\"skill\")?\"e.g. Hero or skill name\":field===\"hour\"?\"Count illuminated clock ticks\":\"Enter the visible integer\";\n hudDrawDraft=null;hudDrawDraftField=null;hudDrawSetMode(false);hudDrawRender();\n const saved=actual?.bbox;\n $(\"huddrawstatus\").textContent=saved?\n   \"Saved bounds for \"+field+\": \"+saved.width+\" × \"+saved.height+\" pixels. You can redraw to replace them.\":\n   \"No saved bounds for \"+field+\". Click Draw HUD region, then drag on the screenshot.\";\n $(\"hudskillsuggest\").classList.toggle(\"hidden\",!field.startsWith(\"skill_\"));\n $(\"hudskillmatches\").replaceChildren();\n}\n$(\"hudreview\").onclick=function(){\n if(!sha||!key){$(\"hudstatus\").textContent=\"Unlock the Lab and process a screenshot (or choose Last run) first.\";return}\n $(\"hudreviewform\").classList.toggle(\"hidden\");\n if(!$(\"hudreviewform\").classList.contains(\"hidden\")){hudSelectField();$(\"hudvalue\").focus()}\n};\n$(\"hudfield\").onchange=hudSelectField;\n$(\"hudskillsuggest\").onclick=async function(){\n const field=$(\"hudfield\").value,bbox=hudDrawBoxForField(field),currentSha=sha;\n const panel=$(\"hudskillmatches\");panel.replaceChildren();\n if(!/^skill_[1-8]$/.test(field)||!bbox){panel.textContent=\"Choose a skill slot and draw its icon first.\";return}\n const button=$(\"hudskillsuggest\");button.disabled=true;\n panel.textContent=\"Matching your drawn icon against canonical skill artwork…\";\n try{\n  const result=await api(\"/api/hud-skill-rank\",{method:\"POST\",headers:Object.assign({\"Content-Type\":\"application/json\"},auth()),\n    body:JSON.stringify({sha256:currentSha,field,bbox})});\n  if(sha!==currentSha||$(\"hudfield\").value!==field)return;\n  panel.replaceChildren();\n  const p=document.createElement(\"p\");p.textContent=\"Visual suggestions only. Choose a name, verify it, then save the correction.\";panel.append(p);\n  for(const [i,item] of (result.top3||[]).entries()){\n   const choice=document.createElement(\"button\");choice.type=\"button\";choice.className=\"button secondary\";\n   choice.textContent=(i+1)+\". \"+item.name+\" · similarity \"+item.similarity.toFixed(3);\n   choice.onclick=()=>{$(\"hudvalue\").value=item.name;$(\"hudreviewstatus\").textContent=\"Candidate selected. Verify, then click Save correction + location.\"};\n   panel.append(choice);\n  }\n }catch(e){if(sha===currentSha)panel.textContent=\"Artwork matching unavailable: \"+e.message}\n finally{button.disabled=false}\n};\n$(\"hudlast\").onclick=function(){$(\"recent\").click()};\n$(\"hudlearning\").onclick=async function(){\n if(!key){$(\"hudstatus\").textContent=\"Unlock the private Lab to inspect its HUD learning corpus.\";return}\n $(\"hudnote\").textContent=\"Reading verified HUD learning corpus…\";\n try{\n  const r=await api(\"/api/hud-learning\");\n  const count=Object.values(r.fields||{}).reduce((n,x)=>n+x.human_verified_screenshots,0);\n  $(\"hudnote\").textContent=count+\" human-verified visual screenshot/field examples. \"+\n   \"New digits, hero portraits and skill art remain shadow references until tested against different scenes. \"+\n   \"Corpus counts are not an accuracy metric.\";\n }catch(e){$(\"hudnote\").textContent=\"Learning corpus unavailable: \"+e.message}\n};\nasync function hudSubmitReview(verdict){\n if(!sha||!key||hudReviewSaving)return;\n const target=sha,field=$(\"hudfield\").value,raw=$(\"hudvalue\").value.trim();\n let value=null;\n if(verdict===\"located\"&&!hudDrawBoxForField(field)){\n  $(\"hudreviewstatus\").textContent=\"Draw a rectangle before saving a HUD location.\";return;\n }\n if(verdict===\"corrected\"){\n  if(field===\"hero\"||field.startsWith(\"skill_\"))value=raw;\n  else{if(!/^\\d{1,6}$/.test(raw)){ $(\"hudreviewstatus\").textContent=\"Enter a nonnegative integer.\";return; }value=Number(raw)}\n }\n hudReviewSaving=true;\n const controls=[\"hudsave\",\"hudconfirm\",\"hudunreadable\",\"hudclear\",\"hudlocate\",\"huddraw\",\"hudskillsuggest\"].map(x=>$(x));\n controls.forEach(x=>x.disabled=true);\n $(\"hudreviewstatus\").textContent=\"Saving \"+field+\" review…\";\n try{\n  const result=await api(\"/api/hud-feedback\",{\n   method:\"POST\",headers:Object.assign({\"Content-Type\":\"application/json\"},auth()),\n   body:JSON.stringify({sha256:target,field,verdict,...(verdict===\"corrected\"?{value}:{}),\n     ...(verdict===\"clear\"?{}:{bbox:hudDrawBoxForField(field)})})});\n  if(target!==sha)return;\n  hudDrawDraft=null;hudDrawDraftField=null;\n  await loadHud(target);\n  if(target===sha){\n   hudDrawRender();\n   $(\"hudreviewstatus\").textContent=\"Saved \"+field+\" permanently. Visual learning: \"+\n     result.training_status.replaceAll(\"_\",\" \")+\".\";\n  }\n\n }catch(e){if(target===sha)$(\"hudreviewstatus\").textContent=\"Review failed: \"+e.message}\n finally{hudReviewSaving=false;controls.forEach(x=>x.disabled=false)}\n}\n$(\"hudsave\").onclick=()=>hudSubmitReview(\"corrected\");\n$(\"hudlocate\").onclick=()=>hudSubmitReview(\"located\");\n$(\"hudconfirm\").onclick=()=>hudSubmitReview(\"confirmed\");\n$(\"hudunreadable\").onclick=()=>hudSubmitReview(\"not_readable\");\n$(\"hudclear\").onclick=()=>hudSubmitReview(\"clear\");\n$(\"hudvalue\").addEventListener(\"keydown\",e=>{\n if(e.key===\"Enter\"){e.preventDefault();hudSubmitReview(\"corrected\")}\n});\nasync function api(path,options){var r=await fetch(path,Object.assign({headers:auth(),cache:\"no-store\"},options||{}));var j=await r.json().catch(function(){return {error:\"Unexpected server response\"}});if(!r.ok)throw new Error(j.error||(\"HTTP \"+r.status));return j}\nfunction pretty(id){return (id||\"unknown\").replace(/^bazaar:item:/,\"\").split(\"-\").map(function(w){return w===\"ylw\"?\"YLW\":w.charAt(0).toUpperCase()+w.slice(1)}).join(\" \")}\nfunction showPhase(name,pill,progress,n){$(\"phase\").textContent=name;$(\"phasepill\").textContent=pill;$(\"phasepill\").className=\"pill\"+(pill===\"Complete\"?\" good\":\"\");$(\"progress\").style.width=String(progress)+\"%\";steps(n)}\nfunction rowSort(a,b){return (a.bbox.y-b.bbox.y)||a.bbox.x-b.bbox.x}\n\n// Human feedback is stored by Cloudflare R2, never inserted into recognition requests.\nfunction feedbackLabel(id){return catalogue?.find(x=>x.id===id)?.label||pretty(id)}\nasync function loadCatalogue(){\n if(catalogue)return catalogue;\n if(!cataloguePromise)cataloguePromise=api(\"/api/catalog\").then(x=>(catalogue=x.items||[])).catch(e=>{cataloguePromise=null;throw e});\n return cataloguePromise;\n}\nasync function loadFeedback(){\n if(!sha||!key||!data||data.phase!==\"complete\"||feedbackPendingCount)return;\n const expectedSha=sha;\n try{\n  const fresh=await api(\"/api/feedback?sha=\"+encodeURIComponent(expectedSha));\n  if(sha!==expectedSha||feedbackPendingCount)return;\n  feedbackState=fresh;refreshFeedbackLabels();\n }catch(e){log(\"Feedback could not be loaded: \"+e.message,true)}\n}\nfunction feedbackRegionStatus(annotation,regionId){\n if(!annotation)return {text:\"Not reviewed\",className:\"feedback-status\"};\n const unknown=annotation.verdict===\"incorrect\"&&!annotation.actual_canonical_id;\n const base=annotation.verdict===\"correct\"?\"✓ Confirmed correct\":annotation.verdict===\"incorrect\"?(unknown?\"✕ Prediction rejected · identity unknown\":\"✎ Correct identity: \"+feedbackLabel(annotation.actual_canonical_id)):\"× Not a playable card\";\n const pending=(feedbackPendingRegions.get(regionId)||0)>0;\n return {text:base+(pending?\" · Saving…\":\"\"),className:\"feedback-status \"+annotation.verdict+(unknown?\" unknown\":\"\")+(pending?\" pending\":\"\")};\n}\nfunction refreshFeedbackLabels(){\n document.querySelectorAll(\"#cards .card\").forEach(card=>{\n  const badge=card.querySelector(\".feedback-status\");\n  if(!badge)return;\n  const status=feedbackRegionStatus(feedbackState?.annotations?.[card.dataset.id],card.dataset.id);\n  badge.className=status.className;badge.textContent=status.text;\n });\n document.querySelectorAll(\"#overlay .outline.missing\").forEach(o=>o.remove());\n if(data&&feedbackState?.missing)drawMissingOverlay();\n updateFeedbackSummary();\n}\nfunction optimisticFeedback(annotations){\n if(!feedbackState)feedbackState={annotations:{},missing:[],coverage_confirmed:false,evaluation:null};\n if(!feedbackState.annotations)feedbackState.annotations={};\n if(!feedbackState.missing)feedbackState.missing=[];\n for(const a of annotations){\n  if(a.type===\"region\"){\n   const row=data.regions.find(r=>r.id===a.region_id);\n   if(!row)continue;\n   const rank=row.fusion?.length?row.fusion:row.top16||[];\n   const actual=a.verdict===\"correct\"?rank[0]?.canonical_entity_id||null:a.verdict===\"incorrect\"?a.actual_canonical_id:null;\n   feedbackState.annotations[a.region_id]={verdict:a.verdict,actual_canonical_id:actual,client_optimistic:true};\n   feedbackPendingRegions.set(a.region_id,(feedbackPendingRegions.get(a.region_id)||0)+1);\n  }else if(a.type===\"coverage\"){feedbackState.coverage_confirmed=a.complete}\n  else if(a.type===\"missing\"){\n   if(a.action===\"remove\")feedbackState.missing=feedbackState.missing.filter(v=>v.manual_id!==a.manual_id);\n   else feedbackState.missing.push({manual_id:\"pending-\"+Math.random().toString(36).slice(2),bbox:{...a.bbox},actual_canonical_id:a.actual_canonical_id||null});\n  }\n }\n}\nfunction quickFeedbackCounts(){\n const rows=data?.regions||[],annotations=feedbackState?.annotations||{},missing=feedbackState?.missing||[];\n const counts={detected_regions:rows.length,reviewed_detected:0,correct_top1:0,wrong_top1:0,wrong_identity_unknown:0,known_identity_reviews:0,false_positive_boxes:0,manual_missed_cards:missing.length,true_detected_reviews:0,truth_in_top3:0};\n for(const row of rows){\n  const a=annotations[row.id];if(!a)continue;\n  counts.reviewed_detected++;\n  if(a.verdict===\"not_card\"){counts.false_positive_boxes++;continue}\n  counts.true_detected_reviews++;\n  if(a.verdict===\"incorrect\"&&!a.actual_canonical_id){counts.wrong_top1++;counts.wrong_identity_unknown++;continue}\n  counts.known_identity_reviews++;\n  const rank=row.fusion?.length?row.fusion:row.top16||[];\n  if(rank[0]?.canonical_entity_id===a.actual_canonical_id)counts.correct_top1++;else counts.wrong_top1++;\n  if(rank.slice(0,3).some(x=>x.canonical_entity_id===a.actual_canonical_id))counts.truth_in_top3++;\n }\n return counts;\n}\n// Optimistic response is synchronous, but the R2 event must finish saving.\n// Serialize requests to retain human correction order. Never re-render another open editor on network completion.\nfunction saveFeedback(annotations){\n if(!sha||!data||data.phase!==\"complete\")return;\n const targetSha=sha,body=annotations.map(a=>({...a,...(a.bbox?{bbox:{...a.bbox}}:{})}));\n feedbackPendingCount++;feedbackLastSaveError=\"\";\n optimisticFeedback(body);draftBox=null;$(\"missingpanel\").classList.add(\"hidden\");\n render(data); // immediate visual result before the first network await\n feedbackQueued=feedbackQueued.catch(()=>{}).then(async()=>{\n  try{\n   const result=await api(\"/api/feedback\",{method:\"POST\",headers:Object.assign({\"Content-Type\":\"application/json\"},auth()),body:JSON.stringify({sha256:targetSha,annotations:body})});\n   if(!result?.ok||result.saved_events!==body.length)throw Error(\"The server did not confirm all annotations.\");\n   if(sha===targetSha)log(\"Saved \"+body.length+\" annotation\"+(body.length===1?\"\":\"s\")+\" to Cloudflare R2.\");\n  }catch(e){\n   feedbackLastSaveError=e.message;\n   if(sha===targetSha)log(\"Feedback save failed: \"+e.message+\". The unsaved label will be rechecked.\",true);\n  }finally{\n   feedbackPendingCount=Math.max(0,feedbackPendingCount-1);\n   for(const a of body)if(a.type===\"region\"){\n     const n=Math.max(0,(feedbackPendingRegions.get(a.region_id)||1)-1);\n     if(n)feedbackPendingRegions.set(a.region_id,n);else feedbackPendingRegions.delete(a.region_id);\n   }\n   if(sha===targetSha){\n     refreshFeedbackLabels();\n     if(!feedbackPendingCount){\n       try{await loadFeedback()}catch(_){}\n       if(feedbackLastSaveError)log(\"Some feedback could not be saved. Review the labels and retry.\",true);\n     }\n   }\n  }\n });\n}\nfunction makeFeedbackButton(text,cls,handler){\n const b=document.createElement(\"button\");b.type=\"button\";b.className=cls;b.textContent=text;\n b.onclick=function(e){e.preventDefault();e.stopPropagation();handler()};return b;\n}\nfunction normalizeItemName(text){\n return String(text||\"\").toLowerCase().normalize(\"NFKC\").replace(/[‐‑‒–—]/g,\"-\").replace(/[^a-z0-9]+/g,\" \").trim().replace(/\\s+/g,\" \");\n}\nfunction picker(parent,onChoose,onSubmit){\n const label=document.createElement(\"label\");label.textContent=\"Type a card name or choose a suggestion\";parent.append(label);\n const input=document.createElement(\"input\");input.className=\"feedback-input\";input.placeholder=\"e.g. Signet Ring\";input.autocomplete=\"off\";input.spellcheck=false;parent.append(input);\n const options=document.createElement(\"div\");options.className=\"feedback-suggestions\";parent.append(options);\n const info=document.createElement(\"p\");info.className=\"feedback-help\";info.textContent=\"Enter the full name, then press Enter or Save. Spaces work normally.\";parent.append(info);\n let chosen=null;\n function select(item){\n   chosen=item;input.value=item.label;options.replaceChildren();onChoose(chosen);\n   info.textContent=\"Selected: \"+item.label+\" · ready to save\";\n }\n function show(){\n   options.replaceChildren();\n   const text=normalizeItemName(input.value);\n   chosen=null;\n   if(!catalogue||!text){onChoose(null);return}\n   const exact=catalogue.find(x=>normalizeItemName(x.label)===text||normalizeItemName(x.id.replace(/^bazaar:item:/,\"\"))===text);\n   if(exact){chosen=exact;onChoose(exact);info.textContent=\"Exact card matched · press Enter or Save\";return}\n   onChoose(null);info.textContent=\"Select the matching result to save its canonical identity.\";\n   const results=catalogue.filter(x=>normalizeItemName(x.label).includes(text)||normalizeItemName(x.id).includes(text)).slice(0,8);\n   for(const item of results){\n     const b=document.createElement(\"button\");b.type=\"button\";b.className=\"candidate-option\";\n     const title=document.createElement(\"span\");title.textContent=item.label;\n     const id=document.createElement(\"small\");id.textContent=item.id;b.append(title,id);\n     b.onclick=e=>{e.preventDefault();e.stopPropagation();select(item)};options.append(b);\n   }\n }\n input.addEventListener(\"input\",show);\n input.addEventListener(\"keydown\",e=>{\n   e.stopPropagation(); // the parent card is a keyboard-activated button\n   if(e.key!==\"Enter\")return; e.preventDefault();\n   if(chosen){if(onSubmit)onSubmit(chosen);return}\n   const first=options.querySelector(\".candidate-option\");\n   if(first){first.click();if(onSubmit&&chosen)onSubmit(chosen)}\n });\n loadCatalogue().then(show).catch(e=>{info.textContent=\"Catalogue unavailable: \"+e.message});\n return {input,getSelected:()=>chosen};\n}\nfunction correctionEditor(item,card){\n document.querySelectorAll(\".feedback-correction\").forEach(x=>x.remove());\n const box=document.createElement(\"div\");box.className=\"feedback-correction\";\n box.onclick=e=>e.stopPropagation();box.onkeydown=e=>e.stopPropagation();\n let save;\n function submit(selected){\n   if(!selected)return;\n   const current=data?.regions?.find(x=>x.id===item.id);\n   const prediction=(current?.fusion?.length?current.fusion:current?.top16||[])[0]?.canonical_entity_id;\n   if(selected.id===prediction){\n     saveFeedback([{type:\"region\",region_id:item.id,verdict:\"correct\"}]);return;\n   }\n   saveFeedback([{type:\"region\",region_id:item.id,verdict:\"incorrect\",actual_canonical_id:selected.id}]);\n }\n const p=picker(box,chosen=>{if(save)save.disabled=!chosen},submit);\n save=makeFeedbackButton(\"Save corrected identity\",\"wrong\",()=>submit(p.getSelected()));\n save.disabled=true;\n const row=document.createElement(\"div\");row.className=\"feedback-actions\";row.append(save);\n row.append(makeFeedbackButton(\"Save wrong · name unknown\",\"wrong-unknown\",()=>saveFeedback([{type:\"region\",region_id:item.id,verdict:\"incorrect\"}])));\n row.append(makeFeedbackButton(\"Cancel\",\"\",()=>box.remove()));box.append(row);\n card.append(box);p.input.focus();\n}\nfunction drawMissingOverlay(){\n if(!data||!feedbackState?.missing)return;\n const W=data.width,H=data.height;\n for(const item of feedbackState.missing){\n   const o=document.createElement(\"div\");o.className=\"outline missing\";o.dataset.number=\"!\";\n   o.style.left=item.bbox.x/W*100+\"%\";o.style.top=item.bbox.y/H*100+\"%\";\n   o.style.width=item.bbox.width/W*100+\"%\";o.style.height=item.bbox.height/H*100+\"%\";\n   o.title=\"User-marked missed card: \"+(item.actual_canonical_id?pretty(item.actual_canonical_id):\"Unidentified\");\n   $(\"overlay\").append(o);\n }\n}\nfunction updateFeedbackSummary(){\n const el=$(\"feedbacksummary\");if(!el)return;\n const ev=feedbackState?.evaluation,counts=data?quickFeedbackCounts():null;\n const coverage=feedbackState?.coverage_confirmed===true;\n const fullyReviewed=counts?.reviewed_detected===counts?.detected_regions;\n const truthTotal=(counts?.true_detected_reviews||0)+(counts?.manual_missed_cards||0);\n const metrics={reviewed_top1_accuracy:counts?.true_detected_reviews?counts.correct_top1/counts.true_detected_reviews:null,localization_recall:coverage&&fullyReviewed&&truthTotal?counts.true_detected_reviews/truthTotal:null,evaluation_complete:coverage&&fullyReviewed&&!counts?.wrong_identity_unknown&&!(feedbackState?.missing||[]).some(x=>!x.actual_canonical_id)};\n if(!counts){el.textContent=\"Review predictions: Correct / Incorrect / Not a card. Every response becomes a permanent evaluation fixture.\";return}\n let s=counts.reviewed_detected+\" / \"+counts.detected_regions+\" detected regions reviewed · \"+\n counts.correct_top1+\" correct · \"+counts.wrong_top1+\" incorrect (\"+counts.wrong_identity_unknown+\" names unknown) · \"+\n counts.false_positive_boxes+\" not cards · \"+counts.manual_missed_cards+\" missed\";\n if(coverage)s+=\" · Full card coverage reviewed\";\n if(feedbackPendingCount)s+=\" · Saving \"+feedbackPendingCount+\"…\";\n el.textContent=s;\n const p=$(\"feedbackmetrics\");p.textContent=\"Evaluation: \"+\n (metrics.reviewed_top1_accuracy===null?\"No verified card identities yet\":(100*metrics.reviewed_top1_accuracy).toFixed(1)+\"% top-1 on reviewed real cards\")+\n (metrics.localization_recall===null?\" · Localization recall not yet confirmed\":\" · Localization recall \"+(100*metrics.localization_recall).toFixed(1)+\"%\")+\n \" · \"+(metrics.evaluation_complete?\"All regions and identities reviewed\":coverage&&fullyReviewed?\"All card locations reviewed; identities still unknown\":\"Partial annotations; not an overall accuracy claim\")+\".\";\n $(\"coverage\").classList.toggle(\"coverage-done\",coverage);\n $(\"coverage\").textContent=coverage?\"Card locations reviewed ✓\":\"All card locations reviewed\";\n $(\"confirmall\").disabled=!data||data.phase!==\"complete\"||counts.reviewed_detected===counts.detected_regions;\n $(\"rejectremaining\").disabled=$(\"confirmall\").disabled;\n const list=$(\"missinglist\");list.replaceChildren();\n for(const m of feedbackState?.missing||[]){\n   const entry=document.createElement(\"div\");entry.className=\"missing-entry\";\n   const title=document.createElement(\"span\");title.textContent=\"Missed: \"+(m.actual_canonical_id?pretty(m.actual_canonical_id):\"Unidentified card\");\n   const remove=makeFeedbackButton(\"Remove\",\"feedback-remove\",()=>saveFeedback([{type:\"missing\",action:\"remove\",manual_id:m.manual_id}]));\n   entry.append(title,remove);list.append(entry);\n }\n}\nfunction addFeedbackToCard(item,card){\n const annotation=feedbackState?.annotations?.[item.id];\n const label=document.createElement(\"div\");\n const feedbackDisplay=feedbackRegionStatus(annotation,item.id);\n label.className=feedbackDisplay.className;label.textContent=feedbackDisplay.text;\n card.append(label);\n if(data?.phase!==\"complete\")return;\n const buttons=document.createElement(\"div\");buttons.className=\"feedback-actions\";\n buttons.append(makeFeedbackButton(\"✓ Correct\",\"correct\",()=>saveFeedback([{type:\"region\",region_id:item.id,verdict:\"correct\"}])));\n buttons.append(makeFeedbackButton(\"✕ Wrong · name unknown\",\"wrong-unknown\",()=>saveFeedback([{type:\"region\",region_id:item.id,verdict:\"incorrect\"}])));\n buttons.append(makeFeedbackButton(\"✎ Pick correct name\",\"wrong\",()=>correctionEditor(item,card)));\n buttons.append(makeFeedbackButton(\"× Not a card\",\"not-card\",()=>saveFeedback([{type:\"region\",region_id:item.id,verdict:\"not_card\"}])));\n card.append(buttons);\n}\nfunction saveManualPanel(){\n const box=$(\"missingpanel\");box.replaceChildren();box.classList.remove(\"hidden\");\n const heading=document.createElement(\"p\");heading.textContent=\"Missed card box: \"+draftBox.width+\" × \"+draftBox.height+\" px\";box.append(heading);\n let selected=null;\n const pick=picker(box,choice=>{selected=choice});\n const info=document.createElement(\"p\");info.className=\"feedback-help\";info.textContent=\"Choose a canonical card if you know it. Otherwise save it as an unidentified missed card for follow-up.\";\n box.append(info);\n const buttons=document.createElement(\"div\");buttons.className=\"feedback-actions\";\n buttons.append(makeFeedbackButton(\"Save missed card\",\"wrong\",()=>saveFeedback([{type:\"missing\",action:\"add\",bbox:draftBox,actual_canonical_id:selected?.id||null}])));\n buttons.append(makeFeedbackButton(\"Cancel\",\"\",()=>{draftBox=null;box.classList.add(\"hidden\");render(data)}));\n box.append(buttons);pick.input.focus();\n}\nfunction enableMissingDraw(){\n if(!data||data.phase!==\"complete\"){log(\"Wait for completed recognition before marking missing cards.\",true);return}\n if(!$(\"previewimg\").naturalWidth){log(\"The screenshot preview is unavailable.\",true);return}\n drawingMissing=!drawingMissing;$(\"overlay\").classList.toggle(\"draw-mode\",drawingMissing);\n $(\"missingguide\").classList.toggle(\"hidden\",!drawingMissing);\n $(\"markmissing\").textContent=drawingMissing?\"Cancel drawing\":\"Mark a missed card\";\n}\nfunction mousePos(e,rect){\n return {x:Math.max(0,Math.min(rect.width,e.clientX-rect.left)),y:Math.max(0,Math.min(rect.height,e.clientY-rect.top))};\n}\n$(\"overlay\").addEventListener(\"pointerdown\",function(e){\n if(!drawingMissing||!data)return;\n e.preventDefault();const rect=this.getBoundingClientRect();drawStart=mousePos(e,rect);\n try{this.setPointerCapture(e.pointerId)}catch(_){}\n});\n$(\"overlay\").addEventListener(\"pointerup\",function(e){\n if(!drawingMissing||!drawStart||!data)return;\n e.preventDefault();\n const rect=this.getBoundingClientRect(),pos=mousePos(e,rect),sx=data.width/rect.width,sy=data.height/rect.height;\n const x=Math.round(Math.min(drawStart.x,pos.x)*sx),y=Math.round(Math.min(drawStart.y,pos.y)*sy);\n const width=Math.max(0,Math.round(Math.abs(drawStart.x-pos.x)*sx)),height=Math.max(0,Math.round(Math.abs(drawStart.y-pos.y)*sy));\n drawStart=null;enableMissingDraw();\n if(width<14||height<14){log(\"Draw a larger rectangle around the missed card.\",true);return}\n draftBox={x,y,width:Math.min(width,data.width-x),height:Math.min(height,data.height-y)};\n render(data);saveManualPanel();\n});\n$(\"confirmall\").onclick=function(){\n if(!data||data.phase!==\"complete\"||feedbackBusy)return;\n const unreviewed=data.regions.filter(x=>!feedbackState?.annotations?.[x.id]);\n if(!unreviewed.length){log(\"Every detected region has already been reviewed.\");return}\n if(!confirm(\"Confirm that all \"+unreviewed.length+\" unreviewed detected regions are correctly identified? This does not claim there are no missing cards.\"))return;\n saveFeedback(unreviewed.map(x=>({type:\"region\",region_id:x.id,verdict:\"correct\"})));\n};\n$(\"rejectremaining\").onclick=function(){\n if(!data||data.phase!==\"complete\"||feedbackPendingCount)return;\n const unreviewed=data.regions.filter(x=>!feedbackState?.annotations?.[x.id]);\n if(!unreviewed.length){log(\"No unreviewed regions remain.\");return}\n if(unreviewed.length>40){log(\"Too many unreviewed regions for one save; review individually.\",true);return}\n if(!confirm(\"Mark all \"+unreviewed.length+\" unreviewed detected regions as incorrect, with the true identities unknown? You can name them later.\"))return;\n saveFeedback(unreviewed.map(x=>({type:\"region\",region_id:x.id,verdict:\"incorrect\"})));\n};\n$(\"markmissing\").onclick=enableMissingDraw;\n$(\"coverage\").onclick=function(){\n if(feedbackBusy||!data||data.phase!==\"complete\")return;\n const active=feedbackState?.coverage_confirmed;\n if(!active&&!confirm(\"Have you checked the entire screenshot and marked every missed card? This confirms card-location review, separately from identity accuracy.\"))return;\n saveFeedback([{type:\"coverage\",complete:!active}]);\n};\n\n// Screenshot Lab node-choice reviewer. Recognition and feedback both run server-side.\n// The browser renders the saved node boxes; it never assigns a canonical ID itself.\nlet nodeLastPhase=\"idle\";\nfunction nodePretty(id){\n return String(id||\"unknown\").replace(/^bazaar:(merchant|event|location|trainer):/,\"\")\n  .split(\"-\").map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join(\" \");\n}\nfunction nodeText(text,cls,tag=\"div\"){\n const e=document.createElement(tag);if(cls)e.className=cls;e.textContent=text;return e;\n}\nfunction nodeMessage(message,error=false){\n const e=$(\"nodephase\");e.textContent=message;\n e.classList.toggle(\"error\",error);\n}\nfunction nodeReset(){\n nodeDrawReset();\n if(nodePollTimer)clearTimeout(nodePollTimer);\n nodePollTimer=null;nodeData=null;nodeFeedback=null;nodeActiveSlot=\"\";nodeSavingSlots.clear();nodeLastPhase=\"idle\";\n $(\"nodepanel\").classList.add(\"hidden\");\n $(\"node-analyze\").textContent=\"Analyze nodes\";\n const miss=$(\"node-report-miss\");if(miss){miss.classList.add(\"hidden\");miss.disabled=false;}\n $(\"nodeoverlay\").replaceChildren();$(\"nodecards\").replaceChildren();\n $(\"nodephase\").textContent=\"\";\n $(\"node-analyze\").classList.remove(\"hidden\");\n $(\"nodeimage\").removeAttribute(\"src\");\n if(nodeFixtureUrl){URL.revokeObjectURL(nodeFixtureUrl);nodeFixtureUrl=null}\n}\nasync function nodeImageForCurrent(currentSha){\n if(!currentSha||currentSha!==sha)return;\n if(url){$(\"nodeimage\").src=url;return}\n try{\n  const pic=await fetch(\"/api/node-choices/preview?sha=\"+encodeURIComponent(currentSha),\n    {headers:auth(),cache:\"no-store\"});\n  if(!pic.ok)throw Error(\"Screenshot preview unavailable\");\n  const next=URL.createObjectURL(await pic.blob());\n  if(sha!==currentSha){URL.revokeObjectURL(next);return}\n  if(nodeFixtureUrl)URL.revokeObjectURL(nodeFixtureUrl);\n  nodeFixtureUrl=next;$(\"nodeimage\").src=next;\n }catch(e){nodeMessage(\"Node results are available, but the screenshot preview failed: \"+e.message,true)}\n}\nasync function nodeLoadCatalogue(){\n if(nodeCatalogueEntries)return nodeCatalogueEntries;\n if(!nodeCataloguePromise)nodeCataloguePromise=\n  api(\"/api/node-catalog\").then(v=>(nodeCatalogueEntries=v.items||[]))\n   .catch(e=>{nodeCataloguePromise=null;throw e});\n return nodeCataloguePromise;\n}\nasync function nodeFetchFeedback(currentSha){\n try{\n  const response=await api(\"/api/node-feedback?sha=\"+encodeURIComponent(currentSha));\n  if(sha!==currentSha)return;\n  nodeFeedback=response;nodeRender();\n }catch(e){if(sha===currentSha)nodeMessage(\"Node feedback could not load: \"+e.message,true)}\n}\nfunction nodeVerdictText(slot){\n const item=nodeFeedback?.annotations?.[slot];\n if(!item)return \"Not reviewed\";\n const s=item.verdict===\"correct\"?\"✓ Confirmed correct\":\n   item.verdict===\"incorrect\"?\"✓ Corrected to \"+nodePretty(item.actual_canonical_id):\n   \"× Not a node choice\";\n return s+(nodeSavingSlots.has(slot)?\" · Saving…\":\"\");\n}\nfunction nodeButton(label,handler,className=\"\"){\n const b=document.createElement(\"button\");b.type=\"button\";b.className=\"button secondary \"+className;b.textContent=label;\n b.addEventListener(\"click\",e=>{e.preventDefault();e.stopPropagation();handler()});\n return b;\n}\nfunction nodeSubmitFeedback(slot,verdict,actual=null,extra=null){\n const current=sha,choice=nodeData?.choices?.find(x=>x.slot===slot);\n if(!current||!choice)return;\n const old=nodeFeedback?.annotations?.[slot]||null;\n if(!nodeFeedback)nodeFeedback={annotations:{},evaluation:null};\n if(!nodeFeedback.annotations)nodeFeedback.annotations={};\n const canonical=verdict===\"correct\"?choice.predicted_id:verdict===\"incorrect\"?actual:null;\n nodeFeedback.annotations[slot]={verdict,actual_canonical_id:canonical,pending:true};\n nodeSavingSlots.add(slot);nodeRender();nodeMessage(\"Saving \"+slot+\" node feedback…\");\n const payload=Object.assign({sha256:current,slot,verdict,actual_canonical_id:actual},extra||{});\n api(\"/api/node-feedback\",{method:\"POST\",\n  headers:Object.assign({\"Content-Type\":\"application/json\"},auth()),\n  body:JSON.stringify(payload)})\n .then(result=>{\n   if(sha!==current)return;\n   nodeFeedback=result;nodeSavingSlots.delete(slot);\n   if(extra?.new_entity_name){nodeCatalogueEntries=null;nodeCataloguePromise=null;}\n   nodeMessage(\"Saved \"+slot+\" node feedback permanently in Cloudflare R2.\");\n   nodeRender();\n }).catch(e=>{\n   if(sha!==current)return;\n   if(old)nodeFeedback.annotations[slot]=old;\n   else delete nodeFeedback.annotations[slot];\n   nodeSavingSlots.delete(slot);nodeMessage(\"Save failed: \"+e.message,true);nodeRender();\n });\n}\nfunction nodeCorrectionEditor(choice,card){\n document.querySelectorAll(\".node-correction\").forEach(x=>x.remove());\n const panel=document.createElement(\"div\");panel.className=\"node-correction\";\n panel.onclick=e=>e.stopPropagation();panel.onkeydown=e=>e.stopPropagation();\n const kinds=document.createElement(\"select\");kinds.className=\"feedback-input\";\n kinds.setAttribute(\"aria-label\",\"Node type\");\n for(const value of [\"event\",\"merchant\",\"location\",\"trainer\"]){\n   const option=document.createElement(\"option\");option.value=value;\n   option.textContent=value.charAt(0).toUpperCase()+value.slice(1);kinds.append(option);\n }\n if([\"event\",\"merchant\",\"location\",\"trainer\"].includes(choice.predicted_kind))kinds.value=choice.predicted_kind;\n const heading=nodeText(\"Node type\",\"feedback-help\",\"label\");\n const nameLabel=nodeText(\"Browse all names in this type\",\"feedback-help\",\"label\");\n const dropdown=document.createElement(\"select\");dropdown.className=\"feedback-input\";\n dropdown.setAttribute(\"aria-label\",\"All known node names for selected type\");\n const searchLabel=nodeText(\"Filter names (optional)\",\"feedback-help\",\"label\");\n const input=document.createElement(\"input\");input.type=\"search\";input.className=\"feedback-input\";\n input.autocomplete=\"off\";input.placeholder=\"Search, or leave blank to browse every name\";\n const caption=nodeText(\"Choose a type, then open the complete name dropdown.\",\"feedback-help\");\n const counts=nodeText(\"Loading node names…\",\"feedback-help\");\n const proposed=nodeText(\"Missing from the list? Propose a new name. It will be marked provisional.\",\"feedback-help\");\n const actions=document.createElement(\"div\");actions.className=\"feedback-actions\";\n const save=nodeButton(\"Save selected identity\",()=>submit());save.disabled=true;\n const create=nodeButton(\"Propose missing name\",()=>makeNew());create.disabled=true;\n const clear=nodeButton(\"Clear search\",()=>{input.value=\"\";updateOptions();input.focus()});\n const cancel=nodeButton(\"Cancel\",()=>panel.remove());\n actions.append(save,create,clear,cancel);\n panel.append(heading,kinds,nameLabel,dropdown,searchLabel,input,counts,caption,proposed,actions);\n card.append(panel);\n let selected=null,loaded=false;\n const norm=x=>String(x||\"\").normalize(\"NFKD\").replace(/[\\u0300-\\u036f]/g,\"\")\n   .toLowerCase().replace(/[^a-z0-9]+/g,\" \").trim().replace(/\\s+/g,\" \");\n function matchesByType(){return (nodeCatalogueEntries||[]).filter(x=>x.kind===kinds.value)}\n function submit(){\n   if(!selected)return;\n   if(selected.isNew){\n     nodeSubmitFeedback(choice.slot,\"incorrect\",null,\n       {new_entity_name:selected.name,new_entity_kind:selected.kind,selected_kind:selected.kind});return;\n   }\n   const correct=selected.id===choice.predicted_id;\n   nodeSubmitFeedback(choice.slot,correct?\"correct\":\"incorrect\",\n     correct?null:selected.id,{selected_kind:selected.kind});\n }\n function selectExisting(item){\n   selected=item;dropdown.value=item.id;save.disabled=false;create.disabled=true;\n   save.textContent=item.id===choice.predicted_id?\"Confirm correct identity\":\"Save corrected identity\";\n   caption.textContent=\"Selected \"+item.name+\" (\"+item.kind+\").\";\n }\n function makeNew(){\n   if(create.disabled)return;\n   const name=input.value.trim().replace(/\\s+/g,\" \");\n   selected={isNew:true,name,kind:kinds.value};\n   save.disabled=false;create.disabled=true;dropdown.selectedIndex=0;\n   caption.textContent=\"Provisional \"+kinds.value+\" name: \"+name+\n     \". Save only if this is a real \"+kinds.value+\" encounter.\";\n }\n function updateOptions(){\n   const typed=norm(input.value),kind=kinds.value;\n   const subset=matchesByType();\n   const filtered=typed?subset.filter(x=>norm(x.name).includes(typed)):subset;\n   selected=null;save.disabled=true;save.textContent=\"Save selected identity\";\n   dropdown.replaceChildren();\n   const placeholder=document.createElement(\"option\");placeholder.value=\"\";\n   placeholder.textContent=\"Choose from \"+filtered.length+\" \"+kind+\" name\"+(filtered.length===1?\"\":\"s\")+\"…\";\n   dropdown.append(placeholder);\n   for(const item of filtered){\n     const o=document.createElement(\"option\");o.value=item.id;o.textContent=item.name;\n     dropdown.append(o);\n   }\n   dropdown.value=\"\";dropdown.disabled=!filtered.length;\n   counts.textContent=subset.length+\" \"+kind+\" names available · \"+\n     (typed?filtered.length+\" match search\":\"all shown in the dropdown\")+\n     \" · source list may not cover every game patch.\";\n   caption.textContent=filtered.length?\"Open the dropdown to see every matching \"+kind+\" name.\":\n     \"No matching \"+kind+\" names. Clear the search or propose a truly missing name.\";\n   const exact=(nodeCatalogueEntries||[]).filter(x=>norm(x.name)===typed);\n   const same=exact.find(x=>x.kind===kind);\n   const other=exact.filter(x=>x.kind!==kind);\n   const newName=input.value.trim().replace(/\\s+/g,\" \");\n   create.disabled=!loaded||newName.length<2||newName.length>80||\n     !norm(newName)||exact.length>0;\n   if(other.length&&!same){\n     caption.textContent=\"\\\"\"+newName+\"\\\" is catalogued as \"+[...new Set(other.map(x=>x.kind))].join(\" / \")+\n       \", not \"+kind+\". Change the type to use that name.\";\n   }\n   if(same){selectExisting(same)}\n   if(subset.length===0&&!typed)caption.textContent=\"No independently catalogued \"+kind+\n     \" identities yet. You may propose a genuinely missing name as provisional.\";\n }\n dropdown.addEventListener(\"change\",()=>{\n   const item=matchesByType().find(x=>x.id===dropdown.value);\n   if(item)selectExisting(item);\n   else {selected=null;save.disabled=true}\n });\n input.addEventListener(\"input\",updateOptions);\n kinds.addEventListener(\"change\",updateOptions);\n input.addEventListener(\"keydown\",e=>{\n   e.stopPropagation();\n   if(e.key!==\"Enter\")return;\n   e.preventDefault();\n   if(selected)submit();\n   else if(dropdown.options.length===2){\n     const only=matchesByType().find(x=>x.id===dropdown.options[1].value);\n     if(only)selectExisting(only);\n   }\n });\n nodeLoadCatalogue().then(items=>{\n   if(!panel.isConnected)return;\n   loaded=true;updateOptions();\n }).catch(e=>{\n   counts.textContent=\"Node catalogue unavailable: \"+e.message;\n   caption.textContent=\"Cannot safely select or create a node without the validated catalogue.\";\n   create.disabled=true;save.disabled=true;dropdown.disabled=true;\n });\n input.focus();\n}\nfunction nodeRender(){\n if(!nodeData||![\"hour_choice\",\"level_up_choices\"].includes(nodeData.screen_type))return;\n const container=$(\"nodecards\"),overlay=$(\"nodeoverlay\");\n container.replaceChildren();overlay.replaceChildren();\n const W=nodeData.width||2048,H=nodeData.height||1253;\n for(const choice of nodeData.choices){\n   const selected=nodeActiveSlot===choice.slot;\n   const card=document.createElement(\"article\");card.className=\"node-card\"+(selected?\" selected\":\"\");\n   card.dataset.slot=choice.slot;card.tabIndex=0;\n   const head=document.createElement(\"div\");head.className=\"node-card-head\";\n   head.append(nodeText(choice.slot.toUpperCase()+\" · \"+(choice.predicted_kind||\"unknown\"),\"node-slot\"),\n     nodeText(choice.ranked_candidates?.[0]?.similarity?.toFixed(3)||\"—\",\"node-sim\"));\n   card.append(head,nodeText(choice.predicted_name||\"Unknown choice\",\"node-name\"));\n   const provenance=choice.predicted_reference_kind===\"seed_from_human_labeled_screenshot\"\n     ?\"Screenshot-seeded event art (not independently validated)\"\n     :choice.predicted_reference_kind===\"authenticated_human_feedback\"\n     ?\"Human-reviewed example from a different scene (not calibrated accuracy)\"\n     :choice.predicted_reference_kind===\"source_game_art_composited\"\n     ?\"Independent public game artwork · Gaussian/PDE matcher (unverified)\"\n     :\"Original merchant game-art catalogue\";\n   card.append(nodeText(provenance,\"node-provenance\"));\n   const alternatives=choice.ranked_candidates?.slice(1,4)\n       .map(x=>x.name+\" · \"+Number(x.similarity).toFixed(3)).join(\"  /  \")||\"No alternatives\";\n   card.append(nodeText(\"Alternatives: \"+alternatives,\"node-alt\"));\n   const label=nodeText(nodeVerdictText(choice.slot),\n     \"node-feedback-label\"+(nodeSavingSlots.has(choice.slot)?\" saving\":\"\"));\n   card.append(label);\n   const controls=document.createElement(\"div\");controls.className=\"feedback-actions\";\n   controls.append(nodeButton(\"✓ Correct\",()=>nodeSubmitFeedback(choice.slot,\"correct\"),\"node-correct\"),\n     nodeButton(\"✎ Incorrect\",()=>nodeCorrectionEditor(choice,card),\"node-corrected\"),\n     nodeButton(\"× Not a node\",()=>nodeSubmitFeedback(choice.slot,\"not_node\"),\"node-not\"));\n   card.append(controls);\n   card.addEventListener(\"click\",e=>{if(e.target===card||e.target.closest(\".node-card-head,.node-name\")){\n     nodeActiveSlot=choice.slot;nodeRender()}});\n   card.addEventListener(\"keydown\",e=>{\n     if(e.target!==card||![\"Enter\",\" \"].includes(e.key))return;\n     e.preventDefault();nodeActiveSlot=choice.slot;nodeRender();\n   });\n   container.append(card);\n   if(choice.bbox){\n     const box=document.createElement(\"button\");box.type=\"button\";\n     box.className=\"node-outline\"+(selected?\" focus\":\"\");\n     box.style.left=choice.bbox.x/W*100+\"%\";box.style.top=choice.bbox.y/H*100+\"%\";\n     box.style.width=choice.bbox.width/W*100+\"%\";box.style.height=choice.bbox.height/H*100+\"%\";\n     box.textContent=\"N\"+(choice.slot_index+1);\n     box.title=(choice.predicted_name||\"Unknown\")+\" · \"+choice.slot;\n     box.onclick=()=>{nodeActiveSlot=choice.slot;nodeRender()};\n     overlay.append(box);\n   }\n }\n const ev=nodeFeedback?.evaluation;\n $(\"nodemetrics\").textContent=ev?\n   \"Reviewed \"+ev.reviewed_slots+\" / \"+ev.detected_slots+\n   \" choices · \"+ev.correct_top1+\" correct top-1 among reviewed real nodes\":\n   \"Unreviewed predictions; raw similarity scores are not calibrated confidence.\";\n}\nasync function nodePoll(currentSha,tries=0){\n if(!currentSha||sha!==currentSha)return;\n try{\n  const r=await api(\"/api/node-choices?sha=\"+encodeURIComponent(currentSha));\n  if(sha!==currentSha)return;\n  if(r.phase===\"not_started\"){\n    nodeMessage(\"Checking for selectable choices…\");\n    await api(\"/api/node-choices/start\",{method:\"POST\",\n       headers:Object.assign({\"Content-Type\":\"application/json\"},auth()),\n       body:JSON.stringify({sha256:currentSha})});\n    if(sha!==currentSha)return;\n  }else if(r.phase===\"complete\"){\n    nodeLastPhase=\"complete\";nodeData=r;nodeActiveSlot=\"\";\n    $(\"node-report-miss\").classList.add(\"hidden\");\n    $(\"node-analyze\").textContent=\"Analyze nodes\";\n    $(\"nodepanel\").classList.remove(\"hidden\");$(\"node-analyze\").classList.add(\"hidden\");\n    nodeMessage(String(r.choices?.length||0)+\" \"+(r.screen_type===\"level_up_choices\"?\n      \"level-up pedestal choices detected\":\"hour-choice nodes detected\")+\n      \" · identities are unverified until reviewed\");\n    nodeRender();\n    await nodeImageForCurrent(currentSha);\n    await nodeDrawLoad(currentSha,r);\n    await nodeFetchFeedback(currentSha);\n    return;\n  }else if(r.phase===\"not_hour_choice\"){\n    nodeLastPhase=\"not_hour_choice\";nodeData=null;nodeFeedback=null;\n    $(\"nodepanel\").classList.remove(\"hidden\");\n    $(\"nodecards\").replaceChildren();$(\"nodeoverlay\").replaceChildren();\n    $(\"node-analyze\").classList.remove(\"hidden\");\n    $(\"node-analyze\").textContent=\"Recheck node detection\";\n    const reason=r.reason===\"hour_choice_context_not_present\"\n      ?\"The layout does not resemble the three-choice hour screen.\"\n      :r.reason===\"three_node_frame_group_not_found\"\n      ?\"The detector could not locate a three-portrait choice group.\"\n      :String(r.reason||\"No supported node-choice layout found.\").replace(/_/g,\" \");\n    nodeMessage(\"No selectable choices detected in the supported hour-choice or level-up pedestal layouts. \"+reason+\n      \" If this screenshot has choices, draw their portraits below.\",false);\n    $(\"nodemetrics\").textContent=\"Node identities have not been inferred for this image. Card results are processed separately.\";\n    const miss=$(\"node-report-miss\");miss.classList.remove(\"hidden\");miss.disabled=false;\n    await nodeImageForCurrent(currentSha);\n    await nodeDrawLoad(currentSha,r);\n    return;\n  }else if(r.phase===\"failed\"){\n    nodeLastPhase=\"failed\";$(\"nodepanel\").classList.remove(\"hidden\");\n    $(\"node-report-miss\").classList.add(\"hidden\");\n    nodeMessage(\"Node recognition failed: \"+r.reason,true);\n    $(\"node-analyze\").classList.remove(\"hidden\");return;\n  }else{\n    $(\"nodepanel\").classList.remove(\"hidden\");\n    nodeMessage(\"Checking for selectable hour-choice nodes…\");\n  }\n  if(tries<30)nodePollTimer=setTimeout(()=>nodePoll(currentSha,tries+1),3000);\n  else nodeMessage(\"Node processing has not finished. Use Analyze nodes to retry.\",true);\n }catch(e){\n  if(sha!==currentSha)return;\n  nodeMessage(\"Node lookup failed: \"+e.message,true);\n  if(tries<12)nodePollTimer=setTimeout(()=>nodePoll(currentSha,tries+1),5000);\n }\n}\nfunction nodeWatch(){\n if(!sha||!key)return;\n if(nodePollTimer)clearTimeout(nodePollTimer);nodePollTimer=null;\n nodeLastPhase=\"checking\";$(\"nodepanel\").classList.remove(\"hidden\");\n $(\"node-report-miss\").classList.add(\"hidden\");\n nodeMessage(\"Checking this screenshot for selectable hour-choice nodes…\");\n nodePoll(sha);\n}\nasync function nodeLoadExample(currentSha){\n try{\n  if(!key)throw Error(\"Unlock the site first.\");\n  if(!/^[0-9a-f]{64}$/.test(currentSha))throw Error(\"Invalid example identifier\");\n  if(pollTimer)clearTimeout(pollTimer);pollTimer=null;\n  resetDisplay();sha=currentSha;\n  $(\"sha\").textContent=sha.slice(0,12)+\"…\"+sha.slice(-7);\n  $(\"filename\").textContent=\"Hour-choice reference screenshot\";\n  $(\"filesize\").textContent=\"Original screenshot · private R2\";\n  $(\"results\").classList.add(\"hidden\");\n  showPhase(\"Checking node-choice screen\",\"Nodes\",40,1);\n  log(\"Opening the labeled hour-choice example. Node predictions are generated by the server.\");\n  nodeWatch();\n }catch(e){log(\"Node example unavailable: \"+e.message,true)}\n}\nconst nodeReportMissButton=nodeButton(\"Report missed node choices\",()=>{\n const current=sha;\n if(!current)return nodeMessage(\"Open a screenshot first.\",true);\n nodeReportMissButton.disabled=true;\n nodeMessage(\"Recording your report of missed node choices…\");\n api(\"/api/node-screen-miss\",{method:\"POST\",\n   headers:Object.assign({\"Content-Type\":\"application/json\"},auth()),\n   body:JSON.stringify({sha256:current})})\n .then(()=>{\n   if(sha!==current)return;\n   nodeMessage(\"Missed node-choice screen reported. The screenshot is preserved for localization review; no identities were invented.\");\n   nodeReportMissButton.textContent=\"Miss reported\";\n }).catch(e=>{\n   if(sha!==current)return;\n   nodeReportMissButton.disabled=false;\n   nodeMessage(\"Could not save missed-screen report: \"+e.message,true);\n });\n});\nnodeReportMissButton.id=\"node-report-miss\";\nnodeReportMissButton.classList.add(\"hidden\");\n$(\"node-analyze\").parentElement.append(nodeReportMissButton);\n$(\"node-analyze\").onclick=function(){\n if(!sha)return nodeMessage(\"Upload or open a screenshot first.\",true);\n const current=sha,force=nodeLastPhase===\"not_hour_choice\";\n nodeMessage(force?\"Rechecking the same screenshot for three-choice nodes…\":\"Starting node-choice analysis…\");\n api(\"/api/node-choices/start\",{method:\"POST\",\n   headers:Object.assign({\"Content-Type\":\"application/json\"},auth()),\n   body:JSON.stringify({sha256:current,force})})\n .then(()=>{if(sha===current)nodeWatch()}).catch(e=>nodeMessage(\"Analysis could not start: \"+e.message,true));\n};\nconst requestedNodeSha=new URLSearchParams(location.search).get(\"node_sha\");\nif(requestedNodeSha){\n if(key)setTimeout(()=>nodeLoadExample(requestedNodeSha),0);\n else log(\"Unlock the site, then reopen the linked node example.\",true);\n}\n\n// Draw a missing node artwork region directly on the screenshot. The browser\n// transmits coordinates and human-selected identity only: all feature extraction\n// and future image matching happen on the separate server-side node Worker.\nlet nodeDrawMode=false,nodeDrawOrigin=null,nodeDrawDraft=null,\n    nodeDrawDims=null,nodeDrawSaved=[],nodeDrawActiveSha=\"\";\nconst nodeDrawSlots=[\"left\",\"middle\",\"right\"];\nconst nodeDrawLayer=document.createElement(\"div\");\nnodeDrawLayer.id=\"node-draw-layer\";nodeDrawLayer.setAttribute(\"aria-label\",\"Draw node artwork bounds\");\n$(\"nodeimage\").parentElement.append(nodeDrawLayer);\nconst nodeDrawActions=document.createElement(\"div\");\nnodeDrawActions.id=\"node-draw-actions\";\n$(\"nodepanel\").insertBefore(nodeDrawActions,$(\"nodemetrics\"));\nconst nodeDrawEditor=document.createElement(\"div\");\nnodeDrawEditor.id=\"node-draw-editor\";nodeDrawEditor.className=\"hidden\";\nnodeDrawActions.append(nodeDrawEditor);\nconst nodeDrawSavedList=document.createElement(\"div\");\nnodeDrawSavedList.id=\"node-draw-saved-list\";\nnodeDrawActions.append(nodeDrawSavedList);\nconst nodeDrawToggle=nodeButton(\"Draw missing node\",()=>nodeDrawSetMode(!nodeDrawMode),\"node-draw-toggle\");\nnodeDrawToggle.id=\"node-draw-toggle\";\nnodeDrawToggle.classList.add(\"hidden\");\n$(\"node-analyze\").parentElement.append(nodeDrawToggle);\nfunction nodeDrawReset(){\n nodeDrawMode=false;nodeDrawOrigin=null;nodeDrawDraft=null;nodeDrawDims=null;\n nodeDrawSaved=[];nodeDrawActiveSha=\"\";\n nodeDrawLayer.classList.remove(\"active\");nodeDrawLayer.replaceChildren();\n nodeDrawEditor.classList.add(\"hidden\");nodeDrawEditor.replaceChildren();\n nodeDrawSavedList.replaceChildren();\n nodeDrawToggle.textContent=\"Draw missing node\";\n nodeDrawToggle.classList.add(\"hidden\");\n}\nfunction nodeDrawSetMode(enable){\n if(!sha||!nodeDrawDims||!$(\"nodeimage\").getAttribute(\"src\"))\n  return nodeMessage(\"Load the screenshot before drawing a node.\",true);\n nodeDrawMode=!!enable;\n nodeDrawLayer.classList.toggle(\"active\",nodeDrawMode);\n nodeDrawToggle.textContent=nodeDrawMode?\"Cancel drawing\":\"Draw missing node\";\n nodeDrawEditor.classList.add(\"hidden\");nodeDrawEditor.replaceChildren();\n if(nodeDrawMode)nodeMessage(\"Drag a rectangle around the node PORTRAIT ART (not the card label). Choose the slot and identity after drawing.\");\n else nodeMessage(\"Drawing cancelled. Saved node annotations remain available.\");\n nodeDrawRenderSaved();\n}\nfunction nodeDrawPoint(event){\n const rect=nodeDrawLayer.getBoundingClientRect();\n if(!rect.width||!rect.height||!nodeDrawDims)return null;\n return {\n  x:Math.max(0,Math.min(nodeDrawDims.width,\n    Math.round((event.clientX-rect.left)*nodeDrawDims.width/rect.width))),\n  y:Math.max(0,Math.min(nodeDrawDims.height,\n    Math.round((event.clientY-rect.top)*nodeDrawDims.height/rect.height)))\n };\n}\nfunction nodeDrawRegion(a,b){\n if(!a||!b)return null;\n return {x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),\n  width:Math.abs(a.x-b.x),height:Math.abs(a.y-b.y)};\n}\nfunction nodeDrawOverlayBox(box,text,isDraft=false){\n if(!box||!nodeDrawDims)return null;\n const el=document.createElement(\"div\");\n el.className=isDraft?\"node-draw-draft\":\"node-draw-saved\";\n el.style.left=box.x/nodeDrawDims.width*100+\"%\";\n el.style.top=box.y/nodeDrawDims.height*100+\"%\";\n el.style.width=box.width/nodeDrawDims.width*100+\"%\";\n el.style.height=box.height/nodeDrawDims.height*100+\"%\";\n el.textContent=text||\"\";\n return el;\n}\nfunction nodeDrawRenderSaved(){\n nodeDrawLayer.replaceChildren();\n for(const item of nodeDrawSaved){\n  const box=nodeDrawOverlayBox(item.bbox,item.slot.toUpperCase()+\": \"+item.name);\n  if(box)nodeDrawLayer.append(box);\n }\n if(nodeDrawDraft){\n  const draft=nodeDrawOverlayBox(nodeDrawDraft,\"New node\",true);\n  if(draft)nodeDrawLayer.append(draft);\n }\n nodeDrawSavedList.replaceChildren();\n if(nodeDrawSaved.length){\n  nodeDrawSavedList.append(nodeText(\"Manually identified node regions (\"+nodeDrawSaved.length+\" / 3)\",\n    \"feedback-help\",\"h3\"));\n  for(const item of nodeDrawSaved){\n   const row=document.createElement(\"div\");row.className=\"node-draw-saved-row\";\n   row.append(nodeText(item.slot.toUpperCase()+\" · \"+item.name+\n     \" · \"+item.bbox.width+\"×\"+item.bbox.height+\" pixels\",\"feedback-help\"));\n   const remove=nodeButton(\"Remove box\",()=>nodeDrawRemove(item.slot),\"node-draw-remove\");\n   row.append(remove);nodeDrawSavedList.append(row);\n  }\n }\n}\nnodeDrawLayer.addEventListener(\"pointerdown\",event=>{\n if(!nodeDrawMode||!nodeDrawDims||event.button!==0)return;\n const origin=nodeDrawPoint(event);if(!origin)return;\n event.preventDefault();nodeDrawOrigin={point:origin,pointerId:event.pointerId};\n nodeDrawDraft={x:origin.x,y:origin.y,width:0,height:0};\n nodeDrawLayer.setPointerCapture(event.pointerId);\n nodeDrawRenderSaved();\n});\nnodeDrawLayer.addEventListener(\"pointermove\",event=>{\n if(!nodeDrawMode||!nodeDrawOrigin||nodeDrawOrigin.pointerId!==event.pointerId)return;\n const p=nodeDrawPoint(event);if(!p)return;\n event.preventDefault();nodeDrawDraft=nodeDrawRegion(nodeDrawOrigin.point,p);\n nodeDrawRenderSaved();\n});\nnodeDrawLayer.addEventListener(\"pointercancel\",event=>{\n if(!nodeDrawOrigin||nodeDrawOrigin.pointerId!==event.pointerId)return;\n nodeDrawOrigin=null;nodeDrawDraft=null;nodeDrawRenderSaved();\n});\nnodeDrawLayer.addEventListener(\"pointerup\",event=>{\n if(!nodeDrawMode||!nodeDrawOrigin||nodeDrawOrigin.pointerId!==event.pointerId)return;\n const p=nodeDrawPoint(event),box=nodeDrawRegion(nodeDrawOrigin.point,p);\n nodeDrawOrigin=null;nodeDrawDraft=null;\n if(nodeDrawLayer.hasPointerCapture(event.pointerId))nodeDrawLayer.releasePointerCapture(event.pointerId);\n if(!box||box.width<24||box.height<24){\n  nodeMessage(\"The rectangle is too small. Drag around the complete node portrait.\",true);\n  nodeDrawRenderSaved();return;\n }\n nodeDrawMode=false;nodeDrawLayer.classList.remove(\"active\");\n nodeDrawToggle.textContent=\"Draw missing node\";\n nodeDrawRenderSaved();\n nodeDrawShowEditor(box);\n});\nasync function nodeDrawLoad(currentSha,screen){\n if(!currentSha||currentSha!==sha)return;\n nodeDrawDims=(screen?.width>0&&screen?.height>0)?{width:screen.width,height:screen.height}:\n   (nodeData?.width>0&&nodeData?.height>0)?{width:nodeData.width,height:nodeData.height}:null;\n nodeDrawActiveSha=currentSha;\n nodeDrawToggle.classList.remove(\"hidden\");\n try{\n  const response=await api(\"/api/node-missing?sha=\"+encodeURIComponent(currentSha));\n  if(sha!==currentSha)return;\n  nodeDrawSaved=response.annotations||[];\n  nodeDrawRenderSaved();\n }catch(e){\n  if(sha===currentSha)nodeMessage(\"Could not load saved node drawings: \"+e.message,true);\n }\n}\nasync function nodeDrawRemove(slot){\n const current=sha;\n if(!nodeDrawSlots.includes(slot)||!current)return;\n if(!confirm(\"Remove the manual \"+slot+\" node box? A revision remains in the audit history.\"))return;\n try{\n  const result=await api(\"/api/node-missing\",{method:\"POST\",\n   headers:Object.assign({\"Content-Type\":\"application/json\"},auth()),\n   body:JSON.stringify({sha256:current,slot,action:\"clear\"})});\n  if(sha!==current)return;\n  nodeDrawSaved=result.annotations||[];nodeDrawRenderSaved();\n  nodeMessage(\"Manual \"+slot+\" box cleared. The server-side reference bank is being rebuilt.\");\n }catch(e){if(sha===current)nodeMessage(\"Could not remove node box: \"+e.message,true)}\n}\nfunction nodeDrawShowEditor(box){\n const parent=nodeDrawEditor;parent.replaceChildren();parent.classList.remove(\"hidden\");\n const title=nodeText(\"Identify the node you just drew\",\"node-draw-title\",\"h3\");\n const help=nodeText(\"The box will be stored as localization ground truth; its name becomes a server-side visual training example for OTHER scenes.\",\"feedback-help\");\n const form=document.createElement(\"div\");form.className=\"node-draw-form\";\n const slotLabel=nodeText(\"Node position\",\"feedback-help\",\"label\");\n const slots=document.createElement(\"select\");slots.className=\"feedback-input\";slots.setAttribute(\"aria-label\",\"Drawn node position\");\n for(const slot of nodeDrawSlots){const o=document.createElement(\"option\");o.value=slot;o.textContent=slot.toUpperCase();slots.append(o)}\n const suggested=nodeDrawSlots.find(x=>!nodeDrawSaved.some(y=>y.slot===x));\n if(suggested)slots.value=suggested;\n const kindLabel=nodeText(\"Node type\",\"feedback-help\",\"label\");\n const kinds=document.createElement(\"select\");kinds.className=\"feedback-input\";kinds.setAttribute(\"aria-label\",\"Drawn node type\");\n for(const kind of [\"event\",\"merchant\",\"trainer\",\"location\"]){const o=document.createElement(\"option\");o.value=kind;o.textContent=kind[0].toUpperCase()+kind.slice(1);kinds.append(o)}\n const searchLabel=nodeText(\"Find a node by name\",\"feedback-help\",\"label\");\n const search=document.createElement(\"input\");search.type=\"search\";search.className=\"feedback-input\";\n search.placeholder=\"Filter names; spaces are allowed\";search.setAttribute(\"aria-label\",\"Search node identity\");\n const idLabel=nodeText(\"Choose identity from catalogue\",\"feedback-help\",\"label\");\n const identities=document.createElement(\"select\");identities.className=\"feedback-input\";\n identities.setAttribute(\"aria-label\",\"Drawn node canonical identity\");\n const info=nodeText(\"Loading canonical node names…\",\"feedback-help\");\n const controls=document.createElement(\"div\");controls.className=\"feedback-actions\";\n const save=nodeButton(\"Save drawn node\",()=>submit(false));save.disabled=true;\n const propose=nodeButton(\"Propose new node name\",()=>submit(true));propose.disabled=true;\n const cancel=nodeButton(\"Cancel\",()=>{parent.classList.add(\"hidden\");parent.replaceChildren();nodeMessage(\"Unsaved drawing discarded.\")});\n controls.append(save,propose,cancel);\n form.append(slotLabel,slots,kindLabel,kinds,searchLabel,search,idLabel,identities,info,controls);\n parent.append(title,help,form);\n let entries=[],loaded=false;\n const norm=x=>String(x||\"\").normalize(\"NFKD\").replace(/[\\u0300-\\u036f]/g,\"\")\n   .toLowerCase().replace(/[^a-z0-9]+/g,\" \").trim().replace(/\\s+/g,\" \");\n function filter(){\n  const subset=entries.filter(x=>x.kind===kinds.value),\n    text=norm(search.value),matches=text?subset.filter(x=>norm(x.name).includes(text)):subset;\n  identities.replaceChildren();\n  const empty=document.createElement(\"option\");empty.value=\"\";empty.textContent=\"Select a \"+kinds.value+\" identity\";\n  identities.append(empty);\n  for(const x of matches){const o=document.createElement(\"option\");o.value=x.id;o.textContent=x.name;identities.append(o)}\n  identities.value=\"\";\n  info.textContent=matches.length+\" matching \"+kinds.value+\" identities\"+\n    (nodeDrawSaved.some(x=>x.slot===slots.value)?\" · this slot will replace the previous manual annotation\":\"\")+\n    \" · source-art references are only used on other screenshots.\";\n  save.disabled=true;\n  propose.disabled=!loaded||search.value.trim().length<2||search.value.trim().length>80||\n    entries.some(x=>norm(x.name)===text);\n }\n function selectedChanged(){save.disabled=!identities.value}\n async function submit(isNew){\n  if(!sha||sha!==nodeDrawActiveSha)return;\n  const body={sha256:sha,slot:slots.value,bbox:box,action:\"save\"};\n  if(isNew){body.new_entity_name=search.value.trim();body.new_entity_kind=kinds.value}\n  else {body.actual_canonical_id=identities.value;if(!body.actual_canonical_id)return}\n  save.disabled=true;propose.disabled=true;nodeMessage(\"Saving the drawn node and scheduling Cloudflare learning…\");\n  const current=sha;\n  try{\n   const result=await api(\"/api/node-missing\",{method:\"POST\",\n    headers:Object.assign({\"Content-Type\":\"application/json\"},auth()),\n    body:JSON.stringify(body)});\n   if(sha!==current)return;\n   nodeDrawSaved=result.annotations||[];nodeDrawRenderSaved();\n   parent.replaceChildren();parent.classList.add(\"hidden\");\n   if(isNew){nodeCatalogueEntries=null;nodeCataloguePromise=null}\n   nodeMessage(\"Saved \"+slots.value+\" node: \"+(isNew?body.new_entity_name:nodePretty(body.actual_canonical_id))+\n     \". Cloudflare is learning the pictured artwork and its location for future scenes.\");\n  }catch(e){\n   if(sha!==current)return;\n   nodeMessage(\"Drawn node was not saved: \"+e.message,true);\n   save.disabled=!identities.value;propose.disabled=!isNew;\n  }\n }\n kinds.addEventListener(\"change\",filter);\n search.addEventListener(\"input\",filter);\n slots.addEventListener(\"change\",filter);\n identities.addEventListener(\"change\",selectedChanged);\n for(const el of [search,slots,kinds,identities]){\n  el.addEventListener(\"keydown\",e=>e.stopPropagation());\n }\n nodeLoadCatalogue().then(data=>{\n  if(!parent.isConnected||parent.classList.contains(\"hidden\"))return;\n  entries=data;loaded=true;filter();search.focus();\n }).catch(e=>{\n  info.textContent=\"Canonical catalogue unavailable: \"+e.message;\n  save.disabled=true;propose.disabled=true;\n });\n}\n\n\nfunction render(r){\ndata=r;var rows=(r.regions||[]).slice().sort(rowSort);\nif(!rows.length)return;\n$(\"results\").classList.remove(\"hidden\");$(\"preview\").classList.toggle(\"hidden\",!url);\n$(\"resultlabel\").textContent=rows.length+\" regions · \"+(r.multiscale_count||0)+\" refined\"+(r.provisional_single_card_crop?\" · Provisional single-card crop — verify identity\":\"\");\n$(\"cards\").replaceChildren();$(\"overlay\").replaceChildren();\nrows.forEach(function(item,idx){\n var rank=item.fusion&&item.fusion.length?item.fusion:item.top16||[];\n var card=document.createElement(\"div\");card.className=\"card\";card.tabIndex=0;card.setAttribute(\"role\",\"button\");\n var eyebrow=document.createElement(\"div\");eyebrow.className=\"eyebrow\";eyebrow.textContent=\"Region \"+String(idx+1).padStart(2,\"0\")+\" · \"+(item.fusion&&item.fusion.length?\"16+32px\":\"16px\")+(item.localization_source===\"recovered_repeated_three_slot_frame_v4\"?\" · recovered wide frame\":item.localization_source===\"provisional_single_card_crop_v61\"?\" · provisional single-card crop\":\"\");\n var top=document.createElement(\"div\");top.className=\"top\";var bold=document.createElement(\"strong\");bold.textContent=rank.length?pretty(rank[0].canonical_entity_id):\"Pending\";var score=document.createElement(\"span\");score.className=\"score\";score.textContent=rank.length?Number(rank[0].score).toFixed(3):\"—\";top.append(bold,score);\n var alt=document.createElement(\"div\");alt.className=\"alternatives\";alt.textContent=rank.slice(1,3).map(function(v){return pretty(v.canonical_entity_id)+\" · \"+Number(v.score).toFixed(3)}).join(\"   /   \")||\"More candidates pending\";card.append(eyebrow,top,alt);\n addFeedbackToCard(item,card);\n card.onclick=function(){activeRegion=item.id;focus()};card.onkeydown=function(e){if(e.target!==card)return;if(e.key===\"Enter\"||e.key===\" \"){e.preventDefault();card.click()}};card.dataset.id=item.id;$(\"cards\").append(card);\n var img=$(\"previewimg\");var W=r.width||img.naturalWidth||2048,H=r.height||img.naturalHeight||1200;\n var outline=document.createElement(\"div\");outline.className=\"outline\";outline.dataset.id=item.id;outline.dataset.number=String(idx+1).padStart(2,\"0\");\n outline.setAttribute(\"role\",\"button\");outline.setAttribute(\"tabindex\",\"0\");outline.setAttribute(\"aria-label\",\"Highlight detected region \"+(idx+1)+(rank.length?\": \"+pretty(rank[0].canonical_entity_id):\"\"));outline.title=\"Region \"+(idx+1)+(rank.length?\" · \"+pretty(rank[0].canonical_entity_id):\"\");\n outline.style.left=(item.bbox.x/W*100)+\"%\";outline.style.top=(item.bbox.y/H*100)+\"%\";outline.style.width=(item.bbox.width/W*100)+\"%\";outline.style.height=(item.bbox.height/H*100)+\"%\";\n outline.onclick=function(){activeRegion=item.id;focus()};outline.onkeydown=function(e){if(e.key===\"Enter\"||e.key===\" \"){e.preventDefault();outline.click()}};$(\"overlay\").append(outline);\n});\ndrawMissingOverlay();updateFeedbackSummary();\nfocus();\n}\nfunction focus(){document.querySelectorAll(\".card\").forEach(function(e){e.classList.toggle(\"selected\",e.dataset.id===activeRegion)});document.querySelectorAll(\".outline\").forEach(function(e){e.classList.toggle(\"focus\",e.dataset.id===activeRegion)})}\nasync function refine(){if(!sha||!key)return;var now=Date.now();if(now-lastRefine<45000)return;lastRefine=now;try{await api(\"/api/multiscale\",{method:\"POST\",headers:Object.assign({\"Content-Type\":\"application/json\"},auth()),body:JSON.stringify({sha256:sha})})}catch(e){log(\"Refinement: \"+e.message,true)}}\nasync function poll(){if(!sha)return;$(\"downloadtxt\").disabled=false;try{var r=await api(\"/api/status?sha=\"+encodeURIComponent(sha));$(\"regioncount\").textContent=String(r.region_count||0);$(\"multicount\").textContent=String(r.multiscale_count||0)+\" / \"+String(r.region_count||0);if(r.regions&&r.regions.length)render(r);\n if(r.phase===\"failed\"){showPhase(r.reason||\"Recognition failed\",\"Failed\",100,4);log(\"Recognition stopped: \"+(r.reason||r.error_code||\"Unknown processing error\"),true);$(\"submit\").disabled=false;if(pollTimer){clearTimeout(pollTimer);pollTimer=null;}return}\n if(r.phase===\"complete\"){showPhase(\"Full-catalogue recognition complete\",\"Complete\",100,4);log(\"All \"+r.region_count+\" regions ranked. Click a result to highlight the detected artwork. Confirm or correct each card to help improve the matcher.\");$(\"submit\").disabled=false;if(!feedbackState)await loadFeedback();return}\n if(r.phase===\"ranked\"){showPhase(\"Refining matches at 32px\",\"Refining\",75+Math.round(24*(r.multiscale_count||0)/Math.max(1,r.region_count)),3);await refine()}\n else if(r.phase===\"localizing\"){showPhase(\"Locating card boundaries\",\"Detecting\",35,1)}\n else if(r.phase===\"ranking\"){showPhase(\"Matching against item catalogue\",\"Ranking\",55,2)}\n else{showPhase(\"Queued for Cloudflare recognition\",\"Queued\",25,1)}\n pollCount++;pollTimer=setTimeout(poll,4000);\n }catch(e){pollCount++;log(\"Status check failed: \"+e.message,true);if(pollCount<100)pollTimer=setTimeout(poll,7000);else $(\"submit\").disabled=false}}\n$(\"submit\").onclick=async function(){\n if(!file||!key){log(\"Choose an image and enter your private access key.\",true);return}\n if(pollTimer)clearTimeout(pollTimer);pollTimer=null;pollCount=0;lastRefine=0;\n $(\"submit\").disabled=true;resetDisplay();showPhase(\"Compressing image to JPEG\",\"Compressing\",5,0);\n var selected=file;\n try{\n  var compressed=await compressToJpeg(selected);\n  if(selected!==file)return;\n  if(compressed.blob.type!==\"image/jpeg\"||compressed.blob.size>MAX_UPLOAD_BYTES)throw new Error(\"JPEG exceeded the 1 MB upload limit.\");\n  if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(compressed.blob);$(\"previewimg\").src=url;\n  $(\"filesize\").textContent=mb(selected.size)+\" → \"+mb(compressed.blob.size)+\" JPEG\";\n  showPhase(\"Uploading JPEG (under 1 MB)\",\"Uploading\",12,0);\n  log(\"Compressed \"+mb(selected.size)+\" to \"+mb(compressed.blob.size)+\" JPEG at \"+compressed.width+\" × \"+compressed.height+\". Uploading to Bazaar...\");\n  var r=await api(\"/api/upload\",{method:\"POST\",headers:Object.assign({\"Content-Type\":\"image/jpeg\"},auth()),body:compressed.blob});\n  sha=r.sha256;$(\"sha\").textContent=sha.slice(0,12)+\"…\"+sha.slice(-7);\n  showPhase(\"Screenshot converted for recognition\",\"Queued\",25,1);\n  log(\"Uploaded \"+mb(r.uploaded_bytes)+\" JPEG. Server prepared PNG pixels; Cloudflare card and node recognition started.\");\n  nodeWatch();poll();loadHud(sha);\n }catch(e){log(\"Conversion or upload failed: \"+e.message,true);showPhase(\"Upload unsuccessful\",\"Error\",0,0);$(\"phasepill\").className=\"pill bad\";$(\"submit\").disabled=false}\n};\n$(\"exportfeedback\").onclick=function(){\n if(!feedbackState?.evaluation){log(\"No saved feedback is available to export yet.\",true);return}\n const result={schema_version:1,kind:\"bazaar_exported_human_labeled_fixture_v1\",screenshot_sha256:sha,\n  recognition:data,annotations:feedbackState.annotations,missing:feedbackState.missing,\n  coverage_confirmed:feedbackState.coverage_confirmed,evaluation:feedbackState.evaluation,\n  source:\"authenticated_bazaar_screenshot_lab\",note:\"Only human-reviewed regions have ground-truth labels. All other predictions remain unverified.\"};\n const blob=new Blob([JSON.stringify(result,null,2)],{type:\"application/json\"}),u=URL.createObjectURL(blob),a=document.createElement(\"a\");\n a.href=u;a.download=\"bazaar-labeled-\"+sha.slice(0,12)+\".json\";a.click();setTimeout(()=>URL.revokeObjectURL(u),4000);\n};\n// The Worker renders the report. The browser only transfers its authenticated bytes.\n$(\"downloadtxt\").onclick=async function(){\n if(!sha||!key){log(\"Open a recognized screenshot and unlock the site before downloading.\",true);return}\n const button=$(\"downloadtxt\"),targetSha=sha;\n button.disabled=true;button.textContent=\"Preparing .txt…\";\n try{\n  // Wait for any in-flight human labels to be persisted before requesting a snapshot.\n  await feedbackQueued.catch(()=>{});\n  if(feedbackPendingCount)throw new Error(\"Feedback is still saving. Try again once all labels are saved.\");\n  if(feedbackLastSaveError)throw new Error(\"One or more corrections failed to save; retry those corrections before exporting.\");\n  if(targetSha!==sha)throw new Error(\"The selected screenshot changed.\");\n  const response=await fetch(\"/api/export.txt?sha=\"+encodeURIComponent(targetSha),{method:\"GET\",headers:auth(),cache:\"no-store\"});\n  if(!response.ok){const body=await response.json().catch(()=>({}));throw new Error(body.error||(\"HTTP \"+response.status))}\n  const blob=await response.blob(),u=URL.createObjectURL(blob),a=document.createElement(\"a\");\n  a.href=u;a.download=\"bazaar-selector-\"+targetSha.slice(0,12)+\".txt\";\n  document.body.append(a);a.click();a.remove();\n  setTimeout(()=>URL.revokeObjectURL(u),5000);\n  log(\"Downloaded the server-generated .txt for screenshot \"+targetSha.slice(0,12)+\".\");\n }catch(e){log(\"Text export: \"+e.message,true)}\n finally{button.textContent=\"Download .txt\";button.disabled=!sha}\n};\n$(\"export\").onclick=function(){if(!data)return;var blob=new Blob([JSON.stringify(data,null,2)],{type:\"application/json\"});var u=URL.createObjectURL(blob);var a=document.createElement(\"a\");a.href=u;a.download=\"bazaar-\"+(sha||\"results\")+\".json\";a.click();setTimeout(function(){URL.revokeObjectURL(u)},4000)};\n})();\n</script>\n</body>\n</html>";
// Cloudflare Images internally constructs ReadableStream instances. Without
// compatibility_date >= 2022-11-30, every JPEG-to-PNG upload fails before
// processing; expose the missing runtime feature through /api/health.
function imageStreamConstructorsReady(){
 try{new ReadableStream({start(controller){controller.close()}});return true}catch{return false}
}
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
  catch(e){
   const detail=String(e?.message||e);
   console.error("JPEG transform failed",detail);
   if(/streams_enable_constructors|ReadableStream\(\) constructor/i.test(detail))
     return err("Cloudflare upload runtime misconfigured: image stream constructors unavailable.",503);
   if(/IMAGES_TRANSFORM_ERROR 9422\b/.test(detail))
     return err("Cloudflare Images free-tier transformation limit reached; conversion is currently unavailable.",503);
   if(/IMAGES_TRANSFORM_ERROR 9516\b/.test(detail))
     return err("Cloudflare could not decode the uploaded JPEG. Try a newly exported screenshot.",422);
   const code=detail.match(/IMAGES_TRANSFORM_ERROR (\d+)/);
   return err("Cloudflare was unable to convert this JPEG for recognition"+(code?" (Images error "+code[1]+")":"")+".",422);
  }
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
 // Independently enqueue node screen analysis; never fail a successful card upload.
 let nodeRecognition="not_available";
 if(env.NODE_QUEUE){
   const alreadyNode=await env.BENCHMARK_R2.head(nodeResultKey(sha));
   nodeRecognition=alreadyNode?"already_analyzed":"queued";
   if(!alreadyNode){
     try{
       await env.NODE_QUEUE.send({kind:"node_choice_analyze_v1",sha256:sha,input_key:pngKey});
       await env.BENCHMARK_R2.put(nodeRequestKey(sha),JSON.stringify({
         schema_version:1,sha256:sha,source_key:pngKey,queued_at:new Date().toISOString(),
         kind:"node_choice_analyze_v1",source:"lab_upload"}),{httpMetadata:{contentType:"application/json"}});
     }catch(e){nodeRecognition="enqueue_failed";console.error("Node queue send failed",String(e))}
   }
 }
 return send({ok:true,node_recognition:nodeRecognition,sha256:sha,uploaded_jpeg_sha256:jpegSha,width,height,uploaded_bytes:bytes.byteLength,recognition_png_bytes:pngSize,input_key:pngKey,recognition:already?"already_ranked":"queued",recognition_mode:mode,server_side:true,uploaded_mime:"image/jpeg"});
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
const FEEDBACK_VERIFIED_OVERLAY="catalogue/verified-item-id-overlay-v1.json";
const FEEDBACK_PATCH21_IDENTITIES="catalogue/patch-21-0-human-identities-v1.json";
const FEEDBACK_MAX_BATCH=40;
// Immutable recognition artifacts and canonical IDs can be reused across feedback requests.
// Keep bounded per-isolate caches, never cache mutable human labels/evaluations.
const FEEDBACK_RUN_CACHE=new Map();
let FEEDBACK_CATALOG_CACHE=null;

const FEEDBACK_ID=/^bazaar:item:[a-z0-9][a-z0-9-]*$/;
function feedbackRunCatalogue(run){
 return run?.result?.type_manifest_key==="catalogue/canonical-entity-types-dragons-active-v1.json"?"dragons-active-v1":"repaired-v3";
}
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
   const byId=new Map(items.map(x=>[x.canonical_entity_id,{id:x.canonical_entity_id,label:feedbackPretty(x.canonical_entity_id)}]));
   // Independently verified new game items may predate the visual-art corpus.
   // These IDs are valid human corrections, but not extra production matcher references.
   const overlay=await readJSON(env.BENCHMARK_R2,FEEDBACK_VERIFIED_OVERLAY);
   if(overlay?.schema_version===1&&overlay.kind==="externally_verified_item_id_overlay_v1"&&Array.isArray(overlay.records)){
     for(const x of overlay.records){
       if(x?.verified===true&&x.entity_type==="item"&&FEEDBACK_ID.test(x.canonical_entity_id)&&!byId.has(x.canonical_entity_id))
         byId.set(x.canonical_entity_id,{id:x.canonical_entity_id,label:typeof x.label==="string"&&x.label.trim()?x.label.trim():feedbackPretty(x.canonical_entity_id)});
     }
   }
   // Patch 21.0 has 12 new/restored item identities and three previously
   // existing item names absent from active visual references. Permit human
   // corrections, but NEVER add untrained artwork as matcher candidates.
   const patch21=await readJSON(env.BENCHMARK_R2,FEEDBACK_PATCH21_IDENTITIES);
   if(!patch21||patch21.kind!=="bazaar_patch21_verified_new_and_missing_id_overlay_v1"||
     patch21.record_count!==15||patch21.records?.length!==15)
     throw new Error("Patch 21.0 identity bank unavailable or incomplete");
   for(const x of patch21.records){
     if(x?.verified!==true||x.entity_type!=="item"||
       !FEEDBACK_ID.test(x.canonical_entity_id)||
       x.production_visual_matcher_status!=="not_eligible")
       throw new Error("Unverified Patch 21.0 identity cannot enter item selector");
     if(!byId.has(x.canonical_entity_id))
       byId.set(x.canonical_entity_id,{id:x.canonical_entity_id,label:x.label});
   }
   const list=[...byId.values()].sort((a,b)=>a.label.localeCompare(b.label));
   return {items:list,ids:new Set(byId.keys())};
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
 const sorted=[...events].sort((a,b)=>(Number(a.feedback_revision)||0)-(Number(b.feedback_revision)||0)||
   (Number(a.feedback_order)||0)-(Number(b.feedback_order)||0)||
   String(a.recorded_at||"").localeCompare(String(b.recorded_at||""))||String(a.event_id||"").localeCompare(String(b.event_id||"")));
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
 const counts={detected_regions:run.runs.length,reviewed_detected:0,correct_top1:0,wrong_top1:0,wrong_identity_unknown:0,known_identity_reviews:0,false_positive_boxes:0,manual_missed_cards:latest.missing.size,manual_missed_with_identity:0,true_detected_reviews:0,truth_in_top3:0,shortlist_misses:0,refinement_regressions:0};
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
   // A rejection without a replacement ID is a verified negative example,
    // never an invented positive identity or a shortlist retrieval failure.
    if(ev.verdict==="incorrect"&&!ev.actual_canonical_id){
      counts.wrong_top1++;counts.wrong_identity_unknown++;
      stageCounts.top1_rejected_identity_unknown=(stageCounts.top1_rejected_identity_unknown||0)+1;
      userEntries.push({region_id:r.region_id,verdict:"incorrect",bbox:r.bbox,
        truth:null,known_identity:false,predicted:prediction.top1,correct:false,
        top3_contains_truth:null,stage:"top1_rejected_identity_unknown",
        rank16:null,rank32:null,rank_fusion:null,event_id:ev.event_id});
      continue;
    }
    counts.known_identity_reviews++;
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
 const visual_review_complete=fully_reviewed&&coverage_confirmed;
 const identity_label_complete=all_labeled&&counts.wrong_identity_unknown===0;
 const evaluation_complete=visual_review_complete&&identity_label_complete;
 const denom=counts.true_detected_reviews;
 const precisionDenom=counts.reviewed_detected;
 const truthTotal=counts.true_detected_reviews+counts.manual_missed_cards;
 const metrics={
  reviewed_top1_accuracy:denom?counts.correct_top1/denom:null,
  reviewed_top3_recall:counts.known_identity_reviews?counts.truth_in_top3/counts.known_identity_reviews:null,
  localization_precision:fully_reviewed&&precisionDenom?counts.true_detected_reviews/precisionDenom:null,
  localization_recall:coverage_confirmed&&fully_reviewed&&truthTotal?counts.true_detected_reviews/truthTotal:null,
  all_detection_labels_present:fully_reviewed,
  coverage_confirmed,
  missing_card_labels_complete:all_labeled,
   visual_review_complete,
   identity_label_complete,
  evaluation_complete,
  metrics_scope:evaluation_complete?"fully_reviewed_screenshot":"partial_human_labels_not_population_accuracy"
 };
 return {
  schema_version:1,kind:"bazaar_human_feedback_evaluation_v1",screenshot_sha256:sha,
  matcher_version:run.mode==="singlecrop-v61"?"bazaar-recognition-singlecrop-v61-20261204":FEEDBACK_ENGINE,reference_catalogue:feedbackRunCatalogue(run),generated_at:new Date().toISOString(),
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
     if(verdict==="incorrect")actual=input.actual_canonical_id?String(input.actual_canonical_id):null;
     if(verdict==="correct"&&!ids.has(actual))return err("Predicted item is not in the canonical item catalogue.",400);
     if(verdict==="incorrect"&&actual!==null&&!ids.has(actual))return err("Select a canonical item ID or leave the identity unknown.",400);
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
  recognition_worker:run.mode==="singlecrop-v61"?"bazaar-recognition-singlecrop-v61-20261204":FEEDBACK_ENGINE,reference_catalogue:feedbackRunCatalogue(run),coarse_retrieval:"crop-aware-cover-v6",
  recorded_via:"authenticated_screenshot_lab_ui",evidence_source:"human_annotation",inference_label_leakage:false};
 const keys=[];
 const indexKey=FEEDBACK_ROOT+"indexes/"+sha+".json";
 const priorIndex=await readJSON(env.BENCHMARK_R2,indexKey);
 const feedbackRevision=(Number(priorIndex?.feedback_revision)||0)+1;
 for(const [feedbackOrder,item] of validated.entries()){
   const timestamp=new Date().toISOString();
   const event_id=crypto.randomUUID();
   const event={...meta,event_id,recorded_at:timestamp,feedback_revision:feedbackRevision,feedback_order:feedbackOrder,...item};
   const key=FEEDBACK_ROOT+sha+"/events/"+timestamp.replace(/[:.]/g,"-")+"-"+event_id+".json";
   await env.BENCHMARK_R2.put(key,JSON.stringify(event),{httpMetadata:{contentType:"application/json"},customMetadata:{kind:"human_ground_truth_feedback_v1",recognition_sha256:sha}});
   keys.push(key);
 }
 // Acknowledging an annotation must not wait for expensive stage diagnostics
 // or a corpus-wide R2 aggregation. Those run within the Cloudflare Worker lifetime.
 const newest=new Date().toISOString();
 await env.BENCHMARK_R2.put(indexKey,JSON.stringify({sha256:sha,latest_feedback_at:newest,latest_event_key:keys.at(-1),feedback_revision:feedbackRevision}),{httpMetadata:{contentType:"application/json"}});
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
  reviewed_real_cards:0,reviewed_correct_top1:0,reviewed_top3_hits:0,reviewed_known_identity_cards:0,reviewed_unknown_identity_rejections:0,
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
   summary.reviewed_known_identity_cards+=c.known_identity_reviews??c.true_detected_reviews;
   summary.reviewed_unknown_identity_rejections+=c.wrong_identity_unknown||0;
   summary.identified_localization_false_positives+=c.false_positive_boxes;
   summary.identified_localization_misses+=c.manual_missed_cards;
   for(const [k,n] of Object.entries(e.stage_failures||{}))summary.stage_failures[k]=(summary.stage_failures[k]||0)+n;
 }
 summary.metrics={
  reviewed_top1_accuracy:summary.reviewed_real_cards?summary.reviewed_correct_top1/summary.reviewed_real_cards:null,
  reviewed_top3_recall:summary.reviewed_known_identity_cards?summary.reviewed_top3_hits/summary.reviewed_known_identity_cards:null,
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
// Bazaar node-choice integration v1: isolated screen recognition, human feedback.
// This module is embedded into the Screenshot Lab Worker. It never changes v6 item output.
const NODE_ROOT="perception/node-choice/";
const NODE_EVENTS="annotations/node-choice-v1/";
function nodeRecognizedScreen(t){return t==="hour_choice"||t==="level_up_choices"}

function nodeResultKey(sha){return NODE_ROOT+"results/"+sha+"/result.json"}
function nodeRequestKey(sha){return NODE_ROOT+"requests/"+sha+".json"}
function nodeInputKeys(sha){return ["perception/inputs/"+sha+".png",NODE_ROOT+"inputs/"+sha+".webp"]}
async function nodeInput(env,sha){
 for(const key of nodeInputKeys(sha))if(await env.BENCHMARK_R2.head(key))return key;
 return null;
}
const NODE_DISCOVERIES="catalogue/node-human-discoveries-v1/";
const NODE_PUBLIC_NAMES="catalogue/node-name-catalogue-v2.json";
const NODE_KINDS=["event","merchant","location","trainer"];
const NODE_ID_RE=/^bazaar:(event|merchant|location|trainer):[a-z0-9][a-z0-9-]{1,63}$/;
function nodeIdKind(id){return NODE_ID_RE.exec(String(id||""))?.[1]||null}
function nodeNormalizeName(text){
 return String(text||"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"")
   .toLowerCase().replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," ");
}
async function nodeDiscoveredEntities(env){
 const page=await env.BENCHMARK_R2.list({prefix:NODE_DISCOVERIES,limit:1000});
 if(page.truncated)throw Error("Node discovery catalogue too large for bounded read");
 const rows=await Promise.all((page.objects||[]).map(o=>readJSON(env.BENCHMARK_R2,o.key)));
 return rows.filter(x=>x?.record_type==="authenticated_node_entity_discovery_v1"&&x.entity_id&&x.name
   &&NODE_KINDS.includes(x.kind)&&nodeIdKind(x.entity_id)===x.kind);
}
async function nodeCatalogue(env){
 const [merchants,events,discovered,publicNames]=await Promise.all([
   readJSON(env.BENCHMARK_R2,"catalogue/encounter-game-art-v1.json"),
   readJSON(env.BENCHMARK_R2,"catalogue/node-event-seeds-v1.json"),
   nodeDiscoveredEntities(env),
   readJSON(env.BENCHMARK_R2,NODE_PUBLIC_NAMES)
 ]);
 if(publicNames?.kind!=="bazaar_node_name_catalogue_v2"||!Array.isArray(publicNames.entries))
   throw Error("Curated node name catalogue unavailable; refusing an incomplete type picker");
 const byId=new Map();
 function add(row,origin){
   const id=String(row?.id||row?.entity_id||"");
   const kind=String(row?.kind||"");
   const name=String(row?.name||"").trim().replace(/\s+/g," ");
   if(!NODE_KINDS.includes(kind)||nodeIdKind(id)!==kind||name.length<2||name.length>80)return;
   const old=byId.get(id);
   if(old){if(origin==="original_game_art"||origin==="original_event_seed")old.name=name;
     old.sources.push(origin);
   }else byId.set(id,{id,name,kind,sources:[origin]});
 }
 for(const row of publicNames.entries)add(row,"curated_name_index");
 for(const row of merchants?.rows||[])add(row,"original_game_art");
 for(const row of events?.rows||[])add(row,"original_event_seed");
 for(const row of discovered)add(row,"human_provisional_discovery");
 return [...byId.values()].sort((a,b)=>a.kind.localeCompare(b.kind)||a.name.localeCompare(b.name));
}
async function nodeStart(req,env){
 const value=await req.json().catch(()=>({})),sha=String(value.sha256||"");
 if(!idok(sha))return err("Invalid screenshot ID.",400);
 if(!env.NODE_QUEUE)return err("Node recognition queue unavailable.",503);
 const key=await nodeInput(env,sha);
 if(!key)return err("Original screenshot not found.",404);
 const result=await readJSON(env.BENCHMARK_R2,nodeResultKey(sha));
 const force=value.force===true&&!nodeRecognizedScreen(result?.screen_type);
 if(result&&!force)return send({ok:true,phase:nodeRecognizedScreen(result.screen_type)?"complete":"not_hour_choice",sha256:sha,already_processed:true});
 const request={schema_version:1,sha256:sha,source_key:key,kind:"node_choice_analyze_v1",
   force_reanalysis:force,queued_at:new Date().toISOString()};
 await env.NODE_QUEUE.send({kind:"node_choice_analyze_v1",sha256:sha,input_key:key});
 await env.BENCHMARK_R2.put(nodeRequestKey(sha),JSON.stringify(request),{httpMetadata:{contentType:"application/json"}});
 return send({ok:true,phase:"queued",sha256:sha,forced:force});
}
async function nodeStatus(req,env){
 const sha=new URL(req.url).searchParams.get("sha")||"";
 if(!idok(sha))return err("Invalid screenshot ID.",400);
 const [result,request]=await Promise.all([
   readJSON(env.BENCHMARK_R2,nodeResultKey(sha)),
   readJSON(env.BENCHMARK_R2,nodeRequestKey(sha))
 ]);
 // A forced retry must not immediately return an older "unknown" result:
 // expose the queued state until the replacement run has been written.
 const stale=result&&request?.force_reanalysis===true&&
   Number.isFinite(Date.parse(request.queued_at))&&
   Date.parse(request.queued_at)>Date.parse(result.generated_at||"");
 if(result&&!stale){
   if(nodeRecognizedScreen(result.screen_type))return send({
     ok:true,sha256:sha,phase:"complete",screen_type:result.screen_type,
     recognizer_version:result.recognizer_version,
     width:result.image_dimensions?.width,height:result.image_dimensions?.height,
     references:result.reference_catalogue,
     choices:result.choices||[],
     ground_truth_confirmed:false,
     message:"Node identities are unverified model predictions from reference artwork.",
     evaluation_scope:"human_review_required_for_accuracy"
   });
   return send({ok:true,sha256:sha,phase:"not_hour_choice",screen_type:"unknown",
     reason:result.detector?.reason||"No supported hour-choice layout detected.",choices:[],
     width:result.image_dimensions?.width,height:result.image_dimensions?.height,
     recognizer_version:result.recognizer_version});
 }
 const error=await readJSON(env.BENCHMARK_R2,NODE_ROOT+"jobs/"+sha+"/error-latest.json");
 if(error&&(!request?.queued_at||!error.at||error.at>=request.queued_at))
   return send({ok:true,sha256:sha,phase:"failed",terminal:true,
     reason:String(error.error||"Node processing failed.").slice(0,200)});
 return send({ok:true,sha256:sha,phase:request?"queued":"not_started",choices:[],
   reanalysis_pending:!!stale});
}
const NODE_SCREEN_MISSES="annotations/node-choice-screen-misses-v1/";
async function nodeReportScreenMiss(req,env){
 const value=await req.json().catch(()=>({})),sha=String(value.sha256||"");
 if(!idok(sha))return err("Invalid screenshot ID.",400);
 const run=await readJSON(env.BENCHMARK_R2,nodeResultKey(sha));
 if(!run)return err("Node screening has not finished.",409);
 if(nodeRecognizedScreen(run.screen_type))return err("This screen already has a node-review interface.",409);
 if(!await nodeInput(env,sha))return err("Original screenshot unavailable.",404);
 const recorded_at=new Date().toISOString(),id=crypto.randomUUID();
 const record={schema_version:1,kind:"human_reported_node_screen_false_negative_v1",
   screenshot_sha256:sha,reported_at:recorded_at,event_id:id,
   claim:"user_reports_three_selectable_nodes_visible",
   source:"authenticated_screenshot_lab",reported_model:run.recognizer_version,
   original_detector_reason:run.detector?.reason||"unknown",
   labels_and_node_identities_provided:false,
   automatic_identity_override:false};
 const key=NODE_SCREEN_MISSES+sha+"/"+recorded_at.replace(/[:.]/g,"-")+"-"+id+".json";
 await env.BENCHMARK_R2.put(key,JSON.stringify(record),{httpMetadata:{contentType:"application/json"}});
 return send({ok:true,saved:true,screenshot_sha256:sha,
   message:"Missed node-choice screen recorded for localization review; no node identities were invented."});
}
async function nodePreview(req,env){
 const sha=new URL(req.url).searchParams.get("sha")||"";
 if(!idok(sha))return err("Invalid screenshot ID.",400);
 const key=await nodeInput(env,sha);
 if(!key)return err("Screenshot unavailable.",404);
 const object=await env.BENCHMARK_R2.get(key);
 if(!object)return err("Screenshot unavailable.",404);
 return new Response(object.body,{headers:{
   "content-type":key.endsWith(".webp")?"image/webp":"image/png",
   "cache-control":"private, no-store","x-content-type-options":"nosniff",
   "referrer-policy":"no-referrer","content-security-policy":"default-src 'none'"
 }});
}
async function nodeFeedbackEvents(env,sha){
 let page, cursor=null, events=[],iterations=0;
 do{
   page=await env.BENCHMARK_R2.list({prefix:NODE_EVENTS+sha+"/events/",limit:1000,...(cursor?{cursor}:{})});
   const arr=await Promise.all((page.objects||[]).map(x=>readJSON(env.BENCHMARK_R2,x.key)));
   events.push(...arr.filter(x=>x?.event_id&&x.screenshot_sha256===sha));
   cursor=page.truncated?page.cursor:null;
   if(++iterations>10)throw Error("Node feedback history exceeds bounded limit");
 }while(cursor);
 return events.sort((a,b)=>String(a.recorded_at).localeCompare(String(b.recorded_at))||
   String(a.event_id).localeCompare(String(b.event_id)));
}
function nodeCurrentFeedback(events){
 const current={};
 for(const x of events)if(["left","middle","right"].includes(x.slot))current[x.slot]=x;
 return current;
}
async function nodeFeedbackState(env,sha){
 const [run,events]=await Promise.all([
   readJSON(env.BENCHMARK_R2,nodeResultKey(sha)),
   nodeFeedbackEvents(env,sha)
 ]);
 if(!run||!nodeRecognizedScreen(run.screen_type))return null;
 const annotations=nodeCurrentFeedback(events);
 const outcomes=[];
 for(const choice of run.choices){
   const label=annotations[choice.slot];
   if(!label)continue;
   outcomes.push({slot:choice.slot,verdict:label.verdict,
     truth:label.actual_canonical_id,
     predicted:choice.predicted_id,
     correct:label.verdict==="correct"||
       (label.verdict==="incorrect"&&label.actual_canonical_id===choice.predicted_id),
     top3_contains_truth:choice.ranked_candidates?.slice(0,3)
       .some(x=>x.canonical_id===label.actual_canonical_id)||false,
     event_id:label.event_id});
 }
 const trueNodes=outcomes.filter(x=>x.verdict!=="not_node"),
   count=outcomes.length;
 return {sha256:sha,annotations:Object.fromEntries(Object.entries(annotations).map(([slot,x])=>[slot,{
     verdict:x.verdict,actual_canonical_id:x.actual_canonical_id,event_id:x.event_id,
     recorded_at:x.recorded_at
   }])),
   evaluation:{schema_version:1,kind:"bazaar_node_choices_human_evaluation_v1",
     screen_type:run.screen_type,reviewed_slots:count,detected_slots:run.choices.length,
     real_nodes_reviewed:trueNodes.length,
     correct_top1:trueNodes.filter(x=>x.correct).length,
     true_identity_in_top3:trueNodes.filter(x=>x.top3_contains_truth).length,
     false_positive_node_regions:outcomes.filter(x=>x.verdict==="not_node").length,
     complete_review:count===run.choices.length,
     source:"authenticated_human_reviews_only",
     note:"Partial labels never constitute full screenshot accuracy.",
     outcomes},total_immutable_events:events.length
 };
}
async function nodeFeedbackGet(req,env){
 const sha=new URL(req.url).searchParams.get("sha")||"";
 if(!idok(sha))return err("Invalid screenshot ID.",400);
 const data=await nodeFeedbackState(env,sha);
 return data?send({ok:true,...data}):err("Selectable-node output not found.",404);
}
async function nodeFeedbackPost(req,env,ctx){
 const raw=await req.text();
 if(raw.length>8192)return err("Node feedback payload too large.",413);
 let value;try{value=JSON.parse(raw)}catch{return err("Invalid JSON.",400)}
 const sha=String(value.sha256||""),slot=String(value.slot||""),verdict=value.verdict;
 if(!idok(sha)||!["left","middle","right"].includes(slot)||
   !["correct","incorrect","not_node"].includes(verdict))return err("Invalid node annotation.",400);
 const run=await readJSON(env.BENCHMARK_R2,nodeResultKey(sha));
 if(!run||!nodeRecognizedScreen(run.screen_type))return err("Selectable-node recognition not ready.",409);
 const choice=(run.choices||[]).find(x=>x.slot===slot);
 if(!choice)return err("Unknown choice slot.",400);
 const catalogue=await nodeCatalogue(env);
 const byId=new Map(catalogue.map(x=>[x.id,x]));
 const ids=new Set(byId.keys());
 const typedName=typeof value.new_entity_name==="string"?value.new_entity_name.trim().replace(/\s+/g," "):"";
 const creating=verdict==="incorrect"&&typedName.length>0;
 const newKind=String(value.new_entity_kind||"");
 const selectedKind=String(value.selected_kind||"");
 const slug=typedName.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase()
   .replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
 if(creating&&(!NODE_KINDS.includes(newKind)||typedName.length<2||
   typedName.length>80||slug.length<2||slug.length>64))
   return err("Enter a valid new node name and type.",400);
 if(creating){
   const sameName=catalogue.filter(x=>nodeNormalizeName(x.name)===nodeNormalizeName(typedName));
   const sameKind=sameName.find(x=>x.kind===newKind);
   if(sameKind)return err("This "+newKind+" already exists. Select it from the "+newKind+" dropdown.",400);
   if(sameName.length)return err("This name belongs to "+[...new Set(sameName.map(x=>x.kind))].join(" or ")+
     ", not "+newKind+". Change the node type.",400);
 }
 const newId=creating?"bazaar:"+newKind+":"+slug:null;
 const actual=verdict==="correct"?choice.predicted_id:
   verdict==="incorrect"?(creating?newId:String(value.actual_canonical_id||"")):null;
 const found=byId.get(actual);
 if(verdict!=="not_node"&&!creating&&!found)
   return err("Choose an identity from the matching type dropdown.",400);
 if(!creating&&selectedKind&&(!NODE_KINDS.includes(selectedKind)||found?.kind!==selectedKind))
   return err("The chosen name does not belong to the selected node type.",400);
 if(verdict==="incorrect"&&actual===choice.predicted_id)
   return err("The entered identity is already predicted; mark Correct.",400);
 if(creating){
  const path=NODE_DISCOVERIES+newKind+"/"+slug+".json";
  const existing=await readJSON(env.BENCHMARK_R2,path);
  if(existing&&(existing.entity_id!==actual||existing.name!==typedName))
   return err("Conflicting existing node name; select its canonical entry.",409);
  if(!existing)await env.BENCHMARK_R2.put(path,JSON.stringify({
   schema_version:1,record_type:"authenticated_node_entity_discovery_v1",
   entity_id:actual,name:typedName,kind:newKind,first_source_screenshot_sha256:sha,
   recorded_at:new Date().toISOString(),validation_status:"human_named_not_independently_verified"
  }),{httpMetadata:{contentType:"application/json"}});
 }
 const event_id=crypto.randomUUID(),recorded_at=new Date().toISOString();
 const event={schema_version:1,kind:"human_node_choice_feedback_v1",event_id,recorded_at,
   screenshot_sha256:sha,slot,slot_index:choice.slot_index,verdict,
   actual_canonical_id:actual,actual_kind:creating?newKind:byId.get(actual)?.kind||null,predicted_canonical_id:choice.predicted_id,
   new_entity_name:creating?typedName:null,new_entity_kind:creating?newKind:null,
   predicted_reference_kind:choice.predicted_reference_kind,
   source_bbox:choice.bbox,source_art_bbox:choice.art_bbox,
   candidate_ranking:choice.ranked_candidates,
   model_version:run.recognizer_version,
   feedback_is_not_inference_input:true,
   source:"authenticated_screenshot_lab"};
 const key=NODE_EVENTS+sha+"/events/"+recorded_at.replace(/[:.]/g,"-")+"-"+event_id+".json";
 await env.BENCHMARK_R2.put(key,JSON.stringify(event),{httpMetadata:{contentType:"application/json"}});
 const state=await nodeFeedbackState(env,sha);
 const evaluationKey=NODE_EVENTS+sha+"/evaluations/"+recorded_at.replace(/[:.]/g,"-")+"-"+event_id+".json";
 await env.BENCHMARK_R2.put(evaluationKey,JSON.stringify(state.evaluation,null,2),{
   httpMetadata:{contentType:"application/json"}
 });
 await env.BENCHMARK_R2.put(NODE_EVENTS+sha+"/evaluation-latest.json",JSON.stringify(state.evaluation,null,2),{
   httpMetadata:{contentType:"application/json"}
 });
 // New human corrections become provenance-tagged visual references on the isolated node track.
 if(env.NODE_QUEUE){
  const sourceKey=await nodeInput(env,sha);
  if(sourceKey){
   const pending=env.NODE_QUEUE.send({kind:"node_choice_learn_from_feedback_v1",sha256:sha,
     input_key:sourceKey,trigger_event_id:event_id});
   if(ctx?.waitUntil)ctx.waitUntil(pending.catch(e=>console.error("Node learning enqueue failed",String(e))));
   else await pending;
  }
 }
 return send({ok:true,saved:true,event_key:key,evaluation_key:evaluationKey,...state});
}
async function nodeCatalogueApi(req,env){
 const values=await nodeCatalogue(env);
 const counts=Object.fromEntries(NODE_KINDS.map(kind=>[kind,values.filter(x=>x.kind===kind).length]));
 return send({schema_version:2,entry_count:values.length,counts,types:NODE_KINDS,scope:"complete_browsable_known_catalogue_not_complete_game",items:values});
}

// Manually drawn node artwork regions are immutable human ground truth, not model detections.
// Supported on recognized hour-choice screens and on screens rejected by the localizer.
// All image crop extraction and learning occur in the node Worker, never the browser.
const NODE_MISSING_ROOT="annotations/node-choice-missing-v1/";
const NODE_MISSING_SLOTS=["left","middle","right"];
function nodeMissingBoxValid(box,dimensions){
 if(!dimensions||!Number.isInteger(dimensions.width)||!Number.isInteger(dimensions.height)||
    !box||!["x","y","width","height"].every(k=>Number.isInteger(box[k])))return false;
 return box.x>=0&&box.y>=0&&box.width>=24&&box.height>=24&&
   box.x+box.width<=dimensions.width&&box.y+box.height<=dimensions.height&&
   box.width<=dimensions.width*.45&&box.height<=dimensions.height*.65;
}
async function nodeMissingHistory(env,sha){
 const page=await env.BENCHMARK_R2.list({prefix:NODE_MISSING_ROOT+sha+"/events/",limit:1000});
 if(page.truncated)throw Error("Manual node annotations exceed bounded read; cannot silently truncate");
 const docs=await Promise.all((page.objects||[]).map(x=>readJSON(env.BENCHMARK_R2,x.key)));
 return docs.filter(x=>x?.kind==="human_node_choice_missing_region_v1"&&
   x.source==="authenticated_screenshot_lab"&&x.screenshot_sha256===sha&&
   NODE_MISSING_SLOTS.includes(x.slot)&&["save","clear"].includes(x.action)&&
   typeof x.recorded_at==="string"&&typeof x.event_id==="string");
}
function nodeMissingLatest(events){
 const bySlot=new Map();
 for(const x of [...events].sort((a,b)=>a.recorded_at.localeCompare(b.recorded_at)||
   a.event_id.localeCompare(b.event_id)))bySlot.set(x.slot,x);
 return bySlot;
}
async function nodeMissingState(env,sha){
 const history=await nodeMissingHistory(env,sha);
 return {ok:true,sha256:sha,
  annotations:[...nodeMissingLatest(history).values()]
    .filter(e=>e.action==="save").sort((a,b)=>NODE_MISSING_SLOTS.indexOf(a.slot)-NODE_MISSING_SLOTS.indexOf(b.slot))
    .map(e=>({slot:e.slot,bbox:e.source_art_bbox,actual_canonical_id:e.actual_canonical_id,
      actual_kind:e.actual_kind,name:e.actual_name,event_id:e.event_id,recorded_at:e.recorded_at,
      provenance:"human_drawn_and_authenticated",learning_status:"queued_or_processed"})),
  total_immutable_events:history.length};
}
async function nodeMissingGet(req,env){
 const sha=new URL(req.url).searchParams.get("sha")||"";
 if(!idok(sha))return err("Invalid screenshot identifier.",400);
 return send(await nodeMissingState(env,sha));
}
function nodeMissingOverlap(a,b){
 const x=Math.max(0,Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x)),
   y=Math.max(0,Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y)),
   inter=x*y;
 return inter/(a.width*a.height+b.width*b.height-inter);
}
async function nodeMissingPost(req,env,ctx){
 const text=await req.text();if(text.length>4096)return err("Manual node annotation is too large.",413);
 let input;try{input=JSON.parse(text)}catch{return err("Invalid JSON.",400)}
 const sha=String(input.sha256||""),slot=String(input.slot||""),action=String(input.action||"save");
 if(!idok(sha)||!NODE_MISSING_SLOTS.includes(slot)||!["save","clear"].includes(action))
   return err("Invalid screenshot, slot or action.",400);
 const run=await readJSON(env.BENCHMARK_R2,nodeResultKey(sha));
 if(!run||run.screenshot_sha256!==sha||!run.image_dimensions)
   return err("Server-side screenshot screening must finish before drawing annotations can be saved.",409);
 const sourceKey=await nodeInput(env,sha);
 if(!sourceKey)return err("Original screenshot is missing.",404);
 const prior=await nodeMissingHistory(env,sha),current=nodeMissingLatest(prior);
 if(action==="clear"&&current.get(slot)?.action!=="save")
   return err("There is no current manual annotation for this slot.",409);
 let bbox=null,actual=null,kind=null,name=null;
 if(action==="save"){
   bbox=input.bbox;
   if(!nodeMissingBoxValid(bbox,run.image_dimensions))
     return err("Draw a valid portrait rectangle within the actual screenshot.",400);
   actual=String(input.actual_canonical_id||"");
   const catalogue=await nodeCatalogue(env);
   let entity=catalogue.find(x=>x.id===actual);
   const proposed=typeof input.new_entity_name==="string"?input.new_entity_name.trim().replace(/\s+/g," "):"";
   if(!entity&&proposed){
     kind=String(input.new_entity_kind||"");
     const slug=proposed.normalize("NFKD").replace(/[\u0300-\u036f]/g,"")
       .toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
     const normal=x=>String(x||"").normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
     if(!NODE_KINDS.includes(kind)||proposed.length<2||proposed.length>80||
        slug.length<2||slug.length>64||catalogue.some(x=>normal(x.name)===normal(proposed)))
       return err("Use an existing name from the dropdown, or enter a valid genuinely missing node name.",400);
     actual="bazaar:"+kind+":"+slug;
     if(catalogue.some(x=>x.id===actual))return err("This canonical identity already exists. Select it.",400);
     const discoveryKey=NODE_DISCOVERIES+kind+"/"+slug+".json";
     const prior=await readJSON(env.BENCHMARK_R2,discoveryKey);
     if(prior&&(prior.entity_id!==actual||prior.name!==proposed))
       return err("Conflicting previously discovered name.",409);
     if(!prior)await env.BENCHMARK_R2.put(discoveryKey,JSON.stringify({
       schema_version:1,record_type:"authenticated_node_entity_discovery_v1",
       entity_id:actual,name:proposed,kind,first_source_screenshot_sha256:sha,
       recorded_at:new Date().toISOString(),validation_status:"human_named_not_independently_verified"
     }),{httpMetadata:{contentType:"application/json"}});
     entity={id:actual,kind,name:proposed};
   }
   if(!entity||nodeIdKind(actual)!==entity.kind)
     return err("Choose a known node identity or propose a new missing name and its type.",400);
   kind=entity.kind;name=entity.name;
   for(const [otherSlot,old] of current){
     if(otherSlot!==slot&&old.action==="save"&&
       nodeMissingOverlap(bbox,old.source_art_bbox)>.32)
       return err("This drawing overlaps another saved node. Select the correct slot or redraw.",400);
   }
 }
 const previousTime=prior.reduce((mx,e)=>Math.max(mx,Date.parse(e.recorded_at)||0),0);
 const recorded_at=new Date(Math.max(Date.now(),previousTime+1)).toISOString(),event_id=crypto.randomUUID();
 const record={schema_version:1,kind:"human_node_choice_missing_region_v1",
   screenshot_sha256:sha,source:"authenticated_screenshot_lab",
   action,slot,slot_index:NODE_MISSING_SLOTS.indexOf(slot),
   source_art_bbox:bbox,actual_canonical_id:actual,actual_kind:kind,actual_name:name,
   source_recognizer_version:run.recognizer_version,
   screenshot_screen_type:run.screen_type,
   original_detector_reason:run.detector?.reason||null,
   region_provenance:"drawn_on_original_uploaded_screenshot",
   source_feedback_only:true,not_pipeline_detection:true,
   recorded_at,event_id};
 const key=NODE_MISSING_ROOT+sha+"/events/"+recorded_at.replace(/[:.]/g,"-")+"-"+event_id+".json";
 await env.BENCHMARK_R2.put(key,JSON.stringify(record),{httpMetadata:{contentType:"application/json"}});
 // Persist first, then trigger bounded server-side crop learning. Cloudflare Queues
 // performs the work; duplicate/same-scene references are blocked at inference.
 if(env.NODE_QUEUE){
   const promise=env.NODE_QUEUE.send({kind:"node_choice_learn_from_feedback_v1",
     sha256:sha,input_key:sourceKey,trigger_event_id:event_id,
     source:"authenticated_manual_node_box"});
   if(ctx?.waitUntil)ctx.waitUntil(promise.catch(e=>console.error("Manual node learning dispatch failed",String(e))));
   else await promise;
 }
 return send({saved:true,event_key:key,action,learning_queued:!!env.NODE_QUEUE,
   ...await nodeMissingState(env,sha)});
}

// Authenticated concise selector and HUD recognition modules.
// Concise, server-rendered UTF-8 game-object export (v2).
// The browser only downloads the authenticated server response.
// Current objects come from persisted top-1 recognition and human corrections.
// Unknown/rejected identities are never presented as identified objects.
const BAZAAR_TEXT_EXPORT_VERSION="bazaar-selector-text/v2";
const BAZAAR_TEXT_FUTURE_SECTIONS=[
  ["skills","SKILLS"],
  ["day_hour","DAY & HOUR"],
  ["win_loss","WIN & LOSS"],
  ["gold","GOLD"],
  ["current_health","CURRENT HEALTH"],
  ["hero","HERO"]
];

function textExportName(id,lookup={}){
  if(!id)return "";
  const known=lookup[id];
  if(typeof known==="string"&&known.trim())return known.trim().replace(/[\r\n]+/g," ");
  return String(id).replace(/^bazaar:(?:item|skill|merchant|event|location|trainer):/,"")
    .split("-").map(s=>s?s[0].toUpperCase()+s.slice(1):"").join(" ");
}
function textExportValue(value){
  if(value===undefined||value===null)return "";
  if(typeof value==="string")return value.replace(/[\r\n\t]+/g," ").trim();
  if(typeof value==="number")return Number.isFinite(value)?String(value):"";
  if(typeof value==="boolean")return value?"Yes":"No";
  if(Array.isArray(value))return value.map(textExportValue).filter(Boolean).join(", ");
  return JSON.stringify(value);
}
function textExportChoice(annotation,top){
  if(annotation?.verdict==="not_card"||annotation?.verdict==="not_node")return null;
  if(annotation?.verdict==="incorrect"){
    // A negative label without its true identity is NOT a top-1 acceptance.
    return annotation.actual_canonical_id?{id:annotation.actual_canonical_id,status:"corrected"}:null;
  }
  if(annotation?.verdict==="correct"){
    const id=annotation.actual_canonical_id||top;
    return id?{id,status:"confirmed"}:null;
  }
  return top?{id:top,status:"predicted"}:null;
}
function textExportCaptured(lines,title,data){
  if(data===undefined||data===null)return;
  const entries=Array.isArray(data)?data:Object.entries(typeof data==="object"?data:{value:data});
  if(!entries.length)return;
  lines.push("",title);
  if(Array.isArray(data)){
    for(const entry of entries)lines.push("- "+textExportValue(entry));
  }else{
    for(const [field,value] of entries){
      const label=field.replace(/_/g," ").replace(/\b\w/g,c=>c.toUpperCase());
      lines.push(label+": "+textExportValue(value));
    }
  }
}
function formatBazaarSelectorTextV1(snapshot){
  const s=snapshot||{},items=s.items||{},nodes=s.nodes||{},future=s.future||{},names=s.names||{};
  const lines=["BAZAAR — IDENTIFIED OBJECTS",""];
  const itemRows=[];
  if(items.present){
    for(const row of items.regions||[]){
      const r=row.region||{},m=row.refined||{};
      const top=m.ranking?.fusion?.[0]?.canonical_entity_id||r.ranked_top?.[0]?.canonical_entity_id||null;
      const decision=textExportChoice(items.feedback?.annotations?.[r.region_id],top);
      if(decision)itemRows.push({name:textExportName(decision.id,names),status:decision.status});
    }
    for(const missing of items.feedback?.missing||[]){
      if(missing.actual_canonical_id)
        itemRows.push({name:textExportName(missing.actual_canonical_id,names),status:"manually identified"});
    }
  }
  if(itemRows.length){
    lines.push("ITEMS");
    itemRows.forEach((r,i)=>lines.push((i+1)+". "+textExportValue(r.name)+" ("+r.status+")"));
  }

  // Position-matched manual annotations take precedence over node predictions.
  const drawn=nodes.manual_missing?.annotations||[];
  const drawnBySlot=new Map(drawn.filter(x=>x.slot).map(x=>[x.slot,x]));
  const nodeRows=[],coveredSlots=new Set();
  if(nodes.present){
    for(const choice of nodes.choices||[]){
      if(choice.slot)coveredSlots.add(choice.slot);
      const manual=drawnBySlot.get(choice.slot);
      if(manual){
        if(manual.actual_canonical_id||manual.name)
          nodeRows.push({slot:choice.slot,name:manual.name||textExportName(manual.actual_canonical_id,names),
            status:"manually identified"});
        continue;
      }
      const annotation=nodes.feedback?.annotations?.[choice.slot];
      const top=choice.predicted_id||choice.ranked_candidates?.[0]?.canonical_id||null;
      const decision=textExportChoice(annotation,top);
      if(decision)nodeRows.push({slot:choice.slot,
        name:decision.id===top&&choice.predicted_name?choice.predicted_name:textExportName(decision.id,names),
        status:decision.status});
    }
  }
  for(const manual of drawn){
    if(coveredSlots.has(manual.slot)||(!manual.actual_canonical_id&&!manual.name))continue;
    nodeRows.push({slot:manual.slot,name:manual.name||textExportName(manual.actual_canonical_id,names),
      status:"manually identified"});
  }
  if(nodeRows.length){
    if(itemRows.length)lines.push("");
    lines.push("NODES");
    for(const row of nodeRows)
      lines.push((row.slot?textExportValue(row.slot).toUpperCase()+": ":"")+textExportValue(row.name)+" ("+row.status+")");
  }

  // These sections remain schema-supported, but appear ONLY after real extraction.
  for(const [key,title] of BAZAAR_TEXT_FUTURE_SECTIONS){
    const section=future[key];
    if(section?.status==="captured")
      textExportCaptured(lines,title,section.data);
  }
  if(!itemRows.length&&!nodeRows.length&&!BAZAAR_TEXT_FUTURE_SECTIONS.some(([key])=>
    future[key]?.status==="captured"&&future[key]?.data!==undefined&&future[key]?.data!==null))
    lines.push("No identified objects available.");
  lines.push("");
  return lines.join("\n")+"\n";
}
async function buildBazaarSelectorExportV1(env,sha){
  const run=await feedbackRun(env,sha);
  if(run&&!run.complete)return {status:409,error:"Wait for all 32px item rankings to finish before exporting."};
  const [rawNode,drawn,hud]=await Promise.all([
    readJSON(env.BENCHMARK_R2,nodeResultKey(sha)),
    nodeMissingState(env,sha),
    hudStateV2(env,sha).catch(error=>{
      console.error("Optional HUD parsing failed; preserving card and node export",String(error));
      return null;
    })
  ]);
  if(!run&&!rawNode&&!(drawn?.annotations||[]).length&&hud?.screen_layout!=="board_hud_detected")
    return {status:404,error:"No completed screenshot selector results found."};
  const [cardFeedback,nodeFeedback]=await Promise.all([
    run?feedbackPublicState(env,sha,run):Promise.resolve(null),
    rawNode?nodeFeedbackState(env,sha):Promise.resolve(null)
  ]);
  // No detailed candidate artifact reads, art previews or diagnostic output.
  const state={
    format:BAZAAR_TEXT_EXPORT_VERSION,sha256:sha,
    items:{present:!!run,regions:run?.runs||[],feedback:cardFeedback},
    nodes:{present:!!rawNode&&nodeRecognizedScreen(rawNode.screen_type),
      choices:rawNode?.choices||[],feedback:nodeFeedback,manual_missing:drawn},
    future:{
      skills:{status:hud?.skills?.some(x=>x.identity)?"captured":"not_captured",
        data:(hud?.skills||[]).filter(x=>x.identity).map(x=>x.identity)},
      day_hour:{status:Number.isInteger(hud?.day)||Number.isInteger(hud?.hour)?"captured":"not_captured",
        data:{...(Number.isInteger(hud?.day)?{day:hud.day}:{}),
          ...(Number.isInteger(hud?.hour)?{hour:hud.hour}:{})}},
      win_loss:{status:Number.isInteger(hud?.victories?.wins)?"captured":"not_captured",
        data:{...(Number.isInteger(hud?.victories?.wins)?{wins:hud.victories.wins}:{}),
          ...(Number.isInteger(hud?.victories?.losses)?{losses:hud.victories.losses}:{})}},
      gold:{status:Number.isInteger(hud?.bank?.gold)||Number.isInteger(hud?.bank?.income)?"captured":"not_captured",
        data:{...(Number.isInteger(hud?.bank?.gold)?{bank_gold:hud.bank.gold}:{}),
          ...(Number.isInteger(hud?.bank?.income)?{income:hud.bank.income}:{})}},
      current_health:{status:Number.isInteger(hud?.health?.current)?"captured":"not_captured",
        data:Number.isInteger(hud?.health?.current)?{current:hud.health.current}:null},
      hero:{status:(typeof hud?.hero?.identity==="string"&&!!hud.hero.identity)||
          Number.isInteger(hud?.hero?.level)?"captured":"not_captured",
        data:{...(typeof hud?.hero?.identity==="string"&&hud.hero.identity?{name:hud.hero.identity}:{}),
          ...(Number.isInteger(hud?.hero?.level)?{level:hud.hero.level}:{})}}
    }
  };
  return {status:200,body:formatBazaarSelectorTextV1(state)};
}

async function bazaarSelectorTextExportV1(request,env){
  const sha=new URL(request.url).searchParams.get("sha")||"";
  if(!idok(sha))return err("A valid screenshot SHA-256 is required.",400);
  const exported=await buildBazaarSelectorExportV1(env,sha);
  if(exported.status!==200)return err(exported.error,exported.status);
  return new Response(exported.body,{status:200,headers:{
    "content-type":"text/plain; charset=utf-8",
    "content-disposition":'attachment; filename="bazaar-selector-'+sha.slice(0,12)+'.txt"',
    "cache-control":"private, no-store","x-content-type-options":"nosniff",
    "referrer-policy":"no-referrer","content-security-policy":"default-src 'none'"
  }});
}

// Server-only structured Bazaar HUD recognizer v1. No human labels passed into inference.
// The initial digit reference bank contains observed glyphs only; unseen digits must remain unknown.
// Sample templates extracted from December 18 2026 screenshot crops, not calibrated unseen accuracy.
const HUD_SCHEMA_VERSION="bazaar_hud_v1";
const HUD_ROOT="perception/hud-v2/results/";
const HUD_GLYPHS={"0":[{"source":"health","shape":[17,32],"bits":"1ff1ff3ff3ff7c3f81f81f81f81f81f81f81f81f83f837e33ff3ff1ff"}],"2":[{"source":"bank","shape":[23,34],"bits":"1f01f83fc3fe38e70f00f00e00e01e03c03c0780f01e01c03c07ff7ff3fe"}],"3":[{"source":"day","shape":[18,30],"bits":"ffcffeffe7ff3fe07c07c07c0fc0fe0ff0ff00f00f00f7ff7ffffcff8"}],"5":[{"source":"health","shape":[19,32],"bits":"ffeffe7ff7ff7f87807807f07f87fe3ff0bf00700700700700f7ff7feffc"}],"6":[{"source":"income","shape":[18,29],"bits":"3fc3fc3fe3fe7c0f00f00ff0ff8ffeffff2ff07f07f07f077df7ff3fe3fc"}],"7":[{"source":"health","shape":[23,32],"bits":"fff7ff3ff3ff06f00e00e01e01e03c0380380780700f00e00e01e01c03c0"}]};
async function parsePNG(arrayBuffer){
 const b=new Uint8Array(arrayBuffer),sig=[137,80,78,71,13,10,26,10];
 if(b.length<40||sig.some((v,i)=>b[i]!==v))throw Error("invalid PNG image");
 const u32=i=>((b[i]<<24)|(b[i+1]<<16)|(b[i+2]<<8)|b[i+3])>>>0;
 let off=8,w=0,h=0,depth=0,type=0,interlace=0,parts=[];
 while(off+12<=b.length){
  const len=u32(off);off+=4;const name=String.fromCharCode(...b.subarray(off,off+4));off+=4;
  if(off+len+4>b.length)throw Error("truncated PNG");
  if(name==="IHDR"){w=u32(off);h=u32(off+4);depth=b[off+8];type=b[off+9];interlace=b[off+12]}
  if(name==="IDAT")parts.push(b.subarray(off,off+len));
  off+=len+4;if(name==="IEND")break;
 }
 const nch={0:1,2:3,4:2,6:4}[type];
 if(!nch||depth!==8||interlace!==0||w<8||w>4096||h<8||h>4096||w*h>12000000)throw Error("unsupported PNG format");
 const n=parts.reduce((v,p)=>v+p.length,0),compressed=new Uint8Array(n);let at=0;
 for(const p of parts){compressed.set(p,at);at+=p.length}
 const raw=new Uint8Array(await new Response(new Blob([compressed]).stream()
    .pipeThrough(new DecompressionStream("deflate"))).arrayBuffer());
 const stride=w*nch,data=new Uint8Array(h*stride);
 const paeth=(a,b,c)=>{const p=a+b-c,da=Math.abs(p-a),db=Math.abs(p-b),dc=Math.abs(p-c);return da<=db&&da<=dc?a:db<=dc?b:c};
 let ix=0;
 for(let y=0;y<h;y++){
  const filter=raw[ix++],row=y*stride;
  for(let x=0;x<stride;x++){
   const a=x>=nch?data[row+x-nch]:0,
     b=y?data[row-stride+x]:0,
     c=y&&x>=nch?data[row-stride+x-nch]:0;
   const f=filter===0?0:filter===1?a:filter===2?b:filter===3?Math.floor((a+b)/2):filter===4?paeth(a,b,c):null;
   if(f===null)throw Error("PNG unsupported scanline filter");
   data[row+x]=(raw[ix++]+f)&255;
  }
 }
 const rgb=new Uint8Array(w*h*3);
 for(let i=0;i<w*h;i++){
  const t=i*nch,k=i*3,alpha=(type===6?data[t+3]:type===4?data[t+1]:255)/255;
  if(type===2||type===6){for(let j=0;j<3;j++)rgb[k+j]=Math.round(data[t+j]*alpha)}
  else{for(let j=0;j<3;j++)rgb[k+j]=Math.round(data[t]*alpha)}
 }
 return {width:w,height:h,rgb};
}
function hudRGB(img,x,y){
  const xi=Math.max(0,Math.min(img.width-1,Math.round(x)));
  const yi=Math.max(0,Math.min(img.height-1,Math.round(y)));
  const i=(yi*img.width+xi)*3;
  return [img.rgb[i],img.rgb[i+1],img.rgb[i+2]];
}
function hudRect(img,nativeBox){
  return nativeBox.map((n,i)=>Math.round(n*(i%2===0?img.width/2048:img.height/1472)));
}
function hudMask([r,g,b],kind){
  if(kind==="white")return r>180&&g>180&&b>140&&Math.abs(r-g)<55;
  if(kind==="yellow")return r>135&&g>97&&r>b*1.35&&g>b*1.16;
  if(kind==="dark")return r<105&&g<95&&b<85;
  if(kind==="cyan")return b>100&&b>r*1.30&&g>r*1.10;
  return false;
}
function hudComponents(img,rect,kind){
  const [x0,y0,x1,y1]=rect.map(Math.round),w=Math.max(0,x1-x0),h=Math.max(0,y1-y0);
  if(w===0||h===0||w*h>150000)return [];
  const mask=new Uint8Array(w*h),visited=new Uint8Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const [r,g,b]=hudRGB(img,x0+x,y0+y);
    mask[y*w+x]=hudMask([r,g,b],kind)?1:0;
  }
  const queue=new Int32Array(w*h),found=[];
  for(let seed=0;seed<mask.length;seed++){
    if(!mask[seed]||visited[seed])continue;
    let front=0,back=0,area=0,xmin=w,ymin=h,xmax=0,ymax=0;
    queue[back++]=seed;visited[seed]=1;
    while(front<back){
      const p=queue[front++],x=p%w,y=Math.floor(p/w);area++;
      xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);ymin=Math.min(ymin,y);ymax=Math.max(ymax,y);
      for(const delta of [-1,1,-w,w,-w-1,-w+1,w-1,w+1]){
        const q=p+delta;if(q<0||q>=mask.length||visited[q]||!mask[q])continue;
        const qx=q%w,qy=Math.floor(q/w);
        if(Math.abs(qx-x)>1||Math.abs(qy-y)>1)continue;
        visited[q]=1;queue[back++]=q;
      }
    }
    found.push({x:xmin,y:ymin,width:xmax-xmin+1,height:ymax-ymin+1,area,mask,w,h});
  }
  return found.sort((a,b)=>a.x-b.x);
}
function hudGlyphBits(component){
  const bits=new Uint8Array(240);
  for(let y=0;y<20;y++)for(let x=0;x<12;x++){
    const xx=component.x+Math.min(component.width-1,Math.floor((x+.5)*component.width/12));
    const yy=component.y+Math.min(component.height-1,Math.floor((y+.5)*component.height/20));
    bits[y*12+x]=component.mask[yy*component.w+xx];
  }
  return bits;
}
function hudTemplateBits(hex){
  const bits=new Uint8Array(240),value=BigInt("0x"+hex);
  for(let i=0;i<240;i++)bits[i]=Number((value>>BigInt(239-i))&1n);
  return bits;
}
const HUD_DIGIT_TEMPLATES=Object.entries(HUD_GLYPHS).flatMap(([digit,variants])=>variants.map(v=>({
  digit,shape:v.shape,bits:hudTemplateBits(v.bits)
})));
function hudIdentifyDigit(component){
  const bits=hudGlyphBits(component);let first=null,second=null;
  for(const template of HUD_DIGIT_TEMPLATES){
    let intersection=0,union=0,disagree=0;
    for(let i=0;i<bits.length;i++){
      if(bits[i]&&template.bits[i])intersection++;
      if(bits[i]||template.bits[i])union++;
      if(bits[i]!==template.bits[i])disagree++;
    }
    const intersectionScore=union?intersection/union:0;
    const similarity=.65*intersectionScore+.35*(1-disagree/bits.length);
    if(!first||similarity>first.score){second=first;first={digit:template.digit,score:similarity};}
    else if(!second||similarity>second.score)second={digit:template.digit,score:similarity};
  }
  // This is a deliberately conservative closed-set recognizer: unfamiliar glyphs
  // and visually ambiguous best-vs-second candidates are not converted to numbers.
  return first&&first.score>=.78&&(!second||first.score-second.score>=.035)?first:null;
}
function hudReadDigits(img,box,kind,expectedMin=1,expectedMax=3){
  const [x0,y0,x1,y1]=hudRect(img,box),sx=img.width/2048,sy=img.height/1472;
  const components=hudComponents(img,[x0,y0,x1,y1],kind).filter(c=>
    c.width>=Math.max(6,Math.round(8*sx))&&c.height>=Math.max(13,Math.round(16*sy))&&
    c.width<=Math.round(37*sx)&&c.height<=Math.round(40*sy)&&
    c.area>=Math.round(75*sx*sy)
  );
  if(components.length<expectedMin||components.length>expectedMax)return {value:null,reason:"glyph_count_unverified",components:components.length};
  let digits="",minScore=1;
  for(const c of components){
    const result=hudIdentifyDigit(c);
    if(!result)return {value:null,reason:"unrecognized_or_ambiguous_digit",components:components.length};
    digits+=result.digit;minScore=Math.min(minScore,result.score);
  }
  const value=Number(digits);
  return {value:Number.isSafeInteger(value)?value:null,reason:"matched_reference_glyphs",glyph_match:minScore,components:components.length};
}
function hudCountVictories(img){
  const [x0,y0,x1,y1]=hudRect(img,[85,565,290,663]),sx=img.width/2048,sy=img.height/1472;
  const found=hudComponents(img,[x0,y0,x1,y1],"cyan").filter(c=>
    c.area>=Math.round(110*sx*sy)&&c.width>=Math.round(8*sx)&&c.width<=Math.round(24*sx)&&
    c.height>=Math.round(15*sy)&&c.height<=Math.round(33*sy)
  );
  if(found.length>10)return null;
  return found.length?found.length:null;
}
function hudLayoutGuard(img){
 // The green HP bar can move vertically as the game layout scales and shifts.
 // Preserve horizontal evidence but search within a bounded vertical band.
 const points=[750,850,950,1040,1340,1520,1630];
 let peak=0,matchingRows=0,peakY=null;
 for(let i=-9;i<=9;i++){
  const y=(1149/1472+i*.0075)*img.height;
  let green=0;
  for(const x of points){
   const [r,g,b]=hudRGB(img,x*img.width/2048,y);
   if(g>85&&g>r*1.30&&g>b*.89)green++;
  }
  if(green>peak){peak=green;peakY=Math.round(y)}
  if(green>=5)matchingRows++;
 }
 return {passed:peak>=5&&matchingRows>=2,
  health_bar_green_points:peak,sampled_points:points.length,
  supporting_horizontal_rows:matchingRows,bar_y_px:peakY,
  method:"adaptive_green_health_bar_v2"};
}
function hudRecognizePixelsV1(img){
  if(!img||!img.width||!img.height||!img.rgb||img.width*img.height>12000000)
    throw Error("Invalid HUD image pixel buffer");
  const guard=hudLayoutGuard(img);
  const base={schema_version:1,kind:HUD_SCHEMA_VERSION,pixel_size:{width:img.width,height:img.height},
    screen_layout:guard.passed?"board_hud_detected":"unsupported_or_unlocalized",
    layout_evidence:guard,stage:"reference_glyph_matching_v2_dynamic_bar",
    hour_visual_semantics:{measurement:"lit_clock_ticks",not_digit_ocr:true,state:"unrecognized"},
    limitations:["Glyph references currently cover digits 0,2,3,5,6,7 only.",
      "Hour is the count of lit clock ticks, not an OCR numeral; tick recognition is unverified.",
      "Losses derive from Day minus Victories; do not perform independent loss recognition.",
      "Skill and hero identities need independent artwork references.",
      "Values have not been validated on independent screenshots."]};
  if(!guard.passed)return {...base,day:null,hour:null,victories:null,bank:null,health:null,prestige:null,hero:null,skills:[]};
  const day=hudReadDigits(img,[158,650,193,701],"dark",1,2);
  const health=hudReadDigits(img,[1140,1127,1210,1174],"white",1,5);
  const gold=hudReadDigits(img,[1954,1129,1995,1179],"yellow",1,3);
  const income=hudReadDigits(img,[1787,1130,1824,1177],"yellow",1,3);
  const victories=hudCountVictories(img);
  // These regions are deliberately not assigned unverified semantic identities.
  const hero={portrait_detected:true,identity:null,level:null,
    bbox:hudRect(img,[1050,1178,1340,1437]),status:"portrait_visible_identity_unverified"};
  const skillProbe=hudComponents(img,hudRect(img,[659,1195,818,1352]),"cyan")
    .filter(c=>c.area>40*(img.width/2048)*(img.height/1472));
  const skills=skillProbe.length?[{slot:1,identity:null,bbox:hudRect(img,[665,1200,807,1340]),
    status:"visible_icon_identity_unverified"}]:[];
  return {...base,
    day:day.value,hour:null,
    victories:victories===null?null:{wins:victories,
      losses:Number.isSafeInteger(day.value)&&day.value>=victories?day.value-victories:null,
      losses_source:"derived_day_minus_victories",source:"filled_trophy_markers"},
    prestige:null,
    bank:{gold:gold.value,income:income.value,
      warning:"Distinct visible bank balance and +income fields; unreadable numbers remain null"},
    health:{current:health.value},
    hero,skills,
    numeric_diagnostics:{day,health,gold,income}
  };
}
async function hudReadOrAnalyzeV1(env,sha){
  if(!/^[a-f0-9]{64}$/.test(sha))throw Error("Invalid screenshot identifier");
  const key=HUD_ROOT+sha+"/result.json";
  const cached=await readJSON(env.BENCHMARK_R2,key);
  if(cached?.kind===HUD_SCHEMA_VERSION)return cached;
  const input=await env.BENCHMARK_R2.get("perception/inputs/"+sha+".png");
  if(!input)return null;
  const source=await parsePNG(await input.arrayBuffer());
  const data={...hudRecognizePixelsV1(source),sha256:sha,generated_at:new Date().toISOString()};
  await env.BENCHMARK_R2.put(key,JSON.stringify(data),{httpMetadata:{contentType:"application/json"}});
  return data;
}
async function hudApiV1(req,env){
  const sha=new URL(req.url).searchParams.get("sha")||"";
  if(!/^[a-f0-9]{64}$/.test(sha))return err("Invalid screenshot SHA-256",400);
  const output=await hudReadOrAnalyzeV1(env,sha);
  if(!output)return err("Screenshot pixels unavailable",404);
  return send(output);
}

// Cloudflare-only HUD human review, append-only R2 events, and cross-scene visual learning.
// No inference may use the ground truth for its own screenshot.
// No zero-shot guesses for unverified digits, skills, heroes, or clock states.

const HUD_REVIEW_PREFIX="annotations/hud-v2/";
const HUD_EXAMPLE_PREFIX=HUD_REVIEW_PREFIX+"examples/";
const HUD_NUMERIC_FIELDS={
 day:{min:1,max:99,box:[158,650,193,701],color:"dark"},
 hour:{min:0,max:24},
 wins:{min:0,max:20},
 prestige_current:{min:0,max:99},
 prestige_max:{min:1,max:99},
 bank_gold:{min:0,max:999999,box:[1954,1129,1995,1179],color:"yellow"},
 bank_income:{min:0,max:999999,box:[1787,1130,1824,1177],color:"yellow"},
 health_current:{min:0,max:999999,box:[1140,1127,1210,1174],color:"white"},
 hero_level:{min:1,max:50}
};
const HUD_NAME_FIELDS=new Set(["hero",...Array.from({length:8},(_,i)=>"skill_"+(i+1))]);
const HUD_VISUAL_NUMERIC_FIELDS={hour:[60,700,300,902],wins:[85,565,290,663],prestige_current:[110,865,322,935],prestige_max:[110,865,322,935],hero_level:[1050,1350,1150,1440]};
const HUD_FIELDS=[...Object.keys(HUD_NUMERIC_FIELDS),...HUD_NAME_FIELDS];
const HUD_REVIEW_VERDICTS=new Set(["confirmed","corrected","not_readable","located","clear"]);
// User-drawn coordinates refer to the *original normalized screenshot PNG*,
// never a CSS-scaled preview or a different screenshot. Bound both geometry and
// area so a malicious client cannot train on whole images or off-image pixels.
function hudValidBoxV3(box,size){
  if(!box||typeof box!=="object"||Array.isArray(box)||!size)return false;
  const {width:W,height:H}=size,{x,y,width,height}=box;
  return [W,H,x,y,width,height].every(Number.isSafeInteger)&&W>=64&&H>=64&&
    x>=0&&y>=0&&width>=10&&height>=10&&x+width<=W&&y+height<=H&&
    width<=W*.8&&height<=H*.8&&width*height<=W*H*.45;
}
function hudSourceBoxV3(box){
  return box?{x:box.x,y:box.y,width:box.width,height:box.height}:null;
}
const HUD_TEXT_NAME=/^[\p{L}\p{N}][\p{L}\p{N} .'’()/-]{1,79}$/u;
function hudFieldPrediction(raw,field){
  if(!raw)return null;
  const path={
   day:raw.day,hour:raw.hour,wins:raw.victories?.wins,
   prestige_current:raw.prestige?.current,prestige_max:raw.prestige?.max,
   bank_gold:raw.bank?.gold,bank_income:raw.bank?.income,
   health_current:raw.health?.current,
   hero_level:raw.hero?.level,hero:raw.hero?.identity,
  };
  const match=/^skill_([1-8])$/.exec(field);
  const value=match?raw.skills?.[Number(match[1])-1]?.identity:path[field];
  return value===undefined?null:value;
}
function hudReviewValue(field,verdict,provided,prediction){
  if(verdict==="clear"||verdict==="not_readable"||verdict==="located")return null;
  const source=verdict==="confirmed"?prediction:provided;
  if(field in HUD_NUMERIC_FIELDS){
    const {min,max}=HUD_NUMERIC_FIELDS[field];
    if(typeof source!=="number"||!Number.isSafeInteger(source)||source<min||source>max)
      return {error:"Provide an integer within the allowed range for "+field+"."};
    return {value:source};
  }
  const clean=typeof source==="string"?source.normalize("NFC").replace(/\s+/g," ").trim():"";
  if(!HUD_NAME_FIELDS.has(field)||!HUD_TEXT_NAME.test(clean))
    return {error:"Provide a readable hero or skill name (2–80 letters/numbers)."};
  return {value:clean};
}
async function hudFeedbackEventsV2(env,sha){
  const events=[];let cursor=null,rounds=0;
  do{
    const page=await env.BENCHMARK_R2.list({prefix:HUD_REVIEW_PREFIX+sha+"/events/",limit:1000,...(cursor?{cursor}:{})});
    for(const record of await Promise.all((page.objects||[]).map(x=>readJSON(env.BENCHMARK_R2,x.key))))
      if(record?.kind==="bazaar_hud_human_review_v2"&&record.screenshot_sha256===sha&&HUD_FIELDS.includes(record.field))
        events.push(record);
    cursor=page.truncated?page.cursor:null;
    if(++rounds>10)throw Error("HUD feedback history too large; refusing silent truncation");
  }while(cursor);
  return events.sort((a,b)=>String(a.recorded_at).localeCompare(String(b.recorded_at))||
    String(a.event_id).localeCompare(String(b.event_id)));
}
function hudFeedbackLatestV2(events){
  const latest={};
  for(const e of events){
    if(e.verdict==="clear")delete latest[e.field];
    else latest[e.field]={field:e.field,verdict:e.verdict,value:e.value??null,
      recorded_at:e.recorded_at,event_id:e.event_id,training_status:e.training_status||"not_applicable",
      bbox:hudSourceBoxV3(e.bbox)};
  }
  return latest;
}
async function hudFeedbackReadV2(req,env){
  const sha=new URL(req.url).searchParams.get("sha")||"";
  if(!idok(sha))return err("Invalid screenshot ID",400);
  const events=await hudFeedbackEventsV2(env,sha);
  return send({schema_version:2,screenshot_sha256:sha,annotations:hudFeedbackLatestV2(events),
    total_immutable_events:events.length});
}
function hudHexFromBits(bits){
  let hex="";
  for(let i=0;i<240;i+=4){
    let nibble=0;
    for(let j=0;j<4;j++)nibble=(nibble<<1)|Number(bits[i+j]===1);
    hex+=nibble.toString(16);
  }
  return hex;
}
function hudHashSceneV2(img){
  // 64-bit perceptual sign signature of screenshot background; stable for close
  // re-encodings, unlike the SHA of raw screenshot bytes.
  const arr=[];
  for(let y=0;y<8;y++)for(let x=0;x<9;x++){
    const [r,g,b]=hudRGB(img,Math.round(img.width*(.22+x*.065)),Math.round(img.height*(.10+y*.070)));
    arr.push(Math.round(.299*r+.587*g+.114*b));
  }
  let bits="";
  for(let y=0;y<8;y++)for(let x=0;x<8;x++)bits+=arr[y*9+x]>arr[y*9+x+1]?"1":"0";
  return BigInt("0b"+bits).toString(16).padStart(16,"0");
}
function hudSceneDistanceV2(a,b){
  if(!/^[a-f0-9]{16}$/.test(a||"")||!/^[a-f0-9]{16}$/.test(b||""))return 64;
  let x=BigInt("0x"+a)^BigInt("0x"+b),n=0;
  while(x){n+=Number(x&1n);x>>=1n;}return n;
}
function hudNumericComponentsV2(img,field,selectedBox=null){
  const cfg=HUD_NUMERIC_FIELDS[field];
  if(!cfg?.color||(!cfg.box&&!selectedBox))return null;
  const [x0,y0,x1,y1]=selectedBox?
    [selectedBox.x,selectedBox.y,selectedBox.x+selectedBox.width,selectedBox.y+selectedBox.height]:
    hudRect(img,cfg.box);
  const sx=img.width/2048,sy=img.height/1472;
  return hudComponents(img,[x0,y0,x1,y1],cfg.color).filter(c=>
    c.width>=Math.max(6,Math.round(8*sx))&&c.height>=Math.max(13,Math.round(16*sy))&&
    c.width<=Math.round(37*sx)&&c.height<=Math.round(40*sy)&&
    c.area>=Math.round(75*sx*sy));
}
function hudNameSignatureV2(img,field,selectedBox=null){
  const boxes={hero:[1050,1178,1340,1437],skill_1:[665,1200,807,1340],...HUD_VISUAL_NUMERIC_FIELDS},box=boxes[field];
  if(!box&&!selectedBox)return null;
  const [x0,y0,x1,y1]=selectedBox?
    [selectedBox.x,selectedBox.y,selectedBox.x+selectedBox.width,selectedBox.y+selectedBox.height]:
    hudRect(img,box);
  const cells=[];
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){
    const [r,g,b]=hudRGB(img,x0+(x+.5)*(x1-x0)/16,y0+(y+.5)*(y1-y0)/16);
    cells.push((Math.min(15,Math.floor(r/16))).toString(16),(Math.min(15,Math.floor(g/16))).toString(16),(Math.min(15,Math.floor(b/16))).toString(16));
  }
  return cells.join("");
}
// Preserve 32x32 antialiased server-extracted portrait/skill artwork for
// the item-style matcher. The earlier 16px sample stays available as fallback.
function hudArtworkRGB32V3(img,field,selectedBox=null){
 const boxes={hero:[1050,1178,1340,1437],skill_1:[665,1200,807,1340]};
 const native=boxes[field];
 if(!selectedBox&&!native)return null;
 const [x0,y0,x1,y1]=selectedBox?
   [selectedBox.x,selectedBox.y,selectedBox.x+selectedBox.width,selectedBox.y+selectedBox.height]:
   hudRect(img,native);
 const w=x1-x0,h=y1-y0;
 if(!Number.isFinite(w)||!Number.isFinite(h)||w<10||h<10)return null;
 const rgb=new Uint8Array(3072);
 for(let y=0;y<32;y++)for(let x=0;x<32;x++){
  const rgbSum=[0,0,0];
  for(const dy of [.25,.75])for(const dx of [.25,.75]){
   const pixel=hudRGB(img,x0+(x+dx)*w/32,y0+(y+dy)*h/32);
   for(let c=0;c<3;c++)rgbSum[c]+=pixel[c];
  }
  for(let c=0;c<3;c++)rgb[(y*32+x)*3+c]=Math.round(rgbSum[c]/4);
 }
 return btoa(String.fromCharCode(...rgb));
}

function hudLearnSampleV2(img,sha,field,value,event,selectedBox=null){
  const scene_signature=hudHashSceneV2(img);
  const region_metadata={bbox:hudSourceBoxV3(selectedBox),
    region_source:selectedBox?"human_drawn":"static_hud_layout_v1",
    image_size:{width:img.width,height:img.height}};
  if(field in HUD_NUMERIC_FIELDS){
    const components=hudNumericComponentsV2(img,field,selectedBox);
    const str=String(value);
    if(!components){
      const icon=hudNameSignatureV2(img,field,selectedBox);
      if(!icon)return {training_status:"no_validated_visual_region",sample:null};
      return {training_status:"quarantined_non_ocr_visual_example",sample:{
        schema_version:2,kind:"authenticated_hud_visual_example_v2",field,source_sha256:sha,
        scene_signature,truth:value,truth_source_event_id:event.event_id,
        recorded_at:event.recorded_at,source:"human_reviewed_numeric_visual_state",
        ...region_metadata,icon_16_rgb4:icon
      }};
    }
    if(components.length!==str.length)
      return {training_status:"glyph_count_mismatch_not_trained",sample:null};
    return {training_status:"quarantined_glyph_examples",sample:{
      schema_version:2,kind:"authenticated_hud_visual_example_v2",field,source_sha256:sha,
      scene_signature,truth:value,truth_source_event_id:event.event_id,
      recorded_at:event.recorded_at,source:"human_review_with_verified_segmentation",
      ...region_metadata,glyphs:components.map((c,i)=>({digit:str[i],bits:hudHexFromBits(hudGlyphBits(c)),
        width:c.width,height:c.height,area:c.area}))}};
  }
  if(HUD_NAME_FIELDS.has(field)){
    const pixels=hudNameSignatureV2(img,field,selectedBox);
    if(!pixels)return {training_status:"no_icon_region",sample:null};
    return {training_status:"quarantined_icon_example",sample:{
      schema_version:2,kind:"authenticated_hud_visual_example_v2",field,source_sha256:sha,
      scene_signature,truth:value,truth_source_event_id:event.event_id,
      recorded_at:event.recorded_at,source:"human_named_icon_provisional",
      ...region_metadata,icon_16_rgb4:pixels,
      icon_32_rgb8_b64:hudArtworkRGB32V3(img,field,selectedBox),
      artwork_descriptor_version:"hud_artwork_rgb32_v3"}};
  }
  return {training_status:"not_visual_trainable_yet",sample:null};
}
async function hudFeedbackPostV2(req,env){
  const text=await req.text();
  if(text.length>4096)return err("HUD review payload too large",413);
  let payload;try{payload=JSON.parse(text)}catch{return err("Malformed JSON",400)}
  const sha=String(payload?.sha256||""),field=String(payload?.field||""),verdict=payload?.verdict;
  if(!idok(sha)||!HUD_FIELDS.includes(field)||!HUD_REVIEW_VERDICTS.has(verdict))
    return err("Invalid screenshot, HUD field or review verdict",400);
  // The screenshot must exist in the private R2 input corpus. Do not require
  // the experimental HUD layout classifier to succeed before accepting a human
  // correction: unknown layouts are precisely what corrections should cover.
  const baseline=await hudReadOrAnalyzeV1(env,sha);
  if(!baseline)return err("Uploaded screenshot pixels were not found",404);
  const layoutVerified=baseline.screen_layout==="board_hud_detected";
  const hasBox=Object.prototype.hasOwnProperty.call(payload,"bbox");
  if(hasBox&&payload.bbox!==null&&!hudValidBoxV3(payload.bbox,baseline.pixel_size))
    return err("Invalid drawn HUD region. Draw inside this screenshot, at least 10 × 10 pixels.",400);
  const bbox=hasBox?hudSourceBoxV3(payload.bbox):null;
  if(verdict==="located"&&!bbox)
    return err("Draw a HUD rectangle before saving its location.",400);
  const validated=hudReviewValue(field,verdict,payload?.value,hudFieldPrediction(baseline,field));
  if(validated?.error)return err(validated.error,400);
  const now=new Date().toISOString(),uuid=crypto.randomUUID();
  const event={schema_version:2,kind:"bazaar_hud_human_review_v2",screenshot_sha256:sha,
    field,verdict,value:validated?.value??null,recorded_at:now,event_id:uuid,
    predicted_before_review:hudFieldPrediction(baseline,field),
    layout_status_at_review:baseline.screen_layout,bbox,
    source:"authenticated_screenshot_lab",training_status:"not_applicable"};
  let sample=null;
  if((verdict==="corrected"||verdict==="confirmed")&&validated?.value!==undefined&&!layoutVerified&&!bbox)
    event.training_status="quarantined_unrecognized_layout_no_visual_training";
  if((verdict==="corrected"||verdict==="confirmed")&&validated?.value!==undefined&&(layoutVerified||bbox)){
    // Image processing and learned examples remain on the Worker, not the browser.
    const object=await env.BENCHMARK_R2.get("perception/inputs/"+sha+".png");
    if(!object)return err("Original screenshot PNG unavailable for review",404);
    const img=await parsePNG(await object.arrayBuffer());
    const learned=hudLearnSampleV2(img,sha,field,validated.value,event,bbox);
    sample=learned.sample;event.training_status=learned.training_status;
  }
  const key=HUD_REVIEW_PREFIX+sha+"/events/"+now.replace(/[:.]/g,"-")+"-"+uuid+".json";
  // Commit immutable feedback first. A sample may be superseded by a future review;
  // the sample keyed by source+field is the active representative.
  await env.BENCHMARK_R2.put(key,JSON.stringify(event),
    {httpMetadata:{contentType:"application/json"}});
  const sampleKey=HUD_EXAMPLE_PREFIX+field+"/"+sha+".json";
  if(sample&&verdict!=="not_readable"){
    await env.BENCHMARK_R2.put(sampleKey,JSON.stringify(sample),
      {httpMetadata:{contentType:"application/json"}});
  }else{
    // Unknown or cleared labels must invalidate previously trained positive samples.
    await env.BENCHMARK_R2.delete(sampleKey);
  }
  const events=await hudFeedbackEventsV2(env,sha);
  return send({ok:true,saved:true,event_id:uuid,review:event,
    training_queued:false,training_status:event.training_status,
    annotations:hudFeedbackLatestV2(events),total_immutable_events:events.length});
}
function hudApplyFeedbackV2(base,annotations){
  const copy={...base,victories:base?.victories?{...base.victories}:null,
    bank:base?.bank?{...base.bank}:null,health:base?.health?{...base.health}:null,
    prestige:base?.prestige?{...base.prestige}:null,hero:base?.hero?{...base.hero}:null,
    skills:base?.skills?[...base.skills.map(x=>({...x}))]:[]};
  const status={};
  for(const [field,record] of Object.entries(annotations||{})){
    const value=record.verdict==="not_readable"?null:record.value;
    if(record.verdict==="clear"||record.verdict==="located")continue;
    const key={
      day:["day"],hour:["hour"],wins:["victories","wins"],
      prestige_current:["prestige","current"],prestige_max:["prestige","max"],
      bank_gold:["bank","gold"],bank_income:["bank","income"],
      health_current:["health","current"],
      hero:["hero","identity"],hero_level:["hero","level"]
    }[field]||(/^skill_[1-8]$/.test(field)?
      ["skills",Number(field.split("_")[1])-1,"identity"]:null);
    if(!key)continue;
    if(key.length===1)copy[key[0]]=value;
    else if(key.length===2){
      if(!copy[key[0]])copy[key[0]]={};
      copy[key[0]][key[1]]=value;
    }else{
      while(copy.skills.length<=key[1])
        copy.skills.push({slot:copy.skills.length+1,identity:null,status:"human_provisional"});
      copy.skills[key[1]].identity=value;
    }
    status[field]=record.verdict==="not_readable"?"human_marked_unreadable":"authenticated_human_review";
  }
  // Losses are not recognized from pixels. A reported loss count must be
  // recomputed from the final reviewed Day and Victories, never inherited
  // from legacy cached HUD JSON or old independently edited loss labels.
  if(copy.victories){
    copy.victories.losses=Number.isSafeInteger(copy.day)&&
      Number.isSafeInteger(copy.victories.wins)&&copy.day>=copy.victories.wins?
        copy.day-copy.victories.wins:null;
    copy.victories.losses_source="derived_day_minus_victories";
  }
  if(copy.health)copy.health={current:copy.health.current??null};
  copy.hour_visual_semantics={measurement:"lit_clock_ticks",not_digit_ocr:true,
    state:copy.hour===null?"unrecognized":"human_reviewed_or_visual_candidate"};
  return {...copy,human_review_status:status};
}
async function hudLearningExamplesV2(env){
  // Strictly bounded; no silent truncation of learned data.
  const page=await env.BENCHMARK_R2.list({prefix:HUD_EXAMPLE_PREFIX,limit:1000});
  if(page.truncated)throw Error("HUD example bank exceeded bounded read");
  const samples=await Promise.all((page.objects||[]).map(x=>readJSON(env.BENCHMARK_R2,x.key)));
  return samples.filter(x=>x?.kind==="authenticated_hud_visual_example_v2"&&[
    "human_review_with_verified_segmentation",
    "human_named_icon_provisional",
    "human_reviewed_numeric_visual_state"
  ].includes(x.source));
}
function hudScoreBitsV2(a,b){
  const aa=hudTemplateBits(a),bb=hudTemplateBits(b);let same=0,inter=0,union=0;
  for(let i=0;i<240;i++){
    if(aa[i]===bb[i])same++;
    if(aa[i]&&bb[i])inter++;
    if(aa[i]||bb[i])union++;
  }
  return .65*(union?inter/union:0)+.35*same/240;
}
function hudLearnedDigitPredictionV2(components,examples,sha,scene){
  if(!Array.isArray(components)||!components.length)return null;
  const pool=examples.filter(x=>x.glyphs?.length&&x.source_sha256!==sha&&
    hudSceneDistanceV2(x.scene_signature,scene)>10);
  const predictions=[],lookup={};
  // Every digit must have at least TWO cross-scene verified examples.
  for(const example of pool)for(const g of example.glyphs||[]){
    const group=lookup[g.digit]||(lookup[g.digit]=[]);
    if(!group.some(x=>hudSceneDistanceV2(x.scene_signature,example.scene_signature)<=10))
      group.push({bits:g.bits,scene_signature:example.scene_signature,source_sha256:example.source_sha256});
  }
  const validated=Object.entries(lookup).filter(([digit,list])=>list.length>=2).map(([digit,list])=>({digit,list}));
  if(!validated.length)return null;
  for(const c of components){
    const hex=hudHexFromBits(hudGlyphBits(c));
    const ranked=validated.map(({digit,list})=>({digit,score:Math.max(...list.map(x=>hudScoreBitsV2(hex,x.bits)))}))
      .sort((a,b)=>b.score-a.score);
    if(!ranked.length||ranked[0].score<.83||(ranked[1]&&ranked[0].score-ranked[1].score<.07))
      return null;
    predictions.push(ranked[0].digit);
  }
  return {value:Number(predictions.join("")),support:"at_least_two_other_visual_scenes",
    model:"human_feedback_shadow_unpromoted_v2"};
}
function hudNumericShadowV2(img,examples,sha){
  const scene=hudHashSceneV2(img),results={};
  for(const field of Object.keys(HUD_NUMERIC_FIELDS)){
    const comps=hudNumericComponentsV2(img,field);
    if(!comps||comps.length>6)continue;
    const match=hudLearnedDigitPredictionV2(comps,examples,sha,scene);
    if(match)results[field]=match;
  }
  return results;
}
function hudIconScoreV2(a,b){
  if(typeof a!=="string"||typeof b!=="string"||a.length!==768||b.length!==768||!/^[0-9a-f]{1536}$/.test(a+b))return -1;
  let diff=0;
  for(let i=0;i<768;i++){
    const av=parseInt(a[i],16),bv=parseInt(b[i],16),d=av-bv;
    diff+=d*d;
  }
  return 1-Math.sqrt(diff/(768*225));
}
function hudVisualShadowV2(img,examples,sha){
  const scene=hudHashSceneV2(img),results={};
  for(const field of [...HUD_NAME_FIELDS,...Object.keys(HUD_VISUAL_NUMERIC_FIELDS)]){
    const signature=hudNameSignatureV2(img,field);
    if(!signature)continue;
    const group={};
    for(const ref of examples){
      if(ref.field!==field||!ref.icon_16_rgb4||ref.source_sha256===sha||
        hudSceneDistanceV2(ref.scene_signature,scene)<=10)continue;
      const key=String(ref.truth),score=hudIconScoreV2(signature,ref.icon_16_rgb4);
      if(score<.93)continue;
      const list=group[key]||(group[key]=[]);
      if(!list.some(x=>hudSceneDistanceV2(x.scene,ref.scene_signature)<=10))
        list.push({scene:ref.scene_signature,score});
    }
    const ranked=Object.entries(group).filter(([_,list])=>list.length>=2)
      .map(([name,list])=>({name,score:Math.min(...list.map(x=>x.score)),support:list.length}))
      .sort((a,b)=>b.score-a.score);
    if(ranked.length&&ranked[0].score>=.945&&(!ranked[1]||ranked[0].score-ranked[1].score>=.07)){
      const value=field in HUD_NUMERIC_FIELDS?Number(ranked[0].name):ranked[0].name;
      if(typeof value==="string"||Number.isSafeInteger(value))
        results[field]={value,source:"other_scene_visual_shadow_not_trusted",
          independently_different_scenes:ranked[0].support};
    }
  }
  return results;
}
async function hudStateV2(env,sha){
  if(!idok(sha))return null;
  const baseline=await hudReadOrAnalyzeV1(env,sha);
  if(!baseline)return null;
  const events=await hudFeedbackEventsV2(env,sha);
  const annotations=hudFeedbackLatestV2(events);
  const effective=hudApplyFeedbackV2(baseline,annotations);
  // Shadow: trained on verified OTHER scenes, never own corrections.
  // Never silently promotes a shadow guess into downstream game state.
  let shadow={},visualCandidates=null;
  if(baseline.screen_layout==="board_hud_detected"){
    try{
      const examples=await hudLearningExamplesV2(env);
      if(examples.length){
        const object=await env.BENCHMARK_R2.get("perception/inputs/"+sha+".png");
        if(object){
          const img=await parsePNG(await object.arrayBuffer());
          shadow={...hudNumericShadowV2(img,examples,sha),...hudVisualShadowV2(img,examples,sha)};
          if(typeof hudVisualCandidatesV3==="function"){
            try{visualCandidates=await hudVisualCandidatesV3(img,examples,sha,env);}
            catch(e){console.error("HUD artwork matcher failed safely",String(e));}
          }
        }
      }
    }catch(e){console.error("HUD shadow learning unavailable",String(e));}
  }
  return {...effective,feedback:{annotations,total_immutable_events:events.length},
    shadow_hypotheses:shadow,shadow_hypotheses_not_trusted:true,
    visual_recognition_candidates:visualCandidates,visual_recognition_candidates_not_trusted:true,
    learned_labels_never_used_on_same_screenshot:true};
}
async function hudStateApiV2(req,env){
  const sha=new URL(req.url).searchParams.get("sha")||"";
  if(!idok(sha))return err("Invalid screenshot SHA-256",400);
  const state=await hudStateV2(env,sha);
  return state?send(state):err("Screenshot pixels unavailable",404);
}
async function hudLearningSummaryV2(req,env){
  const examples=await hudLearningExamplesV2(env);
  const byField={};
  for(const x of examples){
    const row=byField[x.field]||(byField[x.field]={human_verified_screenshots:0,distinct_scene_signatures:new Set(),glyphs:0,icon_examples:0});
    row.human_verified_screenshots++;
    row.distinct_scene_signatures.add(x.scene_signature);
    row.glyphs+=(x.glyphs||[]).length;
    row.icon_examples+=x.icon_16_rgb4?1:0;
  }
  return send({schema_version:2,kind:"bazaar_hud_learning_corpus_summary_v2",
    input:"human_corrected_screenshot_regions_only",source_examples:examples.length,
    fields:Object.fromEntries(Object.entries(byField).map(([k,v])=>[k,{
      human_verified_screenshots:v.human_verified_screenshots,
      distinct_scene_signatures:v.distinct_scene_signatures.size,
      glyphs:v.glyphs,icon_examples:v.icon_examples
    }])),
    inference_status:"shadow_proposals_exclude_own_and_near_identical_scenes",
    promotion_status:"await_independently_verified_holdout_replay",
    caution:"Example counts do not imply recognition accuracy or automatic promotion."});
}


// Server-side, category-aware HUD portrait and skill-art matching v3.
// All human exemplars are excluded when they originate in the current or a
// perceptually near-duplicate screenshot. No human label from this screenshot
// enters inference. All results are UNVERIFIED candidates, never ground truth.
const HUD_VISUAL_V3_VERSION="hud_hero_skill_cross_scene_art_v3_provisional";
const HUD_SKILL_ART_R2_KEY="catalogue/hud-skill-art-rgb16-v1.json";
const HUD_HERO_NAMES_V3=new Set(["Vanessa","Pygmalien","Dooley","Mak","Stelle",
  "Jules","Karnok","The Dragons"]);
let hudSkillArtCacheV3=null;
function hudVisualIdV3(field,name){
 if(typeof name!=="string"||!name.trim())return null;
 const clean=name.trim().normalize("NFKC").replace(/\s+/g," ");
 if(field==="hero"){
  const exact=[...HUD_HERO_NAMES_V3].find(x=>x.toLowerCase()===clean.toLowerCase());
  return exact?"bazaar:hero:"+exact.toLowerCase().replace(/\s+/g,"-"):null;
 }
 if(!/^skill_[1-8]$/.test(field))return null;
 const fixed=clean.toLowerCase()==="karnoks rage"?"Karnok's Rage":clean;
 const slug=fixed.toLowerCase().replace(/['’]/g,"-").replace(/[^a-z0-9]+/g,"-")
   .replace(/-+/g,"-").replace(/^-|-$/g,"");
 return slug?"bazaar:skill:"+slug:null;
}
function hudVisualOtherScenesV3(examples,sha,scene,field=null){
 return (Array.isArray(examples)?examples:[]).filter(x=>
   (field===null||x.field===field)&&
   x?.source_sha256!==sha&&/^[a-f0-9]{64}$/.test(x?.source_sha256||"")&&
   x?.scene_signature&&hudSceneDistanceV2(x.scene_signature,scene)>10&&
   x?.bbox&&Number.isFinite(x.bbox.x)&&Number.isFinite(x.bbox.width)&&
   x?.image_size?.width>0&&x?.image_size?.height>0&&
   typeof x.truth==="string"&&x.truth.length>0);
}
function hudVisualMedianV3(a){
 if(!a.length)return null;
 const sorted=a.slice().sort((x,y)=>x-y),n=sorted.length;
 return n%2?sorted[n>>1]:(sorted[n/2-1]+sorted[n/2])/2;
}
function hudVisualAnchorV3(examples,img){
 if(!examples.length)return null;
 const props={};
 for(const p of ["x","y","width","height"]){
  const dimension=p==="x"||p==="width"?"width":"height";
  props[p]=Math.round(img[dimension]*hudVisualMedianV3(examples.map(x=>
    x.bbox[p]/x.image_size[dimension])));
 }
 return props.width>=10&&props.height>=10?props:null;
}
function hudVisualBoxV3(img,box,dx,dy,scale=1){
 const width=Math.round(box.width*scale),height=Math.round(box.height*scale);
 const x=Math.round(box.x+dx*img.width+(box.width-width)/2);
 const y=Math.round(box.y+dy*img.height+(box.height-height)/2);
 return x>=0&&y>=0&&width>=10&&height>=10&&x+width<=img.width&&
   y+height<=img.height?{x,y,width,height}:null;
}
function hudVisualRGB16V3(img,box,inside=.7){
 const out=new Uint8Array(768);
 const width=box.width*inside,height=box.height*inside;
 const x0=box.x+(box.width-width)/2,y0=box.y+(box.height-height)/2;
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){
  const px=Math.min(img.width-1,Math.max(0,Math.floor(x0+(x+.5)*width/16)));
  const py=Math.min(img.height-1,Math.max(0,Math.floor(y0+(y+.5)*height/16)));
  const src=(py*img.width+px)*3,dst=(y*16+x)*3;
  out[dst]=img.rgb[src];out[dst+1]=img.rgb[src+1];out[dst+2]=img.rgb[src+2];
 }
 return out;
}
function hudVisualGray32V3(rgb){
 if(!rgb||rgb.length!==3072)return null;
 const g=new Float32Array(1024);
 for(let i=0;i<1024;i++)g[i]=.299*rgb[i*3]+.587*rgb[i*3+1]+.114*rgb[i*3+2];
 return g;
}
function hudVisualAlignedV3(a,b){
 if(!a||!b||a.length!==1024||b.length!==1024)return -1;
 let best=-1;
 // Same representation as the cross-scene node matcher, but with 4px instead
 // of 2px translation steps to bound CPU in the interactive HUD request.
 for(let dy=-12;dy<=12;dy+=2)for(let dx=-12;dx<=12;dx+=2){
  let sa=0,sb=0,saa=0,sbb=0,sab=0,dist=0,n=0;
  for(let y=Math.max(0,-dy);y<Math.min(32,32-dy);y++)
   for(let x=Math.max(0,-dx);x<Math.min(32,32-dx);x++){
    const v=a[y*32+x],w=b[(y+dy)*32+x+dx];
    sa+=v;sb+=w;saa+=v*v;sbb+=w*w;sab+=v*w;dist+=Math.abs(v-w);n++;
   }
  const den=Math.sqrt((n*saa-sa*sa)*(n*sbb-sb*sb));
  const corr=den>0?(n*sab-sa*sb)/den:0;
  const score=.8*(corr+1)/2+.2*(1-dist/(n*255))
    -.08*(Math.abs(dx)+Math.abs(dy))/24;
  if(score>best)best=score;
 }
 return best;
}
function hudVisualRGB8DecodeV3(b64,expected){
 if(typeof b64!=="string")return null;
 let bytes;try{bytes=atob(b64)}catch{return null}
 if(bytes.length!==expected)return null;
 return Uint8Array.from(bytes,c=>c.charCodeAt(0));
}
function hudHeroVisualCandidatesV3(img,examples,sha,scene){
 const refs=hudVisualOtherScenesV3(examples,sha,scene,"hero")
   .filter(x=>hudVisualIdV3("hero",x.truth)&&x.icon_32_rgb8_b64);
 const eligible=[];
 for(const x of refs){
  const rgb=hudVisualRGB8DecodeV3(x.icon_32_rgb8_b64,3072);
  if(rgb)eligible.push({ref:x,id:hudVisualIdV3("hero",x.truth),
    pixels:hudVisualGray32V3(rgb)});
 }
 if(new Set(eligible.map(x=>x.ref.source_sha256)).size<2)return null;
 const refsForAnchor=eligible.map(x=>x.ref);
 const bbox=hudVisualAnchorV3(refsForAnchor,img);
 if(bbox)for(const p of ["x","y","width","height"]){
  const dim=p==="x"||p==="width"?"width":"height";
  bbox[p]=Math.round(img[dim]*refsForAnchor.reduce((n,x)=>
    n+x.bbox[p]/x.image_size[dim],0)/refsForAnchor.length);
 }
 if(!bbox)return null;
 const best={score:-1},byId=new Map();
 for(const dx of [-.018,0,.018])for(const dy of [-.020,0,.020])for(const scale of [.88,1,1.12]){
  const variant=hudVisualBoxV3(img,bbox,dx,dy,scale);if(!variant)continue;
  const rgb=hudVisualRGB8DecodeV3(hudArtworkRGB32V3(img,"hero",variant),3072);
  const g=hudVisualGray32V3(rgb);
  for(const entry of eligible){
   const score=hudVisualAlignedV3(g,entry.pixels);
   const list=byId.get(entry.id)||new Map();
   const prev=list.get(entry.ref.source_sha256)||-Infinity;
   if(score>prev)list.set(entry.ref.source_sha256,score);
   byId.set(entry.id,list);
   if(score>best.score){best.score=score;best.id=entry.id;
     best.bbox=variant;best.source_sha256=entry.ref.source_sha256;}
  }
 }
 const grouped=[...byId.entries()].map(([id,scores])=>({id,
   sorted:[...scores.values()].sort((a,b)=>b-a)})).sort((a,b)=>b.sorted[0]-a.sorted[0]);
 if(!grouped.length||best.score<.86)return null;
 const winner=grouped[0],runner=grouped[1];
 if(runner&&winner.sorted[0]-runner.sorted[0]<.08)return null;
 if(winner.sorted.filter(v=>v>=.74).length<2)return null;
 const name=[...HUD_HERO_NAMES_V3].find(x=>hudVisualIdV3("hero",x)===winner.id);
 return {canonical_id:winner.id,name,bbox:best.bbox,
   score:Number(winner.sorted[0].toFixed(6)),
   supporting_different_scenes:winner.sorted.filter(v=>v>=.74).length,
   competitor_margin:runner?Number((winner.sorted[0]-runner.sorted[0]).toFixed(6)):null,
   reference_hero_classes:grouped.length,
   is_single_class_bank:grouped.length===1,
   verification:"provisional_not_ground_truth",method:"shift_aligned_rgb32_from_other_scenes"};
}
function hudSkillRefScoreV3(target,reference){
 if(!target||target.length!==768||!reference?.rgb||reference.rgb.length!==768)return -1;
 let sumA=0,squareA=0,sumAB=0,diff=0;
 const a=target,b=reference.rgb;
 for(let i=0;i<768;i++){
  const x=a[i],y=b[i];
  sumA+=x;squareA+=x*x;sumAB+=x*y;diff+=Math.abs(x-y);
 }
 const varA=768*squareA-sumA*sumA;
 const varB=reference.varB;
 const corr=varA>0&&varB>0?(768*sumAB-sumA*reference.sumB)/
   Math.sqrt(varA*varB):0;
 return .75*(corr+1)/2+.25*(1-diff/(768*255));
}
function hudSkillBuildBankV3(doc){
 if(!doc||doc.kind!=="bazaar_hud_skill_art_16px_canonical_reference_v1"||
    !Array.isArray(doc.reference_rows)||doc.reference_rows.length>500)return null;
 const blocked=new Set((doc.exact_duplicate_art_id_groups||[]).flat());
 const refs=[];
 for(const row of doc.reference_rows){
  if(blocked.has(row.canonical_id)||!/^bazaar:skill:[a-z0-9-]+$/.test(row.canonical_id))continue;
  const rgb=hudVisualRGB8DecodeV3(row.rgb16,768);if(!rgb)continue;
  let sumB=0,squareB=0;
  for(const y of rgb){sumB+=y;squareB+=y*y}
  refs.push({id:row.canonical_id,name:row.display_name,rgb,sumB,
    varB:768*squareB-sumB*sumB});
 }
 return refs.length>=300?refs:null;
}
async function hudSkillArtReferencesV3(env){
 if(hudSkillArtCacheV3)return hudSkillArtCacheV3;
 const doc=await readJSON(env.BENCHMARK_R2,HUD_SKILL_ART_R2_KEY);
 const refs=hudSkillBuildBankV3(doc);
 if(refs)hudSkillArtCacheV3=refs;
 return refs;
}
function hudSkillVisualRankV3(img,box,refs){
 const target=hudVisualRGB16V3(img,box,.7);
 const ranked=refs.map(r=>({id:r.id,name:r.name,
   score:hudSkillRefScoreV3(target,r)}));
 ranked.sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
 return ranked.slice(0,3);
}
// Circular-border detection gates skill locations. Matching background
// decoration to skill artwork must not be enough to claim an identity.
function hudSkillFrameScoreV3(img,box){
 const cx=box.x+box.width/2,cy=box.y+box.height/2;
 const radius=Math.min(box.width,box.height)/2;
 let best={edge:0,high:0};
 for(const frac of [.55,.65,.75,.85,.95,1.05]){
  const r=radius*frac;let sum=0,high=0,valid=true;
  for(let j=0;j<24;j++){
   const t=j*Math.PI/12,ux=Math.cos(t),uy=Math.sin(t);
   const xi=Math.round(cx+r*ux),yi=Math.round(cy+r*uy);
   const xo=Math.round(cx+(r+15)*ux),yo=Math.round(cy+(r+15)*uy);
   if(xi<0||yi<0||xo<0||yo<0||xi>=img.width||xo>=img.width||
      yi>=img.height||yo>=img.height){valid=false;break}
   const k=(yi*img.width+xi)*3,l=(yo*img.width+xo)*3;
   const d=(Math.abs(img.rgb[k]-img.rgb[l])+
      Math.abs(img.rgb[k+1]-img.rgb[l+1])+
      Math.abs(img.rgb[k+2]-img.rgb[l+2]))/3;
   sum+=d;if(d>35)high++;
  }
  if(valid&&sum/24>best.edge)best={edge:sum/24,high:high/24};
 }
 return best;
}
function hudSkillVisualCandidatesV3(img,examples,sha,scene,refs){
 if(!refs?.length)return [];
 const candidates=[];
 for(let slot=1;slot<=8;slot++){
  const field="skill_"+slot;
  const independent=hudVisualOtherScenesV3(examples,sha,scene,field);
  if(!independent.length)continue;
  const anchor=hudVisualAnchorV3(independent,img);if(!anchor)continue;
  const boxes=[];
  // Learned layout is only a proposal. Search ±5% width, ±4% height, and
  // 3 scales, validating real circular edges before artwork matching.
  for(const dx of [-.052,-.035,-.017,0,.017,.035,.052])
   for(const dy of [-.040,-.020,0,.020,.040])
    for(const scale of [.88,1,1.12]){
     const box=hudVisualBoxV3(img,anchor,dx,dy,scale);if(!box)continue;
     const cx=(box.x+box.width/2)/img.width;
     if(cx>.48&&cx<.63)continue; // Center Hero isn't a skill.
     const frame=hudSkillFrameScoreV3(img,box);
     if(frame.edge<42||frame.high<.47)continue;
     const quality=frame.edge+frame.high*15-
       18*Math.hypot(dx*img.width,dy*img.height)/anchor.width;
     boxes.push({box,frame,quality});
    }
  boxes.sort((a,b)=>b.quality-a.quality);
  const selected=[];
  for(const x of boxes){
   const cx=x.box.x+x.box.width/2,cy=x.box.y+x.box.height/2;
   if(selected.some(y=>Math.hypot(cx-y.box.x-y.box.width/2,
     cy-y.box.y-y.box.height/2)<Math.min(anchor.width,anchor.height)*.13))continue;
   selected.push(x);if(selected.length===9)break;
  }
  const bestById=new Map();
  for(const x of selected){
   const scores=hudSkillVisualRankV3(img,x.box,refs);
   for(const item of scores){
    const prev=bestById.get(item.id);
    if(!prev||item.score>prev.score)
      bestById.set(item.id,{...item,bbox:x.box,frame:x.frame});
   }
  }
  const ranking=[...bestById.values()].sort((a,b)=>b.score-a.score||
    a.id.localeCompare(b.id));
  const top=ranking[0],second=ranking[1];
  if(!top)continue;
  const margin=second?top.score-second.score:0;
  const recognized=top.score>=.77&&margin>=.035;
  candidates.push({slot,field,bbox:top.bbox,frame_evidence:{
      radial_edge:Number(top.frame.edge.toFixed(2)),
      high_contrast_fraction:Number(top.frame.high.toFixed(2))},
    top:recognized?{canonical_id:top.id,name:top.name,
      score:Number(top.score.toFixed(6)),
      margin:Number(margin.toFixed(6))}:null,
    ranking:ranking.slice(0,3).map(x=>({canonical_id:x.id,name:x.name,
      score:Number(x.score.toFixed(6))})),
    tentative_region:true,source:"cross_scene_adaptive_ring_localization",
    source_other_screenshots:new Set(independent.map(x=>x.source_sha256)).size,
    recognition_status:recognized?"provisional_artwork_match":"unidentified_candidate_region"});
 }
 // Prevent distinct proposals from counting the same physical icon twice.
 return candidates.sort((a,b)=>a.slot-b.slot).filter((x,i,list)=>
   !list.some((other,j)=>j<i&&other.top&&x.top&&
     Math.abs(other.bbox.x+other.bbox.width/2-x.bbox.x-x.bbox.width/2)<
       Math.min(other.bbox.width,x.bbox.width)*.50&&
     Math.abs(other.bbox.y+other.bbox.height/2-x.bbox.y-x.bbox.height/2)<
       Math.min(other.bbox.height,x.bbox.height)*.50));
}
async function hudVisualCandidatesV3(img,examples,sha,env){
 if(!img||!img.rgb||!sha)return {status:"unavailable"};
 const scene=hudHashSceneV2(img);
 const hero=hudHeroVisualCandidatesV3(img,examples,sha,scene);
 let skillRefs=null,bankError=null;
 try{skillRefs=await hudSkillArtReferencesV3(env)}
 catch(e){bankError="canonical_skill_reference_bank_unavailable"}
 const skills=hudSkillVisualCandidatesV3(img,examples,sha,scene,skillRefs);
 return {model:HUD_VISUAL_V3_VERSION,hero,skills,
   canonical_skill_art_reference_count:skillRefs?.length||0,
   skill_bank_error:bankError,
   inference_uses_current_screenshot_human_labels:false,
   provisional_not_trusted:true,
   unlocalized_skill_slots_remain_unknown:true};
}


// Authenticated, non-mutating matcher for user-drawn skill artwork. Requires
// original server-held PNG pixels, validates the rectangle, and returns only
// typed skill candidates. The caller still must explicitly correct/confirm.
async function hudSkillRegionRankApiV3(req,env){
 const raw=await req.text();
 if(raw.length>2048)return err("Skill matching request too large",413);
 let payload;try{payload=JSON.parse(raw)}catch{return err("Malformed JSON",400)}
 const sha=String(payload?.sha256||""),field=String(payload?.field||"");
 if(!idok(sha)||!/^skill_[1-8]$/.test(field))
   return err("Invalid screenshot or skill slot",400);
 const base=await hudReadOrAnalyzeV1(env,sha);
 if(!base)return err("Screenshot unavailable",404);
 if(!hudValidBoxV3(payload.bbox,base.pixel_size))
   return err("Draw a valid skill icon rectangle on this screenshot first",400);
 const object=await env.BENCHMARK_R2.get("perception/inputs/"+sha+".png");
 if(!object)return err("Original screenshot PNG missing",404);
 const refs=await hudSkillArtReferencesV3(env);
 if(!refs)return err("Verified skill artwork reference bank unavailable",503);
 const img=await parsePNG(await object.arrayBuffer());
 const results=hudSkillVisualRankV3(img,payload.bbox,refs);
 return send({schema_version:3,kind:"bazaar_manual_hud_skill_visual_candidates_v3",
   sha256:sha,field,bbox:hudSourceBoxV3(payload.bbox),
   model:HUD_VISUAL_V3_VERSION,reference_count:refs.length,
   visual_only:true,not_ground_truth:true,not_saved:true,
   top3:results.map(x=>({canonical_id:x.id,name:x.name,
     similarity:Number(x.score.toFixed(6))})),
   caution:"The crop may include a circular frame; suggestions are unverified until you review them."});
}

// Canonical Patch 21.0 game data on R2. This is a versioned gameplay-data
// overlay, NOT a visual reference. An update is a partial delta; unmentioned
// effects must be inherited from any historical complete entity record.
const PATCH21_GAMEPLAY_R2="catalogue/patch-21-0-gameplay-delta-v1.json";
const PATCH21_IDENTITY_R2="catalogue/patch-21-0-human-identities-v1.json";
const PATCH21_ITEM_ID=/^bazaar:(?:item|skill|merchant|monster):[a-z0-9][a-z0-9-]*$/;
let patch21Cached=null;
async function patch21ReadGameplay(env){
 if(patch21Cached)return patch21Cached;
 const doc=await readJSON(env.BENCHMARK_R2,PATCH21_GAMEPLAY_R2);
 if(!doc||doc.kind!=="bazaar_patch21_official_gameplay_delta_v1"||
  doc.patch?.id!=="21.0"||!Array.isArray(doc.additions)||
  !Array.isArray(doc.updates)||doc.additions.length!==12||
  doc.updates.length!==73)throw Error("Official Patch 21.0 gameplay manifest absent or incomplete");
 const added=new Set(),changed=new Set();
 for(const row of doc.additions){
  if(row.entity_type!=="item"||!PATCH21_ITEM_ID.test(row.canonical_entity_id)||
    added.has(row.canonical_entity_id)||row.art_reference_status!=="not_yet_ingested"||
    row.visual_matcher_eligible!==false)throw Error("Unsafe Patch 21.0 addition");
  added.add(row.canonical_entity_id);
 }
 for(const row of doc.updates){
  if(!PATCH21_ITEM_ID.test(row.canonical_entity_id)||!Array.isArray(row.changes)||
    !row.changes.length||row.changes.some(c=>!c.field||
    typeof c.current!=="string"))throw Error("Invalid Patch 21.0 delta");
  changed.add(row.canonical_entity_id);
 }
 if(changed.size!==72)throw Error("Incorrect Patch 21.0 shared-skill handling");
 patch21Cached=doc;return doc;
}
function patch21EntityView(doc,id){
 if(!PATCH21_ITEM_ID.test(id))return null;
 const added=doc.additions.find(x=>x.canonical_entity_id===id)||null;
 const deltas=doc.updates.filter(x=>x.canonical_entity_id===id);
 if(!added&&!deltas.length)return null;
 const descriptions=deltas.flatMap(x=>x.changes.map(c=>({...c,source_hero_context:x.hero})));
 const heroes=[...new Set([...(added?[added.hero]:[]),...deltas.map(x=>x.hero)])];
 return {schema_version:1,kind:"bazaar_patch21_canonical_entity_gameplay_v1",
  patch:"21.0",canonical_entity_id:id,entity_type:id.split(":")[1],
  name:added?.name||deltas[0]?.name,heroes,
  new_entity_in_patch:!!added,full_new_entity_definition:added,
  patch_changes:descriptions,
  patch_scope:added?"publisher_listed_addition":"updated_fields_only",
  not_full_preexisting_entity_definition:!added,
  visual_reference_status:added?"not_yet_ingested":"unchanged_by_gameplay_patch",
  primary_source:doc.patch.source_url,
  interpreted_tier_order:false,
  applies_from:"2026-12-21"};
}
async function patch21GameDataApi(req,env){
 const query=new URL(req.url).searchParams;
 const id=query.get("id")||"";
 if(!PATCH21_ITEM_ID.test(id))return err("Use ?id=bazaar:item:... or bazaar:skill:...",400);
 const doc=await patch21ReadGameplay(env);
 const result=patch21EntityView(doc,id);
 return result?send(result):err("Canonical entity not changed by Patch 21.0",404);
}
async function patch21CatalogueApi(req,env){
 const doc=await patch21ReadGameplay(env),query=new URL(req.url).searchParams;
 if(query.get("full")==="1")
  return new Response(JSON.stringify(doc),{headers:{"Content-Type":"application/json; charset=utf-8",
    "Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
 return send({schema_version:1,kind:doc.kind,patch:doc.patch,
  counts:doc.scope,versioned_r2_key:PATCH21_GAMEPLAY_R2,
  new_items:doc.additions.map(x=>({id:x.canonical_entity_id,name:x.name,hero:x.hero})),
  changed_entity_ids:[...new Set(doc.updates.map(x=>x.canonical_entity_id))],
  typed_visual_references_unchanged:true});
}

export default {
 async fetch(req,env,ctx){
  const path=new URL(req.url).pathname;
  if(req.method==="GET"&&(path==="/"||path==="/index.html"))return new Response(PAGE_HTML,{headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff","referrer-policy":"no-referrer","content-security-policy":"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src blob: data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"}});
  if(path==="/api/health"&&req.method==="GET")return send({ok:imageStreamConstructorsReady(),image_streams_ready:imageStreamConstructorsReady(),service:"bazaar-screenshot-lab",version:"2.3",node_choice:"multifamily-hour-levelup-v4",node_learning:"feedback-linked-exemplars-v1-scene-guarded",feedback:"instant-optimistic-r2-v2",unknown_identity_negative_feedback:true,selector_text_export:"identified-objects-v2",hud_recognition:"reference-glyph-layout-v2",gameplay_patch:"21.0-2026-12-21",gameplay_data:"canonical-patch21-overlay-v1",hud_artwork:"canonical-skill-art-and-cross-scene-hero-v3-provisional",hud_learning:"authenticated-cross-scene-shadow-v2",hud_interface:"always-visible-review-v3",learning:"shadow-verified-exemplars-v1-no-promotion",single_card_routing:"isolated-singlecrop-v61",localizer:"frame-family-consistency-v4",reference_corpus:"dragons-active-v1",coarse_retrieval:"crop-aware-cover-v6",item_reference_count:1195,recognition:"cloudflare_fullcatalog_convolution",upload_auth_required:true,max_upload_bytes:1000000,accepted_upload_format:"image/jpeg",has_bindings:!!env.BENCHMARK_R2&&!!env.REGION_QUEUE&&!!env.SINGLE_CROP_QUEUE&&!!env.IMAGES,learning_shadow_queue_connected:!!env.LEARNING_QUEUE,node_queue_connected:!!env.NODE_QUEUE});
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
    if(path==="/api/game-data"&&req.method==="GET")return await patch21GameDataApi(req,env);
    if(path==="/api/game-data/patch"&&req.method==="GET")return await patch21CatalogueApi(req,env);
    if(path==="/api/export.txt"&&req.method==="GET")return await bazaarSelectorTextExportV1(req,env);
    if(path==="/api/hud"&&req.method==="GET")return await hudStateApiV2(req,env);
    if(path==="/api/hud-feedback"&&req.method==="GET")return await hudFeedbackReadV2(req,env);
    if(path==="/api/hud-feedback"&&req.method==="POST")return await hudFeedbackPostV2(req,env);
    if(path==="/api/hud-learning"&&req.method==="GET")return await hudLearningSummaryV2(req,env);
     if(path==="/api/hud-skill-rank"&&req.method==="POST")return await hudSkillRegionRankApiV3(req,env);
   if(path==="/api/feedback"&&req.method==="GET")return await feedbackRead(req,env);
   if(path==="/api/feedback"&&req.method==="POST")return await feedbackPost(req,env,ctx);
   if(path==="/api/evaluation"&&req.method==="GET")return await feedbackEvaluation(req,env);
   if(path==="/api/evaluation/summary"&&req.method==="GET")return await feedbackSummaryApi(req,env);
   if(path==="/api/node-choices"&&req.method==="GET")return await nodeStatus(req,env);
   if(path==="/api/node-choices/start"&&req.method==="POST")return await nodeStart(req,env);
   if(path==="/api/node-screen-miss"&&req.method==="POST")return await nodeReportScreenMiss(req,env);
   if(path==="/api/node-missing"&&req.method==="GET")return await nodeMissingGet(req,env);
   if(path==="/api/node-missing"&&req.method==="POST")return await nodeMissingPost(req,env,ctx);
   if(path==="/api/node-choices/preview"&&req.method==="GET")return await nodePreview(req,env);
   if(path==="/api/node-catalog"&&req.method==="GET")return await nodeCatalogueApi(req,env);
   if(path==="/api/node-feedback"&&req.method==="GET")return await nodeFeedbackGet(req,env);
   if(path==="/api/node-feedback"&&req.method==="POST")return await nodeFeedbackPost(req,env,ctx);
   return err("Unsupported endpoint.",404);
  }catch(e){console.error("Bazaar Screenshot Lab error",String(e));return err("Server processing error. The screenshot may remain saved; try again.",500)}
 }
};
export {nodeStart,nodeStatus,nodeReportScreenMiss,nodeMissingGet,nodeMissingPost,nodeMissingBoxValid,nodeMissingState};
