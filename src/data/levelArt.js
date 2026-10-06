import forest from '../assets/levels/forest.png'
import cave from '../assets/levels/cave.png'
import desert from '../assets/levels/desert.png'
import ocean from '../assets/levels/ocean.png'
import nether from '../assets/levels/nether.png'
import end from '../assets/levels/end.png'
import tower from '../assets/levels/tower.webp'
import garden from '../assets/levels/garden.webp'
import library from '../assets/levels/library.webp'
import music from '../assets/levels/music.webp'
import throne from '../assets/levels/throne.webp'
import observatory from '../assets/levels/observatory.webp'

// The real illustrated Karte milestone art, keyed by milestone id (see
// BIOMES / PALACE_ROOMS in defaultData.js) — same bonus-presentation-layer
// pattern as questCardArt.js/rewardArt.js. A milestone without a matching
// illustration falls back to its emoji icon, so Reef/Meadow worlds (no art
// yet) still render fine.
const BY_ID = {
  forest,
  cave,
  desert,
  ocean,
  nether,
  end,
  tower,
  garden,
  library,
  music,
  throne,
  observatory,
}

export function getLevelArt(id) {
  if (!id) return null
  return BY_ID[id] || null
}
