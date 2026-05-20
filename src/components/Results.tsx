import type { Totals } from '../domain/calc';
import { formatKRW } from '../domain/format';

type Props = {
  live: Totals;
  snapshot: Totals | null;
};

type CardProps = {
  title: string;
  value: number;
  delta: number | null;
};

function Card({ title, value, delta }: CardProps) {
  const deltaCls = delta === null ? '' : delta >= 0 ? 'delta up' : 'delta down';
  const arrow = delta === null ? '' : delta >= 0 ? '▲' : '▼';
  return (
    <div className="card">
      <div className="card-title">{title}</div>
      <div className="card-value">{formatKRW(value)}</div>
      {delta !== null && (
        <div className={deltaCls}>
          {arrow} {formatKRW(Math.abs(delta))}
        </div>
      )}
    </div>
  );
}

export default function Results({ live, snapshot }: Props) {
  const delta = (a: number, b: number | undefined) =>
    snapshot && b !== undefined ? a - b : null;

  return (
    <div className="results">
      <Card title="최종 평가액" value={live.finalValue}
            delta={delta(live.finalValue, snapshot?.finalValue)} />
      <Card title="총 원금" value={live.totalContributed}
            delta={delta(live.totalContributed, snapshot?.totalContributed)} />
      <Card title="총 수익" value={live.totalInterest}
            delta={delta(live.totalInterest, snapshot?.totalInterest)} />
      <Card title="총 출금액" value={live.totalWithdrawn}
            delta={delta(live.totalWithdrawn, snapshot?.totalWithdrawn)} />
    </div>
  );
}
