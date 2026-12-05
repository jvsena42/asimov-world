import { useAtlas } from '../state/store';
import { cameraPresets } from '../scene/cameraPresets';

export function ControlPanel() {
  const presetId = useAtlas((s) => s.presetId);
  const goToPreset = useAtlas((s) => s.goToPreset);
  const effects = useAtlas((s) => s.effects);
  const setEffects = useAtlas((s) => s.setEffects);

  return (
    <nav className="controls panel" aria-label="Viewport controls">
      <h2 className="panel__label">Viewport</h2>
      <ul className="preset-list">
        {cameraPresets.map((p) => {
          const active = p.id === presetId;
          return (
            <li key={p.id}>
              <button
                type="button"
                className={`brass-button${active ? ' is-active' : ''}`}
                aria-pressed={active}
                onClick={() => goToPreset(p.id)}
              >
                <span className={`lamp${active ? ' lamp--on' : ''}`} aria-hidden="true" />
                <span className="brass-button__text">
                  <span className="brass-button__label">{p.label}</span>
                  <span className="brass-button__caption">{p.caption}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <h2 className="panel__label">Display</h2>
      <label className="toggle">
        <input type="checkbox" checked={effects} onChange={(e) => setEffects(e.target.checked)} />
        <span className="toggle__track" aria-hidden="true">
          <span className="toggle__lever" />
        </span>
        <span className="toggle__text">Glow &amp; grain</span>
      </label>

      <p className="controls__hint">Drag to orbit · scroll to zoom · right-drag to pan</p>
    </nav>
  );
}
