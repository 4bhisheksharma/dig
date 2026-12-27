/** Small pictures set into the walls. Each is drawn around 0,0 and is roughly 130 units wide. `t` is seconds. */

type Pen = CanvasRenderingContext2D
type Draw = (pen: Pen, t: number) => void

const TAU = Math.PI * 2

function fill(pen: Pen, colour: string, path: string | Path2D) {
  pen.fillStyle = colour
  pen.fill(typeof path === 'string' ? shape(path) : path)
}

function line(pen: Pen, colour: string, width: number, path: string | Path2D) {
  pen.strokeStyle = colour
  pen.lineWidth = width
  pen.lineCap = 'round'
  pen.lineJoin = 'round'
  pen.stroke(typeof path === 'string' ? shape(path) : path)
}

const shapes = new Map<string, Path2D>()
function shape(path: string) {
  let made = shapes.get(path)
  if (!made) shapes.set(path, (made = new Path2D(path)))
  return made
}

function dot(pen: Pen, colour: string, x: number, y: number, r: number, squash = 1) {
  pen.fillStyle = colour
  pen.beginPath()
  pen.ellipse(x, y, r, r * squash, 0, 0, TAU)
  pen.fill()
}

const worm: Draw = (pen, t) => {
  fill(pen, '#2a190e', 'M-62 8C-60-16-30-22 0-18s60-6 62 12-24 26-58 24S-64 26-62 8Z')
  for (const [width, colour] of [
    [15, '#c9705f'],
    [9, '#ec9c86'],
  ] as const) {
    pen.beginPath()
    for (let i = 0; i <= 24; i++) {
      const x = -44 + i * 3.6
      pen.lineTo(x, Math.sin(i * 0.5 + t * 2.2) * 7 + 1)
    }
    line2(pen, colour, width)
  }
  dot(pen, '#f6bba6', 2, Math.sin(6.4 + t * 2.2) * 7 + 1, 8)
}
function line2(pen: Pen, colour: string, width: number) {
  pen.strokeStyle = colour
  pen.lineWidth = width
  pen.lineCap = 'round'
  pen.lineJoin = 'round'
  pen.stroke()
}

const ants: Draw = (pen, t) => {
  line(pen, '#3c2412', 13, 'M0-120V-50L-34-18M0-50 36-22M-34-18-20 30M36-22 26 34')
  for (const [x, y, r] of [
    [-38, -14, 27],
    [38, -18, 25],
    [-20, 34, 25],
    [28, 38, 28],
  ])
    dot(pen, '#3c2412', x, y, r, 0.66)
  dot(pen, '#d9d2b8', 28, 44, 19, 0.45)
  dot(pen, '#d9d2b8', -38, -8, 17, 0.42)
  for (let i = 0; i < 7; i++) {
    const at = (t * 0.16 + i / 7) % 1
    const down = i % 2 === 0
    const [x, y] = down ? [-34 * Math.min(1, at * 2), -60 + at * 90] : [36 * Math.min(1, at * 2), -60 + at * 92]
    dot(pen, '#0f0703', x, y, 3)
    dot(pen, '#0f0703', x + 4.5, y - 1, 2.2)
    if (down) dot(pen, '#8dbb45', x - 1, y - 5, 3.6, 0.6)
  }
}

const roots: Draw = (pen) => {
  line(pen, '#6e4a26', 11, 'M10-150C16-90-6-70 0-30S-18 22-8 62')
  line(pen, '#6e4a26', 7, 'M4-74C34-54 42-26 34 6S52 40 48 62M0-34C-26-22-40-2-38 26S-54 50-52 66M-4 14C12 26 18 40 16 60')
  line(pen, '#8a6236', 3.5, 'M34 0C54 6 60 16 62 32M-38 22C-20 34-20 46-24 60M46 46 58 56M-8 40-20 52M12-60-14-46')
}

