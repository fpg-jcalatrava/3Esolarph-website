export function canAccessQuotation(user:{id:string;role:'ADMIN'|'AGENT'},quote:{stage:string;project:{createdById:string|null}}):boolean{
 return user.role==='ADMIN'||(quote.stage==='INITIAL'&&quote.project.createdById===user.id);
}
