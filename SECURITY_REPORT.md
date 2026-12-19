# ClearPath Security Assessment Report (Phase 1)

**Target:** ClearPath (`frontend/` Next.js 16 App Router + `backend/` Express/TypeScript/MongoDB)  
**Environment Assessed:** Local development codebase (`http://localhost:3000` / `http://localhost:4000`, branch `migration/next-express-mongo`)  
**Assessment Type:** Read-only code, configuration, and dependency audit (Phase 1 — no code modifications performed)

---

## Executive Summary & Overall Risk Score

**Overall Risk Rating:** **Medium (4.8 / 10)**

ClearPath has a strong security foundation: Mongoose queries are consistently parameterized via Zod schemas and per-user ownership filters (`{ _id, userId }`), passwords use `bcrypt` (cost 12) with timing-equalized login, sessions use `HttpOnly` cookies with `HS256` JWTs and `sessionVersion` revocation, Razorpay payments are verified server-side with `crypto.timingSafeEqual` and idempotent order tracking, and runtime (`--omit=dev`) dependencies have **0** known vulnerabilities.

No Critical or High-severity vulnerabilities were identified. The main risks are **Medium** and **Low** hardening gaps:
1. Optional cross-origin / preview settings (`COOKIE_SAMESITE=none`, `ALLOW_VERCEL_PREVIEWS=true`) weaken CSRF and CORS boundaries if enabled in production.
2. `frontend/next.config.ts` sets `Content-Security-Policy: frame-ancestors 'none'` without `script-src` / `default-src` / `connect-src` directives.
3. Public unauthenticated forms (`/cms/public/contact`, `/cms/uploads/application`) lack CAPTCHA and can be exhausted to `503` via rotating emails/IPs, while `emailLimiter` allows targeted login/reset lockout.
4. Minor defense-in-depth gaps in `/auth/google` redirect validation, `/auth/refresh` rate limiting, and `devDependencies` (`cross-spawn`).

---

## Findings Summary Table

| ID | Vulnerability | Location | Severity | CVSS Est. | OWASP Category |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **SEC-01** | Wildcard `*.vercel.app` CORS when `ALLOW_VERCEL_PREVIEWS=true` | `backend/src/server.ts:45-47` | Medium | 5.4 | A05:2021 Security Misconfiguration |
| **SEC-02** | Missing CSRF token / Origin check when `COOKIE_SAMESITE=none` | `backend/src/routes/auth.ts:57-73`, `backend/src/server.ts:37-51` | Medium | 5.4 | A01:2021 Broken Access Control |
| **SEC-03** | Incomplete Content-Security-Policy (only `frame-ancestors 'none'`) | `frontend/next.config.ts:15` | Medium | 4.7 | A05:2021 Security Misconfiguration |
| **SEC-04** | Public form cap exhaustion & targeted `emailLimiter` lockout | `backend/src/routes/cms.ts:65-68,102-127`, `backend/src/middleware/emailLimiter.ts:6-9` | Medium | 4.3 | A04:2021 Insecure Design |
| **SEC-05** | Backslash redirect not blocked in `/auth/google` OAuth flow | `backend/src/routes/auth.ts:214-216,267-269` | Low | 3.5 | A01:2021 Broken Access Control |
| **SEC-06** | No dedicated rate limiter on `POST /api/v1/auth/refresh` | `backend/src/routes/auth.ts:322-352` | Low | 3.1 | A07:2021 Identification & Auth Failures |
| **SEC-07** | `activePdf` plain-byte check & header defense-in-depth on `send()` | `backend/src/routes/cms.ts:50-56,70` | Low | 3.1 | A04:2021 Insecure Design |
| **SEC-08** | Critical/Moderate vulnerabilities in `devDependencies` (`cross-spawn`, `jest`, `glob`) | `backend/package.json`, `frontend/package.json` | Low | 2.9 | A06:2021 Vulnerable & Outdated Components |
| **SEC-09** | Length-only password policy (no common-password check) | `backend/src/routes/auth.ts:102,385` | Info | 0.0 | A07:2021 Identification & Auth Failures |
| **SEC-10** | Next.js edge middleware checks cookie presence only | `frontend/src/middleware.ts:20-30` | Info | 0.0 | A01:2021 Broken Access Control |

---

## Detailed Findings (Sorted by Severity)

### SEC-01: Wildcard `*.vercel.app` CORS When `ALLOW_VERCEL_PREVIEWS=true`
- **Location:** `backend/src/server.ts:45-47`
- **Severity:** Medium (CVSS ~5.4) | **OWASP:** A05:2021 Security Misconfiguration
- **Description:** When `ALLOW_VERCEL_PREVIEWS === 'true'`, any origin ending in `.vercel.app` is accepted by CORS with `credentials: true`.
- **Reproduction:** If deployed with `ALLOW_VERCEL_PREVIEWS=true` and `COOKIE_SAMESITE=none`, any third-party site hosted on `https://<attacker>.vercel.app` can send credentialed `fetch(..., { credentials: 'include' })` requests to `/api/v1/auth/me`, `/api/v1/loans`, or `/api/v1/account/export` and read the responses.
- **Impact:** Cross-origin data exfiltration of authenticated users' financial portfolios and account details.
- **Recommended Fix:** Replace `origin.endsWith('.vercel.app')` with a strict regex matching only your project's Vercel preview URLs (e.g., `^https://clearpath-[a-z0-9-]+\.vercel\.app$`).

