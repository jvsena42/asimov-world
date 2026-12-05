export function Header() {
  return (
    <header className="header panel">
      <div className="nameplate">
        <span className="nameplate__title">Asimov World</span>
        <span className="nameplate__sub">Galactic Atlas · Mark I</span>
      </div>
      <div className="header__lamps" aria-hidden="true">
        <span className="lamp lamp--on" />
        <span className="lamp lamp--on lamp--teal" />
        <span className="lamp" />
      </div>
    </header>
  );
}
