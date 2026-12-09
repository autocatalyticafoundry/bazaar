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
