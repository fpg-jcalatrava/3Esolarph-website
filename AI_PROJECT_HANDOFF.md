# 3Es Solar — AI Project Handoff

**Purpose:** Give another AI or engineer enough context to work on the 3Es Solar public website and internal costing/quotation workspace without losing the business intent established with the owner.

**Snapshot:** Prepared 29 December 2026, based on repository state at commit `639f480` and the project conversation. Business data and production state can change independently of Git. This document is a handoff, not an authoritative live price list, engineering design, warranty certificate, or deployment authorization.

**Repository:** `fpg-jcalatrava/3Esolarph-website`; the public app is at the repository root and the admin app is `3es-solar-costing/`. Shared energy logic lives in `shared/`. The primary business is in the Philippines; currency is PHP and dates/operations are generally Asia/Manila.

## 1. How to use this document

1. Read the user's latest instructions first, then this handoff, the relevant code/tests and `3es-solar-costing/AGENTS.md`. Later explicit user decisions supersede earlier examples and defaults.
2. Treat the current code, schema, tests, current database records and current user instructions as evidence of actual behavior. Inspect the relevant path before claiming a feature exists or that a rule has been implemented everywhere.
3. The original `3es-solar-costing/docs/REQUIREMENTS.md` is a valuable historical brief. It contains proposed modules, original reference prices and initial rules that are not necessarily the current implementation or business policy. `docs/PUBLIC_WEBSITE_REBUILD.md` and the READMEs also contain historical/staging-era statements that may no longer describe production. Reconcile them with newer decisions and code; do not blindly reimplement them.
4. Preserve `3es-solar-costing/references/` and existing approved quotation snapshots. Never manufacture supplier prices, model numbers, string limits, device ratings, warranty terms, certifications, compatibility or engineering approval. Mark missing values as pending or ask for reliable evidence.
5. Be candid about uncertain behavior and avoid implying that a calculation, email or deployment was verified when it was not. Use real tests, source inspection, and appropriate local/staging checks.
6. The owner prefers an AI collaborator that performs authorized work end to end, communicates meaningful progress, uses good judgment for reversible choices and only asks for information/approval when genuinely necessary. Do not stop at a plan if implementation is authorized.
7. Production is real, contains customer information and has previously been deployed. Deployment, database replacement, deletion, publishing and external communications must follow the user's current instruction and the applicable environment/approval rules. A historical authorization does not automatically authorize a new destructive action. Back up and verify first.

## 2. Business and brand

- Customer-facing name: **3Es Solar Energy Solutions and Services**. An older requirements document lists the registered name **3ES SOLAR PANEL INSTALLATION SERVICES**; confirm the proper legal name before putting it on binding documents.
- Core positioning: a **premium, quality-focused solar provider** and a smart long-term investment. Emphasize thoughtful sizing, premium components and protection, careful workmanship, safety, installation, testing and after-sales support. Do not compete solely on the cheapest price or make unsupported guarantees.
- Brand line: **“Power today. Confidence for tomorrow.”** Services are often presented as **Design · Supply · Install · Support**.
- Preferred visuals: clean premium dark/forest green, white, light sage and restrained lime/gold accents; clear typography, legible contrast, consistent cards/buttons, balanced spacing and polished responsive layouts. Reuse the real logo; do not stretch, blur, redraw casually or imply an illustrative photo is an actual project.
- Assets: `public/3es-brand-logo-transparent.png`, `public/3es-brand-logo.png`, `public/solar-home-illustrative.png`, and corresponding internal assets under `3es-solar-costing/public/`. Public and internal header and favicon should be consistent.
- Contact: `sales@3esolarph.com`, `https://3esolarph.com`, `https://viber.me/639272061608`; owner has also supplied 0927 206 1608 and 0906 414 3450 for marketing. The Facebook page ID provided was `61597774800681`; verify its current URL/availability when needed. Use `sales@3esolarph.com` rather than the old Gmail address in customer-facing content.
- Brand examples discussed include Deye, GoodWe, Solis, Sungrow, Dyness, Pylontech, Jinko, Trina, LONGi, Tongwei, Canadian Solar, Chint, Schneider, Suntree and Phelps Dodge. These are not proof of a distributorship, current availability, compatibility, specific installation, or warranty. Use logos only where appropriate and with rights/relationship verified.
- Same-brand inverter and battery is preferred where applicable and available. Solis can use other battery brands including Dyness/Pylontech when compatible. Matching brands does not prove BMS or electrical compatibility. Do not promise compatibility or include a customer-visible checkbox that the agent has to approve the alternative brand.
- Client-facing copy should be clear, warm and understandable. Lead with customer needs, bill savings, backup benefits and the investment; explain assumptions and actual remaining bills in plain language. Avoid unexplained jargon, unrealistic “zero bill” or “zero brownout worries” claims, fabricated project results, and false endorsements.
- Default review selections are **10 years inverter, 10 years battery, 15 years panel, 2 years workmanship**, with dropdown options 2/5/10/15 years. These are configured starting values, not universal manufacturer guarantees; product, contract and service conditions must be confirmed.

