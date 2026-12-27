import { between, pick, seeded, type Random } from './kit/maths.ts'
import type { Grain } from './planet.ts'

/** Seamless squares of texture, drawn once and repeated. They are see-through, so one drawing suits any rock colour. */
const SIZE = 512
type Pen = CanvasRenderingContext2D

/** Draws something at every edge it crosses, so the square repeats without a seam. */
function around(pen: Pen, x: number, y: number, draw: () => void) {
  for (const dx of [-SIZE, 0, SIZE])
    for (const dy of [-SIZE, 0, SIZE]) {
      pen.save()
      pen.translate(x + dx, y + dy)
      draw()
      pen.restore()
    }
}

const light = (alpha: number) => `rgb(255 248 230 / ${alpha})`
const dark = (alpha: number) => `rgb(20 10 5 / ${alpha})`

function pebble(pen: Pen, random: Random, r: number) {
  const turn = random() * 6
  const flat = between(random, 0.6, 0.95)
  pen.rotate(turn)
  pen.beginPath()
  pen.ellipse(0, 0, r, r * flat, 0, 0, 7)
  pen.fill()
}

const makers: Record<Exclude<Grain, 'sea'>, (pen: Pen, random: Random) => void> = {
  soil(pen, random) {
    for (let i = 0; i < 330; i++) {
      const [x, y, r, tone] = [random() * SIZE, random() * SIZE, 0.8 + random() ** 3 * 4, random()]
      pen.fillStyle = tone < 0.55 ? dark(0.3) : light(0.22)
      around(pen, x, y, () => pebble(pen, seeded(i), r))
    }
    for (let i = 0; i < 13; i++) {
      const [x, y, r] = [random() * SIZE, random() * SIZE, between(random, 8, 19)]
      around(pen, x, y, () => {
        pen.fillStyle = dark(0.28)
        pen.translate(0, 2.5)
        pebble(pen, seeded(i + 900), r)
      })
      around(pen, x, y, () => {
        pen.fillStyle = light(0.26)
        pebble(pen, seeded(i + 900), r)
      })
    }
  },
  strata(pen, random) {
    for (let i = 0; i < 15; i++) {
      const y = (i / 15) * SIZE + between(random, -8, 8)
      const wide = random() < 0.35
      const [a, b, p] = [between(random, 3, 9), between(random, 1, 4), random() * 6]
      pen.strokeStyle = random() < 0.5 ? dark(between(random, 0.08, 0.26)) : light(between(random, 0.1, 0.3))
      pen.lineWidth = wide ? between(random, 9, 22) : between(random, 1.5, 4)
      for (const dy of [-SIZE, 0, SIZE]) {
        pen.beginPath()
        for (let x = -8; x <= SIZE + 8; x += 8) pen.lineTo(x, y + dy + a * Math.sin((x / SIZE) * Math.PI * 2 + p) + b * Math.sin((x / SIZE) * Math.PI * 6 + p * 2))
        pen.stroke()
      }
    }
    // A few shells, pressed flat.
    for (let i = 0; i < 4; i++) {
      const [x, y, r] = [random() * SIZE, random() * SIZE, between(random, 9, 17)]
      around(pen, x, y, () => {
        pen.rotate(i * 2)
        pen.strokeStyle = light(0.5)
        pen.lineWidth = 2.4
        pen.lineCap = 'round'
        pen.beginPath()
        for (let t = 0; t < 15; t += 0.3) pen.lineTo(Math.cos(t) * r * (t / 15), Math.sin(t) * r * (t / 15))
        pen.stroke()
      })
    }
  },
  granite(pen, random) {
    for (let i = 0; i < 620; i++) {
      const [x, y, r] = [random() * SIZE, random() * SIZE, between(random, 1.5, 6.5)]
      pen.fillStyle = pick(random, [dark(0.42), dark(0.2), light(0.4), light(0.2), 'rgb(222 120 100 / 0.32)'])
      const turn = random() * 6
      const corners = 3 + Math.floor(random() * 3)
      around(pen, x, y, () => {
        pen.rotate(turn)
        pen.beginPath()
        for (let k = 0; k < corners; k++) pen.lineTo(Math.cos((k / corners) * 6.283) * r, Math.sin((k / corners) * 6.283) * r * 0.75)
        pen.fill()
      })
    }
  },
  gneiss(pen, random) {
    for (let i = 0; i < 20; i++) {
      const y = (i / 20) * SIZE
      const [a, p, q] = [between(random, 12, 26), random() * 6, between(random, 6, 14)]
      pen.strokeStyle = i % 3 === 0 ? light(0.24) : dark(between(random, 0.12, 0.34))
      pen.lineWidth = between(random, 3, 15)
      for (const dy of [-SIZE, 0, SIZE]) {
        pen.beginPath()
        for (let x = -8; x <= SIZE + 8; x += 8) pen.lineTo(x, y + dy + a * Math.sin((x / SIZE) * Math.PI * 4 + p) + q * Math.sin((x / SIZE) * Math.PI * 8 + p * 1.7))
        pen.stroke()
      }
    }
  },
  facets: (pen, random) => facets(pen, random, 11, 11, 0.34),
  deep(pen, random) {
    facets(pen, random, 6, 6, 0.24)
    for (let i = 0; i < 90; i++) {
      const [x, y, r] = [random() * SIZE, random() * SIZE, 1 + random() * 2.4]
      pen.fillStyle = light(0.3)
      around(pen, x, y, () => pebble(pen, seeded(i), r))
    }
  },
  liquid(pen, random) {
    pen.lineCap = 'round'
    for (let i = 0; i < 46; i++) {
      const [x, y, length, bend, width] = [random() * SIZE, random() * SIZE, between(random, 70, 260), between(random, -26, 26), between(random, 2, 15)]
      pen.strokeStyle = random() < 0.55 ? `rgb(255 244 190 / ${between(random, 0.2, 0.6)})` : `rgb(226 74 8 / ${between(random, 0.14, 0.4)})`
      pen.lineWidth = width
      around(pen, x, y, () => {
        pen.beginPath()
        pen.moveTo(0, 0)
        pen.bezierCurveTo(length * 0.3, bend, length * 0.7, -bend, length, 0)
        pen.stroke()
      })
    }
  },
  crystal: (pen, random) => facets(pen, random, 9, 4, 0.3, 'rgb(222 160 60 / '),
}

