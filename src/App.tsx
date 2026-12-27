import { useEffect, useMemo, useRef, useState } from 'react'
import { allPlaces, cities, compass, country, guessHome, nearestTown, otherSide, plain, type Place } from './antipode.ts'
import { Bar } from './kit/Bar.tsx'
import { Icon } from './kit/Icon.tsx'
import { recall, remember } from './kit/memory.ts'
import { share } from './kit/share.ts'
import { Sheet } from './kit/Sheet.tsx'
import { heat, pull, squeeze } from './planet.ts'
import { createScene, type Now, type Scene, type Told } from './scene.ts'
import * as sound from './sound.ts'

const whole = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 })

function depthWords(metres: number) {
  if (metres < 10) return `${metres.toFixed(1)} m down`
  return metres < 20000 ? `${whole.format(metres)} m down` : `${whole.format(metres / 1000)} km down`
}

function pressure(atmospheres: number) {
  return atmospheres > 999500 ? `${(atmospheres / 1e6).toFixed(1)} million×` : `${whole.format(atmospheres)}×`
}

function spent(ms: number) {
  const seconds = Math.round(ms / 1000)
  return seconds < 60 ? `${seconds} second${seconds === 1 ? '' : 's'}` : `${Math.floor(seconds / 60)} min ${seconds % 60} s`
}

function Search({ onPick }: { onPick: (place: Place) => void }) {
  const [text, setText] = useState('')
  const [places, setPlaces] = useState<Place[]>(cities)
  useEffect(() => {
    let here = true
    void allPlaces().then(
      (all) => here && setPlaces(all),
      () => {
        // Offline. The larger cities are still searchable.
      },
    )
    return () => {
      here = false
    }
  }, [])
  const found = useMemo(() => {
    const query = plain(text.trim())
    if (!query) return places.slice(0, 40)
    const starts = places.filter(({ name }) => plain(name).startsWith(query))
    const has = places.filter(({ name, code }) => !plain(name).startsWith(query) && (plain(name).includes(query) || plain(country(code)).startsWith(query)))
    return [...starts, ...has].slice(0, 40)
  }, [places, text])

  return (
    <>
      <label className="find">
        <Icon name="search" />
        <span className="hush">Find a town or country</span>
        <input type="search" value={text} onChange={(event) => setText(event.target.value)} placeholder="Town or country" autoComplete="off" />
      </label>
      <ul className="found">
        {found.map((place) => (
          <li key={place.id}>
            <button type="button" onClick={() => onPick(place)}>
              {place.name} <small>{country(place.code)}</small>
            </button>
          </li>
        ))}
      </ul>
      {!found.length && <p>No town by that name here. Try the nearest bigger one.</p>}
    </>
  )
}

