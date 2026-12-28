import { between, pick, seeded, type Random } from './kit/maths.ts'
import { bush, grass, tree } from './kit/plants.ts'
import { paintCloud, paintRange } from './kit/scenery.ts'

/**
 * Hills, clouds, a garden and a house: the place where you start, or where you come out if there is land.
 * Each picture is painted once and copied after that. The ground is at 0 and up is negative.
 */
type Pen = CanvasRenderingContext2D

interface Picture {
  image: HTMLCanvasElement
  /** Where its left edge and its top go, and its size, in the scene's own units. */
  x: number
  y: number
  w: number
  h: number
}

const FINE = 2.4
function paint(x: number, y: number, w: number, h: number, draw: (pen: Pen, random: Random) => void, seed = 1): Picture {
  const image = document.createElement('canvas')
  image.width = Math.ceil(w * FINE)
  image.height = Math.ceil(h * FINE)
  const pen = image.getContext('2d')!
  pen.setTransform(FINE, 0, 0, FINE, -x * FINE, -y * FINE)
  draw(pen, seeded(seed))
  return { image, x, y, w, h }
}

const put = (pen: Pen, { image, x, y, w, h }: Picture) => pen.drawImage(image, x, y, w, h)

/** A brick house with a tiled roof and somebody at home. */
function house(pen: Pen, random: Random) {
  const box = (colour: string, x: number, y: number, w: number, h: number) => {
    pen.fillStyle = colour
    pen.fillRect(x, y, w, h)
  }
  // Chimney
  box('#8c4632', 20, -112, 13, 30)
  box('#6f3425', 27, -112, 6, 30)
  box('#d8c9b2', 18, -115, 17, 5)
  // Walls, one brick at a time
  box('#a9553d', -47, -63, 94, 65)
  for (let row = 0; row < 16; row++)
    for (let i = -1; i < 12; i++) {
      const x = -47 + i * 8.4 + (row % 2) * 4.2
      const from = Math.max(-47, x)
      const to = Math.min(47, x + 7.7)
      if (to > from) box(pick(random, ['#b9634a', '#b05a42', '#c06d53', '#a9523b']), from, -63 + row * 4.05, to - from, 3.4)
    }
  const side = pen.createLinearGradient(-47, 0, 47, 0)
  side.addColorStop(0, 'rgb(255 220 180 / 0.16)')
  side.addColorStop(0.5, 'rgb(40 10 10 / 0)')
  side.addColorStop(1, 'rgb(40 10 20 / 0.34)')
  pen.fillStyle = side
  pen.fillRect(-47, -63, 94, 65)
  box('#cfc3b0', -48, -3, 96, 5)
  // Door
  box('#e9dfcb', -12, -40, 24, 40)
  box('#2f6b66', -9.5, -37, 19, 37)
  box('#3f8a82', -9.5, -37, 9, 37)
  box('#214f4b', -6.5, -32, 13, 11)
  box('#ffe3a1', -5.5, -31, 11, 9)
  pen.fillStyle = '#f2c14e'
  pen.beginPath()
  pen.arc(6.2, -16, 1.3, 0, 7)
  pen.fill()
  box('#b9ab96', -14, -2, 28, 4)
  // Windows, with shutters and a flower box
  for (const x of [-30, 30]) {
    box('#e9dfcb', x - 10, -48, 20, 23)
    const glass = pen.createLinearGradient(x - 8, -46, x + 8, -28)
    glass.addColorStop(0, '#ffeeb8')
    glass.addColorStop(1, '#f7c469')
    pen.fillStyle = glass
    pen.fillRect(x - 8, -46, 16, 19)
    box('#e9dfcb', x - 0.8, -46, 1.6, 19)
    box('#e9dfcb', x - 8, -37.5, 16, 1.6)
    for (const s of [-1, 1]) {
      box('#2f6b66', x + s * 13 - 3, -48, 6, 23)
      for (let k = 0; k < 6; k++) box('rgb(10 40 40 / 0.35)', x + s * 13 - 2.2, -46 + k * 3.6, 4.4, 1)
    }
    box('#8a5a38', x - 10, -25, 20, 4)
    for (let k = 0; k < 16; k++) {
      pen.fillStyle = pick(random, ['#e8504f', '#f7a83c', '#f6e08a', '#4f8b48', '#4f8b48'])
      pen.beginPath()
      pen.arc(x - 9 + random() * 18, -26 - random() * 3.4, 1.5, 0, 7)
      pen.fill()
    }
  }
  // Roof: rows of tiles between two slopes
  pen.save()
  pen.beginPath()
  pen.moveTo(-60, -58)
  pen.lineTo(-28, -101)
  pen.lineTo(28, -101)
  pen.lineTo(60, -58)
  pen.closePath()
  pen.fillStyle = '#4e2f28'
  pen.fill()
  pen.clip()
  for (let row = 0; row < 10; row++)
    for (let i = -9; i < 10; i++) {
      pen.fillStyle = pick(random, ['#8a4a38', '#7e4233', '#96553f', '#743b2e'])
      pen.beginPath()
      pen.roundRect(i * 7 + (row % 2) * 3.5 - 3.3, -103 + row * 4.7, 6.6, 6.6, [0, 0, 3.2, 3.2])
      pen.fill()
    }
  const slope = pen.createLinearGradient(-60, -100, 60, -58)
  slope.addColorStop(0, 'rgb(255 214 170 / 0.3)')
  slope.addColorStop(0.55, 'rgb(40 10 10 / 0.06)')
  slope.addColorStop(1, 'rgb(30 8 20 / 0.42)')
  pen.fillStyle = slope
  pen.fillRect(-60, -104, 120, 48)
  pen.restore()
  box('#6b3c30', -30, -103.5, 60, 4)
  box('#3c241f', -60, -59, 120, 2.6)
  const under = pen.createLinearGradient(0, -57, 0, -48)
  under.addColorStop(0, 'rgb(30 8 10 / 0.5)')
  under.addColorStop(1, 'rgb(30 8 10 / 0)')
  pen.fillStyle = under
  pen.fillRect(-47, -57, 94, 9)
}

