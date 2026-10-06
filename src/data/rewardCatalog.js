// The parent's Vorschläge: the only rewards a parent can add. A parent picks
// one of these and sets its coin cost; they cannot type their own reward.
// Each name has a picture in rewardArt.js (getRewardArt); the emoji is only
// the fallback. Names must match the keys there.
export const REWARD_CATALOG = [
  { name: 'Snack aussuchen', icon: '🍪', category: 'treat' },
  { name: 'Süßigkeiten', icon: '🍬', category: 'treat' },
  { name: 'Eis', icon: '🍦', category: 'treat' },
  { name: '30 Minuten Cartoons', icon: '📺', category: 'screen' },
  { name: '1 Stunde Cartoons', icon: '🎬', category: 'screen' },
  { name: 'Videogames spielen', icon: '🎮', category: 'screen' },
  { name: 'Filmabend', icon: '🛋️', category: 'activity' },
  { name: 'Kinoabend', icon: '🍿', category: 'activity' },
  { name: 'Tagesausflug in den Park', icon: '🏞️', category: 'activity' },
  { name: 'Ein Freund zum Spielen einladen', icon: '🏠', category: 'activity' },
  { name: 'Einen Freund besuchen', icon: '🧑‍🤝‍🧑', category: 'activity' },
  { name: 'Familienausflug', icon: '🚗', category: 'activity' },
  { name: 'Gutenachtgeschichte', icon: '📖', category: 'activity' },
  { name: 'Zusammen backen', icon: '🧁', category: 'activity' },
  { name: 'Familienspiele', icon: '🎲', category: 'activity' },
  { name: 'Kleines neues Spielzeug', icon: '🎁', category: 'big' },
  { name: 'Taschen Geld', icon: '💰', category: 'big' },
]
