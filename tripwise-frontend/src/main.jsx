import {Boundary} from './Workspace'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './product.css'
import './dark.css'
import './upgrade.css'
import {initTheme} from './theme'
import App from './App.jsx'

initTheme()
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Boundary><App /></Boundary>
  </StrictMode>,
)