const metro: Draw = (pen, t) => {
  pen.save()
  pen.beginPath()
  pen.roundRect(-84, -44, 168, 86, [43, 43, 6, 6])
  pen.fillStyle = '#e6dcc6'
  pen.fill()
  pen.clip()
  pen.fillStyle = '#17212b'
  pen.beginPath()
  pen.roundRect(-76, -36, 152, 90, [36, 36, 0, 0])
  pen.fill()
  const slide = ((t * 60) % 420) - 210
  pen.translate(-slide, 0)
  pen.fillStyle = '#2f7bd1'
  pen.beginPath()
  pen.roundRect(-150, -20, 190, 50, 10)
  pen.fill()
  pen.fillStyle = '#f4c93b'
  pen.fillRect(-150, 14, 190, 6)
  pen.fillStyle = '#fdf3cf'
  for (let i = 0; i < 5; i++) pen.fillRect(-142 + i * 36, -12, 26, 18)
  dot(pen, '#fffbe0', 36, 18, 4)
  pen.restore()
  pen.fillStyle = '#8f8a7c'
  pen.fillRect(-76, 32, 152, 10)
}

const well: Draw = (pen, t) => {
  pen.fillStyle = '#7c4630'
  pen.fillRect(-34, -170, 68, 214)
  pen.fillStyle = '#9c5b3e'
  for (let r = 0; r < 18; r++) for (const side of [-34, 22]) pen.fillRect(side + (r % 2) * 2, -168 + r * 12, 10, 9)
  pen.fillStyle = '#1e120c'
  pen.fillRect(-20, -170, 40, 206)
  const y = -34 + Math.sin(t * 0.7) * 26
  line(pen, '#d7c08c', 2.5, new Path2D(`M-6-170V${y}`))
  fill(pen, '#c9a24a', new Path2D(`M-15 ${y}H3L0 ${y + 17}H-12Z`))
  // Someone with a spade.
  dot(pen, '#e9b68a', 8, 6, 5)
  fill(pen, '#e8e2d0', 'M2 12H14V28H2Z')
  fill(pen, '#33404f', 'M3 28H8V37H3ZM9 28H14V37H9Z')
  line(pen, '#caa46a', 2.4, 'M-6 34 12 14')
  fill(pen, '#f2d14a', 'M1 4A7 6 0 0 1 15 4Z')
}

const lens: Draw = (pen, t) => {
  line(pen, '#5c3b22', 11, 'M34 34 62 62')
  dot(pen, '#cfe9ee', 0, 0, 47)
  pen.save()
  pen.beginPath()
  pen.arc(0, 0, 47, 0, TAU)
  pen.clip()
  pen.beginPath()
  for (let i = 0; i <= 30; i++) pen.lineTo(-36 + i * 2.4, Math.sin(i * 0.32 + t * 3) * 14)
  line2(pen, '#7f8f97', 11)
  pen.beginPath()
  for (let i = 0; i <= 30; i++) pen.lineTo(-36 + i * 2.4, Math.sin(i * 0.32 + t * 3) * 14 - 1)
  line2(pen, '#f4fbfc', 6)
  pen.restore()
  pen.beginPath()
  pen.arc(0, 0, 47, 0, TAU)
  line2(pen, '#f0b429', 7)
  line(pen, 'rgb(255 255 255 / 0.8)', 4, 'M-30-16A34 34 0 0 1-10-32')
}

const cave: Draw = (pen, t) => {
  fill(pen, '#1c1613', 'M-84-6C-86-46-48-58-14-54S66-66 82-26 74 50 34 54-6 46-40 54-82 38-84-6Z')
  fill(pen, '#8c7a6b', 'M-60-46-54-8-46-50ZM-30-54-22-18-14-55ZM18-56 25-6 34-58ZM50-54 55-26 62-46ZM-50 54-42 18-32 54ZM40 54 48 26 58 46Z')
  line(pen, '#f0e2c0', 1.6, new Path2D(`M-2-58Q${Math.sin(t) * 4}-20 ${Math.sin(t) * 6} 4`))
  const x = Math.sin(t) * 6
  const beam = pen.createLinearGradient(x, 8, x + 70, 26)
  beam.addColorStop(0, 'rgb(255 240 170 / 0.75)')
  beam.addColorStop(1, 'rgb(255 240 170 / 0)')
  pen.fillStyle = beam
  pen.beginPath()
  pen.moveTo(x + 4, 6)
  pen.lineTo(x + 76, 2)
  pen.lineTo(x + 70, 44)
  pen.fill()
  dot(pen, '#f04f3e', x, 5, 6)
  fill(pen, '#3f8fd9', new Path2D(`M${x - 6} 11H${x + 6}V26H${x - 6}Z`))
  line(pen, '#22304a', 4, new Path2D(`M${x - 3} 26 ${x - 7} 38M${x + 3} 26 ${x + 6} 37M${x - 4} 14 ${x - 1} 0`))
}

