import { useEffect, useMemo } from 'react';
import { useAtlas } from '../state/store';
import { atlas, type PartInfo } from '../model/atlas';
import { eraLabel, formatDate, fromT } from '../model/chronology';
import type { Book, Character, Era } from '../model/schemas';
import { characterVisible } from '../model/spoilers';
import { useGate } from '../state/useGate';
import { scale } from '../model/scale';
import { ThreadTour } from './ThreadTour';
import { MilestoneCard, MilestoneMarks } from './Milestones';
import { bookSpan, packLanes, partsAt, segmentAt, tToU, uToT } from '../model/timeline';

const ERAS: Era[] = ['AD', 'GE', 'FE'];
const TUBES = 5;
/** Seconds for a sweep across the whole slider. */
const SWEEP_SECONDS = 90;
/** Slider resolution: fine enough for single years in the busy eras. */
const STEPS = 4000;

interface Band {
  book: Book;
  u0: number;
  u1: number;
}

const bands: Band[][] = packLanes(
  atlas.books.map((book) => {
    const s = bookSpan(atlas, book);
    return { book, u0: tToU(scale, s.t0), u1: tToU(scale, s.t1) };
  }),
  0.012,
);

function dateAt(t: number): string {
  const d = fromT(t, atlas.epochs);
  return formatDate(d);
}

/** Runs the time sweep while `playing` is on. */
function usePlayback() {
  const playing = useAtlas((s) => s.playing);
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const { t, setT, setPlaying } = useAtlas.getState();
      const u = tToU(scale, t) + dt / SWEEP_SECONDS;
      if (u >= 1) {
        setT(scale.tMax);
        setPlaying(false);
        return;
      }
      setT(uToT(scale, u));
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing]);
}

function PartsCard({ book, onClose }: { book: Book; onClose: () => void }) {
  const partId = useAtlas((s) => s.partId);
  const openPart = useAtlas((s) => s.openPart);
  const setT = useAtlas((s) => s.setT);
  const gate = useGate();
  const parts = atlas.parts.filter((p) => p.book.id === book.id);
  const open = parts.find((p) => p.id === partId && gate(p.id));

  return (
    <section className={`parts-card parts-card--${book.series}`} aria-label={`Parts of ${book.title}`}>
      <header className="parts-card__head">
        <cite className="parts-card__title">{book.title}</cite>
        <span className="parts-card__meta">
          {book.published}
          {book.canonStatus === 'flagged' && ' · uncertain canon'}
        </span>
        <button type="button" className="encyclopedia__close" aria-label="Close book" onClick={onClose}>
          ×
        </button>
      </header>
      <ol className="parts-card__list">
        {parts.map((p, i) =>
          gate(p.id) ? (
            <li key={p.id}>
              <button
                type="button"
                className={`part-chip${p.id === partId ? ' is-open' : ''}`}
                aria-pressed={p.id === partId}
                onClick={() => openPart(p.id)}
              >
                <span className="part-chip__title">{p.title}</span>
                <span className="part-chip__date">{formatDate(p.start)}</span>
              </button>
            </li>
          ) : (
            // Beyond the spoiler horizon: only the date, so the slider can still go there.
            <li key={p.id}>
              <button
                type="button"
                className="part-chip is-locked"
                aria-label={`Unread part ${i + 1}, go to its date`}
                onClick={() => {
                  openPart(null);
                  setT(p.t0);
                }}
              >
                <span className="part-chip__title">Part {i + 1} · unread</span>
                <span className="part-chip__date">{formatDate(p.start)}</span>
              </button>
            </li>
          ),
        )}
      </ol>
      {open && <PartSummary part={open} />}
    </section>
  );
}

