# Specification

## Summary
**Goal:** Make attendance marking (Present/Absent) update instantly on a single tap, save reliably in the background without refresh, and keep the deployed app accessible in a non-expiring mode (or clearly explain limitations in-app).

**Planned changes:**
- Update the Attendance page to use optimistic UI: tap Present/Absent immediately updates that student’s state, disables that student’s controls while saving, and rolls back with an English error message if the save fails.
- Refactor Attendance page state management to use React Query caching keyed by (date, className, section), with optimistic cache updates and targeted invalidate/refetch after successful saves.
- Adjust the backend attendance save behavior to be idempotent/overwrite-safe for repeated saves on the same (date, className, section, studentRollNumber), ensuring reads return the latest saved value immediately after success.
- Update deployment configuration to a persistent (non-expiring) mode if supported; otherwise add an English in-app explanation of the limitation and the recommended workaround.

**User-visible outcome:** On the Attendance page, users can mark Present/Absent with one tap and see the change instantly without refreshing; saves complete in the background with safe retry behavior and clear English error handling if something goes wrong, and the app remains accessible without draft expiry where supported (or explains how to keep access).
