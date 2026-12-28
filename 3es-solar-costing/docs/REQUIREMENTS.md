3ES SOLAR — FULL CODEX IMPLEMENTATION PROMPT
Baseline: v2.1.7

1. OBJECTIVE
Build a complete production-ready standalone project costing, procurement and quotation management application for 3ES Solar Panel Installation Services. Implement the actual business rules and master pricing established in our ChatGPT Project, not a generic solar calculator. Execute implementation, not merely a plan or prototype.

2. SOURCE DISCOVERY
Retrieve the ChatGPT Project named “3ES Solar – Project Costing & Quotation” and its conversations, especially the latest conversation containing the full 30-section Codex implementation prompt, the v2.1.7 update, Project Control Center and interactive hybrid calculator. Review earlier decisions on GoodWe grid-tied pricing, Deye packages, Solis supplier pricing, component-driven costing, 2.4 m rails, 25% markup, PHP 5,000 rounding, branded four-page proposals, supplier RFQs, same-brand batteries, cumulative 30% installation tiers, GoodWe hybrid integration v2.1.6 and Other Accessories v2.1.7.
Locate latest uploaded versions of 3ES_Master_Data.json, 3ES_Calculation_Rules.json, 3ES_Component_Master.xlsx, 3ES_Project_Calculator.html, 3ES_Documentation.md, generate_proposal.py, logo.png, example.json, README.md, and if available 3ES_Package_Templates.json, 3Es_Solar_6kW_Hybrid_Package_Proposal.pdf and 3ES_6kW_Hybrid_Sample_Proposal.pdf. Historical supplier sources: 3Es_Solar_Packages_Corrected.xlsx, DevSolutions CAVITE WAREHOUSE - Retail Pricing PUBLIC.xlsx, and GoodWe supplier pricing images in conversations. Look for 3ES_Update_v2_1_7.zip if available. Preserve originals in references/. Prioritize latest v2.1.7 master JSON, rules JSON, confirmed conversation decisions, HTML reference implementation, proposal generator/design, then historical workbook and supplier records. Conversation access does not guarantee binary attachment access: explicitly identify and request missing files. Never invent prices or specifications. Document source conflicts and obtain approval before changing confirmed rules.

3. ARCHITECTURE
Proposed stack: Next.js App Router, TypeScript, React, Tailwind, shadcn/ui or equivalent, PostgreSQL, Prisma, Zod, Auth.js or equivalent, ExcelJS, Python ReportLab existing generator or equivalent, Docker Compose, Nginx. Retain equivalent established repository technology where appropriate. Deterministic calculation engine independent of UI; decimal-safe arithmetic; server-side recalculation and authorization. No OpenAI API dependency for ordinary operations. Separate internal application, proposed costing.3esolarph.com, from existing Next.js/Docker/DigitalOcean/Nginx public website https://3esolarph.com. Do not disrupt or deploy to existing production without explicit approval.

4. MODULES
Project Control Center, project calculator, grid-tied/hybrid/customized projects, component master, supplier/pricing management, solar packages, customers, projects and quotation revisions, supplier RFQs, customer proposals, profitability reports, administration, audit logs.

5. DASHBOARD
Recreate seven actions: Open Project Calculator; New Grid-Tied Project; New Hybrid Project; Customized Project; Manage Master Pricing; Generate Solar Packages; Customer Quotation. Database-driven metrics including initial 20 inverter models, 44 components, projects, quotations, pending RFQs, default markup. Premium dark green, white and lime branding using official logo. Responsive accessible UI.

6. DATA MODEL
Normalize brands, suppliers, categories, components, inverter/panel/battery models, mounting, protection, cables, conduits, enclosures, accessories, labor, supplier price records/history, installation tiers, package templates, versioned rules, commercial settings, customers/sites, projects, inverter/battery groups, panel configurations, BOM, costing revisions, quotations/revisions, RFQs/responses, documents, users/roles and audit logs. Separate component identity from supplier prices. Multiple suppliers, effective dates, source, warranty, VAT status, confirmed/default/estimated/pending status. Preserve history. Seed from actual v2.1.7 JSON and Excel; no frontend hardcoded catalog.

