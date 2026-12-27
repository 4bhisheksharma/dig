import { eachFrame, fitCanvas } from './kit/frame.ts'
import { between, clamp, ease, lerp, portion, smooth } from './kit/maths.ts'
import { depthAt, down, END, land, MIDDLE, ocean, up, type Grain, type Layer } from './planet.ts'
import { drawMachine, drawSprite, drawSurface } from './sprites.ts'
import { goingDown, goingUp, middle, upToLand, upToSea, type Stop } from './stops.ts'
import { tile } from './tiles.ts'

export interface Now {
  /** Metres below the nearer surface. */
  depth: number
  /** Past the middle, so heading up. */
  rising: boolean
  layer: string
  grain: Grain
  underSea: boolean
  /** 0 when still, about 1 at full speed. */
  busy: number
}

export interface Told {
  id: number
  title: string
  text: string
  depth: number
  /** Which side its picture is on, or 0 for none. */
  side: -1 | 0 | 1
}

interface Mark extends Told {
  y: number
  sprite?: Stop['sprite']
}

/** Half the width of the tunnel. */
const TUNNEL = 40
/** From the tip of the drill to the middle of the machine, which everything turns around. */
const BACK = 74

export function createScene(canvas: HTMLCanvasElement, hole: HTMLElement, seaside: boolean, tell: { frame: (now: Now) => void; stop: (stop: Told) => void; out: () => void }) {
  const pen = canvas.getContext('2d')!
  let width = 0
  let height = 0
  let ratio = 1
  let y = 0
  let speed = 0
  let digging = false
  let spin = 0
  let out = 0
  let done = false
  let told = 0

  const far = seaside ? ocean : land
  const floor = seaside ? END - up(ocean[0].to) : END
  const marks: Mark[] = []
  const add = (stop: Stop, at: number) => {
    const count = marks.filter(({ sprite }) => sprite).length
    marks.push({ ...stop, id: marks.length + 1, y: at, side: stop.sprite ? (count % 2 ? -1 : 1) : 0 })
  }
  for (const stop of goingDown) add(stop, down(stop.depth))
  add({ ...middle, depth: 6371000 }, MIDDLE)
  for (const stop of [...goingUp, ...(seaside ? upToSea : upToLand)]) add(stop, END - up(stop.depth))

  const patterns = new Map<Grain, CanvasPattern>()
  const patternOf = (grain: Exclude<Grain, 'sea'>) => {
    let pattern = patterns.get(grain)
    if (!pattern) patterns.set(grain, (pattern = pen.createPattern(tile(grain), 'repeat')!))
    return pattern
  }

  /** Each band of rock with where it starts and ends along the way. */
  const bands: Array<Layer & { from: number; until: number; flipped: boolean }> = []
  let edge = 0
  for (const layer of land) {
    const until = Math.min(MIDDLE, down(layer.to))
    bands.push({ ...layer, from: edge, until, flipped: false })
    edge = until
  }
  const back = far.map((layer, i) => ({ ...layer, from: Math.max(MIDDLE, END - up(layer.to)), until: END - (i ? up(far[i - 1].to) : 0), flipped: true })).reverse()
  bands.push(...back)

  const bits: Array<{ x: number; y: number; vx: number; vy: number; r: number; life: number; colour: string }> = []

  const unfit = fitCanvas(canvas, (w, h, r) => {
    width = w
    height = h
    ratio = r
  })

  const bandAt = (at: number) => bands.find((band) => at < band.until) ?? bands[bands.length - 1]

  function drawBand(band: (typeof bands)[number], low: number, high: number, reach: number, t: number) {
    const from = Math.max(low, band.from - 14)
    const until = Math.min(high, band.until + 14)
    if (from >= until) return
    const paint = pen.createLinearGradient(0, band.from, 0, band.until)
    paint.addColorStop(0, band.flipped ? band.bottom : band.top)
    paint.addColorStop(1, band.flipped ? band.top : band.bottom)
    pen.fillStyle = paint
    // Bands are drawn from the far end back, so only the near edge needs its wobble.
    pen.beginPath()
    pen.moveTo(-reach, from)
    pen.lineTo(reach, from)
    if (band.until < high && band.until !== MIDDLE && band.until !== END) {
      for (let x = reach; x >= -reach; x -= 22) pen.lineTo(x, band.until + 6 * Math.sin(x * 0.017 + band.until) + 3 * Math.sin(x * 0.051 + band.from))
    } else {
      pen.lineTo(reach, until)
      pen.lineTo(-reach, until)
    }
    pen.closePath()
    pen.fill()
    if (band.grain === 'sea') return
    pen.save()
    pen.clip()
    pen.globalAlpha = Math.min(1, band.strength)
    const pattern = patternOf(band.grain)
    pen.fillStyle = pattern
    if (band.grain === 'liquid') {
      // Two sheets sliding past each other, so the iron looks as if it is moving.
      for (const [pace, size] of [
        [16, 1],
        [-27, 1.6],
      ]) {
        pattern.setTransform(new DOMMatrix().translate(t * pace, 0).scale(size))
        pen.fillRect(-reach, from, reach * 2, until - from)
      }
    } else {
      if (band.grain === 'deep') pattern.setTransform(new DOMMatrix().scale(1.35))
      pen.fillRect(-reach, from, reach * 2, until - from)
    }
    pen.restore()
  }

  function drawSea(low: number, high: number, reach: number, t: number) {
    if (!seaside || high < floor) return
    // Light comes down from the far surface, which is further along the way.
    pen.save()
    pen.beginPath()
    pen.rect(-reach, Math.max(low, floor), reach * 2, Math.min(high, END) - Math.max(low, floor))
    pen.clip()
    for (let i = -4; i < 5; i++) {
      const x = i * 130 + Math.sin(t * 0.3 + i) * 30
      const beam = pen.createLinearGradient(0, END, 0, END - 620)
      beam.addColorStop(0, 'rgb(230 255 250 / 0)')
      beam.addColorStop(0.09, 'rgb(230 255 250 / 0.3)')
      beam.addColorStop(1, 'rgb(230 255 250 / 0)')
      pen.fillStyle = beam
      pen.beginPath()
      pen.moveTo(x, END)
      pen.lineTo(x + 46, END)
      pen.lineTo(x + 150, END - 640)
      pen.lineTo(x + 20, END - 640)
      pen.fill()
    }
    for (let i = 0; i < 34; i++) {
      const at = floor + ((i * 173 + t * (14 + (i % 5) * 6)) % (END - floor))
      if (at < low || at > high) continue
      pen.fillStyle = `rgb(220 246 255 / ${0.16 + (i % 4) * 0.06})`
      pen.beginPath()
      pen.arc(((i * 97) % (reach * 2)) - reach + Math.sin(t + i) * 8, at, 1.5 + (i % 4), 0, 7)
      pen.fill()
    }
    pen.restore()
  }

  function sky(from: number, until: number, reach: number, colours: [string, string]) {
    const paint = pen.createLinearGradient(0, from, 0, until)
    paint.addColorStop(0, colours[0])
    paint.addColorStop(1, colours[1])
    pen.fillStyle = paint
    pen.fillRect(-reach, Math.min(from, until), reach * 2, Math.abs(until - from))
  }

  function clouds(t: number) {
    pen.fillStyle = 'rgb(255 255 255 / 0.85)'
    for (const [x, h, k, pace] of [
      [-250, 250, 1, 5],
      [60, 330, 1.3, 3.4],
      [310, 215, 0.8, 6],
    ]) {
      const at = ((x + t * pace + 700) % 1400) - 700
      for (const [dx, dy, r] of [
        [0, 0, 26],
        [30, -8, 32],
        [62, 2, 24],
      ]) {
        pen.beginPath()
        pen.arc(at + dx * k, -h + dy * k, r * k, 0, 7)
        pen.fill()
      }
    }
  }

  function draw(t: number) {
    const box = hole.getBoundingClientRect()
    const page = canvas.getBoundingClientRect()
    const cx = box.left - page.left + box.width / 2
    const cy = box.top - page.top + box.height / 2
    const k = clamp(Math.min(width / 420, box.height / 330), 0.66, 1.35)
    // The picture turns over in the middle of the Earth, because that is where up and down swap.
    const turn = Math.PI * smooth(portion(y, MIDDLE - 210, MIDDLE + 210))
    const reach = Math.hypot(Math.max(cx, width - cx), Math.max(cy, height - cy)) / k + BACK + 20

    pen.setTransform(ratio, 0, 0, ratio, 0, 0)
    pen.fillStyle = '#1a100a'
    pen.fillRect(0, 0, width, height)
    pen.translate(cx, cy)
    pen.scale(k, k)
    pen.rotate(turn)
    pen.translate(0, BACK - y - out)

    const low = y + out - BACK - reach
    const high = y + out - BACK + reach
    if (low < 0) {
      sky(-900, 0, reach, ['#8fd0ea', '#fdf1cf'])
      clouds(t)
    }
    if (high > END) sky(END + 900, END, reach, ['#8fd0ea', '#fff2d0'])
    for (let i = bands.length - 1; i >= 0; i--) drawBand(bands[i], low, high, reach, t)
    drawSea(low, high, reach, t)

    // The tunnel is the rock with the light taken out.
    const mouth = low < 0 ? -4 : low
    const dug = Math.min(y - 46, floor)
    if (dug > mouth) {
      const shade = pen.createLinearGradient(-TUNNEL, 0, TUNNEL, 0)
      shade.addColorStop(0, 'rgb(12 6 3 / 0.82)')
      shade.addColorStop(0.3, 'rgb(12 6 3 / 0.6)')
      shade.addColorStop(0.75, 'rgb(12 6 3 / 0.52)')
      shade.addColorStop(1, 'rgb(12 6 3 / 0.72)')
      pen.fillStyle = shade
      pen.fillRect(-TUNNEL, mouth, TUNNEL * 2, dug - mouth)
      pen.strokeStyle = 'rgb(255 240 210 / 0.1)'
      pen.lineWidth = 3
      for (let at = Math.ceil(mouth / 44) * 44; at < dug; at += 44) {
        pen.beginPath()
        pen.moveTo(-TUNNEL, at)
        pen.quadraticCurveTo(0, at + 9, TUNNEL, at)
        pen.stroke()
      }
    }

    if (low < 0) drawSurface(pen, t, reach)
    if (high > END) {
      pen.save()
      pen.translate(0, END)
      pen.rotate(Math.PI)
      clouds(t)
      if (seaside) {
        pen.fillStyle = 'rgb(95 201 214 / 0.92)'
        pen.beginPath()
        pen.moveTo(-reach, 12)
        for (let x = -reach; x <= reach; x += 12) pen.lineTo(x, Math.sin(x * 0.03 + t * 1.6) * 4 + Math.sin(x * 0.011 - t) * 5)
        pen.lineTo(reach, 12)
        pen.fill()
      } else drawSurface(pen, t, reach)
      pen.restore()
    }

    // Pictures in the walls.
    const room = cx / k - TUNNEL
    const size = clamp(room / 172, 0.62, 1.25)
    for (const mark of marks) {
      if (!mark.sprite || mark.y < low - 160 || mark.y > high + 160) continue
      pen.save()
      const side = mark.y > MIDDLE ? -mark.side : mark.side
      pen.translate(side * (TUNNEL + Math.min(room * 0.5, 134)), mark.y)
      if (mark.y > MIDDLE) pen.rotate(Math.PI)
      pen.scale(size, size)
      drawSprite(pen, mark.sprite, t)
      pen.restore()
    }

    for (const bit of bits) {
      pen.globalAlpha = Math.min(1, bit.life * 2.4)
      pen.fillStyle = bit.colour
      pen.beginPath()
      pen.arc(bit.x, bit.y, bit.r, 0, 7)
      pen.fill()
    }
    pen.globalAlpha = 1

    pen.save()
    pen.translate(0, y + out)
    const depth = depthAt(y)
    const dark = portion(depth, 4, 50) * (1 - portion(depth, 2400000, 2900000)) * (seaside && y > floor ? 1 - portion(y, floor + 900, END) : 1)
    if (dark > 0.02) {
      const lamp = pen.createRadialGradient(0, -60, 20, 0, -30, 330)
      lamp.addColorStop(0, `rgb(255 228 160 / ${0.42 * dark})`)
      lamp.addColorStop(1, 'rgb(255 228 160 / 0)')
      pen.globalCompositeOperation = 'soft-light'
      pen.fillStyle = lamp
      pen.fillRect(-340, -370, 680, 680)
      pen.fillRect(-340, -370, 680, 680)
      pen.globalCompositeOperation = 'source-over'
    }
    drawMachine(pen, spin, clamp(speed / 300), t)
    pen.restore()

    // Darker towards the edges of the screen while the lamp is the only light.
    if (dark > 0.02) {
      pen.setTransform(ratio, 0, 0, ratio, 0, 0)
      const gloom = pen.createRadialGradient(cx, cy, Math.min(width, height) * 0.24, cx, cy, Math.hypot(width, height) * 0.62)
      gloom.addColorStop(0, 'rgb(12 5 2 / 0)')
      gloom.addColorStop(1, `rgb(12 5 2 / ${0.66 * dark})`)
      pen.fillStyle = gloom
      pen.fillRect(0, 0, width, height)
    }
  }

  function scatter(dt: number, band: Layer) {
    const wet = band.grain === 'sea'
    const count = Math.min(6, speed * dt * (wet ? 0.09 : 0.2) + Math.random())
    for (let i = 1; i < count && bits.length < 130; i++) {
      const side = Math.random() < 0.5 ? -1 : 1
      const hot = band.grain === 'liquid' || band.grain === 'crystal'
      bits.push({
        x: side * between(Math.random, 8, 34),
        y: y - between(Math.random, 0, 46),
        vx: side * between(Math.random, 10, wet ? 40 : 120),
        vy: -between(Math.random, 60, 260) * (wet ? 0.5 : 1),
        r: between(Math.random, 1.4, wet ? 6 : 4.6),
        life: between(Math.random, 0.35, 0.8),
        colour: wet ? 'rgb(225 248 255 / 0.7)' : hot ? (Math.random() < 0.5 ? '#fff6cf' : '#ff7a1a') : Math.random() < 0.5 ? band.top : band.bottom,
      })
    }
    for (let i = bits.length - 1; i >= 0; i--) {
      const bit = bits[i]
      bit.x = clamp(bit.x + bit.vx * dt, -TUNNEL + 3, TUNNEL - 3)
      bit.y += bit.vy * dt
      bit.vy += (wet ? 0 : 420) * dt
      bit.life -= dt
      if (bit.life <= 0) bits.splice(i, 1)
    }
  }

  const halt = eachFrame((dt, time) => {
    const next = marks[told]
    if (!done) {
      // A little slower near each picture, so there is time to look.
      const close = marks.some((mark) => mark.sprite && y > mark.y - 230 && y < mark.y + 60)
      const cruise = lerp(150, close ? 235 : 380, portion(y, 0, 700)) * (y > MIDDLE ? 1.12 : 1)
      speed = ease(speed, digging ? cruise : 0, digging ? 2.6 : 7, dt)
      if (speed < 0.4) speed = 0
      y = Math.min(END, y + speed * dt)
      spin += speed * dt * 0.06
      if (next && y >= next.y - 26) {
        told++
        tell.stop(next)
      }
      if (y >= END) {
        done = true
        digging = false
        tell.out()
      }
    } else {
      // Bursts out, then settles.
      out = ease(out, seaside ? 62 + Math.sin(time * 1.3) * 5 : 96, 4.5, dt)
      speed = ease(speed, 0, 2, dt)
      spin += speed * dt * 0.06
    }
    const band = bandAt(y)
    scatter(dt, band)
    draw(time)
    tell.frame({ depth: depthAt(y), rising: y > MIDDLE, layer: done ? 'Fresh air' : band.name, grain: band.grain, underSea: seaside && y > MIDDLE, busy: clamp(speed / 380) })
  })

  return {
    dig(on: boolean) {
      digging = on && !done
    },
    /** Jumps to a point along the way, from 0 to 1. */
    skip(to: number) {
      y = END * to
      told = marks.findIndex((mark) => mark.y > y)
      if (told < 0) told = marks.length
    },
    dispose() {
      halt()
      unfit()
    },
  }
}

export type Scene = ReturnType<typeof createScene>
