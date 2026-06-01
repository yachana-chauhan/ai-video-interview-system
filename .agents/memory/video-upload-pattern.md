---
name: Video upload pattern (MediaRecorder + GCS presigned URL)
description: How video recording and upload work in the interview page — MediaRecorder chunks → presigned PUT → objectPath on interview record
---

**Pattern:** Do not use Uppy for MediaRecorder-based uploads. Use raw XMLHttpRequest for upload progress tracking.

1. Start `MediaRecorder` on the stream when each question begins (timesliced, 1s intervals)
2. Collect chunks into `chunksRef.current`
3. On interview complete, stop recorder, combine all chunks into a single `Blob`
4. `POST /api/storage/uploads/request-url` to get `{ uploadURL, objectPath }`
5. `PUT blob` to `uploadURL` via XMLHttpRequest (for `.upload.onprogress` support)
6. `PATCH /api/interviews/:id` with `{ videoUrl: objectPath }` to persist the path
7. Recruiter detail page serves video at `/api/storage/objects${objectPath}`

**Why raw XHR over fetch:** `fetch` doesn't expose upload progress natively. XHR's `upload.onprogress` is needed for the progress bar UX.

**Preferred MIME:** `video/webm;codecs=vp9` → `video/webm` → `video/mp4` (feature-detected order).
