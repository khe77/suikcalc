export type Params = {
  principal: number;
  monthly: number;
  annualRate: number; // percent, e.g. 7
  years: number;
};

export type Point = {
  month: number;
  value: number;
  contributed: number;
};

export function simulate(p: Params): Point[] {
  const monthlyRate = Math.pow(1 + p.annualRate / 100, 1 / 12) - 1;
  const totalMonths = p.years * 12;
  let value = p.principal;
  let contributed = p.principal;
  const out: Point[] = [{ month: 0, value, contributed }];
  for (let m = 1; m <= totalMonths; m++) {
    value = value * (1 + monthlyRate) + p.monthly;
    contributed += p.monthly;
    out.push({ month: m, value, contributed });
  }
  return out;
}
