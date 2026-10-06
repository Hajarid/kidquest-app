import cartoons from '../assets/rewards/cartoons.png'
import iceCream from '../assets/rewards/ice-cream.png'
import snack from '../assets/rewards/snack.png'
import kinoabend from '../assets/rewards/kinoabend.png'
import inviteFriend from '../assets/rewards/ein-freund-zum-spielen-einladen.png'
import playground from '../assets/rewards/tagesausflug-in-den-spielplatz.png'
import familySpieleabend from '../assets/rewards/familienspieleabend.png'
import filmabend from '../assets/rewards/filmabend.png'
import gutenachtgeschichte from '../assets/rewards/gutenachtgeschichte.png'
import playStation from '../assets/rewards/play-station.png'
import zusammenBacken from '../assets/rewards/zusammen-backen.png'
import neuesSpielzeug from '../assets/rewards/neues-spielzeug.png'
import familienausflug from '../assets/rewards/familienausflug.png'
import taschenGeld from '../assets/rewards/taschen-geld.png'
import suesssigkeiten from '../assets/rewards/suesssigkeiten.png'

// The real illustrated Reward icons, keyed by reward name (lowercased,
// trimmed) — same bonus-presentation-layer pattern as questCardArt.js. A
// reward without a matching illustration falls back to its emoji icon, so
// any custom reward a parent adds still works fine.
const BY_NAME = {
  '30 minuten cartoons': cartoons,
  '1 stunde cartoons': cartoons,
  'snack aussuchen': snack,
  'eis': iceCream,
  'kinoabend': kinoabend,
  'ein freund zum spielen einladen': inviteFriend,
  'einen freund besuchen': inviteFriend,
  'familienausflug': familienausflug,
  'tagesausflug in den park': playground,
  'tagesausflug in den spielplatz': playground,
  'familienspiele': familySpieleabend,
  'familienspieleabend': familySpieleabend,
  'filmabend': filmabend,
  'gutenachtgeschichte': gutenachtgeschichte,
  'playstation': playStation,
  'play station': playStation,
  'videogames spielen': playStation,
  'videospiele spielen': playStation,
  'zusammen backen': zusammenBacken,
  'kleines neues spielzeug': neuesSpielzeug,
  'neues spielzeug': neuesSpielzeug,
  'taschen geld': taschenGeld,
  'süßigkeiten': suesssigkeiten,
}

export function getRewardArt(name) {
  if (!name) return null
  return BY_NAME[name.trim().toLowerCase()] || null
}
