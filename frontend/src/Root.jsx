/* Group members: <MEMBERS> */
// Two pages, picked by the URL hash: the map app (default) and the 3D graph
// (#/graph). The 3D page is loaded only when opened, so the map page never
// downloads three.js.

import { lazy, Suspense, useEffect, useState } from 'react'
import App from './App.jsx'

const GraphPage = lazy(() => import('./components/GraphPage.jsx'))

const currentPage = () => (window.location.hash === '#/graph' ? 'graph' : 'map')

export default function Root() {
  const [page, setPage] = useState(currentPage)

  useEffect(() => {
    const onHashChange = () => setPage(currentPage())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  if (page === 'map') return <App />
  return (
    <Suspense fallback={<p className="page-loading">Loading the 3D graph…</p>}>
      <GraphPage />
    </Suspense>
  )
}
