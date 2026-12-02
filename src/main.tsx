import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import { applyTheme, loadTheme } from './ui/theme.ts'
import App from './App.tsx'
import { UpdateBanner } from './pwa.tsx'
import { Analytics } from '@vercel/analytics/react'

applyTheme(loadTheme()) // before first paint, so there is no flash of the wrong theme

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    <UpdateBanner />
    <Analytics />
  </StrictMode>,
)
