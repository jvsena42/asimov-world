import { lazy, Suspense, useEffect } from 'react';
import { startWebMcp } from './agent/webmcp';
import { useSound } from './audio/useSound';
import { useNarration } from './audio/useNarration';

/** three.js and the scene load as their own chunk, so the instrument panel appears first. */
const GalaxyScene = lazy(() => import('./scene/GalaxyScene'));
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
  useSound();
  useNarration();
  useEffect(() => {
    const controller = new AbortController();
    const { setAgentLink, noteAgentCall } = useAtlas.getState();
    void startWebMcp(controller.signal, { onReady: () => setAgentLink('ready'), onCall: noteAgentCall });
    return () => controller.abort();
  }, []);

  return (
    <div className={`app${effects ? ' has-effects' : ''}`}>
      <main className="viewport">
        <Suspense fallback={<p className="viewport__loading">Warming up the projector…</p>}>
          <GalaxyScene />
        </Suspense>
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
