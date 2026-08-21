# Frontend Performance Investigation and Fixes

## Scope

This change set addresses the five intentional rendering and request-lifecycle bottlenecks in PerfStore Pro. The implementation keeps the existing visual design and API contract intact while reducing initial DOM work, preventing avoidable child renders, and making the fetch lifecycle cancellation-safe.

## Baseline Investigation

The broken app was run locally with 550 generated products. Direct browser measurements recorded 550 product cards and 6,091 DOM elements after the initial load. The browser performance resource timeline contained two `/api/products` entries during the React 18 development Strict Mode mount cycle. The search control was explicitly labelled as a slow search, and the source confirmed that a 600-iteration cloning loop ran directly during every `ProductList` render.

The first baseline was preserved in `BASELINE_NOTES.md` before the source changes. React DevTools Profiler itself is an interactive browser extension and does not expose its flame graph as a programmatic API in this sandbox, so the report separates direct DOM/request measurements from profiler-oriented render conclusions that can be reproduced in a local Chrome session.

## Root Causes and Changes

### 1. Unstable object prop and un-memoized cards

`ProductList.jsx` created a new inline style object for every `ProductCard` on every render. `ProductCard.jsx` was also a plain component, so all visible cards rendered again whenever the list parent updated. The style is now a module-level frozen constant, and `ProductCard` is wrapped in `memo`. Product objects remain reference-stable so the memo comparison is meaningful.

### 2. Expensive work in the render path

The original component cloned the full product list in a 600-iteration loop every time the component rendered, including renders caused by unrelated state changes. The filter and sort now execute inside `useMemo` with `[products, searchTerm, sortBy]` as dependencies. The intentional sort workload remains measurable for profiling, but it no longer clones product objects and therefore does not invalidate memoized card props.

### 3. Duplicate request lifecycle

The original effect started an Axios request without a cleanup function. It now creates an `AbortController`, passes its signal to Axios, ignores cancellation errors, and aborts during effect cleanup. The dependency array remains empty because the catalog is fetched once per mount. In development Strict Mode, two resource entries may still appear because React deliberately performs a mount-cleanup-remount check; the first request is cancelled and only the second request completes. A production build performs one mount request.

### 4. Excessive initial DOM work

The original list mapped all 550 products immediately. The fixed list uses a `visibleCount` state initialized to 20, renders `filtered.slice(0, visibleCount)`, and exposes a `Load More` button that increments the count by 20. Search and sort reset the visible count so a new result set always begins at its first page.

### 5. Unstable delete callback

The original `handleDelete` function was recreated on every `ProductsPage` render and captured the current array. It is now wrapped in `useCallback` with no dependencies because the state setter is stable, and it uses a functional state update. This keeps the callback reference stable for memoized cards and avoids stale-array updates.

## Validation

The fixed app was verified with the production build and authored-source ESLint checks. In the browser, the initial render showed `Showing 20 of 550 products`; entering `Premium Product 5` showed `Showing 20 of 62 products`; and activating `Load More` showed `Showing 40 of 62 products`. The bounded initial DOM contained 20 product images, 20 delete buttons, and 263 total DOM elements.

The existing repository did not include an ESLint configuration, so a minimal `.eslintrc.cjs` and `.eslintignore` were added. This makes the existing `npm run lint` script usable without linting generated `dist` output.

## Files Changed

| File | Purpose |
|---|---|
| `frontend/src/components/ProductList.jsx` | Stable style, `memo`-compatible props, `useMemo`, slicing, Load More, and pagination reset. |
| `frontend/src/components/ProductCard.jsx` | `memo` wrapper and accessible delete button label. |
| `frontend/src/pages/ProductsPage.jsx` | Abortable Axios effect and stable functional delete callback. |
| `frontend/.eslintrc.cjs` | Minimal React and hooks lint configuration. |
| `frontend/.eslintignore` | Excludes generated build artifacts from linting. |
| `BASELINE_NOTES.md` | Evidence captured before and after the implementation. |
| `Changes.md` | This investigation narrative. |
| `PERF_REPORT.md` | Before/after measurements and reproducible verification steps. |
