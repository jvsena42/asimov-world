import { useMemo } from 'react';
import { atlas } from '../model/atlas';
import { makeGate, type Gate } from '../model/spoilers';
import { useAtlas } from './store';

/** The current spoiler gate: opens every part when the horizon is off. */
export function useGate(): Gate {
  const on = useAtlas((s) => s.horizon);
  const progress = useAtlas((s) => s.progress);
  return useMemo(() => makeGate(atlas, on, progress), [on, progress]);
}

/** Non-hook access for event handlers. */
export function currentGate(): Gate {
  const { horizon, progress } = useAtlas.getState();
  return makeGate(atlas, horizon, progress);
}
