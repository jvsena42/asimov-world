import { useAtlas } from '../state/store';
import { cameraPresets } from '../scene/cameraPresets';
import { atlas } from '../model/atlas';
import { availableThreads } from '../model/threads';
import { useGate } from '../state/useGate';

export function ControlPanel() {
  const presetId = useAtlas((s) => s.presetId);
  const goToPreset = useAtlas((s) => s.goToPreset);
  const effects = useAtlas((s) => s.effects);
  const setEffects = useAtlas((s) => s.setEffects);
  const threadId = useAtlas((s) => s.threadId);
  const startThread = useAtlas((s) => s.startThread);
  const threads = availableThreads(atlas, useGate());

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
      {threads.length > 0 && (
        <select
          className="thread-select"
          aria-label="Thread tours"
          value={threadId ?? ''}
          onChange={(e) => startThread(e.target.value || null)}
        >
          <option value="">Tours…</option>
          {threads.map((t) => (
            <option key={t.id} value={t.id} title={t.summary}>
              {t.title}
            </option>
          ))}
        </select>
      )}
      <label className="toggle" title="Bloom, film grain and scanlines">
        <input
          type="checkbox"
          aria-label="Glow and grain effects"
          checked={effects}
          onChange={(e) => setEffects(e.target.checked)}
        />
        <span className="toggle__track" aria-hidden="true">
          <span className="toggle__lever" />
        </span>
        <span className="toggle__text">Glow</span>
      </label>
    </nav>
  );
}
