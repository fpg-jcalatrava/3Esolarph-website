import {describe,it,expect} from 'vitest';
import {approvalBlockers,requiresAlternativeBatteryApproval} from '../../src/lib/approval';
const complete={missingPrices:0,hybrid:true,verifiedStrings:2,batteryCount:1,batteryDetailsComplete:true,technicalReviewConfirmed:true,commercialReviewConfirmed:true,paymentPercentages:[50,50]};
describe('quotation approval prerequisites',()=>{
 it('identifies missing prices, battery details, technical review and payment terms',()=>{const result=approvalBlockers({...complete,missingPrices:1,verifiedStrings:null,batteryDetailsComplete:false,technicalReviewConfirmed:false,commercialReviewConfirmed:false,paymentPercentages:[]});expect(result).toHaveLength(6)});
 it('permits a fully reviewed configuration through prerequisite validation',()=>expect(approvalBlockers(complete)).toEqual([]));
 it('does not require a battery details for battery-free projects',()=>expect(approvalBlockers({...complete,hybrid:false,verifiedStrings:null,batteryCount:0,batteryDetailsComplete:false})).toEqual([]));
 it('rejects invalid payment splits',()=>expect(approvalBlockers({...complete,paymentPercentages:[50,40]})).toHaveLength(1));
 it('identifies alternative battery brands',()=>{expect(requiresAlternativeBatteryApproval('Deye',' deye ')).toBe(false);expect(requiresAlternativeBatteryApproval('Solis','Dyness')).toBe(true)});
});
