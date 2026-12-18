> **2026-12-09 JPEG upload fix:** Cloudflare Worker source updates MUST include `compatibility_date: "2023-01-01"` in upload metadata; omitting it disabled stream constructors and broke the Images JPEG→PNG conversion path. The live site and shadow learner compatibility dates were restored. The source now exposes `image_streams_ready` in `/api/health`. See [deployment guard/runbook](DEPLOYMENT.md). Existing recognizers and all bindings are unchanged.

# Bazaar Screenshot Lab — web upload and Cloudflare recognition

**Deployed:** 2026-12-08 · v2.0: three selectable hour-choice nodes + separate feedback, v6 full-board recognizer unchanged

**Site:** https://bazaar-screenshot-lab-20261203.allaboutstudios.workers.dev/

This is a standalone, private-access **Cloudflare Worker website**. It is not a simulation and it does not implement recognition on the client. Users choose or drop any browser-decodable screenshot, including source images much larger than 9 MB. **Before upload, the browser converts the source to JPEG and ensures it is at most 1,000,000 bytes (1 MB decimal)**, optimizing quality first and reducing dimensions if necessary. Only this JPEG is transmitted. The Cloudflare upload Worker validates the strict 1 MB cap, converts it server-side to PNG using the Cloudflare Images binding, hashes the actual PNG bytes, saves the JPEG and recognition PNG in R2, and enqueues the existing `fullcatalog_start_v2` job. JPEG compression is the only client-side image processing; all recognition remains server-side.

The browser polls for full-catalogue 16×16 results and then automatically queues `multiscale_region_v1` jobs in batches of at most 10, with retry protection. Results show per-card bounding boxes, top-three canonical entity candidates, raw similarity scores, and the 32×32 fusion output. Users can download a structured JSON response. **Similarities are not probabilities or confirmed truth.** No assistant-side vision is used.

## Live architecture

- **Source:** `apps/bazaar-screenshot-lab/worker.js`
- **Deployed Worker:** `bazaar-screenshot-lab-20261203` (new independent Worker, does not replace production)
- **Live Worker URL:** https://bazaar-screenshot-lab-20261203.allaboutstudios.workers.dev/
- **Binding `BENCHMARK_R2`:** bucket `bazaar-clean-benchmark`
- **Binding `REGION_QUEUE`:** `bazaar-recognition-canary-v4-20261203` (isolated canary queue, not the old proof queue)
- **Binding `ACCESS_HASH`:** SHA-256 hash of a high-entropy private access key, *not* the plaintext key
- **Binding `IMAGES`:** Cloudflare Images binding, used to restore the PNG input format expected by the current recognizer
- **Queue consumer:** isolated fork `bazaar-recognition-canary-v4-20261203`; retains the full-catalogue convolution and 32px matcher while enabling the measured v4 frame-localization change
- **Production:** unchanged
- **Credential:** never commit plaintext access key or a ready-to-use private key URL in a public repository. Treat a private URL fragment `#key=<key>` as a password.

The Worker serves the web UI on `GET /` and a public non-sensitive health check on `GET /api/health`. All other APIs demand an `Authorization: Bearer <key>` header matching `ACCESS_HASH`.

## API

- `POST /api/upload` (JPEG body, `Content-Type: image/jpeg`, **strictly <= 1,000,000 bytes**): validates the JPEG signature and byte count; converts server-side using `IMAGES` to a PNG; computes the PNG SHA; saves the compressed JPEG as `perception/upload-jpeg-v1/<jpeg-sha>.jpg`, a conversion index at `perception/jpeg-to-png-v1/<jpeg-sha>.json`, and the recognition PNG at `perception/inputs/<png-sha>.png`; queues `fullcatalog_start_v2` with that PNG input. Returns both SHA values, uploaded JPEG bytes and recognition PNG bytes.
- `GET /api/status?sha=<64-char SHA-256>`: reads existing R2 artifacts and returns `phase`, region counts, 16px ranking, 32px ranking and fusion top-three candidate IDs plus similarity scores. Does not enqueue messages.
- `POST /api/multiscale` (`{"sha256":"..."}`): queues missing `multiscale_region_v1` jobs using the existing queue; suppresses repeat dispatch within 45 seconds.
- `GET /api/recent` (authenticated): lists the latest stored JPEG-to-PNG upload mappings with recognition PNG SHA and JPEG SHA for the **Last run** control.
- `GET /api/preview?jpeg=<64-char JPEG SHA>` (authenticated): serves the exact compressed JPEG associated with a previous run to display its bounding-box overlays.
- `GET /api/health` (no auth): returns backend binding availability and current localizer version.

