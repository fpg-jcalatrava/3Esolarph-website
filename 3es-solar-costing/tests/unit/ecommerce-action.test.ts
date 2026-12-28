import {describe,it,expect} from 'vitest';
import {ecommerceNeedsAction} from '../../src/lib/ecommerce-action';
describe('website proposal action needed',()=>{
 it('remains visible until a proposal email has been accepted',()=>{expect(ecommerceNeedsAction('ECOMMERCE','p1',new Set())).toBe(true);expect(ecommerceNeedsAction('ECOMMERCE','p1',new Set(['p1']))).toBe(false)});
 it('does not mark other projects or missing ids',()=>{expect(ecommerceNeedsAction('INTERNAL','p1',new Set())).toBe(false);expect(ecommerceNeedsAction('ECOMMERCE',undefined,new Set())).toBe(false)});
});
