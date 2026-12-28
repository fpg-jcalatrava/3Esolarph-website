import {z} from 'zod';
export const componentCategories=['Inverters','Batteries','Solar_Panels','Mounting_Hardware','Electrical_Protection','Cables','Conduits','Enclosures','Accessories','Installation_Accessories','Labor_Services'] as const;
export const structuredComponentCategories=['Inverters','Batteries','Solar_Panels'] as const;
export function editableCategoryTransition(from:string,to:string){return from===to||(!structuredComponentCategories.some(category=>category===from)&&!structuredComponentCategories.some(category=>category===to));}
export const stringConfigurationSchema=z.object({maxPvStrings:z.string().optional(),pvStringStatus:z.enum(['provisional','verified']).optional(),pvStringSource:z.string().trim().max(500).optional()}).superRefine((v,ctx)=>{if(v.maxPvStrings===undefined)return;const max=v.maxPvStrings.trim();if(max&&(!/^\d+$/.test(max)||Number(max)<1||Number(max)>6))ctx.addIssue({code:'custom',path:['maxPvStrings'],message:'Enter a whole number from 1 to 6.'});if(v.pvStringStatus==='verified'&&(!max||!v.pvStringSource?.trim()))ctx.addIssue({code:'custom',path:['pvStringSource'],message:'A limit and source are required for verification.'});});
export function stringConfiguration(data:z.infer<typeof stringConfigurationSchema>){return data.maxPvStrings===undefined?undefined:{max:data.maxPvStrings.trim()?Number(data.maxPvStrings):null,status:data.pvStringStatus??'provisional',source:data.pvStringSource?.trim()??''};}
const optionalNumber=z.string().trim().max(30).optional().default('').transform(value=>value===''?undefined:Number(value)).refine(value=>value===undefined||Number.isFinite(value),'Enter a valid number');
export const componentEntrySchema=z.object({
 name:z.string().trim().max(120).optional().default(''),category:z.enum(componentCategories),unit:z.enum(['piece','meter','set','pair','lot','roll']),brand:z.string().trim().max(80).optional().default(''),model:z.string().trim().max(100).optional().default(''),
 pesos:z.coerce.number().int().min(0).max(100000000),status:z.enum(['Estimated','Default','Pending']),source:z.string().trim().max(300),kw:optionalNumber,type:z.enum(['','Hybrid','Grid-tied']).optional().default(''),watts:optionalNumber,width:optionalNumber,ah:optionalNumber,voltage:optionalNumber,
}).superRefine((data,ctx)=>{
 const issue=(path:string,message:string)=>ctx.addIssue({code:z.ZodIssueCode.custom,path:[path],message});
 if(data.name.length===1||(!data.name&&(!['Inverters','Batteries'].includes(data.category)||!data.model)))issue('name','Enter a component name, or provide an equipment model.');
 if(['Inverters','Batteries'].includes(data.category)&&!data.brand)issue('brand','Brand is required for this equipment.');
 if(data.category==='Inverters'&&(!(data.kw&&data.kw>0&&data.kw<=1000)||!data.type))issue('kw','Enter the inverter capacity and type.');
 if(data.category==='Solar_Panels'&&(!(data.watts&&data.watts>0&&data.watts<=10000)||!(data.width&&data.width>0&&data.width<=10000)))issue('watts','Enter the panel wattage and width.');
 if(data.category==='Batteries'&&(!(data.ah&&data.ah>0&&data.ah<=10000)||!(data.voltage&&data.voltage>0&&data.voltage<=2000)))issue('ah','Enter battery capacity and voltage.');
});
export type ComponentEntry=z.infer<typeof componentEntrySchema>;
export function resolvedComponentName(data:Pick<ComponentEntry,'name'|'category'|'model'>){return data.name||(['Inverters','Batteries'].includes(data.category)?data.model:'');}
export function componentDetails(id:string,data:ComponentEntry){
 const base={id,name:resolvedComponentName(data),category:data.category,unit:data.unit,...(data.brand?{brand:data.brand}:{}),...(data.model?{model:data.model}:{})};
 if(data.category==='Inverters')return {...base,kw:data.kw,type:data.type};
 if(data.category==='Solar_Panels')return {...base,watts:data.watts,width:data.width};
 if(data.category==='Batteries')return {...base,ah:data.ah,voltage:data.voltage};
 return base;
}
