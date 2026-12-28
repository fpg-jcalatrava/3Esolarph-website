# 3ES Solar v2
Open HTML in a browser. The embedded JSON is the initial master; import/export master JSON to persist changes. Excel is a review/editing reference, not directly imported. Update JSON explicitly after Excel changes. Rules and templates JSON are reference extracts; edit the corresponding objects in the full master JSON to apply them. Save project snapshots as JSON and reopen them using the project file input.

Default prices retained from v1. Historical BOM sheet preserves all 120 source rows, including inconsistent meter/lot prices; these are not active defaults. Deye models pending; GoodWe strings are estimates. Hybrid strings require manual entry. Battery protection and transfer quantities are budget assumptions, not wiring designs. Mixed inverter costing does not establish electrical compatibility. Rail pricing estimated; no offcut reuse. Extra catalog items default to zero quantity and can be manually overridden. Only one panel and one battery model per estimate in this release. Supplier price selection uses first Default/Estimated/Pending record for each ID; edit status/order in JSON. Quotation template carried forward unchanged.

## v2.1 — Solis
Five standalone Solis hybrid models added from DevSolutions public retail list, SOLAR MATERIALS rows 26–30. Default pricing means active costing reference, not confirmed installer cost. VAT inclusion unknown. Same-capacity Deye panel/row/battery presets are provisional budget placeholders; string counts require manual entry. Preassembled bundles not included.

## v2.1.2 — Rail standard
Use 2.4 m rails exclusively for new estimates; 4.8 m remains historical and has zero quantity even on imported snapshots. Existing snapshots recalculate using the new standard. Markup at that release: PHP 20,000 fixed per project.


## v2.1.3 — Commercial default
New estimates default to 25% markup on adjusted cost, before discount, rounding and VAT. Fixed markup remains optional. Existing snapshots retain saved commercial settings. Master schema version remains 2.1.

## v2.1.4 — Supplier RFQ and battery policy
Same-brand battery is the default procurement requirement for hybrid inverters. Preferred 314 Ah / 51.2 V is not a verified model for every brand. PHP 118,000 remains a generic budget reference; confirm actual model, price, warranty and BMS compatibility. Alternatives require explicit approval. The standalone calculator labels the battery automatically for a single hybrid brand; mixed hybrid brands require separate reviewed group estimates before RFQ or quotation export. Standalone supplier export is Excel-compatible CSV, excluding labor, zero quantities and internal prices. ChatGPT can generate native Excel RFQ from confirmed project data. Existing PDF generator is unchanged; pass confirmed battery brand/model to it. No direct PDF integration. Older snapshots retain commercial settings; current battery policy applies.

## v2.1.5 — Installation cost tiers
Use 6 kW baseline component prices and cumulative 30% increases at 8, 10, 12 and 16 kW. Round each estimated unit budget upward to whole pesos. Applies to electrical protection, cables, conduits, enclosures and labor only. All other prices and dynamic quantities remain unchanged. Replaces proportional scaling. Up to 6 kW uses baseline; intermediate capacities use next tier; above 16 kW uses highest tier with manual review. Multiple inverters: sum per-inverter lot budgets (PV cable, HDPE, AC wire, enclosure, labor); shared protection and battery-wire unit budgets use highest selected inverter tier conservatively, with manual overrides and review. These are estimates, not supplier quotes. Imported snapshots recalculate with current tier rules; preserve approved exports separately.

## v2.1.6 — GoodWe hybrid
Five GoodWe hybrid models added at user-supplied installer prices. GoodWe battery GW16.1-BAT-LV-G10 PHP 120000 automatically selected for GoodWe hybrid; nominal 16.1 kWh inferred from model designation, Ah/voltage and compatibility unverified. Deye/Solis retain PHP 118000 generic budget. Mixed hybrid brands require separate reviewed estimates; combined battery cost omitted and exports blocked. GoodWe presets are provisional; 3 kW uses 7 panels, one row, one battery; other sizes follow same-capacity hybrid presets. Verify strings manually. Older master/snapshot imports require migration to v2.1.6. All tier and commercial rules retained.

## v2.1.7 — Other Accessories
Other Accessories (other_acc, Installation_Accessories) is a PHP 3,000 estimated 6 kW baseline lot for all project types. Apply existing cumulative 30% tiers, rounding each inverter budget upward to whole pesos. Combine into one project lot with summed per-inverter budgets; quantity and unit price overrides remain available. Include positive quantities in supplier RFQ without internal prices. Covers miscellaneous consumables not already itemized. Older v2.1.6 snapshots migrate by adding the new component and recalculate; preserve approved exports. All other rules remain unchanged.
