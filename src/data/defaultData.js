// ============================================
// THEME CONFIGURATION (progression maps)
// ============================================

// Boy's Adventure Map biomes - ordered by progression
export const BIOMES = [
  {
    id: 'forest',
    name: 'Enchanted Forest',
    icon: '🌲',
    color: '#5D8C2E',
    bgColor: '#E8F5E9',
    coinsRequired: 0,
    description: 'Where every adventure begins...',
    blocks: ['🌲', '🌿', '🍄', '🌻'],
  },
  {
    id: 'cave',
    name: 'Crystal Caverns',
    icon: '💎',
    color: '#7F7F7F',
    bgColor: '#E0E0E0',
    coinsRequired: 30,
    description: 'Dark tunnels full of treasure!',
    blocks: ['🪨', '💎', '⛏️', '🕯️'],
  },
  {
    id: 'desert',
    name: 'Desert Temple',
    icon: '🏜️',
    color: '#DAA520',
    bgColor: '#FFF8E1',
    coinsRequired: 80,
    description: 'Ancient secrets under the sand!',
    blocks: ['🏜️', '🐪', '🏛️', '🌵'],
  },
  {
    id: 'ocean',
    name: 'Ocean Monument',
    icon: '🌊',
    color: '#3F76E4',
    bgColor: '#E3F2FD',
    coinsRequired: 150,
    description: 'Dive deep for sunken gold!',
    blocks: ['🌊', '🐠', '🐙', '🧜'],
  },
  {
    id: 'nether',
    name: 'Nether Fortress',
    icon: '🔥',
    color: '#CF4A15',
    bgColor: '#FFEBEE',
    coinsRequired: 250,
    description: 'Only the bravest enter here!',
    blocks: ['🔥', '👹', '⚔️', '🛡️'],
  },
  {
    id: 'end',
    name: 'The End',
    icon: '🐉',
    color: '#6C5B9E',
    bgColor: '#EDE7F6',
    coinsRequired: 400,
    description: 'Face the dragon and claim victory!',
    blocks: ['🐉', '⭐', '🏆', '👑'],
  },
]

// Girl's Star Palace rooms - ordered by progression
export const PALACE_ROOMS = [
  {
    id: 'tower',
    name: 'Crystal Tower',
    icon: '🏰',
    color: '#C8A2E8',
    starsRequired: 0,
    description: 'Your royal journey starts here!',
    decorations: ['🌸', '🦋', '🌈'],
  },
  {
    id: 'garden',
    name: 'Royal Garden',
    icon: '🌷',
    color: '#A8E6CF',
    starsRequired: 30,
    description: 'A magical garden on the clouds!',
    decorations: ['🌹', '🌺', '🦄'],
  },
  {
    id: 'library',
    name: 'Enchanted Library',
    icon: '📚',
    color: '#B8D4F0',
    starsRequired: 80,
    description: 'Books that float and tell stories!',
    decorations: ['📖', '✨', '🦉'],
  },
  {
    id: 'music',
    name: 'Melody Hall',
    icon: '🎵',
    color: '#FFB6D9',
    starsRequired: 150,
    description: 'Where the stars dance to music!',
    decorations: ['🎶', '🎹', '🎀'],
  },
  {
    id: 'throne',
    name: 'Throne Room',
    icon: '👑',
    color: '#FFD700',
    starsRequired: 250,
    description: 'A golden throne among the stars!',
    decorations: ['👑', '💎', '🌟'],
  },
  {
    id: 'observatory',
    name: 'Star Observatory',
    icon: '🔭',
    color: '#6C5B9E',
    starsRequired: 400,
    description: 'Touch the stars from the highest tower!',
    decorations: ['⭐', '🌙', '🔮'],
  },
]

