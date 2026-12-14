/* Group members: <MEMBERS> */
// Three pages, picked by the URL hash: the landing page (default), the map
// app (#/map) and the 3D graph (#/graph). The landing and 3D pages are loaded
// only when opened, so the map page never downloads GSAP, Lenis or three.js.

import { lazy, Suspense, useEffect, useState } from 'react'
import App from './App.jsx'

const LandingPage = lazy(() => import('./pages/landing/LandingPage.jsx'))
const GraphPage = lazy(() => import('./components/GraphPage.jsx'))

const ROUTES = {
  '#/map': 'map',
  '#/graph': 'graph',
}

const currentPage = () => ROUTES[window.location.hash] ?? 'landing'

export default function Root() {
  const [page, setPage] = useState(currentPage)

  useEffect(() => {
    const onHashChange = () => {
      setPage(currentPage())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  if (page === 'map') return <App />
  return (
    <Suspense fallback={<p className="page-loading">Loading…</p>}>
      {page === 'graph' ? <GraphPage /> : <LandingPage />}
    </Suspense>
  )
}