### SEC-02: Missing CSRF Token / Origin Check When `COOKIE_SAMESITE=none`
- **Location:** `backend/src/routes/auth.ts:57-73`, `backend/src/server.ts:37-51`
- **Severity:** Medium (CVSS ~5.4) | **OWASP:** A01:2021 Broken Access Control
- **Description:** Session authentication relies on HTTP-only cookies (`access_token`, `refresh_token`). Default `SameSite=Lax` blocks cross-site POSTs in modern browsers, but `getCookieOptions()` allows `COOKIE_SAMESITE=none` for cross-domain deployments without an anti-CSRF token or strict `Origin` check on mutating routes.
- **Reproduction:** With `COOKIE_SAMESITE=none`, a cross-site request (e.g., from an allowed/misconfigured origin or non-CORS-preflighted vector) carries session cookies automatically to state-changing endpoints such as `/api/v1/loans` or `/api/v1/account`.
- **Impact:** Unauthorized state changes on behalf of signed-in users if `COOKIE_SAMESITE=none` is used in production.
- **Recommended Fix:** Require a custom header (e.g., `X-Requested-With` / double-submit CSRF token) or validate `Origin`/`Referer` against `CORS_ORIGINS` on all cookie-authenticated `POST`/`PUT`/`PATCH`/`DELETE` routes, and prefer the same-origin Next.js `/api/*` rewrite (`SameSite=Lax`).

### SEC-03: Incomplete Content-Security-Policy (Only `frame-ancestors 'none'`)
- **Location:** `frontend/next.config.ts:15`
- **Severity:** Medium (CVSS ~4.7) | **OWASP:** A05:2021 Security Misconfiguration
- **Description:** `next.config.ts` sets `Content-Security-Policy: frame-ancestors 'none'`, omitting `default-src`, `script-src`, `connect-src`, `img-src`, `object-src`, and `base-uri`.
- **Reproduction:** Inspect HTTP response headers from `http://localhost:3000/` — only `frame-ancestors 'none'` is present in `Content-Security-Policy`.
- **Impact:** Reduced defense-in-depth if any future component or third-party script introduces an XSS vector.
- **Recommended Fix:** Add a full CSP (`default-src 'self'`, `script-src 'self' https://checkout.razorpay.com` with nonces or hashes, `connect-src 'self' <API_URL> https://api.razorpay.com`, `img-src 'self' data: blob:`, `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`).

### SEC-04: Public Form Cap Exhaustion & Targeted `emailLimiter` Lockout
- **Location:** `backend/src/routes/cms.ts:65-68,102-127`, `backend/src/middleware/emailLimiter.ts:6-9`, `backend/src/routes/auth.ts:46-47`
- **Severity:** Medium (CVSS ~4.3) | **OWASP:** A04:2021 Insecure Design
- **Description:**
  - `POST /cms/public/contact` and `POST /cms/uploads/application` have no CAPTCHA (honeypot `website` only) and enforce global caps (`MAX_NEW_ENQUIRIES = 1000`, `MAX_APPLICATIONS = 100`). Rotating source IPs/emails can fill the cap and trigger `503` for legitimate users.
  - `emailLimiter` keys on `req.body.email` for `/auth/login` (10 failures / 15m) and `/auth/password-reset/request` (5 / hr), allowing an attacker who knows a user's email to lock that account out for the window.
- **Impact:** Temporary denial of service on public contact/careers forms and targeted login/reset lockout for known user emails.
- **Recommended Fix:** Add CAPTCHA (e.g., Turnstile/hCaptcha) on public contact/application forms, and key login throttling on `(IP, email)` pairs rather than `email` alone.

