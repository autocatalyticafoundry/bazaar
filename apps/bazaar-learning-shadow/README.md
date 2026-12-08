# Bazaar feedback-driven visual learning — shadow v1

**Deployed:** 2026-12-08. **This is a real, working server-side learning experiment, not a live model replacement.**

## Goal

Bazaar converts screenshots into trustworthy card identities. Human Correct/Incorrect feedback is now turned into a persistent library of **actual in-game card appearances**, allowing future recognition experiments to use real, verified appearances rather than only canonical catalogue artwork.

The deployment is deliberately split from the reliable recognition pipeline:

| Function | Cloudflare resource |
|---|---|
| User website / annotation recording | `bazaar-screenshot-lab-20261203` (v1.9) |
| Proven full-screenshot recognizer | `bazaar-recognition-coarse-v6-20261204` (unchanged) |
| Small portrait crop recognizer | `bazaar-recognition-singlecrop-v61-20261204` (unchanged) |
| New background learning worker | `bazaar-learning-shadow-v1-20261208` |
| New learning queue | `bazaar-feedback-learning-shadow-v1-20261208` |
| Learning queue ID | `9b03cfca5cd644de8f5066dff2638c8a` |
| Learning source | `apps/bazaar-learning-shadow/worker.js` |

### Automatic path

1. Human feedback is validated against the saved screenshot and 1,078-item canonical catalogue, then appended to immutable R2 event objects under `annotations/feedback-v1/<png-sha>/events/`.
2. Screenshot Lab **returns a fast feedback acknowledgement** after saving the event; its `LEARNING_QUEUE` binding sends `{kind:"learning_rebuild_v1",trigger_sha256:<sha>}` in a Cloudflare `waitUntil` task. A failure to enqueue is logged without invalidating a saved annotation. This keeps feedback responsive.
3. The learning worker reads **current latest events per region** from the production feedback index. It rejects non-card regions, missing/unknown IDs, inconsistent confirmed labels, and boxes that do not exactly match persisted recognition geometry.
4. For each accepted example, the Worker reads the **original immutable PNG** from `perception/inputs/<sha>.png`. Cloudflare Images crops it to the human-reviewed bounding box with the same target-art padding convention as the v6 matcher, downsamples it to **16×16**, and stores a compact 16×16 RGB and averaged 4×4 RGB descriptor. Recognition remains entirely server-side.
5. Each descriptor is anchored to its **source event UUID, canonical item identity, source image SHA and detection box**. A new correction produces a distinct version; original events, old features, and snapshot hashes remain preserved. A content-addressed manifest is generated from the latest verified annotation state.
6. The worker automatically runs **leave-one-entire-screenshot-out** shadow matching: examples extracted from a particular screenshot are *excluded* while evaluating that screenshot. Results are compared against the original v6 predictions, not against any relabeled output.
7. No scores or examples enter the production v6/v6.1 Workers. Promotion is hard-disabled; it requires new independent testing and explicit deployment controls.

### R2 data

All artifacts are private in `bazaar-clean-benchmark`:

```text
learning/shadow-v1/features/<sha>/<region-id>-<feedback-event-uuid>.json
learning/shadow-v1/snapshots/<content-hash>/manifest.json
learning/shadow-v1/snapshot-latest.json
learning/shadow-v1/evaluations/<content-hash>/leave-one-screenshot-out.json
learning/shadow-v1/evaluation-latest.json
learning/shadow-v1/heldout/<gold-sha>/<content-hash>.json
learning/shadow-v1/heldout-latest.json
learning/shadow-v1/status-latest.json
learning/shadow-v1/error-latest.json
```

The live site's `/api/health` reports `version:1.9`, `learning:"shadow-verified-exemplars-v1-no-promotion"` and `learning_shadow_queue_connected:true`. Its default v6 queue, small-crop v6.1 queue, private access hash, repaired 1,078-item reference corpus, 1MB JPEG upload cap, and cyan/gold visual feedback are preserved. The data are compact descriptors and metadata; raw screenshot bytes are not duplicated in the example snapshots or GitHub.

## First completed measurements

Production feedback supplied **31 real card labels from five screenshots**: **29 Correct** and **2 corrected wrong**, with no excluded region identities. Both errors were Slushee misidentified as Cornucopia and the correct item had never reached detailed convolution.

```text
Current snapshot: 9bef5e307dcb41414f7727aaf33bf4dc33ed4ed425eb93de6019f6723d26d66b
Baseline v6 top-1 on reviewed cards:          29 / 31
Naive nearest example only:                    8 / 31
Shadow gated exemplar rule:                   31 / 31 (2 rescues, 0 regressions)
Independent earlier 10-card gold:             10 / 10 unchanged (0 overrides)
```

- Naive nearest-exemplar matching is **much worse** than v6 because the library still lacks examples of most item identities. Do not replace v6 with naive nearest neighbors.
- The exploratory shadow rule considers a nearest example only when similarity is at least **0.89** and its margin over the next identity is at least **0.25**. On these 31 labels, it would rescue both Slushee errors and leave all 29 previously correct cards intact. The rule was selected after viewing these labels; therefore the 31/31 result is **optimistic, not independently proven**.
- The two Slushee screenshots may be near-duplicates. Different SHA hashes do not imply statistically independent screenshots. The held-out test excludes the target screenshot, but similar card appearances from other images can remain in training.
- A separate **human-confirmed 10-card screenshot from October 24** was never part of the training library and was evaluated independently against the same shadow rule. It remained 10/10 correct with zero identity changes.
- Neither test establishes generalization to new heroes, enchantments, artwork variants or uncommon items; the 31 examples are from **partially reviewed** screenshots and are not a representative estimate of population accuracy.

Detailed evidence: [initial experiment and exact artifact pointers](../../eval/runs/2026-12-08-feedback-learning-shadow-v1.json).

## Runtime/operational controls

- The production learning trigger runs after **durable annotation storage**; it does not block the button feedback UI. Worker queue batch size is one and concurrency one to prevent conflicting snapshot builds.
- The Worker reads only the production feedback prefix. Earlier *synthetic* feedback tests under `debug/feedback-canary-v1/` are excluded and must never be used as human gold.
- The latest snapshot manifest is content-addressed and candidate-only. `snapshot-latest.json` is a pointer, not a promotion signal.
- `status-latest.json` describes successful current builds; `error-latest.json` is preserved historical diagnostic evidence. An initial missing-argument failure was fixed and later jobs completed successfully.
- A manual rebuild can be requested on `bazaar-feedback-learning-shadow-v1-20261208` by sending `{kind:"learning_rebuild_v1"}`. A separate `learning_eval_external_gold_v1` queue message runs explicitly supplied **held-out gold** without adding it to training.
- This is a server-side Cloudflare-only system, with no paid third-party inference API and no client-side image recognition. Cloudflare usage still follows the account's own limits.

## Required next development

The automatic **feedback → example extraction → versioned snapshot → shadow evaluation** loop is wired up. To make user corrections directly improve future production predictions, the next stage should fork the v6 matcher into a separate trial recognizer that **adds high-confidence in-game exemplar identities to candidate retrieval**, runs complete 16px and 32px comparisons, and evaluates on many more truly independent, human-labeled screenshots. This must show precision/recall gains and no unacceptable regressions before any canary promotion. Do not let feedback labels become inference-time truth for the same image, and do not automatically override production identities based on the small 31-card test.
