# Node-choice learning: provenance and out-of-scene evaluation

The new node-learning path is separate from item/card recognition and uses Cloudflare R2 and Queues only. It records human-corrected visuals for later matching; it does **not** train a neural model, calibrate confidence, or automatically claim correct identities on unseen screenshots.

## Flow

1. A user uploads a screenshot to Screenshot Lab. The node recognizer detects an `hour_choice` and returns three unverified candidate predictions.
2. The user marks each node correct, incorrect, or not a node. For an incorrect prediction they can select an existing canonical identity **or create an explicitly human-named one** (merchant/event/location/trainer).
3. The authenticated Lab commits immutable feedback to `annotations/node-choice-v1/<sha>/events/`. New identities are stored in `catalogue/node-human-discoveries-v1/<kind>/<slug>.json` with provenance.
4. The Lab sends `node_choice_learn_from_feedback_v1` to the **separate** node queue. The Worker re-reads *only* feedback with `source: "authenticated_screenshot_lab"`, verifies the original image SHA-256, crops each positive annotated detection, and versions its 32×32 RGB examples in `catalogue/node-human-exemplars-v1/<sha>/<revision>.json`.
5. On new hour-choice scenes, the recognizer ranks 39 independently sourced merchant art references, two initial screenshot-seeded event references, and human examples from other scenes. It **never uses a human example sourced from the same SHA or dHash-near-duplicate screen (Hamming distance ≤ 6)**. New human examples carry explicit source provenance in prediction results.

## Validation policy

- The single 2048×1253 Kina / A Strange Mushroom / Security Center fixture and its JPEG re-encoding count as **one** scene, not independent tests. The event seeds are taken from this fixture.
- Two separate ordinary gameplay screenshots remain negative control cases.
- Human corrections yield new *training* examples, not an independent test set. For credible generalization, hold out distinct screenshot scenes and measure screen classification, localization, top-1/top-3 identity ranking, and unknown handling on them.
- The original 39 merchants + two event seeds remain; no fabricated scene labels. Additional nodes only enter the corpus when an authenticated reviewer creates them.
- Only the node recognizer and node-specific Lab review are changed. The v6/v6.1 item Workers, queues, existing feedback and card corpus are untouched.
- A bounded reference-bank read fails conservatively if its R2 listing exceeds 1,000 objects rather than scoring silently on a partial set.
- Test a change in an isolated canary with synthetic data under `debug/node-choice-human-canary-20261208/` before production deployment. Synthetic test records must never be copied into production `annotations/` or `catalogue/` keys.

## Tests and operational verification

GitHub Actions workflow `.github/workflows/node-choice-tests.yml` checks syntax for both the node Worker and Screenshot Lab Worker, plus feedback ordering, revision supersession, box validation, provenance filtering, and scene fingerprint tests.

The Cloudflare canary checks a positive, its re-encoding, two negative ordinary screenshots, the learning queue's R2 write, and same-scene exclusion. These tests validate wiring and safety; **performance on genuinely new node-choice screenshots remains unmeasured.**


## Independent node artwork retrieval v2 (2026-12-09)

**Goal:** make node detection identify actual encounter identities, not simply offer a name correction dropdown.

