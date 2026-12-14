import { HorizonControls } from './HorizonControls';
import { useState, type FormEvent } from 'react';
import { answerAgent, isAgentSubmit } from '../agent/webmcp';
import { narrationSupported } from '../audio/narrator';
import { useAtlas } from '../state/store';
import { useGate } from '../state/useGate';
import { cameraPresets } from '../scene/cameraPresets';
import { atlas } from '../model/atlas';
import { availableThreads } from '../model/threads';
import { worldVisible } from '../model/spoilers';
import { worldExistsAt } from '../model/timeline';

function Toggle({
  label,
  title,
  name,
  checked,
  onChange,
}: {
  label: string;
  title: string;
  /** Names the switch as an input of the `set_display` agent tool. */
  name?: string;
  checked: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <label className="toggle" title={title}>
      <input
        type="checkbox"
        name={name}
        toolparamdescription={name ? title : undefined}
        aria-label={title}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="toggle__track" aria-hidden="true">
        <span className="toggle__lever" />
      </span>
      <span className="toggle__text" aria-hidden="true">
        {label}
      </span>
    </label>
  );
}

/** Agent-submitted forms only report back; the fields' change handlers did the work. */
function answer(e: FormEvent<HTMLFormElement>, result: () => unknown) {
  e.preventDefault();
  answerAgent(e.nativeEvent, result);
}

function shownWorld() {
  const id = useAtlas.getState().selectedId;
  const w = id ? atlas.worldById.get(id) : undefined;
  return w ? { shown: w.name } : { error: 'Pick one of the listed worlds.' };
}

function displayState() {
  const { effects, realms, narration } = useAtlas.getState();
  return { effects, realms, narration };
}

/**
 * React hears checkbox changes through clicks, so an agent filling the switches is missed by
 * their onChange. Apply what the agent set from the fields themselves, before anything re-renders.
 */
function applyDisplay(e: FormEvent<HTMLFormElement>) {
  if (!isAgentSubmit(e.nativeEvent)) return;
  const checked = (name: string) => {
    const field = e.currentTarget.elements.namedItem(name);
    return field instanceof HTMLInputElement ? field.checked : undefined;
  };
  const s = useAtlas.getState();
  const [effects, realms, narration] = [checked('effects'), checked('realms'), checked('narration')];
  if (effects !== undefined) s.setEffects(effects);
  if (realms !== undefined) s.setRealms(realms);
  if (narration !== undefined) s.setNarration(narration);
}

export function ControlPanel() {
  const presetId = useAtlas((s) => s.presetId);
  const goToPreset = useAtlas((s) => s.goToPreset);
  const effects = useAtlas((s) => s.effects);
  const setEffects = useAtlas((s) => s.setEffects);
  const realms = useAtlas((s) => s.realms);
  const setRealms = useAtlas((s) => s.setRealms);
  const soundOn = useAtlas((s) => s.sound);
  const setSound = useAtlas((s) => s.setSound);
  const narration = useAtlas((s) => s.narration);
  const setNarration = useAtlas((s) => s.setNarration);
  const threadId = useAtlas((s) => s.threadId);
  const startThread = useAtlas((s) => s.startThread);
  const select = useAtlas((s) => s.select);
  const flyTo = useAtlas((s) => s.flyTo);
  const t = useAtlas((s) => s.t);
  const gate = useGate();
  // Phones: the panel folds behind a Menu button (on desktop it is always open).
  const [menuOpen, setOpen] = useState(false);
  // The shelf takes the menu's place while it is open, then the menu comes back.
  const shelfOpen = useAtlas((s) => s.shelfOpen);
  const setShelfOpen = useAtlas((s) => s.setShelfOpen);
  const open = menuOpen && !shelfOpen;
  const threads = availableThreads(atlas, gate);
  // The keyboard route to every world on the map (the 3D view needs a pointer).
  const worlds = atlas.worlds
    .filter((w) => worldVisible(atlas, gate, w) && worldExistsAt(atlas, w, t))
    .sort((x, y) => x.name.localeCompare(y.name));

  return (
    <nav className="controls hud-plate" aria-label="Viewport controls">
      <button
        type="button"
        className="brass-button controls__toggle"
        aria-expanded={open || shelfOpen}
        aria-controls="controls-body"
        onClick={() => {
          // Close puts everything away, the shelf included.
          if (shelfOpen) {
            setShelfOpen(false);
            setOpen(false);
          } else setOpen(!menuOpen);
        }}
      >
        {open || shelfOpen ? '× Close' : '☰ Menu'}
      </button>
      <div id="controls-body" className={`controls__body${open ? ' is-open' : ''}`}>
        <HorizonControls inMenu />
        <ul className="preset-list">
          {cameraPresets.map((p) => {
            const active = p.id === presetId;
            return (
              <li key={p.id}>
                <button
                  type="button"
                  className={`brass-button${active ? ' is-active' : ''}`}
                  aria-pressed={active}
                  title={p.caption}
                  onClick={() => {
                    goToPreset(p.id);
                    setOpen(false);
                  }}
                >
                  <span className={`lamp${active ? ' lamp--on' : ''}`} aria-hidden="true" />
                  {p.label}
                </button>
              </li>
            );
          })}
        </ul>
        {/* Also a WebMCP form tool: an agent picks a world the same way the reader does. */}
        <form
          className="controls__form"
          toolname="show_world"
          tooldescription="Fly the camera to a world on the map and open its encyclopedia entry for the reader. Lists only the worlds on the map at the chronometer's date; move the date first for others."
          toolautosubmit=""
          onSubmit={(e) => answer(e, shownWorld)}
        >
          <select
            className="hud-select"
            name="world"
            toolparamdescription="The world to show"
            aria-label="Go to a world"
            value=""
            onChange={(e) => {
              if (!e.target.value) return;
              select(e.target.value);
              flyTo(e.target.value);
              setOpen(false);
            }}
          >
            <option value="">Worlds…</option>
            {worlds.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </form>
        {threads.length > 0 && (
          <select
            className="hud-select"
            aria-label="Thread tours"
            value={threadId ?? ''}
            onChange={(e) => {
              startThread(e.target.value || null);
              setOpen(false);
            }}
          >
            <option value="">Tours…</option>
            {threads.map((th) => (
              <option key={th.id} value={th.id} title={th.summary}>
                {th.title}
              </option>
            ))}
          </select>
        )}
        <div className="toggles">
          {/* A WebMCP form tool too. Sound stays outside it: browsers need the reader's own
              gesture to start audio, so agents leave it alone. */}
          <form
            className="toggles__form"
            toolname="set_display"
            tooldescription="Turn the map's visual effects, political realms overlay, or narration of entries aloud on or off."
            toolautosubmit=""
            onSubmit={(e) => {
              applyDisplay(e);
              answer(e, displayState);
            }}
          >
            <Toggle
              label="Glow"
              title="Glow and grain effects"
              name="effects"
              checked={effects}
              onChange={setEffects}
            />
            <Toggle
              label="Realms"
              title="Political realms"
              name="realms"
              checked={realms}
              onChange={setRealms}
            />
            {narrationSupported && (
              <Toggle
                label="Voice"
                title="Read entries and tour stops aloud"
                name="narration"
                checked={narration}
                onChange={setNarration}
              />
            )}
          </form>
          <Toggle label="Sound" title="Ambient sound" checked={soundOn} onChange={setSound} />
        </div>
        <p className="fan-note fan-note--menu">
          Non-commercial fan project. All text is original; Isaac Asimov’s works belong to their rights
          holders.
        </p>
      </div>
    </nav>
  );
}
