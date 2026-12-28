export function inquiryEnergyProfile(value:'balanced'|'daytime'|'nighttime'|null|undefined){
 return value==='balanced'?{label:'Balanced User',daytime:50}:value==='daytime'?{label:'Daytime User',daytime:75}:value==='nighttime'?{label:'Nighttime User',daytime:25}:null;
}