export default function App() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const hole = useRef<HTMLDivElement>(null)
  const scene = useRef<Scene>(null)
  const digits = useRef<HTMLSpanElement>(null)
  const layer = useRef<HTMLSpanElement>(null)
  const hot = useRef<HTMLElement>(null)
  const press = useRef<HTMLElement>(null)
  const weight = useRef<HTMLElement>(null)
  const start = useRef(0)

  const [home, setHome] = useState<Place>(() => recall<Place | null>('dig-home', null) ?? guessHome())
  const [run, setRun] = useState(0)
  const [told, setTold] = useState<Told | null>(null)
  const [digging, setDigging] = useState(false)
  const [begun, setBegun] = useState(false)
  const [rising, setRising] = useState(false)
  const [took, setTook] = useState(0)
  const [near, setNear] = useState<{ town: Place; away: number } | null>(null)
  const [searching, setSearching] = useState(false)
  const [shared, setShared] = useState('')

  const exit = useMemo(() => otherSide(home), [home])
  useEffect(() => sound.startSound(), [])

  useEffect(() => {
    let here = true
    void nearestTown(exit).then((found) => here && setNear(found))
    return () => {
      here = false
    }
  }, [exit])

  useEffect(() => {
    let up = false
    let shown = ''
    const frame = (now: Now) => {
      Object.assign(sound.live, now)
      const text = now.depth < 10 ? now.depth.toFixed(1) : whole.format(now.depth)
      if (text !== shown) {
        shown = text
        digits.current!.textContent = text
        layer.current!.textContent = now.layer
        hot.current!.textContent = `${whole.format(heat(now.depth, now.underSea))} °C`
        press.current!.textContent = pressure(squeeze(now.depth, now.underSea))
        weight.current!.textContent = `${Math.round((pull(now.depth) / 9.82) * 100)}%`
      }
      if (now.rising !== up) {
        up = now.rising
        setRising(up)
      }
    }
    const made = createScene(canvas.current!, hole.current!, !exit.dry, {
      frame,
      stop(next) {
        setTold(next)
        if (next.depth === 6371000) sound.turnOver()
        else sound.found(next.id)
        if (next.title.includes('whale')) sound.whaleSong()
      },
      out() {
        setTook(performance.now() - start.current)
        setDigging(false)
        sound.burstOut(!exit.dry)
      },
    })
    scene.current = made
    // An address ending in #at=0.5 starts halfway through, which is handy for looking at one part.
    const skip = () => {
      if (location.hash.startsWith('#at=')) made.skip(Number(location.hash.slice(4)))
    }
    skip()
    addEventListener('hashchange', skip)
    return () => {
      removeEventListener('hashchange', skip)
      made.dispose()
    }
  }, [exit, run])

  // Hold to dig, or tap once to keep digging and tap again to stop.
  const held = useRef({ since: 0, was: false })
  function set(on: boolean) {
    if (took) return
    if (on && !begun) {
      setBegun(true)
      start.current = performance.now()
    }
    setDigging(on)
    scene.current?.dig(on)
  }
  const down = () => {
    held.current = { since: performance.now(), was: digging }
    set(true)
  }
  const up = () => {
    if (!held.current.since) return
    const quick = performance.now() - held.current.since < 260
    held.current.since = 0
    set(quick ? !held.current.was : false)
  }

  useEffect(() => {
    const keys = new Set([' ', 'ArrowDown'])
    const wants = (event: KeyboardEvent) => keys.has(event.key) && !(event.target as HTMLElement).closest('dialog, button, input, a')
    const press = (event: KeyboardEvent) => {
      if (!wants(event)) return
      event.preventDefault()
      if (!event.repeat) down()
    }
    const lift = (event: KeyboardEvent) => {
      if (wants(event)) up()
    }
    // Lets go if the window loses focus while a key or finger is down.
    const drop = () => {
      if (held.current.since) up()
    }
    addEventListener('keydown', press)
    addEventListener('keyup', lift)
    addEventListener('blur', drop)
    return () => {
      removeEventListener('keydown', press)
      removeEventListener('keyup', lift)
      removeEventListener('blur', drop)
    }
  })

  function reset(place = home) {
    setTold(null)
    setDigging(false)
    setBegun(false)
    setRising(false)
    setTook(0)
    setShared('')
    if (place !== home) {
      setNear(null)
      setHome(place)
      remember('dig-home', place)
    } else setRun(run + 1)
  }

  const where = exit.dry ? (near ? `near ${near.town.name}, ${near.town.where ?? country(near.town.code)}` : 'on dry land') : `in ${exit.name}`
  const hold = {
    onPointerDown: (event: React.PointerEvent) => {
      if (event.button !== 0) return
      event.currentTarget.setPointerCapture(event.pointerId)
      down()
    },
    onPointerUp: up,
    onPointerCancel: up,
    onContextMenu: (event: React.MouseEvent) => event.preventDefault(),
  }

  return (
    <div className="page">
      <canvas ref={canvas} {...(took ? {} : hold)} aria-hidden="true" />
      <Bar name="Dig" />

      <main>
        <div className="hole" ref={hole} />

        {!took && (
          <div className="caption" data-side={told?.side ?? 0} key={told?.id ?? 'start'}>
            {told ? (
              <>
                <h2>{told.title}</h2>
                <p>{told.text}</p>
                <p className="at">{told.depth === 6371000 ? '6,371 km from everywhere' : depthWords(told.depth)}</p>
              </>
            ) : (
              <>
                <h2>Straight down from {home.name}</h2>
                <p>
                  Hold to dig, or tap to keep going. It’s 12,742 km to the other side.{' '}
                  {!begun && (
                    <button type="button" onClick={() => setSearching(true)}>
                      Start somewhere else
                    </button>
                  )}
                </p>
              </>
            )}
          </div>
        )}

        {took > 0 ? (
          <section className="panel end">
            <h2>You came up {where}</h2>
            <p>
              {compass(exit)}.{' '}
              {!exit.dry && near && (
                <>
                  The nearest town is {near.town.name}, {near.town.where ?? country(near.town.code)}, {whole.format(near.away)} km away.{' '}
                </>
              )}
              You dug through the whole planet in {spent(took)}.
            </p>
            <div className="actions">
              <button type="button" className="go" onClick={() => reset()}>
                Dig again
              </button>
              <button type="button" className="plain" onClick={() => setSearching(true)}>
                From somewhere else
              </button>
              <button
                type="button"
                className="plain"
                onClick={async () => {
                  const result = await share(`I dug straight down from ${home.name} and came up ${where}.`, location.href.split('#')[0])
                  if (result === 'copied') setShared('Copied')
                }}
              >
                <Icon name={shared ? 'check' : 'share'} /> {shared || 'Share'}
              </button>
            </div>
          </section>
        ) : (
          <section className="panel" aria-label="Instruments">
            <p className="layer">
              <span ref={layer} />
              <span>{rising ? 'to the surface' : 'down'}</span>
            </p>
            <p className="depth">
              <span ref={digits} /> <small>m</small>
            </p>
            <dl>
              <div>
                <dt>Heat</dt>
                <dd ref={hot} />
              </div>
              <div>
                <dt>Pressure</dt>
                <dd ref={press} />
              </div>
              <div>
                <dt>Your weight</dt>
                <dd ref={weight} />
              </div>
            </dl>
            <button
              type="button"
              className="go"
              data-on={digging || undefined}
              {...hold}
              onKeyDown={(event) => {
                if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) {
                  event.preventDefault()
                  set(!digging)
                }
              }}
            >
              {digging ? 'Digging' : begun ? 'Keep digging' : 'Dig'}
            </button>
          </section>
        )}
      </main>

      <Sheet open={searching} title="Where shall we dig?" onClose={() => setSearching(false)}>
        {searching && (
          <Search
            onPick={(place) => {
              setSearching(false)
              reset(place)
            }}
          />
        )}
      </Sheet>
    </div>
  )
}