## 3. Repository and runtime map

### Public website — repository root

- Next.js App Router, React, TypeScript, CSS; SQLite (`better-sqlite3`) for website data/inquiries; Node 22-compatible Docker image.
- Public pages: `src/app/` — home, about, services, projects, solar packages, solar calculator, request quotation, contact, warranty, FAQ, privacy and terms.
- UI/components: `src/components/`; styling `src/app/globals.css`.
- Inquiries: `src/app/request-quotation/actions.ts`, `src/lib/inquiry-delivery.ts`, `src/app/api/internal/inquiry-sync/route.ts`, `migrations/004-website-inquiry-outbox.sql`.
- Published admin catalog integration: `src/lib/published-catalog.ts`, `src/lib/inquiry-recommendation.ts`, `src/components/published-calculator.tsx`.
- Meta Pixel integration exists in `src/components/meta-pixel.tsx`; the owner supplied pixel ID `1438755308333588`. Check the implementation, consent/privacy requirements and current Meta setup before changing tracking.
- Public site runs separately from the workspace. The old public `/admin` source was removed on the owner's instruction; do not recreate a confusing second admin or restore its old database as a shortcut.

### Internal costing workspace — `3es-solar-costing/`

- Separate Next.js 15/React 19 TypeScript application with PostgreSQL, Prisma, Zod, bcrypt, ExcelJS, Python/ReportLab for PDFs and email scripts. `next.config.ts` supports `NEXT_PUBLIC_BASE_PATH`, used as `/workspace` in production; the local app usually runs at `http://127.0.0.1:3100` without that prefix.
- Prisma schema and migrations: `prisma/schema.prisma`, `prisma/migrations/`. Key models: `AppUser`, `Component`, `SupplierPrice`, `PackageTemplate`, `CommercialDefaults`, `Project`, `CostingRevision`, `Quotation`, `ProposalReview`, `AdminNotification`, `WebsiteInquiry`, and `AuditLog`.
- Admin navigation: `src/components/admin-navigation.tsx` groups Sales, Projects and Configuration. Agent navigation is separately restricted. Do not hide a privileged page only with CSS; server authorization is required.
- Main paths: admin Project Costing `/`; agent Project Costing `/agent-calculator`; Solar Planner `/solar-planner`; Projects `/projects`; master component/pricing `/pricing`; package configuration `/itemized`; package overview `/packages`; pre-built builder `/prebuilt`; public catalog publishing `/publishing`; agents `/users`; proposal review under `/projects/[id]/approve` and `/solar-planner/quote/[id]`; send/view quotation `/quotations/[id]`.
- Common components: `src/components/agent-package-details.tsx`, `review-costing-details.tsx`, `proposal-insights.tsx`, `cost-breakdown.tsx`, `system-fields.tsx`, `configuration-fields.tsx`, `workspace-header.tsx`, `save-notification.tsx`, `request-loading.tsx`.
- Business engine is primarily in `src/lib/`; database/auth/mail/PDF operations are under `src/server/`; server actions/API routes enforce permissions and calculate authoritative totals. `getCatalog()` loads maintained database components, prices and package templates.
- PostgreSQL quantities/prices and historical costing snapshots are **not** in Git. Code and reference seed data alone do not reproduce the latest live master catalog, package defaults, commercial settings, users, customer projects or published catalog. Request authorized access to an appropriate sanitized database or inspect current records read-only. Do not assume a seed script is safe to run against production.

