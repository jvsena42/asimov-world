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
  const threadId = useAtlas((s) => s.threadId);
  const startThread = useAtlas((s) => s.startThread);
  const select = useAtlas((s) => s.select);
  const flyTo = useAtlas((s) => s.flyTo);
  const t = useAtlas((s) => s.t);
  const gate = useGate();
  const threads = availableThreads(atlas, gate);
  // The keyboard route to every world on the map (the 3D view needs a pointer).
  const worlds = atlas.worlds
    .filter((w) => worldVisible(atlas, gate, w) && worldExistsAt(atlas, w, t))
    .sort((x, y) => x.name.localeCompare(y.name));

  return (
    <nav className="controls hud-plate" aria-label="Viewport controls">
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
                onClick={() => goToPreset(p.id)}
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
          onChange={(e) => startThread(e.target.value || null)}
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
      </div>
    </nav>
  );
}
