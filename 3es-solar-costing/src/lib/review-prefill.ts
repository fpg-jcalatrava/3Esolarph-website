type SavedLine={key?:string;id?:string;category?:string;name?:string};
/** Prefill only from the saved revision; generic or pending model names stay blank. */
export function savedInverterModel(lines:SavedLine[]|undefined,brand:string):string{
 const line=lines?.find(x=>x.id==='sixkw_inverter'||x.key?.startsWith('inverter:')||x.category==='Inverters');
 const name=line?.name?.trim()??'';if(!name||/pending|unconfirmed|unspecified|\breference\b/i.test(name))return '';
 const escaped=brand.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');const withoutBrand=brand?name.replace(new RegExp(`^${escaped}(?:\\s*[-–—]\\s*|\\s+)`,'i'),'').trim():name;
 const model=withoutBrand.replace(/^\d+(?:\.\d+)?\s*k(?:w|va)\s*[-–—:]\s*/i,'').trim();
 return /\d/.test(model)&&!/^\d+(?:\.\d+)?\s*k(?:w|va)\b/i.test(model)?model:'';
}