7. INITIAL INVERTER PRICES (PHP)
GoodWe grid-tied: GW1500-XS-30 1.5kW 16000; GW3000-XS-30 3kW 19000; GW6000-DNS-30 6kW 25000; GW10K-MS-G30 10kW 40000; GW10K-MS-G40 10kW 42000.
GoodWe hybrid: GW3000-ES-20 3kW 35000; GW6000-ES-C10 6kW 40000; GW8000-ES-C10 8kW 58000; GW10K-ES-C10 10kW 65000; GW12K-ES-C10 12kW 75000.
Deye hybrid: 6kW 44000; 8kW 61000; 10kW 79000; 12kW 88000; 16kW 125000. Exact models pending.
Solis hybrid: S6-EH1P6KL-PLUS 43000; S6-EH1P8KL-PLUS 62000; S6-EH1P10KL-PLUS 72000; S6-EH1P12K03-NV-YD-L 84000; S6-EH1P16K03-NV-YD-L 115000. Public retail references from DevSolutions Cavite Warehouse, not installer quotations. Reconcile all with master JSON.

8. BATTERIES
Default same brand as hybrid inverter. GoodWe GW16.1-BAT-LV-G10 PHP120000; nominal 16.1kWh reference inferred from model, actual Ah/voltage/warranty/compatibility pending. Deye/Solis preferred 314Ah 51.2V PHP118000 generic budget, not confirmed brand-specific supplier quote. Multiple batteries or zero where appropriate; allocate by inverter group; explicit approval for alternatives; record BMS compatibility, model, energy, voltage, Ah. Same brand does not prove compatibility. Existing mixed-brand export restriction: extend only with independently reviewed groups and compatibility approval.

9. PANELS
Default 620W, PHP7000, width1134mm. Support multiple models, brand/model, dimensions, Voc/Vmp/Isc/Imp, temperature coefficients, series fuse rating, quantity and price. Compute kWp. Suggest quantities from presets; validate actual electrical specifications.

10. PRESETS
Use exact master JSON templates. Hybrid references (kW: panels/batteries): 3:7/1; 6:10/1; 8:14/1; 10:18/1; 12:24/2; 16:36/1. Editable variants without battery, one/two batteries, expanded PV and custom quantities. Preliminary budget presets only.

11. MOUNTING
2.4m rails exclusively; 4.8m historical only. Default width1134mm, gap20mm, total end allowance100mm per run, two runs per row, support spacing1.2m. Balance rows unless custom layout. Per row with k panels, L=(k*width+(k-1)*gap+100)/1000 meters; rails=2*ceil(L/2.4); L-feet=2*(ceil(L/spacing)+1). Total mid clamps=2*(panels-rows), end clamps=4*rows, splicers=rails-2*rows. No offcut reuse by default. Manual overrides and visual layout preview. Validate roof structure, wind loading and manufacturer requirements.

12. BASE COMPONENT COSTS PHP
2.4m rail 550/pc; L-foot75/pc; mid clamp45/pc; end clamp45/pc; splice75/pc; DC MCCB1750/pc; AC MCB900/pc; DC MCB900/pc; AC SPD750/pc; DC SPD750/pc; ATS/MTS3000/pc; PV cable6000/lot; HDPE conduit5000/lot; AC wires5000/lot; battery wires4000/pc; enclosure/gutters6000/lot; Other Accessories3000/lot; labor10000/lot. Export meter and parallel accessories pending unless confirmed. Never silently substitute zero for required pending prices.

13. INSTALLATION TIERS
Up to 6kW 1.0; 8kW 1.3; 10kW 1.69; 12kW 2.197; 16kW 2.8561. Tier cost=ceil(base*1.30^tierIndex), whole peso, avoid floating point artifacts. Apply to electrical protection, cables, conduits, enclosures, labor, installation accessories. Exclude inverters, batteries, panels and mounting hardware. Intermediate capacity uses next higher tier; above16 use highest tier with manual review. Multi-inverter lots sum independently tier-priced budgets per inverter; shared protection and battery wire use highest selected inverter tier, with manual override. Never tier by combined AC capacity.

14. OTHER ACCESSORIES
ID other_acc, category Installation_Accessories, unit lot, baseline3000. Tiers 3000/3900/5070/6591/8569. Combined project lot sums per-inverter budgets; two16kW=17138. Include all project types and supplier RFQ; manual quantity/price overrides. Miscellaneous cable ties, glands, lugs, ferrules, fasteners, sealants and consumables not separately itemized.

