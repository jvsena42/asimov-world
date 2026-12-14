import { beforeEach, describe, expect, it } from 'vitest';
import { START_T, useAtlas } from './store';
import { atlas } from '../model/atlas';

describe('time and parts', () => {
  beforeEach(() => useAtlas.setState({ t: START_T, partId: null, bookId: null, selectedId: null }));

  it('opening a part sets its date, book and main world', () => {
    useAtlas.getState().openPart('foundation/the-mayors');
    const s = useAtlas.getState();
    expect(s.t).toBe(atlas.t({ era: 'FE', year: 80 }));
    expect(s.bookId).toBe('foundation');
    expect(s.selectedId).toBe('terminus');
  });

  it('scrubbing away from the part closes it but keeps the book', () => {
    const { openPart, setT } = useAtlas.getState();
    openPart('foundation/the-mayors');
    setT(atlas.t({ era: 'FE', year: 81 }));
    expect(useAtlas.getState().partId).toBe('foundation/the-mayors');
    setT(atlas.t({ era: 'FE', year: 200 }));
    expect(useAtlas.getState().partId).toBeNull();
    expect(useAtlas.getState().bookId).toBe('foundation');
  });

  it('closing the book closes its part', () => {
    const { openPart, openBook } = useAtlas.getState();
    openPart('foundation/the-mayors');
    openBook(null);
    expect(useAtlas.getState().partId).toBeNull();
  });
});

describe('thread tours', () => {
  it('starting a tour shows its first stop, or the stop asked for (issue #24)', () => {
    const thread = atlas.threads[0];
    useAtlas.setState({ horizon: false, threadId: null });
    useAtlas.getState().startThread(thread.id);
    expect(useAtlas.getState().stopIndex).toBe(0);
    expect(useAtlas.getState().t).toBe(atlas.t(thread.stops[0].at));

    const last = thread.stops.length - 1;
    useAtlas.getState().startThread(null);
    useAtlas.getState().startThread(thread.id, last);
    const s = useAtlas.getState();
    expect(s.stopIndex).toBe(last);
    expect(s.t).toBe(atlas.t(thread.stops[last].at));
    expect(s.focusWorldId).toBe(thread.stops[last].world);
  });
});
