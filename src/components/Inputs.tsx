import Slider from './Slider';
import type { Params } from '../domain/calc';
import { RANGES } from '../state/useScenario';
import { formatKRW } from '../domain/format';

type Props = {
  live: Params;
  onChange: (field: keyof Params, value: number) => void;
};

export default function Inputs({ live, onChange }: Props) {
  return (
    <div className="inputs">
      <section className="input-group">
        <h2 className="input-group-title">적립</h2>
        <Slider
          label="초기 투자금"
          unit="원"
          {...RANGES.principal}
          value={live.principal}
          format={formatKRW}
          onChange={(v) => onChange('principal', v)}
        />
        <Slider
          label="월 적립액"
          unit="원"
          {...RANGES.monthly}
          value={live.monthly}
          format={formatKRW}
          onChange={(v) => onChange('monthly', v)}
        />
        <Slider
          label="적립 기간"
          unit="년"
          {...RANGES.contributionYears}
          value={live.contributionYears}
          onChange={(v) => onChange('contributionYears', v)}
        />
      </section>

      <section className="input-group">
        <h2 className="input-group-title">출금</h2>
        <Slider
          label="월 출금액"
          unit="원"
          {...RANGES.withdrawal}
          value={live.withdrawal}
          format={formatKRW}
          onChange={(v) => onChange('withdrawal', v)}
        />
      </section>

      <section className="input-group">
        <h2 className="input-group-title">시장 · 기간</h2>
        <Slider
          label="연 수익률"
          unit="%"
          {...RANGES.annualRate}
          value={live.annualRate}
          format={(v) => v.toFixed(1)}
          onChange={(v) => onChange('annualRate', v)}
        />
        <Slider
          label="총 기간"
          unit="년"
          {...RANGES.years}
          value={live.years}
          onChange={(v) => onChange('years', v)}
        />
      </section>
    </div>
  );
}