### Shared model

`shared/solar-energy.ts` is used by both apps. The admin Dockerfile must include this sibling directory in its build context. Be careful not to create diverging copies of shared formulas.

## 4. Product flows and access

### Admin

Admins configure master components/prices, inverter/battery presets, packages and commercial terms; build costing estimates; manage projects and revisions; review agent requests; issue final quotations after assessment and inspection; manage users; publish a safe package catalog; configure pre-built packages.

Project details show major equipment, selling price, financial breakdown and categorized materials with subtotals. Review Costing shows the **saved revision's** internal package costing and itemized materials, including direct cost, adjustments, markup, selling price and profit. Admin commercial and material quantity adjustments in Project Costing are whole numbers where enforced by `whole-adjustments.ts`; do not generalize this to every stored quantity or every screen without checking.

### Agents

Agents can use Solar Planner, see published/configured package summaries, access their allowed inquiries/projects and use the agent Project Costing flow. They may adjust supported system selections such as inverter, panel count, layout, PV strings and battery, subject to maintained configuration and brand rules. System/material prices and commercial calculations must be rebuilt server-side; agents must not be able to submit arbitrary internal prices, markup, contingency, cost, profit or privileged settings.

The current agent Review Proposal is **read-only**. It shows a compact “Your System” card next to the selling price, plus estimated savings/payback insight; it does not show the itemized materials/cost breakdown or admin-only commercial details. Update the system by returning to the relevant planner/calculator; draft restoration uses browser/session state. Server actions independently derive or validate protected values; disabled inputs alone are not a security boundary. Agents can prepare/send their initial proposal and request admin review, subject to ownership. Do not restore “Change System” or make review fields editable for agents without a new decision.

Agent creation uses a generated temporary password delivered by email; the account is activated after mail server acceptance and requires a password change on initial sign-in. Admin password reset rotates the password and session version. Email acceptance is not proof of delivery. A previous Brevo event showed a recipient blocked due to a blacklist; contacts and transactional suppression lists can differ. Investigate provider status instead of exposing password hashes or retrying blindly.

### Proposal and revision stages

- A public inquiry/agent's proposal is preliminary. Final system design, equipment and price require site assessment and admin approval. Agent review and request-for-review do not constitute final engineering approval.
- Admin follows project/costing review, confirms equipment/warranties/payment/tax and required review/assessment for a final proposal. See `src/app/projects/[id]/approve/actions.ts`; the current proposal template supports **one inverter group with one inverter**, not the full earlier proposed multi-inverter workflow.
- `CostingRevision.snapshot` retains inputs, calculation and price history; `Quotation.document` is the customer-facing snapshot. Maintain existing quotes and approvals when masters, package defaults or commercial settings change.
- A quotation for an older revision must not be sent as if it represented a newer one. Route users to create/view the latest proposal; recheck revision and authorization server-side.
- Projects, proposals and review requests were consolidated under Projects tabs with search, sorting and pagination. Admin notifications include ecommerce inquiries and agent review requests. A new website inquiry gets an **Action Needed** state until a proposal email is accepted for the client, not proof of final delivery.
- The quotation page offers PDF download, email to the client and agent admin-review request. Sender is `sales@3esolarph.com`, display name **3Es Solar Sales**; quote emails BCC `admin@3esolarph.com` and CC the originating agent where applicable. Preserve user-readable transaction statuses and distinguish accepted, partial, failed and uncertain delivery. Do not send a real email as a test without permission.

## 5. Master data and package configuration

