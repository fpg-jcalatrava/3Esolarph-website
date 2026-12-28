import {describe,expect,it} from 'vitest';
import {inquiryEnergyProfile} from '../../src/lib/inquiry-energy-profile';
describe('website inquiry energy profile',()=>{it('maps the customer choice to the admin planner profile',()=>{expect(inquiryEnergyProfile('balanced')?.daytime).toBe(50);expect(inquiryEnergyProfile('daytime')?.daytime).toBe(75);expect(inquiryEnergyProfile('nighttime')?.daytime).toBe(25);expect(inquiryEnergyProfile(undefined)).toBeNull()})});
