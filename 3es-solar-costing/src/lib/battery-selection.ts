import type {Catalog} from './costing';
export function resolveBattery(catalog:Catalog,inverterId:string,chosenId:string|undefined,count:number):string|undefined{
 const inverter=catalog.components.find(c=>c.id===inverterId);if(!inverter)return undefined;
 if(!count)return undefined;if(!chosenId){if(inverter.brand==='Solis')throw new Error('Select a battery for the Solis inverter.');return undefined;}
 const battery=catalog.components.find(c=>c.id===chosenId&&c.category==='Batteries');if(!battery||chosenId==='battery_offer_pylontech_314'||chosenId==='battery_offer_dyness_powerbrick_sc_314')throw new Error('Select a valid battery from Master Pricing.');if(inverter.brand!=='Solis'&&battery.brand?.toLowerCase()!==inverter.brand?.toLowerCase())throw new Error('Select a battery matching the inverter brand.');return chosenId;
}
