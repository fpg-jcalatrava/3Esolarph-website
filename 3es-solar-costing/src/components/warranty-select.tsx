export function WarrantySelect({name,label,defaultYears}:{name:string;label:string;defaultYears?:2|5|10|15}){
 return <label>{label}<select name={name} defaultValue={defaultYears?`${defaultYears} years`:''} required><option value="" disabled>Select Warranty</option>{[2,5,10,15].map(years=><option key={years} value={`${years} years`}>{years} years</option>)}</select></label>;
}
