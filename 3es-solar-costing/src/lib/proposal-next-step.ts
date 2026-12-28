export function proposalNextStep(proposal:{id:string;reference:string}|undefined,sentIds:ReadonlySet<string>,hasOlderProposal=false){
 if(!proposal&&hasOlderProposal)return {state:'prepare' as const,title:'Create a proposal for the latest revision',description:'The existing proposal uses an earlier revision. Review the latest system and create an updated proposal.',button:'Create Updated Proposal'};
 if(!proposal)return {state:'prepare' as const,title:'A customer is waiting for a proposal',description:'Review the system and create a proposal to send to the customer.',button:'Review and Create Proposal'};
 if(sentIds.has(proposal.id))return {state:'sent' as const,title:'Proposal email accepted',description:'The mail server accepted the latest proposal for delivery. Check Brevo to confirm delivery.',button:'View Proposal'};
 if(sentIds.size>0)return {state:'send' as const,title:'A newer proposal is ready to review',description:'An earlier proposal was emailed; the latest version has not yet been sent.',button:'Review and Send Proposal'};
 return {state:'send' as const,title:'A customer is waiting for a proposal',description:'The latest proposal is ready to review and send to the customer.',button:'Review and Send Proposal'};
}
export function proposalIsCurrent(proposalRevisionId:string,latestRevisionId:string|undefined){return Boolean(latestRevisionId)&&proposalRevisionId===latestRevisionId}
