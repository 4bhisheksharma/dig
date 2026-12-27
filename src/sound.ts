import { bell, degree, flute, madal, minor5, pad, pluck } from './kit/instruments.ts'
import { compose } from './kit/compose.ts'
import { between, portion, seeded } from './kit/maths.ts'
import { everyBeat, hiss, loopNoise, play, setUpSound, tone, whenSoundStarts } from './kit/sound.ts'
import type { Grain } from './planet.ts'
import type { Now } from './scene.ts'

setUpSound({ tail: 2.8, brightness: 0.35 })

/** What the drill sounds like in each kind of ground: the pitch of the grinding, how sharp it is, and how loud. */
const ground: Record<Grain, [freq: number, q: number, gain: number]> = {
  soil: [620, 0.6, 0.3],
  strata: [1150, 0.8, 0.2],
  granite: [2300, 1.4, 0.16],
  gneiss: [1700, 1.6, 0.18],
  facets: [980, 2.2, 0.2],
  deep: [340, 1, 0.4],
  liquid: [210, 0.7, 0.55],
  crystal: [3100, 3, 0.12],
  sea: [420, 0.5, 0.2],
}

export const live: Now = { depth: 0, rising: false, layer: '', grain: 'soil', underSea: false, busy: 0 }

const tune = compose(seeded('down we go'), 16, 0.62, 2, 11)
const root = -24

export const startSound = () =>
  whenSoundStarts((desk) => {
    const { ctx, bed, fx } = desk

    // The engine: a low chug and the sound of rock giving way.
    const engine = ctx.createGain()
    engine.gain.value = 0
    engine.connect(fx)
    const muffle = ctx.createBiquadFilter()
    muffle.type = 'lowpass'
    muffle.frequency.value = 300
    muffle.connect(engine)
    const motors = [46, 69.4, 92.5].map((freq, i) => {
      const osc = ctx.createOscillator()
      osc.type = i ? 'square' : 'sawtooth'
      osc.frequency.value = freq
      const level = ctx.createGain()
      level.gain.value = [0.3, 0.09, 0.06][i]
      osc.connect(level).connect(muffle)
      osc.start()
      return osc
    })
    const chug = ctx.createOscillator()
    chug.type = 'triangle'
    chug.frequency.value = 13
    const chugDepth = ctx.createGain()
    chugDepth.gain.value = 0.34
    const chugged = ctx.createGain()
    chugged.gain.value = 0.7
    chug.connect(chugDepth).connect(chugged.gain)
    chug.start()
    const grit = loopNoise(desk, 'white')
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    const gritLevel = ctx.createGain()
    gritLevel.gain.value = 0
    grit.connect(band).connect(gritLevel).connect(chugged).connect(fx)

    // The weight of everything overhead.
    const rumble = loopNoise(desk, 'brown')
    const low = ctx.createBiquadFilter()
    low.type = 'lowpass'
    low.frequency.value = 95
    const rumbleLevel = ctx.createGain()
    rumbleLevel.gain.value = 0
    rumble.connect(low).connect(rumbleLevel).connect(bed)

    // Music goes through a filter that closes with depth, as if the ground were muffling it.
    const lid = ctx.createBiquadFilter()
    lid.type = 'lowpass'
    lid.frequency.value = 9000
    lid.connect(bed)

    const follow = setInterval(() => {
      const now = ctx.currentTime
      const { busy, grain, depth } = live
      const [freq, q, gain] = ground[grain]
      engine.gain.setTargetAtTime(0.05 + busy * 0.3, now, 0.12)
      muffle.frequency.setTargetAtTime(180 + busy * 520, now, 0.15)
      motors.forEach((osc, i) => osc.frequency.setTargetAtTime([46, 69.4, 92.5][i] * (0.72 + busy * 0.5), now, 0.2))
      chug.frequency.setTargetAtTime(7 + busy * 11, now, 0.2)
      band.frequency.setTargetAtTime(freq * (0.85 + Math.random() * 0.3), now, 0.06)
      band.Q.setTargetAtTime(q, now, 0.2)
      gritLevel.gain.setTargetAtTime(busy * gain * 0.8, now, 0.08)
      const deep = portion(Math.log(1 + depth), 3, 15.6)
      rumbleLevel.gain.setTargetAtTime(deep * 0.5, now, 0.5)
      lid.frequency.setTargetAtTime(9000 * (1 - deep) ** 2 + 820, now, 0.6)
      if (busy > 0.3 && (grain === 'facets' || grain === 'crystal') && Math.random() < 0.2) bell(desk, { freq: between(Math.random, 1500, 3600), gain: 0.022, pan: between(Math.random, -0.6, 0.6), room: 0.7 }, 0.5)
      if ((grain === 'liquid' || grain === 'sea') && Math.random() < 0.3) {
        const at = between(Math.random, 150, grain === 'sea' ? 700 : 330)
        tone(desk, { freq: at, to: at * 2.1, gain: 0.05, attack: 0.01, decay: 0.09, pan: between(Math.random, -0.7, 0.7), room: 0.4 })
      }
    }, 90)

    const stops = [
      everyBeat(desk, () => 0.148, (when, count) => {
        const step = count % 64
        const { busy, rising } = live
        if (busy < 0.12) return
        const shift = root + (rising ? 5 : 0)
        if (step % 8 === 0) pluck(desk, { freq: degree(shift - 12, minor5, [0, 0, 3, 2, 0, 0, 4, 3][step / 8]), when, gain: 0.34, out: lid }, 0.994, 0.3)
        const note = tune[step]
        if (note !== null) {
          const freq = degree(shift, minor5, note + 2)
          tone(desk, { freq, when, gain: 0.105, attack: 0.002, decay: 0.24, room: 0.3, out: lid })
          tone(desk, { freq: freq * 4, when, gain: 0.02, attack: 0.001, decay: 0.05, room: 0.2, out: lid })
        }
        if (step % 8 === 0) madal(desk, 'low', { when, gain: 0.24, out: lid })
        else if (step % 8 === 4) madal(desk, 'slap', { when, gain: 0.16, out: lid })
        else if (step % 16 === 6 || step % 16 === 11 || step % 16 === 14) madal(desk, 'high', { when, gain: 0.14, out: lid })
      }),
      everyBeat(
        desk,
        () => 9,
        (when, count) => pad(desk, [[0, 7, 12], [-4, 3, 8], [-2, 5, 10]][count % 3].map((step) => 440 * 2 ** ((root + step) / 12)), { when, gain: 0.05, length: 11, dark: 480, room: 0.4, out: lid }),
        1,
      ),
      // Birds, while the sky is near.
      everyBeat(desk, () => between(Math.random, 0.7, 2.2), (when) => {
        if (live.depth > 3) return
        const freq = between(Math.random, 2300, 3700)
        const pan = between(Math.random, -0.8, 0.8)
        for (let i = 0; i < 3; i++) tone(desk, { freq: freq * (1 + i * 0.05), to: freq * 1.25, when: when + i * 0.12, attack: 0.01, decay: 0.07, gain: 0.02, pan, room: 0.5, out: bed })
      }),
    ]
    return () => {
      clearInterval(follow)
      stops.forEach((stop) => stop())
      for (const node of [...motors, chug, grit, rumble]) node.stop()
      for (const node of [engine, chugged, rumbleLevel, lid]) node.disconnect()
    }
  })