- Component records have category, unit, brand, model/name and type-specific editable fields. Category is the first editor field; the displayed component name can be derived from brand/model and may be optional when a model exists. Inverters display **Brand - kW - Model**; battery labels use brand/capacity/model when known. Inverter and battery choices are grouped by brand.
- Keep current prices as separate supplier-price records with status/source and history. `Pending`, estimated and confirmed data are different; a missing required price must not silently become zero. Models explicitly marked pending/unconfirmed are excluded from Project Costing choices; other pending fields are not automatically proof that the entire model is unconfirmed.
- The owner has updated many masters manually. Read local/prod data rather than replacing them with the old seed or prices from this document. `deye_ref_6kw` is a historical duplicate of canonical `inv6`; planner mapping in `src/lib/solar-planner.ts` resolves it. Do not create duplicate battery master entries such as Dyness PowerBrick SC or Pylontech Fidus Battery Plus FB-L-16.
- Inverter string limit is maintained per inverter, with provisional/verified status and source. Unknown limits must not be silently guessed; the user selects an integer through a dropdown bounded by the configured limit. The number of physical inputs is not the same as proof of MPPT current, voltage, panel/string sizing or compatibility. Obtain the exact manufacturer datasheet for each model/version and consider temperature-corrected Voc, Vmp, Isc, operating current, phase, fusing and layout before final design. `src/lib/inverter-strings.ts` contains legacy fallback entries; verify their provenance and applicability before treating them as confirmed.
- Current calculator System Type UI defaults to **Hybrid**; **Grid-tied is disabled** until a dedicated grid-tied package/costing setup is ready. The user previously explored grid-tied systems, but those discussions do not mean the current calculator supports them.
- Master materials have explicit AC wire choices including 8, 14 and 22 mm²; PV DC wire choices 4 and 6 mm²; battery cables 35, 50 and 70 mm²; AC MCB/MCCB choices by rating (40/63/100/120 A); DC MCCB 120/160/250 A; DC MCB 25 A and 32 A; DC SPD 500 V and AC SPD 375 V. These are catalog/selection options, **not** a recommendation that a particular size, voltage or rating is suitable for a project. Select/verify by actual design, pole count, fault levels, code, conductor material, length, mounting and manufacturer specifications. AC breaker type is presented before the filtered model/rating choice.
- The owner asked that legacy generic wire/protection items be removed from selectable masters where dependencies allow; first identify all package/template references, migrate carefully and preserve historical snapshots. Never blindly delete dependent or historical data.
- Package Configuration is by system size and variant, independent of inverter type; it contains materials, quantities, row/string defaults, inverter/battery presets and commercial defaults. Available system sizes are based on completed/available package configurations. A package draft can be cloned from a completed package or started from scratch. 10 kW+ and 12 kW+ are distinct packages, not merely aliases.
- Package-specific `CommercialDefaults` records include markup, contingency, discount, extra, VAT, rounding and a **minimum proposal amount**. IDs for plus variants are `1010` and `1012`. A package without its own record may inherit common rates, but not another package's minimum. Never let changing a package's minimum update all packages.
- Exact package-match behavior attempts to apply another completed package's own defaults/commercials when the modified equipment/layout exactly matches it, while respecting user overrides. Read `package-match.ts`, `server/package-match.ts`, tests and current code before changing this logic.

### Observed package snapshot, not a current price list

On 29 December 2026, a read-only local audit found these priced default configurations; production and local reference-data fingerprints matched at that time. Prices, panel/battery defaults and availability may have changed since. Confirm from the database before quoting:

| Package | 620 W panels | Batteries | Example configured selling price |
| --- | ---: | ---: | ---: |
| 6 kW | 10 | 1 | ₱350,000 |
| 8 kW | 16 | 1 | ₱430,000 |
| 10 kW | 18 | 1 | ₱480,000 |
| 10 kW+ | 24 | 2 | ₱665,000 |
| 12 kW | 24 | 1 | ₱555,000 |
| 12 kW+ | 27 | 2 | ₱715,000 |

The owner previously chose 24 panels in three strings of eight for a 12 kW discussion. This does not validate all current package variants or any actual string design. Check current layout records and the exact inverter's electrical specifications.

## 6. Costing and material computations