const mine: Draw = (pen, t) => {
  fill(pen, '#1d1712', 'M-88-34H88V42H-88Z')
  fill(pen, '#8b5d31', 'M-88-42H88V-32H-88ZM-66-32H-57V42H-66ZM56-32H65V42H56Z')
  line(pen, '#77706a', 3, 'M-88 40H88')
  dot(pen, 'rgb(255 214 110 / 0.35)', 0, -20, 26)
  dot(pen, '#ffe28a', 0, -22, 5)
  const x = Math.sin(t * 0.6) * 22
  pen.save()
  pen.translate(x, 0)
  for (const [gx, gy, r] of [[-16, 6, 8], [-4, 1, 9], [9, 4, 8], [18, 8, 6]]) dot(pen, '#f5bd2f', gx, gy, r)
  dot(pen, '#ffe69a', -7, -2, 3)
  dot(pen, '#ffe69a', 8, 1, 2.4)
  fill(pen, '#6a7480', 'M-28 8H28L21 30H-21Z')
  fill(pen, '#4d5661', 'M-28 8H28L27 13H-27Z')
  dot(pen, '#2b2f35', -13, 33, 6)
  dot(pen, '#2b2f35', 13, 33, 6)
  pen.restore()
}

const everest: Draw = (pen) => {
  fill(pen, '#5d6b7d', 'M-92-96H92L52-34 40-40 6 58-24-22-40-10Z')
  fill(pen, '#7b8b9e', 'M-92-96H12L6 58-24-22-40-10Z')
  fill(pen, '#f6fbff', 'M-22-20-8-12 2-26 14-8 27-4 6 58Z')
  fill(pen, '#d6e3ee', 'M2-26 14-8 27-4 6 58Z')
}

const kola: Draw = (pen, t) => {
  fill(pen, '#1a1513', 'M-6-260H6V44H-6Z')
  fill(pen, '#9aa5ad', 'M-3-260H3V30H-3Z')
  fill(pen, '#c9d1d6', 'M-3-260H-1V30H-3Z')
  pen.save()
  pen.translate(0, 36)
  pen.scale(Math.cos(t * 5), 1)
  fill(pen, '#5b656d', 'M-8-8H8L4 8H-4Z')
  pen.restore()
  // A dinner plate, for size.
  dot(pen, '#fdf8ec', 40, 20, 25, 0.34)
  dot(pen, '#dcd3c0', 40, 20, 16, 0.32)
}

const magma: Draw = (pen, t) => {
  const breathe = 1 + Math.sin(t * 1.6) * 0.04
  pen.save()
  pen.scale(breathe, 2 - breathe)
  fill(pen, '#e2401a', 'M0-92C10-56 40-40 48-6S28 54 0 54-54 30-48-6-10-56 0-92Z')
  fill(pen, '#ff8a1e', 'M2-62C8-36 30-26 35 0S20 42 0 42-40 24-35 0-6-36 2-62Z')
  fill(pen, '#ffd24a', 'M2-24C6-10 18-4 20 10S12 32 0 32-23 22-20 10-2-10 2-24Z')
  pen.restore()
  for (let i = 0; i < 5; i++) {
    const at = (t * 0.35 + i / 5) % 1
    dot(pen, `rgb(255 214 96 / ${1 - at})`, Math.sin(i * 9) * 24, 30 - at * 96, 4 * (1 - at) + 1)
  }
}

