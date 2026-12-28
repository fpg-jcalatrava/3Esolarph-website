/** Maximum physical PV string inputs for confirmed models. Current and voltage must still be checked. */
const limits:Record<string,{max:number;source:string}>={
 inv6:{max:2,source:'https://www.deyeinverter.com/product/single-phase-low-voltage-hybrid-inverter/SUN3-3-6-4-5-6KSG06LP1EUBM1-BM2-3394.html'},
 inv10:{max:2,source:'https://cmsdata.solisinverters.com/uploads/file/Solis-Global-Brochure-V3%2C9.pdf'},
 inv16:{max:2,source:'https://en.goodwe.com/Ftp/EN/Downloads/Datasheet/GW_ES-Uniq_Datasheet-EN.pdf'},
 inv17:{max:3,source:'https://en.goodwe.com/Ftp/EN/Downloads/Datasheet/GW_ES-Uniq_Datasheet-EN.pdf'},
 inv18:{max:4,source:'https://en.goodwe.com/Ftp/EN/Downloads/Datasheet/GW_ES-Uniq_Datasheet-EN.pdf'},
 inv19:{max:4,source:'https://en.goodwe.com/Ftp/EN/Downloads/Datasheet/GW_ES-Uniq_Datasheet-EN.pdf'},
 deye_ref_8kw:{max:4,source:'https://www.deyeinverter.com/product/single-phase-low-voltage-hybrid-inverter/sun7-7-6-8-10-12ksg06lp1eucm3.html'},
 deye_ref_10kw:{max:4,source:'https://www.deyeinverter.com/product/single-phase-low-voltage-hybrid-inverter/sun7-7-6-8-10-12ksg06lp1eucm3.html'},
 deye_ref_12kw:{max:5,source:'https://www.deyeinverter.com/product/single-phase-low-voltage-hybrid-inverter/sun7-7-6-8-10-12ksg06lp1eucm3.html'},
 deye_ref_16kw:{max:6,source:'https://www.deyeinverter.com/product/single-phase-low-voltage-hybrid-inverter/sun12-14-16-18ksg01lp1euam3p.html'},
 deye_ref_18kw:{max:6,source:'https://www.deyeinverter.com/product/single-phase-low-voltage-hybrid-inverter/sun12-14-16-18ksg01lp1euam3p.html'},
 sungrow_mg6rl:{max:2,source:'https://info-support.sungrowpower.com/datasheet-materials/de58dcf3-84b9-4f96-af76-f00a9df37dfa.pdf'}
};
export type PvStringConfiguration={max:number|null;status:'provisional'|'verified';source:string};
export type InverterStringComponent={pvStringLimit?:PvStringConfiguration};
/** An explicit configuration overrides the legacy model defaults, including an explicitly cleared limit. */
export function inverterStringLimit(id:string,component?:InverterStringComponent){
 if(component?.pvStringLimit!==undefined){const config=component.pvStringLimit;if(!config||!Number.isSafeInteger(config.max)||Number(config.max)<1||Number(config.max)>6||!['provisional','verified'].includes(config.status))return undefined;return {max:Number(config.max),source:typeof config.source==='string'?config.source:'',status:config.status==='verified'&&!(typeof config.source==='string'&&config.source.trim())?'provisional' as const:config.status};}
 const legacy=limits[id];return legacy?{...legacy,status:'verified' as const}:undefined;
}
export function validateInverterStrings(id:string,strings:number|null,component?:InverterStringComponent){const limit=inverterStringLimit(id,component);if(!limit&&strings!==null)throw new Error('The PV string limit has not been verified for this inverter.');if(limit&&strings!==null&&strings>limit.max)throw new Error(`This inverter supports at most ${limit.max} PV ${limit.max===1?'string':'strings'}. Reduce the string count or select an inverter with more inputs.`)}