- Money is generally stored/calculated as integer **centavos**, with integer basis points for percentages and explicit rounding. Quantity precision and validation vary by path; inspect code. `src/lib/calculations.ts` is the financial/mounting foundation; `costing.ts` and `six-kw-itemized.ts` assemble project lines.
- Standard sequence: direct line cost; contingency as a percentage of direct; add extra costs; markup (percentage of adjusted cost or fixed amount); subtract discount; floor raw price at zero; round upward by configured increment; apply package minimum to final total including VAT; compute VAT and profit. Percentage steps round half-up to a centavo. `profit = selling before VAT − adjusted cost`; markup is not the same as gross margin. The minimum can produce an adjustment after rounding; use actual code and tests for exact behavior.
- General schema fallback is 25% markup and ₱5,000 upward rounding, but maintained **per-package database settings override it**. The owner has made project-specific decisions such as 18% markup or 4% contingency; do not turn those into universal defaults. VAT `0` is a configurable calculation value, not a declaration of VAT exemption.
- Mounting planning model: 2.4 m rails, two runs per row, panel width 1,134 mm, 20 mm gap, 100 mm row end allowance, support spacing 1,200 mm, balanced rows, no offcut reuse. For each row, `length = count*width + (count-1)*gap + endAllowance`; rails `2*ceil(length/2400)`, L-feet `2*(ceil(length/spacing)+1)`. Across rows: mid clamps `2*(panels-rows)`, end clamps `4*rows`, splices `rails-2*rows`. `mountingSuggestions` keeps reviewed package minimums and preserves manual overrides in applicable paths. These are preliminary material allowances; real roof geometry, rail orientation, wind/structure and panel clamp zones require manufacturer/site validation.
- User agreed a provisional string allowance: **25 m PV cable per string**, **one DC MCB**, **one DC SPD**, **two connectors / one pair** per string. The code handles combined cable and split positive/negative rows differently; split conductors may be scaled from their configured reference rather than blindly assigning 25 m to each. Check actual configured units and quantities to avoid doubling wire or connectors. Protection device count/rating and cable length must be validated for the actual installation.
- Battery count drives battery cable/lug allowances based on the package baseline. **DC battery MCCB quantity equals battery count** in the existing rule. This is a costing allowance, not proof that an MCCB rating or topology is safe. `battery-materials.ts` preserves/scales appropriate quantities and handles zero batteries.
- The reference tier engine uses cumulative factors for installation lots 6/8/10/12/16 kW of 1/1.3/1.69/2.197/2.8561, rounded up to whole peso; inspect whether the chosen itemized model uses those legacy tiers or package-specific rows before applying them. Do not silently apply tiers twice.
- In the pre-built builder, optional panel/battery add-ons are explicit and additional related material allowances can be included/excluded to prevent double counting. It uses shared masters and package layout/reference rules. The user asked for assembled inverter/combiner/protection/enclosure/cable-tray packages; current implementation is admin-side. Do not claim a public storefront or safe plug-and-play design is already complete.

## 7. Solar estimates, ROI and limitations

- Usage profiles: Balanced **50% daytime**, Night Time **25% daytime**, Day Time **75% daytime**. Public inquiry explains the profiles and asks for consent; planner carries the recommendation/profile when applicable.
- Shared average-day model: monthly bill / rate / 30 gives kWh/day; 0.24 kWh/day (10 W continuous) is treated as grid import; split remaining load into day/night; panel generation = panel kWp × peak sun hours × performance × (1 − shading); serve daytime load then charge batteries with remaining solar. Battery capacity assumes 90% usable energy, and 90% charge and 90% discharge efficiencies. Check exact `shared/solar-energy.ts` arithmetic and limits.
- Default illustrative assumptions used in the portal/package sheet: **₱16/kWh, 4.5 peak sun hours, 85% performance, 10% additional shading, balanced use**, 30-day month and 10 W continuous grid import. Applying 10% shading after 85% performance is the current code; do not accidentally combine/change it without a decision. ROI/payback is sensitive to all assumptions.
- Simple payback = customer-facing system price / annual estimated savings; annual simple return = annual savings / price, if explicitly presented. This is not an IRR or a guaranteed financial return. Distinguish markup from margin and bill savings from net investment profit.
- When an actual customer bill/profile is saved from Solar Planner, display and compute from that saved estimate. When none is saved, Review Proposal and package sheets can show a **clearly labelled hypothetical** example based on the selected system. `illustrativeBalancedBill` chooses a rounded bill for balanced use that leaves approximately the model's baseline import; no suitable example is shown when essential panel/battery capacity is missing. A small modeled after-solar amount is **not a guaranteed minimum bill**. Different packages may use different example bills, so compare them at the same customer bill and profile.
- Package ROI audit on 29 December 2026 checked all six then-configured defaults and several panel/battery/profile variations; 6 kW with 10 × 620 W, one ~16 kWh battery and a hypothetical ₱9,000 balanced bill modeled ~₱115 energy charge after solar. This is a model demonstration, not a promise or an actual customer bill.
- Critical limitations: average-day model does not simulate time-of-use load, inverter clipping, export/net-metering credits, fixed utility charges, outages, seasonal/weather variability, system degradation, maintenance, equipment replacement, financing or changes in tariffs. Battery charging, temperature and system losses are simplified. Actual bill, savings and payback can differ substantially. Do not imply suitability based only on monthly kWh; site survey, usage profile, electrical limits and quotation terms still matter.

