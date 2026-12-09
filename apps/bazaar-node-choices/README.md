# Hour-choice recognition — isolated node track v1

**Implemented and deployed:** 2026-12-08 (ET; Cloudflare UTC job timestamps may fall on 2026-12-09).

## Goal and scope

When the player reaches a new hour and can select between three encounter/map nodes, Bazaar should return the screen type, the **three actionable choices, their boxes, left/middle/right order, candidate canonical identities and visual evidence**. This is separate from the already-working item-card recognizer.

The first human-labeled screenshot is the **2048×1253 WEBP** `ce89509ba16f96873c4f898a64d87e7a7df1b054d96328d5bb0530b84d5542e8`, user-confirmed:
- Left: **Kina** (`bazaar:merchant:kina`)
- Middle: **A Strange Mushroom** (`bazaar:event:a-strange-mushroom`)
- Right: **Security Center** (`bazaar:event:security-center`)

Original bytes are verified and private at `perception/node-choice/inputs/<sha>.webp`. Fixture metadata (including **approximate** annotated portrait/panel boxes) is in [the gold fixture](../../eval/fixtures/2026-12-08-hour-choice-kina-mushroom-security-v1.json) and mirrored to `perception/node-choice/fixtures/<sha>.json` in R2. Original cloud-staged temporary Drive file was deleted after the R2 integrity check.

## Architecture: separate, server-side, no slot → identity hardcode

**Isolated Worker:** `bazaar-node-choice-v1-20261208`  
**Queue:** `bazaar-node-choice-v1-20261208` (ID `6f5aa9dc2c0144c1a588ecdbfde0147e`)  
**Source:** `apps/bazaar-node-choices/worker.js`, current `node_choice_multi_reference_v1_6_context_guard`  
**Reference art:** `catalogue/encounter-game-art-v1.json` (39 actual merchant portrait sources, including Kina) + `catalogue/node-event-seeds-v1.json` (two **same-screenshot** 32×32 event art seeds).

1. Cloudflare Images downsamples the screenshot for **screen-state classification**, without reading the gold fixture.
2. In the upper image, gradient/edge filtering and a pentagonal-framed portrait template search propose portrait nodes, then filter by **three aligned, staggered choices**, comparable frame sizes and frame-family geometry. A deliberately conservative **open warm selection-background** test prevents incidental shop/card edges from being classified as choices.
3. The detector returns `hour_choice` and three **programmatically found** regions, or `unknown` with no fabricated choices. The first benchmark’s boxes are approximately `{x:621,y:86,w:287,h:261}`, `{x:971,y:182,w:287,h:261}`, `{x:1329,y:82,w:287,h:261}`.
4. Each portrait is cropped separately and matched against **all 41 canonical visual references**. RGB correlation, gradient similarity and absolute RGB distance produce a ranked list. Results contain `predicted_id`, `predicted_name`, `predicted_kind`, `ranked_candidates`, bounding boxes, reference provenance and `validation_status:"unverified_candidate"`. **Raw similarities are not probabilities.**
5. User-confirmed gold identities do **not** determine prediction by slot; the gold fixture is used only for evaluation. The two event art references derive from this screenshot, so matching them on it is a fixture/seed smoke test, not unseen-screen generalization.

Cloudflare input:
```json
{"kind":"node_choice_analyze_v1","sha256":"<sha>","input_key":"perception/inputs/<sha>.png"}
```

Outputs:
```text
perception/node-choice/results/<sha>/result.json
perception/node-choice/jobs/<sha>/node_choice_analyze_v1-complete.json
perception/node-choice/jobs/<sha>/error-latest.json
```

Existing v6 and v6.1 card recognition Workers and queues were not modified.

## Screenshot Lab v2.0 integration

**Live private website:** https://bazaar-screenshot-lab-20261203.allaboutstudios.workers.dev/

The authenticated Lab has a new `NODE_QUEUE` binding to the isolated Worker. After converting a normal <=1MB JPEG upload to a persistent R2 PNG, it queues **both** existing card matching and node-state classification independently. The new node panel is not dependent on card localization succeeding; normal screenshots return `screen_type:unknown` and hide the panel.

Users see a separate node review workspace with:
- full screenshot and numbered selectable golden portrait rectangles;
- left/middle/right candidate canonical IDs, types and ranked alternatives;
- reference provenance, including a visible warning for screenshot-seeded events;
- **Correct**, **Incorrect** with searchable 41-entry canonical catalogue (spaces/Enter supported), and **Not a node** actions.

