import {appPath} from '../../lib/app-path';
import Link from 'next/link';
import {redirect} from 'next/navigation';
import {SaveFlash} from '../../components/save-notification';
import {WorkspaceHeader} from '../../components/workspace-header';
import {proposalStatus} from '../../lib/proposal-status';
import {projectListPage} from '../../lib/project-list';
import {ecommerceNeedsAction} from '../../lib/ecommerce-action';
import {currentUser} from '../../server/auth';
import {db} from '../../server/db';

export const dynamic='force-dynamic';
type Query={tab?:string;q?:string;sort?:string;page?:string;saved?:string};
type Item={id:string;reference:string;name:string;client:string;status:string;date:Date;href:string;action:string;requestedBy?:string;source?:string;projectId?:string;actionNeeded?:boolean};
const pageSize=10;
export default async function Projects({searchParams}:{searchParams:Promise<Query>}){
 const user=await currentUser();if(!user)redirect('/login');
 const query=await searchParams;const agent=user.role==='AGENT';
 const tab=agent?'proposals':query.tab==='proposals'||query.tab==='reviews'?query.tab:'projects';
 const term=(query.q??'').trim().slice(0,100);const sort=['newest','oldest','reference','client','status'].includes(query.sort??'')?query.sort!:'newest';
 let items:Item[]=[];
 if(tab==='projects'){
  const projects=await db.project.findMany({include:{customer:true}});
  items=projects.map(p=>({id:p.id,reference:p.reference,name:p.name,client:p.customer?.name??'—',status:p.status,source:p.source,projectId:p.id,date:p.updatedAt,href:`/projects/${p.id}`,action:'Open Project'}));
 }else if(tab==='reviews'){
  const reviews=await db.proposalReview.findMany({include:{quotation:{include:{project:{include:{customer:true}}}}}});
  items=reviews.map(r=>({id:r.id,reference:r.quotation.reference,name:r.quotation.project.name,client:r.quotation.project.customer?.name??'—',status:r.status==='PENDING'?'Awaiting review':r.status==='APPROVED'?'Approved':'Changes requested',date:r.requestedAt,href:`/reviews/${r.id}`,action:'View Request',requestedBy:r.requestedBy}));
 }else{
  const [quotes,drafts]=await Promise.all([
   db.quotation.findMany({where:{stage:'INITIAL',...(agent?{project:{createdById:user.id}}:{})},include:{project:{include:{customer:true,revisions:{orderBy:{number:'desc'},select:{id:true},take:1}}},review:true}}),
   agent?db.project.findMany({where:{createdById:user.id,status:'DRAFT'},include:{customer:true,revisions:{orderBy:{number:'desc'},select:{id:true},take:1},quotations:{where:{stage:'INITIAL'},select:{revisionId:true}}}}):Promise.resolve([]),
  ]);
  const logs=quotes.length?await db.auditLog.findMany({where:{action:'QUOTATION_EMAIL_SENT',target:{in:quotes.map(q=>q.id)}},select:{target:true}}):[];
  const sent=new Set(logs.map(log=>log.target));
  items=[...quotes.map(q=>({id:q.id,reference:q.reference,name:q.project.name,client:q.project.customer?.name??'—',status:q.project.revisions[0]?.id!==q.revisionId?'Earlier revision':proposalStatus(q.review?.status,sent.has(q.id)),source:q.project.source,projectId:q.projectId,date:q.approvedAt,href:`/quotations/${q.id}?source=planner`,action:'View Proposal'})),...drafts.filter(p=>!p.revisions.length||!p.quotations.some(q=>q.revisionId===p.revisions[0]?.id)).map(p=>({id:p.id,reference:p.reference,name:p.name,client:p.customer?.name??'—',status:'Draft',source:p.source,projectId:p.id,date:p.createdAt,href:p.source==='ECOMMERCE'&&!p.revisions.length?`/projects/${p.id}`:agent?`/solar-planner/quote/${p.id}`:`/projects/${p.id}`,action:'Open Draft'}))];
 }
 const ecommerceIds=[...new Set(items.filter(item=>item.source==='ECOMMERCE'&&item.projectId).map(item=>item.projectId!))];
 if(ecommerceIds.length){const quotes=await db.quotation.findMany({where:{projectId:{in:ecommerceIds}},select:{id:true,projectId:true}});const sent=quotes.length?await db.auditLog.findMany({where:{action:'QUOTATION_EMAIL_SENT',target:{in:quotes.map(q=>q.id)}},select:{target:true}}):[];const sentIds=new Set(sent.map(log=>log.target));const completed=new Set(quotes.filter(q=>sentIds.has(q.id)).map(q=>q.projectId));items=items.map(item=>({...item,actionNeeded:ecommerceNeedsAction(item.source,item.projectId,completed)}));}
 const {items:filtered,visible,page,pages}=projectListPage(items,term,sort,Number(query.page),pageSize);
 const pageLink=(number:number)=>{const params=new URLSearchParams({tab,sort,page:String(number)});if(term)params.set('q',term);return `/projects?${params}`};
 const tabs=[{id:'projects',label:'Projects'},{id:'proposals',label:'Proposals'},{id:'reviews',label:'Review Requests'}];
 return <main className="workspace module-workspace"><WorkspaceHeader/>{query.saved==='project'&&<SaveFlash message="Project saved."/>}<div className="page-heading"><div><p className="eyebrow">WORKSPACE</p><h1>{agent?'Your Projects':'Projects'}</h1><p>{agent?'View and follow your customer proposals.':'Manage projects, proposals and review requests in one place.'}</p></div><Link href="/solar-planner">New Solar Estimate →</Link></div>
 {!agent&&<nav className="project-tabs" aria-label="Project sections">{tabs.map(t=><Link key={t.id} href={`/projects?tab=${t.id}`} className={tab===t.id?'is-active':''} aria-current={tab===t.id?'page':undefined}>{t.label}</Link>)}</nav>}
 <section className="project-list"><form className="project-list-controls" action={appPath('/projects')}><input type="hidden" name="tab" value={tab}/><label>Search<input name="q" defaultValue={term} placeholder="Search reference, client or status" type="search"/></label><label>Sort By<select name="sort" defaultValue={sort}><option value="newest">Newest First</option><option value="oldest">Oldest First</option><option value="reference">Reference</option><option value="client">Client</option><option value="status">Status</option></select></label><button type="submit">Apply</button>{term&&<Link className="project-clear" href={`/projects?tab=${tab}&sort=${sort}`}>Clear Search</Link>}</form>
 {visible.length===0?<p className="project-empty">{term?'No matching results. Try another search.':tab==='reviews'?'No review requests yet.':tab==='proposals'?'No proposals yet.':'No projects saved yet.'}</p>:<div className="table project-list-table"><table><thead><tr><th scope="col">Reference</th><th scope="col">Client</th>{tab==='projects'&&<th scope="col">Project</th>}{tab==='reviews'&&<th scope="col">Requested By</th>}<th scope="col">Status</th><th scope="col"><span className="sr-only">Action</span></th></tr></thead><tbody>{visible.map(item=><tr key={item.id}><td data-label="Reference">{item.reference}{item.source==='ECOMMERCE'&&<> <span className="project-status">Ecommerce</span></>}{item.actionNeeded&&<> <span className="project-attention">Action Needed</span></>}</td><td data-label="Client">{item.client}</td>{tab==='projects'&&<td data-label="Project">{item.name}</td>}{tab==='reviews'&&<td data-label="Requested By">{item.requestedBy}</td>}<td data-label="Status"><span className="project-status">{item.status}</span></td><td data-label="Action"><Link href={item.href}>{item.action} →</Link></td></tr>)}</tbody></table></div>}
 <div className="project-pagination"><span>{filtered.length?`${(page-1)*pageSize+1}–${Math.min(page*pageSize,filtered.length)} of ${filtered.length}`:'0 results'}</span><div>{page>1?<Link href={pageLink(page-1)}>← Previous</Link>:<span aria-disabled="true">← Previous</span>}<span>Page {page} of {pages}</span>{page<pages?<Link href={pageLink(page+1)}>Next →</Link>:<span aria-disabled="true">Next →</span>}</div></div>{tab==='proposals'&&<p className="project-mail-note">“Proposal sent” means the mail server accepted the email; check delivery in Brevo.</p>}</section></main>;
}
