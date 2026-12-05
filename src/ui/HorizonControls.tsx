import { useAtlas } from '../state/store';
import { atlas } from '../model/atlas';
import { unreadCount } from '../model/spoilers';

/**
 * The spoiler horizon switch and the shelf button. Desktop shows it in the nameplate;
 * on a phone it moves into the Menu panel (`inMenu`), and CSS shows one or the other.
 */
export function HorizonControls({ inMenu = false }: { inMenu?: boolean }) {
  const horizon = useAtlas((s) => s.horizon);
  const setHorizon = useAtlas((s) => s.setHorizon);
  const progress = useAtlas((s) => s.progress);
  const shelfOpen = useAtlas((s) => s.shelfOpen);
  const setShelfOpen = useAtlas((s) => s.setShelfOpen);
  const unread = unreadCount(atlas, progress);

  return (
    <div className={`horizon-row${inMenu ? ' horizon-row--menu' : ''}`}>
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
          Spoiler horizon: <strong>{horizon ? 'On' : 'Off'}</strong>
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
  );
}
