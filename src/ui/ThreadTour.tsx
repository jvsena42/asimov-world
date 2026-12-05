import { useEffect } from 'react';
import { useAtlas } from '../state/store';
import { useThread } from '../state/useThread';
import { atlas } from '../model/atlas';
import { formatDate } from '../model/chronology';

/** Seconds each stop stays on screen while the tour plays by itself. */
const STOP_SECONDS = 8;

/** The guided tour of a thread: captions, stop by stop, with camera and slider moving together. */
export function ThreadTour() {
  const { thread, stops } = useThread();
  const index = useAtlas((s) => s.stopIndex);
  const touring = useAtlas((s) => s.touring);
  const setTouring = useAtlas((s) => s.setTouring);
  const showStop = useAtlas((s) => s.showStop);
  const startThread = useAtlas((s) => s.startThread);
  const openPart = useAtlas((s) => s.openPart);

  const go = (i: number) => {
    const s = stops[i];
    if (s) showStop(i, s.t, s.world);
  };

  // Show the first stop as soon as a tour starts.
  const threadId = thread?.id;
  const first = stops[0];
  useEffect(() => {
    if (threadId && first) useAtlas.getState().showStop(0, first.t, first.world);
  }, [threadId, first]);

  // Auto-advance while playing; stop at the last stop.
  useEffect(() => {
    if (!touring) return;
    const id = window.setTimeout(() => {
      const next = stops[index + 1];
      if (next) useAtlas.getState().showStop(index + 1, next.t, next.world);
      else setTouring(false);
    }, STOP_SECONDS * 1000);
    return () => window.clearTimeout(id);
  }, [touring, index, stops, setTouring]);

  if (!thread || stops.length === 0) return null;
  const stop = stops[Math.min(index, stops.length - 1)];
  const world = atlas.worldById.get(stop.world);
  const last = index >= stops.length - 1;

  return (
    <section className="tour" aria-label={`Tour: ${thread.title}`} aria-live="polite">
      <header className="tour__head">
        <span className="tour__title">{thread.title}</span>
        <span className="tour__count">
          Stop {index + 1} of {stops.length}
        </span>
        <button
          type="button"
          className="encyclopedia__close"
          aria-label="End tour"
          onClick={() => startThread(null)}
        >
          ×
        </button>
      </header>
      <p className="tour__where">
        {formatDate(stop.at)} · {world?.name ?? stop.world}
      </p>
      <p className="tour__caption">{stop.caption}</p>
      <p className="tour__parts">
        {stop.parts
          .map((id) => atlas.partById.get(id))
          .filter((p) => p !== undefined)
          .map((p) => (
            <button
              key={p.id}
              type="button"
              className="entry__link"
              onClick={() => {
                startThread(null);
                openPart(p.id);
              }}
            >
              <cite>{p.book.title}</cite>
              {p.book.parts.length > 1 && <>, {p.title}</>}
            </button>
          ))}
      </p>
      <div className="tour__controls">
        <button type="button" className="text-button" disabled={index === 0} onClick={() => go(index - 1)}>
          ‹ Back
        </button>
        <button
          type="button"
          className="text-button"
          aria-pressed={touring}
          onClick={() => setTouring(!touring)}
          disabled={last && !touring}
        >
          {touring ? '❚❚ Pause' : '▶ Play'}
        </button>
        <button type="button" className="text-button" disabled={last} onClick={() => go(index + 1)}>
          Next ›
        </button>
      </div>
    </section>
  );
}
