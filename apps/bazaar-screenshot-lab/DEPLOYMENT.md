# Cloudflare Images JPEG conversion — runtime compatibility safety

**Incident:** 2026-12-09: Screenshot Lab displayed `Cloudflare was unable to convert this JPEG for recognition.` after a Worker source deploy. The bug was not caused by JPEG size or image encoding. The Worker upload metadata omitted `compatibility_date`, causing Cloudflare to set the live date to an empty string and disable `streams_enable_constructors`. The internal Cloudflare Images binding uses `new ReadableStream()` and fails before decoding.

## Operational contract

- Production Lab: `bazaar-screenshot-lab-20261203`, queue and all seven existing bindings unchanged.
- Shadow learner: `bazaar-learning-shadow-v1-20261208`, existing R2 and Images bindings unchanged.
- Both **must** have `compatibility_date: "2023-01-01"` and `compatibility_flags: []` (stream constructors became default on 2022-11-30).
- Every Worker script `PUT` metadata must **explicitly include** this date; preserving the bindings **alone is not sufficient**.
- Build metadata from `build-deployment-metadata.cjs` using the Cloudflare API's current `/settings` response; reuse **every** binding record without printing secrets. This helper refuses missing queue/R2/Images/ACCESS_HASH bindings.
- Updating only `/settings` with a multipart `settings` field set to `{"compatibility_date":"2023-01-01","compatibility_flags":[]}` fixes a deployed Worker without replacing its source or bindings.
- After each deployment, read Cloudflare `/settings` and verify `compatibility_date`, exact bindings, and `GET /api/health` with `image_streams_ready:true`. A health result of `ok:false` indicates the stream prerequisite is not met.

## Proof of root cause and fix

1. The temporary isolated Worker `bazaar-image-transform-probe-20261209` reproduced the exact exception: `To use the new ReadableStream() constructor, enable the streams_enable_constructors compatibility flag.`
2. The same Worker, with `compatibility_date: "2023-01-01"`, converted a **previously valid real user-uploaded JPEG** to an 8,426,376-byte PNG at 2802×1780. No screenshot pixels or private access keys are stored in the public repository.
3. Live Lab and shadow learner runtime metadata were patched to the same date and read back with all original binding names. The card matcher (v6), node matcher (v1.7), existing queues, R2 namespaces, and access credentials were not changed.
4. An exact new private authenticated upload after the fix was **not** performed, because the user's private bearer credential is not available to automation. The verified canary proves the Cloudflare Images converter works again; it does not substitute for a new end-to-end human upload.

## Failure classification

Cloudflare Images `9422` is the free-tier transformation quota, `9516` is image decoding; neither should be confused with the missing stream runtime feature. The Lab now returns more specific messages for these error codes. Temporary diagnostic Workers must be deleted after testing.

**Regression:** `node apps/bazaar-screenshot-lab/test-cloudflare-stream-runtime.cjs` plus the GitHub Actions Item Catalogue workflow.
