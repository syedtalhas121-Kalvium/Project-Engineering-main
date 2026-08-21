# Change Log & Performance Metrics

This log records the measured delta for each optimization in the supplied 200-mission SQLite dataset. The full evidence and reproducibility notes are in [`FINAL_REPORT.md`](./FINAL_REPORT.md).

| Change | Before | After | Evidence |
|---|---:|---:|---|
| N+1 query removal | 401 queries/request | 1 query/request | Backend log |
| Pagination | 200 records/request | 20 records by default | `meta.totalPages = 10` |
| Payload trimming | 2,267,474 raw bytes | 1,933 identity bytes for 20 records | `curl` |
| Gzip compression | Not enabled | 551-byte gzip wire payload | `curl -H 'Accept-Encoding: gzip'` |
| Initial DOM | 200 cards | 12 `.mission-card` nodes | Browser DOM inspection |
| Browser navigation timing | 240.1 ms | 81.7 ms | Performance API |
| Load test | Not applicable | 50 requests, 0 failures, p95 4 ms | Artillery |

## Implementation Notes

The backend now uses the included SQLite database, one parameterized selected-field query with pagination metadata, and Express compression. The frontend uses a stable module-level style object, `React.memo`, `useMemo` for search and sort, a single cancellable fetch effect, client-side slicing with Load More, and a `useCallback` delete handler with a functional state update.

React DevTools Profiler commit duration could not be captured through the available sandbox inspection interface. It is intentionally identified as a manual follow-up measurement in the final report rather than replaced with an unsupported estimate.
