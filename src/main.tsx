import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App'
import './styles/index.css'

// HashRouter: URLs look like /#/space/khobar-warehouse. It needs no server
// rewrites, so the same build works on GitHub Pages, Netlify and offline.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
)
