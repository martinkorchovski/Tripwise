import {Boundary} from './Workspace'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './product.css'
import './dark.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Boundary><App /></Boundary>
  </StrictMode>,
)
