# AEmet Command Centre — infrastructure setup

This repository contains the application and Cloudflare Pages Functions. Do not put credentials in this file or in browser code.

## Required Cloudflare resources
1. Create a D1 database named `aemet-command-centre`.
2. Apply `migrations/0001_command_centre.sql` to that database.
3. Create an R2 bucket named `aemet-command-centre-media`.
4. Add Pages Functions bindings named `DB` (D1) and `MEDIA` (R2). The `wrangler.toml` values are deployment placeholders; replace the D1 database ID only after the database is created.
5. Set Pages secrets: `AUTH_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`.
6. Add GitHub App secrets after creating and installing the app: `GITHUB_APP_ID`, `GITHUB_INSTALLATION_ID`, `GITHUB_APP_PRIVATE_KEY`.
7. Optional later: `GA4_PROPERTY_ID`, `GSC_SITE_URL`, `GOOGLE_SERVICE_ACCOUNT_JSON`, `EMAIL_API_KEY`, `META_ACCESS_TOKEN`, `TIKTOK_ACCESS_TOKEN`.

## Password hash
Generate a random 16-byte salt and PBKDF2-SHA256 hash with 310,000 iterations. Store as `base64url(salt).base64url(hash)` in `ADMIN_PASSWORD_HASH`. Never store the plain password.

## GitHub App permissions
Install only on `BLESSTech-X/.com`. Grant repository Contents: Read and write; Metadata: Read-only. The app private key and installation ID must be Cloudflare secrets only. The publishing endpoint writes only `data.json` on `main`.

## Routes
- `/command-centre-login.html` — secure sign-in
- `/command-center.html` — protected workspace
- `/api/health` — non-sensitive configuration health
- `/api/auth/login|logout|me`
- `/api/content` — read/publish website data via GitHub App
- `/api/records/{collection}` — authenticated business records
- `/api/media` — R2 media library
- `/api/analytics`, `/api/integrations`, `/api/audit`

The app fails closed when required bindings or secrets are absent. Analytics never displays fabricated live values.
