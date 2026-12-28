export type EnergyProfile='balanced'|'daytime'|'nighttime';
export const ENERGY_PROFILES:Record<EnergyProfile,{label:string;description:string}>={
 balanced:{label:'Balanced User',description:'You use a similar amount of electricity during the day and in the evening.'},
 daytime:{label:'Daytime User',description:'You use most of your electricity during the day, when solar panels are generating.'},
 nighttime:{label:'Nighttime User',description:'You use most of your electricity in the evening or at night, when battery storage may be more important.'},
};
export function energyProfileFromDaytime(value:string|undefined):EnergyProfile{const n=Number(value);return n===20||n===25?'nighttime':n===70||n===75?'daytime':'balanced'}
export function daytimeForProfile(value:EnergyProfile){return value==='nighttime'?25:value==='daytime'?75:50}