Artifacts are read from the isolated v4 namespaces:
- `debug/region-hypotheses-canary-v4/<sha>/regions.json`
- `debug/region-fullcatalog-canary-v4/<sha>/{result.json,region-NN.json,workflow-latest.json}`
- `debug/region-multiscale-canary-v4/<sha>/region-NN.json`

The old proof Worker and original R2 prefixes remain untouched. The actual compressed JPEG is displayed as the preview during a new upload, preventing any image-versus-box coordinate mismatch introduced by image conversion.

## Security and controls

- TLS `workers.dev` access, with a random 256-bit key verified against a SHA-256 binding.
- The access key can be embedded in a browser URL fragment, which is not sent to the server as part of the navigation URL. The page stores it only in browser sessionStorage and sends it as a bearer header on authorized API requests.
- No cross-origin API support; browser calls same-origin APIs only. Security headers set CSP, anti-framing, no-sniff and no-referrer.
- Browser inputs have **no artificial source-file-size restriction** (browser decoding and memory limits still apply); JPEG compression caps the actual upload at 1,000,000 bytes. The backend independently enforces the same byte limit, validates JPEG, and checks the derived PNG dimensions. No public image browse endpoint.
- Worker backend configuration and user images are not committed to public GitHub.
- A host page is public; processing and stored results remain access-key protected.
- **Rotate the private key** by changing the SHA-256 `ACCESS_HASH` binding with a fresh random token; do not place the raw key in Worker source.
- Quotas remain governed by the existing account's Workers, R2 and Queues plan.

## Verified deployment evidence (2026-12-03)

1. Cloudflare Worker script upload returned success; code deployed without API validation errors.
2. Script settings readback showed all 4 required bindings: `ACCESS_HASH`, `BENCHMARK_R2`, `REGION_QUEUE`, `IMAGES`. After v1.2, `REGION_QUEUE` now points to the isolated v4 recognition queue.
3. Cloudflare reported `workers.dev` enabled on this Worker.
4. Cloudflare Browser Rendering successfully fetched the deployed site; the screenshot upload control was present and the page's JavaScript executed.
5. The initial `/api/health` returned version 1.0; subsequent live checks verified version 1.1 (JPEG uploads) and **version 1.2** with `localizer: frame-family-consistency-v4` and `has_bindings:true`.
6. `/api/status` without credentials returned the expected private-access error.

**Conversion test on 2026-12-03:** Cloudflare Browser Rendering exercised the deployed website with a generated, high-entropy **14,863,733-byte PNG**. The actual site script converted it to a **957,378-byte `image/jpeg`** and the intercepted upload request was confirmed to have `Content-Type: image/jpeg` with a body below 1,000,000 bytes. No 9 MB source limit remained. The live `/api/health` endpoint reported version 1.1, a 1,000,000-byte limit, accepted JPEG format, and all three backend bindings (`BENCHMARK_R2`, `REGION_QUEUE`, `IMAGES`). This frontend test intentionally intercepted the upload so it **did not actually write to R2 or enqueue recognition**. An actual user JPEG upload subsequently **did** flow through the live website, Cloudflare Images JPEG-to-PNG conversion, R2, the original recognition queue, and both convolution scoring passes. The resulting PNG was 3018 × 1968, SHA-256 `1aab8915af6a24294ba983ea0e4ceb412feab3e3ce9f32fd9b373bd70996f17b`. The older localizer produced nine regions. After the isolated v4 fix, **11** regions were localized and all 11 were processed by both 16px and 32px convolution. The current site has now been pointed at this tested v4 fork; a second fresh browser upload *after this routing update* has not yet been made. The underlying R2 + queue + 16px/32px pipeline was previously verified end-to-end on November 21 and preserved in `eval/runs/2026-11-13-817608fc-fullcatalog-16vs32.json`.

## Development guidance

Do not introduce manual file conversion, per-image handcrafted bounding boxes, client-side recognition or paid inference services. Prefer reusing the existing pipeline, retaining independent localization/ranking artifacts and measuring false positives on HUD regions. Follow `AGENTS.md` and `docs/operations/SESSION_START.md` for the project-wide contract.

### Free-tier note

Cloudflare Images on its Free plan includes up to 5,000 unique transformations per month without charges; above that the Free plan returns an error instead of billing. The JPEG-to-PNG restoration consumes one unique transformation for each new uploaded JPEG. The R2 conversion index deduplicates repeat uploads. See Cloudflare's Images pricing documentation for current limits.

## December 3 localization diagnosis and v4 fix

