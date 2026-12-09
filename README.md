# Bazaar

## New: v2.0 hour-choice node recognition (December 8, 2026)

Screenshot Lab now recognizes **three selectable nodes** on a new-hour choice screen using an independent Cloudflare Worker/queue, while keeping existing card recognition and item learning unchanged. First fixture (Kina / A Strange Mushroom / Security Center) yields all three identities, with 2 ordinary screens rejected. The event references are currently seeded from this same screenshot, so this is a smoke test, not independent event accuracy. [Node recognizer/runbook](apps/bazaar-node-choices/README.md) · [Real regression results](eval/runs/2026-12-08-hour-choice-nodes-v1-regression.json). [Review the original three-choice screenshot](https://bazaar-screenshot-lab-20261203.allaboutstudios.workers.dev/?node_sha=ce89509ba16f96873c4f898a64d87e7a7df1b054d96328d5bb0530b84d5542e8).

## Current recognition and automatic feedback learning — 2026-12-08

[Screenshot Lab](https://bazaar-screenshot-lab-20261203.allaboutstudios.workers.dev/) **v1.9** still runs the proven **v6 full-board matcher**, v6.1 isolated single-card-crop fallback, 1,078-item reference catalogue, and 1MB JPEG limit. A new **server-side shadow learning loop** automatically turns saved card feedback into versioned visual exemplars and leave-one-screenshot-out evaluations, via queue `bazaar-feedback-learning-shadow-v1-20261208` and Worker `bazaar-learning-shadow-v1-20261208`. The first experiment used 31 real user-reviewed cards: existing v6 29/31, naive nearest-image 8/31, exploratory gated shadow 31/31, and an independent 10-card gold fixture unchanged at 10/10. **No learned predictions have been enabled in production**; the gate was selected on a tiny possibly duplicate sample. [Implementation and safety](apps/bazaar-learning-shadow/README.md) · [Experiment results](eval/runs/2026-12-08-feedback-learning-shadow-v1.json).

## Current vision release: v1.4 crop-aware convolution

**CURRENT 2026-12-04: Screenshot Lab v1.4 -> queue `bazaar-coarse-match-v6-20261204` -> Worker `bazaar-recognition-coarse-v6-20261204`.** Output prefixes: `debug/region-hypotheses-coarse-v6/`, `debug/region-fullcatalog-coarse-v6/`, `debug/region-multiscale-coarse-v6/`. The website URL remains https://bazaar-screenshot-lab-20261203.allaboutstudios.workers.dev/. Its strict <=1,000,000-byte JPEG upload rule, access key, bright cyan/gold rectangles, repaired 1,078-item reference corpus, and v4 card-region localizer are preserved. V6 adds 4x4 center/left/right cover reference comparisons *before* the shortlist, alongside the existing full-art reference. It selects up to 36 best cover-aware and 12 protected full-art references (fill to 48), then uses unchanged 16x16 Gaussian/PDE and 32x32 fusion.

**Test evidence:** [v6 benchmark](eval/runs/2026-12-04-cover-aware-v6-regression.json): synthetic known-art cover recovery 108/108 vs old 104/108, 105/108, 104/108; all 60/60 saved region 16px and 32px passes; user-confirmed ten-card fixture 10/10 correct at 16px and 32px fusion, unchanged; frame boxes unchanged. Nine *unverified* top-1 fusion guesses changed on other 50 regions. These are not proven accuracy improvements. [Patch](src/recognition/coarse-cover-aware-v6.js); exact deployed full v6 Worker source archived in Cloudflare R2 at `debug/worker-sources/bazaar-recognition-coarse-v6-20261204/worker.js` (419,126 bytes, SHA-256 `a1162604b7891888200a5716f623b087f465b7db065719381cde1d00cc2aa94c`). V5 remains available for rollback; don't silently revert to it.

**Chat attachment path:** the historical queue `bazaar-region-rank-v1-20261024` may assemble upload chunks with `experimental_assemble_uploaded_png_v1` ONLY; once exact PNG is in R2, submit recognition and 32px jobs to the **v6** queue, not the old assembler or historical v5 queue. Current next task: collect labeled actual screenshot identities and measure accuracy, then improve target-art normalization for enchantments, overlays and JPEG compression.

## Current 2026-12-04 screenshot recognition: repaired references

The [Bazaar Screenshot Lab](https://bazaar-screenshot-lab-20261203.allaboutstudios.workers.dev/) is now **v1.3**, using **1,078 native-source playable-item references**, up from 1,052. The first-pass v4 card detector and convolution/PDE identity matcher remain; a corrected reference corpus restores 26 missing AVIF item artworks and fixes alpha compositing for 15 32px reference variants. See [reference repair evidence](apps/bazaar-reference-audit/README.md). The previous v4 routing described below is historical.

## Current vision pipeline — v4 canary, December 3

The Screenshot Lab site is now **v1.2**, using a separately deployed **v4 frame localizer** with the existing 16×16/32×32 convolution matcher (1,483 canonical reference artworks). The prior October 25 localizer omitted two repeated three-slot-wide frames in the December user upload. The revised pipeline produced **11 regions instead of nine**, with both scoring passes complete, while preserving the earlier 14-region control. See the [forensic report](apps/bazaar-recognition-canary/README.md) and [11-region JSON](eval/runs/2026-12-03-1aab8915-canary-v4-11-region.json). Open **Last run** on the site to review the previous upload without sending it again. These remain unconfirmed candidate identities, not ground-truth accuracy.

## Screenshot upload website — deployed 2026-12-03

**Open [Bazaar Screenshot Lab](https://bazaar-screenshot-lab-20261203.allaboutstudios.workers.dev/)** to import a screenshot of any browser-supported image type, including source files larger than 9 MB. The browser converts each image to JPEG and only uploads the result if it is **1,000,000 bytes or smaller**. The isolated Cloudflare upload Worker restores PNG pixels for the existing recognition pipeline, then queues and displays full-catalogue and 32px diagnostics. Uploads and recognition results require the private access key (kept out of GitHub). See [website source and operating guide](apps/bazaar-screenshot-lab/README.md).

## Every session starts with execution, not setup

**Read [AGENTS.md](AGENTS.md), then the [mandatory session-start procedure](docs/operations/SESSION_START.md).** The Cloudflare screenshot pipeline and chat-attachment transfer were independently verified live (read-only preflight on November 30, 2026; end-to-end 14-region screenshot test on November 21). When a new screenshot arrives, run it through the real Cloudflare matcher. When no screenshot arrives, continue a measurable experiment or test from the latest preserved fixture. Do not ask the user to rediscover established upload and recognition capabilities.

The authoritative [startup manifest](cloudflare/project-status/session-start.json) and [latest project status](cloudflare/project-status/latest.json) are mirrored into Cloudflare R2. The [14-region regression fixture](eval/runs/2026-11-13-817608fc-fullcatalog-16vs32.json) is committed to main; names are model candidates, not human-confirmed gold.

Canonical GitHub backup for the Bazaar screenshot-understanding project.

## Goal

Convert arbitrary *The Bazaar* in-game screenshots into trustworthy structured game state:

```
pixels -> localized/recognized game objects -> canonical identities -> structured game data + visible instance state
```

## Cloudflare backup

The `cloudflare/` directory contains a point-in-time backup of the Bazaar Cloudflare estate captured on 2026-10-23.

It includes:

- source/content snapshots for 64 Bazaar Workers, including the production and current proof Workers
- Worker settings, deployments, schedules, workers.dev state, and secret binding names
- configuration and consumer topology for 59 Bazaar Queues
- exact R2 object inventories for both Bazaar buckets
- current project-status and handoff artifacts

The Cloudflare snapshot was created in commit `f89ae079b3a1e003a37c94cf1a063ed3fd1b44c6`.

## R2 data policy

At snapshot time the two Bazaar R2 buckets contained 18,574 objects totaling about 2.33 GB. Those binary object bytes are not duplicated into normal Git history. Instead, `cloudflare/r2/` contains exact inventories including object key, size, etag, timestamps, and bucket metadata.

## Secrets

Secret values and binding values are intentionally excluded or redacted. One old experimental Worker contained a hard-coded token literal; the GitHub backup records that redaction rather than publishing the credential.

## Current project state

See `cloudflare/project-status/latest.json`.

## Required screenshot execution procedure (verified 2026-11-21)

**Read [AGENTS.md](AGENTS.md) first.** The [verified chat-to-Cloudflare runbook](docs/ingestion/2026-11-21-chat-to-cloudflare-transfer.md) documents the successful original-byte transfer and complete server-side recognition workflow. A failed direct network request does not establish that screenshot intake is unavailable. The R2 mirror is `debug/project-status/screenshot-intake-runbook.md` in the verified Bazaar benchmark bucket. See the [completed 14-region test](https://github.com/autocatalyticafoundry/bazaar/blob/main/eval/runs/2026-11-13-817608fc-fullcatalog-16vs32.json) for execution evidence.