## 8. Public inquiry, publication and email integration

1. An admin reviews and explicitly publishes complete priced generic offers. `PackageTemplate` holds `public_catalog_current`; publication is a versioned snapshot with audit/restore. The public API contract must not expose supplier costs, margin, internal pricing, credentials or customer details. Changes to master prices do not automatically republish the public catalog.
2. Public website reads the private catalog endpoint with its own token, validates response and has a short-lived last-good cache; if authorization/publication fails, offers can be hidden. The website calculator compares **published starting packages**, while the internal Solar Planner can consider upgrades, so recommendations may differ.
3. Inquiry form collects name, email, Philippine phone, address/city/province, property, optional bill/message, energy profile, recommended and preferred package and explicit privacy consent. Server validates and recalculates applicable estimates; stale published catalog revisions are rejected.
4. Website writes inquiry and persistent outbox record in SQLite in one transaction, then attempts private delivery. Admin endpoint validates token and payload, creates `WebsiteInquiry`, customer, ecommerce project and notification idempotently by reference/digest. Owner account is `sales@3esolarph.com` (created inactive with unusable credential if missing). Failed handoffs remain pending and are retried by supported flow; never delete real inquiries to clear a queue.
5. A successful inquiry page thanks the customer and confirms receipt/reference. **Do not claim that an instant proposal is automatically emailed:** current inquiry code creates a request and admin/agent prepares and sends the proposal. The owner has expressed interest in instant proposals, so treat automation as a future change requiring explicit implementation and tests.
6. Catalog, inquiry and retry endpoints use separate configured secrets, private networking and authorization checks. Secret names are documented in `.env.example`, `3es-solar-costing/.env.example` and `docs/PUBLIC_WEBSITE_REBUILD.md`. Never put secret values, SMTP passwords, SSH keys, session secrets, customer data or unredacted logs into code, this document or Git.
7. Email sender is the company sales address with 3Es branding/logo and contact links. Brevo SMTP has been used; a sender/domain must be validated and suppression/bounce issues handled. A server accepting mail is not proof that the recipient received it. Preserve partial-recipient semantics and avoid duplicate resends.

## 9. UX and presentation agreements

- Desktop and mobile layouts should share the same visual system. Mobile navigation must be usable; form inputs should be at least 16 px on mobile to avoid iOS focus zoom. Avoid clipping, low-contrast totals, excessive whitespace, tiny default textareas or desktop-only controls.
- Use title case consistently, e.g. **View Full Cost Breakdown**. Navigation labels include **Projects** (not Saved Projects) and **Package Configuration** (not Itemized Components/Commercial Defaults as separate top-level modules).
- Show clearly grouped components and subtotals; retain important system and cost information in project details. Admin sees cost/profit; agent/client views must not receive them in HTML, RSC payloads, APIs, exports, PDFs or email.
- Project basic details should stay visible; panel rows and PV strings appear as two columns under panel count when space permits. Do not reintroduce removed boilerplate warning blocks without a specific need; preserve essential engineering/quote disclosures in appropriate concise places.
- Review Proposal uses aligned information notices: initial proposal requires assessment/approval; agent's review is read-only with a direct link to the correct editing workflow. Agent's system summary and estimated selling price sit side by side on desktop, stacked on mobile. Savings/payback card replaces redundant equipment fields for agents.
- Save/transaction feedback uses a branded modal in `save-notification.tsx`; API/action loading has a branded indicator. Keep status language understandable to nontechnical users. Include error/partial-send states and prevent accidental duplicate operations.
- Customer PDFs/package sheets should look premium and use the brand; a package sheet supports summary-only or full detail, download or email. Public package descriptions use generic major equipment and approved default pricing, not internal supplier costs. Client proposals emphasize savings, payback and long-term value in plain language, with clear assumptions, payment, applicable warranty and site-assessment caveats.
- Use actual installation photos only when authorized; do not misrepresent edits or expose personal addresses, account numbers, bills or people without permission. Generated illustrative imagery should be labelled where needed. Preserve original user-provided files.

