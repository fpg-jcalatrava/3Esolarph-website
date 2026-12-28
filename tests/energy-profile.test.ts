import {describe,expect,it} from 'vitest';
import {daytimeForProfile,energyProfileFromDaytime} from '../src/lib/energy-profile';
describe('customer energy profiles',()=>{
 it('uses the correct share for each estimator',()=>{expect(daytimeForProfile('balanced')).toBe(50);expect(daytimeForProfile('daytime')).toBe(75);expect(daytimeForProfile('nighttime')).toBe(25)});
 it('recognizes both current and legacy calculator profiles',()=>{expect(energyProfileFromDaytime('20')).toBe('nighttime');expect(energyProfileFromDaytime('25')).toBe('nighttime');expect(energyProfileFromDaytime('70')).toBe('daytime');expect(energyProfileFromDaytime('75')).toBe('daytime');expect(energyProfileFromDaytime('50')).toBe('balanced')});
});
