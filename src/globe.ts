import { clamp, lerp, portion, smooth } from './kit/maths.ts'
import { noise, type Rgb } from './kit/scenery.ts'
import { land as bits, POINTS } from './land.ts'
import { CORE, land as layers } from './planet.ts'

const RAD = Math.PI / 180
/** A slice is cut out of the planet, open this far to each side of the tunnel. */
const OPEN = 50 * RAD
const SPREAD = Math.sin(OPEN)

type Vector = readonly [number, number, number]

/** How much land there is around each spot of a map with one square to a degree. */
let map: Float32Array | undefined
function landMap() {
  if (map) return map
  const raw = atob(bits)
  const golden = Math.PI * (3 - Math.sqrt(5))
  const near = 2.1
  const sum = new Float32Array(360 * 180)
  const weight = new Float32Array(360 * 180)
  // Every point of the spiral colours the squares around it, less the further off they are.
  for (let i = 0; i < POINTS; i++) {
    const z = 1 - (2 * (i + 0.5)) / POINTS
    const lat = Math.asin(z) / RAD + 89.5
    const lng = (((i * golden) / RAD + 179.5) % 360 + 360) % 360
    const dry = raw.charCodeAt(i >> 3) & (1 << (i & 7)) ? 1 : 0
    for (let y = Math.max(0, Math.ceil(lat - near)); y <= Math.min(179, lat + near); y++) {
      const narrow = Math.max(0.012, Math.cos((y - 89.5) * RAD))
      const span = Math.min(180, near / narrow)
      for (let x = Math.ceil(lng - span); x <= lng + span; x++) {
        const far = (((x - lng) * narrow) ** 2 + (y - lat) ** 2) / (near * near)
        if (far >= 1) continue
        const at = y * 360 + ((x + 360) % 360)
        sum[at] += (1 - far) ** 2 * dry
        weight[at] += (1 - far) ** 2
      }
    }
  }
  map = sum.map((value, i) => value / Math.max(weight[i], 1e-6))
  return map
}

const hex = (colour: string): Rgb => [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16)) as unknown as Rgb

/** The colour of the rock at every depth, in 1,200 steps from the middle out. */
const STEPS = 1200
function rock() {
  const table = new Float32Array((STEPS + 1) * 3)
  for (let i = 0; i <= STEPS; i++) {
    const depth = CORE * (1 - i / STEPS)
    const at = Math.max(0, layers.findIndex((layer) => depth <= layer.to))
    const { to, top, bottom } = layers[at]
    const from = at ? layers[at - 1].to : 0
    const [a, b] = depth < 35000 ? [hex('#d8b48c'), hex('#a98468')] : [hex(top), hex(bottom)]
    for (let k = 0; k < 3; k++) table[i * 3 + k] = lerp(a[k], b[k], portion(depth, from, to))
  }
  return table
}

export interface Globe {
  picture: HTMLCanvasElement
  /** The planet's radius as a share of the picture's width. */
  radius: number
  /** Paints whatever isn't painted yet. */
  finish: () => void
  stop: () => void
}