/** Broken glass: a grid with its corners pushed about, each half-square catching the light differently. */
function facets(pen: Pen, random: Random, columns: number, rows: number, most: number, shade = 'rgb(10 14 20 / ') {
  const spots = Array.from({ length: columns * rows }, () => [between(random, -0.42, 0.42), between(random, -0.42, 0.42)])
  const at = (c: number, r: number): [number, number] => {
    const [dx, dy] = spots[((r + rows) % rows) * columns + ((c + columns) % columns)]
    return [((c + dx) * SIZE) / columns, ((r + dy) * SIZE) / rows]
  }
  const tones = Array.from({ length: columns * rows * 2 }, () => random())
  for (let r = -1; r <= rows; r++)
    for (let c = -1; c <= columns; c++) {
      const cell = ((r + rows) % rows) * columns + ((c + columns) % columns)
      const corners = [at(c, r), at(c + 1, r), at(c + 1, r + 1), at(c, r + 1)]
      const halves = cell % 2 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]]
      halves.forEach((half, i) => {
        const tone = tones[cell * 2 + i]
        pen.beginPath()
        for (const k of half) pen.lineTo(corners[k][0], corners[k][1])
        pen.closePath()
        pen.fillStyle = tone < 0.5 ? `${shade}${(most * (1 - tone * 2)).toFixed(3)})` : light(most * (tone * 2 - 1) * 0.9)
        pen.fill()
        pen.strokeStyle = light(0.13)
        pen.lineWidth = 1.2
        pen.stroke()
      })
    }
}

const made = new Map<Grain, HTMLCanvasElement>()

export function tile(grain: Exclude<Grain, 'sea'>) {
  let canvas = made.get(grain)
  if (!canvas) {
    canvas = document.createElement('canvas')
    canvas.width = canvas.height = SIZE
    makers[grain](canvas.getContext('2d')!, seeded(`rock ${grain}`))
    made.set(grain, canvas)
  }
  return canvas
}
