import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import { App } from '@/app/App'
import styles from '@/app/style.css?inline'

// The HTML paints the star field without waiting for the application's stylesheet.
const sheet = document.createElement('style')
sheet.textContent = styles
document.head.append(sheet)
if (import.meta.hot) import.meta.hot.dispose(() => sheet.remove())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter><App /></HashRouter>
  </StrictMode>,
)
