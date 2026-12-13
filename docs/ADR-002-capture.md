# Sprint 2 — capture and private storage

Apply migrations in order. Set the storage service global limit to at least 100 MB. The private everfolio bucket also caps individual objects at 100,000,000 bytes. Family quota defaults to 1,000,000,000 bytes. Reserve under a family row lock before upload. A reservation lasts one hour. Failed finalization releases quota. Reusing the same request IDs reconciles a lost response within the open form. TUS uses 6 MiB chunks. Retry reads the acknowledged offset. Native SecureStore holds one current transfer per family and user while the cache file survives. Web retry requires the open form. Unstarted files are not persisted. Expired reservations restart with a fresh path.

Dates are nullable ISO strings with year, month or day precision. Drafts are creator-only while membership is active. Published records are family-visible. The worker verifies file size, libmagic MIME and ClamAV results before download. Original downloads use 60-second signed URLs. Do not log these URLs.

## Staging checklist

- Use a dedicated test project with synthetic data. Verify Storage insert metadata and RLS against the live API. PGlite simulates storage tables only.
- On an isolated worker with up-to-date file/libmagic and ClamAV signatures, inject SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY only into the worker environment. Schedule node scripts/scan.mjs without overlapping runs. Check exit status. Each run processes up to 20 pending objects. Scanner errors leave files quarantined. Verify detected MIME on representative HEIC and Office samples.
- Test iOS and Android photo, video, PDF, DOCX and PPTX selection, retries after connectivity loss, concurrent reservations near quota, revocation and signed downloads. Verify native file handle reads on the largest supported video.
- Before pilot, implement durable multi-file queues, orphan cleanup for abandoned reservations and failed deletes, and thumbnail generation. Verify cache cleanup on shared devices.

The scan workflow is opt-in. Enable only on a reviewed main branch after approving the runner for private data. Set repository secrets SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY and variable EVERFOLIO_SCAN_ENABLED=true. Each batch runs on a fresh runner. No credentials are used by pull request tests.
