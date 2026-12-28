import Review from '../../../projects/[id]/approve/page';
export const dynamic='force-dynamic';
export default function PlannerQuote({params}:{params:Promise<{id:string}>}){
 return Review({params,searchParams:Promise.resolve({source:'planner'})});
}
