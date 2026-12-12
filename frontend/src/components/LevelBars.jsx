/* Group members: <MEMBERS> */
// Three bars, `level` of them filled. Used for both hospital level and
// severity (minimum hospital level), so "critical needs three bars" reads at
// a glance. Decorative: the caller always shows the level in words too.

export default function LevelBars({ level }) {
  return (
    <span className="level-bars" aria-hidden="true">
      {[1, 2, 3].map((n) => (
        <span key={n} className={n <= level ? 'on' : ''} />
      ))}
    </span>
  )
}
