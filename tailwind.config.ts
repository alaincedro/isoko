import type { Config } from 'tailwindcss';
/** IsokoX design system: Accio Work's palette (mint #1BE9B6 → #13D0AA, deep green #06463A, ink #0B1012), warm neutrals, Geist type, soft depth. */
export default {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { brand: { DEFAULT: '#13D0AA', light: '#1BE9B6', dark: '#06463A', soft: '#D6F5F3', mist: '#F0FFF8', glow: '#03F58F' }, ink: '#0B1012', mute: '#64646B', line: '#E6E4E0', wash: '#F6F5F2' },
      fontFamily: { sans: ['Geist', 'Inter', 'system-ui', 'sans-serif'] },
      borderRadius: { xl: '14px', '2xl': '20px', '3xl': '28px' },
      boxShadow: {
        card: '0 1px 2px rgba(18,18,20,.04), 0 8px 24px -6px rgba(18,18,20,.12)',
        pill: '0 1px 2px rgba(18,18,20,.06), 0 6px 16px -4px rgba(18,18,20,.10)',
      },
    },
  },
  plugins: [],
} satisfies Config;
