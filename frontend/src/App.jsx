// Top-level layout and state.
import GraphCanvas from './components/GraphCanvas.jsx'
import RoutePanel from './components/RoutePanel.jsx'
import MstPanel from './components/MstPanel.jsx'
import NodeInfoCard from './components/NodeInfoCard.jsx'

export default function App() {
  return (
    <main className="app">
      <h1>Ambulance Dispatch</h1>
      <GraphCanvas />
      <RoutePanel />
      <MstPanel />
      <NodeInfoCard />
    </main>
  )
}