const gem = (pen: Pen, x: number, y: number, k: number, turn: number) => {
  pen.save()
  pen.translate(x, y)
  pen.rotate(turn)
  pen.scale(k, k)
  fill(pen, '#bfeefa', 'M-22-12-12-24H12L22-12 0 26Z')
  fill(pen, '#e9fbff', 'M-12-24H12L6-12H-6Z')
  fill(pen, '#8ed4ea', 'M22-12 0 26 6-12Z')
  fill(pen, '#dff7ff', 'M-22-12H-6L0 26Z')
  pen.restore()
}

const diamond: Draw = (pen, t) => {
  gem(pen, -30, 14, 1, -0.4)
  gem(pen, 28, 20, 0.8, 0.5)
  gem(pen, 2, -20, 1.25, 0.06)
  for (const [x, y, p] of [[-6, -44, 0], [40, 4, 2], [-46, 0, 4]]) {
    const k = Math.max(0, Math.sin(t * 2.2 + p)) * 11
    fill(pen, '#fff', new Path2D(`M${x} ${y - k}Q${x} ${y} ${x + k} ${y}Q${x} ${y} ${x} ${y + k}Q${x} ${y} ${x - k} ${y}Q${x} ${y} ${x} ${y - k}Z`))
  }
}

const water: Draw = (pen, t) => {
  fill(pen, '#1d3c8f', 'M-52 44-60-6-34-40-12-8-14 44Z')
  fill(pen, '#3f74dd', 'M-34-40-12-8-14 44-34 44Z')
  fill(pen, '#24489f', 'M-20 46-14-34 12-66 40-28 34 46Z')
  fill(pen, '#5b95f2', 'M12-66 40-28 34 46 12 46Z')
  fill(pen, '#1a3680', 'M30 46 32 2 52-18 66 6 62 46Z')
  const y = Math.sin(t * 1.4) * 4
  fill(pen, '#c8f0ff', new Path2D(`M-2 ${-26 + y}C8 ${-8 + y} 16 ${2 + y} 16 ${13 + y}A18 18 0 0 1-20 ${13 + y}C-20 ${2 + y}-12 ${-8 + y}-2 ${-26 + y}Z`))
  line(pen, '#fff', 3.5, new Path2D(`M-12 ${14 + y}A10 10 0 0 0-3 ${23 + y}`))
}

const quake: Draw = (pen, t) => {
  const shake = Math.sin(t * 34) * 1.6 * Math.max(0, Math.sin(t * 1.3))
  pen.translate(shake, 0)
  line(pen, '#160d0b', 8, 'M-64-34-34-14-42 8-6 2 2 26 26 4 34 20 66 6M-34-14-16-38M2 26-10 50M26 4 38-24')
  line(pen, '#ff8d3a', 2.6, 'M-64-34-34-14-42 8-6 2 2 26 26 4 34 20 66 6')
  for (let i = 0; i < 3; i++) {
    const at = (t * 0.5 + i / 3) % 1
    pen.beginPath()
    pen.arc(0, 4, 12 + at * 70, 0, TAU)
    line2(pen, `rgb(255 224 190 / ${0.6 * (1 - at)})`, 3)
  }
}

const flow: Draw = (pen, t) => {
  for (const side of [-1, 1]) {
    pen.save()
    pen.translate(side * 36, 0)
    pen.scale(side, 1)
    pen.setLineDash([26, 13])
    pen.lineDashOffset = -t * 12
    pen.beginPath()
    pen.ellipse(0, 0, 27, 46, 0, 0, TAU)
    line2(pen, '#ffc48a', 8)
    pen.setLineDash([])
    fill(pen, '#ffc48a', 'M-27-14-41 6H-13Z')
    fill(pen, '#ffc48a', 'M27 14 41-6H13Z')
    pen.restore()
  }
}

