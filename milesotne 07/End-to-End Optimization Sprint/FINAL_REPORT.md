# End-to-End Optimization Sprint: Final Report

## Baseline Summary

The measurements below were collected on **21 August 2026** in the supplied repository archive, using the included 200-mission SQLite database and local Node/Express and Vite development servers. The endpoint was measured with `curl`; Prisma query counts were confirmed from the backend log; the initial DOM count was read from the browser; and the browser navigation timings were collected from the Performance API. React DevTools Profiler commit duration was not exposed by the sandbox inspection interface, so that metric is explicitly marked as unavailable rather than estimated.

The archive contained a reproducibility issue: `backend/prisma/dev.db` was SQLite, while the starter `schema.prisma` declared PostgreSQL and required an absent `DATABASE_URL`. Before taking the application baseline, the datasource was corrected to `provider = "sqlite"` with `url = "file:./dev.db"`. No application performance code was changed for that setup correction.

## Before and After Metrics

| Metric | Broken baseline | Optimized result | Change |
|---|---:|---:|---:|
| `GET /api/missions` response time | 189.902 ms | 18.955 ms for `page=1&limit=20` | 90.02% reduction |
| Raw JSON payload | 2,267,474 bytes | 1,933 bytes for 20 records | 99.91% reduction |
| Gzip wire payload | Not enabled | 551 bytes for the same page | 99.98% reduction versus baseline raw payload |
| Database queries per request | 401 | 1 | 99.75% reduction |
| Missions returned on the initial API request | 200 full records with logs, crew, and descriptions | 20 records by default, with pagination metadata | Paginated |
| Initial mission-card DOM nodes | 200 `.card` nodes | 12 `.mission-card` nodes | 94.00% reduction |
| Browser navigation timing | 240.1 ms | 81.7 ms | 65.97% reduction |
| React Profiler first commit | Not captured through the available inspection interface | Not captured through the available inspection interface | Manual DevTools capture required |

The optimized response was validated as HTTP 200 and returned the expected `{ data, meta }` structure. For `page=1&limit=20`, `meta.total` was 200, `meta.totalPages` was 10, and the data records contained only `id`, `name`, `launchDate`, and `rocket`. A second request to page 2 returned 20 records beginning with mission ID 380.

## Fixes Applied

### 1. N+1 query elimination

The loop that fetched crew and logs separately for every mission was removed. The endpoint now executes one parameterized SQL query against the list view, returning only the required mission columns and a window count for pagination metadata. The server log confirms one database query per request instead of 401.

### 2. Pagination with metadata

The endpoint now accepts `page` and `limit` parameters, applies `LIMIT` and `OFFSET`, caps an explicitly requested limit at 200, and returns `total`, `page`, `limit`, `totalPages`, `hasNextPage`, and `hasPrevPage`. The default response is 20 missions rather than the full dataset.

### 3. Payload trimming

The list endpoint no longer returns the large `description` field or the `crew` and `logs` relations. The list view needs only `id`, `name`, `launchDate`, and `rocket`, which reduced the identity-encoded response from 2,267,474 bytes to 1,933 bytes for a 20-record page.

### 4. Gzip compression

Express now registers `compression()` before the CORS and JSON middleware. With `Accept-Encoding: gzip`, the same 1,933-byte JSON page transferred as a 551-byte wire payload.

### 5. Stable style prop and memoized card

The inline style object was moved to the module-level `CARD_STYLE` constant. `MissionCard` remains wrapped in `React.memo`, and its root element now uses the explicit `mission-card` class used for DOM verification. This prevents object-identity churn from defeating memoization.

### 6. Memoized search computation

Filtering and date sorting now run inside `useMemo` with the precise dependency list `[missions, searchTerm]`. The artificial 500,000-iteration render penalty was removed, so typing updates the input without rerunning unrelated work.

### 7. Single fetch with cancellation

The missions page effect now has an empty dependency array and creates an `AbortController`. Its signal is passed to Axios, and the cleanup function aborts the request on unmount. The response parser handles the new paginated `{ data, meta }` envelope.

### 8. Incremental DOM rendering

The client stores the full 200-item list for local search but renders only the first 12 cards. The Load More control increases the visible count by 12. Browser verification showed 12 cards initially; one click increased the count to 24 and changed the remaining count from 188 to 176.

### 9. Stable delete callback

`handleDelete` now uses `useCallback` and a functional `setMissions` update. The callback therefore remains referentially stable and does not close over a stale missions snapshot.

## Load Test Results

The required `load-test.yml` targets `/api/missions?page=1&limit=20` at five requests per second for ten seconds. Artillery completed 50 requests with no failures and no non-200 responses.

| Load-test metric | Result |
|---|---:|
| Requests | 50 |
| Successful HTTP 200 responses | 50 |
| Failed virtual users | 0 |
| Request rate | 5 requests/second |
| Median response time | 3 ms |
| Mean response time | 2.7 ms |
| p95 response time | 4 ms |
| p99 response time | 4 ms |

The results are local SQLite development measurements, not production capacity claims. A production deployment should repeat the same test against its hosted database and network path.

## Verification Commands

From the challenge directory, install dependencies with `npm install` in both `backend` and `frontend`. Start the API with `npm start` from `backend` and the Vite app with `npm run dev` from `frontend`. The endpoint can then be verified with:

```bash
curl --compressed -H 'Accept-Encoding: gzip' \
  'http://localhost:3001/api/missions?page=1&limit=20'
```

The frontend production build was also verified with `npm run build`, and the backend entrypoint passed `node --check src/index.js`.

## Deployment URL

The application was verified locally at `http://localhost:3000` with the API at `http://localhost:3001`. No persistent Render, Railway, or Vercel deployment credential was available in the supplied materials, so this report does not claim a hosted deployment that was not actually created.

## Submission Links

The completed public repository is [Project-Engineering-main](https://github.com/syedtalhas121-Kalvium/Project-Engineering-main). The pull request is [#2 — perf: end-to-end optimisation sprint (9 fixes)](https://github.com/syedtalhas121-Kalvium/Project-Engineering-main/pull/2). The captioned demo video is available on Google Drive at [Mission Control Optimization Sprint Demo](https://drive.google.com/file/d/1SsTzAi9KjcxR6uGW_Cf7RxEg-3fXa3hE/view?usp=drivesdk); its permission is set to **Anyone with the link — Viewer**.

## Conclusion

The dominant cost in the starter was systemic rather than isolated: one request performed 401 sequential database queries, transferred 2.27 MB, and mounted 200 card trees. The optimized path performs one selected and paginated database query, compresses the response, memoizes expensive client work, and mounts only 12 cards initially. The measured endpoint latency, payload size, query count, and initial DOM size all improved materially; the only unreported target metric is the React Profiler commit duration, which should be captured manually in React DevTools for a complete profiler-specific before/after record.

## References

[1]: https://www.prisma.io/docs/orm/prisma-client/queries/select-fields "Prisma Client select fields"

[2]: https://expressjs.com/en/resources/middleware/compression.html "Express compression middleware"

[3]: https://react.dev/reference/react/useMemo "React useMemo reference"

[4]: https://react.dev/reference/react/useCallback "React useCallback reference"

[5]: https://developer.mozilla.org/en-US/docs/Web/API/AbortController "MDN AbortController reference"