- Source-backed manifest: `catalogue/node-art-source-manifest-v2.json`; 242 distinct named encounter records from BazaarDB Patch 20.3 (166 Events, 52 Merchants, 24 Trainers). Each entry stores a canonical ID, game-art background and foreground CDN URLs, source page, and immutable visual asset hash.
- R2 ingested descriptors: `catalogue/node-art-descriptors-v2/<kind>/<slug>.json`; source layers are composited **server-side in Cloudflare Images** into 128px PNG, normalized into 32×32 RGB visual references. Original 128px assets are in `catalogue/node-art-composites-v2/<kind>/<slug>.png`.
- **Shared artwork exclusion:** 6 visual asset IDs are reused by 36 distinct event identities (including one source image reused by 26 event names). They cannot discriminate names; exclude all 36 from automatic matching while retaining source records. Audit: `catalogue/node-shared-art-exclusions-v1.json`.
- Eligible distinct visual art identities: **206** = 130 Event + 52 Merchant + 24 Trainer + 0 Location. The 255-name catalogue is separate and not equivalent to 255 uniquely matchable portraits.
- R2 finalized bank: `catalogue/node-art-bank-v2.json`, assembled through **16 bounded** `node_art_finalize_shard_v2` queue jobs then one `node_art_finalize_v2`. Shards live in `catalogue/node-art-final-shards-v2/00.json` ... `15.json`, and avoid excessive R2 subrequests under Workers Free.
- The *existing* isolated node-recognition Worker now uses independent public-art refs together with its original merchant art and only **cross-scene** authenticated human exemplars; its candidate output includes unique canonical IDs, per-kind ranked candidates, per-kind scores, and a kind margin. These are **raw visual scores, not calibrated probabilities**. Automatic identity acceptance is not presumed. Item/card recognition remains unchanged.
- Human-corrected identities from the broader typed `catalogue/node-name-catalogue-v2.json` may now produce **scene-guarded** human exemplars; training still checks screenshot SHA and feedback, and never reuses a same/near-duplicate screenshot as a visual reference when scoring itself.
- Benchmark: `apps/bazaar-node-choices/public-art-eval-v2.js` measures independently sourced game art on SHA-checked, human-reviewed node screenshots and writes `eval/node-external-art-v2/latest.json`. It never trains on those labels and excludes both screenshot-derived event seeds and screenshot-derived human examples for the measurement. **Do not claim improved accuracy** without comparing on genuinely distinct, held-out scenes.
- Commands: `node --test apps/bazaar-node-choices/test/art-corpus-v2.test.mjs apps/bazaar-node-choices/test/art-shards-v2.test.mjs apps/bazaar-node-choices/test/typed-human-learning-v2.test.mjs`. GitHub Actions tests all paths. Deploy Worker with explicit `compatibility_date: "2026-11-01"` and preserve the live R2 + Images bindings; never reset compatibility date.

Source manifest provenance and asset-alias exclusions must remain traceable in every future corpus refresh. New source art must pass canonical **kind** validation before being eligible for visual matching.


## Card-style full-catalogue convolution/PDE matcher v3 (2026-12-09)

The new source module apps/bazaar-node-choices/convolution-node-v3.js is embedded in the deployed node Worker. It is a direct mathematical adaptation of the card method preserved on experiment/dense-rarity-20261023 (src/recognition/fullcatalog-convolution-v1.js, src/recognition/convolution-affine-pde-v1.js) plus the crop-aware coarse retrieval src/recognition/coarse-cover-aware-v6.js. No neural model or OCR is used.

Algorithm: A 4x4 color sweep examines every eligible node reference in stretch, cover-center and +/-16% crop modes. Candidate selection protects 36 strongest cover-aware, 12 legacy-stretch and 8 old-RGB candidates, adds four from each node kind where possible, and limits expensive comparison to 64 references per portrait. The 16x16 and 32x32 comparisons apply 3x3 Gaussian convolution, four explicit Perona-Malik anisotropic diffusion steps (dt 0.16, kappa 0.09), spatial HOG (4x6 cells, eight bins), and chroma correlation. Component weights copy the card implementation: 28% Gaussian correlation, 22% chroma correlation, 24% Gaussian HOG, 13% PDE HOG, 13% PDE correlation. The final multiscale fusion is 40% at 16px and 60% at 32px. Rankings deduplicate canonical entities and expose per-kind alternatives and the old RGB top candidates.

Same-scene screenshot-derived event seed references are excluded entirely, since both original seeded events now have independent source artwork. Cross-scene authenticated human feedback remains subject to the scene fingerprint guard. Scores are not calibrated probabilities; candidates remain unverified and never become accepted identities solely from a score.

**Live isolated evaluation:** Three separately reviewed hour-choice scenes, six independently labeled nodes, five represented in the visual reference bank. Old RGB-only: 1/6 top-1 and top-3. New Gaussian/PDE: 3/6 top-1 and top-3. The new correct identities are Aila, Pip and Mandala; Quixel and Orion remain incorrect, while Snack Time cannot be uniquely recognized from its shared source art. Benchmark artifacts: R2 prefix eval/node-convolution-v3/. In this evaluation, labels are loaded only after candidate inference and all screenshot-derived visual references are excluded.

