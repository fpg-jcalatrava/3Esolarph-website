/** Pure preliminary costing calculations. Money values are integer centavos. */
export type InverterGroup = { kw: number; quantity: number };
const tiers = [6, 8, 10, 12, 16];
const factors = [10000n, 13000n, 16900n, 21970n, 28561n];
const ceilDiv = (a: bigint, b: bigint) => (a + b - 1n) / b;

export function installationUnitPesos(basePesos: bigint, kw: number): { pesos: bigint; review: boolean } {
  if (basePesos < 0n || !Number.isFinite(kw) || kw <= 0) throw new Error('Invalid installation tier input');
  const index = tiers.findIndex(t => kw <= t);
  return { pesos: ceilDiv(basePesos * factors[index < 0 ? 4 : index], 10000n), review: index < 0 };
}

export function installationLotPesos(basePesos: bigint, groups: InverterGroup[]) {
  if (!groups.length) throw new Error('At least one inverter group is required');
  let total = 0n;
  let review = false;
  for (const group of groups) {
    if (!Number.isSafeInteger(group.quantity) || group.quantity < 1) throw new Error('Invalid inverter quantity');
    const tier = installationUnitPesos(basePesos, group.kw);
    total += tier.pesos * BigInt(group.quantity);
    review ||= tier.review;
  }
  return { pesos: total, review };
}

export function mounting(rows: number[], widthMm = 1134, gapMm = 20, spacingMm = 1200, endAllowanceMm = 100) {
  if (!rows.length || rows.some(x => !Number.isSafeInteger(x) || x <= 0) || ![widthMm, spacingMm].every(x => Number.isSafeInteger(x) && x > 0) || ![gapMm, endAllowanceMm].every(x => Number.isSafeInteger(x) && x >= 0)) throw new Error('Invalid mounting dimensions or rows');
  let rails = 0, feet = 0;
  for (const count of rows) {
    const length = count * widthMm + (count - 1) * gapMm + endAllowanceMm;
    if (!Number.isSafeInteger(length)) throw new Error('Mounting dimensions exceed safe range');
    rails += 2 * Math.ceil(length / 2400);
    feet += 2 * (Math.ceil(length / spacingMm) + 1);
  }
  const panels = rows.reduce((a, b) => a + b, 0);
  return { panels, rails, feet, midClamps: 2 * (panels - rows.length), endClamps: 4 * rows.length, splicers: rails - 2 * rows.length };
}

export function balancedRows(panels: number, count: number) {
  if (!Number.isSafeInteger(panels) || !Number.isSafeInteger(count) || count < 1 || panels < count) throw new Error('Invalid panel or row count');
  return Array.from({ length: count }, (_, i) => Math.floor(panels / count) + (i < panels % count ? 1 : 0));
}

/** Rates are integer basis points (100 = 1%); amounts are centavos. */
export function commercial(input: { direct: bigint; contingencyBps: bigint; extra: bigint; markup: { kind: 'percentage'; bps: bigint } | { kind: 'fixed'; centavos: bigint }; discount: bigint; vatBps: bigint; roundTo: bigint; minimumTotal?: bigint }) {
  const { direct, contingencyBps, extra, markup, discount, vatBps, roundTo, minimumTotal = 0n } = input;
  if ([direct, contingencyBps, extra, discount, vatBps, roundTo, minimumTotal, markup.kind === 'fixed' ? markup.centavos : markup.bps].some(x => x < 0n)) throw new Error('Amounts and rates must be nonnegative');
  // Half-up to one centavo at each percentage-based financial step.
  const pct = (amount: bigint, bps: bigint) => (amount * bps + 5000n) / 10000n;
  const contingency = pct(direct, contingencyBps), adjusted = direct + contingency + extra;
  const markupAmount = markup.kind === 'fixed' ? markup.centavos : pct(adjusted, markup.bps);
  const unbounded = adjusted + markupAmount - discount, raw = unbounded < 0n ? 0n : unbounded;
  const rounded = roundTo === 0n ? raw : ceilDiv(raw, roundTo) * roundTo;
  // Find the smallest pre-VAT selling price whose rounded total reaches the package minimum.
  let low = rounded, high = rounded + minimumTotal;
  while (low < high) { const middle = (low + high) / 2n; if (middle + pct(middle, vatBps) >= minimumTotal) high = middle; else low = middle + 1n; }
  const selling = low, minimumAdjustment = selling - rounded;
  const vat = pct(selling, vatBps), profit = selling - adjusted;
  return { direct, contingency, adjusted, markupAmount, raw, roundingAdjustment: rounded - raw, minimumAdjustment, selling, vat, total: selling + vat, profit };
}
