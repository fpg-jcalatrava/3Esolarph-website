import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowUpRight, BatteryCharging, Check, PanelsTopLeft, ShieldCheck, Zap } from 'lucide-react';
import { AppliancePlanner } from '@/components/appliance-planner';
import { exampleAppliances, parseApplianceQuery } from '@/lib/appliances';
import { money } from '@/lib/db';
import { getWebsitePackages } from '@/lib/published-catalog';

export const dynamic = 'force-dynamic';
type Query = { loads?: string; hours?: string };
export default async function Page({ params, searchParams }: { params: Promise<{slug:string}>; searchParams: Promise<Query> }) {
  const { slug } = await params;
  const query = await searchParams;
  const options = await getWebsitePackages();
  const p = options.find(item => item.slug === slug);
  if (!p) notFound();
  const sample = exampleAppliances(p.inverter_kw);
  const initial = parseApplianceQuery(query.loads, query.hours);
  const finderUrl = `/solar-calculator?package=${encodeURIComponent(p.slug)}`;
  return <>
    <section className="package-detail-hero"><div className="wrap"><Link href="/solar-packages" className="package-breadcrumb">Services / Solar packages</Link><div className="package-detail-intro"><div><span className="package-detail-label">HYBRID SOLAR PACKAGE</span><h1>{p.name}</h1><p>{p.description}</p><div className="package-detail-actions"><Link className="btn light" href={'/request-quotation?package='+p.slug}>Request a quotation <ArrowUpRight size={16}/></Link><Link href={finderUrl} className="package-hero-link">Compare with your bill <ArrowUpRight size={16}/></Link></div></div><div className="package-detail-price"><span>STARTING AT</span><strong>{money(p.price_centavos)}</strong><p>Final design and pricing depend on site assessment and installation requirements.</p></div></div></div></section>
    <section className="package-detail-overview"><div className="wrap"><div className="package-detail-stats"><div><Zap size={21}/><span>HYBRID INVERTER</span><strong>{p.inverter_kw} kW</strong><small>Rated inverter output</small></div><div><PanelsTopLeft size={21}/><span>SOLAR PANELS</span><strong>{(p.panels*p.panel_watts/1000).toFixed(2)} kWp</strong><small>{p.panels} × {p.panel_watts} W panels</small></div><div><BatteryCharging size={21}/><span>BATTERY STORAGE</span><strong>{p.batteries ? `${p.batteries} × ${p.battery_ah ? `${p.battery_ah} Ah` : p.battery_kwh ? `${p.battery_kwh} kWh` : 'storage'}` : 'No battery'}</strong><small>Battery configuration</small></div><div><ShieldCheck size={21}/><span>WARRANTY</span><strong>Warranty-backed</strong><small>Terms depend on selected equipment</small></div></div><div className="package-detail-warranty"><p>Warranty coverage for the selected equipment and workmanship will be confirmed in your quotation.</p><Link href="/warranty" className="textlink">Warranty information</Link></div></div></section>
    <section className="package-detail-example"><div className="wrap package-detail-example-grid"><div><span className="eyebrow">A PRACTICAL STARTING POINT</span><h2>What could this package power?</h2><p>These example appliances use about <strong>{sample.totalWatts.toLocaleString('en-PH')} W</strong> together while running. Your actual appliances and usage will be different.</p><a className="textlink" href="#appliance-check">Check your own appliances <ArrowUpRight size={16}/></a></div><div className="package-example-card"><span className="eyebrow">EXAMPLE RUNNING LOAD</span><ul>{sample.items.map(item => <li key={item.name}><Check size={16}/><span>{item.quantity} × {item.name}<small>{item.watts} W each</small></span></li>)}</ul><p>Illustrative only. Starting surges, battery output, wiring and site conditions must be checked before confirming what can run safely.</p></div></div></section>
    <section className="package-detail-planner" id="appliance-check"><div className="wrap"><div className="package-detail-section-head"><div><span className="eyebrow">CHECK YOUR APPLIANCES</span><h2>See how your needs compare.</h2><p>Explore your running load and daily use against the {p.name}. We’ll suggest another option if your example points to a different fit.</p></div><Link className="textlink" href={finderUrl}>Find Your Solar Package <ArrowUpRight size={16}/></Link></div><AppliancePlanner key={`${p.slug}:${query.loads ?? ''}:${query.hours ?? ''}`} published={Boolean(process.env.PUBLIC_CATALOG_URL)} options={options} focusPackage={p} initialLoads={initial.loads} initialHours={initial.hours}/></div></section>
    <section className="package-related"><div className="wrap"><div><span className="eyebrow">KEEP EXPLORING</span><h2>Compare other packages.</h2></div><div className="package-related-links">{options.filter(x=>x.id!==p.id).map(x=><Link key={x.id} href={'/solar-packages/'+x.slug}>{x.name}<ArrowUpRight size={15}/></Link>)}</div></div></section>
  </>;
}
