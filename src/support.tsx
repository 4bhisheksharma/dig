import '@fontsource-variable/big-shoulders/index.css'
import './kit/older.ts'
import './kit/kit.css'
import './app.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Support } from './kit/Support.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Support siteName="Dig" line="If you made it out the other side, you must be hungry by now." />
  </StrictMode>,
)
