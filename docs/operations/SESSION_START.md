# Bazaar — mandatory start-of-session operating procedure

> **CURRENT 2026-12-08: Screenshot Lab v2.0 supports hour-choice nodes.** The normal website has an added queue binding `NODE_QUEUE=bazaar-node-choice-v1-20261208` with consumer `bazaar-node-choice-v1-20261208` (id `6f5aa9dc2c0144c1a588ecdbfde0147e`). Its result prefix is `perception/node-choice/results/<sha>/result.json`. User-confirmed first fixture `ce89509ba16...` is stored at `perception/node-choice/inputs/<sha>.webp`; 3 choices Kina / A Strange Mushroom / Security Center. Two other ordinary boards return `screen_type=unknown`. Item v6, singlecrop v6.1, original feedback and shadow learning queues are **unchanged**. Node labels are independent `annotations/node-choice-v1/<sha>/events/`. The two event reference images were seeded from this screenshot—do not claim generalizable event accuracy. [Node implementation](../../apps/bazaar-node-choices/README.md) · [Full tests](../../eval/runs/2026-12-08-hour-choice-nodes-v1-regression.json). This overrides historical website versions below.

> **CURRENT 2026-12-08, SITE v1.9:** Each authenticated human feedback submission appends immutable `annotations/feedback-v1/` R2 events and asynchronously enqueues `learning_rebuild_v1` through `LEARNING_QUEUE` to `bazaar-feedback-learning-shadow-v1-20261208` consumed by `bazaar-learning-shadow-v1-20261208`. This extracts verified game-art descriptors and builds content-addressed `learning/shadow-v1/` snapshots with leave-one-screenshot-out metrics. **No production model is updated**: full-screenshot `bazaar-recognition-coarse-v6-20261204` and small-crop v6.1 are preserved. Source: `apps/bazaar-learning-shadow/worker.js`; [status and 31-example experiment](../../eval/runs/2026-12-08-feedback-learning-shadow-v1.json). Do not treat shadow 31/31 as proven generalization; gate thresholds were tuned on these same labels. Older route details below are historical.

> **LIVE v1.5 FEEDBACK UPDATE (2026-12-04):** Screenshot Lab now stores per-card Correct / Incorrect (with canonical item) / Not-a-card, drawn missed card boxes, screenshot coverage confirmation and immutable R2 event history under `annotations/feedback-v1/`. After each save, it generates a per-screenshot evaluation and updates the corpus-wide summary; it does **not** retrain the matcher. The original v6 recognition queue, worker, references, localization and 1MB JPEG cap remain unchanged. Read [human feedback runbook](../../docs/feedback/2026-12-04-human-feedback-v1.md) and [synthetic-label canary test](../../eval/runs/2026-12-04-feedback-v1-canary-verification.json). Latest source: `apps/bazaar-screenshot-lab/worker.js`; pure feedback evaluator: `apps/bazaar-screenshot-lab/feedback-v1.js`. Current output remains in v6 `debug/region-*-coarse-v6/`. Do NOT treat the isolated canary synthetic labels as ground truth or assume feedback automatically changes model weights.

> **Current v1.4 route (2026-12-04):** https://bazaar-screenshot-lab-20261203.allaboutstudios.workers.dev/ -> `bazaar-coarse-match-v6-20261204` -> `bazaar-recognition-coarse-v6-20261204`. Repaired 1,078-item corpus and v4 localization unchanged. Cover-aware 4x4 reference candidates are compared before 16x16/32x32 convolution, with 12 old full-art candidates protected. [Evidence](../../eval/runs/2026-12-04-cover-aware-v6-regression.json): 60/60 region runs completed; 10/10 user-gold top1 at 16px and fusion retained; synthetic center/left/right 108/108; accuracy on unlabeled screenshots unknown. Current R2 outputs: `debug/region-hypotheses-coarse-v6/`, `debug/region-fullcatalog-coarse-v6/`, `debug/region-multiscale-coarse-v6/`. Historical v5 instructions below are superseded. Exact v6 Worker source archived as `debug/worker-sources/bazaar-recognition-coarse-v6-20261204/worker.js`. **Legacy chunk assembly queue remains only for chat image reconstruction**, not recognition.

> **LIVE v1.3 UPDATE (2026-12-04):** The Screenshot Lab's current recognition queue is **`bazaar-reference-match-v5-20261204`**, whose consumer is **`bazaar-recognition-reference-v5-20261204`**. Item references now total **1,078** after recovering 26 previously missing AVIF item artworks (including Signet Ring) and normalizing alpha in 15 RGB32 references. Outputs live under the `*-reference-v5` R2 namespaces, **not** old `*-canary-v4` paths. The old queue remains *only* the chunk assembler for chat PNGs. See [repair evidence](../../apps/bazaar-reference-audit/README.md) and [audit JSON](../../eval/runs/2026-12-04-reference-processing-audit.json). v4 below is historical and retained as fallback. Accuracy still needs human gold labels, and coarse 4x4 candidate selection can discard correct cropped art.