/** Paints the Earth with home at the top and a slice cut out down to the middle, a little at a time so that nothing stutters. */
export function paintGlobe(size: number, home: { lat: number; lng: number }): Globe {
  const picture = document.createElement('canvas')
  picture.width = picture.height = size
  const pen = picture.getContext('2d')!
  const R = size * 0.485
  const mask = landMap()
  const colours = rock()
  const [soft, rough, sky] = [noise(4), noise(9), noise(21)]

  const [lat, lng] = [home.lat * RAD, home.lng * RAD]
  const up: Vector = [Math.cos(lat) * Math.cos(lng), Math.cos(lat) * Math.sin(lng), Math.sin(lat)]
  const east: Vector = [-Math.sin(lng), Math.cos(lng), 0]
  const north: Vector = [up[1] * east[2] - up[2] * east[1], up[2] * east[0] - up[0] * east[2], up[0] * east[1] - up[1] * east[0]]
  const dry = (x: number, y: number, z: number) => {
    const u = Math.atan2(y, x) / RAD + 179.5
    const v = clamp(Math.asin(clamp(z, -1, 1)) / RAD + 89.5, 0, 178.99)
    const [ix, iy] = [Math.floor(u), Math.floor(v)]
    const [fx, fy] = [u - ix, v - iy]
    const at = (dx: number, dy: number) => mask[(iy + dy) * 360 + ((ix + dx + 360) % 360)]
    return lerp(lerp(at(0, 0), at(1, 0), fx), lerp(at(0, 1), at(1, 1), fx), fy)
  }
  /** The two directions across the picture, once the planet is spun by some angle about the tunnel. */
  const facing = (spin: number): [Vector, Vector] => {
    const mix = (a: number, b: number): Vector => [0, 1, 2].map((i) => east[i] * a + north[i] * b) as unknown as Vector
    return [mix(Math.cos(spin), Math.sin(spin)), mix(Math.sin(spin), -Math.cos(spin))]
  }
  // Spun so that both sides show a fair amount of land.
  let turn = 0
  let most = -1
  for (let i = 0; i < 18; i++) {
    const [right, front] = facing((i / 18) * Math.PI * 2)
    const sides = [-1, 1].map((side) => {
      let sum = 0
      for (let k = 0; k < 60; k++) {
        const a = OPEN + 0.1 + ((k % 6) / 6) * 0.6
        const v = (Math.floor(k / 6) / 10) * 1.6 - 0.8
        const r = Math.sqrt(1 - v * v)
        sum += dry(...([0, 1, 2].map((j) => right[j] * side * Math.sin(a) * r + up[j] * v + front[j] * Math.cos(a) * r) as [number, number, number]))
      }
      return sum / 60
    })
    const score = Math.min(...sides, 0.6) + 0.2 * Math.max(...sides)
    if (score > most) {
      most = score
      turn = (i / 18) * Math.PI * 2
    }
  }
  const [right, front] = facing(turn)

  const line = pen.createImageData(size, 1)
  const { data } = line
  const colour = [0, 0, 0]

  function outside(X: number, Y: number, Z: number) {
    const [x, y, z] = [0, 1, 2].map((i) => right[i] * X - up[i] * Y + front[i] * Z)
    const ragged = (soft(x * 8 + z * 3, y * 8 + 7) + soft(z * 8 + 31, x * 5 - y * 6)) * 0.13 + (rough(x * 24, y * 24 + z * 9) + rough(z * 24 + 50, y * 21 - x * 9)) * 0.09
    const shore = dry(x, y, z) + ragged - 0.5
    const high = Math.abs(z)
    const lit = clamp(-0.5 * X - 0.46 * Y + 0.73 * Z)
    const day = 0.3 + 0.85 * lit
    if (shore > 0) {
      // Green near the equator, sand in the dry belts, dark forest, then snow.
      const sand = smooth(portion(Math.abs(high - 0.4), 0.17, 0.02)) * clamp(0.75 + ragged * 2)
      const snow = smooth(portion(high + ragged * 0.12, 0.86, 0.95))
      const wood = [lerp(82, 60, high), lerp(134, 108, high), lerp(70, 66, high)]
      const dunes = [214, 184, 124]
      for (let k = 0; k < 3; k++) colour[k] = lerp(lerp(wood[k], dunes[k], sand), 240, snow) * (1 + ragged * 0.5) * day
    } else {
      const shallow = smooth(portion(shore, -0.42, 0))
      const deep = [16, 62, 124]
      const pale = [62, 154, 182]
      const shine = lit ** 14 * 70
      for (let k = 0; k < 3; k++) colour[k] = lerp(deep[k], pale[k], shallow * 0.75) * day + shine
    }
    // Clouds, bent round on themselves the way weather is.
    const curl = sky(x * 2.1 + 5, y * 2.1 + z * 2.6) * 0.9
    const cloud = sky(x * 4.6 + curl, z * 4.6 + y * 2 + curl) * 0.55 + sky(y * 5 - curl + 60, x * 3 - z * 3.4) * 0.55 + rough(x * 13 + z * 5, y * 13 + curl * 3) * 0.32
    const white = smooth(portion(cloud, 0.14, 0.7)) * 0.86
    const air = (1 - Z) ** 3 * 0.75
    for (let k = 0; k < 3; k++) colour[k] = lerp(lerp(colour[k], 250 * (0.42 + 0.62 * lit), white), [150, 205, 245][k], air)
  }

  function inside(X: number, Y: number) {
    const side = X < 0 ? -1 : 1
    const wide = Math.abs(X) / SPREAD
    const plain = Math.hypot(wide, Y)
    const swirl = soft(wide * side * 5 + 40, Y * 5)
    const r = plain + (plain < 0.985 ? swirl * 0.005 + rough(wide * side * 16, Y * 16 + 9) * 0.0022 : 0)
    const at = clamp(r, 0, 1) * STEPS
    const i = Math.min(STEPS - 1, Math.floor(at))
    const depth = 1 - r
    // Grain: broken rock above, slow curls lower down, and long streaks round the liquid iron.
    let grain: number
    if (r > 0.547) grain = soft(wide * side * 13 + swirl * 1.6, Y * 13 + swirl * 1.6) * 0.17 + rough(wide * side * 46, Y * 46) * 0.13
    else if (r > 0.1917) grain = soft(Math.atan2(Y, wide) * 5 + side * 20 + swirl, r * 34 + swirl * 1.4) * 0.17
    else grain = rough(wide * side * 20, Y * 20) * 0.06
    // The iron lights the rock around it. The left face is turned away from the sun.
    const glow = smooth(portion(r, 1, 0.5))
    const face = side < 0 ? 0.72 : 1
    const fold = 1 - 0.3 * portion(wide, 0.09, 0) * portion(r, 0.35, 0.6)
    const light = lerp(face * fold, 1, glow * 0.8) * (1 + grain)
    for (let k = 0; k < 3; k++) colour[k] = (lerp(colours[i * 3 + k], colours[(i + 1) * 3 + k], at - i) + (depth < 0.45 ? glow * [60, 14, 0][k] : 0)) * light
    // A fine bright edge where the slice was cut.
    if (r > 1 - 1.6 / R) for (let k = 0; k < 3; k++) colour[k] = lerp(colour[k], 255, 0.35)
  }

  let row = 0
  let timer = 0
  function paint(until: number) {
    while (row < size && performance.now() < until) {
      const Y = (row + 0.5 - size / 2) / R
      data.fill(0)
      for (let px = 0; px < size; px++) {
        const X = (px + 0.5 - size / 2) / R
        const far = X * X + Y * Y
        const cover = clamp((1 - Math.sqrt(far)) * R + 0.5)
        if (!cover) continue
        const Z = Math.sqrt(Math.max(0, 1 - far))
        // Positive inside the slice, in pixels from its edge.
        const cut = (OPEN - Math.atan2(Math.abs(X), Z)) * R * Math.max(0.12, Math.sqrt(1 - Y * Y)) + 0.5
        if (cut <= 0) outside(X, Y, Z)
        else if (cut >= 1) inside(X, Y)
        else {
          inside(X, Y)
          const kept = [...colour]
          outside(X, Y, Z)
          for (let k = 0; k < 3; k++) colour[k] = lerp(colour[k], kept[k], cut)
        }
        for (let k = 0; k < 3; k++) data[px * 4 + k] = colour[k]
        data[px * 4 + 3] = cover * 255
      }
      pen.putImageData(line, 0, row++)
    }
  }
  const more = () => {
    paint(performance.now() + 7)
    if (row < size) timer = setTimeout(more, 12) as unknown as number
  }
  timer = setTimeout(more, 600) as unknown as number
  return {
    picture,
    radius: 0.485,
    finish() {
      clearTimeout(timer)
      paint(Infinity)
    },
    stop: () => clearTimeout(timer),
  }
}
