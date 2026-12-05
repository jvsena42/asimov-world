import { useEffect, useSyncExternalStore } from 'react';
import { atlas } from '../model/atlas';
import { characterVisible, makeGate, worldVisible } from '../model/spoilers';
import { visibleStops } from '../model/threads';
import { useAtlas } from '../state/store';
import { characterScript, stopScript, worldScript } from './narrationScript';
import { narrator } from './narrator';

type State = ReturnType<typeof useAtlas.getState>;

/** The open encyclopedia entry as narration, or '' when none is open. */
export function entryScript(s: State): string {
  const gate = makeGate(atlas, s.horizon, s.progress);
  const c = s.characterId ? atlas.characterById.get(s.characterId) : undefined;
  if (c && characterVisible(atlas, gate, c)) return characterScript(atlas, gate, c, s.t);
  const w = s.selectedId ? atlas.worldById.get(s.selectedId) : undefined;
  if (w && worldVisible(atlas, gate, w)) return worldScript(atlas, gate, w, s.t);
  return '';
}

/** The current tour stop as narration, or '' outside a tour. */
function tourScript(s: State): string {
  const thread = s.threadId ? atlas.threads.find((x) => x.id === s.threadId) : undefined;
  if (!thread) return '';
  const stop = visibleStops(atlas, makeGate(atlas, s.horizon, s.progress), thread)[s.stopIndex];
  if (!stop) return '';
  return stopScript(stop, atlas.worldById.get(stop.world)?.name ?? stop.world);
}

/** With the Voice switch on, reads each entry as it opens and each tour stop as it is shown. */
export function useNarration(): void {
  const on = useAtlas((s) => s.narration);
  useEffect(() => {
    if (!on) {
      narrator.stop();
      return;
    }
    // Switching the voice on reads whatever is open now.
    const now = useAtlas.getState();
    const first = now.threadId ? tourScript(now) : entryScript(now);
    if (first) narrator.speak(first);
    const unsubscribe = useAtlas.subscribe((s, prev) => {
      if (s.threadId !== prev.threadId || (s.threadId && s.stopIndex !== prev.stopIndex)) {
        const text = tourScript(s);
        if (text) narrator.speak(text);
        else narrator.stop();
        return;
      }
      if (s.threadId) return; // the tour narrates its own stops
      if (s.selectedId !== prev.selectedId || s.characterId !== prev.characterId) {
        const text = entryScript(s);
        if (text) narrator.speak(text);
        else narrator.stop();
      }
    });
    return () => {
      unsubscribe();
      narrator.stop();
    };
  }, [on]);
}

let speaking = false;
narrator.subscribe((v) => {
  speaking = v;
});

/** Whether the narrator is reading right now. */
export function useSpeaking(): boolean {
  return useSyncExternalStore(
    (cb) => narrator.subscribe(() => cb()),
    () => speaking,
    () => false,
  );
}
