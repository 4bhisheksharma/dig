import '@fontsource-variable/big-shoulders/index.css'
import './kit/older.ts'
import './kit/kit.css'
import './app.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { NotFound } from './kit/NotFound.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <NotFound
      siteName="Dig"
      headline="We dug straight past that page"
      note="Nothing turned up at this depth in the Earth."
    />
  </StrictMode>,
)
