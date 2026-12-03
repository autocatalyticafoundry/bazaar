# Bazaar Screenshot Lab — web upload and Cloudflare recognition

**Deployed:** 2026-12-03

**Site:** https://bazaar-screenshot-lab-20261203.allaboutstudios.workers.dev/

This is a standalone, private-access **Cloudflare Worker website**. It is not a simulation and it does not implement recognition on the client. Users choose or drop a PNG screenshot (max 9 MiB). The browser sends the exact original PNG bytes to the Worker over HTTPS. The Worker computes SHA-256, validates PNG header/dimensions, stores the original in the existing Bazaar R2 bucket, and enqueues the existing `fullcatalog_start_v2` job.

The browser polls for full-catalogue 16×16 results and then automatically queues `multiscale_region_v1` jobs in batches of at most 10, with retry protection. Results show per-card bounding boxes, top-three canonical entity candidates, raw similarity scores, and the 32×32 fusion output. Users can download a structured JSON response. **Similarities are not probabilities or confirmed truth.** No assistant-side vision is used.

## Live architecture

- **Source:** `apps/bazaar-screenshot-lab/worker.js`
- **Deployed Worker:** `bazaar-screenshot-lab-20261203` (new independent Worker, does not replace production)
- **Live Worker URL:** https://bazaar-screenshot-lab-20261203.allaboutstudios.workers.dev/
- **Binding `BENCHMARK_R2`:** bucket `bazaar-clean-benchmark`
- **Binding `REGION_QUEUE`:** `bazaar-region-rank-v1-20261024`
- **Binding `ACCESS_HASH`:** SHA-256 hash of a high-entropy private access key, *not* the plaintext key
- **Queue consumer:** existing `bazaar-whole-screen-fingerprint-proof-20261009` Worker
- **Production:** unchanged
- **Credential:** never commit plaintext access key or a ready-to-use private key URL in a public repository. Treat a private URL fragment `#key=<key>` as a password.

The Worker serves the web UI on `GET /` and a public non-sensitive health check on `GET /api/health`. All other APIs demand an `Authorization: Bearer <key>` header matching `ACCESS_HASH`.

## API

- `POST /api/upload` (PNG body, `Content-Type: image/png`): validates and stores original bytes at `perception/inputs/<sha>.png` and queues `fullcatalog_start_v2`. Returns SHA, dimensions, bytes and queued/existing state.
- `GET /api/status?sha=<64-char SHA-256>`: reads existing R2 artifacts and returns `phase`, region counts, 16px ranking, 32px ranking and fusion top-three candidate IDs plus similarity scores. Does not enqueue messages.
- `POST /api/multiscale` (`{"sha256":"..."}`): queues missing `multiscale_region_v1` jobs using the existing queue; suppresses repeat dispatch within 45 seconds.
- `GET /api/health` (no auth): returns backend binding availability only.

Artifacts are read from:
- `debug/region-hypotheses-v1/<sha>/regions.json`
- `debug/region-fullcatalog-convolution-v1/<sha>/{result.json,region-NN.json,workflow-latest.json}`
- `debug/region-multiscale-diagnostic-v1/<sha>/region-NN.json`

## Security and controls

- TLS `workers.dev` access, with a random 256-bit key verified against a SHA-256 binding.
- The access key can be embedded in a browser URL fragment, which is not sent to the server as part of the navigation URL. The page stores it only in browser sessionStorage and sends it as a bearer header on authorized API requests.
- No cross-origin API support; browser calls same-origin APIs only. Security headers set CSP, anti-framing, no-sniff and no-referrer.
- Content size limit 9 MiB; PNG header and image dimension check; no public image browse endpoint.
- Worker backend configuration and user images are not committed to public GitHub.
- A host page is public; processing and stored results remain access-key protected.
- **Rotate the private key** by changing the SHA-256 `ACCESS_HASH` binding with a fresh random token; do not place the raw key in Worker source.
- Quotas remain governed by the existing account's Workers, R2 and Queues plan.

## Verified deployment evidence (2026-12-03)

1. Cloudflare Worker script upload returned success; code deployed without API validation errors.
2. Script settings readback showed all 3 required bindings: `ACCESS_HASH`, `BENCHMARK_R2`, `REGION_QUEUE`.
3. Cloudflare reported `workers.dev` enabled on this Worker.
4. Cloudflare Browser Rendering successfully fetched the deployed site; the screenshot upload control was present and the page's JavaScript executed.
5. `/api/health` returned `{"ok":true,"service":"bazaar-screenshot-lab","version":"1.0","recognition":"cloudflare_queue","upload_auth_required":true,"has_bindings":true}`.
6. `/api/status` without credentials returned the expected private-access error.

**Testing limitation:** A complete fresh PNG submission through the *website's authenticated browser form* has not yet been independently verified. The underlying R2 + queue + 16px/32px pipeline was previously verified end-to-end on November 21 and preserved in `eval/runs/2026-11-13-817608fc-fullcatalog-16vs32.json`. Do not conflate these two test scopes.

## Development guidance

Do not introduce manual file conversion, per-image handcrafted bounding boxes, client-side recognition or paid inference services. Prefer reusing the existing pipeline, retaining independent localization/ranking artifacts and measuring false positives on HUD regions. Follow `AGENTS.md` and `docs/operations/SESSION_START.md` for the project-wide contract.
