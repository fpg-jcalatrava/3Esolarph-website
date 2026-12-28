/** Hide unused combined cable rows while retaining any nonzero legacy amount for review. */
const combinedCableIds=new Set(['sixkw_pvcable','sixkw_grid_wire']);
export function showPackageMaterial(id:string,quantity:string|number):boolean {
 return !combinedCableIds.has(id)||!Number.isFinite(Number(quantity))||Number(quantity)!==0;
}