export const found = (order: number) =>
  play((desk) => {
    ;[0, 2, 4].forEach((step, i) => bell(desk, { freq: degree(-9, minor5, step + (order % 3)), gain: 0.1, room: 0.5, when: desk.ctx.currentTime + i * 0.07 }, 1.1))
  })

export const turnOver = () =>
  play((desk) => {
    const now = desk.ctx.currentTime
    ;[0, 7, 12, 19, 24].forEach((step, i) => tone(desk, { freq: 110 * 2 ** (step / 12), gain: 0.12, attack: 0.5, decay: 3.2, when: now + i * 0.12, room: 0.9 }))
    hiss(desk, { colour: 'pink', freq: 300, to: 2600, attack: 0.8, decay: 1.4, gain: 0.09, room: 0.8 })
  })

export const burstOut = (sea: boolean) =>
  play((desk) => {
    const now = desk.ctx.currentTime
    hiss(desk, { colour: 'white', filter: sea ? 'lowpass' : 'bandpass', freq: sea ? 5200 : 900, to: sea ? 500 : 300, attack: 0.01, decay: sea ? 1.7 : 0.7, gain: 0.34, room: 0.5 })
    tone(desk, { freq: 150, to: 46, gain: 0.36, attack: 0.004, decay: 0.5 })
    ;[0, 2, 4, 5, 7].forEach((step, i) => flute(desk, { freq: degree(-9, minor5, step + 2), when: now + 0.35 + i * 0.17, gain: 0.1, room: 0.5 }, i === 4 ? 1.6 : 0.16))
  })

export const whaleSong = () =>
  play((desk) => {
    tone(desk, { freq: 210, to: 390, gain: 0.1, attack: 0.5, decay: 1.5, room: 1 })
    tone(desk, { freq: 380, to: 170, gain: 0.08, attack: 0.6, decay: 2.2, room: 1, when: desk.ctx.currentTime + 1.3 })
  })