const leaves = ['#2f6136', '#4d8a44', '#8fbd5b'] as const
const lawn = ['#3a7038', '#5a9a45', '#96c65c'] as const

let made: { hills: HTMLCanvasElement[]; clouds: HTMLCanvasElement[]; home: Picture; oak: Picture; small: Picture; turf: Picture } | undefined
function pictures() {
  return (made ??= {
    hills: [
      paintRange(1100, 190, { seed: 32, peaks: 3.6, sharp: 0.42, tall: 0.72, sun: [168, 200, 186], shade: [104, 148, 164], rock: [150, 178, 170], rockShade: [104, 140, 156], bare: 3, haze: [214, 234, 232], far: 0.35, foot: 0.7 }),
      paintRange(1100, 130, { seed: 71, peaks: 3, sharp: 0.22, tall: 0.6, sun: [158, 194, 108], shade: [66, 118, 76], rock: [130, 160, 100], rockShade: [80, 110, 76], bare: 3, haze: [186, 212, 160], far: 0.12, foot: 0.22 }),
    ],
    clouds: [2, 7, 12].map((seed) => paintCloud(420, 180, { seed, shade: [170, 198, 226] })),
    home: paint(-64, -120, 128, 124, house, 5),
    oak: paint(-52, -122, 104, 126, (pen, random) => tree(pen, random, { tall: 116, wide: 92, tones: leaves, stem: 0.3, leaf: 2.7 }), 8),
    small: paint(-24, -34, 48, 38, (pen, random) => bush(pen, random, { tall: 26, wide: 40, tones: leaves }), 3),
    turf: paint(-110, -20, 220, 32, (pen, random) => {
      const soil = pen.createLinearGradient(0, -7, 0, 9)
      soil.addColorStop(0, '#5c9546')
      soil.addColorStop(0.5, '#3f6c35')
      soil.addColorStop(1, 'rgb(61 40 24 / 0)')
      pen.fillStyle = soil
      pen.fillRect(-110, -6, 220, 16)
      for (let i = 0; i < 74; i++) {
        pen.save()
        pen.translate(-112 + (i / 74) * 224 + between(random, -2, 2), between(random, -5, -1))
        grass(pen, random, { tall: between(random, 5, 12), wide: between(random, 6, 11), tones: lawn, blades: 9 })
        pen.restore()
      }
      for (let i = 0; i < 9; i++) {
        pen.fillStyle = pick(random, ['#fff6d8', '#ffd65c', '#f59ab0', '#fff'])
        pen.beginPath()
        pen.arc(between(random, -106, 106), between(random, -13, -8), between(random, 1.2, 1.9), 0, 7)
        pen.fill()
      }
    }, 9),
  })
}

