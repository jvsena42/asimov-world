import { atlas, type MilestoneInfo } from '../model/atlas';
import { formatDate } from '../model/chronology';
import { scale } from '../model/scale';
import { milestoneKind, milestoneVisible } from '../model/milestones';
import { characterVisible, type Gate } from '../model/spoilers';
import type { Character } from '../model/schemas';
import { tToU } from '../model/timeline';
import { useAtlas } from '../state/store';
import { useGate } from '../state/useGate';

const KIND_LABEL = {
  seldon: 'Seldon speaks',
  crisis: 'Seldon crisis',
  both: 'Seldon crisis, Seldon speaks',
} as const;

/**
 * A row of markers over the chronometer's tape: a glowing ring where Seldon speaks (at his
 * trial or from the Time Vault), a red diamond for a Seldon crisis, both together when his
 * recording opens on a crisis. Beyond the spoiler horizon a marker is only a dim tick.
 */
export function MilestoneMarks() {
  const gate = useGate();
  const milestoneId = useAtlas((s) => s.milestoneId);
  const openMilestone = useAtlas((s) => s.openMilestone);
  const setT = useAtlas((s) => s.setT);

  return (
    <div className="marks" role="group" aria-label="Seldon's appearances and crises">
      {atlas.milestones.map((m) => {
        const left = `${tToU(scale, m.t) * 100}%`;
        const date = formatDate(m.at);
        if (!milestoneVisible(gate, m))
          return (
            <button
              key={m.id}
              type="button"
              className="mark is-locked"
              style={{ left }}
              title={`${date}: not read yet`}
              aria-label={`Unread event, ${date}, go to its date`}
              onClick={() => {
                openMilestone(null);
                setT(m.t);
              }}
            />
          );
        const kind = milestoneKind(m);
        const open = m.id === milestoneId;
        return (
          <button
            key={m.id}
            type="button"
            className={`mark mark--${kind}${open ? ' is-open' : ''}`}
            style={{ left }}
            title={`${m.title}, ${date}`}
            aria-label={`${m.title}, ${date} (${KIND_LABEL[kind]})`}
            aria-pressed={open}
            onClick={() => openMilestone(open ? null : m.id)}
          />
        );
      })}
    </div>
  );
}

/** What Seldon said and what the crisis was, above the chronometer. */
export function MilestoneCard() {
  const gate = useGate();
  const milestoneId = useAtlas((s) => s.milestoneId);
  const openMilestone = useAtlas((s) => s.openMilestone);
  const openPart = useAtlas((s) => s.openPart);
  const select = useAtlas((s) => s.select);
  const openCharacter = useAtlas((s) => s.openCharacter);
  const m = atlas.milestones.find((x) => x.id === milestoneId);
  if (!m || !milestoneVisible(gate, m)) return null;

  const world = atlas.worldById.get(m.world);
  const people = m.people
    .map((id) => atlas.characterById.get(id))
    .filter((c): c is Character => !!c && characterVisible(atlas, gate, c));
  const index = atlas.milestones.indexOf(m);
  const step = (d: number) => nextVisible(index, d, gate);
  const prev = step(-1);
  const next = step(1);

  return (
    <section className="parts-card milestone-card" aria-label={m.title} aria-live="polite">
      <header className="parts-card__head">
        <span className="parts-card__title">{m.title}</span>
        <span className="parts-card__meta">
          {formatDate(m.at)}
          {world && (
            <>
              {' · '}
              <button type="button" className="entry__link" onClick={() => select(world.id)}>
                {world.name}
              </button>
            </>
          )}
        </span>
        <button
          type="button"
          className="encyclopedia__close"
          aria-label="Close"
          onClick={() => openMilestone(null)}
        >
          ×
        </button>
      </header>
      {m.seldon && (
        <div className="milestone-card__section milestone-card__section--seldon">
          <h3>{m.crisis ? 'Seldon’s message' : 'What Seldon says'}</h3>
          <p>{m.seldon}</p>
        </div>
      )}
      {m.crisis && (
        <div className="milestone-card__section milestone-card__section--crisis">
          <h3>The crisis</h3>
          <p>{m.crisis}</p>
        </div>
      )}
      <footer className="milestone-card__foot">
        {people.length > 0 && (
          <ul className="parts-card__people" aria-label="People">
            {people.map((c) => (
              <li key={c.id}>
                <button type="button" className="entry__link" onClick={() => openCharacter(c.id)}>
                  {c.name}
                </button>
              </li>
            ))}
          </ul>
        )}
        <span className="milestone-card__source">
          {m.parts
            .map((id) => atlas.partById.get(id))
            .filter((p) => p !== undefined)
            .map((p) => (
              <button key={p.id} type="button" className="entry__link" onClick={() => openPart(p.id)}>
                {p.book.title}: {p.title}
              </button>
            ))}
        </span>
        <span className="milestone-card__nav">
          <button
            type="button"
            className="part-chip"
            disabled={!prev}
            aria-label="Previous"
            onClick={() => prev && openMilestone(prev.id)}
          >
            ‹
          </button>
          <button
            type="button"
            className="part-chip"
            disabled={!next}
            aria-label="Next"
            onClick={() => next && openMilestone(next.id)}
          >
            ›
          </button>
        </span>
      </footer>
    </section>
  );
}

function nextVisible(from: number, dir: number, gate: Gate): MilestoneInfo | undefined {
  for (let i = from + dir; i >= 0 && i < atlas.milestones.length; i += dir) {
    const m = atlas.milestones[i];
    if (milestoneVisible(gate, m)) return m;
  }
  return undefined;
}
