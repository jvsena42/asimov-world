import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_PRESET } from '../scene/cameraPresets';
import { atlas } from '../model/atlas';
import { makeGate, type Progress, type ReadingOrderId } from '../model/spoilers';
import { visibleStops } from '../model/threads';

/** Seldon's trial: a moment most readers know. */
export const START_T = atlas.t({ era: 'GE', year: 12067 });

/** Years either side of a part that still count as "in" it. */
const PART_SLACK = 2;

interface AtlasState {
  /** Active camera preset; `null` once the user moves the camera freely. */
  presetId: string | null;
  /** Bumped on every preset request so re-selecting the same preset flies back. */
  presetNonce: number;
  /** World the camera should fly to; bumped with `focusNonce`. */
  focusWorldId: string | null;
  focusNonce: number;
  selectedId: string | null;
  /** Character entry open in the encyclopedia (over the selected world's entry). */
  characterId: string | null;
  hoveredId: string | null;
  /** Bloom, grain and scanlines. */
  effects: boolean;
  /** Political realms overlay. */
  realms: boolean;
  /** Ambient sound; off by default and never restored on load (browsers need a gesture). */
  sound: boolean;
  /** Read entries and tour stops aloud with the browser's speech synthesis. */
  narration: boolean;

  /** Current time on the internal axis (docs/DESIGN.md §4). */
  t: number;
  playing: boolean;
  /** The book part being shown (route, highlighted worlds). */
  partId: string | null;
  /** The book whose parts are listed above the chronometer. */
  bookId: string | null;
  /** The Seldon milestone shown above the chronometer. */
  milestoneId: string | null;

  /** Spoiler horizon (docs/DESIGN.md §3.6): off by default. */
  horizon: boolean;
  progress: Progress;
  readingOrder: ReadingOrderId;
  noticeDismissed: boolean;
  shelfOpen: boolean;

  /** Thread being toured, the current stop, and whether the tour advances by itself. */
  threadId: string | null;
  stopIndex: number;
  touring: boolean;

  /** Whether this browser offers the atlas's tools to AI agents (WebMCP; docs/DESIGN.md §3.7). */
  agentLink: 'unsupported' | 'ready';
  /** The last tool an agent called, bumped on every call so repeats show too. */
  agentCall: { tool: string; nonce: number } | null;

  goToPreset(id: string): void;
  clearPreset(): void;
  select(id: string | null): void;
  openCharacter(id: string | null): void;
  hover(id: string | null): void;
  setEffects(on: boolean): void;
  setRealms(on: boolean): void;
  setSound(on: boolean): void;
  setNarration(on: boolean): void;
  setT(t: number): void;
  setPlaying(on: boolean): void;
  /** Jump to a part: its date, its main world, and the camera there. */
  openPart(id: string | null): void;
  flyTo(worldId: string): void;
  /** Show a book's parts; `null` closes the book and its part. */
  openBook(id: string | null): void;
  /** Show a Seldon milestone: its date, and the camera on its world. `null` closes it. */
  openMilestone(id: string | null): void;
  /** Turning the horizon on opens the shelf; turning it off keeps the shelf as it is. */
  setHorizon(on: boolean): void;
  setProgress(progress: Progress): void;
  setReadingOrder(id: ReadingOrderId): void;
  dismissNotice(): void;
  setShelfOpen(open: boolean): void;
  /**
   * Start a thread's tour at its first stop, or at stop `index` (from 0) of the stops the reader
   * may see; `null` ends the tour.
   */
  startThread(id: string | null, index?: number): void;
  /** Show one stop: its date and its world. */
  showStop(index: number, t: number, worldId: string): void;
  setTouring(on: boolean): void;
  setAgentLink(link: 'unsupported' | 'ready'): void;
  noteAgentCall(tool: string): void;
}

