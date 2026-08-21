# Baseline Evidence

Recorded: 2026-08-21

The broken app was run locally with the backend on `http://localhost:5000` and frontend on `http://localhost:5173`.

| Metric | Baseline observation |
|---|---:|
| API calls observed on initial mount | 2 requests to `/api/products` |
| Products returned | 550 |
| Product card images in DOM | 550 |
| Product action buttons in DOM | 550 |
| Total DOM elements | 6,091 |

The initial viewport visibly showed the full catalog beginning at the first product cards, with no Load More control. The search input was labeled `Search by name... (Slow Search)`, consistent with the intentionally expensive render path in `ProductList.jsx`.

The source-level baseline findings were:

1. `ProductList.jsx` ran a 600-iteration cloning loop directly during every render, then filtered and sorted the full array.
2. `ProductList.jsx` passed `style={{ marginBottom: '0px' }}` inline and `ProductCard.jsx` was not memoized.
3. `ProductsPage.jsx` fetched without an `AbortController` cleanup, so React Strict Mode produced duplicate requests in development.
4. `ProductList.jsx` rendered every returned product immediately.
5. `ProductsPage.jsx` recreated `handleDelete` on every render and used a captured `products` array instead of a functional state update.

The measured values are actual runtime observations from the local broken app. React DevTools Profiler was not available as a programmatic API in the sandbox browser, so the report will distinguish direct browser measurements from profiler-oriented render evidence and will include a repeatable measurement method for reviewers.

## Fixed Runtime Measurements

After applying the fixes and reloading the app, the browser measured:

| Metric | Fixed observation |
|---|---:|
| API resource entries in current development session | 2 entries, because React Strict Mode still starts and immediately aborts the first development-only request before the second completes |
| Successful product result | 550 products |
| Product card images in DOM initially | 20 |
| Product action buttons in DOM initially | 20 |
| Total DOM elements | 263 |
| Visible list text | `Showing 20 of 550 products` |

The duplicate request entry is expected in React 18 development Strict Mode when using a correctly cleaned-up effect: the first request is cancelled during the deliberate remount cycle, and only the second request completes. Production builds execute the mount effect once. The important correctness property is that the first request is aborted and cannot update state after unmount; the request lifecycle is now cancellation-safe.

## Interaction Verification

With the fixed app, entering `Premium Product 5` produced `Showing 20 of 62 products` and kept the DOM bounded to the first page. Activating `Load More` increased the filtered result to `Showing 40 of 62 products`, proving that pagination adds 20 cards incrementally rather than mounting all 550 products at once.
