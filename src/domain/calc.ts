export type Params = {
  principal: number;
  monthly: number;
  annualRate: number; // percent, e.g. 7
  years: number;
  contributionYears: number;
  withdrawal: number;
};

export type Point = {
  month: number;
  value: number;
  contributed: number;
  withdrawn: number;
};

export function simulate(p: Params): Point[] {
  const monthlyRate = Math.pow(1 + p.annualRate / 100, 1 / 12) - 1;
  const totalMonths = p.years * 12;
  const contributionMonths = Math.min(p.contributionYears, p.years) * 12;
  let value = p.principal;
  let contributed = p.principal;
  let withdrawn = 0;
  const out: Point[] = [{ month: 0, value, contributed, withdrawn }];
  for (let m = 1; m <= totalMonths; m++) {
    if (m <= contributionMonths) {
      value = value * (1 + monthlyRate) + p.monthly;
      contributed += p.monthly;
    } else {
      value = value * (1 + monthlyRate) - p.withdrawal;
      withdrawn += p.withdrawal;
    }
    out.push({ month: m, value, contributed, withdrawn });
  }
  return out;
}

export type Totals = {
  finalValue: number;
  totalContributed: number;
  totalInterest: number;
  totalWithdrawn: number;
};

// Invariant: finalValue = totalContributed + totalInterest - totalWithdrawn
// totalInterest is the pure market gain accumulated over the lifecycle,
// independent of how much was withdrawn (so it stays meaningful even after
// the withdrawal phase pushes finalValue below totalContributed).
export function totalsFromSeries(series: Point[]): Totals {
  const last = series[series.length - 1];
  return {
    finalValue: last.value,
    totalContributed: last.contributed,
    totalWithdrawn: last.withdrawn,
    totalInterest: last.value + last.withdrawn - last.contributed,
  };
}

export function summary(p: Params): Totals {
  return totalsFromSeries(simulate(p));
}
