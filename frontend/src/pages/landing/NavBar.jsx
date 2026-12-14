/* Group members: <MEMBERS> */
// Top bar: the DAVEM wordmark on the left, a glass pill of page links in the
// centre. "Home" scrolls back to the top. "About" has no target yet.

export default function NavBar({ onHome }) {
  return (
    <header className="landing__nav" data-anim="nav">
      <a className="landing__brand" href="#/" onClick={(e) => { e.preventDefault(); onHome() }}>
        <span className="landing__brand-name gradient-text">DAVEM</span>
        <span className="landing__brand-tagline">Davao City Emergency Medical Network</span>
      </a>

      <nav className="glass landing__links" aria-label="Main">
        <button type="button" className="landing__link" onClick={onHome}>Home</button>
        <button type="button" className="landing__link" aria-disabled="true">About</button>
      </nav>
    </header>
  )
}
