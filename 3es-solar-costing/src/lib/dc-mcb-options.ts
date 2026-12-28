/** The PV string breaker must reference a DC MCB, not an AC breaker or battery MCCB. */
export function isDcMcbSlot(id:string):boolean{return id==='sixkw_dc_breaker'}
export function isDcMcbComponent(component:{name:string;category:string}):boolean{
 return component.category==='Electrical_Protection'&&/\bDC\b/i.test(component.name)&&/\bMCB\b/i.test(component.name);
}
