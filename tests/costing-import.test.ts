import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function initializeCalculator() {
  const html = readFileSync('private/costing/calculator-v2.1.7.html', 'utf8');
  const script = html.slice(html.indexOf('<script>') + '<script>'.length, html.lastIndexOf('</script>'));
  const elements: Record<string, { value: string; innerHTML: string; textContent: string }> = {};
  const context = vm.createContext({ document: { getElementById: (id: string) => elements[id] ??= { value: '', innerHTML: '', textContent: '' } }, Intl, Math, Number, String, Set, Array, Object, JSON, Error });
  vm.runInContext(script, context, { timeout: 5000 });
  return { context, elements };
}

describe('imported project costing calculator', () => {
  it('initializes with the 6 kW Deye hybrid configuration and calculates a price', () => {
    const { context, elements } = initializeCalculator();
    const result = vm.runInContext('calc()', context);
    expect(result.kw).toBe(6);
    expect(result.p).toBe(10);
    expect(result.b).toBe(1);
    expect(Number.isFinite(result.total)).toBe(true);
    expect(elements.summary.innerHTML).toContain('Estimated selling price');
  });
  it('keeps internal prices out of the supplier RFQ export', () => {
    const { context } = initializeCalculator();
    const rows: unknown[][] = vm.runInContext('supplierRows(calc())', context);
    expect(rows[0]).not.toContain('Cost');
    expect(rows[0]).not.toContain('Subtotal');
    expect(rows.slice(1).every(row => row[6] === '')).toBe(true);
  });
});