const compass: Draw = (pen, t) => {
  dot(pen, '#7a3b0c', 0, 4, 52)
  dot(pen, '#d9902a', 0, 0, 52)
  dot(pen, '#fff8e6', 0, 0, 42)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU
    dot(pen, '#6b4a22', Math.cos(a) * 35, Math.sin(a) * 35, i % 3 ? 1.6 : 3)
  }
  pen.save()
  pen.rotate(Math.sin(t * 1.7) * 0.5 + Math.sin(t * 4.1) * 0.16)
  fill(pen, '#e1382b', 'M0-34 9 0H-9Z')
  fill(pen, '#31516f', 'M0 34 9 0H-9Z')
  pen.restore()
  dot(pen, '#6b4a22', 0, 0, 4)
}

const whale: Draw = (pen, t) => {
  pen.translate(0, Math.sin(t * 0.9) * 6)
  pen.rotate(-0.06 + Math.sin(t * 0.9) * 0.03)
  fill(pen, '#6d8da6', 'M-96-14C-96-40-60-44-30-42 20-40 60-24 88 0 98 8 112-4 124-16 122 4 116 16 104 20 116 26 122 34 120 44 104 36 92 26 84 20 50 32-40 40-72 32-92 26-96 6-96-14Z')
  fill(pen, '#86a6bd', 'M-94-2C-60 12 10 18 84 20 50 32-40 40-72 32-88 27-94 12-94-2Z')
  fill(pen, '#5a7890', 'M-18 20C-14 38-2 48 10 50 12 38 6 26 0 18Z')
  line(pen, '#48647a', 3, 'M-94 6C-78 14-62 15-50 12')
  dot(pen, '#0d1b26', -46, 0, 3.4)
}

const fish: Draw = (pen, t) => {
  for (let i = 0; i < 11; i++) {
    const x = ((i * 37 + t * 22) % 190) - 95
    const y = Math.sin(i * 2.3) * 38 + Math.sin(t * 2 + i) * 4
    pen.save()
    pen.translate(x, y)
    fill(pen, i % 3 ? '#ffd15c' : '#ff8f5a', 'M14 0C8-8-4-8-10 0-4 8 8 8 14 0ZM-9 0-18-7V7Z')
    dot(pen, '#1d2b36', 8, -1.5, 1.5)
    pen.restore()
  }
}

const pictures = { worm, ants, roots, metro, well, lens, cave, mine, everest, kola, magma, diamond, water, quake, flow, compass, whale, fish }
export type Sprite = keyof typeof pictures

export function drawSprite(pen: Pen, name: Sprite, t: number) {
  pen.save()
  pictures[name](pen, t)
  pen.restore()
}

