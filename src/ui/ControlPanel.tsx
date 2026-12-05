import { HorizonControls } from './HorizonControls';
import { useState } from 'react';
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
  checked,
  onChange,
}: {
  label: string;
  title: string;
  checked: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <label className="toggle" title={title}>
      <input
        type="checkbox"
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
        <select
          className="hud-select"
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
          <Toggle label="Glow" title="Glow and grain effects" checked={effects} onChange={setEffects} />
          <Toggle label="Realms" title="Political realms" checked={realms} onChange={setRealms} />
          <Toggle label="Sound" title="Ambient sound" checked={soundOn} onChange={setSound} />
          {narrationSupported && (
            <Toggle
              label="Voice"
              title="Read entries and tour stops aloud"
              checked={narration}
              onChange={setNarration}
            />
          )}
        </div>
        <p className="fan-note fan-note--menu">
          Non-commercial fan project. All text is original; Isaac Asimov’s works belong to their rights
          holders.
        </p>
      </div>
    </nav>
  );
}
