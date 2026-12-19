/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        dexus: {
          bg: '#06070B',
          deep: '#030407',
          surface: '#0C0F17',
          card: '#111623',
          cyan: '#22D3EE',
          cyanBright: '#67E8F9',
          ice: '#BAE6FD',
          muted: '#94A3B8',
          magenta: '#E879F9',
          violet: '#818CF8',
          crimson: '#F43F5E',
          gold: '#F59E0B',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        heading: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      backgroundImage: {
        'dexus-gradient': 'linear-gradient(135deg, #04D2FD 0%, #7C3AED 52%, #D946EF 100%)',
        'dexus-cyber': 'linear-gradient(90deg, rgba(4,210,253,0.16), rgba(217,70,239,0.16))',
      },
      boxShadow: {
        'glow-cyan': '0 0 28px rgba(4, 210, 253, 0.35)',
        'glow-magenta': '0 0 28px rgba(217, 70, 239, 0.35)',
        'glow-crimson': '0 0 24px rgba(255, 0, 48, 0.3)',
        'card-dark': '0 18px 50px rgba(1, 3, 9, 0.72)',
      },
      animation: {
        'spin-slow': 'spin 24s linear infinite',
        'pulse-glow': 'pulse 3.5s ease-in-out infinite',
        'aurora-slow': 'auroraFloat 18s ease-in-out infinite',
        'aurora-reverse': 'auroraFloatReverse 22s ease-in-out infinite',
      },
      keyframes: {
        auroraFloat: {
          '0%, 100%': { transform: 'translate3d(0, 0, 0) scale(1)' },
          '50%': { transform: 'translate3d(40px, -30px, 0) scale(1.12)' },
        },
        auroraFloatReverse: {
          '0%, 100%': { transform: 'translate3d(0, 0, 0) scale(1.05)' },
          '50%': { transform: 'translate3d(-35px, 28px, 0) scale(0.95)' },
        },
      },
    },
  },
  plugins: [],
};
