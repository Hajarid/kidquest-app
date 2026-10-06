/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Adventure world (formerly "minecraft")
        craft: {
          dirt: '#8B6914',
          grass: '#5D8C2E',
          grasslight: '#7FB347',
          stone: '#7F7F7F',
          diamond: '#4AEDD9',
          gold: '#58C96F',
          amber: '#FFB627',
          lava: '#CF4A15',
          water: '#3F76E4',
          wood: '#A0733C',
          dark: '#1B1E2C',
          panel: '#222c42',
          sky: '#78A7FF',
          nether: '#7A2020',
          end: '#2D1B4E',
        },
        // Star Palace world
        palace: {
          pink: '#FFB6D9',
          lavender: '#C8A2E8',
          sky: '#B8D4F0',
          cream: '#FFF5E6',
          gold: '#FFD700',
          rose: '#E84D8A',        // darkened for AA contrast on light bg
          rosesoft: '#FF6B9D',
          mint: '#A8E6CF',
          cloud: '#F0E6FF',
          star: '#FFE44D',
          twilight: '#5C4E30',    // darkened for AA contrast
          ink: '#3A2E12',
          blush: '#FFDDE1',
          pearl: '#F8F4FF',
        },
        // Parent / Admin dashboards
        parent: {
          primary: '#4F46E5',
          primaryDark: '#4338CA',
          secondary: '#7C3AED',
          success: '#10B981',
          warning: '#F59E0B',
          danger: '#EF4444',
          bg: '#F6F7FB',
          card: '#FFFFFF',
          text: '#1E293B',
          muted: '#64748B',
          line: '#E8ECF4',
        },
        // Shared brand (front door)
        brand: {
          night: '#10121C',
          deep: '#161A2C',
          violet: '#6E20E2',
          glow: '#B978F4',
        },
      },
      fontFamily: {
        // LANTERN: the pixel face is retired; the `font-minecraft` utility now
        // renders Fredoka so any remaining usages read as the modern display.
        minecraft: ['"Fredoka"', '"Inter"', 'sans-serif'],
        display: ['"Fredoka"', '"Inter"', 'sans-serif'],
        palace: ['"Fredoka"', '"Inter"', 'sans-serif'],
        quick: ['"Inter"', 'sans-serif'],
        parent: ['"Inter"', 'sans-serif'],
        arabic: ['"IBM Plex Sans Arabic"', 'sans-serif'],
      },
      borderWidth: {
        3: '3px',
      },
      boxShadow: {
        'elev-1': '0 1px 3px rgba(15,10,30,0.08)',
        'elev-2': '0 4px 12px rgba(15,10,30,0.10)',
        'elev-3': '0 10px 30px rgba(15,10,30,0.14)',
        'elev-4': '0 24px 60px rgba(15,10,30,0.22)',
        'glow-violet': '0 0 0 1px rgba(185,120,244,0.4), 0 12px 40px rgba(110,32,226,0.45)',
      },
      animation: {
        'float': 'float 6s ease-in-out infinite',
        'float-slow': 'float 9s ease-in-out infinite',
        'sparkle': 'sparkle 1.5s ease-in-out infinite',
        'bounce-slow': 'bounce 2s ease-in-out infinite',
        'pulse-glow': 'pulseGlow 2.4s ease-in-out infinite',
        'slide-up': 'slideUp 0.5s ease-out',
        'pixel-walk': 'pixelWalk 0.6s steps(4) infinite',
        'twinkle': 'twinkle 2s ease-in-out infinite',
        'grow': 'grow 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) forwards',
        'shimmer': 'shimmer 2.5s linear infinite',
        'gradient-pan': 'gradientPan 12s ease infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-12px)' },
        },
        sparkle: {
          '0%, 100%': { opacity: 1, transform: 'scale(1)' },
          '50%': { opacity: 0.5, transform: 'scale(1.2)' },
        },
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 8px rgba(255, 215, 0, 0.45)' },
          '50%': { boxShadow: '0 0 24px rgba(255, 215, 0, 0.85)' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: 0 },
          '100%': { transform: 'translateY(0)', opacity: 1 },
        },
        pixelWalk: {
          '0%': { transform: 'translateY(0)' },
          '25%': { transform: 'translateY(-2px)' },
          '50%': { transform: 'translateY(0)' },
          '75%': { transform: 'translateY(-2px)' },
        },
        twinkle: {
          '0%, 100%': { opacity: 0.3, transform: 'scale(0.8)' },
          '50%': { opacity: 1, transform: 'scale(1.2)' },
        },
        grow: {
          '0%': { transform: 'scale(0.6)', opacity: 0 },
          '100%': { transform: 'scale(1)', opacity: 1 },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        gradientPan: {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
      },
    },
  },
  plugins: [],
}
