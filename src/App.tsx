import { useEffect, useMemo, useRef, useState } from 'react'
import { allPlaces, cities, compass, country, guessHome, nearestTown, otherSide, plain, type Place } from './antipode.ts'
import { Bar } from './kit/Bar.tsx'
import { Help } from './kit/Help.tsx'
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

const distance = (metres: number) => (metres < 1000 ? `${whole.format(metres)} m` : metres < 100000 ? `${(metres / 1000).toFixed(1)} km` : `${whole.format(metres / 1000)} km`)

/** Cubic metres in a truckload and in the Great Pyramid, and in a metre of a tunnel 4 m wide. */
const TRUCK = 10
const PYRAMID = 2.6e6
const TUNNEL = Math.PI * 4

function dirt(along: number) {
  const dug = along * TUNNEL
  if (dug < TRUCK * 1.5) return 'about one truckload of earth'
  if (dug < PYRAMID / 10) return `${whole.format(dug / TRUCK)} truckloads of earth`
  const pyramids = dug / PYRAMID
  return `enough earth for ${pyramids < 10 ? Number(pyramids.toFixed(1)) : whole.format(pyramids)} Great Pyramids`
}

/** What the hole looks like from far away. */
function fromAfar({ depth, rising }: Now) {
  const km = depth / 1000
  if (rising) return 'You’re past the middle. The quickest way out is now the other side.'
  if (km < 1) return 'The real hole is 4 m wide. You couldn’t see it from here, so it’s drawn much bigger.'
  if (km < 35) return 'If the Earth were an apple, you’d still be in the skin.'
  if (km < 250) return 'You’re through the crust. Everybody who ever lived did it on that thin line at the top.'
  if (km < 660) return 'The space station is about 400 km up. You’ve gone about as far, the other way.'
  if (km < 2890) return 'All this rock is the mantle. It’s most of the planet.'
  if (km < 5150) return 'The core is a bit wider than Mars, and you’re inside it.'
  return 'The solid middle is about 70% as wide as the Moon.'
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
  // What the words say while you're looking at the whole planet.
  const wideTitle = useRef<HTMLHeadingElement>(null)
  const wideText = useRef<HTMLParagraphElement>(null)
  const wideDirt = useRef<HTMLParagraphElement>(null)
  const otherEnd = useRef('')

  const [home, setHome] = useState<Place>(() => recall<Place | null>('dig-home', null) ?? guessHome())
  const [run, setRun] = useState(0)
  const [told, setTold] = useState<Told | null>(null)
  const [digging, setDigging] = useState(false)
  const [begun, setBegun] = useState(false)
  const [rising, setRising] = useState(false)
  const [took, setTook] = useState(0)
  const [near, setNear] = useState<{ town: Place; away: number } | null>(null)
  const [searching, setSearching] = useState(false)
  const [help, setHelp] = useState(false)
  const [shared, setShared] = useState('')
  const [far, setFar] = useState(false)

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
    otherEnd.current = exit.dry ? (near?.town.name ?? 'The other side') : exit.name.replace(/^the /, '')
  }, [exit, near])

  useEffect(() => {
    scene.current?.look(far)
  }, [far, exit, run])

  useEffect(() => {
    let up = false
    let shown = ''
    let later = 0
    const say = (element: HTMLElement | null, words: string) => {
      if (element && element.textContent !== words) element.textContent = words
    }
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
      if (wideTitle.current) {
        const share = (now.along / 12742000) * 100
        say(wideTitle.current, now.along < 1 ? 'You haven’t started yet' : `You’ve dug ${distance(now.along)}`)
        say(wideText.current, now.along < 1 ? `It’s 12,742 km from ${home.name} to the other side.` : fromAfar(now))
        say(wideDirt.current, now.along < 1 ? '' : `${share < 0.1 ? 'Less than 0.1%' : `${share < 10 ? share.toFixed(1) : whole.format(share)}%`} of the way, and ${dirt(now.along)}`)
      }
      if (now.rising !== up) {
        up = now.rising
        setRising(up)
      }
    }
    const made = createScene(canvas.current!, hole.current!, { home, exit: () => otherEnd.current, seaside: !exit.dry }, {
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
        // Then step back to see what was done.
        later = setTimeout(() => setFar(true), 2600)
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
      clearTimeout(later)
      removeEventListener('hashchange', skip)
      made.dispose()
    }
  }, [home, exit, run])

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

  // Scroll, pinch or press + and − to step back and come close again.
  const fingers = useRef(new Map<number, [number, number]>())
  const apart = useRef(0)
  const spread = () => {
    const [a, b] = [...fingers.current.values()]
    return b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0
  }
  useEffect(() => {
    const onKey = ({ key, target }: KeyboardEvent) => {
      if ((target as HTMLElement).closest('dialog, input')) return
      if (key === '-' || key === '_') setFar(true)
      if (key === '+' || key === '=') setFar(false)
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [])

  function reset(place = home) {
    setFar(false)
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
  const lift = (event: React.PointerEvent) => {
    fingers.current.delete(event.pointerId)
    apart.current = 0
    up()
  }
  const hold = {
    onPointerDown: (event: React.PointerEvent) => {
      if (event.button !== 0) return
      event.currentTarget.setPointerCapture(event.pointerId)
      fingers.current.set(event.pointerId, [event.clientX, event.clientY])
      apart.current = spread()
      // A second finger means a pinch, not digging.
      if (!apart.current) down()
      else if (held.current.since) {
        held.current.since = 0
        set(held.current.was)
      }
    },
    onPointerMove: (event: React.PointerEvent) => {
      if (!fingers.current.has(event.pointerId)) return
      fingers.current.set(event.pointerId, [event.clientX, event.clientY])
      const now = spread()
      if (!apart.current || !now) return
      if (now < apart.current * 0.8) setFar(true)
      if (now > apart.current * 1.25) setFar(false)
    },
    onPointerUp: lift,
    onPointerCancel: lift,
    onContextMenu: (event: React.MouseEvent) => event.preventDefault(),
  }

  return (
    <div className="page">
      <canvas
        ref={canvas}
        {...hold}
        onWheel={({ deltaY }) => {
          if (Math.abs(deltaY) > 12) setFar(deltaY > 0)
        }}
        aria-hidden="true"
      />
      <Bar name="Dig">
        <button type="button" className="zoom" aria-pressed={far} onClick={() => setFar(!far)}>
          <Icon name={far ? 'zoomIn' : 'zoomOut'} />
          {far ? 'Zoom in' : 'Zoom out'}
        </button>
        <button type="button" className="tool" aria-label="Help" title="Help" onClick={() => setHelp(true)}>
          <Icon name="help" />
        </button>
      </Bar>

      <main data-end={took > 0 || undefined}>
        <div className="hole" ref={hole} />

        {!took && far && (
          <div className="caption wide">
            <h2 ref={wideTitle} />
            <p ref={wideText} />
            <p className="at" ref={wideDirt} />
          </div>
        )}
        {!took && !far && (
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
              You dug through the whole planet in {spent(took)}, and took out {dirt(12742000)}.
            </p>
            <div className="actions">
              <button type="button" className="go" onClick={() => reset()}>
                Dig again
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
              <button type="button" className="plain" onClick={() => setSearching(true)}>
                Somewhere else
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
      <Help
        open={help}
        title="How to dig"
        onClose={() => setHelp(false)}
        steps={[
          ['Dig', 'Press and hold anywhere on the earth, or tap Dig, to burrow straight down.'],
          ['Layers', 'Cut through topsoil, crust, mantle, and core all the way to the opposite side — 12,742 km down.'],
          ['Zoom out', 'Use Zoom out at the top (or scroll wheel) to watch your tunnel grow across the globe.'],
        ]}
        keys="hold Space or Enter to dig."
      />
    </div>
  )
}
