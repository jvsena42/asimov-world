/**
 * Visual shell of the chronometer (docs/DESIGN.md §3.2). The time model arrives in
 * M3; until then the dial is shown in its "calibrating" state and is not interactive.
 */
const PLACEHOLDER_YEAR = '12067';
const ERAS = ['A.D.', 'G.E.', 'F.E.'] as const;
const CURRENT_ERA = 1;

export function Chronometer() {
  return (
    <footer className="chronometer hud-plate" aria-label="Chronometer (not yet active)">
      <div className="nixie" aria-label={`Year ${PLACEHOLDER_YEAR} G.E.`}>
        {PLACEHOLDER_YEAR.split('').map((d, i) => (
          <span key={i} className="nixie__tube" aria-hidden="true">
            {d}
          </span>
        ))}
      </div>
      <div className="era-drum" aria-hidden="true">
        {ERAS.map((e, i) => (
          <span key={e} className={`era-drum__item${i === CURRENT_ERA ? ' is-current' : ''}`}>
            {e}
          </span>
        ))}
      </div>
      <div className="tape">
        <div className="tape__scale" aria-hidden="true" />
        <div className="tape__needle" aria-hidden="true" />
        <span className="tape__status">Calibrating · time travel arrives in M3</span>
      </div>
      <p className="fan-note">
        Non-commercial fan project. All text is original; Isaac Asimov’s works belong to their rights holders.
      </p>
    </footer>
  );
}
