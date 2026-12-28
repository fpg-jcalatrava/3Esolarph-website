import 'server-only';
import {db} from './db';
import {commercialDefaults,commercialSchema,commercialTerms} from '../lib/commercial-input';
export async function getCommercialDefaults(size?:number){
 const [saved,shared]=await Promise.all([size?db.commercialDefaults.findUnique({where:{id:size}}):Promise.resolve(null),db.commercialDefaults.findUnique({where:{id:1}})]);
 const settings=commercialSchema.parse(saved?.settings??shared?.settings??commercialDefaults);
 // A package without its own saved settings may inherit legacy rates, but never another minimum.
 if(size&&!saved)settings.minimumTotal='0';
 commercialTerms(settings);
 return {settings,version:saved?.version??0,updatedAt:saved?.updatedAt??null,inherited:!saved};
}
