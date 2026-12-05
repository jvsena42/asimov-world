import { useMemo } from 'react';
import { atlas } from '../model/atlas';
import { visibleStops, type Stop } from '../model/threads';
import type { Thread } from '../model/schemas';
import { useAtlas } from './store';
import { useGate } from './useGate';

/** The thread being toured and the stops the reader may see. */
export function useThread(): { thread: Thread | undefined; stops: Stop[] } {
  const threadId = useAtlas((s) => s.threadId);
  const gate = useGate();
  return useMemo(() => {
    const thread = threadId ? atlas.threads.find((t) => t.id === threadId) : undefined;
    return { thread, stops: thread ? visibleStops(atlas, gate, thread) : [] };
  }, [threadId, gate]);
}
