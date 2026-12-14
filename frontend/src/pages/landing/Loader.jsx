/* Group members: <MEMBERS> */
// The loading counter shown over the landing page's backdrop: "000" counting
// up to "100". The digits are written by the animation (see landingMotion.js),
// not by React, so counting never re-renders the page.

export default function Loader() {
  return (
    <div className="landing__loader" role="status" data-anim="loader">
      <span className="visually-hidden">Loading DAVEM…</span>
      <span className="landing__loader-mask" aria-hidden="true">
        <span className="landing__counter" data-anim="counter">000</span>
      </span>
    </div>
  )
}