/** The digging machine. It points down, with its tip at 0,0. */
export function drawMachine(pen: Pen, spin: number, busy: number, t: number) {
  const shake = busy * Math.sin(t * 61) * 1.1
  pen.save()
  pen.translate(shake, busy * Math.sin(t * 47) * 0.8)

  // Tracks that grip the walls.
  for (const side of [-1, 1]) {
    pen.save()
    pen.translate(side * 33, -84)
    pen.fillStyle = '#2a2622'
    pen.beginPath()
    pen.roundRect(-7, -34, 14, 62, 7)
    pen.fill()
    pen.fillStyle = '#5a534a'
    for (let i = 0; i < 6; i++) pen.fillRect(-7, -31 + ((i * 10 + spin * 9) % 58), 14, 3.4)
    pen.restore()
  }

  fill(pen, '#e9a911', 'M-28-60V-112A28 26 0 0 1 28-112V-60Z')
  fill(pen, '#ffc72e', 'M-28-60V-112A28 26 0 0 1 8-137V-60Z')
  fill(pen, '#fff0b8', 'M-21-66V-110A20 20 0 0 1-15-124V-66Z')
  fill(pen, '#3a332b', 'M-31-62H31V-50H-31Z')
  dot(pen, '#c9d3d8', 0, -96, 18)
  dot(pen, '#1f3a4d', 0, -96, 14)
  // The driver.
  pen.save()
  pen.beginPath()
  pen.arc(0, -96, 14, 0, TAU)
  pen.clip()
  dot(pen, '#f0b98d', 1, -92, 8)
  fill(pen, '#e2442f', 'M-9-93A10 9 0 0 1 11-93Z')
  fill(pen, '#c53322', 'M-11-94H13V-91H-11Z')
  dot(pen, '#1d120c', -2, -89.500, 1.2)
  dot(pen, '#1d120c', 4, -89.500, 1.2)
  fill(pen, '#2f6fb3', 'M-11-83H13V-76H-11Z')
  pen.restore()
  line(pen, 'rgb(255 255 255 / 0.7)', 2.5, 'M-9-102A11 11 0 0 1-3-106')
  fill(pen, '#d9d2c4', 'M-6-138H6V-148H-6Z')

  // The drill: a cone with threads that slide round it.
  const cone = shape('M-29-50H29L4 0H-4Z')
  pen.save()
  pen.clip(cone)
  const steel = pen.createLinearGradient(-29, 0, 29, 0)
  steel.addColorStop(0, '#66707a')
  steel.addColorStop(0.35, '#e4eaee')
  steel.addColorStop(0.6, '#a4afb8')
  steel.addColorStop(1, '#4b545d')
  pen.fillStyle = steel
  pen.fillRect(-30, -52, 60, 54)
  pen.strokeStyle = 'rgb(28 34 40 / 0.72)'
  pen.lineWidth = 4.5
  for (let i = -3; i < 7; i++) {
    const y = -58 + ((i * 13 + spin * 13) % 117)
    pen.beginPath()
    pen.moveTo(-32, y - 9)
    pen.lineTo(32, y + 7)
    pen.stroke()
  }
  pen.restore()
  pen.restore()
}

/** Grass, a house and a tree: the place where you start, or where you come out if there is land. */
export function drawSurface(pen: Pen, t: number, reach: number) {
  const hills = (y: number, height: number, p: number, colour: string) => {
    pen.fillStyle = colour
    pen.beginPath()
    pen.moveTo(-reach, 6)
    for (let x = -reach; x <= reach; x += 24) pen.lineTo(x, y - height * (0.5 + 0.5 * Math.sin(x * 0.0052 + p)) - height * 0.35 * Math.sin(x * 0.013 + p * 3))
    pen.lineTo(reach, 6)
    pen.fill()
  }
  hills(-44, 96, 1.2, '#8fc3a8')
  hills(-22, 58, 3.4, '#63a578')
  // Left: a brick house. Right: a tree. The middle stays clear for the hole.
  pen.save()
  pen.translate(-152, 0)
  fill(pen, '#b5482f', 'M-46 0V-62H46V0Z')
  fill(pen, '#9c3b25', 'M10 0V-62H46V0Z')
  fill(pen, '#4b2a1a', 'M-62-58 0-104 62-58Z')
  fill(pen, '#6b3d25', 'M-62-58 0-104 14-94-34-58Z')
  fill(pen, '#2c1a12', 'M-10 0V-34H10V0Z')
  fill(pen, '#ffe19a', 'M-36-46H-18V-28H-36ZM20-46H38V-28H20Z')
  line(pen, '#2c1a12', 2, 'M-27-46V-28M-36-37H-18M29-46V-28M20-37H38')
  pen.restore()
  pen.save()
  pen.translate(150, 0)
  fill(pen, '#6b4526', 'M-7 2 -4-54H5L8 2Z')
  const sway = Math.sin(t * 0.8) * 2
  dot(pen, '#3b7d44', -18 + sway, -66, 27)
  dot(pen, '#3b7d44', 22 + sway, -70, 25)
  dot(pen, '#4f9a55', 0 + sway, -90, 31)
  dot(pen, '#6bb56a', -8 + sway, -98, 15)
  pen.restore()
  pen.fillStyle = '#4c9148'
  pen.beginPath()
  pen.moveTo(-reach, 10)
  for (let x = -reach; x <= reach; x += 9) pen.lineTo(x, -7 - ((Math.abs(x * 7) % 5) + (Math.round(x / 9) % 2) * 5))
  pen.lineTo(reach, 10)
  pen.fill()
}
