import { useAtlas } from '../state/store';
import { atlas } from '../model/atlas';
import { unreadCount } from '../model/spoilers';

export function Header() {
  const horizon = useAtlas((s) => s.horizon);
  const setHorizon = useAtlas((s) => s.setHorizon);
  const progress = useAtlas((s) => s.progress);
  const shelfOpen = useAtlas((s) => s.shelfOpen);
  const setShelfOpen = useAtlas((s) => s.setShelfOpen);
  const unread = unreadCount(atlas, progress);

  return (
    <header className="nameplate hud-plate">
      <h1 className="nameplate__title">Asimov World</h1>
      <span className="nameplate__sub">Galactic Atlas · Mk I</span>
      <div className="horizon-row">
        <label className="toggle" title="Hide everything from books you have not read">
          <input
            type="checkbox"
            aria-label="Spoiler horizon"
            checked={horizon}
            onChange={(e) => setHorizon(e.target.checked)}
          />
          <span className="toggle__track" aria-hidden="true">
            <span className="toggle__lever" />
          </span>
          <span className="horizon-row__label">
            <span className="horizon-row__long">Spoiler horizon</span>
            <span className="horizon-row__short">Spoilers hidden</span>:{' '}
            <strong>{horizon ? 'On' : 'Off'}</strong>
          </span>
        </label>
        {horizon && (
          <button
            type="button"
            className="shelf-button"
            aria-expanded={shelfOpen}
            onClick={() => setShelfOpen(!shelfOpen)}
          >
            Shelf · {unread} unread
          </button>
        )}
      </div>
    </header>
  );
}
