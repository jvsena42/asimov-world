import { GalaxyScene } from './scene/GalaxyScene';
import { useAtlas } from './state/store';
import { Chronometer } from './ui/Chronometer';
import { ControlPanel } from './ui/ControlPanel';
import { EncyclopediaPanel } from './ui/EncyclopediaPanel';
import { Header } from './ui/Header';

export function App() {
  const effects = useAtlas((s) => s.effects);

  return (
    <div className={`app${effects ? ' has-effects' : ''}`}>
      <Header />
      <ControlPanel />
      <main className="viewport">
        <div className="viewport__screen">
          <GalaxyScene />
        </div>
      </main>
      <EncyclopediaPanel />
      <Chronometer />
      <p className="fan-note">
        A non-commercial fan project. All text is original; Isaac Asimov’s works belong to their rights
        holders.
      </p>
    </div>
  );
}
