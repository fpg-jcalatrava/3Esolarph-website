import { describe, expect, it } from 'vitest';
import { estimateAppliances } from '../src/lib/appliances';

describe('appliance planner', () => {
  it('uses combined running load and battery count to estimate constant-load runtime', () => {
    const loads = [{ quantity: 4, watts: 10 }, { quantity: 1, watts: 60 }];
    const one = estimateAppliances(loads, 6, 1, 314);
    const two = estimateAppliances(loads, 6, 2, 314);
    expect(one.totalWatts).toBe(100);
    expect(one.batteryNominalKwh).toBeCloseTo(16.0768);
    expect(one.runtimeHours).toBeCloseTo(130.22208);
    expect(two.runtimeHours).toBeCloseTo(one.runtimeHours! * 2);
  });
  it('does not give a runtime when the running load exceeds inverter rating', () => {
    const result = estimateAppliances([{ quantity: 6, watts: 1200 }], 6, 1, 314);
    expect(result.exceedsInverter).toBe(true);
    expect(result.runtimeHours).toBeNull();
  });
  it('does not infer voltage for an unconfirmed battery configuration', () => {
    expect(estimateAppliances([{ quantity: 1, watts: 100 }], 6, 1, 200).runtimeHours).toBeNull();
    expect(estimateAppliances([], 6, 1, 314).runtimeHours).toBeNull();
  });
});

describe('appliance package recommendation', () => {
  const options = [
    { slug:'6kw', name:'6kW Hybrid', inverter_kw:6, panels:10, panel_watts:620, price_centavos:35000000, batteries:1, battery_ah:314 },
    { slug:'8kw', name:'8kW Hybrid', inverter_kw:8, panels:14, panel_watts:620, price_centavos:43000000, batteries:1, battery_ah:314 },
  ];
  it('chooses the least expensive package meeting running load and daily energy', async () => {
    const { recommendForAppliances } = await import('../src/lib/appliances');
    expect(recommendForAppliances([{quantity:1,watts:1000}], 6, options)?.selected?.slug).toBe('6kw');
    expect(recommendForAppliances([{quantity:1,watts:1000}], 20, options)?.selected?.slug).toBe('8kw');
  });
  it('does not recommend an undersized package or guess for an empty catalog', async () => {
    const { recommendForAppliances } = await import('../src/lib/appliances');
    expect(recommendForAppliances([{quantity:1,watts:9000}], 1, options)?.selected).toBeNull();
    expect(recommendForAppliances([{quantity:0,watts:1000}], 6, options)).toBeNull();
    expect(recommendForAppliances([{quantity:1,watts:1000}], 6, [])).toBeNull();
  });
  it('keeps the bill-based appliance example below the illustrative inverter load limit', async () => {
    const { exampleAppliances } = await import('../src/lib/appliances');
    expect(exampleAppliances(6).totalWatts).toBeLessThanOrEqual(3000);
  });
});

describe('appliance selections in links', () => {
  it('preserves valid selections and rejects malformed or unsafe input', async () => {
    const { parseApplianceQuery } = await import('../src/lib/appliances');
    const valid = '2:10,0:60,1:150,0:100,0:65,0:15,1:1200,0:700';
    expect(parseApplianceQuery(valid, '8').loads?.[0]).toEqual({quantity:2,watts:10});
    expect(parseApplianceQuery(valid, '8').hours).toBe('8');
    expect(parseApplianceQuery('999:10', '25')).toEqual({loads:null,hours:'6'});
    expect(parseApplianceQuery('2:10,0:60,1:150,0:100,0:65,0:15,1:99999,0:700', '6').loads).toBeNull();
  });
});
