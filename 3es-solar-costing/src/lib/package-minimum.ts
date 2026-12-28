/** Package minimums apply to the configured package and upgrades, not reduced systems. */
export function belowPackageMinimumConfiguration(reference:{sixkw_panel?:{qty:string};sixkw_battery?:{qty:string}}|undefined,panels:number,batteries:number):boolean{
 if(!reference?.sixkw_panel||!reference.sixkw_battery)return false;
 const referencePanels=Number(reference.sixkw_panel.qty),referenceBatteries=Number(reference.sixkw_battery.qty);
 if(!Number.isSafeInteger(referencePanels)||referencePanels<1||!Number.isSafeInteger(referenceBatteries)||referenceBatteries<0)return false;
 return panels<referencePanels||batteries<referenceBatteries;
}
