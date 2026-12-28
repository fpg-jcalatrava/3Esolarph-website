# Public website and admin integration

This guide describes the local/staging integration. It does not deploy either application or authorize a production traffic switch. Back up both databases before running migrations or changing deployment configuration.

## Publishing packages

The internal admin portal calculates equipment and pricing from its existing catalog. An administrator opens **Configuration → Public Website**, reviews the current package selections and prices, and explicitly publishes them. Publishing records a versioned, customer-safe snapshot in `PackageTemplate` and an audit entry; subsequent cost changes do not change that snapshot. The page displays recent publication history and allows an administrator to restore a prior snapshot. Review old prices and inclusions carefully before restoring.

Only complete, priced packages can be selected. The published contract includes generic package names, inverter capacity, panel and battery quantities/capacities, whether the configured equipment brands match, and the approved starting price. It never includes supplier prices, margins, customer details or credentials. The admin API returns only the published snapshot, and requires the catalog token.

The website uses the last published snapshot when connected. For temporary upstream failures it can use a verified in-memory snapshot for up to five minutes; afterward package offers are hidden until the admin service recovers. An authorization failure or a missing publication clears the fallback immediately. The cache is per process and does not survive a restart. Existing package URLs are preserved. If integration is not configured, the existing SQLite package records and legacy estimator continue to be used; they are not synchronized with the admin portal.

## Customer inquiries

The public site stores each inquiry and an outbox record in the existing SQLite database in one transaction. When configured, it sends pending inquiries to the private admin intake endpoint. A network error leaves the inquiry pending; the next inquiry retries up to three pending records, and an administrator can use **Customer Inquiries → Sync Pending Website Inquiries** to retry up to 20. Delivery is idempotent by inquiry reference and payload; a conflicting duplicate is rejected. Successfully delivered outbox payloads are cleared from the queue, while the original inquiry remains in the website database. The admin inbox contains the received inquiry and its consent timestamp. Each newly received inquiry also creates a linked draft project marked **Ecommerce**, attributed to sales@3esolarph.com. The project is a request, not an issued proposal; an authorized user must prepare and review the proposal. If the sales account does not exist, it is created inactive with an unusable password. An admin can reset its password and enable it through User Maintenance; no credentials are emailed automatically by the intake. Previously received inquiries are not automatically converted.

Admins receive in-app notifications for new ecommerce requests and agent review requests. The unread count refreshes while the workspace is open; marking a notification read does not change the project. Ecommerce projects show **Action Needed** until a proposal email to the client is recorded as accepted by the mail server; acceptance is not confirmation of delivery. Existing outstanding requests and pending reviews are included when the notification migration runs.

A customer who follows the new planner to the inquiry form carries the profile and published catalog revision. The server recomputes the estimate before storing it; it rejects a stale catalog revision. If the customer changes the package or bill on the form, the previous estimate snapshot is omitted rather than attributed to the new choice. The admin inbox is a shared queue visible to signed-in admins and agents; agents can update status, while access to ecommerce project details follows the existing owner restriction. No proposal is automatically sent.

Migration `004-website-inquiry-outbox.sql` is additive and uses `CREATE TABLE IF NOT EXISTS`; it never deletes existing inquiries. The admin migration `20261219210000_website_inquiries` adds a separate PostgreSQL table, and `20261219220000_ecommerce_projects` adds source and inquiry reference fields to projects. Apply migrations using the existing deployment workflow and verify backups and schema status first. No historical data is imported or removed.

## Private network and environment

These examples are placeholders; generate three unrelated high-entropy secrets and store them only in the services' production environment configuration. Do not commit credentials. The example hostnames are resolved on a private network; loopback from inside a container refers to that container, not the host.

**Admin environment:**

- `PUBLIC_CATALOG_TOKEN`: secret for reading the approved catalog.
- `PUBLIC_INQUIRY_TOKEN`: separate secret for accepting public inquiries.
- `WEBSITE_INQUIRY_SYNC_URL`: private URL of the public site's `/api/internal/inquiry-sync` endpoint.
- `WEBSITE_INQUIRY_SYNC_TOKEN`: same value as the website's separate `PUBLIC_INQUIRY_RETRY_TOKEN`.

**Public website environment:**

- `PUBLIC_CATALOG_URL`: private admin URL ending in `/api/public-catalog`.
- `PUBLIC_CATALOG_TOKEN`: same catalog secret as the admin.
- `PUBLIC_INQUIRY_URL`: private admin URL ending in `/api/public-inquiries`.
- `PUBLIC_INQUIRY_TOKEN`: same inquiry secret as the admin.
- `PUBLIC_INQUIRY_RETRY_TOKEN`: separate secret for the admin-triggered retry endpoint.
- `INQUIRY_TRUST_PROXY=1` only when the reverse proxy overwrites `X-Real-IP` with the actual client address. Otherwise the application uses a single shared, process-local rate-limit bucket.

Restrict the admin service and all three service-to-service endpoints to an internal network. Do not route them through public Nginx locations. Use TLS where traffic leaves a trusted host/network, and ensure the catalog and inquiry URLs are reachable from the **running containers**, not merely from the host. The website endpoint `/api/internal/inquiry-sync` should be blocked at the public proxy and reachable only through the private network. The application rate limiter is an in-memory backstop, not a distributed or durable production rate limiter; configure reverse-proxy rate limiting, monitoring and spam protection before exposing the inquiry form.

The internal admin application currently runs as a separate Next.js app and does not yet have a production container or deployment configuration in this repository. Its build must include the repository's shared `shared/solar-energy.ts` module. Prepare and test a private admin deployment before enabling this integration in production.

## Estimator

The connected website and admin planner import the same average-day energy-balance function from `shared/solar-energy.ts`. The public calculator compares **published starting packages** only; the admin planner may also evaluate component upgrades and therefore can recommend a different configuration. Custom requirements are referred to an agent. The public appliance planner remains available. Both are illustrations, not installation designs or performance guarantees.

Default assumptions: PHP 16/kWh, 4.5 peak sun hours, 85% performance, 10% separately applied shading, 90% usable battery capacity, 90% charging and discharging efficiencies, and a small continuous grid import. Usage profiles are 25%, 50%, or 75% daytime. Actual bills, charging and output vary. The estimate excludes fixed utility charges, grid charging, export credits, inverter clipping, financing, maintenance and equipment replacement.

## Verification and cutover

1. Verify all secrets, sender configuration, contact information, warranty wording and the privacy policy with the business. The current privacy policy explicitly needs a retention-policy review.
2. In an isolated staging environment, apply both migrations. Verify current package defaults and preview the published offers; publish a test snapshot and check that no internal cost or brand details appear publicly.
3. Test package unpublishing, rollback, an unavailable admin service, invalid service tokens, calculator profiles and package changes.
4. Submit a synthetic inquiry, verify the saved estimate and consent in the admin inbox, simulate an outage, and verify the retry and idempotency paths. Confirm agent access and admin-only publication.
5. Check mobile/desktop layouts, accessibility, SEO redirects, backups, restore and monitoring. Ensure `PUBLIC_CATALOG_URL` is deliberately configured before relying on admin-published prices.
6. Build images on a suitable separate machine, transfer/deploy the reviewed image according to `PRODUCTION_DOCKER.md`, and prepare a rollback. Do not switch public traffic, modify live Nginx, DNS or certificates without explicit authorization.
