import type { Params } from '../domain/calc';
import { summary } from '../domain/calc';
import { formatKRW } from '../domain/format';

type Props = {
  live: Params;
  snapshot: Params | null;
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
  const liveS = summary(live);
  const snapS = snapshot ? summary(snapshot) : null;

  const delta = (a: number, b: number | undefined) =>
    snapS && b !== undefined ? a - b : null;

  return (
    <div className="results">
      <Card title="최종 평가액" value={liveS.finalValue}
            delta={delta(liveS.finalValue, snapS?.finalValue)} />
      <Card title="총 원금" value={liveS.totalContributed}
            delta={delta(liveS.totalContributed, snapS?.totalContributed)} />
      <Card title="총 수익" value={liveS.totalInterest}
            delta={delta(liveS.totalInterest, snapS?.totalInterest)} />
      <Card title="총 출금액" value={liveS.totalWithdrawn}
            delta={delta(liveS.totalWithdrawn, snapS?.totalWithdrawn)} />
    </div>
  );
}
