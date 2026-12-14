import { AgentLink } from './AgentLink';
import { HorizonControls } from './HorizonControls';

export function Header() {
  return (
    <header className="nameplate hud-plate">
      <h1 className="nameplate__title">Asimov World</h1>
      <span className="nameplate__sub">Galactic Atlas · Mk I</span>
      <AgentLink />
      <HorizonControls />
    </header>
  );
}
