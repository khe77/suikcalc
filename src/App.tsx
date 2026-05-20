import { useMemo } from 'react';
import { useScenario } from './state/useScenario';
import Inputs from './components/Inputs';
import SnapshotBar from './components/SnapshotBar';
import Results from './components/Results';
import GrowthChart from './components/GrowthChart';
import { simulate, totalsFromSeries, type Params } from './domain/calc';

export default function App() {
  const [scenario, dispatch] = useScenario();

  // Derive series + totals once per render. Children consume the cached
  // result, avoiding the previous pattern where Results and GrowthChart
  // each ran simulate() independently (up to 4 calls per slider tick).
  const liveSeries = useMemo(() => simulate(scenario.live), [scenario.live]);
  const snapSeries = useMemo(
    () => (scenario.snapshot ? simulate(scenario.snapshot) : null),
    [scenario.snapshot],
  );
  const liveTotals = useMemo(() => totalsFromSeries(liveSeries), [liveSeries]);
  const snapTotals = useMemo(
    () => (snapSeries ? totalsFromSeries(snapSeries) : null),
    [snapSeries],
  );

  return (
    <div className="app">
      <header className="app-header">
        <h1>suikcalc</h1>
        <span className="tagline">투자 수익률 시나리오 시뮬레이터</span>
      </header>
      <main className="app-main">
        <aside className="panel-left">
          <Inputs
            live={scenario.live}
            onChange={(field: keyof Params, value: number) =>
              dispatch({ type: 'setField', field, value })
            }
          />
          <SnapshotBar
            hasSnapshot={scenario.snapshot !== null}
            onTake={() => dispatch({ type: 'takeSnapshot' })}
            onClear={() => dispatch({ type: 'clearSnapshot' })}
            onRestore={() => dispatch({ type: 'restoreSnapshot' })}
          />
        </aside>
        <section className="panel-right">
          <Results live={liveTotals} snapshot={snapTotals} />
          <GrowthChart liveSeries={liveSeries} snapSeries={snapSeries} />
        </section>
      </main>
    </div>
  );
}
