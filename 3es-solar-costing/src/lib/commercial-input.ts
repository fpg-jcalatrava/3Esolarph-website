import {z} from 'zod';
const decimal=z.string().regex(/^\d{1,10}(?:\.\d{1,2})?$/,'Enter a non-negative number with at most two decimal places.');
export const commercialSchema=z.object({markupMode:z.enum(['percentage','fixed']).default('percentage'),markupValue:decimal.default('25'),contingency:decimal.default('0'),extra:decimal.default('0'),discount:decimal.default('0'),vat:decimal.default('0'),roundTo:decimal.default('5000'),minimumTotal:decimal.default('0')});
export type CommercialFields=z.infer<typeof commercialSchema>;
export const commercialDefaults:CommercialFields={markupMode:'percentage',markupValue:'25',contingency:'0',extra:'0',discount:'0',vat:'0',roundTo:'5000',minimumTotal:'0'};
/** Convert decimal percentages to basis points and PHP amounts to centavos without floats. */
function hundredths(value:string):bigint {const [whole,fraction='']=value.split('.');return BigInt(whole)*100n+BigInt((fraction+'00').slice(0,2));}
export function commercialTerms(value:CommercialFields) {
 const parsed=commercialSchema.parse(value);const contingencyBps=hundredths(parsed.contingency),vatBps=hundredths(parsed.vat),markup=hundredths(parsed.markupValue);
 if(contingencyBps>100000n||vatBps>100000n||(parsed.markupMode==='percentage'&&markup>100000n))throw new Error('Percentage cannot exceed 1,000%.');
 return {contingencyBps,extra:hundredths(parsed.extra),markup:parsed.markupMode==='percentage'?{kind:'percentage' as const,bps:markup}:{kind:'fixed' as const,centavos:markup},discount:hundredths(parsed.discount),vatBps,roundTo:hundredths(parsed.roundTo),minimumTotal:hundredths(parsed.minimumTotal)};
}