function PartSummary({ part }: { part: PartInfo }) {
  const openCharacter = useAtlas((s) => s.openCharacter);
  const gate = useGate();
  const where = part.worlds.map((id) => atlas.worldById.get(id)?.name ?? id).join(', ');
  const people = part.characters
    .map((id) => atlas.characterById.get(id))
    .filter((c): c is Character => !!c && characterVisible(atlas, gate, c));
  return (
    <div className="parts-card__summary">
      <p>{part.summary}</p>
      {people.length > 0 && (
        <ul className="parts-card__people" aria-label="People in this part">
          {people.map((c) => (
            <li key={c.id}>
              <button type="button" className="entry__link" onClick={() => openCharacter(c.id)}>
                {c.name}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="parts-card__where">
        {where}
        {part.place && ` · ${part.place}`}
        {part.start.note && <span title={part.start.note}> · date uncertain ⚠</span>}
      </p>
    </div>
  );
}

export function Chronometer() {
  usePlayback();
  const t = useAtlas((s) => s.t);
  const setT = useAtlas((s) => s.setT);
  const playing = useAtlas((s) => s.playing);
  const setPlaying = useAtlas((s) => s.setPlaying);
  const openPart = useAtlas((s) => s.openPart);
  const bookId = useAtlas((s) => s.bookId);
  const threadId = useAtlas((s) => s.threadId);
  const gate = useGate();
  const openBook = useAtlas((s) => s.openBook);
  const book = bookId ? atlas.bookById.get(bookId) : undefined;

  const { era, year } = fromT(t, atlas.epochs);
  const digits = String(Math.abs(year)).padStart(TUBES, ' ').slice(-TUBES);
  const u = tToU(scale, t);
  const segment = segmentAt(scale, t);
  const now = useMemo(() => partsAt(atlas, t, 1), [t]);
  const status = now.length
    ? [
        ...new Set(
          now.map((p) =>
            p.book.parts.length > 1 && gate(p.id) ? `${p.book.title}: ${p.title}` : p.book.title,
          ),
        ),
      ]
        .slice(0, 2)
        .join(' · ')
    : 'No book is set in this year';

  return (
    <footer className="chronometer hud-plate" aria-label="Chronometer">
      {book && !threadId && <PartsCard book={book} onClose={() => openBook(null)} />}
      <MilestoneCard />
      <ThreadTour />
      <div className="nixie" aria-hidden="true">
        {digits.split('').map((d, i) => (
          <span key={i} className={`nixie__tube${d === ' ' ? ' is-off' : ''}`}>
            {d}
          </span>
        ))}
      </div>
      <div className="era-drum" aria-hidden="true" title={otherEras(t)}>
        {ERAS.map((e) => (
          <span key={e} className={`era-drum__item${e === era ? ' is-current' : ''}`}>
            {eraLabel(e)}
          </span>
        ))}
      </div>
      <button
        type="button"
        className="brass-button play-button"
        aria-label={playing ? 'Pause' : 'Play through time'}
        aria-pressed={playing}
        onClick={() => {
          if (!playing && u >= 1) setT(scale.tMin);
          setPlaying(!playing);
        }}
      >
        <span aria-hidden="true">{playing ? '❚❚' : '▶'}</span>
      </button>
      <div className="dial">
        <div className="bands" style={{ height: `${bands.length * 9}px` }}>
          {bands.map((lane, i) =>
            lane.map((b) => (
              <button
                key={b.book.id}
                type="button"
                className={`band band--${b.book.series}${b.book.id === bookId ? ' is-open' : ''}${
                  b.book.canonStatus === 'flagged' ? ' is-flagged' : ''
                }`}
                style={{
                  left: `${b.u0 * 100}%`,
                  width: `max(6px, ${(b.u1 - b.u0) * 100}%)`,
                  top: `${i * 9}px`,
                }}
                title={b.book.title}
                aria-label={`${b.book.title}, show its parts`}
                aria-pressed={b.book.id === bookId}
                onClick={() => {
                  if (b.book.id === bookId) return openBook(null);
                  const first = atlas.parts.find((p) => p.book.id === b.book.id);
                  if (!first) return;
                  if (gate(first.id)) return openPart(first.id);
                  openPart(null);
                  openBook(b.book.id);
                  setT(first.t0);
                }}
              />
            )),
          )}
        </div>
        <MilestoneMarks />
        <div className="tape">
          <div className="tape__scale" aria-hidden="true" />
          {scale.segments.map((s, i) => (
            <span
              key={s.id}
              className={`tape__segment${s.id === segment.id ? ' is-current' : ''}`}
              style={{
                left: `${scale.stops[i] * 100}%`,
                width: `${(scale.stops[i + 1] - scale.stops[i]) * 100}%`,
              }}
              aria-hidden="true"
            >
              {s.label}
            </span>
          ))}
          <div className="tape__needle" style={{ left: `${u * 100}%` }} aria-hidden="true" />
          <span className="tape__status">{status}</span>
          <input
            className="tape__input"
            type="range"
            min={0}
            max={STEPS}
            step={1}
            value={Math.round(u * STEPS)}
            aria-label="Time"
            aria-valuetext={dateAt(t)}
            onChange={(e) => {
              setPlaying(false);
              setT(uToT(scale, Number(e.target.value) / STEPS));
            }}
          />
        </div>
      </div>
      <p className="fan-note">
        Non-commercial fan project. All text is original; Isaac Asimov’s works belong to their rights holders.
      </p>
    </footer>
  );
}

/** The same moment in the earlier dating systems (a best-fit conversion). */
function otherEras(t: number): string | undefined {
  const { era } = fromT(t, atlas.epochs);
  if (era === 'AD') return undefined;
  const ad = `about A.D. ${Math.round(t)}`;
  if (era === 'GE') return `Also ${ad}`;
  const ge = formatDate({ era: 'GE', year: Math.round(t - atlas.epochs.geEpochAd + 1) });
  return `Also ${ge}, ${ad}`;
}