export function drawClouds(pen: Pen, t: number, reach: number) {
  const { clouds } = pictures()
  // The same few clouds come round again, further apart than any screen is wide.
  const wide = 1500
  for (let turn = -Math.ceil(reach / wide); turn <= Math.ceil(reach / wide); turn++)
    for (const [i, x, y, w, pace] of [[0, -330, 268, 210, 5], [1, 110, 372, 270, 3.4], [2, 420, 232, 170, 6]]) {
      const at = turn * wide + ((x + t * pace + wide / 2) % wide) - wide / 2
      if (Math.abs(at) < reach + w) pen.drawImage(clouds[i], at - w / 2, -y - w * 0.2, w, w * 0.43)
    }
}

export function drawSurface(pen: Pen, t: number, reach: number) {
  const { hills, home, oak, small, turf } = pictures()
  for (const [i, height] of [[0, 208], [1, 122]]) {
    // Every other copy is turned over, so the edges always meet.
    const wide = 1240
    for (let n = Math.floor(-reach / wide - 0.5); n <= Math.ceil(reach / wide); n++) {
      pen.save()
      pen.translate((n + 0.5) * wide, 0)
      if (n % 2) pen.scale(-1, 1)
      pen.drawImage(hills[i], -wide / 2 - 0.5, -height + 4, wide + 1, height)
      pen.restore()
    }
  }
  const stand = (picture: Picture, x: number, scale: number, sway = 0) => {
    pen.save()
    pen.translate(x, 0)
    pen.scale(scale, Math.abs(scale))
    if (sway) pen.transform(1, 0, Math.sin(t * 0.8 + x) * sway, 1, 0, 0)
    put(pen, picture)
    pen.restore()
  }
  stand(oak, -262, -0.8, 0.012)
  stand(oak, 152, 1, 0.012)
  stand(oak, 372, 0.7, 0.012)
  // Smoke from the chimney.
  for (let i = 0; i < 6; i++) {
    const age = (t * 0.16 + i / 6) % 1
    pen.fillStyle = `rgb(250 250 250 / ${0.4 * Math.sin(age * Math.PI)})`
    pen.beginPath()
    pen.arc(-126 + age * 34 + Math.sin(t + i * 2) * 3, -116 - age * 64, 3 + age * 9, 0, 7)
    pen.fill()
  }
  stand(home, -152, 1)
  stand(small, -92, 0.8, 0.01)
  stand(small, -214, 1, 0.01)
  stand(small, 236, 1.1, 0.01)
  for (let n = Math.floor(-reach / 220 - 0.5); n <= Math.ceil(reach / 220); n++) {
    pen.save()
    pen.translate((n + 0.5) * 220, 0)
    if (n % 2) pen.scale(-1, 1)
    put(pen, turf)
    pen.restore()
  }
}
