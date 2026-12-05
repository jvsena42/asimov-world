import { useAtlas } from '../state/store';
import { getLandmark, type PositionConfidence } from '../scene/landmarks';

const confidenceLabel: Record<PositionConfidence, string> = {
  stated: 'Position: established',
  inferred: 'Position: inferred from the text',
  speculative: 'Position: speculative',
};

export function EncyclopediaPanel() {
  const selectedId = useAtlas((s) => s.selectedId);
  const landmark = selectedId ? getLandmark(selectedId) : undefined;

  return (
    <aside className="encyclopedia" aria-label="Encyclopedia Galactica" aria-live="polite">
      <div className="encyclopedia__paper">
        <header className="encyclopedia__masthead">
          <span>Encyclopedia Galactica</span>
          <span className="encyclopedia__edition">Terminal edition</span>
        </header>

        {landmark ? (
          <article key={landmark.id} className="entry">
            <h2 className="entry__title">{landmark.name.toUpperCase()}</h2>
            <p className="entry__body">{landmark.entry}</p>
            <p className="entry__meta">{confidenceLabel[landmark.positionConfidence]}</p>
            {landmark.note && <p className="entry__note">Out-of-universe note: {landmark.note}</p>}
          </article>
        ) : (
          <article className="entry entry--idle">
            <p className="entry__body">Select a marked world in the viewport to consult the Encyclopedia.</p>
          </article>
        )}
      </div>
    </aside>
  );
}
