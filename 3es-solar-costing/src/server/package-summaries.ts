import 'server-only';
import {db} from './db';
import {getCatalog} from './catalog';
import {getCommercialDefaults} from './commercial-defaults';
import {availablePackageKeys,buildPackageSummary} from '../lib/package-summary';
export async function getPackageSummaries(){
 const [catalog,templates]=await Promise.all([getCatalog(),db.packageTemplate.findMany({select:{id:true,data:true}})]);
 const keys=availablePackageKeys(catalog,templates);
 const commercial=await Promise.all(keys.map(key=>getCommercialDefaults(key==='10plus'?1010:key==='12plus'?1012:Number(key))));
 return keys.map((key,index)=>buildPackageSummary(catalog,templates,key,commercial[index].settings));
}
