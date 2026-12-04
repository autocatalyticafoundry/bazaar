# Reference-corpus repair and controlled recognition comparison — 2026-12-04

**Purpose:** Fix the actual reference-asset processing defects found after the user reported that detected cards were not being identified correctly. This audit is based on the live reference corpus and deployed convolution code, not assistant-vision guesses.

## Verified reference processing failures

The raw original inventory contains 2,659 assets; 1,662 were converted into screen-native 16px fingerprints. The typed manifest lists 1,078 playable **item** image identities, but the old matcher could rank only 1,052. Exactly 26 item AVIF files were absent from the searchable descriptors. Their corresponding R2 `catalogue/visual-catalogue-screen-native-native-v2.json` unsupported records explicitly state `native_decoder_incompatible_browser_verified`. **All 26 raw AVIF originals still existed, with correct SHA-256, in the separate `bazaar-reference-assets` bucket.** Signet Ring was one of the absent references.

The second defect is inconsistent alpha interpretation across resolutions. 15 existing 32px item references contain alpha below 255. The older 16px references were already black-matted, but the 32px comparator treats raw RGB as if it were opaque and ignores alpha. For 13 substantially transparent references (for example LearningCrystal and EchoCrystal), the 16px versus 32px color difference was extreme; **LearningCrystal had 118.88 /255 mean absolute channel difference**, falling to ~0.48 after black compositing.

A third, independent retrieval bottleneck: in the deployed `bzFullConvRegionV1` function, every usable item is initially ranked by a **4×4 color score** based on `ref.rgb4`. Only the top 48 then get Gaussian/PDE comparison, and the 32px matcher only expands this to the coarse top 64 plus the previous top-48 candidates. Synthetic same-art checks of 211 reference images showed **211/211** known items survived the top-48 prefilter when represented as stretched full art, but only **194/211** survived when represented as center-cropped portrait card art. This synthetic test demonstrates potential loss of the correct item before the advanced matcher, **not** actual screenshot accuracy.

## Repaired source data (preserving originals)

The isolated Worker `bazaar-reference-audit-20261204` and queue `bazaar-reference-audit-20261204` bind to read-only original art R2 `bazaar-reference-assets`, the separate benchmark R2, and Cloudflare Images. It SHA-verifies every previously unusable AVIF source, decodes/resizes it to native-source 32×32 PNG with `fit:"squeeze"`, and writes proof plus candidate reference descriptors to `debug/catalogue-reference-decode-audit-v1/`. All 26 recovered successfully with no missing or mismatched original SHA.

The resulting new immutable snapshots are:

- `catalogue/visual-catalogue-screen-native-repaired-v3.json` — 1,688 total fingerprints, including 1,078 typed playable items. Original 1,662 reference entries unchanged.
- `catalogue/item-native-rgba32-repaired-v2.json` — exactly 1,078 item artwork descriptors, including 26 recovered AVIF originals. 15 pre-existing alpha-bearing artworks are consistently black-matted so the compositor agrees with the 16px references.
- `debug/project-status/2026-12-04-reference-processing-audit.json` — source verification, missing canonical IDs, hashes, corrected asset list, and synthetic coarse-retrieval benchmark.

Full audit is committed to [`eval/runs/2026-12-04-reference-processing-audit.json`](../../eval/runs/2026-12-04-reference-processing-audit.json). Readback verified **0 original 16px descriptors changed; 0 missing references; 0 source-SHA mismatches**; the repaired 16px/32px mean absolute RGB consistency error has median 1.735/255, p99 3.052/255, max 3.872/255, and all repaired RGBA32 alpha values are opaque after compositing. The old snapshots are preserved intact for rollback.

## Controlled real-convolution A/B test

A distinct full recognizer `bazaar-recognition-reference-v5-20261204`, with queue `bazaar-reference-match-v5-20261204`, was forked from the **live full v4 matcher**, changing only the reference corpus paths, type check, and isolated R2 result prefixes. **The v4 card frame localizer and 16×16/32×32 convolution/PDE scoring logic are unchanged.**

Its output prefixes:

- `debug/region-hypotheses-reference-v5/<png-sha256>/`
- `debug/region-fullcatalog-reference-v5/<png-sha256>/`
- `debug/region-multiscale-reference-v5/<png-sha256>/`

All initial and 32px recognition tasks completed without errors for three control screenshots: 14, 11, and 14 frame regions, **39/39** ranked and refined. The new 16px stage compared **1,078** eligible items, up from 1,052. The region geometries were unchanged. On the 14-region December holdout, top-1 changed in one region (from Wildroot Amulet to newly eligible Snowshoes at 16px; fusion from Grindstone to Snowshoes). On the 11-region December holdout, 16px top-1 was unchanged. These changes **are hypotheses, not evidence of ground-truth accuracy improvement**; no human labels were used in ranking or comparison.

The full source is currently accessible from Cloudflare Worker `bazaar-recognition-reference-v5-20261204` and can be recreated by fetching the deployed v4 Worker `/content/v2` and applying the following literal substitutions:

| v4 string | v5 string |
|---|---|
| `catalogue/visual-catalogue-screen-native-native-v2.json` | `catalogue/visual-catalogue-screen-native-repaired-v3.json` |
| `catalogue/item-native-rgba32-v1.json` | `catalogue/item-native-rgba32-repaired-v2.json` |
| `typed_item_native_rgba32_corpus_v1` | `typed_item_native_rgba32_corpus_repaired_v2` |
| `debug/region-hypotheses-canary-v4/` | `debug/region-hypotheses-reference-v5/` |
| `debug/region-fullcatalog-canary-v4/` | `debug/region-fullcatalog-reference-v5/` |
| `debug/region-multiscale-canary-v4/` | `debug/region-multiscale-reference-v5/` |
| `debug/region-fallback-canary-v4/` | `debug/region-fallback-reference-v5/` |

The v5 Worker bundle SHA-256 is `35bba8c9ca19ae890058cbcaa83b1c1b81d809d1ec20e534b9ff05d9c1f0e526`. It has the `BENCHMARK_R2` bucket, independent `REGION_QUEUE` binding, and `IMAGES` binding. The original v4 Worker and queue are **preserved**.

## Website after v5 integration

The existing [Screenshot Lab](https://bazaar-screenshot-lab-20261203.allaboutstudios.workers.dev/) is version **1.3** and its `REGION_QUEUE` binding now points to `bazaar-reference-match-v5-20261204`, with the `objBase`, `msBase`, and localized-prefix paths changed to v5. The new page displays “1,078 validated item references · repaired catalogue”. The same private token, bright cyan/gold numbered region boxes, coordinate-accurate overlay rendering and strict **1,000,000-byte JPEG upload cap** remain unchanged. Live deployment readback confirmed GitHub source and deployed script bytes match.

For prior screenshots, Last run reads the v5 R2 outputs. If it references an input not yet processed under v5, enqueue `fullcatalog_start_v2` using the existing immutable PNG key on the v5 queue and complete 32px tasks; the v4 result is still available as historical control.

## Next measurable work

**Reference repair is necessary but not sufficient.** Prioritize the 4×4 coarse-filter recall regression for portrait/center-cropped art. Add cover-aligned candidate descriptors at the coarse stage, compare top-48/top-64 recall on known same-art probes and actual human-labeled screenshot cards, and isolate that change from the reference repair. Then address visual differences between plain reference art and gameplay art (border/slot proportions, colorful enchantment overlays, lighting, resized JPEG) with explicit image normalization and held-out gold evaluation. Do not treat visual-similarity score differences as calibrated probability or proof of accuracy.
