# Bazaar localization regression and full-convolution v4 canary — 2026-12-03

This document records a **real production-of-results run** and the isolated fix promoted to the **Screenshot Lab testing website only**. It does not establish ground-truth identity accuracy.

## Root cause, verified from actual user upload

On 2026-12-03 the web uploader received a **966,585-byte JPEG** (SHA-256 `eba64bed09175360e2a010ecdafd5f5617b56acc50c9acc4b941fc3855fe3b35`), converted it to a **3018 × 1968 PNG** (12,064,345 bytes, SHA-256 `1aab8915af6a24294ba983ea0e4ceb412feab3e3ce9f32fd9b373bd70996f17b`), and queued the existing matcher.

The website was bound to the older `bazaar-whole-screen-fingerprint-proof-20261009` Worker deployed **2026-10-25**. It used the `frame-family-consistency-v2` localizer and returned **only nine regions**. The old localization artifact had detected **two legitimate-looking, ~3-slot-wide framed spans**, but stored them under `bands[].wide_spans` as diagnostic-only:

- `(661,577,661×414)`
- `(1788,577,646×414)`

The original matcher **did run** convolution/PDE retrieval: `region-fullcatalog-convolution-typed-item-v2`, 13,347 coarse reference comparisons, 432 detailed comparisons, across a **1,483-artwork universe**. **The reference corpus and convolution assets were not removed.** The missing regions were lost **before** ranking.

## What we tested

- November 10 source branch `experiment/localization-adjacent-weak-row-20261110` contained a newer `frame-family-consistency-v3-contiguous-and-interrupted-frames` implementation, but this was **not deployed** in the worker used by the web uploader.
- The **v3** code was deployed only to isolated `bazaar-localizer-canary-v3-20261203` with its own queue, and tested against the current image and the November 13 fixture. It still returned **9 and 14** regions, respectively. It was **not promoted** as a fix.
- Added an isolated **v4** candidate rule on top of v3: promote measured, textured, cadence-consistent three-slot spans **only when at least two comparable spans occur in a repeated, accepted card row with at least three existing accepted ordinary frames**. Never synthesize cards from gaps. Code: `apps/bazaar-localizer-canary/worker-v4.js`.
- The v4 locator returned **11** on the current screenshot, recovering the exact two wide-frame spans and retaining all existing nine regions.
- On the November 13 benchmark, v4 returned **14 of 14 original regions with unchanged boxes and original 16px top-1 ranks**.
- Other held-out localization fixtures: `b51793f70909626475b10dd7b75cb209eace86581e837cdd99825eade2df2de8` **8→8**; `5a4e9b43b05b2fd6f998cf2725ac450c1dd483f58134d0dec4b4713622bfd393` **10→10**; `b9c4ce8c9d7850ea286e0845006c4ebe513373e2be6363b7f959925f98fabdd9` **8→9** due to older v3's interrupted-frame recovery, still unvalidated. One additional archived test reference was missing its original input PNG; not counted as a pass.
- The isolated **full recognizer** `bazaar-recognition-canary-v4-20261203` copied the deployed proof Worker code, replaced its localizer with the tested v4 code, and used separate prefixes and queue. It ran **16,313 coarse and 528 detailed** 16px convolution comparisons for **all 11** new regions and a complete 32px pass for **11 of 11**. The November 13 complete fullcatalogue control run also passed with **14 of 14** original regions and original 16px top ranks.

Reproducible candidate results: `eval/runs/2026-12-03-1aab8915-canary-v4-11-region.json` and Cloudflare R2 `debug/project-status/2026-12-03-canary-v4-11-region.json`. These contain bounding boxes, retrieval top-3, similarity scores, and explicit `ground_truth_confirmed:false`.

## Deployment and isolation

- **Upload site:** `bazaar-screenshot-lab-20261203` / `https://bazaar-screenshot-lab-20261203.allaboutstudios.workers.dev/`, now **v1.2**.
- **Site bound queue (`REGION_QUEUE`):** `bazaar-recognition-canary-v4-20261203` (queue ID `445737e96bf74d60a90c9ae8d7b61d7d`).
- **Queue consumer:** `bazaar-recognition-canary-v4-20261203` (new isolated full matcher Worker).
- **Canary read/write R2 binding:** existing `bazaar-clean-benchmark` bucket, with **new output namespaces only**:
  - `debug/region-hypotheses-canary-v4/<png-sha>/`
  - `debug/region-fullcatalog-canary-v4/<png-sha>/`
  - `debug/region-multiscale-canary-v4/<png-sha>/`
  - `debug/region-fallback-canary-v4/<png-sha>/`
- The input `perception/inputs/<png-sha>.png` remains immutable.
- The original proof Worker, its queue and artifacts are unchanged.
- The separate `bazaar-localizer-canary-v3-20261203` diagnostic Worker/queue was used to test localizer-only v3 and v4; its v3 and v4 artifacts are separated.

The full canary Worker was built in Cloudflare by fetching the 2026-10-25 deployed proof Worker source from `/workers/scripts/bazaar-whole-screen-fingerprint-proof-20261009/content/v2`, replacing its single `bzRegionsFromPixelsV1` implementation with the v4 helper/functions from `apps/bazaar-localizer-canary/worker-v4.js`, re-pointing the four debug result prefixes to canary, and disabling the redundant wide-span fallback because repeated wide spans are now proper regions. The independent fork was deployed with `BENCHMARK_R2`, `REGION_QUEUE` (its own queue), and `IMAGES` bindings. The canonical v4 localizer source is in GitHub, and the isolated deployed full Worker is retained in Cloudflare with its source accessible from the API. Do not silently overwrite the original Worker.

## Website behavior after fix

- Website version 1.2 uses the separate v4 queue and reads all v4 canary R2 prefixes.
- **Last run** button retrieves the newest JPEG-to-PNG mapping, an authenticated JPEG preview, and the corresponding v4 rankings. No new upload required.
- Uploaded previews display the **actual converted JPEG** rather than an unprocessed original, so bounding box percentages refer to the image that was recognized.
- Uploads are still JPEG ≤ 1,000,000 bytes, reconverted to PNG pixels within Cloudflare. The original account, authentication, and authorization checks are preserved.

## Limits and next work

The output still has **unverified item identities**; 11 region proposals do not prove that every one is truly a playable card, nor that all real cards are localized. Several score gaps remain narrow. The next required task is independent human identity-and-box gold, measured localization precision/recall, top-1/top-3 retrieval, and reduction of false background/HUD proposals. Compare JPEG-compressed screenshots against exact lossless PNGs to measure quality loss. Do not generalize this v4 improvement to arbitrary scenes without additional holdout labels, and do not conflate retrieval similarity with acceptance confidence.