## 10. Local development and checks

From repository root:

```bash
npm ci
npm test
npm run typecheck
npm run dev
```

Public dev usually serves port 3000. Development and production build directories are separated by `next.config.ts`/`scripts/dev.mjs`; avoid running a production build over a live dev cache. If Next.js reports a missing chunk, inspect running process/dist-dir alignment and clear only stale generated build artifacts when safe; do not delete data.

For the workspace:

```bash
cd 3es-solar-costing
npm ci
npm run db:generate
# Configure a LOCAL .env using .env.example and a local PostgreSQL database.
docker compose up -d db
npm run db:migrate
# Seed only a new disposable database after reviewing what each seed changes.
npm run dev
npm test
npm run typecheck
```

The documented Compose DB maps localhost port 5433 by default, but the owner's machine has used another local port. Do not assume a port or that the running DB is local: check the configured hostname and target before any data mutation. The public site and workspace have separate databases.

The root `npm test` may discover admin tests as well; the workspace test script explicitly runs `tests`. At the last pre-commit check, root tests passed **368 tests**, workspace tests passed **283 tests**, and both type checks passed. Counts can change. Build images for `linux/amd64` on a suitable build machine; production is resource-constrained and should not be used for heavy builds. Treat old README readiness statements as historical, not proof of readiness.

## 11. Deployment and operations

- Previously observed deployment: public site at `https://3esolarph.com`; admin under `/workspace`; separate Docker containers for public app, admin and PostgreSQL on a private network. Names, releases, aliases and reverse proxy configuration are operational facts that can change; inspect the host rather than hardcoding an old image ID or hostname.
- Public website and workspace communicate over private Docker networking. The admin must resolve under the configured private catalog/inquiry hostname and the website under the configured retry hostname. A missing admin network alias previously broke resolution; verify DNS and authenticated service-to-service requests after any container replacement.
- Typical safe deployment: inspect current image/config/network/ports, schema state, logs, disk/RAM; take and verify a restrictive backup of both relevant databases when appropriate; build on a separate machine; run migrations only after reviewing compatibility; start a candidate on a local temporary port; health-check; switch with rollback; verify public homepage, admin login, private published catalog and inquiry validation without creating/sending a real inquiry; inspect logs and queued outbox; remove temporary candidate artifacts. Preserve persistent Docker volumes.
- Keep at least an appropriate verified rollback backup and avoid filling the server with repeated images/dumps. Do not delete backups solely because they are old without applying the owner's current retention instruction and ensuring a usable rollback. Do not copy local customer/user data over production; local-to-production reference sync should be scoped, compared, transactional and preserve production projects, approved quotations, audit history and credentials.
- A previous authorized reference sync changed only a Pylontech battery record and a 10 kW preset; the two databases' reference fingerprints subsequently matched. This is historical evidence, not a guarantee of present synchronization.
- Deployment and Git are distinct. A change can be live without a matching commit or vice versa. Before reporting, verify the actual running image, source/commit and service status. Do not claim delivery from SMTP acceptance or a successful HTTP response from an untested path.

## 12. Historical decisions and project-specific examples

These examples explain the owner's thinking, not default system data:

- **Vinco residential project:** roof layout, roof analysis, a proposed 24 kW system with 30 panels and 2 × 12 kW Deye CM3, battery/storage discussions, ₱1,020,000 selected proposal price, project-specific 4% contingency/18% markup, 4.5 sun hours/85% scenario and an assumed ₱16/kWh were discussed. Roof faces/angles, manufacturer mounting and detailed electrical validation matter; earlier illustrative layouts were questioned. Some Draw.io and generated documents exist outside the repository. Do not reuse the customer name, address, prices, roof dimensions or BOM as universal defaults or pretend the original load schedule is available if it is not supplied.
- **School grid-tied staged concept:** multiple meters, later a plan for 3 stages and 10 kW inverters, ₱275,000 per stage, panel and wiring pricing were discussed. This is a separate conceptual quotation, with phase, meter consolidation, conductor lengths, actual usage, tariffs, interconnection and AC protection requiring project-specific verification. Do not use it to enable current grid-tied costing automatically.
- User-supplied example pricing (e.g. 650 W panel ₱6,600, Tongwei panel ₱5,500, ATS ₱10,000, AC MCCB ₱1,800, AC cable ₱300/m, Deye battery ₱127,000) was specific to discussions and may be stale. Exact current suppliers, scope and voltage/rating must be checked. Never hardcode those examples over maintained current prices.
- Preferred marketing content: Facebook copy/reels should be friendly, inspiring and client-centric, invite people to explore solar via the website, emphasize premium components/workmanship and explain proposal/site-assessment limitations. Accurate project details and consent come before marketing claims.

## 13. Known limitations and priorities

- There is no guarantee that every requested feature in the original 30-section brief exists. Inspect route/component/server code and tests before promising advanced lifecycle management, procurement, supplier response comparison, multi-inverter quotation, electrical design validation or a complete off-grid/grid-tied workflow.
- The current proposal approval action explicitly supports only a single inverter group with quantity one; no multi-inverter customer PDF should be claimed without implementation and tests.
- System estimates and PV string-count input limits do not replace an electrician/engineer, manufacturer datasheet or local interconnection requirements. Some inverter/string source mappings and battery compatibility require fresh verification.
- The public site writes inquiries to an outbox and admin receives them, but no automatic customer proposal email is sent on form submission. A message promising an “instant proposal” would be inaccurate unless the workflow is actually built and verified.
- The current average-day savings model can be optimistic, especially near a nominally minimal bill. Fixed utility charges and clipping are omitted. Present assumptions and compare scenarios using the same input bill. The example shown for a manual project without a saved bill is calculated for the review screen using currently maintained battery specifications; it is not stored as `solarEstimate` or automatically added to the generated proposal PDF. Saved planner estimates follow the existing snapshot/PDF path.
- Agent access control must be checked server-side for every route, action and export. Do not leak financial data in HTML, page props, server component payloads, downloads, PDFs, browser storage or error messages.
- Production catalog publishing is explicit and may be stale until an authorized admin republishes. A Git push or deployment alone does not update the published catalog or production database.
- Agent credentials are emailed through SMTP; the past blocklist issue demonstrates that accepted/sent events do not guarantee delivery. Handle reset ambiguity without locking out a user or sending duplicate passwords.
- Large generated media and temporary client-document previews are ignored in Git; local-only files, credentials and databases do not follow the repository to a cloud AI. Obtain a suitable sanitized copy only with authorization.
- Security, privacy, retention, accessibility, resilience, engineering design, legal terms and operational readiness require continued review; do not infer certification or production completeness from a successful build.

## 14. Suggested first steps for an incoming AI

1. Confirm the requested task, repository revision, branch, runtime target and whether local or production behavior is in scope. `git status -sb` and inspect relevant routes.
2. Read `3es-solar-costing/AGENTS.md`, this file, the relevant implementation and its tests. For ambiguous or conflicting historical guidance, identify the newer explicit agreement and current behavior.
3. For prices/packages, inspect current `Component`, active `SupplierPrice`, `PackageTemplate` and package-specific `CommercialDefaults` in the correct database **read-only**. Avoid exposing secrets or customer PII. Do not mutate or seed a live database without appropriate authorization and backup.
4. Implement with server-side authorization, preserve existing quotes and user data, and run focused tests plus appropriate project-wide checks. Check desktop/mobile rendering for UI changes.
5. For proposals or email, verify agent/admin boundaries, snapshot accuracy, PDF rendering, calculation consistency and delivery states; never send to a real customer merely to test.
6. Report what changed, how it was checked, what remains uncertain, and whether work is local, committed, pushed, published or deployed. Do not imply one of these states from another.