15. ELECTRICAL BOM
Preliminary defaults: AC MCB and AC SPD two each per inverter; DC MCB and DC SPD one each per PV string; DC MCCB one per project if batteries present; ATS/MTS one per hybrid project; battery wires by battery count; installation lots one combined lot. All editable. Support allocation per inverter group. Require review of battery overcurrent protection, breaker ratings, SPD, cable ampacity/voltage drop, parallel requirements, export control, grounding and PV strings. Verified hybrid PV string count required before confirmation. Not final electrical design.

16. INTERACTIVE CALCULATOR
Sections: customer/project, inverter groups, panels/batteries, mounting/electrical, detailed BOM, commercial settings, financial summary, payment terms, confirmation/export. Live calculations, automatic quantities and prices, manual overrides and reset individual/all, custom BOM items, collapsible categories, sticky financial summary, draft/duplicate/compare, revisions, restore, snapshot import/export. Distinguish automatic and overridden values. Warn missing prices and unverified assumptions. Server validates all totals.

17. FINANCIAL ENGINE
Default 25% percentage markup; fixed alternative; contingency0%, discount0, VAT0% preliminary only; upward PHP5000 rounding. Subtotal=qty*unit cost; direct=sum; contingency=direct*rate; adjusted=direct+contingency+extra; markup=adjusted*rate or fixed; raw=max(0,adjusted+markup-discount); sell before VAT=ceil(raw/5000)*5000; VAT=sell*rate; final=sell+VAT; profit=sell-adjusted; margin=profit/sell*100. Show rounding adjustment. Handle invalid/zero values and negative profit. VAT configurable, not assumption of exemption.

18. PROJECT LIFECYCLE
Draft, costing in progress, pending technical validation, pending supplier pricing, costing approved, quotation generated/sent, accepted/declined, procurement, installation scheduled/in progress, commissioned, completed, cancelled. Customer contacts, site, reference, notes, validity, responsible personnel. Unique project/quote references. Immutable approved revisions snapshot equipment, quantities, prices, supplier references, overrides, rule version, commercial settings, price, payment terms and approvals. New master prices never change historical approved quotes. Authorized new revisions only.

19. INTERNAL XLSX
Native workbook with project/customer/system, detailed BOM category/brand/model/spec/qty/unit/auto and overridden and applied costs/subtotal/supplier/status, financial summary contingency/markup/discount/rounding/VAT/selling price/profit/margin. Formulas reconcile approved totals. Professional PHP formatting, print settings, frozen headers. Authorized internal access only.

20. SUPPLIER RFQ XLSX
Positive material quantities only; exclude labor/services, zero quantities, internal prices/subtotals, markup, selling price, profit/margin. Include component, preferred brand, specification, qty/unit, blank offered brand/model, quoted unit price/subtotal, availability, lead time, warranty, remarks. Include Other Accessories and same-brand battery policy. RFQ entire project or selected supplier/categories; record responses and compare; explicit approval before master price update.

21. CUSTOMER PDF
Use generate_proposal.py, logo.png, example.json and original proposal PDF. Preserve premium four-page A4 design: page1 dark green/lime cover, logo, customer/site, inverter/PV/storage metrics; page2 equipment and scope, installation, commissioning, after-sales; page3 equipment and applicable confirmed warranties, terms and pending specs; page4 approved selling price, VAT, payment breakdown, delivery/installation, validity, acceptance/contact. Default 50% acceptance/50% complete delivery, configurable milestones. Registered name 3ES SOLAR PANEL INSTALLATION SERVICES; https://3esolarph.com; sales@3esolarph.com; https://viber.me/639272061608. No internal prices/profit. Grid-tied omit battery sections. Extend existing single-battery/numeric Ah-voltage generator to support multiple groups and pending specs without fabrication. Check rendering, clipping, totals and quantities.

22. PACKAGES
Generate and compare packages across brands/capacities, configure panels/batteries/commercial settings, selling prices/profit/margin, reusable templates, publish/deactivate, export price lists, create quotations. Same engine, no duplicate formulas.

23. MASTER PRICING UI
Search/filter category/brand/supplier, inline/bulk editing, Excel/JSON import/export, history/effective dates/comparison/status, configurable tier rates and commercial defaults for admins, impact preview and confirmation before changes.

