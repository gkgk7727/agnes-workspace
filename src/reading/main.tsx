import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import ReadingApp from './ReadingApp'
import './reading.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ReadingApp />
  </StrictMode>,
)
