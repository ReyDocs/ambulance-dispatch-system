/* Group members: <MEMBERS> */
// A pill-shaped link on the frosted "glass" surface.

export default function GlassButton({ href, children }) {
  return (
    <a className="glass glass-button" href={href}>
      {children}
    </a>
  )
}
