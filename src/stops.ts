import type { Sprite } from './sprites.ts'

export interface Stop {
  /** Metres below the surface. */
  depth: number
  sprite?: Sprite
  title: string
  text: string
}

const M = 1
const KM = 1000

/** On the way down. Facts checked against the sources in the README. */
export const goingDown: Stop[] = [
  { depth: 0.45 * M, sprite: 'worm', title: 'Earthworms', text: 'They swallow soil at one end and leave better soil at the other.' },
  { depth: 7 * M, sprite: 'ants', title: 'Ants', text: 'Leafcutter nests go down seven or eight metres. They dug that with their mouths.' },
  { depth: 68 * M, sprite: 'roots', title: 'The deepest tree roots', text: 'A shepherd’s tree in the Kalahari sent its roots down 68 m, looking for water.' },
  { depth: 105 * M, sprite: 'metro', title: 'A metro station', text: 'Arsenalna in Kyiv is about this deep. The escalator takes five minutes.' },
  { depth: 392 * M, sprite: 'well', title: 'Dug by hand', text: 'A well in Woodingdean, England. It took four years of shovels, and it is deeper than the Eiffel Tower is tall.' },
  { depth: 1300 * M, sprite: 'lens', title: 'The devil worm', text: 'It is half a millimetre long and was found living in a gold mine 1.3 km down.' },
  { depth: 2210 * M, sprite: 'cave', title: 'The deepest caves', text: 'People have climbed down to about here. It takes weeks, and they camp on the way.' },
  { depth: 4 * KM, sprite: 'mine', title: 'The deepest mine', text: 'Mponeng, in South Africa. The rock is 66 °C, so they pump down ice to stay alive.' },
  { depth: 8849 * M, sprite: 'everest', title: 'Everest, upside down', text: 'Turn the mountain over and push it into the ground. Its top would be here.' },
  { depth: 12262 * M, sprite: 'kola', title: 'The deepest hole', text: 'The Soviets drilled for almost 20 years to get here. The hole is as wide as a dinner plate.' },
  { depth: 35 * KM, title: 'The crust ends', text: 'Everyone who has ever lived did it on top of this layer. From here on, nobody has seen it for themselves.' },
  { depth: 100 * KM, sprite: 'magma', title: 'Volcanoes start here', text: 'Most of the mantle is solid. Only small pockets melt, and some of that finds a way up.' },
  { depth: 165 * KM, sprite: 'diamond', title: 'Diamonds', text: 'They form at this depth. Old volcanoes brought them up, faster than a car on a motorway.' },
  { depth: 530 * KM, sprite: 'water', title: 'The rock turns blue', text: 'Squeezed this hard, green olivine becomes blue ringwoodite. It may hold as much water as all the oceans.' },
  { depth: 690 * KM, sprite: 'quake', title: 'The deepest earthquakes', text: 'They start around here, and nobody is completely sure how.' },
  { depth: 1550 * KM, sprite: 'flow', title: 'Solid rock that flows', text: 'It moves a few centimetres a year, about as fast as your fingernails grow. That is enough to move continents.' },
  { depth: 2890 * KM, title: 'The rock ends', text: 'Below is liquid iron, about as runny as water.' },
  { depth: 3950 * KM, sprite: 'compass', title: 'Why compasses work', text: 'This iron never stops moving, and that makes the Earth’s magnetic field.' },
  { depth: 5150 * KM, title: 'Solid again', text: 'A ball of iron nearly as hot as the face of the Sun. The pressure won’t let it melt.' },
]

export const middle = { title: 'The middle of the Earth', text: 'You weigh nothing, and every direction is up. Keep going.' }

/** On the way back up. */
export const goingUp: Stop[] = [
  { depth: 4700 * KM, title: 'You’re climbing now', text: 'You didn’t turn round. Down stopped being down.' },
  { depth: 2890 * KM, title: 'Rock again', text: 'If the hole were open you could jump in at home and pop out of the other end 38 minutes later.' },
  { depth: 1300 * KM, title: 'Still digging?', text: 'Your phone would have melted about 4,000 km ago. Good phone.' },
]

export const upToSea: Stop[] = [
  { depth: 11 * KM, title: 'Ocean crust', text: 'Only about 7 km thick. Under dry land it was five times that.' },
  { depth: 4200 * M, title: 'You’ve hit the sea', text: 'From underneath. There are 4 km of water above you.' },
  { depth: 1000 * M, sprite: 'whale', title: 'A sperm whale', text: 'It has been holding its breath for 40 minutes. So have you, by now.' },
  { depth: 190 * M, sprite: 'fish', title: 'Daylight', text: 'Sunlight only gets about 200 m into the sea. Nearly there.' },
]

export const upToLand: Stop[] = [
  { depth: 35 * KM, title: 'Crust again', text: 'The top of the world, from the wrong side.' },
  { depth: 2000 * M, sprite: 'cave', title: 'Mind the caves', text: 'People here have no idea what is coming.' },
  { depth: 20 * M, sprite: 'roots', title: 'Roots', text: 'Somebody’s tree. Go round it.' },
]