24. REPORTS
Project cost vs sell, profit/margin by project/brand/capacity, quotation pipeline/acceptance, price changes, supplier comparisons, procurement. Distinguish estimated, approved, committed and actual; never present projected profit as realized.

25. SECURITY
Proposed roles administrator, costing engineer, sales, procurement, read-only reviewer. Admin manages configuration/users; costing engineers prepare estimates; sales customer-facing quotes; procurement RFQs/responses. Restrict internal prices/profit. Server-side authorization, secure sessions/cookies, password hashing if applicable, CSRF protection, input validation, rate limits, audit logs, safe uploads, spreadsheet formula injection protection, secure downloads, environment secrets, backup/restore. No public internal data.

26. UX
Modern enterprise sidebar, desktop-first costing, mobile review, premium branding, accessible forms/tables, clear statuses, efficient entry, live summary, loading/empty/error states, destructive confirmation, unsaved warnings. Functional controls, no placeholder dashboards.

27. TESTS
Verify 20 inverters/44 components and provenance; 25% markup; upward5000 rounding; contingency before markup; discount before rounding; VAT after rounding; profit excludes VAT; brand battery prices; allocation; no auto grid-tied battery; 2.4m rails; mounting formulas; 30% tiers; accessory tier amounts; 2x16kW accessories17138 and 6+8kW6900; overrides; missing price blocks confirmation; immutable approved quotes; RFQ excludes labor/internal pricing; PDF excludes internal finances; XLSX formulas reconcile; PDF renders without clipping; access control.
Historical regression fixture: one Deye6kW, 12x620W panels, one battery, two rows, two strings, contingency8%, markup10%, down payment60%. Approved direct303910, adjusted328222.80, sell365000, profit36777.20. Preserve historical approved BOM and totals, not recomputed mounting assumptions. This predates Other Accessories; new v2.1.7 estimate includes3000 accessories and recalculates. Do not retroactively alter quotes. Retrieve exact historical snapshot from conversation.

28. DEPLOYMENT
Multi-stage Dockerfile, Compose, PostgreSQL, persistent database/document volumes, PDF service if needed, health endpoint, .env.example, migrations/seeds, Nginx example, HTTPS instructions, backup/restore scripts, dev/prod run instructions. Private DB port, separate app port/database/container names. No production deployment or infrastructure changes without approval.

29. DOCUMENTATION AND REPOSITORY
Create AGENTS.md, README.md, REQUIREMENTS.md, ARCHITECTURE.md, DATABASE_SCHEMA.md, BUSINESS_RULES.md, CALCULATION_ENGINE.md, SOURCE_REFERENCES.md, IMPLEMENTATION_PLAN.md, TESTING.md, DEPLOYMENT.md, SECURITY.md, CHANGELOG.md. AGENTS.md permanent business/development guidance. SOURCE_REFERENCES.md records conversation references, filenames/versions, rule provenance, supplier pricing sources, unverified specs, missing files, conflicts and approval decisions. Preserve original references. Use version control. Suggested layout: docs/, references/v2.1.7/, references/proposals/, src/app/, src/components/, src/features/, src/lib/, src/server/, prisma/migrations/, prisma/seed.ts, services/proposal-generator/, tests/unit/, tests/integration/, tests/e2e/, docker/.

30. EXECUTION
Inspect repository, retrieve conversations, locate sources, verify latest version, document gaps/conflicts and establish plan/acceptance criteria. Then implement phases: source reconciliation; repository/schema; master import/admin; deterministic engine/tests; dashboard/calculator; customer/project persistence; XLSX/RFQ; PDF; packages/suppliers/reports; auth/security/audit; E2E/reconciliation; Docker/docs. Do not stop at planning. Make reasonable technical decisions independently, document them; obtain approval for business rule/price/procurement/default or production infrastructure changes. Never fabricate missing data or claim untested features complete. Deliver working source, migrations/seeds, test results, local environment, Docker configuration, sample internal XLSX/RFQ XLSX/branded PDF, completion matrix, limitations, outstanding decisions and deployment readiness assessment.

The architecture, roles, reporting and expanded lifecycle are proposed enhancements beyond existing v2.1.7. Preserve confirmed rules and distinguish proposals from existing functionality. Use the full prior conversation prompt as supplementary detailed requirements wherever accessible.
