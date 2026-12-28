/** Preconditions for a future approval workflow. This function does not approve a project. */
export type ApprovalReview = {
  missingPrices: number;
  hybrid: boolean;
  verifiedStrings: number | null;
  batteryCount: number;
  batteryDetailsComplete: boolean;
  technicalReviewConfirmed: boolean;
  commercialReviewConfirmed: boolean;
  paymentPercentages: number[];
};
export function requiresAlternativeBatteryApproval(inverterBrand:string,batteryBrand:string):boolean {
 return inverterBrand.trim().toLowerCase()!==batteryBrand.trim().toLowerCase();
}
export function approvalBlockers(input:ApprovalReview):string[] {
 const blockers:string[]=[];
 if(!Number.isSafeInteger(input.missingPrices)||input.missingPrices<0)throw new Error('Invalid missing-price count');
 if(!Number.isSafeInteger(input.batteryCount)||input.batteryCount<0)throw new Error('Invalid battery count');
 if(input.missingPrices)blockers.push('Resolve all required pending prices.');
 if(input.hybrid&&(!Number.isSafeInteger(input.verifiedStrings)||!input.verifiedStrings||input.verifiedStrings<1))blockers.push('Record the verified hybrid PV string count.');
 if(input.batteryCount>0&&!input.batteryDetailsComplete)blockers.push('Complete the battery model, capacity, voltage and warranty.');
 if(!input.technicalReviewConfirmed)blockers.push('Record the technical review.');
 if(!input.commercialReviewConfirmed)blockers.push('Record the commercial review.');
 if(input.paymentPercentages.length===0||input.paymentPercentages.some(v=>!Number.isSafeInteger(v)||v<0||v>100)||input.paymentPercentages.reduce((a,b)=>a+b,0)!==100)blockers.push('Record payment milestones totaling 100%.');
 return blockers;
}