**Additional canary controls:** The previously reviewed Kina / A Strange Mushroom / Security Center choice screenshot and its re-encoded equivalent each return 3/3 correct identities using the new method; this is not an independent validation sample. Two non-choice gameplay screenshots remain unknown with zero choices. A fifth hour-choice screenshot completed successfully without confirmed labels. No processing failures across seven archived screenshot tests.

The 3/6 result is a small convenience benchmark, not a claim of general accuracy. Obtain additional held-out, human-reviewed new scenes before adjusting thresholds or declaring reliable node recognition. Card v6/v6.1, Lab upload, correction UX, queue bindings and trust-verification policy are unchanged.


## Human-drawn missed nodes and Cloudflare learning (2026-12-09)

Screenshot Lab supports Draw missing node on both recognized hour-choice screens and screens rejected by the automatic node localizer. Users drag a rectangle around the portrait artwork, choose the left/middle/right slot and select a type-filtered canonical event, merchant, trainer, or location. If a name is genuinely missing, it may be proposed as a provisional new entity. Saved boxes are drawn on the source screenshot and may be replaced or removed.

The browser submits only the screenshot SHA, integer box coordinates, slot and human-selected identity. The authenticated Lab backend validates geometry, identity, overlapping regions and source screenshot existence. Each save or clear is written as an immutable revision under annotations/node-choice-missing-v1/<sha>/events/. The /api/node-missing GET and POST endpoints expose the effective current annotations.

Each revision dispatches node_choice_learn_from_feedback_v1 through the dedicated Cloudflare Queue. The node Worker now consumes manual boxes even when the original automated detector returned screen_type unknown, verifies the SHA-256 of the original screenshot bytes, crops the user-drawn area through Cloudflare Images, normalizes RGB to 32x32 and saves a versioned document in catalogue/node-human-exemplars-v1/<sha>/. Manual crops override automatic geometry for the same slot; removing a manual crop restores any otherwise valid ordinary feedback. The resulting source-backed human examples are used by the existing convolution/PDE matcher on subsequent different screenshots, guarded against the same screenshot and perceptual near-duplicates. Training images do not retroactively change or validate the previous inference.

Each document carries human-drawn normalized geometry, plus source model version and original screen-classification outcome. An independent localization evaluation file is written to eval/node-human-localization-v1/<sha>.json with IoU 0.25/0.50 detection hits and misses against the programmatic boxes. This allows targeted localization development from real corrections.

**Limits:** A human-drawn box automatically enriches cross-scene visual identity matching and collects measured localization ground truth. It does not yet auto-retrain the screen classifier or override negative screen decisions; that requires validation against both positive and negative screenshots to avoid false node detections.

Live canary tests: An actual browser exercised box drawing, typed identity selection and saved overlays on a mock API for the previously rejected screenshot, with no browser errors. A separate Cloudflare Worker performed a checksum-backed 32x32 crop of the real stored screenshot using a test-only annotation in memory; it verified that the resulting 3072 RGB bytes are excluded for the same scene and available for a different scene. Synthetic labels were never written into real user annotation or reference keys.


## Level-up / enchantment pedestal screen detection (2026-12-09)

The node system now recognizes a second, independent **level_up_choices** screen family, alongside the original warm parchment **hour_choice** family. The existing frame-family detector is evaluated first. Only when it does not recognize an hour-choice scene does the pixel-only level-up localizer run. No human label, user-drawn rectangle, screenshot hash or canonical identity enters either localizer.

The level-up localizer requires independent screen evidence: a strong gold level-up header and separator, at least two aligned cyan-bordered portrait frames, and blue question-mark badges immediately below the frames. It uses summed-area color masks to find frame outlines and badges, paired-geometry checks for similarly sized portraits, and an optional third supported frame. Conservative gates reject the screenshot rather than inventing choices. Frames are mapped into original-resolution pixel bounds, then the existing Cloudflare Images server-side crop and full-catalogue Gaussian/PDE/HOG matcher identify the contents. No client-side vision or card-pipeline edits.

