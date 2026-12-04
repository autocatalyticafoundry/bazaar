# Bazaar Screenshot Lab — user-feedback/evaluation workflow (deployed 2026-12-04)

## Purpose and constraints

The goal remains **arbitrary in-game screenshot pixels → localized real playable cards → canonical Bazaar identities + meaningful structured game data**. Historically, user corrections in chat could not be consistently converted into reproducible measurements of which stage failed. This change makes *authenticated card-by-card user feedback* into permanent evidence in **Cloudflare R2** and automatically evaluates a fixed image against those labels. It does **not** automatically retrain the matcher, fabricate labels for unreviewed cards, or replace the confirmed v6 model.

**Production site**: https://bazaar-screenshot-lab-20261203.allaboutstudios.workers.dev/  
**Website Worker**: \`bazaar-screenshot-lab-20261203\`, v1.5  
**Recognition queue**: \`bazaar-coarse-match-v6-20261204\`  
**Recognition Worker**: \`bazaar-recognition-coarse-v6-20261204\` (unchanged)  
**Reference set**: 1,078 playable item artworks, corrected 16×16/32×32 sources (unchanged)  
**Upload cap**: 1,000,000 JPEG bytes per source image (unchanged)  
**Auth**: existing private key + server-side \`ACCESS_HASH\`; all feedback and evaluations require authorization.

## End-user workflow

After screenshot recognition and 32px refinement complete, each displayed region has:

- **Correct**: attest the current fused top-1 identity is the true card, saving that canonical ID explicitly at the time of confirmation.
- **Incorrect**: search the 1,078-item canonical catalogue and select the *actual* card. The correction is stored with the model's original candidate rankings and image location; duplicate or unknown IDs are rejected.
- **Not a card**: record a localization false positive rather than mislabeling it as a card identity error.
- **Mark a missed card**: drag a rectangle on the source-image-aligned overlay and optionally select the actual canonical identity; an unidentified missed box can be saved for later labeling.
- **Confirm remaining correct**: bulk-label only as-yet-unreviewed detected regions; existing corrections and false-positive annotations remain untouched. This does *not* claim no cards were missed.
- **All card locations reviewed**: independently attest screenshot-wide localization coverage. Coverage can be revoked. A partially reviewed screenshot does not become a complete gold fixture by clicking this alone.
- **Export labeled fixture**: download a JSON artifact with the recognition output, human annotations, missed boxes, coverage status, and diagnostic evaluation.

The app restores saved feedback on **Last run**, shows progress and known errors, and permits repeat corrections: the latest event determines the active label while all prior events remain immutable.

## R2 data contract

All events are **append-only**. Production root:

\`\`\`text
annotations/feedback-v1/<screenshot-png-sha256>/events/<timestamp>-<event-uuid>.json
annotations/feedback-v1/<screenshot-png-sha256>/evaluations/<timestamp>-<evaluation-uuid>.json
annotations/feedback-v1/<screenshot-png-sha256>/evaluation-latest.json
annotations/feedback-v1/indexes/<screenshot-png-sha256>.json
annotations/feedback-v1/corpus-summary-latest.json
\`\`\`

No raw user screenshot bytes, access secrets, or image reference corpus are written into GitHub through this feature. Original input PNGs remain at \`perception/inputs/<sha>.png\`; original v6 results remain in \`debug/region-hypotheses-coarse-v6/\`, \`debug/region-fullcatalog-coarse-v6/\`, and \`debug/region-multiscale-coarse-v6/\`.

A label event stores:
- exact screenshot SHA, image width/height, region ID/bbox or manually drawn missed bbox;
- human verdict and validated canonical ground-truth item ID (or explicitly null for unrecognized missing card);
- the model's fused top-1 ID, top-3, raw similarities, 16px top-1 and 32px top-1 **at the moment of feedback**;
- Worker and catalogue versions; UTC event time and UUID;
- authentication-bound evidence-source metadata and \`inference_label_leakage:false\`.

A wrong identity is *not* used to change inferences immediately. It becomes independently reviewable evidence for the next retriever/matcher experiment.

## API (all except /api/health protected by the existing key)

| Method | Path | Function |
|---|---|---|
| GET | \`/api/catalog\` | Return 1,078 canonical item IDs and user-searchable labels |
| GET | \`/api/feedback?sha=<sha>\` | Reconstruct latest feedback from immutable events, return labeled regions and evaluation |
| POST | \`/api/feedback\` | Validate and append a batch of 1–40 feedback events, automatically recompute per-image and corpus-level evaluation |
| GET | \`/api/evaluation?sha=<sha>\` | Compute the current stage-aware evaluation for that image from saved human labels |
| GET | \`/api/evaluation/summary\` | Recompute aggregate feedback statistics across indexed screenshots |

Submit JSON of shape:

\`\`\`json
{
  "sha256": "<64-char-recognition-png-sha>",
  "annotations": [
    {"type":"region","region_id":"region-01","verdict":"correct"},
    {"type":"region","region_id":"region-02","verdict":"incorrect","actual_canonical_id":"bazaar:item:signet-ring"},
    {"type":"region","region_id":"region-03","verdict":"not_card"},
    {"type":"missing","action":"add","bbox":{"x":100,"y":200,"width":140,"height":330},"actual_canonical_id":null},
    {"type":"coverage","complete":true}
  ]
}
\`\`\`

This block documents the contract, **not actual labels for any real screenshot**. Submitted records are checked against the current recognized image, its detected regions, and the canonical item catalogue. Feedback is accepted only after all refinement stages are complete.

## Stage-aware automated evaluation

The evaluator separately computes:

- localization false positives (\`not_card\`), missed cards (manual rectangles), and possible full-review localization precision/recall if and only if coverage and region review are complete;
- known-correct fused top-1 and top-3 among *reviewed real cards* — **not** treating unreviewed output as confirmed correct;
- whether the true ID appears in the **16px selected reference shortlist**, the 32px candidate set, or the final fused ranking;
- attribution to missing shortlist candidate, a 16px candidate rescued by 32px, missing 32px candidate, 32px fusion regression, or a fine-scoring/fusion ordering failure.

Each successful submission:
1. saves each event with a fresh immutable UUID key;
2. recomputes the latest user state from R2 history;
3. creates an immutable evaluation revision and overwrites only the current evaluation pointer;
4. updates the screenshot index;
5. recomputes and persists the cross-screenshot summary.

The corpus summary reports both **reviewed-label** performance and a separate **fully reviewed screenshots only** figure. These are still selected-sample metrics, not calibrated or representative population accuracy. An archived event is always recoverable even if another correction supersedes it.

## Verification and isolation

Before production deployment, an isolated Worker \`bazaar-feedback-canary-20261204\` used the *same* v6 recognition outputs but wrote test annotations exclusively under \`debug/feedback-canary-v1/\`. Canary test entries were **deliberately artificial** (correct, incorrect to Signet Ring, false-positive, unidentified missed box), **not human-confirmed card labels**. This prevented contamination of the user-accepted v6 benchmark.

Actual isolated browser+R2 tests verified:
- 1,078 canonical autocomplete identities and 11 detected real-image cards loaded;
- selecting Correct wrote an immutable event and produced per-image evaluation;
- selecting Incorrect, choosing a canonical item and saving generated the \`not_retrieved_by_shortlists\` diagnostic;
- marking a region Not a card generated a localization false-positive diagnostic;
- drawing and saving a missing-card rectangle generated a localization-miss annotation and orange dashed overlay;
- sequential feedback submission remained usable after a UI bug was found and corrected;
- an additional event produced \`indexes/<sha>.json\`, \`corpus-summary-latest.json\` and an updated per-image evaluation with prior events retained;
- partial evaluations did not claim whole-screenshot precision/recall.

After production deployment:
- Cloudflare Worker source was checked byte-for-byte against the current GitHub \`apps/bazaar-screenshot-lab/worker.js\`;
- live \`/api/health\` reported **v1.5**, \`feedback:r2-append-only-v1\`, \`crop-aware-cover-v6\`, **1,078** items and **1,000,000**-byte upload maximum;
- unauthorized requests to the feedback API returned **401**;
- authenticated **Last run** retrieved 11 boxes and showed **0/11 reviewed**, confirming canary synthetic labels were **not** present in production.

## Future use / regression policy

Keep the v6 recognizer unchanged as the baseline and use these user-validated labels when implementing v7 candidate retrieval or ranking. For each proposed model change, reprocess the **same immutable PNG SHA**, read new candidate output from a separate R2 prefix, compare to the *same* saved canonical labels and compute top-1/top-3, localization recall/precision, and prior-correct regressions. Never promote solely on similarity-score changes, synthetic-only benchmarks, or partial human review. Maintain separate model-development and held-out evaluation screenshots.

**Implementation:** \`apps/bazaar-screenshot-lab/feedback-v1.js\` (server evaluation and storage) is embedded into \`apps/bazaar-screenshot-lab/worker.js\` (deployed Worker and UI). No external paid API or client-side recognition was introduced.

## Current feedback UX fix — v1.6 (2026-12-04)

Screenshot Lab v1.6 fixes three user-reported regressions in the new card-feedback controls: several seconds of lag before showing verdicts, inability to submit a correction by typing a full card name, and inability to type a space in the correction input.

- **Instant feedback**: Correct / Incorrect / Not a card now updates its visible label synchronously (observed **2.5 ms** in Cloudflare browser test for a typed correction). The label shows "Saving…" until Cloudflare acknowledges that the immutable R2 event was written; if saving fails the UI reports it and reloads persisted state. Sequential feedback POSTs are serialized to preserve correction order and no longer disable all card buttons.
- **Correctable card search**: typing an exact canonical name such as **Signet Ring**, including spaces, immediately enables Save. Enter submits the selected exact identity; clicking a suggestion remains available for partial matches. Name normalization handles punctuation and whitespace.
- **Keyboard behavior**: the card's Enter/Space activation only applies when the card container itself is focused, not when a text input is focused. The input also stops keyboard bubbling. The spacebar is no longer prevented.
- **Backend response latency**: Cloudflare checks the annotation, writes the immutable R2 event(s) and returns a quick acknowledgement; heavy evaluation and corpus summary recomputation run using Worker `ctx.waitUntil` *after* successful storage. Canonical catalogue and immutable recognition inputs are cached per Worker isolate; human annotations themselves are never cached as authoritative data.
- **Regression**: an isolated `bazaar-feedback-canary-20261204` used `debug/feedback-canary-v1/` test annotations (not real user ground truth). Browser successfully typed "Signet Ring", confirmed spacebar wasn't canceled, enabled Save with exact typed text, submitted via Enter, showed "Saving…" in **2.5 ms** and then returned "Saved 1 annotation to Cloudflare R2"; R2 readback independently found the event and updated stage-diagnosis evaluation. The live production Worker was redeployed and its source exactly matched GitHub. Public browser rendering verified health `version:1.6`, `feedback:instant-optimistic-r2-v2`, original crop-aware v6 matcher, 1,078 item references, unchanged 1 MB JPEG cap and 401 for unauthenticated feedback.
- **Preserved**: v6 recognizer and queue `bazaar-coarse-match-v6-20261204`, v4 card localization, original reference catalogue, high-contrast boxes, user-authored R2 feedback and authentication. Test data remained isolated from production.

**Caveat**: The UI response is immediate; *durable save confirmation* still depends on Cloudflare responding and is visibly distinguished from the pending state. This design does not claim a saved label until the server confirms storage.

