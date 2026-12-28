import {describe,it,expect} from 'vitest';
import {energyEstimate,plannerInverterId,plannerBatteryId} from '../../src/lib/solar-planner';
describe('solar planner energy balance',()=>{
 const profile={bill:10000,rate:16,daytime:50,shade:0,sun:4.3,performance:75};
 it('uses the priced canonical 6 kW inverter and brand battery defaults',()=>{expect(plannerInverterId('deye_ref_6kw')).toBe('inv6');expect(plannerBatteryId(undefined,'Deye')).toBe('battery_deye_se_f16');expect(plannerBatteryId('custom','Deye')).toBe('custom')});
 it('does not deliver more battery energy than solar can charge',()=>{const result=energyEstimate(profile,0,620,2,16);expect(result.delivered).toBe(0);expect(result.bill).toBeCloseTo(10000)});
 it('preserves grid import and never saves more than the bill',()=>{const result=energyEstimate(profile,100,620,5,16);expect(result.bill).toBeCloseTo(.24*30*16);expect(result.savings).toBeLessThanOrEqual(profile.bill)});
 it('uses configured battery capacity for evening coverage',()=>{const small=energyEstimate(profile,20,620,1,5),large=energyEstimate(profile,20,620,1,16);expect(large.bill).toBeLessThan(small.bill)});
});

describe('customer bill and usage variations',()=>{
 const profile={bill:10000,rate:16,shade:10,sun:4.5,performance:85};
 for(const [daytime,expected] of [[25,1308],[50,762.59],[75,293.06]] as const)it(`calculates the ${daytime}% daytime profile with storage`,()=>{const result=energyEstimate({...profile,daytime},10,620,1,16);expect(result.bill).toBeCloseTo(expected,2);expect(result.savings).toBeCloseTo(profile.bill-expected,2)});
 it('shows a lower bill with storage than without it for balanced usage',()=>{const noBattery=energyEstimate({...profile,daytime:50},10,620,0,0);const withBattery=energyEstimate({...profile,daytime:50},10,620,1,16);expect(withBattery.bill).toBeLessThan(noBattery.bill)});
});
