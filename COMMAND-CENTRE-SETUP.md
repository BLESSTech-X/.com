# AEmet Systems — Command Centre infrastructure

The application is built as Cloudflare Pages static files plus Pages Functions. Keep all credentials in Cloudflare Pages secrets. Never commit passwords, private keys, API tokens or database identifiers.

## 1. Cloudflare resources

Create these resources in the same Cloudflare account/project that hosts `aemetsys.pages.dev`:

- D1 database: `aemet-command-centre`
- R2 bucket: `aemet-command-centre-media`

In the Pages project settings, add Functions bindings:
- D1 binding variable: `DB` → database `aemet-command-centre`
- R2 binding variable: `MEDIA` → bucket `aemet-command-centre-media`

Apply the schema from the repository root:

```bash
npx wrangler d1 execute aemet-command-centre --remote --file=migrations/0001_command_centre.sql
```

The project is configured for static output from the repository root and Pages Functions under `functions/`. No build command is required for the existing HTML website.

## 2. Simple owner login

The Command Centre has one administrator account. The email is fixed in the server code as `singbless89@gmail.com`; there is no public registration or additional user account setup.

Add these two values as Cloudflare Pages production secrets (and preview secrets only if preview environments are intentionally used):

- `ADMIN_PASSWORD`: the administrator password you choose. Store it as a Cloudflare secret, not in GitHub or browser code.
- `AUTH_SECRET`: a random signing secret of at least 32 bytes (generate with `openssl rand -hex 32`). This protects the login session cookie.

The password is checked directly on the server; no local hash-generation script or `ADMIN_PASSWORD_HASH` is required. The D1 binding `DB` must also be configured for rate limiting and audit logging. Login is unavailable until the database binding and both secrets are configured.

Never commit the plain password or `AUTH_SECRET` to GitHub. The repository is public, so credentials must not be hard-coded into repository files.

## 3. GitHub App for native CMS publishing

Create a GitHub App and install it only on `BLESSTech-X/.com`.

Permissions:
- Repository Contents: Read and write
- Metadata: Read-only

Generate a private key. Cloudflare Workers WebCrypto expects PKCS#8 PEM. If GitHub supplies an RSA PKCS#1 PEM, convert it locally:

```bash
openssl pkcs8 -topk8 -inform PEM -outform PEM -nocrypt -in github-app-private-key.pem -out github-app-private-key-pkcs8.pem
```

