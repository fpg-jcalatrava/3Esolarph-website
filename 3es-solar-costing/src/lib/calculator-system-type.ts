import type {Catalog} from './costing';
/** Grid-tied costing will be enabled when its package and costing configuration are ready. */
export function requireAvailableCalculatorInverter(catalog:Catalog,id:string){
 const inverter=catalog.components.find(c=>c.id===id&&c.category==='Inverters');
 if(!inverter||inverter.type!=='Hybrid')throw new Error('Grid-tied project costing is not available yet. Select a hybrid inverter.');
 return inverter;
}
