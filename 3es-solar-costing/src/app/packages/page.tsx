import Link from 'next/link';
import {redirect} from 'next/navigation';
import {WorkspaceHeader} from '../../components/workspace-header';
import {PackageSheetForm} from '../../components/package-sheet-form';
import {currentUser} from '../../server/auth';
import {getPackageSummaries} from '../../server/package-summaries';
export const dynamic='force-dynamic';
const currency=(centavos:bigint)=>new Intl.NumberFormat('en-PH',{style:'currency',currency:'PHP',maximumFractionDigits:0}).format(Number(centavos)/100);
export default async function Packages(){
 const user=await currentUser();if(!user)redirect('/login');
 const packages=await getPackageSummaries();
 return <main className="workspace module-workspace package-overview"><WorkspaceHeader/>
  <div className="package-overview-heading"><div><p className="eyebrow">SALES / PACKAGE OVERVIEW</p><h1>Solar Packages</h1><p>Explore our starting systems and find the right fit for each customer.</p></div><Link className="package-planner-cta" href="/solar-planner"><span>Open Solar Planner</span><span aria-hidden="true">↗</span></Link></div>
  <div className="package-overview-intro"><div><span className="package-overview-icon" aria-hidden="true">✳</span><div><strong>Built around your customer</strong><p>Start with a package, then use the solar planner to explore their needs.</p></div></div><span className="package-overview-count">{packages.length} {packages.length===1?'PACKAGE':'PACKAGES'}</span></div>
  <details className="package-sheet-options"><summary><span><strong>Create Package Sheet</strong><small>Choose packages for a downloadable PDF.</small></span></summary><PackageSheetForm packages={packages.map(p=>({key:p.key,kw:p.kw,priced:p.priceCentavos!==null}))} emailConfigured={Boolean(process.env.SMTP_HOST)} agentEmail={user.role==='AGENT'?user.email:undefined}/></details>
  <div className="agent-package-grid">{packages.map(p=><article className="agent-package-card" key={p.key}>
   <div className="agent-package-card-top"><div><span className="agent-package-tag">HYBRID SOLAR SYSTEM</span><h2>{p.kw} <span>kW</span>{p.key.endsWith('plus')?<em>Plus</em>:null}</h2></div><span className="agent-package-symbol" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="m13 2-8 11h7l-1 9 8-12h-7l1-8Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"/></svg></span></div>
   <div className={`agent-package-price-block${p.priceCentavos===null?' is-pending':''}`}><span className="agent-package-price-label">ESTIMATED PACKAGE PRICE</span><strong className="agent-package-price">{p.priceCentavos===null?'Price pending':currency(p.priceCentavos)}</strong><small>{p.priceCentavos===null?'Configuration or pricing needs review':'Starting system estimate'}</small></div>
   <div className="agent-package-specs"><div><span>Inverter</span><strong>{p.inverter??'To be confirmed'}</strong></div><div><span>Solar panels</span><strong>{p.panels===null?'To be confirmed':`${p.panels} × 620 W`}</strong></div><div><span>Solar capacity</span><strong>{p.panels===null?'To be confirmed':`${(p.panels*.62).toFixed(2)} kWp`}</strong></div><div><span>Battery</span><strong>{p.batteries===0?'None':p.battery&&p.batteries!==null?`${p.batteries} × ${p.battery}`:'To be confirmed'}</strong></div></div>
   <Link className="agent-package-link" href="/solar-planner"><span>Explore in Solar Planner</span><span aria-hidden="true">↗</span></Link>
  </article>)}</div>{!packages.length&&<section><p>No packages are available yet.</p></section>}
  <div className="agent-package-note"><span aria-hidden="true">ⓘ</span><p>Estimates use current package defaults and commercial settings. Final design, equipment and price are subject to assessment and quotation.</p></div>
 </main>;
}
