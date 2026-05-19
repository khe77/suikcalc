const MAN = 10_000;
const EOK = 100_000_000;

export function formatKRW(value: number): string {
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);

  if (abs < MAN) {
    return sign + Math.floor(abs).toLocaleString('en-US');
  }
  if (abs < EOK) {
    const man = Math.floor(abs / MAN);
    return sign + man.toLocaleString('en-US') + '만';
  }
  const eok = abs / EOK;
  return sign + eok.toFixed(2) + '억';
}
