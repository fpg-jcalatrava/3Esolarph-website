/** Historical entries retained for legacy costing and saved references. */
const retiredMasterIds=new Set(['ac','acwire','bw','mccb','pvwire','enc']);
export function isRetiredMasterItem(id:string):boolean{return id.startsWith('legacy_allowance_')||retiredMasterIds.has(id)}
