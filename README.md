# Zero-Trust Auth — Web Console

A React + TypeScript (Vite) front-end for the `auth-service` API: registration,
login with the TOTP/MFA challenge, a dashboard that decodes the live access
token, self-service MFA enrollment (QR), and the admin surfaces (user list +
disable, AI security insights).

## Run

The backend must be running first (`../auth-service` on port 8080):

```bash
cd ../auth-service
./gradlew bootRun
```

Then start the UI:

```bash
npm install
npm run dev        # http://localhost:5173
```

The Vite dev server proxies `/api/*` to `http://localhost:8080` (see
[`vite.config.ts`](vite.config.ts)), so the browser only talks to one origin and
the auth service needs no CORS configuration.

Other scripts: `npm run build` (typecheck + production bundle to `dist/`),
`npm run preview` (serve the built bundle), `npm run typecheck`.

## Deploying the UI separately from the backend

By default the app calls the API at the same origin (`/api/*`) — the dev proxy
handles that locally, and a co-hosted build hits whatever host served it. To
deploy the static UI on a different origin from the backend, set the API base
URL via a Vite env var:

```bash
VITE_API_BASE_URL=https://auth.example.com npm run build
```

or put it in `.env.production.local` (git-ignored; see [`.env.example`](.env.example)).
Vite **inlines env vars at build time**, so the value must be present when
`npm run build` runs, not at container start. Resolution lives in
[`src/api/config.ts`](src/api/config.ts).

Because the browser then makes cross-origin requests, the auth service must
allow this UI's origin via **CORS**. The backend is allow-list driven — set its
`app.cors.allowed-origins` (env `CORS_ALLOWED_ORIGINS`, comma-separated) to this
UI's origin:

```bash
# on the auth-service
CORS_ALLOWED_ORIGINS=https://console.example.com ./gradlew bootRun
```

Same-origin deployments leave it empty and need no CORS.

## What it covers

| Route | API | Notes |
|-------|-----|-------|
| `/register` | `POST /api/auth/register` | Argon2id, min 12-char password |
| `/login` | `POST /api/auth/login` | Detects `MFA_REQUIRED` → prompts for the 6-digit code; surfaces `RATE_LIMITED` |
| `/` (dashboard) | `GET /api/users/me` | Profile + decoded access-token claims/authorities |
| `/mfa` | `POST /api/users/me/mfa/{setup,activate}` | QR rendered client-side from the `otpauth://` URI |
| `/admin/users` | `GET /api/admin/users`, `PATCH …/disable` | Gated on `users:read`; disable button on `users:manage` |
| `/admin/insights` | `GET /api/admin/security/insights` | Gated on `security:insights` |

## Architecture

- **`src/api/tokenStore.ts`** — module-level token holder, persisted to
  `localStorage`, shared by the fetch client and React state.
- **`src/api/client.ts`** — `fetch` wrapper that attaches the bearer token and,
  on a `401`, transparently refreshes once (a single shared in-flight refresh)
  and retries. On refresh failure it clears the session.
- **`src/auth/AuthContext.tsx`** — auth state, login/register/logout, and
  authority checks (decoded from the JWT) used to gate nav + routes.

## Admin accounts

Registration always assigns the `USER` role, so a freshly registered account
sees only Dashboard + MFA — the admin links stay hidden and `/admin/*` routes
render a 403. To exercise the admin pages, promote an account to `ADMIN`
directly in the database (the dev profile exposes the H2 console at
`http://localhost:8080/h2-console`, JDBC `jdbc:h2:mem:authdb`, user `sa`):

```sql
INSERT INTO user_roles (user_id, role) VALUES (1, 'ADMIN');
```

Then sign out and back in so the new authorities are minted into the token.
