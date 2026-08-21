# Performance Fix Report: PerfStore Pro

## Measurement Context

The application was measured locally on 2026-08-21 with the backend generating 550 products. The baseline measurements were captured before editing source files and are preserved in `BASELINE_NOTES.md`. The fixed measurements were captured after the implementation and production-build verification.

React DevTools Profiler is an interactive extension and its commit-duration flame graph was not exposed through the sandbox browser API. Accordingly, values labelled **direct** are runtime measurements from the browser, while values labelled **behavioral** are verified from the rendered UI and source-level profiler signatures. No profiler duration has been fabricated.

## Results Table

| Metric | Before: broken app | After: fixed app | Evidence type |
|---|---:|---:|---|
| Product cards in initial DOM | 550 | 20 | Direct browser count |
| Product action buttons in initial DOM | 550 | 20 | Direct browser count |
| Total DOM elements | 6,091 | 263 | Direct browser count |
| Products returned from API | 550 | 550 | Direct browser/runtime text |
| API request lifecycle in React Strict Mode development | 2 requests, neither cancelled | 2 resource entries; first cancelled, one completed | Source plus browser resource timeline |
| API requests in production mount | 2 completed requests | 1 completed request | Effect lifecycle behavior |
| Cards affected by a parent-only re-render | 550+ | Stable cards skipped by `memo` | Behavioral/source verification |
| Search result after `Premium Product 5` | Full 550-card DOM | 20 of 62 cards initially | Direct browser UI verification |
| Load More increment | Not available | 20 cards per click | Direct browser UI verification |
| Production build | Not validated | Passes (`vite build`) | Build command |
| Authored-source lint | Missing configuration | Passes (`npm run lint`) | Lint command |

The fixed initial render therefore reduced the card DOM by **96.4%**, from 550 to 20, and reduced the measured total DOM footprint by **95.7%**, from 6,091 to 263.

## Baseline Profiler Signatures

The broken source has five identifiable profiler signatures. Every keystroke re-renders the parent and recreates the inline `style` object, so every `ProductCard` receives a changed object prop. The expensive 600-iteration cloning loop runs in the component body on every render. The fetch effect has no cancellation cleanup. The list maps all 550 products into the DOM, and `handleDelete` is recreated on every `ProductsPage` render.

## Fixes Applied

1. **Stable props and memoized cards:** the inline style is now the module-level `CARD_STYLE` constant, and `ProductCard` is wrapped in `memo`.
2. **Memoized filter and sort:** the expensive computation is inside `useMemo` with `[products, searchTerm, sortBy]` dependencies. Product object references are preserved so memoized cards can skip unchanged items.
3. **Abortable fetch:** the Axios request receives an `AbortController` signal, and cleanup calls `abort()`. Cancellation errors are ignored while real errors are still shown.
4. **Client-side slicing:** the component renders `filtered.slice(0, visibleCount)` with a page size of 20 and a `Load More` control.
5. **Stable delete callback:** `handleDelete` uses `useCallback([])` and a functional state update.

## Reproduce the Measurements

Start the backend with `cd backend && npm install && npm run dev`, then start the frontend with `cd frontend && npm install && npm run dev`. Open the Products page. Before the fixes, count product cards and DOM elements in DevTools, inspect `/api/products` requests in Network, and record a search interaction in React DevTools Profiler. After the fixes, reload and confirm `Showing 20 of 550 products`, count 20 product images and 20 remove buttons, enter `Premium Product 5`, and activate `Load More` to confirm the page grows from 20 to 40 cards.

For the production request check, run `npm run build` and serve the generated `dist` directory with a static server. A production mount should complete one `/api/products` request. In development Strict Mode, two resource entries can be observed because the first effect is intentionally mounted, cleaned up, and remounted; the cleanup now aborts the first in-flight request instead of allowing two responses to update state.

## Engineering Conclusion

The five fixes work together rather than as isolated micro-optimizations. `useMemo` avoids repeating expensive data work during unrelated renders, stable references allow `memo` to skip unchanged cards, `useCallback` prevents the delete handler from invalidating those memo boundaries, the abort cleanup prevents stale network work, and slicing keeps the browser's initial layout and paint bounded. The result is a catalog that remains responsive while still retaining all 550 products in client state.
