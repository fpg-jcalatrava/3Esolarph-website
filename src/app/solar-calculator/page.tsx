import { Calculator } from '@/components/calculator';
import { PublishedCalculator } from '@/components/published-calculator';
import { getWebsitePackages } from '@/lib/published-catalog';
import { parseApplianceQuery } from '@/lib/appliances';

export const dynamic = 'force-dynamic';
export default async function Page({ searchParams }: { searchParams: Promise<{ package?: string; mode?: string; loads?: string; hours?: string }> }) {
  const query = await searchParams;
  const initial = parseApplianceQuery(query.loads, query.hours);
  const options = (await getWebsitePackages()).map(({ slug, name, inverter_kw, panels, panel_watts, price_centavos, batteries, battery_ah, battery_kwh, catalog_revision }) => ({ slug, name, inverter_kw, panels, panel_watts, price_centavos, batteries, battery_ah, battery_kwh, catalog_revision }));
  return <><section className="finder-hero"><div className="wrap finder-hero-inner"><div><span className="finder-hero-label"><span/> A SMARTER PLACE TO START</span><h1>Find your solar package<span>.</span></h1><p>Start with your electricity bill or the appliances you use. We’ll help you explore a system that fits your energy needs.</p></div><div className="finder-hero-aside"><span>THOUGHTFULLY SIZED</span><strong>Solar made<br/>more personal.</strong><p>Every property is different. Your estimate is a starting point for a conversation.</p></div></div></section><section className="finder-content"><div className="wrap">{process.env.PUBLIC_CATALOG_URL ? <PublishedCalculator options={options} initialPackage={query.package} initialMode={query.mode === 'appliances' ? 'appliances' : 'bill'} initialLoads={initial.loads} initialHours={initial.hours}/> : <Calculator options={options} initialPackage={query.package} initialMode={query.mode === 'appliances' ? 'appliances' : 'bill'} initialLoads={initial.loads} initialHours={initial.hours}/>}</div></section></>;
}
