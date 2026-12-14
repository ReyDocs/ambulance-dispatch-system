/* Group members: <MEMBERS> */
// Entry point: mounts <Root /> (which picks the page) and loads the font,
// Leaflet's styles and ours.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import Root from './Root.jsx'
import '@fontsource-variable/inter/wght.css'
import '@fontsource-variable/inter/wght-italic.css'
import 'leaflet/dist/leaflet.css'
import './styles/app.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
