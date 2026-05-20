import { describe, test, expect } from 'vitest';
import { simulate, summary, type Params } from './calc';

// contributionYears: 50 (slider max) ensures the withdrawal branch never
// fires for these baseline tests, preserving pre-feature behavior bit-exact.
const base: Params = {
  principal: 1_000_000, monthly: 0, annualRate: 0, years: 1,
  contributionYears: 50, withdrawal: 0,
};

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
    const out = simulate({
      principal: 1_000_000, monthly: 0, annualRate: 10, years: 10,
      contributionYears: 50, withdrawal: 0,
    });
    expect(out.at(-1)!.value).toBeCloseTo(1_000_000 * Math.pow(1.1, 10), -2);
  });

  test('zero principal — matches monthly annuity FV formula', () => {
    // FV of annuity (end-of-period contributions):
    // PMT * (((1+i)^n - 1) / i), where i = (1+r)^(1/12) - 1, n = years*12
    const r = 0.06, years = 5, pmt = 100_000;
    const i = Math.pow(1 + r, 1 / 12) - 1;
    const n = years * 12;
    const expected = pmt * ((Math.pow(1 + i, n) - 1) / i);
    const out = simulate({
      principal: 0, monthly: pmt, annualRate: r * 100, years,
      contributionYears: 50, withdrawal: 0,
    });
    expect(out.at(-1)!.value).toBeCloseTo(expected, -2);
  });

  test('negative rate produces decreasing value with zero monthly', () => {
    const out = simulate({
      principal: 1_000_000, monthly: 0, annualRate: -5, years: 3,
      contributionYears: 50, withdrawal: 0,
    });
    expect(out.at(-1)!.value).toBeLessThan(1_000_000);
  });

  test('contributed equals principal + monthly * months', () => {
    const out = simulate({
      principal: 500_000, monthly: 50_000, annualRate: 7, years: 2,
      contributionYears: 50, withdrawal: 0,
    });
    expect(out.at(-1)!.contributed).toBe(500_000 + 50_000 * 24);
  });

  // --- withdrawal phase ---

  test('withdrawal only (contributionYears=0) — zero rate', () => {
    const out = simulate({
      principal: 10_000_000, monthly: 500_000, annualRate: 0, years: 5,
      contributionYears: 0, withdrawal: 100_000,
    });
    // All 60 months withdraw, no contributions
    expect(out.at(-1)!.value).toBe(10_000_000 - 100_000 * 60);
    expect(out.at(-1)!.withdrawn).toBe(100_000 * 60);
    expect(out.at(-1)!.contributed).toBe(10_000_000); // only the initial principal
  });

  test('contributionYears > years — degenerates to pure contribution', () => {
    const p: Params = {
      principal: 500_000, monthly: 50_000, annualRate: 7, years: 2,
      contributionYears: 99, withdrawal: 12_345, // withdrawal ignored
    };
    const out = simulate(p);
    expect(out.at(-1)!.contributed).toBe(500_000 + 50_000 * 24);
    expect(out.at(-1)!.withdrawn).toBe(0);
  });

  test('boundary case: 1yr contribute + 1yr withdraw at 0% rate cancels out', () => {
    const out = simulate({
      principal: 1_000_000, monthly: 100_000, annualRate: 0, years: 2,
      contributionYears: 1, withdrawal: 100_000,
    });
    // After 12 months of contribution at 0%: value = principal + 100K*12
    expect(out[12].value).toBe(1_000_000 + 100_000 * 12);
    expect(out[12].withdrawn).toBe(0);
    // After 12 more months of withdrawal at 0%: back to principal
    expect(out.at(-1)!.value).toBe(1_000_000);
    expect(out.at(-1)!.withdrawn).toBe(100_000 * 12);
    expect(out.at(-1)!.contributed).toBe(1_000_000 + 100_000 * 12);
  });

  test('value may go negative during withdrawal phase (no flooring)', () => {
    const out = simulate({
      principal: 1_000_000, monthly: 0, annualRate: 0, years: 2,
      contributionYears: 0, withdrawal: 100_000,
    });
    // 24 months × 100K withdrawal = 2.4M, but principal is only 1M
    expect(out.at(-1)!.value).toBe(1_000_000 - 100_000 * 24);
    expect(out.at(-1)!.value).toBeLessThan(0);
  });
});

describe('summary', () => {
  test('returns finalValue + totals consistent with simulate', () => {
    const p: Params = {
      principal: 1_000_000, monthly: 50_000, annualRate: 7, years: 10,
      contributionYears: 50, withdrawal: 0,
    };
    const s = summary(p);
    const series = simulate(p);
    expect(s.finalValue).toBeCloseTo(series.at(-1)!.value, 6);
    expect(s.totalContributed).toBe(series.at(-1)!.contributed);
    expect(s.totalWithdrawn).toBe(series.at(-1)!.withdrawn);
  });

  test('invariant: finalValue = totalContributed + totalInterest − totalWithdrawn', () => {
    const p: Params = {
      principal: 5_000_000, monthly: 100_000, annualRate: 6, years: 20,
      contributionYears: 50, withdrawal: 0,
    };
    const s = summary(p);
    expect(s.finalValue).toBeCloseTo(
      s.totalContributed + s.totalInterest - s.totalWithdrawn,
      6,
    );
  });

  test('mixed-phase invariant holds with active withdrawal', () => {
    const p: Params = {
      principal: 10_000_000, monthly: 500_000, annualRate: 7, years: 30,
      contributionYears: 20, withdrawal: 2_000_000,
    };
    const s = summary(p);
    expect(s.finalValue).toBeCloseTo(
      s.totalContributed + s.totalInterest - s.totalWithdrawn,
      6,
    );
    // sanity: should have actual withdrawals (10 years * 12 months * 2M = 240M)
    expect(s.totalWithdrawn).toBe(2_000_000 * 12 * 10);
  });
});
