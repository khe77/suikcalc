import { describe, test, expect } from 'vitest';
import { simulate, summary, type Params } from './calc';

const base: Params = { principal: 1_000_000, monthly: 0, annualRate: 0, years: 1 };

describe('simulate', () => {
  test('returns months 0..N (N+1 points)', () => {
    const out = simulate({ ...base, years: 2 });
    expect(out).toHaveLength(25);
    expect(out[0].month).toBe(0);
    expect(out.at(-1)!.month).toBe(24);
  });

  test('zero rate, zero monthly — value stays at principal', () => {
    const out = simulate({ ...base, years: 5 });
    expect(out.at(-1)!.value).toBe(1_000_000);
    expect(out.at(-1)!.contributed).toBe(1_000_000);
  });

  test('zero monthly — matches lump-sum compound formula', () => {
    const out = simulate({ principal: 1_000_000, monthly: 0, annualRate: 10, years: 10 });
    expect(out.at(-1)!.value).toBeCloseTo(1_000_000 * Math.pow(1.1, 10), -2);
  });

  test('zero principal — matches monthly annuity FV formula', () => {
    // FV of annuity (end-of-period contributions):
    // PMT * (((1+i)^n - 1) / i), where i = (1+r)^(1/12) - 1, n = years*12
    const r = 0.06, years = 5, pmt = 100_000;
    const i = Math.pow(1 + r, 1 / 12) - 1;
    const n = years * 12;
    const expected = pmt * ((Math.pow(1 + i, n) - 1) / i);
    const out = simulate({ principal: 0, monthly: pmt, annualRate: r * 100, years });
    expect(out.at(-1)!.value).toBeCloseTo(expected, -2);
  });

  test('negative rate produces decreasing value with zero monthly', () => {
    const out = simulate({ principal: 1_000_000, monthly: 0, annualRate: -5, years: 3 });
    expect(out.at(-1)!.value).toBeLessThan(1_000_000);
  });

  test('contributed equals principal + monthly * months', () => {
    const out = simulate({ principal: 500_000, monthly: 50_000, annualRate: 7, years: 2 });
    expect(out.at(-1)!.contributed).toBe(500_000 + 50_000 * 24);
  });
});

describe('summary', () => {
  test('returns finalValue + totals consistent with simulate', () => {
    const p: Params = { principal: 1_000_000, monthly: 50_000, annualRate: 7, years: 10 };
    const s = summary(p);
    const series = simulate(p);
    expect(s.finalValue).toBeCloseTo(series.at(-1)!.value, 6);
    expect(s.totalContributed).toBe(series.at(-1)!.contributed);
  });

  test('invariant: finalValue = totalContributed + totalInterest', () => {
    const p: Params = { principal: 5_000_000, monthly: 100_000, annualRate: 6, years: 20 };
    const s = summary(p);
    expect(s.finalValue).toBeCloseTo(s.totalContributed + s.totalInterest, 6);
  });
});
