'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Calculator as CalculatorIcon, Check, HousePlug, Settings2, Sun, Zap } from 'lucide-react';
import { EXTRA_BATTERY_PRICE, type EstimatorPackage } from '@/lib/solar';
import { estimateCustomSolar, recommendNearestPackage, lowestBillUpgrade, assessUpgrade, panelsForFullRecharge, maxAdditionalPanels, withinPvPlanningLimit, CUSTOM_SOLAR, EXTRA_PANEL_PRICE, COMPARISON_YEARS, systemPayback } from '@/lib/custom-solar';
import { AppliancePlanner } from '@/components/appliance-planner';
import { type ApplianceLoad } from '@/lib/appliances';

const pesos = (amount: number) => new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 0 }).format(amount);

export function Calculator({ options, initialPackage, initialMode = 'bill', initialLoads, initialHours }: { options: EstimatorPackage[]; initialPackage?: string; initialMode?: 'bill' | 'appliances'; initialLoads?: ApplianceLoad[] | null; initialHours?: string }) {
  const [mode, setMode] = useState<'bill' | 'appliances'>(initialMode);
  const [bill, setBill] = useState('');
  const [rate, setRate] = useState('16');
  const [daytime, setDaytime] = useState('50');
  const [shade, setShade] = useState('10');
  const [chosen, setChosen] = useState(options.some(p => p.slug === initialPackage) ? initialPackage! : 'recommended');
  const [configureOpen, setConfigureOpen] = useState(false);
  const [extraPanels, setExtraPanels] = useState<string | null>(null);
  const [extraBatteries, setExtraBatteries] = useState<string | null>(null);
  const profile = { bill: Number(bill), rate: Number(rate), daytimePercent: Number(daytime), shadingPercent: Number(shade) };
  const valid = bill.trim() !== '' && rate.trim() !== '' && Number.isFinite(profile.bill) && profile.bill >= 1 && profile.bill <= 1000000 && Number.isFinite(profile.rate) && profile.rate >= 1 && profile.rate <= 100;
  const recommendation = valid ? recommendNearestPackage(profile, options) : null;
  const selected = chosen === 'recommended' ? recommendation?.pkg : options.find(p => p.slug === chosen);
  const base = selected ? { panels: selected.panels, panelWatts: selected.panel_watts, batteries: selected.batteries } : null;
  const baseResult = valid && base ? estimateCustomSolar(profile, base) : null;
  const panelLimit = selected && base ? maxAdditionalPanels(selected.inverter_kw, base) : 0;
  const baseWithinLimit = selected && base ? withinPvPlanningLimit(selected.inverter_kw, base) : false;
  const recommendedConfiguration = chosen === 'recommended' ? recommendation : selected && valid ? recommendNearestPackage(profile, [selected]) : null;
  const economicUpgrade = recommendedConfiguration && (recommendedConfiguration.extraPanels > 0 || recommendedConfiguration.extraBatteries > 0) ? recommendedConfiguration : null;
  const panelCount = extraPanels === null ? economicUpgrade?.extraPanels ?? 0 : Number(extraPanels);
  const batteryCount = extraBatteries === null ? economicUpgrade?.extraBatteries ?? 0 : Number(extraBatteries);
  const upgradesValid = (extraPanels === null || extraPanels.trim() !== '') && (extraBatteries === null || extraBatteries.trim() !== '') && Number.isInteger(panelCount) && panelCount >= 0 && panelCount <= panelLimit && baseWithinLimit && Number.isInteger(batteryCount) && batteryCount >= 0 && batteryCount <= 1000;
  const upgraded = valid && base && upgradesValid ? { panels: base.panels + panelCount, panelWatts: base.panelWatts, batteries: base.batteries + batteryCount } : null;
  const customResult = upgraded ? estimateCustomSolar(profile, upgraded) : null;
  const panelCost = panelCount * EXTRA_PANEL_PRICE;
  const batteryMin = batteryCount * EXTRA_BATTERY_PRICE.min;
  const batteryMax = batteryCount * EXTRA_BATTERY_PRICE.max;
  const totalMin = (selected?.price_centavos ?? 0) / 100 + panelCost + batteryMin;
  const totalMax = (selected?.price_centavos ?? 0) / 100 + panelCost + batteryMax;
  const payback = customResult ? systemPayback(profile.bill, customResult.estimatedBill, totalMin, totalMax) : null;
  const manualUpgrade = extraPanels !== null || extraBatteries !== null;
  const lowerBillOption = customResult && customResult.estimatedBill > 1000 && upgraded && selected ? lowestBillUpgrade(profile, upgraded, selected.inverter_kw) : null;
  const optionPayback = lowerBillOption ? assessUpgrade(lowerBillOption.costMin, lowerBillOption.costMax, lowerBillOption.monthlySavings) : null;
  const optionSystemPayback = lowerBillOption ? systemPayback(profile.bill, lowerBillOption.estimatedBill, totalMin + lowerBillOption.costMin, totalMax + lowerBillOption.costMax) : null;
  const optionQuote = lowerBillOption && upgraded && selected ? new URLSearchParams({ bill, package: selected.slug, panels: String(upgraded.panels + lowerBillOption.extraPanels), watts: String(upgraded.panelWatts), batteries: String(upgraded.batteries + lowerBillOption.extraBatteries) }) : null;
  const quoteParams = new URLSearchParams({ bill, ...(selected ? { package: selected.slug } : {}), ...(upgraded ? { panels: String(upgraded.panels), watts: String(upgraded.panelWatts), batteries: String(upgraded.batteries) } : {}) });
  const resetUpgrades = () => { setExtraPanels(null); setExtraBatteries(null); };
  const profileChanged = () => { setChosen('recommended'); resetUpgrades(); };
  const fullChargePanels = upgraded ? panelsForFullRecharge(profile, upgraded.batteries, upgraded.panelWatts) : null;
  const updateBatteries = (value: string) => {
    if (!base || value.trim() === '') return;
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || !Number.isInteger(parsed)) return;
    const newCount = Math.max(base.batteries, Math.min(base.batteries + 1000, parsed));
    setExtraBatteries(String(newCount - base.batteries));
    if (newCount > base.batteries + batteryCount) {
      const needed = panelsForFullRecharge(profile, newCount, base.panelWatts);
      if (needed !== null) setExtraPanels(String(Math.min(panelLimit, Math.max(panelCount, needed - base.panels))));
    }
  };
  return <div className="finder">
    <div className="finder-choice-heading"><div><span className="finder-kicker">GET STARTED</span><h2>How would you like to begin?</h2></div><p>Choose the information you have handy. You can switch at any time.</p></div>
    <div className="finder-mode" role="group" aria-label="Choose how to find a solar system">
      <button type="button" aria-pressed={mode === 'bill'} onClick={() => setMode('bill')}><span className="finder-mode-icon"><CalculatorIcon size={22}/></span><span><strong>My electricity bill</strong><small>Find a package and explore savings</small></span><span className="finder-mode-check"><Check size={15}/></span></button>
      <button type="button" aria-pressed={mode === 'appliances'} onClick={() => setMode('appliances')}><span className="finder-mode-icon"><HousePlug size={22}/></span><span><strong>My appliances</strong><small>Find a fit for what you want to run</small></span><span className="finder-mode-check"><Check size={15}/></span></button>
    </div>
    <div hidden={mode !== 'appliances'}><AppliancePlanner options={options} initialLoads={initialLoads} initialHours={initialHours}/></div>
    <div hidden={mode !== 'bill'}><div className="estimator-layout">
      <section className="estimator-inputs finder-card" aria-labelledby="finder-bill-title"><div className="finder-section-heading"><div><span className="finder-kicker">YOUR ELECTRICITY USE</span><h2 id="finder-bill-title">Let’s start with your bill.</h2><p>We’ll suggest a solar system and estimate your savings.</p></div><span className="finder-section-icon"><Sun size={22}/></span></div>
        <div className="estimator-fields">
          <label className="field">Average monthly electricity bill<span className="input-prefix"><span>₱</span><input type="number" min="1" max="1000000" step="1" inputMode="decimal" placeholder="e.g. 10,000" value={bill} onChange={e => { setBill(e.target.value); profileChanged(); }} aria-describedby="bill-help"/></span><small id="bill-help">An average is fine if your bill changes each month.</small></label>
          <label className="field">When do you use the most electricity?<select value={daytime} onChange={e => { setDaytime(e.target.value); profileChanged(); }}><option value="20">Mostly in the evening</option><option value="50">A mix of day and evening</option><option value="70">Mostly during the day</option></select></label>
          <details className="estimator-details"><summary>Adjust estimate <span>Shade and electricity rate</span></summary><label className="field">How much shade falls on your roof?<select value={shade} onChange={e => { setShade(e.target.value); profileChanged(); }}><option value="0">Little or no shade</option><option value="10">Some shade</option><option value="30">A lot of shade</option></select></label><label className="field">Rate per kWh (₱)<input type="number" min="1" max="100" step="0.01" value={rate} onChange={e => { setRate(e.target.value); profileChanged(); }}/><small>Default: ₱16/kWh. Check your bill for a closer estimate.</small></label></details>
        </div>
      </section>
      <section className="finder-results" aria-label="Your package and savings estimate" aria-live="polite">
        {!valid ? <div className="finder-card estimator-message">{bill.trim() === '' ? 'Enter your monthly bill to see your solar estimate.' : 'Enter a monthly bill between ₱1 and ₱1,000,000 and a rate between ₱1 and ₱100 per kWh.'}</div> : !selected || !base || !baseResult ? <div className="finder-card estimator-message">No published packages are available right now. Please contact us for a custom assessment.</div> : <>
          {!upgradesValid || !upgraded || !customResult ? <div className="finder-card estimator-message" role="alert">{!baseWithinLimit ? 'This system needs a design review. Please contact us for an assessment.' : `Choose between ${base.panels} and ${base.panels + panelLimit} panels and at least ${base.batteries} batteries.`}</div> : <>
          <div className="finder-result-top"><div className="finder-result-heading"><div><span className="finder-kicker">YOUR SOLAR RECOMMENDATION</span><h2>{manualUpgrade ? 'Your customized system.' : 'A system sized for you.'}</h2><p>A starting point based on your electricity use.</p></div><span className="finder-result-icon"><Zap size={22}/></span></div>
            <div className="finder-system-size"><strong>{(upgraded.panels * upgraded.panelWatts / 1000).toFixed(2)} kWp</strong><span>solar panel system</span></div>
            <div className="finder-specs-row"><div className="finder-specs"><div><span>Solar panels</span><strong>{upgraded.panels} × {upgraded.panelWatts} W</strong></div><div><span>Inverter</span><strong>{selected.inverter_kw} kW</strong></div><div><span>Battery storage</span><strong>{upgraded.batteries} × {selected.battery_ah} Ah</strong></div></div><button type="button" className="finder-configure-icon" aria-label="Configure system" title="Configure system" aria-expanded={configureOpen} aria-controls="finder-configure-panel" onClick={() => setConfigureOpen(!configureOpen)}><Settings2 size={19}/></button></div>
            <div className="finder-system-cost"><div><span>ESTIMATED SYSTEM COST</span><small>For the complete system above</small></div><strong>{pesos(totalMin)}{totalMin !== totalMax && <>–<wbr/>{pesos(totalMax)}</>}</strong></div>
            <div id="finder-configure-panel" className="finder-configure" hidden={!configureOpen}><p>Change the number of panels and batteries to update your estimate.</p><div className="finder-configure-fields"><label className="field">Solar panels<input type="number" min={base.panels} max={base.panels + panelLimit} step="1" value={upgraded.panels} onChange={e => { const value = Number(e.target.value); if (e.target.value !== '' && Number.isInteger(value)) setExtraPanels(String(Math.max(0, Math.min(panelLimit, value - base.panels)))); }}/></label><label className="field">Batteries<input type="number" min={base.batteries} max={base.batteries + 1000} step="1" value={upgraded.batteries} onChange={e => updateBatteries(e.target.value)}/></label></div>
              {manualUpgrade && fullChargePanels !== null && <p className="finder-configure-advice">{fullChargePanels > base.panels + panelLimit ? `A full recharge after using 90% of the batteries would need about ${fullChargePanels} panels on the assumed average day, exceeding this inverter’s planning limit of ${base.panels + panelLimit}. A larger or different system needs assessment.` : upgraded.panels < fullChargePanels ? `About ${fullChargePanels} panels would be needed to fully recharge these batteries after using 90% of their capacity on the assumed average day. The current system may charge them only partly.` : 'The estimated panel capacity can recharge these batteries after using 90% of their capacity on the assumed average day.'} Actual charging depends on weather, appliance use and equipment limits.</p>}
              <button type="button" className="finder-configure-reset" onClick={resetUpgrades}>Restore recommendation</button></div>
          </div>
          {recommendation?.aboveRange && chosen === 'recommended' && <div className="finder-custom-notice"><strong>Your home may need a larger solar system.</strong><p>Your estimated energy use could require more panels than our listed systems can accommodate. Contact us for a tailored design.</p></div>}
          <div className="finder-savings-card"><div className="finder-savings-heading"><div><span className="finder-kicker">YOUR MONTHLY ELECTRICITY BILL</span><h3>What your bill could look like.</h3></div></div>
            <div className="finder-bill-cards"><div><span>YOUR BILL TODAY</span><strong>{pesos(profile.bill)}</strong><small>per month</small></div><div><span>ESTIMATED WITH SOLAR</span><strong>{pesos(customResult.estimatedBill)}</strong><small>per month</small></div></div>
            <div className="finder-savings-total"><span>Estimated monthly savings</span><strong>{pesos(customResult.savings)}</strong></div>
            <p className="finder-simple-note">Estimated energy charges only; fixed utility charges are not included.</p>
            <div className="finder-investment"><div><span>ESTIMATED SYSTEM COST</span><strong className="finder-investment-amount">{pesos(totalMin)}{totalMin !== totalMax && <>–<wbr/>{pesos(totalMax)}</>}</strong><small>System and estimated component costs.</small></div><div><span>ESTIMATED PAYBACK</span><strong>{payback ? payback.minYears.toFixed(1) === payback.maxYears.toFixed(1) ? `${payback.minYears.toFixed(1)} years` : `${payback.minYears.toFixed(1)}–${payback.maxYears.toFixed(1)} years` : 'Not available'}</strong><small>Based on your current bill minus the estimated bill with solar.</small></div></div>
            <div className="finder-ten-year"><span>ESTIMATED 10-YEAR TOTAL</span><strong>{pesos(totalMin + customResult.estimatedBill * COMPARISON_YEARS * 12)}{totalMin !== totalMax && <>–<wbr/>{pesos(totalMax + customResult.estimatedBill * COMPARISON_YEARS * 12)}</>}</strong><small>Estimated system cost + {pesos(customResult.estimatedBill * COMPARISON_YEARS * 12)} in electricity over 10 years. Without solar, the same bill would total {pesos(profile.bill * COMPARISON_YEARS * 12)}.</small>{totalMax + customResult.estimatedBill * COMPARISON_YEARS * 12 > profile.bill * COMPARISON_YEARS * 12 && <small>This estimated system could cost more over 10 years than continuing with your current bill.</small>}</div><p className="finder-simple-note">Assumes today’s rate and estimated bill stay the same for 10 years. Additional panels are {pesos(EXTRA_PANEL_PRICE)} each, including rails and accessories. Any other mounting, wiring, protection, labor and inverter changes are quoted separately. Additional batteries are {pesos(EXTRA_BATTERY_PRICE.min)} each; installation requirements are subject to confirmation.</p>
          </div>
          {customResult.estimatedBill > 1000 && <div className="finder-battery-card"><span className="finder-kicker">AN OPTION FOR A LOWER BILL</span><h3>Want to reduce your bill further?</h3>{lowerBillOption && optionPayback && optionSystemPayback && upgraded ? <><p>Add {lowerBillOption.extraPanels > 0 && <strong>{lowerBillOption.extraPanels} {lowerBillOption.extraPanels === 1 ? 'panel' : 'panels'}</strong>}{lowerBillOption.extraPanels > 0 && lowerBillOption.extraBatteries > 0 && ' and '}{lowerBillOption.extraBatteries > 0 && <strong>{lowerBillOption.extraBatteries} {lowerBillOption.extraBatteries === 1 ? 'battery' : 'batteries'}</strong>} to the system above.</p><div className="finder-bill-cards"><div><span>{manualUpgrade ? 'CURRENT SYSTEM' : 'RECOMMENDED SYSTEM'}</span><strong>{pesos(customResult.estimatedBill)}</strong><small>estimated per month</small></div><div><span>WITH THIS OPTION</span><strong>{pesos(lowerBillOption.estimatedBill)}</strong><small>estimated per month</small></div></div><div className="finder-investment"><div><span>ADDITIONAL COMPONENT COST</span><strong>{pesos(lowerBillOption.costMin)}{lowerBillOption.costMin !== lowerBillOption.costMax && <>–<wbr/>{pesos(lowerBillOption.costMax)}</>}</strong><small>Panels include rails and accessories; other work quoted separately.</small></div><div><span>PAYBACK FOR THIS ADDITION</span><strong>{optionPayback.paybackMin !== null && optionPayback.paybackMax !== null ? optionPayback.paybackMin.toFixed(1) === optionPayback.paybackMax.toFixed(1) ? `${optionPayback.paybackMin.toFixed(1)} years` : `${optionPayback.paybackMin.toFixed(1)}–${optionPayback.paybackMax.toFixed(1)} years` : 'Not available'}</strong><small>Based on {pesos(customResult.estimatedBill)} − {pesos(lowerBillOption.estimatedBill)} = {pesos(lowerBillOption.monthlySavings)} in extra monthly savings.</small></div></div><p className="finder-simple-note">Estimated full system cost: {pesos(totalMin + lowerBillOption.costMin)}{totalMin + lowerBillOption.costMin !== totalMax + lowerBillOption.costMax && <>–{pesos(totalMax + lowerBillOption.costMax)}</>}; whole-system payback: {optionSystemPayback.minYears.toFixed(1)}{optionSystemPayback.minYears.toFixed(1) !== optionSystemPayback.maxYears.toFixed(1) && `–${optionSystemPayback.maxYears.toFixed(1)}`} years, based on {pesos(profile.bill)} − {pesos(lowerBillOption.estimatedBill)} in monthly savings. Estimated 10-year cost including electricity: {pesos(totalMin + lowerBillOption.costMin + lowerBillOption.estimatedBill * COMPARISON_YEARS * 12)}{totalMin + lowerBillOption.costMin !== totalMax + lowerBillOption.costMax && <>–{pesos(totalMax + lowerBillOption.costMax + lowerBillOption.estimatedBill * COMPARISON_YEARS * 12)}</>}.</p>{lowerBillOption.costMax > lowerBillOption.monthlySavings * COMPARISON_YEARS * 12 && <p className="finder-simple-note">Although it lowers your monthly bill, this option is estimated to cost more over 10 years than the system above.</p>}{!lowerBillOption.reachesGridFloor && <p className="finder-simple-note">This is the lowest bill estimated within this inverter’s panel planning limit. A different inverter or system design may reduce it further and requires a quote.</p>}<p className="finder-simple-note">An estimated bill of {pesos(lowerBillOption.estimatedBill)} is not guaranteed. Weather, usage, charging and fixed utility charges affect the actual bill. Inverter and installation compatibility require assessment.</p><Link className="finder-link-button" href={'/request-quotation?' + optionQuote?.toString()}>Ask about this option <ArrowUpRight size={15}/></Link></> : <p>We can review a larger inverter or a different system design to see whether your bill can be reduced further. Contact us for a custom assessment.</p>}</div>}
          <div className="finder-support-card">
            <details className="finder-simple-details"><summary>Understand your estimate</summary><p>We compare the estimated system investment plus 10 years of remaining electricity bills and recommend the lowest total among the configurations considered. The comparison uses the listed additional component prices. The payback above is for the entire estimated system cost, based on your monthly savings.</p><p>Solar powers your home during the day. Energy left over can charge your batteries for evening use. Your estimate accounts for the sunlight available to charge them; a full charge is not guaranteed.</p>
              {batteryCount > 0 && <p>For this system, we estimate {customResult.solarRemaining.toFixed(1)} kWh of solar available for charging after daytime use and {customResult.batteryDelivered.toFixed(1)} kWh supplied by batteries toward {customResult.nightDemand.toFixed(1)} kWh of evening use. Fully replenishing all batteries after using 90% of their capacity would require about {(customResult.batteryCapacity / CUSTOM_SOLAR.chargingEfficiency).toFixed(1)} kWh of solar with the assumed charging losses. A smaller discharge needs less.</p>}
              <p>We use a ₱{rate}/kWh electricity rate, {daytime}% daytime use, {shade}% shading, 4.3 peak sun hours, 75% overall panel performance and a small continuous grid import. The estimate excludes fixed charges, grid charging and export credits. Weather, actual appliance use, battery settings and equipment limits will change the results.</p><p>System cost includes the listed system and estimated additional panels and batteries; other required work is quoted separately. The 10-year comparison and payback exclude financing, maintenance, replacement, degradation, changing electricity rates and fixed charges; actual costs and savings will vary. Final inverter, roof, panel and battery compatibility must be checked.</p></details>

          </div>
          <div className="finder-result-footer"><p>These are estimates, not a guarantee. Weather, usage and equipment affect savings. Inverter and backup sizing need a site assessment.</p><Link className="btn estimator-cta" href={'/request-quotation?' + quoteParams.toString()}>Get a personalized quotation <ArrowUpRight size={17}/></Link></div>
          </>}

        </>}
      </section>
    </div></div>
  </div>;
}
