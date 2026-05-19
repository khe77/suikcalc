import { useScenario } from './state/useScenario';
import Inputs from './components/Inputs';
import SnapshotBar from './components/SnapshotBar';
import Results from './components/Results';
import GrowthChart from './components/GrowthChart';
import type { Params } from './domain/calc';

export default function App() {
  const [scenario, dispatch] = useScenario();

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
          <Results live={scenario.live} snapshot={scenario.snapshot} />
          <GrowthChart live={scenario.live} snapshot={scenario.snapshot} />
        </section>
      </main>
    </div>
  );
}
