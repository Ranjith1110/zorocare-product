# 15 — Production readiness

**Release decision: hold for workloads with real healthcare-related data.** Source-confirmed management and User authorization gaps block rollout independently of the deployment shape. Correct the identity model and database invariants, introduce isolated regression coverage, and verify production controls before release. [Security](08_SECURITY_AND_AUTHENTICATION_AUDIT.md) · [Debt register](16_TECHNICAL_DEBT_REGISTER.md)

| Area | Evidence in this checkout | Readiness requirement |
|---|---|---|
| Build | Frontend tsc plus Vite, backend tsc, Node dist/server.js | Pin supported Node versions and produce immutable artifacts from the lockfiles. |
| Routing and hosting | Client BrowserRouter, no tracked rewrite/reverse-proxy config | Verify HTML fallback on direct navigations, asset caching and TLS at edge. |
| Environment | Repeated public API base, URL-mode DB SSL, dotenv and local DB fallback | Validate env variables at startup. Use trusted TLS and separate runtime roles/secrets per environment. |
| Database rollout | DDL is coupled to startup; activity DDL is lazy | Use ordered migrations, rollout and backout plans, and a DML-only runtime principal. |
| Health and shutdown | GET /health gives timestamp/liveness; idle pool error exits process; no explicit graceful shutdown | Dependency-aware readiness and graceful drain, pool close and deployment behavior in isolated verification. |
| Logging and monitoring | Console errors and a small admin activity feed; no tracked telemetry wiring | Structured redaction, correlation, error rate and DB telemetry, on-call escalation and attributable audit events. |
| Recovery | No tracked backup, restore, retention or disaster recovery procedures | Set recovery targets and regularly validate encrypted restore into isolated infrastructure. |
| Supply chain and CI | Two lockfiles, no tracked CI, failing lint, no test scripts, registry findings | Add reproducible checks with advisory triage and isolated role/DB regression suites. |
| Integrations | Client media providers; no verified payment/notifications/clinical/wearable server integration | Keep sample and real care capabilities explicitly labeled and enforce authorization before integration. |

[API startup](../../server/src/server.ts#L67) · [Database config](../../server/src/config/db.ts#L7) · [Frontend package scripts](../../client/package.json#L6) · [Backend package scripts](../../server/package.json#L10) · [Verification](14_TESTING_BUILD_AND_VERIFICATION.md)

The source mentions Railway in a pool log. There is no tracked deployment manifest, infrastructure as code, container definition, backup procedure or platform-level reverse-proxy configuration. Any externally configured health checks, WAF, TLS, monitoring or backups are unverified. The Express API was not started because its entrypoint executes DDL, and no isolated database was supplied or used.
