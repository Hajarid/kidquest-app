import homework from '../assets/cards/homework.webp'
import brushTeeth from '../assets/cards/brush-teeth.webp'
import packSchoolBag from '../assets/cards/pack-school-bag.webp'
import doDishes from '../assets/cards/do-dishes.webp'
import feedPet from '../assets/cards/feed-pet.webp'
import helpSibling from '../assets/cards/help-sibling.webp'
import apologize from '../assets/cards/apologize.webp'
import playWithSibling from '../assets/cards/play-with-sibling.webp'
import cleanRoom from '../assets/cards/clean-room.webp'
import unloadDishwasher from '../assets/cards/unload-dishwasher.webp'
import hangClothes from '../assets/cards/hang-clothes.webp'
import makeBed from '../assets/cards/make-bed.webp'
import waterPlant from '../assets/cards/water-plant.webp'

// The illustrated Quest Cards. `name` is both the suggestion shown to parents
// and the key a duty must match (case-insensitive) to get its card. A duty
// without a match falls back to the duty's icon — a bonus presentation layer,
// so any custom duty still works.
const CARD_TASKS = [
  { name: 'Zähne putzen', art: brushTeeth },
  { name: 'Hausaufgaben', art: homework },
  { name: 'Schultasche packen', art: packSchoolBag },
  { name: 'Abwasch machen', art: doDishes },
  { name: 'Haustier füttern', art: feedPet },
  { name: 'Geschwister helfen', art: helpSibling },
  { name: 'Sich entschuldigen', art: apologize },
  { name: 'Mit Geschwister spielen', art: playWithSibling },
  { name: 'Zimmer aufräumen', art: cleanRoom },
  { name: 'Spülmaschine ausräumen', art: unloadDishwasher },
  { name: 'Kleidung aufhängen', art: hangClothes },
  { name: 'Bett machen', art: makeBed },
  { name: 'Pflanze gießen', art: waterPlant },
]

const ALIASES = {
  'geschirr spülen': doDishes,
  'die pflanze gießen': waterPlant,
}

const BY_NAME = {
  ...Object.fromEntries(CARD_TASKS.map(c => [c.name.toLowerCase(), c.art])),
  ...ALIASES,
}

export const SUGGESTED_TASK_NAMES = CARD_TASKS.map(c => c.name)

export function getQuestCardArt(name) {
  if (!name) return null
  return BY_NAME[name.trim().toLowerCase()] || null
}

// The Apologize card doubles as a Make It Right repair option (spec §21).
export const APOLOGIZE_CARD = apologize