### SEC-05: Backslash Redirect Not Blocked in `/auth/google` OAuth Flow
- **Location:** `backend/src/routes/auth.ts:214-216,267-269`
- **Severity:** Low (CVSS ~3.5) | **OWASP:** A01:2021 Broken Access Control
- **Description:** `/auth/google` accepts any `req.query.redirect` starting with `/`, and `/auth/google/callback` checks `startsWith('/') && !startsWith('//')` but does not reject `/\evil.example` (unlike `frontend/src/lib/safe-redirect.ts` which normalizes with `new URL(raw, base)`).
- **Reproduction:** Request `/api/v1/auth/google?redirect=/%5cevil.example`; `verifiedState.redirect` passes the `startsWith('/') && !startsWith('//')` check at callback.
- **Impact:** Minor open-redirect risk depending on browser normalization of `/\`.
- **Recommended Fix:** Use `new URL(raw, 'http://clearpath.invalid')` validation (matching `frontend/src/lib/safe-redirect.ts`) in `/auth/google` and `/auth/google/callback`.

### SEC-06: No Dedicated Rate Limiter on `POST /api/v1/auth/refresh`
- **Location:** `backend/src/routes/auth.ts:322-352`
- **Severity:** Low (CVSS ~3.1) | **OWASP:** A07:2021 Identification & Authentication Failures
- **Description:** `/auth/refresh` is excluded from `authLimiter` and relies solely on the global `/api` 300 req/min limiter, allowing high-rate refresh requests to hit MongoDB (`RefreshToken.findOneAndUpdate`).
- **Recommended Fix:** Add a dedicated per-IP limiter (e.g., 30 requests / 15 min) on `/auth/refresh`.

### SEC-07: `activePdf` Plain-Byte Check & Header Defense-in-Depth on `send()`
- **Location:** `backend/src/routes/cms.ts:50-56,70`
- **Severity:** Low (CVSS ~3.1) | **OWASP:** A04:2021 Insecure Design
- **Description:** `activePdf()` scans uncompressed `latin1` bytes for `/JavaScript`, `/JS`, `/Launch`, `/EmbeddedFile` — compressed PDF object streams are not inspected. Also `send()` interpolates `media.filename` into `Content-Disposition` (safe for records created via `store()`, which sanitizes filenames, but lacks defensive quote/CR/LF stripping at send time).
- **Recommended Fix:** Defensively strip `"`, `\r`, `\n` in `send()`, and treat uploaded PDFs strictly as untrusted downloads (`Content-Disposition: attachment`, `X-Content-Type-Options: nosniff` — already set).

### SEC-08: Vulnerabilities in `devDependencies` (`cross-spawn`, `jest`, `glob`)
- **Location:** `backend/package.json`, `frontend/package.json`
- **Severity:** Low (CVSS ~2.9 in dev/CI) | **OWASP:** A06:2021 Vulnerable & Outdated Components
- **Description:** `npm audit --omit=dev` reports **0** production vulnerabilities in both `backend` and `frontend`. Full `npm audit` (including `devDependencies`) reports 22 findings in `backend` (1 critical `cross-spawn`, 21 moderate in `jest`/`glob`/`rimraf`/`ts-node-dev`) and 2 findings in `frontend` (1 critical `cross-spawn`, 1 low `minimatch`).
- **Recommended Fix:** Update `devDependencies` (`jest`, `ts-node-dev`, `eslint`) or override `cross-spawn` to `>=7.0.5` where compatible.

### SEC-09: Length-Only Password Policy
- **Location:** `backend/src/routes/auth.ts:102,385`
- **Severity:** Info | **OWASP:** A07:2021 Identification & Authentication Failures
- **Description:** Passwords require 8–128 characters with no check against common breached passwords.
- **Recommended Fix:** Keep length-based validation and optionally reject top common passwords.

### SEC-10: Next.js Edge Middleware Checks Cookie Presence Only
- **Location:** `frontend/src/middleware.ts:20-30`
- **Severity:** Info | **OWASP:** A01:2021 Broken Access Control
- **Description:** `frontend/src/middleware.ts` checks only whether `access_token` or `refresh_token` is present (not JWT validity). This is a UX redirect guard only; all sensitive data and actions are enforced by `authMiddleware` on the Express backend.

---

## Things That Are Already Secure
- **NoSQL Injection:** All routes validate input with `zod` and `mongoId` (`/^[a-f\d]{24}$/i`) before querying Mongoose; no `$where` or raw `req.body` filters.
- **XSS:** Zero `dangerouslySetInnerHTML`, `innerHTML`, or `eval` across `frontend/src/`; CMS content is parsed into structured data blocks (`frontend/src/lib/richtext.ts`) rather than raw HTML.
- **Authentication & Sessions:** `bcrypt` (cost 12), timing-equalized login (`DUMMY_HASH`), `HS256` pinned on `jwt.verify`, 15-minute access tokens, SHA-256 hashed rotating refresh tokens, `sessionVersion` invalidation on password reset / role / status changes, `HttpOnly` + `SameSite` + `Secure` (in production) cookies, and TOTP 2FA with step replay protection for staff.
- **Authorization & IDOR:** Every user-owned resource query (`Loan`, `Scenario`, `FederalAnalysis`, `GraduationPlan`, `WindfallScenario`, `ActionItem`, `Reminder`, `Notification`, `BorrowerProfile`) filters by `{ _id, userId: req.user!.id }`; `requireRole` uses the live DB role.
- **Razorpay Billing:** Server-side price catalog (`PRICES`), `crypto.timingSafeEqual` HMAC-SHA256 verification, server-to-server order verification (`status === 'paid'`, `userId`, `amount`, `currency`), and atomic `razorpayOrders: { $ne: order.id }` idempotency.
- **Transport, Headers & Secrets:** `helmet()`, `poweredByHeader: false`, HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `requireUrl` HTTPS enforcement in production, `.env` git-ignored, `maskMongoUri` in DB logs, and `select: false` on TOTP secrets.

---

*End of Phase 1. Waiting for your confirmation before starting Phase 2 remediation.*