// Reef (Ocean) progression — new world, LANTERN engine.
export const REEF_STOPS = [
  { id: 'tidepool', name: 'Tide Pool', icon: '🫧', coinsRequired: 0, description: 'Where your ocean journey begins!' },
  { id: 'coral', name: 'Coral Garden', icon: '🐚', coinsRequired: 30, description: 'A rainbow reef full of life!' },
  { id: 'kelp', name: 'Kelp Forest', icon: '🌿', coinsRequired: 80, description: 'Swim through swaying green towers!' },
  { id: 'wreck', name: 'Sunken Ship', icon: '🚢', coinsRequired: 150, description: 'Explore the treasure below!' },
  { id: 'trench', name: 'Deep Trench', icon: '🐋', coinsRequired: 250, description: 'Where the great whales sing!' },
  { id: 'pearl', name: 'Pearl Palace', icon: '🦪', coinsRequired: 400, description: 'The shining heart of the sea!' },
]

// Meadow (Forest) progression — new world, LANTERN engine.
export const MEADOW_STOPS = [
  { id: 'field', name: 'Flower Field', icon: '🌼', coinsRequired: 0, description: 'Your adventure starts in the blooms!' },
  { id: 'berry', name: 'Berry Patch', icon: '🍓', coinsRequired: 30, description: 'Sweet treats grow here!' },
  { id: 'oak', name: 'Old Oak', icon: '🌳', coinsRequired: 80, description: 'The wisest tree in the meadow!' },
  { id: 'den', name: 'Fox Den', icon: '🦊', coinsRequired: 150, description: 'Make some woodland friends!' },
  { id: 'falls', name: 'Hidden Falls', icon: '💧', coinsRequired: 250, description: 'A secret waterfall glimmers!' },
  { id: 'peak', name: 'Sunlit Peak', icon: '⛰️', coinsRequired: 400, description: 'The top of the whole valley!' },
]

// Star Palace illustration art — per-room building colours, parallel to each
// BIOME's `color`. This is scene ART (data), not design tokens (semantic colours
// like locked/reward live in tokens.css). Keeps PalaceView free of inline hex.
export const PALACE_ROOM_VISUALS = [
  { wallColor: '#E8D5F5', roofColor: '#C8A2E8', windowColor: '#FFE4F0', accent: '#D4A8E8' },
  { wallColor: '#D4EDDA', roofColor: '#A8E6CF', windowColor: '#E8FFE8', accent: '#7BC8A4' },
  { wallColor: '#D6EAF8', roofColor: '#AED6F1', windowColor: '#E8F4FD', accent: '#85C1E9' },
  { wallColor: '#FDEDEC', roofColor: '#F5B7B1', windowColor: '#FFE4E4', accent: '#F1948A' },
  { wallColor: '#FEF9E7', roofColor: '#F9E79F', windowColor: '#FFF8DC', accent: '#F4D03F' },
  { wallColor: '#E8DAEF', roofColor: '#BB8FCE', windowColor: '#F0E6FF', accent: '#8E44AD' },
]

// Celebration confetti palettes (canvas-drawn, so literal colours — ctx.fillStyle
// can't read CSS vars). Per-theme festive ART, kept in the data layer.
export const CONFETTI_COLORS = {
  minecraft: ['#58C96F', '#35AEEF', '#FFD23F', '#FF9F2F', '#B978F4'],
  palace: ['#58C96F', '#35AEEF', '#FFD23F', '#FF9F2F', '#B978F4'],
}

// The palace scene's fixed illustration palette (sky, moon, the princess sprite).
export const PALACE_ART = {
  sky: ['#1a0a3a', '#4a2a7a', '#8a5ab5', '#E8D5F5'],
  shadow: '#C8A2E8',
  moon: '#FFF8DC',
  badge: '#6C5B9E',
  princess: {
    dress: '#FF69B4',
    dressLight: '#FF85C8',
    skin: '#FFDAB9',
    hair: '#8B4513',
    eye: '#4A2800',
    smile: '#D2691E',
  },
}
