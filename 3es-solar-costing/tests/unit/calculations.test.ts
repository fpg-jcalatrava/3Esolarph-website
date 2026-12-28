import { describe, expect, it } from 'vitest';
import { balancedRows, commercial, installationLotPesos, installationUnitPesos, mounting } from '../../src/lib/calculations';
import master from '../../references/v2.1.7/3ES_Master_Data.json';

describe('v2.1.7 costing foundation', () => {
  it('retains the source component and inverter counts', () => {
    expect(master.components).toHaveLength(44);
    expect(master.components.filter(c => c.category === 'Inverters')).toHaveLength(20);
  });
  it('uses exact cumulative tiers and independently sums inverter lots', () => {
    expect([6,8,10,12,16].map(kw => installationUnitPesos(3000n, kw).pesos)).toEqual([3000n,3900n,5070n,6591n,8569n]);
    expect(installationLotPesos(3000n, [{kw:16,quantity:2}]).pesos).toBe(17138n);
    expect(installationLotPesos(3000n, [{kw:6,quantity:1},{kw:8,quantity:1}]).pesos).toBe(6900n);
    expect(installationUnitPesos(3000n, 17).review).toBe(true);
  });
  it('uses 2.4m rails without offcut reuse', () => {
    expect(balancedRows(12,2)).toEqual([6,6]);
    expect(mounting([6,6])).toEqual({panels:12,rails:12,feet:28,midClamps:20,endClamps:8,splicers:8});
  });
  it('applies contingency, markup, discount, rounding and VAT in order', () => {
    const c = commercial({direct:30391000n,contingencyBps:800n,extra:0n,markup:{kind:'percentage',bps:1000n},discount:0n,vatBps:0n,roundTo:500000n});
    expect(c.adjusted).toBe(32822280n);
    expect(c.selling).toBe(36500000n);
    expect(c.profit).toBe(3677720n);
    const taxed = commercial({direct:10000000n,contingencyBps:1000n,extra:0n,markup:{kind:'percentage',bps:2500n},discount:300000n,vatBps:1200n,roundTo:500000n});
    expect(taxed.selling).toBe(13500000n);
    expect(taxed.vat).toBe(1620000n);
    expect(taxed.profit).toBe(2500000n);
  });
});
