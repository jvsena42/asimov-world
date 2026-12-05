import { GalaxyScene } from './scene/GalaxyScene';
import { useAtlas } from './state/store';
import { Chronometer } from './ui/Chronometer';
import { ControlPanel } from './ui/ControlPanel';
import { EncyclopediaPanel } from './ui/EncyclopediaPanel';
import { Header } from './ui/Header';
import { Shelf } from './ui/Shelf';
import { SpoilerNotice } from './ui/SpoilerNotice';

/**
 * The galaxy fills the screen; every control floats above it as a compact overlay
 * (the HUD), so the 3D view always has the most space.
 */
export function App() {
  const effects = useAtlas((s) => s.effects);

  return (
    <div className={`app${effects ? ' has-effects' : ''}`}>
      <main className="viewport">
        <GalaxyScene />
      </main>
      <div className="hud">
        <div className="hud__top-left">
          <Header />
          <ControlPanel />
          <Shelf />
        </div>
        <SpoilerNotice />
        <EncyclopediaPanel />
        <Chronometer />
      </div>
    </div>
  );
}
