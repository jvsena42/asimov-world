import { useEffect } from 'react';
import { useAtlas } from '../state/store';
import { atlas, partsAtWorld } from '../model/atlas';
import { formatDate } from '../model/chronology';
import type { PositionConfidence } from '../model/schemas';
import { visibleFacets, worldVisible } from '../model/spoilers';
import { useGate } from '../state/useGate';

const confidenceLabel: Record<PositionConfidence, string> = {
  stated: 'Position: established',
  inferred: 'Position: inferred from the text',
  speculative: 'Position: speculative',
};

/** Slides in over the galaxy only while a world is selected. */
export function EncyclopediaPanel() {
  const selectedId = useAtlas((s) => s.selectedId);
  const select = useAtlas((s) => s.select);
  const gate = useGate();
  const candidate = selectedId ? atlas.worldById.get(selectedId) : undefined;
  const world = candidate && worldVisible(atlas, gate, candidate) ? candidate : undefined;

  useEffect(() => {
    if (!world) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') select(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [world, select]);

  if (!world) return null;
  const parts = partsAtWorld(atlas, world.id).filter((p) => gate(p.id));
  const facets = visibleFacets(gate, world.facets);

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
        <article key={world.id} className="entry">
          <h2 className="entry__title">{world.name.toUpperCase()}</h2>
          {facets.map((f, i) => (
            <p key={i} className="entry__body">
              {f.text}
              {f.ooc && <span className="entry__ooc"> [{f.ooc}]</span>}
            </p>
          ))}
          <p className="entry__meta">{confidenceLabel[world.positionConfidence]}</p>
          {world.positionNote && <p className="entry__note">Out-of-universe note: {world.positionNote}</p>}
          {parts.length > 0 && (
            <section className="entry__section">
              <h3 className="entry__subtitle">Appears in</h3>
              <ul className="entry__parts">
                {parts.map((p) => (
                  <li key={p.id}>
                    <cite>{p.book.title}</cite>
                    {p.book.parts.length > 1 && <> · {p.title}</>}
                    {p.place && <span className="entry__place"> ({p.place})</span>}
                    <span className="entry__date">{formatDate(p.start)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </article>
      </div>
    </aside>
  );
}
