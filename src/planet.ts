import { portion } from './kit/maths.ts'

/** Metres from the surface to the middle. */
export const CORE = 6371000

/** Rock colours are the real ones where the rock has been seen: olivine is green, ringwoodite is blue. */
export type Grain = 'soil' | 'strata' | 'granite' | 'gneiss' | 'facets' | 'deep' | 'liquid' | 'crystal' | 'sea'

export interface Layer {
  name: string
  /** Depth of its lower edge, in metres. */
  to: number
  top: string
  bottom: string
  grain: Grain
  /** How strongly the grain shows. */
  strength: number
}

const deep: Layer[] = [
  { name: 'Upper mantle', to: 410000, top: '#8fae42', bottom: '#4f7a35', grain: 'facets', strength: 1 },
  { name: 'Transition zone', to: 660000, top: '#4a86bb', bottom: '#2a4c9c', grain: 'facets', strength: 1.1 },
  { name: 'Lower mantle', to: 2740000, top: '#7c4a34', bottom: '#d2541c', grain: 'deep', strength: 1 },
  { name: 'Edge of the core', to: 2890000, top: '#d2541c', bottom: '#8c1712', grain: 'deep', strength: 1.3 },
  { name: 'Outer core, liquid iron', to: 5150000, top: '#ff9d14', bottom: '#ffd451', grain: 'liquid', strength: 1 },
  { name: 'Inner core, solid iron', to: CORE + 1, top: '#ffe9a8', bottom: '#fffaf0', grain: 'crystal', strength: 1 },
]

/** A continent, from the grass down. */
export const land: Layer[] = [
  { name: 'Topsoil', to: 0.6, top: '#3d2818', bottom: '#5b3a22', grain: 'soil', strength: 1 },
  { name: 'Clay', to: 9, top: '#94602f', bottom: '#a8703d', grain: 'soil', strength: 0.9 },
  { name: 'Sandstone', to: 70, top: '#c9955a', bottom: '#b67d45', grain: 'strata', strength: 0.9 },
  { name: 'Limestone', to: 450, top: '#dccba4', bottom: '#c2ab80', grain: 'strata', strength: 1 },
  { name: 'Shale', to: 1700, top: '#7c6d63', bottom: '#64574f', grain: 'strata', strength: 1.1 },
  { name: 'Red sandstone', to: 3100, top: '#b2603f', bottom: '#96472c', grain: 'strata', strength: 1 },
  { name: 'Granite', to: 15000, top: '#c0a69d', bottom: '#8c7876', grain: 'granite', strength: 1 },
  { name: 'Gneiss', to: 35000, top: '#6f636b', bottom: '#463e4a', grain: 'gneiss', strength: 1 },
  ...deep,
]

/** The bottom of an ocean, where the crust is thin and young. */
export const ocean: Layer[] = [
  { name: 'Sea', to: 4200, top: '#5fc9d6', bottom: '#04182f', grain: 'sea', strength: 1 },
  { name: 'Sea mud', to: 4800, top: '#a3937a', bottom: '#8a7a63', grain: 'strata', strength: 0.8 },
  { name: 'Ocean crust', to: 11000, top: '#4d5659', bottom: '#2f3639', grain: 'granite', strength: 0.7 },
  ...deep,
]

/**
 * The picture can't be to scale: a worm and a planet don't fit in one drawing. Near the surface it is
 * stretched, so each step down covers more ground than the last, and further in it evens out.
 */
const stretch = (fine: number, broad: number) => (depth: number) => fine * Math.log(1 + depth / 4) + broad * (depth / CORE)
export const down = stretch(620, 5000)
export const up = stretch(250, 3300)
export const MIDDLE = down(CORE)
export const END = MIDDLE + up(CORE)

function inverse(place: (depth: number) => number) {
  return (y: number) => {
    let low = 0
    let high = CORE
    for (let i = 0; i < 44; i++) {
      const half = (low + high) / 2
      if (place(half) < y) low = half
      else high = half
    }
    return (low + high) / 2
  }
}
const downAt = inverse(down)
const upAt = inverse(up)

/** Depth below the nearer surface at a point along the way. */
export const depthAt = (y: number) => (y <= MIDDLE ? downAt(Math.max(0, y)) : upAt(Math.max(0, END - y)))

/** Straight lines between known values, from the standard model of the Earth's interior. Depth in km. */
function table(points: Array<[number, number]>) {
  return (depth: number) => {
    const km = depth / 1000
    const i = Math.max(
      1,
      points.findIndex(([at]) => at >= km),
    )
    const [from, a] = points[i - 1]
    const [to, b] = points[i]
    return a + (b - a) * portion(km, from, to)
  }
}

const rockHeat = table([[0, 18], [4, 66], [12.262, 180], [35, 550], [100, 1300], [410, 1500], [660, 1650], [2000, 2250], [2740, 2700], [2890, 3900], [5150, 5400], [6371.1, 5600]])
/** Billions of pascals. */
const rockSqueeze = table([[0, 0.0001], [1, 0.026], [12.262, 0.33], [35, 1], [220, 7.1], [410, 13.7], [660, 23.5], [1500, 58], [2000, 80], [2890, 136], [4000, 235], [5150, 329], [6371.1, 364]])
/** Metres per second squared. */
export const pull = table([[0, 9.82], [410, 9.97], [660, 10.01], [2000, 9.97], [2890, 10.68], [3500, 9.1], [4200, 7.1], [5150, 4.4], [6371.1, 0]])

/** Degrees Celsius. The sea is cold all the way down, and the thin crust under it warms quickly. */
export function heat(depth: number, underSea: boolean) {
  if (!underSea || depth > 11000) return rockHeat(depth)
  return depth < 4200 ? 3 + 17 * Math.exp(-depth / 350) : 3 + (depth - 4200) * 0.024
}

/** Pressure compared with the air at the surface. Water weighs about a third as much as rock. */
export function squeeze(depth: number, underSea: boolean) {
  if (!underSea || depth > 11000) return Math.max(1, rockSqueeze(depth) * 9869.2)
  return 1 + Math.min(depth, 4200) / 10.06 + Math.max(0, depth - 4200) * 0.33
}