The actual Screenshot Lab API accepts the new screen type as a completed reviewable result. It shows the number of visible choices, overlays the predicted bounding boxes and retains existing human-drawn missed-node overlays and correction controls. Existing annotated negative screens may be rechecked; screenshots analyzed after deployment are routed automatically.

**Known gold-positive:** screenshot SHA 8a991d594a313c0846d8f8e263ceecbdfff9ad857e72c2f75cfb1d12273253f9 (Level Up, two enchantment pedestals). The pre-change hour-only detector returned unknown with no localizations. The v4 canary, using only screenshot pixels for box placement, found both choices, with box IoU 0.8507 and 0.8683 against independently user-drawn regions. The existing independent-art matcher ranked Mossy Ridge and Celestial Conduit #1 respectively, with 0.7874 and 0.8102 **uncalibrated similarity**. Same/near-duplicate screenshot exemplars were excluded. These observations demonstrate a successful recovery of this specific known scene, not general accuracy on unseen level-up screenshots.

**Negative guards:** Synthetic tests require a gold title, two real bordered portraits and distinct question-mark badge evidence. Previously reviewed non-choice board screenshots remain unknown in the level-up detector; existing accepted hour-choice scenes remain handled by the old detector. The new detector supports two or three independently visible choices, not an arbitrary number of panels.

**Still needed for generalization:** More independently collected Level Up scenes (different heroes, screenshots, display resolutions and reward counts) plus hard negative shop/board screens. The manual drawing fallback remains available for other layouts, and is not silently used as inference.


## December 18 forensic audit: shift-aligned human node references (v5)

The live December 18 screenshot `9aaf20cd52a0...` had **0/3** confirmed
node identities correct; previous `13557b28d423...` had **1/3**.
The currently enabled v4 unaligned convolution matcher misidentified
Shelter Shelby as The Docks, The Lost Crate as Tok's Clocks, and Extract Extract
as Shrouded Figure. All three independently sourced canonical art references
were already in the 206-reference R2 bank; the error is not just missing art.
The Lost Crate's true canonical source ranks 108/206 even with exhaustive
32px matching. This is a representation/crop alignment failure.

Audit confirmed **26** versioned node-human exemplar documents, **14** active
independent screenshot scenes, **31** independently confirmed or corrected
node portrait crops, and zero gold fixture names fed directly into the
recognizer. Each training crop is a private R2 32x32 artwork descriptor
grounded in an original PNG and immutable review. The old frame-family
localization and v3 Gaussian/PDE/HOG scorer remain unchanged.

New `node_human_grayscale_translation_alignment_v1` computes luminance of
each 32px screenshot portrait and only the authenticated **different-scene**
human portrait references. It compares with up to 12px shifts in steps
of 2px, normalized grayscale correlation, absolute brightness difference,
and a translation penalty. The *readHumanExemplars* source filter excludes
the current screenshot SHA and perceptual near duplicates (Hamming <=6).
The new matcher is run **only** on the eligible human-exemplar list, not the
independent public artwork references. It may override top-1 only when
best score is at least 0.81, distinct-identity margin >=0.08 and at
least two different candidate identities are present. Otherwise v3 remains
the selected result, with all baseline diagnostic rankings preserved.
The model explicitly marks any override as a provisional, uncalibrated
cross-scene prediction; human correction alone remains ground truth.

Retrospective paired comparison on saved 31 labeled rows from 14 scenes,
leaving out the source screenshot and perceptual near-duplicates, with
30 of those rows having an existing v4 node prediction: **18/30 to 20/30**
correct top-1, **2 corrected**, **0 observed regressions**.
The recovered examples were The Lost Crate (latest screenshot) and Mandala
(previous screenshot). Of 31 held-out human-exemplar retrievals, 8 passed
the conservative 0.81/0.08 gate; all eight were correctly identified.
This is a useful technical benchmark, **not a statistically independent
unseen-screen accuracy estimate**: the threshold was selected after seeing
this labeled dataset and some reference samples postdate older screenshots.

The new production Node Worker will affect **newly processed screenshots**;
previously completed per-SHA outputs are intentionally not overwritten, so
their original errors remain available for historic comparisons. A new
screenshot is needed to validate generalization independently. This change
does not modify card detection, Screenshot Lab UI, or feedback storage.