The website originally used a proof Worker deployed October 25. Convolution/PDE matching and all 1,483 catalogue visuals were present, but `frame-family-consistency-v2` omitted two measured, three-slot-wide card frames from the initial region set. A saved November 10 v3 algorithm still omitted them; we did **not** promote that unchanged result. We added a repeated-border v4 recovery rule in a separate Worker, tested 9→11 on the user's December upload and 14→14 on the prior benchmark, and completed 16px and 32px matching for all 11 regions. Additional held-outs showed 8→8 and 10→10; one 8→9 change from older v3 interrupted-boundary logic remains unvalidated.

The site uses the isolated full-canary queue and `Last run` can retrieve the previous screenshot and its revised results. See [full root cause and provenance](../bazaar-recognition-canary/README.md) and [actual 11-region results](../../eval/runs/2026-12-03-1aab8915-canary-v4-11-region.json). Detection and identity accuracy still require independent user-labeled ground truth; similarity rankings are not verification.

## Display overlay regression fixed and verified 2026-12-04

The source-code CSS had already been corrected to use a full-aspect, naturally scaled image, but **the deployed Worker still served the old 600px max-height with `object-fit: contain`**. At wide viewports the artwork was letterboxed while the rectangles used percentages of the outer img box. That mismatch was independently measured in Cloudflare Browser Rendering: the old CSS caused a **34.44px left-position error** for a representative box on a 2588×1620 screenshot, whereas the corrected CSS produced **less than 0.02px error**. The fixed Worker was deployed, and readback verified its source equals GitHub exactly.

A **real authenticated Last run** test fetched JPEG input (PNG hash `ed8f2ee25f6a18fa6fa097de3b29b6d46b8796c356a12e2d4a9164a809849d25`) and returned **14/14 visible overlays** over an aspect-preserving preview (source 2588×1620, rendered 1064×666.016). This verifies the display and retrieval flow, **not 14 correct cards**. At least the first upper-left box needs independent false-positive validation. For exact test metrics see [preview overlay regression](../../eval/runs/2026-12-04-preview-overlay-regression.json).

**Deployment rule:** never infer the deployed CSS or logic from GitHub alone. Read the live Worker source and test geometrical alignment in Browser Rendering with a real stored upload. Preserve current isolated v4 recognizer queue and the 1,000,000-byte JPEG upload limit.

## High-contrast detection overlays — 2026-12-04

The screenshot preview formerly used nearly transparent light-teal 1px region outlines. This made it difficult to inspect detections and distinguish missing or incorrect regions.

