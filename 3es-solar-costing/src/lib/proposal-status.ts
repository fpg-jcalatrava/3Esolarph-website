export function proposalStatus(review:string|undefined,emailAccepted:boolean):string{
 if(review==='PENDING')return 'Submitted for review';
 if(review==='APPROVED')return 'Review approved';
 if(review==='CHANGES_REQUESTED')return 'Changes requested';
 return emailAccepted?'Proposal sent':'Draft';
}
