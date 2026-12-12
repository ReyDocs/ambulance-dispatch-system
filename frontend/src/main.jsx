/* Group members: <MEMBERS> */
// Entry point: mounts <App /> and loads the font, Leaflet's styles and ours.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import '@fontsource-variable/overpass'
import 'leaflet/dist/leaflet.css'
import './styles/app.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
