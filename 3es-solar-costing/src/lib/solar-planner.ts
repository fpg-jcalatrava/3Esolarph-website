export {energyEstimate,type SolarProfile} from '../../../shared/solar-energy';
/** The historical Deye 6 kW reference duplicates the priced master model. */
export function plannerInverterId(id:string){return id==='deye_ref_6kw'?'inv6':id}
export function plannerBatteryId(explicit:string|undefined,brand:string|undefined){
 if(explicit)return explicit;
 return ({Deye:'battery_deye_se_f16',GoodWe:'battery_gw',Sungrow:'battery_sungrow_pending'} as Record<string,string>)[brand??'']??'';
}