> **CURRENT ROUTE (2026-12-03):** The v1.2 [Screenshot Lab](https://bazaar-screenshot-lab-20261203.allaboutstudios.workers.dev/) uses the independent **`bazaar-recognition-canary-v4-20261203` queue and Worker** for `fullcatalog_start_v2` and `multiscale_region_v1`. It reads R2 outputs under the three `*-canary-v4` prefixes. An old proof Worker and queue appear in the historical read-only preflight below; that preflight checks only the old control, **not the current web testing route**. For chat attachment transfer, the old queue may still assemble PNG chunks via `experimental_assemble_uploaded_png_v1`, but **recognition must then run in the v4 queue**. Use the v4 live Worker-settings/consumer check and the [December regression report](../../apps/bazaar-recognition-canary/README.md) before deciding what is deployed. The latest web upload yielded **11 boxes and 11 completed 16/32px rankings** on v4, versus 9 with the old localizer. All identities remain unverified until user-labeled gold.

**Purpose:** Every Bazaar chat must begin from the working system, and should proceed directly to either (a) running a supplied screenshot through the real recognition pipeline or (b) making and evaluating an iterative improvement. Do not spend the session reopening solved infrastructure questions.

**Authoritative entrypoints:** [AGENTS.md](../../AGENTS.md); [latest project status](../../cloudflare/project-status/latest.json); [exact-byte image transport runbook](../ingestion/2026-11-21-chat-to-cloudflare-transfer.md). These are in the canonical `autocatalyticafoundry/bazaar` repository. Cloudflare mirrors: `debug/project-status/latest.json`, `debug/project-status/session-start.json`, and `debug/project-status/screenshot-intake-runbook.md` in the live Bazaar R2 bucket.

## First action in EVERY new Bazaar chat

1. Read `AGENTS.md` and this file from GitHub if not already in context. Read `cloudflare/project-status/latest.json` for the current runbook pointer and latest benchmark.
2. Check whether a screenshot was supplied. If yes: **process it now** with the established pipeline. If not: use the latest benchmark, open issues and tests to begin the next concrete development task. Do not ask the user to repeat their goals or provide routine instructions.
3. If about to claim a tool, account, queue, Worker, or upload path is unavailable, first perform the live, read-only preflight below and inspect the precise failing operation. Treat account display names and stale snapshots as non-authoritative; verify the actual current authorized bindings.
4. For recognition results, distinguish **pipeline ranked candidates** from **human-confirmed canonical identities**. Report bounding boxes and top-3 raw scores; these scores are not calibrated probabilities. Do not use assistant vision to generate the pipeline's output.
5. Preserve reproducible results in Cloudflare R2 and GitHub, without modifying production. Continue immediately to the next appropriate benchmark or development step. Do not create a needless clarification loop.

## Read-only live preflight (paste into `functions.exec`)

This calls the connected Cloudflare tool and checks the actual Worker/queue and the completed November 13 regression fixture. It does not deploy anything, enqueue work, expose image bytes, or spend model inference.

```js
const r = await tools.mcp__Cloudflare__execute({
  code: `async () => {
    const p = "/accounts/" + accountId;
    const worker = "bazaar-whole-screen-fingerprint-proof-20261009";
    const s = await cloudflare.request({
      method: "GET", path: p + "/workers/scripts/" + worker + "/settings"
    });
    const bindings = s.result?.bindings || [];
    const r2binding = bindings.find(x => x.name === "BENCHMARK_R2");
    const qbinding = bindings.find(x => x.name === "REGION_QUEUE");
    if (!r2binding?.bucket_name || !qbinding?.queue_name) {
      return {passed:false,reason:"worker bindings missing",available:bindings.map(x=>x.name)};
    }
    const qlist = await cloudflare.request({
      method:"GET", path:p+"/queues",
      query:{per_page:100}
    });
    const queue = (qlist.result || []).find(x => x.queue_name === qbinding.queue_name);
    if(!queue) return {passed:false,reason:"bound queue absent"};
    const q=await cloudflare.request({
      method:"GET",path:p+"/queues/"+queue.queue_id
    });
    const root=p+"/r2/buckets/"+r2binding.bucket_name+"/objects/";
    const sha="817608fc249da72a6ee4bbde2ff54e28149f93f44942432c721bc8f90d7c2805";
    const assembly=await cloudflare.request({
      method:"GET",path:root+"debug/experimental-screenshot-v1/"+sha+"/assembly.json"
    });
    const result=await cloudflare.request({
      method:"GET",path:root+"debug/experimental-screenshot-v1/"+sha+"/pipeline-report-16vs32.json"
    });
    const passed = s.success && q.success && q.result?.consumers_total_count > 0
      && assembly.verified === true && assembly.sha256 === sha
      && result.regions?.length === 14 && result.recognition?.all_regions_completed === true;
    return {passed, worker, bucket:r2binding.bucket_name,queue:qbinding.queue_name,
      consumer_count:q.result?.consumers_total_count, screenshot_verified:assembly.verified,
      regression_regions:result.regions?.length,
      regression_completed:result.recognition?.all_regions_completed,
      identity_ground_truth_available:result.ground_truth_available};
  }`
});
text(r);
```

A PASS verifies that the connected worker, queue and historical result *can be read now*. It does **not** prove new image transfers or new recognition computations until those run, and it does not authorize writing to an account the user has expressly prohibited. If live account routing changed, use the currently authorized connection; report only the precise operation and error after trying the available route.

## Exact screenshot execution path — already proven, no user intervention

Use `files__list` to obtain the user's actual image `file_id`, not a guessed sandbox URL. Compute the exact PNG SHA-256 from the mounted file (integrity only, no client-side recognition). From `functions.exec`:
1. `tools.mcp__Google_Drive__upload_file({file_uri:fileId,file_name:"temporary-bazaar-screenshot.png",mime_type:"image/png"})` to a temporary *private* staging copy.
2. `tools.mcp__Google_Drive__fetch({url:stagingUrl,download_raw_file:true,include_base64:true})`; retain `result.b64_string` inside tool JavaScript, **never print it**.
3. Split base64 into **240000-character** chunks; for each, call `tools.mcp__Cloudflare__execute`, decoding its literal base64 with `atob` into a `Uint8Array` and `cloudflare.request({method:"PUT",body:bytes,rawBody:true,contentType:"application/octet-stream",path:...})`. Save chunks under `debug/experimental-screenshot-v1/<sha>/transport-NN.bin`. Verify every chunk's reported byte count and R2 prefix inventory.
4. Enqueue `experimental_assemble_uploaded_png_v1` on the worker's **live REGION_QUEUE** binding with `sha256`, `part_count`, `expected_bytes`, and an `output_key`. Wait for `assembly.json` with `verified:true` and the original `perception/inputs/<sha>.png`.
5. Enqueue `fullcatalog_start_v2` on the same queue, poll `debug/region-hypotheses-v1/<sha>/regions.json` and all `debug/region-fullcatalog-convolution-v1/<sha>/region-NN.json` outputs plus `result.json`. Queue acceptance alone does not establish completion.
6. Enqueue `multiscale_region_v1` for every region; submit in groups of 10 or fewer and retry only missing outputs. Poll `debug/region-multiscale-diagnostic-v1/<sha>/region-NN.json` until all finish. Save a compact result artifact with 16×16, 32×32 and fusion top-3 ranking, counts and boxes.
7. Delete private Drive staging and R2 transport chunks after independently confirming the SHA-verified input and results are present. Preserve input and diagnostic proof in R2. No screenshot binaries in public GitHub.

**Verified real execution:** 2026-11-21, SHA `817608fc249da72a6ee4bbde2ff54e28149f93f44942432c721bc8f90d7c2805`, 5,430,915 PNG bytes, 31 chunks, 14/14 frame regions ranked by the deployed 16×16 and 32×32 matcher. [Full structured result](../../eval/runs/2026-11-13-817608fc-fullcatalog-16vs32.json). The transfer was performed entirely by connected tools; no user machine, client-side vision, manual crop coordinates, or user credential entry was needed. **A past successful run does not guarantee that current external access is healthy: check, then execute.**

## Development-only session

If no new screenshot was supplied, start from the newest labeled fixture or unresolved diagnostic. Keep work experimental and isolated; improve one measurable stage (localization, routing, retrieval or ranking), then run independent holdouts and store before/after metrics. Preserve negative HUD examples. Do not claim accuracy from unvalidated top-1 suggestions. Make an implementation and test result, not another proposed plan for already-solved infrastructure.

## Recovery contract

If something fails, search tool inventory and existing runbooks before concluding capability is missing. Use the connected GitHub / Cloudflare / Drive actions instead of trying direct internet access from the isolated container. Retain the exact failed step and error in a diagnostic artifact. Retry idempotently where safe. **Never** tell the user to re-explain the already demonstrated connector-to-connector transfer or to manually run scripts unless the actual tool access and documented fallback paths were checked.

## Known limits

No guaranteed automatic loading of GitHub instructions into every ChatGPT session, and no claim that a separate ChatGPT memory summary was edited. The reliable project state is persisted explicitly in GitHub and Cloudflare and verified by live preflight. Recognizer scores remain uncalibrated; human ground truth and canonical game metadata may be incomplete.
