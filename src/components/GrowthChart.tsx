import { useMemo } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import type { Params } from '../domain/calc';
import { simulate } from '../domain/calc';
import { formatKRW } from '../domain/format';

type Props = {
  live: Params;
  snapshot: Params | null;
};

type Row = { month: number; live: number; snapshot?: number };

export default function GrowthChart({ live, snapshot }: Props) {
  const data = useMemo<Row[]>(() => {
    const liveSeries = simulate(live);
    const snapSeries = snapshot ? simulate(snapshot) : null;
    const len = Math.max(liveSeries.length, snapSeries?.length ?? 0);
    const rows: Row[] = [];
    for (let i = 0; i < len; i++) {
      const row: Row = { month: i, live: liveSeries[i]?.value ?? NaN };
      if (snapSeries) row.snapshot = snapSeries[i]?.value;
      rows.push(row);
    }
    return rows;
  }, [live, snapshot]);

  return (
    <div className="chart">
      <ResponsiveContainer width="100%" height="100%" minHeight={320}>
        <LineChart data={data} margin={{ top: 8, right: 16, bottom: 8, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="month"
            tickFormatter={(m: number) => `${Math.floor(m / 12)}년`}
            interval="preserveStartEnd"
          />
          <YAxis tickFormatter={(v: number) => formatKRW(v)} width={80} />
          <Tooltip
            formatter={(v) => formatKRW(Number(v))}
            labelFormatter={(m) => {
              const n = Number(m);
              return `${Math.floor(n / 12)}년 ${n % 12}개월`;
            }}
          />
          <Legend />
          <Line type="monotone" dataKey="live" name="현재" stroke="#2563eb"
                strokeWidth={2} dot={false} isAnimationActive={false} />
          {snapshot && (
            <Line type="monotone" dataKey="snapshot" name="스냅샷"
                  stroke="#9ca3af" strokeDasharray="6 4" strokeWidth={2}
                  dot={false} isAnimationActive={false} />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
