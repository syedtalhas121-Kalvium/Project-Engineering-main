# WeatherDash Deployment Log

## 1. What Failed?

### Error 1: Node Version Mismatch

The deployment exercise intentionally uses `Array.prototype.toSorted()` in `src/routes/weather.js`. The method is supported by Node.js 20 and later. When the application runs under an older Node runtime, the sorted forecast request fails with:

```text
TypeError: mockForecast.toSorted is not a function
```

The failure is an environment-asymmetry problem: local development uses a modern Node runtime, while the CI workflow and Render configuration did not explicitly select the same runtime.

### Error 2: Missing Health Check

The application did not expose the `/health` route required by the Render deployment configuration. A platform probe sent to that path therefore received a `404 Not Found` response, so the service could not be positively verified as ready to receive traffic.

## 2. Root Cause Analysis

| Issue | Why it fails |
|---|---|
| **Node.js feature support** | `toSorted()` is intentionally retained in the weather route, but the original project did not declare a Node engine requirement. CI was configured for Node 18, and Render had no explicit Node version, so those environments could execute the route without the required runtime support. |
| **Missing health check** | The server had no dedicated, dependency-free readiness endpoint. Without a route that reliably returns HTTP 200, Render cannot confirm that the process has booted successfully before routing traffic to it. |

## 3. Fixes Applied

### Fix 1 — Environment Configuration

The local project now declares the required runtime in `package.json`:

```json
"engines": {
  "node": ">=20.0.0"
}
```

The challenge-specific GitHub Actions workflow now uses `actions/setup-node@v4` with `node-version: "20"`. The workflow installs dependencies with `npm ci` and runs the project test suite from the challenge directory.

The Render Blueprint now sets the production environment variable:

```yaml
- key: NODE_VERSION
  value: "20"
```

Together, these settings synchronize the runtime requirement across the project manifest, CI, and production hosting configuration.

### Fix 2 — Health Check Implementation

The Express server now exposes an isolated `GET /health` endpoint before the global error handler:

```javascript
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});
```

The route does not access a database or external service. Render is configured to query it with:

```yaml
healthCheckPath: /health
```

An automated test also verifies the route’s HTTP 200 status, `ok` response status, and ISO timestamp.

## 4. Verification

The following checks are required for the final submission and are recorded as evidence during implementation:

| Check | Expected result | Evidence status |
|---|---|---|
| Node engine declaration | `package.json` contains `node: ">=20.0.0"` | Completed in source |
| CI runtime | Workflow provisions Node 20 | Completed in workflow |
| Render runtime | Blueprint sets `NODE_VERSION` to `20` | Completed in source |
| Health endpoint | `GET /health` returns HTTP 200 and JSON status `ok` | Covered by automated test |
| Render probe | Blueprint sets `healthCheckPath: /health` | Completed in source |
| Forecast behavior | `GET /api/weather/forecast?sort=temp` returns Thursday first | Covered by automated test |
| GitHub Actions | Workflow completes successfully on Node 20 | To be confirmed after the pull request is pushed |
| Render dashboard | Service reports Healthy | To be confirmed after deployment from the public repository |

## 5. Key Takeaways

First, runtime-dependent JavaScript features must be paired with explicit version constraints. Declaring the engine in `package.json`, selecting the same Node version in CI, and setting the production runtime removes ambiguity between development, testing, and hosting environments.

Second, a health check should be lightweight and independent of downstream systems. Render can then distinguish a process that has successfully started from an application whose business dependencies are temporarily unavailable, which supports safer deployment and traffic-routing decisions.
