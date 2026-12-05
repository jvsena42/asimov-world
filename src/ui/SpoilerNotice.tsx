import { useAtlas } from '../state/store';

/** First-run notice: the atlas shows everything unless the reader asks otherwise. */
export function SpoilerNotice() {
  const dismissed = useAtlas((s) => s.noticeDismissed);
  const dismiss = useAtlas((s) => s.dismissNotice);
  const setHorizon = useAtlas((s) => s.setHorizon);
  if (dismissed) return null;

  return (
    <aside className="notice hud-plate" role="note" aria-label="Spoiler notice">
      <p className="notice__text">
        <strong>This atlas contains spoilers for every book.</strong> Turn on the spoiler horizon to see only
        what you have read.
      </p>
      <div className="notice__actions">
        <button type="button" className="brass-button" onClick={() => setHorizon(true)}>
          Enable spoiler horizon
        </button>
        <button type="button" className="text-button" onClick={dismiss}>
          Show everything
        </button>
      </div>
    </aside>
  );
}
