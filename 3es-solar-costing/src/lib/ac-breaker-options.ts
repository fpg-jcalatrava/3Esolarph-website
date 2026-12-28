/** The two AC breaker slots may only reference AC-rated MCB or MCCB master entries. */
export function isAcBreakerSlot(id:string):boolean{return id==='sixkw_ac_breaker'||id==='sixkw_ac_mccb'}
export function isAcBreakerComponent(component:{name:string;category:string}):boolean{
 return component.category==='Electrical_Protection'&&/\bAC\b/i.test(component.name)&&/\bMC(?:CB|B)\b/i.test(component.name);
}
