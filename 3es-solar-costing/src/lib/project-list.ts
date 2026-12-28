export type ProjectListEntry={reference:string;name:string;client:string;status:string;date:Date;requestedBy?:string;source?:string};
export function projectListPage<T extends ProjectListEntry>(entries:T[],term:string,sort:string,requestedPage:number,pageSize=10){
 const needle=term.trim().toLocaleLowerCase();const items=entries.filter(item=>!needle||[item.reference,item.name,item.client,item.status,item.requestedBy??'',item.source??''].some(value=>value.toLocaleLowerCase().includes(needle)));
 items.sort((a,b)=>sort==='oldest'?a.date.getTime()-b.date.getTime():sort==='reference'?a.reference.localeCompare(b.reference):sort==='client'?a.client.localeCompare(b.client):sort==='status'?a.status.localeCompare(b.status):b.date.getTime()-a.date.getTime());
 const pages=Math.max(1,Math.ceil(items.length/pageSize));const page=Math.min(pages,Number.isSafeInteger(requestedPage)&&requestedPage>0?requestedPage:1);
 return {items,visible:items.slice((page-1)*pageSize,page*pageSize),page,pages};
}
