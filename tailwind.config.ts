import type { Config } from 'tailwindcss';
export default {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { brand: { DEFAULT: '#D9103F', dark: '#A00C2F', soft: '#FDE8EC' }, ink: '#222222', mute: '#6A6A6A', line: '#DDDDDD', wash: '#F7F7F7' },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
      boxShadow: { card: '0 6px 20px rgba(0,0,0,.10)', pill: '0 1px 2px rgba(0,0,0,.08), 0 4px 12px rgba(0,0,0,.05)' },
    },
  },
  plugins: [],
} satisfies Config;
