import '@fontsource-variable/big-shoulders/index.css'
import './kit/older.ts'
import './kit/kit.css'
import './app.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { NotFound } from './kit/NotFound.tsx'
import { Scene, Zero } from './Lost.tsx'
import './lost.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <NotFound
      siteName="Dig"
      headline="You’ve dug past this page"
      note="There’s nothing at this depth. Climb back up and try another spot."
      act="Dig right through"
      zero={<Zero />}
      scene={<Scene />}
    />
  </StrictMode>,
)
