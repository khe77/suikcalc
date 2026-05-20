import { useMemo } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend, ReferenceLine,
} from 'recharts';
import type { Point } from '../domain/calc';
import { formatKRW } from '../domain/format';

type Props = {
  liveSeries: Point[];
  snapSeries: Point[] | null;
};

type Row = {
  month: number;
  // Y values the LineChart actually graphs
  live: number;
  snapshot?: number;
  // Tooltip-only running totals (ride along, not graphed as lines)
  liveContrib: number;
  liveWithdrawn: number;
  snapContrib?: number;
  snapWithdrawn?: number;
};

const LIVE_COLOR = '#2563eb';
const SNAP_COLOR = '#9ca3af';

export default function GrowthChart({ liveSeries, snapSeries }: Props) {
  const data = useMemo<Row[]>(() => {
    const len = Math.max(liveSeries.length, snapSeries?.length ?? 0);
    const rows: Row[] = [];
    for (let i = 0; i < len; i++) {
      const lp = liveSeries[i];
      const sp = snapSeries?.[i];
      const row: Row = {
        month: i,
        live: lp?.value ?? NaN,
        liveContrib: lp?.contributed ?? 0,
        liveWithdrawn: lp?.withdrawn ?? 0,
      };
      if (snapSeries) {
        row.snapshot = sp?.value;
        row.snapContrib = sp?.contributed;
        row.snapWithdrawn = sp?.withdrawn;
      }
      rows.push(row);
    }
    return rows;
  }, [liveSeries, snapSeries]);

  const showZeroLine = useMemo(
    () => data.some((r) => r.live < 0 || (r.snapshot !== undefined && r.snapshot < 0)),
    [data],
  );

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
          <Tooltip content={<ChartTooltip />} />
          <Legend />
          {showZeroLine && (
            <ReferenceLine y={0} stroke="#dc2626" strokeDasharray="2 4"
                           label={{ value: '자산 0', position: 'insideLeft', fill: '#dc2626', fontSize: 11 }} />
          )}
          <Line type="monotone" dataKey="live" name="현재" stroke={LIVE_COLOR}
                strokeWidth={2} dot={false} isAnimationActive={false} />
          {snapSeries && (
            <Line type="monotone" dataKey="snapshot" name="스냅샷"
                  stroke={SNAP_COLOR} strokeDasharray="6 4" strokeWidth={2}
                  dot={false} isAnimationActive={false} />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

type ChartTooltipProps = {
  active?: boolean;
  payload?: Array<{ payload: Row }>;
  label?: unknown;
};

function ChartTooltip({ active, payload, label }: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0].payload;
  const m = Number(label);
  const years = Math.floor(m / 12);
  const months = m % 12;
  const hasSnap = row.snapshot !== undefined;

  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-label">{years}년 {months}개월</div>
      <TooltipBlock
        title="현재"
        color={LIVE_COLOR}
        value={row.live}
        contributed={row.liveContrib}
        withdrawn={row.liveWithdrawn}
      />
      {hasSnap && (
        <TooltipBlock
          title="스냅샷"
          color={SNAP_COLOR}
          value={row.snapshot!}
          contributed={row.snapContrib ?? 0}
          withdrawn={row.snapWithdrawn ?? 0}
        />
      )}
    </div>
  );
}

function TooltipBlock({
  title, color, value, contributed, withdrawn,
}: {
  title: string;
  color: string;
  value: number;
  contributed: number;
  withdrawn: number;
}) {
  return (
    <div className="chart-tooltip-block">
      <div className="chart-tooltip-row">
        <span className="chart-tooltip-dot" style={{ background: color }} />
        <span className="chart-tooltip-name">{title}</span>
        <span className="chart-tooltip-value">{formatKRW(value)}</span>
      </div>
      <div className="chart-tooltip-detail">
        적립 {formatKRW(contributed)}
        {withdrawn > 0 && <> · 출금 {formatKRW(withdrawn)}</>}
      </div>
    </div>
  );
}
