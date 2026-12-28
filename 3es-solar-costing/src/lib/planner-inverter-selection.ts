/** Keep a proposal on its original inverter capacity while allowing supported models. */
export function isSameSizeHybrid(original:{kw?:number}|undefined,candidate:{category:string;type?:string;kw?:number}|undefined):boolean{
 return Boolean(original?.kw&&candidate?.category==='Inverters'&&candidate.type==='Hybrid'&&candidate.kw===original.kw);
}
