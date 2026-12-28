import { degree, mellow, minor5, semitone } from './kit/instruments.ts'
import { between, lerp, pick, portion } from './kit/maths.ts'
import { bansuri, breathe, glow, soothe } from './kit/music.ts'
import { bird, breeze } from './kit/nature.ts'
import { everyBeat, hiss, loopNoise, play, setUpSound, tone, whenSoundStarts } from './kit/sound.ts'
import type { Grain } from './planet.ts'
import type { Now } from './scene.ts'

setUpSound({ tail: 4.6, brightness: 0.2 })

/** What the drill sounds like in each kind of ground: the pitch of the grinding, how sharp it is, and how loud. */
const ground: Record<Grain, [freq: number, q: number, gain: number]> = {
  soil: [420, 0.5, 0.26],
  strata: [620, 0.6, 0.2],
  granite: [980, 0.8, 0.15],
  gneiss: [820, 0.9, 0.16],
  facets: [560, 1.4, 0.2],
  deep: [240, 0.8, 0.34],
  liquid: [180, 0.6, 0.42],
  crystal: [1150, 1.6, 0.12],
  sea: [340, 0.5, 0.2],
}

export const live: Now = { depth: 0, along: 0, rising: false, layer: '', grain: 'soil', underSea: false, busy: 0 }

/** The E below middle C. The music sinks with you, and comes back up on the other side. */
const HOME = -17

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
    const grit = loopNoise(desk, 'pink')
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

    const music = soothe(desk, {
      root: HOME,
      chords: [
        [0, 7, 10, 14],
        [-4, 3, 7, 14],
        [-7, 5, 8, 15],
        [-5, 2, 10, 14],
      ],
      slow: 10,
      gain: 0.046,
      hum: 0.055,
      air: 0,
      scale: minor5,
      flute: { gain: 0.042, rest: [12, 24] },
      glow: { gain: 0.016, rest: [4, 9] },
      open: 0.5,
    })
    const wind = breeze(desk, { gain: 0.06 }, 380)

    const follow = setInterval(() => {
      const now = ctx.currentTime
      const { busy, grain, depth } = live
      const [freq, q, gain] = ground[grain]
      engine.gain.setTargetAtTime(0.02 + busy * 0.15, now, 0.2)
      muffle.frequency.setTargetAtTime(130 + busy * 170, now, 0.2)
      motors.forEach((osc, i) => osc.frequency.setTargetAtTime([46, 69.4, 92.5][i] * (0.72 + busy * 0.5), now, 0.2))
      chug.frequency.setTargetAtTime(5 + busy * 6, now, 0.3)
      band.frequency.setTargetAtTime(freq * (0.85 + Math.random() * 0.3), now, 0.16)
      band.Q.setTargetAtTime(q, now, 0.2)
      gritLevel.gain.setTargetAtTime(busy * gain * 0.62, now, 0.16)
      const deep = portion(Math.log(1 + depth), 3, 15.6)
      rumbleLevel.gain.setTargetAtTime(deep * 0.32, now, 0.8)
      music.open(lerp(0.55, 0.16, deep), 3)
      music.shift(-Math.round(deep * 5))
      wind.gain.setTargetAtTime(depth < 4 ? 0.06 : 0, now, 0.8)
      if (busy > 0.3 && (grain === 'facets' || grain === 'crystal') && Math.random() < 0.1) glow(desk, { freq: degree(HOME + 24, minor5, Math.floor(Math.random() * 6)), length: between(Math.random, 1, 2.4), gain: 0.012, pan: between(Math.random, -0.6, 0.6), room: 0.9 }, 0.12)
      if ((grain === 'liquid' || grain === 'sea') && Math.random() < 0.3) {
        const at = between(Math.random, 150, grain === 'sea' ? 700 : 330)
        tone(desk, { freq: at, to: at * 2.1, gain: 0.04, attack: 0.016, decay: 0.12, pan: between(Math.random, -0.7, 0.7), room: 0.5 })
      }
    }, 90)

    // Birds, while the sky is near.
    const birds = everyBeat(
      desk,
      () => between(Math.random, 5, 11),
      (_, count) => {
        if (live.depth < 4 && count) bird(desk, pick(Math.random, ['dove', 'thrush', 'warbler'] as const), { gain: 0.014 })
      },
    )
    return () => {
      clearInterval(follow)
      birds()
      music.stop()
      wind.stop()
      for (const node of [...motors, chug, grit, rumble]) node.stop()
      for (const node of [engine, chugged, rumbleLevel]) node.disconnect()
    }
  })

export const found = (order: number) =>
  play((desk) => {
    ;[0, 2, 4].forEach((step, i) => mellow(desk, { freq: degree(HOME + 12, minor5, step + (order % 3)), gain: 0.075, room: 0.7, when: desk.ctx.currentTime + i * 0.14 }, 1.7))
  })

export const turnOver = () =>
  play((desk) => {
    const now = desk.ctx.currentTime
    ;[0, 7, 12, 19, 24].forEach((step, i) => breathe(desk, { freq: 110 * 2 ** (step / 12), gain: 0.09, length: 6, when: now + i * 0.2, room: 0.9 }, 0.3))
    hiss(desk, { colour: 'pink', freq: 220, to: 900, attack: 1.2, decay: 2, gain: 0.08, room: 0.8 })
  })

export const burstOut = (sea: boolean) =>
  play((desk) => {
    const now = desk.ctx.currentTime
    hiss(desk, { colour: 'pink', filter: 'lowpass', freq: sea ? 2600 : 900, to: sea ? 420 : 260, attack: 0.03, decay: sea ? 2.2 : 0.9, gain: 0.36, room: 0.5 })
    tone(desk, { freq: 120, to: 46, gain: 0.3, attack: 0.01, decay: 0.6 })
    ;[-12, 0, 7, 15, 19].forEach((step, i) => breathe(desk, { freq: semitone(HOME + step), when: now + 0.3 + i * 0.16, length: 8, gain: 0.055, room: 0.6 }, 0.24))
    bansuri(desk, [[2, 0.4], [3, 0.4], [5, 1.6], [4, 0.5], [5, 0.5], [7, 2.8]].map(([step, long]) => [degree(HOME + 12, minor5, step), long] as const), { when: now + 0.7, gain: 0.055, room: 0.8 })
  })

export const whaleSong = () =>
  play((desk) => {
    tone(desk, { freq: 210, to: 390, gain: 0.1, attack: 0.5, decay: 1.5, room: 1 })
    tone(desk, { freq: 380, to: 170, gain: 0.08, attack: 0.6, decay: 2.2, room: 1, when: desk.ctx.currentTime + 1.3 })
  })
