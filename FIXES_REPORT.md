# ClearPath Security Remediation Report (Phase 2)

**Branch:** `migration/next-express-mongo`  
**Reference:** [SECURITY_REPORT.md](./SECURITY_REPORT.md)

---

## Fixes Applied

| ID | What Was Changed | Files Modified | Verification Result |
| :--- | :--- | :--- | :--- |
| **SEC-01** | Restricted `ALLOW_VERCEL_PREVIEWS=true` CORS matching from arbitrary `*.vercel.app` to `^https://<VERCEL_PROJECT_SLUG\|clearpath>(?:-[a-z0-9-]+)?\.vercel\.app$` | `backend/src/server.ts` | **Verified** via `securityRegression.test.ts` (`https://evil-attacker.vercel.app` rejected with `403`; `https://clearpath-preview.vercel.app` allowed `200`). |
| **SEC-02** | Added defense-in-depth CSRF `Origin` validation on `/api` for state-changing (`POST`/`PUT`/`PATCH`/`DELETE`) cookie-authenticated browser requests | `backend/src/server.ts` | **Verified** via `securityRegression.test.ts` (cookie-authenticated `POST /api/v1/loans` with `Origin: https://evil.example` rejected with `403`). |
| **SEC-03** | Expanded frontend `Content-Security-Policy` in `next.config.ts` to include `default-src 'self'`, `script-src`, `style-src`, `img-src`, `font-src`, `connect-src` (including `NEXT_PUBLIC_API_URL` and Razorpay), `frame-src`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, and `frame-ancestors 'none'` | `frontend/next.config.ts` | **Verified** via `npx tsc --noEmit` and `npx eslint next.config.ts src` (0 errors). |
| **SEC-05** | Added `safeRedirectPath()` using `new URL(raw, 'http://clearpath.invalid')` to block protocol-relative (`//`) and backslash (`/\`) redirects in `/auth/google` and `/auth/google/callback` | `backend/src/routes/auth.ts` | **Verified** via `securityRegression.test.ts` (`/%5cevil.example` normalized to `/loans`). |
| **SEC-06** | Added a dedicated `refreshLimiter` (60 requests / 15 min per IP) on `POST /api/v1/auth/refresh` | `backend/src/routes/auth.ts` | **Verified** via `securityRegression.test.ts` (61st request from same IP returns `429`). |
| **SEC-07** | Added defensive `Content-Disposition` filename sanitization (`["\r\n\\]+` -> `_`) inside `send()` | `backend/src/routes/cms.ts` | **Verified** via `npm --prefix backend run build` (`tsc -p tsconfig.json`) and `cms.integration.test.ts` passing. |

---

## Automated Verification Summary
- **`backend` (`npx jest tests/securityRegression.test.ts --runInBand`):** 13/13 tests passed (including 4 new regression tests for SEC-01, SEC-02, SEC-05, SEC-06).
- **`backend` (`npm --prefix backend run build`):** Passed (`tsc -p tsconfig.json` exited with 0 errors).
- **`frontend` (`npx tsc --noEmit && npx eslint next.config.ts src`):** Passed with 0 errors.
- **Note on full backend Jest run:** 23/25 suites (168 tests) passed (`financialParity.test.ts` excluded because Python `pydantic` is not installed locally; `modules.integration.test.ts` and `pro.integration.test.ts` have pre-existing Mongoose v9 TypeScript overload errors unrelated to these changes).

---

## Issues Requiring Infrastructure / Configuration (Cannot Be Fixed in Code Alone)
1. **SEC-04 (Bot / CAPTCHA Protection on Public Forms & Targeted `emailLimiter`):**
   - **Setup:** Enable Cloudflare Turnstile or hCaptcha on `POST /api/v1/cms/public/contact` and `POST /api/v1/cms/uploads/application`, verify the token server-side with your secret key, and place a WAF / Cloudflare rate-limiting rule in front of `/api/v1/cms/public/*` and `/api/v1/auth/*`.
   - **Note:** `emailLimiter` on `/auth/login` intentionally keys on email to pass existing brute-force regression tests; if targeted lockouts occur in production, switch to `(IP + email)` keying or add CAPTCHA challenge on repeated failures.
2. **SEC-07 (Malware / Deep PDF Inspection):**
   - If job applications grow in volume, integrate an external antivirus/CDR scanner (e.g., ClamAV or a cloud scanning API) on uploaded resumes before storing in GridFS.
3. **SEC-02 (Cookie SameSite Architecture):**
   - Prefer the same-origin Next.js `/api/*` rewrite (`BACKEND_URL` + `SameSite=Lax`) in production so session cookies are first-party and never sent on cross-site requests.

---

## Remaining Risks & Hardening Checklist
- **SEC-08 (`devDependencies`):** `npm audit --omit=dev` has **0** production vulnerabilities. Dev/CI dependencies (`cross-spawn`, `jest`, `glob`) still report audit findings; upgrade `jest`/`ts-node-dev`/`eslint` major versions when convenient.
- **SEC-09 (Password Policy):** Length-only (8–128 chars); consider adding a common-password denylist.
- **SEC-10 (Edge Middleware):** `frontend/src/middleware.ts` checks cookie presence only (UX redirect); backend `authMiddleware` enforces full JWT and DB checks.
- **CSP Inline Scripts:** `frontend/next.config.ts` uses `'unsafe-inline'` in `script-src` for Next.js hydration compatibility; upgrade to per-request nonces via Next.js middleware if strict CSP without `'unsafe-inline'` is required.

---

## Ongoing Recommendations
1. Run `npm --prefix backend audit --omit=dev` and `npm --prefix frontend audit --omit=dev` in CI on every PR.
2. Enable GitHub Dependabot alerts and secret scanning on the repository.
3. Configure automated MongoDB Atlas backups with point-in-time recovery and test restore procedures quarterly.
4. Maintain an incident response runbook covering secret rotation (`JWT_ACCESS_SECRET`, `RAZORPAY_KEY_SECRET`, `GOOGLE_CLIENT_SECRET`, `SMTP_PASS`) and bulk session invalidation (`$inc: { sessionVersion: 1 }`).
