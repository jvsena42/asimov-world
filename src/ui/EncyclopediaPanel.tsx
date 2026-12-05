import { useEffect } from 'react';
import { useAtlas } from '../state/store';
import { getLandmark, type PositionConfidence } from '../scene/landmarks';

const confidenceLabel: Record<PositionConfidence, string> = {
  stated: 'Position: established',
  inferred: 'Position: inferred from the text',
  speculative: 'Position: speculative',
};

/** Slides in over the galaxy only while a world is selected. */
export function EncyclopediaPanel() {
  const selectedId = useAtlas((s) => s.selectedId);
  const select = useAtlas((s) => s.select);
  const landmark = selectedId ? getLandmark(selectedId) : undefined;

  useEffect(() => {
    if (!landmark) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') select(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [landmark, select]);

  if (!landmark) return null;

  return (
    <aside className="encyclopedia" aria-label="Encyclopedia Galactica" aria-live="polite">
      <div className="encyclopedia__paper">
        <header className="encyclopedia__masthead">
          <span>Encyclopedia Galactica</span>
          <button
            type="button"
            className="encyclopedia__close"
            aria-label="Close entry"
            onClick={() => select(null)}
          >
            ×
          </button>
        </header>
        <article key={landmark.id} className="entry">
          <h2 className="entry__title">{landmark.name.toUpperCase()}</h2>
          <p className="entry__body">{landmark.entry}</p>
          <p className="entry__meta">{confidenceLabel[landmark.positionConfidence]}</p>
          {landmark.note && <p className="entry__note">Out-of-universe note: {landmark.note}</p>}
        </article>
      </div>
    </aside>
  );
}
