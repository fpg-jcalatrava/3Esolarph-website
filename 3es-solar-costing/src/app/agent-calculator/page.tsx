import {plannerInverterId} from '../../lib/solar-planner';
import {hasUnconfirmedModel} from '../../lib/component-availability';
import {redirect} from 'next/navigation';
import {currentUser,sealPlanner} from '../../server/auth';
import {getCatalog} from '../../server/catalog';
import {db} from '../../server/db';
import {getCommercialDefaults} from '../../server/commercial-defaults';
import {commercialTerms} from '../../lib/commercial-input';
import {isItemizedHybrid} from '../../lib/six-kw-itemized';
import {balancedRows,calculateProject} from '../../lib/costing';
import {agentMaterialRows} from '../../lib/agent-calculation';
import {inverterStringLimit} from '../../lib/inverter-strings';
import {resolveBattery} from '../../lib/battery-selection';
import {systemSchema} from '../../lib/system-input';
import {exactPackageMatch,packageDisplayName} from '../../lib/package-match';
import {saveProject} from '../projects/actions';
import {WorkspaceHeader} from '../../components/workspace-header';
import {AgentClientFields} from '../../components/agent-client-fields';
import {AgentConfigurationForm} from '../../components/agent-configuration-form';

export const dynamic='force-dynamic';
const keys=['6','8','10','10plus','12','12plus','16','18'];
const label=(key:string)=>`${key.replace('plus','')} kW${key.endsWith('plus')?'+':''}`;
export default async function AgentCalculator({searchParams}:{searchParams:Promise<Record<string,string|undefined>>}){
 const user=await currentUser();if(!user)redirect('/login');
 const q=await searchParams;
 const [catalog,templates]=await Promise.all([getCatalog(),db.packageTemplate.findMany()]);
 const record=(id:string)=>templates.find(t=>t.id===id)?.data as Record<string,unknown>|undefined;
 const available=keys.filter(k=>catalog.packageDefaults?.[k]&&(Number(k.replace('plus',''))<=10||record(`available_${k}kw`)?.enabled===true));
 const key=available.includes(q.packageKey??'')?q.packageKey!:available[0];
 if(!key)return <main className="workspace"><WorkspaceHeader/><h1>Project Costing</h1><p>No configured packages are available. Contact an administrator.</p></main>;
 const packageConfigurations=Object.fromEntries(available.map(k=>{const defaults=catalog.packageDefaults?.[k],layout=record(`layout_${k}kw`);return [k,{panels:Number(defaults?.sixkw_panel?.qty??10),batteries:Number(defaults?.sixkw_battery?.qty??1),rows:Number(layout?.rows??2),strings:Number(layout?.strings??2)}]}));
 const packageInverters=Object.fromEntries(available.flatMap(k=>{const inverter=record(`inverter_${k}kw`)?.inverter;return typeof inverter==='string'?[[k,plannerInverterId(inverter)]]:[]}));
 const packageBatteries=Object.fromEntries(available.flatMap(k=>{const battery=catalog.packageDefaults?.[k]?.sixkw_battery?.masterId;return battery?[[k,battery]]:[]}));
 const inverters=catalog.components.filter(c=>c.category==='Inverters'&&!hasUnconfirmedModel(c)&&c.type==='Hybrid'&&available.some(k=>Number(k.replace('plus',''))===c.kw)&&isItemizedHybrid(catalog,c.id)&&inverterStringLimit(c.id,c));
 const kw=Number(key.replace('plus','')),choices=inverters.filter(c=>c.kw===kw),inverter=choices.find(c=>c.id===q.inverter)??choices.find(c=>c.id===packageInverters[key])??choices[0];
 const batteries=catalog.components.filter(c=>c.category==='Batteries'&&!hasUnconfirmedModel(c)&&!['battery_offer_pylontech_314','battery_offer_dyness_powerbrick_sc_314'].includes(c.id));
 const matching=batteries.filter(c=>inverter?.brand==='Solis'||c.brand?.toLowerCase()===inverter?.brand?.toLowerCase());
 const battery=matching.find(c=>c.id===q.batteryId)??matching.find(c=>c.id===packageBatteries[key])??matching[0];
 const config=packageConfigurations[key];
 const initial={inverter:inverter?.id??'',panels:q.panels??String(config.panels),rows:q.rows??String(config.rows),strings:q.strings??String(config.strings),batteries:q.batteries??String(config.batteries)};
 let error='',token='',total='',matchedKey:string|undefined,system:{panels:number;rows:number;strings:number;batteries:number}|undefined;
 if(q.calculated==='1')try{
  if(!inverter)throw new Error('No supported inverter is configured for this package.');
  const parsed=systemSchema.parse({...initial,packageKey:key,batteryId:battery?.id});
  if(parsed.rows>parsed.panels)throw new Error('Panel rows must not exceed the panel count.');
  if(parsed.batteries>0&&!battery)throw new Error('No battery is available for this inverter.');
  const batteryId=resolveBattery(catalog,inverter.id,battery?.id,parsed.batteries);
  matchedKey=exactPackageMatch(catalog,templates,{...parsed,packageKey:key,batteryId});const effectiveKey=matchedKey??key;
  const materialRows=agentMaterialRows(catalog,{...parsed,packageKey:effectiveKey,batteryId,defaultStrings:packageConfigurations[effectiveKey].strings});
  const commercial=(await getCommercialDefaults(effectiveKey==='10plus'?1010:effectiveKey==='12plus'?1012:Number(effectiveKey))).settings;
  const calculation=calculateProject(catalog,{packageKey:effectiveKey,batteryId,groups:[{componentId:inverter.id,quantity:1,batteries:parsed.batteries}],panelId:'panel',panels:parsed.panels,rows:balancedRows(parsed.panels,parsed.rows),strings:parsed.strings,itemized:materialRows,commercial:commercialTerms(commercial)});
  system=parsed;
  if(calculation.missing.length)error='Some required component prices are not available. Contact an administrator.';
  else {total=new Intl.NumberFormat('en-PH',{style:'currency',currency:'PHP'}).format(Number(calculation.financials.total)/100);token=sealPlanner({flow:'agent_calculator',owner:user.id,issuedAt:String(Date.now()),packageKey:effectiveKey,inverter:inverter.id,batteryId:batteryId??'',panels:String(parsed.panels),rows:String(parsed.rows),strings:String(parsed.strings),batteries:String(parsed.batteries),itemized:JSON.stringify(materialRows),...commercial});}
 }catch(e){error=e instanceof Error&&!(e.name==='ZodError')?e.message:'Check the system configuration and quantities.'}
 return <main className="workspace"><WorkspaceHeader/><div className="page-heading"><div><p className="eyebrow">YOUR WORKSPACE / COSTING</p><h1>Project Costing</h1><p>Build a system estimate and prepare a proposal for your client.</p></div><span className="heading-badge">● &nbsp; SALES WORKSPACE</span></div>
 <div className="grid"><section className="configuration-card"><div className="section-heading"><div><p className="eyebrow">01 / DESIGN YOUR SYSTEM</p><h2>System Configuration</h2><p>Choose your system and tailor the components to your project.</p></div><span className="section-icon">☀</span></div>{inverter?<AgentConfigurationForm userId={user.id} key={`${matchedKey??key}:${initial.inverter}:${initial.panels}:${initial.rows}:${initial.strings}:${initial.batteries}:${battery?.id??''}`} initial={initial} initialPackage={matchedKey??key} initialBatteryId={battery?.id??''} inverters={inverters.map(({id,name,kw,brand,type,pvStringLimit})=>({id,name,kw,brand,type,pvStringLimit}))} batteries={batteries.map(({id,name,brand})=>({id,name,brand}))} availablePackages={available} packageConfigurations={packageConfigurations} packageInverters={packageInverters} packageBatteries={packageBatteries}/>:<p>No supported inverter is configured for this package.</p>}{matchedKey&&<p className="notice" role="status">This configuration matches {packageDisplayName(matchedKey)}. Its package defaults were applied.</p>}{error&&<p className="warning" role="alert">{error}</p>}</section>
 <section className="estimate-card"><div className="section-heading"><div><p className="eyebrow">02 / REVIEW THE NUMBERS</p><h2>Your Estimate</h2><p>Your system and estimated selling price at a glance.</p></div><span className="section-icon">↗</span></div>{total&&token&&system?<><div className="estimate-overview"><div className="equipment-summary"><p className="eyebrow">YOUR SYSTEM</p><div><small>INVERTER</small><strong>{inverter?.name}</strong><span>1 unit</span></div><div><small>BATTERY</small><strong>{system.batteries?battery?.name:'No battery selected'}</strong><span>{system.batteries} {system.batteries===1?'unit':'units'}</span></div><div><small>SOLAR PANELS</small><strong>{system.panels} × 620 W</strong><span>{system.panels*620/1000} kWp total · {system.strings} PV strings</span></div></div><div className="estimate-hero"><p className="eyebrow">ESTIMATED SELLING PRICE</p><p className="summary">{total}</p><p>Preliminary system estimate</p></div></div><div className="save-project"><h3>Project Basic Details</h3><form action={saveProject}><input type="hidden" name="intent" value="agent_quote"/><input type="hidden" name="plannerToken" value={token}/><input type="hidden" name="name" value={`${label(matchedKey??key)} Solar System`}/><AgentClientFields userId={user.id} module="agent-calculator"/><button>Continue to Proposal →</button></form></div></>:<div className="empty-estimate"><span className="empty-icon">✳</span><h3>Your Estimate Will Appear Here</h3><p>Choose your system configuration, then calculate to see the selling price.</p><span className="empty-step">READY WHEN YOU ARE &nbsp; →</span></div>}</section></div></main>;
}
