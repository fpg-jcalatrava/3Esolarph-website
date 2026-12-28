/** Group recorded brands without inventing one for unbranded components. */
export function groupByBrand<T extends {brand?:string|null;name:string;kw?:number}>(items:T[]){
 const groups=new Map<string,{key:string;label:string;items:T[]}>();
 for(const item of items){const brand=item.brand?.trim()??'',key=brand.toLocaleLowerCase()||'';const group=groups.get(key)??{key,label:brand||'Unspecified Brand',items:[]};group.items.push(item);groups.set(key,group)}
 return [...groups.values()].sort((a,b)=>!a.key?1:!b.key?-1:a.label.localeCompare(b.label,undefined,{sensitivity:'base',numeric:true})).map(group=>({...group,items:group.items.sort((a,b)=>a.kw!==undefined&&b.kw!==undefined&&a.kw!==b.kw?a.kw-b.kw:a.name.localeCompare(b.name,undefined,{sensitivity:'base',numeric:true}))}));
}
