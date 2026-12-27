import { cities as lines } from './cities.ts'
import { land, POINTS } from './land.ts'

const RAD = Math.PI / 180

export interface Place {
  id: string
  name: string
  code: string
  /** Degrees. */
  lat: number
  lng: number
  /** Said instead of the country, for islands far from the country that owns them. */
  where?: string
}

/** Small places on lonely islands, which most lists of cities leave out. They matter here: most of the far side is sea. */
const islands: Place[] = (
  [
    ['Hanga Roa', 'CL', -27.15, -109.43, 'Easter Island'],
    ['Adamstown', 'PN', -25.07, -130.1, 'the Pitcairn Islands'],
    ['Edinburgh of the Seven Seas', 'SH', -37.07, -12.31, 'Tristan da Cunha'],
    ['Jamestown', 'SH', -15.92, -5.72, 'Saint Helena'],
    ['Georgetown', 'SH', -7.93, -14.42, 'Ascension Island'],
    ['Stanley', 'FK', -51.7, -57.85, 'the Falkland Islands'],
    ['Grytviken', 'GS', -54.28, -36.51, 'South Georgia'],
    ['Port-aux-Français', 'TF', -49.35, 70.22, 'the Kerguelen Islands'],
    ['Flying Fish Cove', 'CX', -10.43, 105.67, 'Christmas Island'],
    ['West Island', 'CC', -12.19, 96.83, 'the Cocos Islands'],
    ['Port Mathurin', 'MU', -19.68, 63.42, 'Rodrigues'],
    ['Waitangi', 'NZ', -43.95, -176.56, 'the Chatham Islands'],
    ['Rikitea', 'PF', -23.12, -134.97, 'the Gambier Islands'],
    ['Taiohae', 'PF', -8.91, -140.1, 'the Marquesas Islands'],
    ['Mataura', 'PF', -23.35, -149.48, 'the Austral Islands'],
    ['Kingston', 'NF', -29.06, 167.96, 'Norfolk Island'],
    ['San Juan Bautista', 'CL', -33.64, -78.83, 'Robinson Crusoe Island'],
    ['London', 'KI', 1.98, -157.47, 'Christmas Island, Kiribati'],
    ['Vila dos Remédios', 'BR', -3.84, -32.41, 'Fernando de Noronha'],
    ['Longyearbyen', 'SJ', 78.22, 15.64, 'Svalbard'],
  ] as const
).map(([name, code, lat, lng, where]) => ({ id: `${name} ${code}`, name, code, lat, lng, where }))

const read = (line: string): Place & { zone: string } => {
  const [name, code, lat, lng, zone] = line.split('|')
  return { id: `${name} ${code} ${lat}`, name, code, lat: Number(lat), lng: Number(lng), zone }
}

export const cities = lines.split('\n').map(read)

let towns: Promise<Place[]> | undefined
/** Every town, largest first. Fetched while the first metres are being dug. */
export const allPlaces = () => (towns ??= import('./atlas.ts').then(({ towns: rest }) => [...cities, ...rest.split('\n').map(read)]))

const names = 'DisplayNames' in Intl ? new Intl.DisplayNames(['en-GB'], { type: 'region' }) : null
export const country = (code: string) => names?.of(code) ?? code

/** A guess from the clock. Kathmandu, if the clock gives nothing away. */
export function guessHome(): Place {
  const mine = Intl.DateTimeFormat().resolvedOptions().timeZone.split('/').pop()!.replace(/_/g, ' ')
  return cities.find((city) => city.name === (mine === 'Calcutta' ? 'Kolkata' : mine === 'Katmandu' ? 'Kathmandu' : mine)) ?? cities.find((city) => city.name === 'Kathmandu')!
}

function kilometres(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const half = (x: number) => Math.sin((x * RAD) / 2) ** 2
  const h = half(b.lat - a.lat) + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * half(b.lng - a.lng)
  return 12742 * Math.asin(Math.sqrt(h))
}

function isLand(lat: number, lng: number) {
  const bits = atob(land)
  const golden = Math.PI * (3 - Math.sqrt(5))
  const [x, y, z] = [Math.cos(lat * RAD) * Math.cos(lng * RAD), Math.cos(lat * RAD) * Math.sin(lng * RAD), Math.sin(lat * RAD)]
  let best = -1
  let at = 0
  for (let i = 0; i < POINTS; i++) {
    const up = 1 - (2 * (i + 0.5)) / POINTS
    if (Math.abs(up - z) > 0.03) continue
    const r = Math.sqrt(1 - up * up)
    const near = r * Math.cos(i * golden) * x + r * Math.sin(i * golden) * y + up * z
    if (near > best) {
      best = near
      at = i
    }
  }
  return Boolean(bits.charCodeAt(at >> 3) & (1 << (at & 7)))
}

function sea(lat: number, lng: number) {
  if (lat > 66) return 'the Arctic Ocean'
  if (lat < -58) return 'the Southern Ocean'
  if (lng > 20 && lng < (lat < -8 ? 147 : 100) && lat < 30) return 'the Indian Ocean'
  const half = lat > 0 ? 'North' : 'South'
  const atlantic = lat > 0 ? lng > -98 && lng < 45 && !(lat < 15 && lng < -78) : lng > -68 && lng <= 20
  return `the ${half} ${atlantic ? 'Atlantic' : 'Pacific'}`
}

export interface Exit {
  lat: number
  lng: number
  dry: boolean
  /** Where you come up, in words that follow "in". */
  name: string
}

export function otherSide(place: Place): Exit {
  const lat = -place.lat
  const lng = place.lng > 0 ? place.lng - 180 : place.lng + 180
  const dry = isLand(lat, lng)
  return { lat, lng, dry, name: dry ? 'dry land' : sea(lat, lng) }
}

export async function nearestTown(spot: { lat: number; lng: number }): Promise<{ town: Place; away: number }> {
  const all = [...(await allPlaces().catch(() => cities as Place[])), ...islands]
  let town = all[0]
  let away = Infinity
  for (const one of all) {
    const far = kilometres(spot, one)
    if (far < away) {
      town = one
      away = far
    }
  }
  return { town, away }
}

export const compass = ({ lat, lng }: { lat: number; lng: number }) =>
  `${Math.abs(lat).toFixed(1)}° ${lat < 0 ? 'south' : 'north'}, ${Math.abs(lng).toFixed(1)}° ${lng < 0 ? 'west' : 'east'}`

export const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
