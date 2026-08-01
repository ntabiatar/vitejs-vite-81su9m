/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        khoiban: {
          bg: '#0B0F17',
          surface: '#161B26',
          border: '#262D3D',
          gold: '#D4AF37',
          blue: '#2563EB',
          text: '#F8FAFC',
          muted: '#94A3B8'
        },
        trade: {
          profit: '#10B981',
          loss: '#EF4444'
        }
      },
      fontFamily: {
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      }
    }
  },
  plugins: []
};
