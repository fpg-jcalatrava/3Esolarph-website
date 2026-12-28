import type {Catalog} from './costing';
import {catalogForInverter,sixKwStartingRows,isItemizedHybrid} from './six-kw-itemized';
import {mountingSuggestions} from './mounting-quantities';
import {updateBatteryMaterials} from './battery-materials';
import {applyStringMaterials} from './string-materials';
import {validateInverterStrings} from './inverter-strings';

/** Material quantities are always derived from maintained package defaults, never agent input. */
export function agentMaterialRows(catalog:Catalog,input:{packageKey:string;inverter:string;batteryId?:string;panels:number;rows:number;strings:number;batteries:number;defaultStrings:number}){
 if(!isItemizedHybrid(catalog,input.inverter))throw new Error('Choose a supported hybrid inverter.');
 const defaults=catalog.packageDefaults?.[input.packageKey];if(!defaults)throw new Error('Package configuration is unavailable.');
 validateInverterStrings(input.inverter,input.strings,catalog.components.find(c=>c.id===input.inverter));
 const selected=catalogForInverter(catalog,input.inverter,input.packageKey),base=sixKwStartingRows(selected,input.inverter,input.batteryId);
 const suggested=mountingSuggestions(base,input.panels,input.rows);if(!suggested)throw new Error('Check the panel layout.');
 let rows=updateBatteryMaterials(base,base,Number(defaults.sixkw_battery?.qty??1),input.batteries).map(row=>({...row,qty:suggested[row.id]??row.qty}));
 if(input.strings!==input.defaultStrings)rows=applyStringMaterials(rows,input.strings);
 return rows;
}