export const useAtlas = create<AtlasState>()(
  persist(
    (set) => ({
      presetId: DEFAULT_PRESET,
      presetNonce: 0,
      focusWorldId: null,
      focusNonce: 0,
      selectedId: null,
      characterId: null,
      hoveredId: null,
      effects: true,
      realms: true,
      sound: false,
      narration: false,
      t: START_T,
      playing: false,
      partId: null,
      bookId: null,
      milestoneId: null,
      horizon: false,
      progress: {},
      readingOrder: 'asimov',
      noticeDismissed: false,
      shelfOpen: false,
      threadId: null,
      stopIndex: 0,
      touring: false,
      agentLink: 'unsupported',
      agentCall: null,

      goToPreset: (id) => set((s) => ({ presetId: id, presetNonce: s.presetNonce + 1 })),
      clearPreset: () => set({ presetId: null }),
      select: (id) => set({ selectedId: id, characterId: null }),
      openCharacter: (id) => set({ characterId: id }),
      hover: (id) => set({ hoveredId: id }),
      setEffects: (on) => set({ effects: on }),
      setRealms: (on) => set({ realms: on }),
      setSound: (on) => set({ sound: on }),
      setNarration: (on) => set({ narration: on }),
      setT: (t) =>
        set((s) => {
          // Leaving the open part's years closes it (the book stays open).
          const p = s.partId ? atlas.partById.get(s.partId) : undefined;
          const away = p && (t < p.t0 - PART_SLACK || t > p.t1 + PART_SLACK);
          return away ? { t, partId: null } : { t };
        }),
      setPlaying: (on) => set({ playing: on }),
      openPart: (id) =>
        set((s) => {
          const part = id ? atlas.partById.get(id) : undefined;
          if (!part) return { partId: null };
          const world = part.worlds[0];
          return {
            partId: part.id,
            bookId: part.book.id,
            milestoneId: null,
            // Opening a part ends any tour.
            threadId: null,
            touring: false,
            t: part.t0,
            playing: false,
            selectedId: world,
            characterId: null,
            presetId: null,
            focusWorldId: world,
            focusNonce: s.focusNonce + 1,
          };
        }),
      openBook: (id) => set(id ? { bookId: id, milestoneId: null } : { bookId: null, partId: null }),
      openMilestone: (id) =>
        set((s) => {
          const m = id ? atlas.milestones.find((x) => x.id === id) : undefined;
          if (!m) return { milestoneId: null };
          return {
            milestoneId: m.id,
            bookId: null,
            partId: null,
            threadId: null,
            touring: false,
            t: m.t,
            playing: false,
            presetId: null,
            focusWorldId: m.world,
            focusNonce: s.focusNonce + 1,
          };
        }),
      setHorizon: (on) => set({ horizon: on, shelfOpen: on, noticeDismissed: true }),
      setProgress: (progress) => set({ progress }),
      setReadingOrder: (readingOrder) => set({ readingOrder }),
      dismissNotice: () => set({ noticeDismissed: true }),
      setShelfOpen: (shelfOpen) => set({ shelfOpen }),
      startThread: (id, index = 0) =>
        set((s) => {
          const thread = id ? atlas.threads.find((x) => x.id === id) : undefined;
          if (!thread) return { threadId: null, touring: false };
          const stops = visibleStops(atlas, makeGate(atlas, s.horizon, s.progress), thread);
          const i = Math.max(0, Math.min(index, stops.length - 1));
          const stop = stops[i];
          // Show the stop in the same update: an effect showing stop 1 afterwards would
          // overwrite a stop asked for by its number (issue #24).
          return {
            threadId: thread.id,
            stopIndex: i,
            touring: false,
            bookId: null,
            partId: null,
            milestoneId: null,
            playing: false,
            ...(stop && {
              t: stop.t,
              presetId: null,
              focusWorldId: stop.world,
              focusNonce: s.focusNonce + 1,
            }),
          };
        }),
      showStop: (index, t, worldId) =>
        set((s) => ({
          stopIndex: index,
          t,
          playing: false,
          partId: null,
          presetId: null,
          focusWorldId: worldId,
          focusNonce: s.focusNonce + 1,
        })),
      setTouring: (touring) => set({ touring }),
      setAgentLink: (agentLink) => set({ agentLink }),
      noteAgentCall: (tool) => set((s) => ({ agentCall: { tool, nonce: (s.agentCall?.nonce ?? 0) + 1 } })),
      flyTo: (worldId) =>
        set((s) => ({ presetId: null, focusWorldId: worldId, focusNonce: s.focusNonce + 1 })),
    }),
    {
      name: 'asimov-world:settings',
      // Only user preferences survive a reload.
      partialize: (s) => ({
        effects: s.effects,
        realms: s.realms,
        narration: s.narration,
        horizon: s.horizon,
        progress: s.progress,
        readingOrder: s.readingOrder,
        noticeDismissed: s.noticeDismissed,
      }),
    },
  ),
);
