import { useEffect } from 'react';
import { useAtlas } from '../state/store';
import { atlas } from '../model/atlas';
import {
  finish,
  ORIGINAL_TRILOGY,
  READING_ORDERS,
  readingOrder,
  shelfPartLabel,
  unreadCount,
} from '../model/spoilers';

/** "Books I've read": reading progress for the spoiler horizon. */
export function Shelf() {
  const open = useAtlas((s) => s.horizon && s.shelfOpen);
  const setOpen = useAtlas((s) => s.setShelfOpen);
  const progress = useAtlas((s) => s.progress);
  const setProgress = useAtlas((s) => s.setProgress);
  const order = useAtlas((s) => s.readingOrder);
  const setOrder = useAtlas((s) => s.setReadingOrder);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  if (!open) return null;
  const books = readingOrder(atlas, order);
  const orderNote = READING_ORDERS.find((o) => o.id === order)?.note;
  const unread = unreadCount(atlas, progress);

  return (
    <section className="shelf hud-plate" role="dialog" aria-label="Books I’ve read">
      <header className="shelf__head">
        <h2 className="shelf__title">Books I’ve read</h2>
        <span className="shelf__count">{unread} unread</span>
        <button
          type="button"
          className="encyclopedia__close"
          aria-label="Close shelf"
          onClick={() => setOpen(false)}
        >
          ×
        </button>
      </header>

      <div className="shelf__shortcuts">
        <button
          type="button"
          className="text-button"
          onClick={() =>
            setProgress(
              finish(
                progress,
                atlas.books.filter((b) => ORIGINAL_TRILOGY.includes(b.id)),
              ),
            )
          }
        >
          I’ve read the original trilogy
        </button>
        <button type="button" className="text-button" onClick={() => setProgress(finish({}, atlas.books))}>
          I’ve read everything
        </button>
        <button type="button" className="text-button" onClick={() => setProgress({})}>
          Clear
        </button>
      </div>

      <fieldset className="shelf__orders">
        <legend>Order</legend>
        {READING_ORDERS.map((o) => (
          <label key={o.id} className={`chip-radio${o.id === order ? ' is-on' : ''}`}>
            <input
              type="radio"
              name="reading-order"
              value={o.id}
              checked={o.id === order}
              onChange={() => setOrder(o.id)}
            />
            {o.label}
          </label>
        ))}
      </fieldset>
      {orderNote && <p className="shelf__note">{orderNote}</p>}

      <ol className="shelf__list">
        {books.map((b) => {
          const n = progress[b.id] ?? 0;
          const state = n === 0 ? 'unread' : n >= b.parts.length ? 'read' : 'partial';
          return (
            <li key={b.id} className={`shelf__book is-${state} series--${b.series}`}>
              <span className="shelf__spine" aria-hidden="true" />
              <span className="shelf__book-title">
                <cite>{b.title}</cite>
                <span className="shelf__year">{b.published}</span>
              </span>
              <select
                aria-label={`Progress in ${b.title}`}
                value={Math.min(n, b.parts.length)}
                onChange={(e) => setProgress({ ...progress, [b.id]: Number(e.target.value) })}
              >
                <option value={0}>Unread</option>
                {b.parts.slice(0, -1).map((_, i) => (
                  <option key={i} value={i + 1}>
                    Reading: through {shelfPartLabel(b, i)}
                  </option>
                ))}
                <option value={b.parts.length}>Read</option>
              </select>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