Add these as Cloudflare secrets:
- `GITHUB_APP_ID`
- `GITHUB_INSTALLATION_ID`
- `GITHUB_APP_PRIVATE_KEY` (the complete PKCS#8 PEM)

The native Content Studio reads and publishes `data.json` to `main`. It uses GitHub's current file SHA to prevent overwriting a newer edit.

## 4. Decap CMS GitHub OAuth

Decap CMS uses the GitHub backend directly against `BLESSTech-X/.com` on `main`. The public OAuth Client ID is configured in the Pages Function. Add the matching GitHub OAuth App Client Secret as a Cloudflare Pages production secret named `GITHUB_OAUTH_CLIENT_SECRET`.

The GitHub OAuth App Authorization callback URL must be exactly:

`https://aemetsys.pages.dev/api/decap/callback`

The OAuth handler requests the `public_repo` scope and checks that the signed-in GitHub account has push permission to this repository before returning an access token to the Decap popup. Never add the Client Secret or an access token to GitHub files or website JavaScript.

After adding the secret, redeploy the Pages project and open `/command-center.html#decap` (or `/admin/`) to sign in with GitHub. Decap writes website content and blog articles directly to the repository; each publish creates a commit on `main`.

## 5. Optional integrations — add later

- `GA4_PROPERTY_ID`
- `GSC_SITE_URL`
- `GOOGLE_SERVICE_ACCOUNT_JSON`
- `EMAIL_API_KEY`
- `META_ACCESS_TOKEN`
- `TIKTOK_ACCESS_TOKEN`

These values must be added as Cloudflare secrets/variables. The current analytics screens deliberately show no invented metrics while the provider adapters are unconfigured.

## 6. Application routes

- `/command-centre-login.html` — owner sign-in
- `/command-center.html` — protected Command Centre
- `/admin/` — Decap CMS GitHub editor
- `/api/health` — non-sensitive runtime configuration status
- `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`
- `/api/content` — native CMS read/publish\n- `/api/blog` — Markdown article create, edit and delete
- `/api/records/{leads|clients|projects|documents|tasks|campaigns|expenses|income|automations|social_posts|notes}`
- `/api/media` — authenticated media management
- `/media/{id}` — public read-only raster image delivery for public website pages
- `/api/analytics`, `/api/integrations`, `/api/audit`

## 7. Security and deployment notes

- The dashboard is protected by a signed, expiring, HttpOnly, Secure, SameSite cookie.
- Password verification uses PBKDF2-SHA256 with 310,000 iterations and constant-time comparison.
- Login attempts are rate-limited per source IP.
- Business records are stored in D1; changes are written to an audit log.
- Uploaded media is restricted to raster image formats and stored in R2.
- GitHub credentials stay on the server; the browser never receives an installation token.
- Public site content remains in the existing `data.json` structure.
- Decap CMS is available at `/admin/` and embedded in the Command Centre under **GitHub CMS · Decap**.
- Cloudflare Pages must complete a deployment after each commit. A GitHub commit is not proof that the live deployment has completed.

## 8. Scheduled automation worker

The hourly campaign and lead follow-up runner is in `workers/automation-runner.js`.

After the D1 database exists and the Pages schema is applied, deploy the worker:

```bash
npx wrangler deploy --config wrangler.automation.toml
```

In the deployed Worker settings, attach the same D1 database using binding name `DB`. The cron trigger runs once per hour in the Worker; business date calculations use the Africa/Lusaka timezone. It automatically activates scheduled campaigns on their start date, completes campaigns after their end date, creates dated follow-up tasks for leads whose follow-up date is due, and moves scheduled social posts to ready-to-publish while creating a publishing task. Social platform posting itself remains manual until the respective platform APIs and permissions are configured. The worker can be manually triggered only when `AUTOMATION_RUN_SECRET` is set.

## 9. Google Analytics and Search Console access

1. In Google Cloud Console, enable the Google Analytics Data API and Google Search Console API for the project that owns the service account.
2. Create a service account and download its JSON key. Store the complete JSON privately as the Cloudflare secret `GOOGLE_SERVICE_ACCOUNT_JSON`.
3. Add the service account email as a Viewer on the AEmet GA4 property.
4. Grant that service account access to the verified AEmet Search Console property.
5. Set `GA4_PROPERTY_ID` to the numeric GA4 property ID and `GSC_SITE_URL` to the exact Search Console property identifier (for example, a URL-prefix property or `sc-domain:example.com`).
6. Use the Analytics screen's date filter to retrieve actual reports. Search Console retains a shorter reporting window than GA4, so its all-time view is limited to the available Search Console history.

## 10. Brevo email notifications

Set `EMAIL_API_KEY`, `EMAIL_FROM_NAME`, `EMAIL_FROM_ADDRESS` and optionally `LEAD_NOTIFY_EMAIL` as Cloudflare variables/secrets. The sender must be verified in Brevo. When configured, new CRM leads trigger a notification to `LEAD_NOTIFY_EMAIL`; email sending is also available through the authenticated notification API. The public quotation form also uses Brevo to send secure customer workspace activation links. If email settings are absent or the sender is not verified, the enquiry is still saved, but automatic workspace activation cannot be completed.


## 11. AEmet customer portal

The public customer portal is separate from the owner Command Centre:

- `/client-login.html` — public customer sign-in and account registration.
- `/client-dashboard.html` — private customer workspace, protected by a separate client session cookie.
- `/client-management.html` — staff-only account, website assignment and support-request management. Open it from the **Client Portal** link inside the Command Centre.

New customers can register with a name, email and password. Passwords must be at least 10 characters and are stored using PBKDF2-SHA256 with 310,000 iterations and a unique random salt. Customer sessions use a separate HttpOnly, Secure, SameSite cookie. Registration and login are rate-limited. A customer's API queries are scoped to their own account ID; the browser never chooses the owner ID for a customer request.

After adding the migration, AEmet staff can open **Client Portal** in the Command Centre, select a registered customer and assign that customer's website URL, status, description, preview image and optional GA4 property ID. The assigned website then appears in that customer's dashboard. A GA4 property must be accessible to the configured Google service account for live analytics to display. Otherwise the dashboard clearly reports that analytics is not connected; it does not invent numbers.

Apply the customer portal schema to the existing remote D1 database before using registrations or client management:

```bash
npx wrangler d1 execute aemet-command-centre --remote --file=migrations/0002_client_portal.sql
npx wrangler d1 execute aemet-command-centre --remote --file=migrations/0003_client_workspace_enhancements.sql
npx wrangler d1 execute aemet-command-centre --remote --file=migrations/0004_client_service_workspaces.sql
npx wrangler d1 execute aemet-command-centre --remote --file=migrations/0006_client_notifications.sql
```

No additional Cloudflare secrets are required beyond the existing `AUTH_SECRET` and D1 binding `DB`. Email notifications for client requests and newly assigned websites can be enabled by configuring the existing Brevo settings documented above. Client workspace enhancements add profile photos, service enquiries with service-image previews, and two-way request conversations. Staff can reply in Client Management or contact customers by WhatsApp/email. Customer email ownership verification and self-service password reset are not enabled in this first release; customers can change their password after signing in, or contact AEmet for account recovery.

## 12. Sales Command and quotation workflow

The Command Centre's **Client workspace → Sales & Leads** area now includes the Sales Command workspace:

- Website enquiries are stored in the existing `records` table under `leads`, including UTM source, campaign, referrer, landing page and service interest.
- Leads can be assigned, staged and given a follow-up date. The hourly automation worker creates a task when a follow-up becomes due.
- Quotations are stored in the existing `documents` collection with type `quotation`. Numbering uses the existing `document_sequences` table and the `QUO` prefix. Quotations can be printed or saved as PDF, sent by configured Brevo email, or shared through WhatsApp.
- Marking a quotation accepted converts its linked lead into a customer record in the existing `clients` collection. Manually marking a lead as Won also creates the customer record.
- Payments are separate entries in the existing `income` collection. They can be linked to a quotation and are counted as received revenue only after a payment is recorded.
- Revenue and outstanding quotation balances are calculated from saved D1 records. They are operational figures, not bank reconciliation or tax reports.

No new D1 migration is required for these Sales Command features. The client register is a CRM customer record; it does not create a client portal login. A portal account remains a separate, customer-registered account in `client_accounts`.

Before relying on automatic follow-up tasks in production, confirm that the scheduled worker described in section 8 is deployed and bound to the same D1 database as Pages.


## 13. Unified customer identity and customer rooms

The customer directory uses one canonical CRM customer ID for each customer room. The `clients` collection remains the customer profile source; quotations, payments, leads and other records reference the same `customer_id`. A portal login remains a separate authentication account, but `client_accounts.customer_id` links it to the matching customer room after staff verification. Open a customer card in Sales & Leads → Customers to see its quotations, payments, enquiries, client requests, assigned projects and websites. New quotations and payments started inside that room inherit its customer ID. New public enquiries create or reuse a room when there is one unambiguous exact email/normalized-phone match; ambiguous matches remain flagged for staff review. Older unlinked records appear in the Unassigned activity review list and must be attached manually.

Apply the new identity migration to the same remote D1 database after the existing Command Centre and client portal migrations:

```bash
npx wrangler d1 execute aemet-command-centre --remote --file=migrations/0007_customer_identity.sql
```

The migration preserves every existing CRM customer record ID as its room ID. It deliberately does not merge portal accounts or customer records automatically. Staff should review suggested matches by email and normalized Zambian phone number, then explicitly link a portal account to the correct room. A possible match is a review prompt, not proof that two records belong to the same person. The `0007_customer_identity.sql` migration uses `ALTER TABLE` and is a one-time operation: do not run it again if both `records.customer_id` and `client_accounts.customer_id` already exist. Sales Command checks both columns before loading and displays the exact command if the schema is not ready. The authenticated readiness endpoint is `/api/client-admin/customer-identity-status` (available while signed in as staff).

The Sales & Leads customer directory now supports creating a customer room and linking an existing unlinked portal account. The migration must be applied before using these customer directory features. A GitHub commit or Pages deployment does not apply a D1 migration automatically.
