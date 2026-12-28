type Specs={kw?:unknown;ah?:unknown};
const positive=(value:unknown)=>{const n=typeof value==='number'?value:typeof value==='string'&&value.trim()?Number(value):NaN;return Number.isFinite(n)&&n>0?n:undefined};
const removePrefix=(name:string,brand:string)=>name.toLocaleLowerCase().startsWith(brand.toLocaleLowerCase())&&(name.length===brand.length||/[\s\-–—]/.test(name[brand.length]))?name.slice(brand.length).replace(/^[\s\-–—]+/,''):name;
const clean=(value:string)=>value.replace(/^[\s,;\/\-–—]+|[\s,;\/\-–—]+$/g,'').replace(/\s{2,}/g,' ').trim();
export function componentLabel(name:string,brand?:string|null,category?:string,model?:string|null,specs?:Specs):string {
 const maker=brand?.trim(),label=name.trim(),modelName=model?.trim();
 if(category!=='Inverters'&&category!=='Batteries')return modelName&&!label.toLocaleLowerCase().includes(modelName.toLocaleLowerCase())?`${label} — ${modelName}`:label;
 let description=maker?removePrefix(label,maker):label;
 if(modelName&&!description.toLocaleLowerCase().includes(modelName.toLocaleLowerCase()))description=description?`${description} — ${modelName}`:modelName;
 const value=category==='Inverters'?positive(specs?.kw):positive(specs?.ah);
 const capacity=value===undefined?'':`${value} ${category==='Inverters'?'kW':'Ah'}`;
 if(capacity){const escaped=String(value).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');description=description.replace(new RegExp(`(^|[\\s,;\\/—–-])${escaped}\\s*${category==='Inverters'?'kW':'Ah'}(?=$|[\\s,;\\/()—–-])`,'ig'),'$1');}
 return [maker,capacity,clean(description)].filter(Boolean).join(' - ');
}
/** Format only recorded fields; missing capacity or model is never guessed. */
export function componentRecordLabel(record:{name:string;brand?:string|null;category:string;details:unknown}):string{
 const d=record.details&&typeof record.details==='object'&&!Array.isArray(record.details)?record.details as Record<string,unknown>:{};
 const brand=record.brand?.trim()||(typeof d.brand==='string'?d.brand:undefined);
 return componentLabel(record.name,brand,record.category,typeof d.model==='string'?d.model:undefined,{kw:d.kw,ah:d.ah});
}
