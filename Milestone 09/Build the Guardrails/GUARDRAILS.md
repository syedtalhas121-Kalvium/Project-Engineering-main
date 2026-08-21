# JobScan AI — Production Guardrails

## Guardrail 1 — Input Length Validation

**What was added:** `src/controllers/analyzeController.js` now rejects missing or blank text with HTTP 400 and `{ "error": "input_required", "message": "Job description text is required." }`. Before any AI service call, it rejects text longer than 3,000 characters with HTTP 400 and the exact shape `{ "error": "input_too_long", "limit": 3000, "received": N }`. Because the controller returns immediately, the AI service is never called for invalid input and no `[AI_USAGE]` log is emitted.

**What it protects against:** Unbounded request sizes that increase token usage and cost, exceed the model context window, or allow paste-spam and automated cost attacks.

**Production incident it prevents:** A user script pastes a 50,000-character recruitment portal into the analyser repeatedly, causing expensive LLM calls until the service exceeds its budget or provider context limit.

## Guardrail 2 — Request Timeout

**What was added:** `src/services/aiService.js` creates an `AbortController` before starting the request, schedules a 15,000 ms timer that calls `controller.abort()`, passes `controller.signal` to `fetch`, and clears the timer on both success and error paths. An `AbortError` produces an `[AI_TIMEOUT]` log and the standard fallback response `{ "success": false, "fallback": true, "message": "Analysis unavailable. Please try again shortly." }`.

**What it protects against:** Slow or stalled LLM providers holding HTTP connections open indefinitely and consuming server capacity while users retry the same request.

**Production incident it prevents:** A provider slowdown leaves multiple analysis requests hanging long enough to exhaust the server's available connections and make the application appear offline.

## Guardrail 3 — LLM Failure Handling

**What was added:** The complete fetch, response parsing, response validation, and content processing path is wrapped in `try/catch`. Network failures, non-success provider responses, malformed JSON, missing completion data, and other errors are logged as `[AI_ERROR]` with timestamp, user ID, and error message; timeout errors are logged as `[AI_TIMEOUT]`. Every caught failure returns the safe fallback object, and `src/controllers/analyzeController.js` maps that fallback to HTTP 503. The process remains available for subsequent requests, including `GET /health`.

**What it protects against:** Uncaught exceptions such as reading `data.choices[0].message.content` from an OpenRouter error object, which previously could terminate the Node.js process during outages, quota errors, invalid credentials, or malformed responses.

**Production incident it prevents:** At 2 AM an OpenRouter 500 response lacks `choices`, a `TypeError` crashes the server, and all users receive connection failures until an engineer restarts the process.