Node feedback is stored under `annotations/node-choice-v1/<sha>/events/` as **immutable events** with UUID, timestamp, slot, bounding box, predicted ID and true user-supplied canonical ID. Each save rebuilds the current node evaluation and saves an immutable revision and `evaluation-latest.json`. **This is separate from item feedback at `annotations/feedback-v1/`**, which is still used by the item-only shadow learning Worker.

Authenticated endpoints:
- `POST /api/node-choices/start` — queue analysis of existing screenshot SHA.
- `GET /api/node-choices?sha=<sha>` — `queued`, `complete`, `not_hour_choice`, `failed` or `not_started`, with terminal failure handling.
- `GET /api/node-choices/preview?sha=<sha>` — private screenshot preview, PNG or WEBP.
- `GET /api/node-catalog` — 39 merchant + 2 event canonical entries.
- `GET /api/node-feedback?sha=<sha>` / `POST /api/node-feedback` — append-only node annotations and evaluation.

A user who has unlocked the Lab can review this chat’s originally uploaded screenshot directly via:
https://bazaar-screenshot-lab-20261203.allaboutstudios.workers.dev/?node_sha=ce89509ba16f96873c4f898a64d87e7a7df1b054d96328d5bb0530b84d5542e8

No private access token is embedded in this link.

## Verified results (first controlled fixture set)

[Full reproducible regression details](../../eval/runs/2026-12-08-hour-choice-nodes-v1-regression.json)

- One user-labeled positive: **3/3 user-labeled node identities top-1**, with about **0.93 mean overlap** against the approximate boxes (per-node 0.9591 / 0.8743 / 0.9639). Kina uses independent source game art; the two event references are from the same screenshot, so 3/3 cannot be interpreted as general unseen-scene accuracy.
- Two real ordinary screenshots: **2/2 returned unknown and zero node choices**, rather than false hour-choice detections. The screens have inventory/shop panels instead of the warm unoccupied selection backdrop.
- A 310,278-byte JPEG of the same screenshot uploaded through the canary Lab was routed to both recognition queues. The isolated node Worker completed and returned the **same three identities**. This tests integration/encoding consistency, **not independent generalization**. The test JPEG’s upload-index entry was removed afterward so it does not displace the user's Last run.
- Isolated canary site `bazaar-node-lab-canary-20261208` used separate synthetic node feedback storage `debug/node-feedback-canary-v1/`. Browser tested Correct, incorrectly entered canonical identity with spaces/Enter, and Not a node. Three immutable events, evaluation revision; **zero synthetic events in the production node-feedback prefix**.
- Live v2.0 Screenshot Lab's source matched GitHub and Browser Rendering showed all three nodes, original **2048×1253** screenshot, three boxes, nine feedback buttons and **Not reviewed** states. Unauthenticated node APIs return 401; the existing access key, standard v6/v6.1 card queues, learning queue, 1,078-item catalogue and 1MB upload cap are intact.

### Known limitations / necessary next experiments

- The classifier currently requires warm open background and centered staggered portrait frames. Other hour-choice layouts, dark effects, nonstandard resolutions and new event appearances may return **unknown**. This is deliberate until more images are labeled.
- The reference catalogue covers only **39 merchants** and two **seed events**; it does not cover the full node universe. Expand independent visual references for events, places, trainers, encounters and special nodes; avoid relying on screenshot crops as independent ground truth.
- The training screenshot and its JPEG re-encoding must **not** be counted as independent evaluation cases. Measure accuracy on new, genuinely different hour-choice screenshots with user-confirmed node identities.
- Node feedback is durable and evaluated but **not yet connected to a node-specific learning loop**; the existing item shadow learner remains item-only.
- Screen state schema is presently `screen_type`, `choices`, `slot`, `bbox`, `art_bbox`, `selectable`, `selected`, `predicted_id`, `ranked_candidates`, `validation_status`, with node-specific annotation records. Integrating wider HUD/day/hour and node consequences into structured downstream reasoning remains next-stage work.

## 2026-12-08 follow-on: human node references

See [Node learning design and validation](./LEARNING.md). Version `node_choice_multi_reference_v1_7_human_bank_scene_guard` reads authenticated node corrections from Screenshot Lab, creates provenance-tagged visual exemplars through the existing isolated node queue, and excludes the source screenshot (and whole-scene dHash near-duplicates) during recognition. The Lab may also create previously unknown canonical node names. As before, the original two event seeds are not independent accuracy evidence; genuinely distinct labeled hour-choice screenshots are necessary to measure generalization.