The live interface now draws **3px electric-cyan (#00EDFF) box borders**, with a dark 2px contrast ring and cyan glow, subtle translucent interior, and numbered badge for every region. **Selecting a detected region** via the image or results list changes it to a **4px gold (#FFDA32) border** with a stronger glow and gold badge. Each box is keyboard-accessible and linked to the corresponding ranked candidate. A legend distinguishes detected and selected regions. These are **region proposals, not verified playable cards**, and the visual styling does not change the localizer or candidate scores.

**Live verification:** Cloudflare Worker source was re-read and matched GitHub byte-for-byte after deployment. Cloudflare Browser Rendering opened the most recent genuine uploaded screenshot through the private `Last run` flow and saw all 14 regions with numbered outlines. Computed CSS verified a 3px `rgb(0, 237, 255)` default stroke and, after clicking region 02 and allowing the transition to finish, a 4px `rgb(255, 218, 50)` selected stroke plus matching number badge. The previous CSS color was no longer present. The queue binding remained `bazaar-recognition-canary-v4-20261203` and the 1,000,000-byte upload limit was unchanged.

**Important:** The recognizer's identity-ranking and localization accuracy remain unsatisfactory; this is a visibility-only release and does not represent an accuracy fix.

## v1.3 reference database repair — current route, 2026-12-04

The live website has moved from the v4 reference database to an isolated full recognizer **`bazaar-recognition-reference-v5-20261204`** on queue **`bazaar-reference-match-v5-20261204`**. The visual frame localizer remains **v4**. The change repairs the database itself: **26 original item AVIF files excluded by the old browser decoder are now successfully SHA-verified and decoded into both 16px and 32px references**; the 15 existing RGBA32 descriptors with transparency are black-matted to match the older 16px reference's pixel semantics. The current typed item universe is **1,078** rather than 1,052. The app still accepts no more than 1,000,000 JPEG bytes, keeps private authentication, and displays numbered high-contrast region boundaries.

Current output prefixes are `debug/region-hypotheses-reference-v5/`, `debug/region-fullcatalog-reference-v5/`, and `debug/region-multiscale-reference-v5/`. Previous v4 namespaces and the original Worker are preserved for rollback. Full reference audit, recovery proof, precise source data, and comparison results are recorded at [reference repair runbook](../bazaar-reference-audit/README.md) and [reproducible audit](../../eval/runs/2026-12-04-reference-processing-audit.json).

This repair is grounded in actual missing source references and an alpha compositing mismatch, **not a claim that item identity accuracy is now solved**. The next high-leverage candidate-retrieval improvement is a cover-aware coarse 4px prefilter: 211 known-reference synthetic probes retained their correct ID at top48 in 211/211 stretched but only 194/211 center-cropped portraits. Verify on user-confirmed ground truth before promoting any ranking change.

## Live v1.4 cover-aware recognition, 2026-12-04

The current website routes to isolated v6 queue `bazaar-coarse-match-v6-20261204` and Worker `bazaar-recognition-coarse-v6-20261204`. The v4 localizer, 1,078 repaired item references, JPEG <=1,000,000 bytes rule, private authentication and cyan/gold numbered boxes are unchanged. Before its existing Gaussian/PDE 16px and 32px stages, v6 compares every candidate's full, center-cropped, and ±16%-shifted crop art at 4x4 using detected card aspect. Select 36 best cover-aware and 12 legacy full-art candidates, fill to 48. R2 results use `debug/region-*-coarse-v6/` namespaces. Full Worker bytes are archived in R2 `debug/worker-sources/bazaar-recognition-coarse-v6-20261204/worker.js`; helper code is `src/recognition/coarse-cover-aware-v6.js`.

Tests: 108/108 synthetic card-art items survive top-48 in stretch, center, left and right crop tests (old 108,104,105,104). On five real saved screenshots, 60/60 region 16px and 32px runs completed with zero errors and unchanged rectangles. The 10-card **human-confirmed** benchmark remained 10/10 top1 after both scoring passes, versus 10/10 v5. Nine v6 fusion predictions changed among 50 other unverified regions; we do **not** know whether they are improvements. Live Cloudflare Browser Rendering loaded Last run with 11 v6 regions, 2926x1968 input, Complete phase and intact cyan/gold overlays. [Full regression and limitations](../../eval/runs/2026-12-04-cover-aware-v6-regression.json). V5 preserved for rollback.

## Current v1.5 per-card feedback and automatic evaluation (2026-12-04)

The current site allows the user to confirm each card identity, correct it via search across the 1,078-item canonical catalogue, mark detector false positives, draw manual boxes for missed cards, confirm remaining unreviewed detections in bulk, independently confirm full-screen coverage and export JSON containing saved labels and diagnostics. The site preserves the v6 matching queue, all image recognition and 1,000,000-byte JPEG cap.

The backend requires the existing private site key for all new endpoints and checks that region IDs, screenshot SHA and corrected canonical IDs correspond to persisted recognition data. After a refinement-complete screenshot receives feedback, the server appends immutable events under `annotations/feedback-v1/<png-sha>/events/`, writes an immutable evaluation revision plus `evaluation-latest.json`, and updates an index and cross-screenshot `corpus-summary-latest.json`. Each evaluation diagnoses whether the true identity was missing from the coarse shortlist, failed high-resolution matching, or was displaced by fusion; localization errors are reported separately. **No labels are passed to the recognition Worker or used for implicit retraining.**

The implementation and API contract are documented in [human feedback v1 runbook](../../docs/feedback/2026-12-04-human-feedback-v1.md). [Isolated canary verification](../../eval/runs/2026-12-04-feedback-v1-canary-verification.json) proves real Worker/R2 write/read/evaluation behavior with deliberately *synthetic* test labels under `debug/feedback-canary-v1/`. Live production browser verified 11 visible regions, 0/11 prior labels, v1.5, and unauthorized feedback requests returning 401. After code deployment, the live source matched GitHub byte for byte. User-submitted corrections should now form the project's permanent model-evaluation fixtures.

## Current feedback UX fix — v1.6 (2026-12-04)

Screenshot Lab v1.6 fixes three user-reported regressions in the new card-feedback controls: several seconds of lag before showing verdicts, inability to submit a correction by typing a full card name, and inability to type a space in the correction input.

- **Instant feedback**: Correct / Incorrect / Not a card now updates its visible label synchronously (observed **2.5 ms** in Cloudflare browser test for a typed correction). The label shows "Saving…" until Cloudflare acknowledges that the immutable R2 event was written; if saving fails the UI reports it and reloads persisted state. Sequential feedback POSTs are serialized to preserve correction order and no longer disable all card buttons.
- **Correctable card search**: typing an exact canonical name such as **Signet Ring**, including spaces, immediately enables Save. Enter submits the selected exact identity; clicking a suggestion remains available for partial matches. Name normalization handles punctuation and whitespace.
- **Keyboard behavior**: the card's Enter/Space activation only applies when the card container itself is focused, not when a text input is focused. The input also stops keyboard bubbling. The spacebar is no longer prevented.
- **Backend response latency**: Cloudflare checks the annotation, writes the immutable R2 event(s) and returns a quick acknowledgement; heavy evaluation and corpus summary recomputation run using Worker `ctx.waitUntil` *after* successful storage. Canonical catalogue and immutable recognition inputs are cached per Worker isolate; human annotations themselves are never cached as authoritative data.
- **Regression**: an isolated `bazaar-feedback-canary-20261204` used `debug/feedback-canary-v1/` test annotations (not real user ground truth). Browser successfully typed "Signet Ring", confirmed spacebar wasn't canceled, enabled Save with exact typed text, submitted via Enter, showed "Saving…" in **2.5 ms** and then returned "Saved 1 annotation to Cloudflare R2"; R2 readback independently found the event and updated stage-diagnosis evaluation. The live production Worker was redeployed and its source exactly matched GitHub. Public browser rendering verified health `version:1.6`, `feedback:instant-optimistic-r2-v2`, original crop-aware v6 matcher, 1,078 item references, unchanged 1 MB JPEG cap and 401 for unauthenticated feedback.
- **Preserved**: v6 recognizer and queue `bazaar-coarse-match-v6-20261204`, v4 card localization, original reference catalogue, high-contrast boxes, user-authored R2 feedback and authentication. Test data remained isolated from production.

**Caveat**: The UI response is immediate; *durable save confirmation* still depends on Cloudflare responding and is visibly distinguished from the pending state. This design does not claim a saved label until the server confirms storage.


## Current v1.8 queue-failure fix and isolated portrait recovery — 2026-12-04

**Live site:** https://bazaar-screenshot-lab-20261203.allaboutstudios.workers.dev/ **v1.8**. A 330×596 input (PNG SHA `7de55a7f24a5ee517640b07965a1bb096043abf219081ad113a216d42c9f22d7`) remained "Queued" even though the existing v6 localizer had written `no_card_regions_detected` and the queue backlog was **zero**. The site now checks `error-start.json`, displays terminal **Failed** with a reason and stops polling.

Single-card cropped images now take a **separate, strictly gated provisional path** rather than changing the known-good full-screenshot v6 matcher. If image dimensions are width 160–720px, height 260–1200px and aspect 0.42–0.78, the site enqueues to `bazaar-singlecrop-v61-20261204` consumed by `bazaar-recognition-singlecrop-v61-20261204`. This Worker first attempts normal v4 frame localization; **only when zero frames are found**, it proposes the whole portrait image as one *provisional* card region and runs the existing 1,078-item crop-aware matcher plus 32px refinement. Output R2 prefixes are `debug/region-hypotheses-singlecrop-v61/`, `debug/region-fullcatalog-singlecrop-v61/`, `debug/region-multiscale-singlecrop-v61/`. Routing marker: `perception/singlecrop-routing-v61/<png-sha>.json`.

**Normal boards remain on unchanged queue `bazaar-coarse-match-v6-20261204` and Worker `bazaar-recognition-coarse-v6-20261204`**. The portrait fallback recovered the 330×596 run with one bounding region and 16px+32px results, proposing `bazaar:item:skyscraper` as fused top-1. **This identity is not confirmed** and similarity is not a calibrated probability. The existing human-verified 10-card gold fixture remained 10/10 with identical boxes and top1 identities; another 12-card screenshot remained unchanged. The existing site privacy controls, instant human feedback, 1MB JPEG cap and reference catalogue are unchanged. Old v6 Worker and results preserved for rollback.

**Evidence:** [2026-12-04 recovery report](eval/runs/2026-12-04-singlecrop-queue-recovery.json) and [generic portrait fallback source](src/recognition/single-card-crop-fallback-v61.js). The live v1.8 Cloudflare settings readback confirms both queue bindings, source parity, and healthy /api/health. Users can refresh the site and click **Last run** to see the recovered provisional candidate. No authenticated click-through of Last run was independently verified with Browser Rendering in this deployment; the existing PNG, R2 result, 32px refinement, routing marker and live source are verified.


## v1.9: Automatic verified-crop learning in shadow mode — 2026-12-08

Each real user-approved Correct/Incorrect card annotation now automatically schedules a Cloudflare learning job **after the R2 feedback event is saved**; the UI fast-response path is unchanged. The new binding `LEARNING_QUEUE` points to `bazaar-feedback-learning-shadow-v1-20261208`. Its consumer `bazaar-learning-shadow-v1-20261208` reads only production feedback, crops original game screenshots server-side to compact 16x16 and 4x4 visual descriptors, and builds immutable example snapshots under `learning/shadow-v1/`. Each snapshot is automatically evaluated with its own screenshot excluded from the training set.

Initial 31-label regression: v6 29/31, naive example-only 8/31, tuned high-similarity/margin shadow hypothesis 31/31 (2 Slushee rescues, no regressions on those 31); an earlier independent human-verified 10-card screenshot stayed 10/10, no changed prediction. The Slushee screenshots may be near-duplicates; the rule was selected on the same examples and **has not been promoted to live inference**. Shadow Worker queue finished successfully with no backlog; production ordinary queue/Worker, v6.1 portrait queue/Worker, original 1,078 references, private feedback records and 1MB upload cap are unchanged. [Learning runbook](../bazaar-learning-shadow/README.md) · [Evaluation report](../../eval/runs/2026-12-08-feedback-learning-shadow-v1.json).

## v2.0: three selectable hour-choice nodes, independent of items — 2026-12-08

The normal JPEG≤1MB upload process now launches the existing v6 card recognizer **and** the new isolated `NODE_QUEUE=bazaar-node-choice-v1-20261208` in parallel. Node recognizer `bazaar-node-choice-v1-20261208` screens for centered, staggered portrait frames against an open parchment selection area, returns `unknown` instead of guesses for unsupported screens, and matches each portrait against 39 independent merchant game-art references plus 2 event art seeds. Output `perception/node-choice/results/<sha>/result.json`; errors `perception/node-choice/jobs/<sha>/error-latest.json`. Reference seed events are tied to the original screenshot and not independently validated.

The website has a separate node-review panel with image boxes and per-node ranked candidates, Correct / Incorrect (canonical merchant/event name search, spaces/Enter) / Not a node, plus private, append-only R2 events and evaluation revisions at `annotations/node-choice-v1/`. Access key, original three recognition/learning queues, 1,078-item catalogue, and all card feedback are preserved. Existing API routes remain; new authenticated `GET /api/node-choices?sha`, `POST /api/node-choices/start`, `GET /api/node-choices/preview?sha`, `GET /api/node-catalog`, and `GET/POST /api/node-feedback`. Users can review the first saved image using `?node_sha=ce89509ba16f96873c4f898a64d87e7a7df1b054d96328d5bb0530b84d5542e8`.

The [first regression](../../eval/runs/2026-12-08-hour-choice-nodes-v1-regression.json) confirms 3/3 labeled fixture IDs, mean approximate annotated geometry overlap 0.93, two negative screens returned unknown, website JPEG re-encoding preserved three predictions, browser proof of original 2048×1253 image and 9 feedback controls, and canary's 3 synthetic feedback events isolated from production. [Node runbook](../bazaar-node-choices/README.md). Do not generalize from same-screen seeded event art. Next: more independent node-event reference artwork and screenshot labels.

## Node-choice correction and feedback learning (v2.1)

Hour-choice choices can be marked correct, incorrect, or not a node. For incorrect choices, a user can select an existing canonical merchant/event or type a new human-named entity (event/merchant/location/trainer) to add a canonical discovery. Authenticated feedback is saved as immutable R2 events, with an isolated queue job that builds a visual reference for future **different** screenshots. An example from the same scene or a perceptually near-identical re-encoding is excluded from the human-reference matching bank; this is reference augmentation, not reliable out-of-sample accuracy until separately labeled scenes are tested. See [the node-learning operational guide](../bazaar-node-choices/LEARNING.md).


## Screenshot selector TXT export — concise identified objects (v2 · 2026-12-18)

**Download .txt** uses the existing authenticated `GET /api/export.txt?sha=<64-character PNG SHA>`
endpoint. Responses are `text/plain; charset=utf-8` attachments with
`cache-control: private, no-store`. Screenshot Lab itself does not perform
image recognition in the browser; the Worker retrieves persisted server-side
recognition results and latest human feedback.

The file now contains **only the selected top identity for each detected card
and selectable node**, grouped under `ITEMS` and `NODES`. The fused 32px top-1
winner is used for cards, with a first-stage top-1 fallback; node results use
the selected predicted ID/name. Human-confirmed results are marked
`(confirmed)`, corrected identities replace predictions and are marked
`(corrected)`, and unreviewed results are marked `(predicted)`.
Known manually identified missed cards/nodes are included and labeled accordingly.
Repeated copies of an item are retained rather than silently deduplicated.
False-positive regions, incorrect results without a known true identity, and
unknown manual annotations are **excluded** from the identified-object list:
a rejected name must never be passed downstream as an accepted identification.

No diagnostic rankings, low-ranked alternatives, scores, canonical IDs, artwork
paths, bounding boxes, provenance artifacts, source previews, screenshot hashes
or evaluation counts appear in the text report. The existing `Export JSON`
and `Export labeled fixture` controls remain available for diagnostics.
The v2 file is intentionally short and meant for downstream game-state usage.

The schema still supports **Skills, Day & Hour, Win & Loss, and Gold**, but
these sections are omitted until their respective extraction results have
actually been captured. The formatter can render structured values when
supplied; none are guessed, and no new client-side inference is introduced.
The route and file extension stay unchanged; output format identifier is now
`bazaar-selector-text/v2`.

Before downloading, the browser waits for pending corrections. If a correction
failed to persist, downloading is blocked until it is retried. The route keeps
existing private authentication, server-side SHA validation, 409 responses
for incomplete card rankings, and 404 for absent runs. Regression tests cover
correction precedence, false-positive suppression, preserved duplicates,
manual-node slot overrides, future fields, compact output, and auth/compiled
Worker integrity.


## HUD recognition pilot — numeric layout and new regions (2026-12-18)

The current Screenshot Lab now contains a **Game-state HUD** panel and an authenticated
`GET /api/hud?sha=<screenshot_png_sha>` route. It reads server-side R2 PNGs with
an isolated streaming PNG decoder, samples narrowly constrained HUD regions,
requires a green health-bar layout guard, performs foreground segmentation and
reference-glyph similarity, and saves its versioned output to
`perception/hud-v1/results/<sha>/result.json`. This does not alter card or
node inference and does not send human labels into recognition.

The initial source fixture was the user's 2048×1472 screenshot and five
close-ups (day clock, Bank, hero portrait, skill circle and health bar),
received on December 18. We separately validated the clock's `20/20` as
**Prestige**, not victories. Victory markers are the BLUE ticks above the clock.
The Bank header has separate values for its `+income` figure and bank Gold.
The initial ground-truth-oriented fixture readings are Day 3, 2 blue
victory markers, +6 income, 2 bank Gold and 750 current health.
This is **not** an independent multi-screen accuracy benchmark.

This first recognizer knows only the observed digit glyphs
`0, 2, 3, 5, 6, 7`. Missing/ambiguous digits produce null values,
not invented numerical guesses; hour-hand mapping, Prestige OCR, loss count,
character artwork matching, and skill-art identity matching remain
**unsupported** even though their *regions* may be visibly present.
The hero portrait and skill icon are explicitly reported as
`identity_unverified`, and their unverified names are never inserted into
the concise game-state TXT.

The concise TXT export consumes the server-side HUD result. It conditionally
adds **Day & Hour** (only captured numbers), **Win & Loss** (only captured wins),
**Gold** (bank balance and income independently), and **Current Health**
(current value). **Skills** and **Hero** remain omitted until independently
identified. It never adds diagnostics, similarity scores or arbitrary placeholders.
Use the JSON HUD route for machine-readable facts with detection reasons.

**Scope/safety:** This is a bounded layout-aware reference matcher built from
one source board, not a validated universal HUD OCR model. Other screen
resolutions, UI scales, styles and digits need further supervised screenshots
before automatic identities should be trusted outside the fixture. The route
is authenticated and cached in R2; old lab endpoints/JSON diagnostics stay
unchanged.


## HUD review and learn-from-new-screenshots (v2 · 2026-12-18)

The Game-state HUD panel now includes **Review / correct HUD** and
**HUD learning corpus**. A user can select Day, Hour, Wins, Losses, Prestige
(current/max), Bank Gold, Bank income, current/max health, hero level, hero
name or first skill name. Four actions: Confirm displayed value; Save correction;
Not readable; Undo review. A save gives immediate browser feedback and the
Worker persists the event before showing success.

New endpoints (all require the existing authenticated private site key):

- `GET /api/hud?sha=<sha>`: original screenshot-pixel recognition,
  overlaid with latest authenticated human fields, plus explicitly **untrusted**
  `shadow_hypotheses` from visually different previously reviewed screenshots.
- `GET /api/hud-feedback?sha=<sha>`: latest field-wise human review,
  with immutable-event count.
- `POST /api/hud-feedback`: body
  `{"sha256":"<sha>","field":"health_current","verdict":"corrected","value":750}`.
  Verdicts `confirmed`, `corrected`, `not_readable`, `clear`.
- `GET /api/hud-learning`: counts of reviewed source images and
  quarantined numeric/icon examples by field, **not** accuracy estimates.

**Training and leakage:** Human corrections are stored as immutable
`annotations/hud-v2/<sha>/events/<timestamp>-<uuid>.json`. Only actual
verified screenshot values create training examples; if the number of
segmented digit glyphs does not agree with the corrected number of digits,
the label remains saved but **no positive visual example is trained**.
Number glyphs are serialized from the server-side source PNG as 12×20 binary
shapes. The reviewer can teach formerly unseen digit shapes; corrected hero,
first skill, hour-hand, victory marker and Prestige-region appearances
produce distinct compact visual reference signatures. The latest source
example per field/screenshots lives at
`annotations/hud-v2/examples/<field>/<sha>.json`; clearing or marking
unreadable deletes its previous positive reference, leaving immutable
review history intact.

A reference is *not* applied to the screenshot it came from or to a near
duplicate of its scene (64-bit 8×8 perceptual signature, Hamming <=10).
Learned digit/icon retrieval additionally requires examples from at least
**two different other scenes**, a high visual similarity and an identity margin.
Those outputs are returned solely as `shadow_hypotheses` and are **not**
silently promoted to game-state output or to the concise TXT. Manual verified
corrections ARE reflected in the HUD panel and the TXT as the user's actual
ground truth, while rejected unreadable values are excluded.

The recognition baseline remains unchanged and the existing card/node
inference, feedback, PNG uploads, JSON diagnostics and free-tier Cloudflare
R2/Workers routing are preserved. Next promotion gate: evaluate learned
references on further independently labeled, unseen screenshots; promote
only with held-out gains and zero known regressions. Do not claim new
generic accuracy based solely on this same-screen training fixture.


## Visible HUD interface and novel-screen review (2026-12-18)

The Game-state HUD panel and a near-top jump link are **always rendered**.
Before opening a screenshot, the panel says what to do and provides a
**Load last screenshot** action. The correction button is only disabled until
a screenshot SHA is selected, rather than until the pipeline successfully
recognizes the HUD. On recognized boards it displays all available numeric
fields; on an unrecognized layout it explicitly reports the limitation and
still permits the user to enter visually confirmed HUD values. Errors are
shown inside the visible panel instead of silently hiding it.

This addresses a production-release mistake: the first HUD version used
`class="panel hidden"`, and `loadHud()` returned without revealing the
panel when the layout recognizer returned
`unsupported_or_unlocalized`. Therefore a real user saw no HUD feature
on the default page, despite all components existing in the Worker source.
The fix is tested against the actual Browser Rendering DOM and new CI checks.

Human HUD reviews for an *existing* uploaded R2 PNG are now accepted even
if the experimental HUD layout gate fails. Such verified manual values appear
in the HUD panel and the concise TXT, but their image crops are **not**
automatically promoted as learning examples until localization is supported.
Unknown layouts are explicitly tagged
`quarantined_unrecognized_layout_no_visual_training`; this preserves
human-truth capture without poisoning the visual corpus.
Access-key requirements, SHA validation, card/node pipelines and existing
diagnostic exports remain unchanged.


## HUD draw-on-screenshot regions (v3)

The visible **Game-state HUD** section now has a **Draw HUD region** button
beside `Review / correct HUD`. After opening or processing an image,
Screenshot Lab displays that full screenshot with an interactive pointer
overlay. The reviewer chooses the HUD field (Day, Hour, wins, losses,
Prestige, Bank Gold/income, health, hero level/name, or Skill 1),
clicks **Draw HUD region**, and drags around exactly its visual element.
A dashed rectangle previews the selection and saved boxes remain outlined
after page reload. The image uses the same screenshot SHA as the result.

The user may **Save correction + location**, **Confirm** an existing
prediction along with the region, **Save location only** for a not-yet-
identified element, **Not readable**, or **Undo review**.
`Save location only` stores an immutable event with verdict `located`
and no invented numeric/name label; the compact TXT continues to omit
unknown identities. Other actions retain the authenticated review
semantics. Redrawing and resaving a field replaces its active rectangle
without destroying the historical events.

The browser sends only the field, human-entered value/verdict and box
coordinates in the *original PNG image space*; it does **not** extract
image descriptors. The Cloudflare Worker validates each region against
the PNG dimensions and refuses offscreen, tiny, invalid or screen-sized
boxes. The authoritative training crop is taken server-side from
`perception/inputs/<sha>.png`; the visual example records
`bbox`, `region_source: "human_drawn"` and `image_size`.
Digit examples are created only when segmentation and corrected digit
count agree; hero/skill and other non-OCR fields produce provisional
visual descriptors. Unlike the previous fixed-region-only approach,
explicit human-drawn crops can be quarantined as training examples even
when the *board layout classifier* fails. **They remain shadow
references**, subject to same/near-scene exclusion and independent
validation; no new identity is promoted automatically.

This is the same kind of manual localization already provided for
selectable nodes, adapted to individual HUD elements. The existing
item/node matchers and corrections are untouched.

The HUD field selector also supports independently drawing and naming **Skill 1 through Skill 8**. Each slot saves its own region, immutable review and quarantined server-side visual example. Additional slots have no inferred default crop: the user must draw the icon before it can generate training artwork, and no cross-scene recognition result is silently promoted.
