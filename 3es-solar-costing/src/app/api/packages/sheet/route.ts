import {currentUser} from '../../../../server/auth';
import {getPackageSummaries} from '../../../../server/package-summaries';
import {renderPackageSheet} from '../../../../server/package-sheet';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export async function GET(request:Request){
 if(!await currentUser())return new Response('Unauthorized',{status:401,headers:{'Cache-Control':'no-store'}});
 const params=new URL(request.url).searchParams;const keys=params.getAll('package');const format=params.get('format')??'summary';
 if(format!=='summary'&&format!=='full')return new Response('Invalid sheet format.',{status:400,headers:{'Cache-Control':'no-store'}});
 if(!keys.length||keys.length>8||new Set(keys).size!==keys.length)return new Response('Select at least one available package.',{status:400,headers:{'Cache-Control':'no-store'}});
 try{
  const packages=await getPackageSummaries();const selected=keys.map(key=>packages.find(p=>p.key===key));
  if(selected.some(p=>!p||p.priceCentavos===null))return new Response('One or more selected packages are unavailable or have pending pricing. Refresh the page and try again.',{status:400,headers:{'Cache-Control':'no-store'}});
  const pdf=await renderPackageSheet(selected.map(p=>({...p!,priceCentavos:p!.priceCentavos!.toString()})),format);
  return new Response(new Uint8Array(pdf),{headers:{'Content-Type':'application/pdf','Content-Disposition':`attachment; filename="3Es-Solar-${format==='full'?'Full-Package-Sheet':'Package-Summary'}.pdf"`,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
 }catch{console.error('Package sheet generation failed');return new Response('Unable to generate the package sheet. Please try again.',{status:500,headers:{'Cache-Control':'no-store'}})}
}
