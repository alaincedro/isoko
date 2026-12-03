import type { Config } from 'tailwindcss';

/**
 * IsokoX design tokens. The values live once, as CSS variables in src/app/globals.css (:root);
 * this file only names them. Roles, proportions and contrast rules: BRAND.md.
 * Never write a hex colour in src/: pick the token whose job it is.
 */
const v = (name: string) => `rgb(var(--c-${name}) / <alpha-value>)`;

export default {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Brand: Accio Work mint. Fills only (buttons, badges, highlights); never text on white (1.98:1).
        primary: { DEFAULT: v('primary'), hover: v('primary-hover'), fg: v('primary-fg'), soft: v('primary-soft'), mist: v('primary-mist'), deep: v('primary-deep') },
        // Text: three levels, like a printed page.
        ink: { DEFAULT: v('ink'), soft: v('ink-soft') },
        mute: v('mute'),
        // Surfaces and lines (neutrals carry a trace of the brand's green, so mint never looks pasted on).
        surface: { DEFAULT: v('surface'), muted: v('surface-muted'), sunken: v('surface-sunken') },
        line: { DEFAULT: v('line'), strong: v('line-strong') },
        // Status: a dark text colour with its pale fill. Every pair passes AA (BRAND.md).
        success: { DEFAULT: v('success'), soft: v('success-soft') },
        warning: { DEFAULT: v('warning'), soft: v('warning-soft') },
        danger: { DEFAULT: v('danger'), soft: v('danger-soft') },
        info: { DEFAULT: v('info'), soft: v('info-soft') },
      },
      fontFamily: { sans: ['Geist', 'Inter', 'system-ui', 'sans-serif'] },
      // Type scale (px): micro 11 · small 13 · body 15 · subhead 17 · heading 22 · title 32. Display sizes live in .display / .page-title.
      fontSize: { micro: '11px', small: '13px', body: '15px', subhead: '17px', heading: '22px', title: '32px' },
      // Radius scale: lg 10 (small controls) · xl 14 (fields, tiles) · 2xl 20 (cards, photos) · 3xl 28 (hero panels) · full (buttons, chips, search).
      borderRadius: { lg: '10px', xl: '14px', '2xl': '20px', '3xl': '28px' },
      // Elevation: shadows are tinted with the deep green, never grey-black (taken from dignity.rw's tinted shadows).
      boxShadow: {
        xs: '0 1px 2px rgb(var(--c-primary-deep) / .10), 0 1px 4px rgb(var(--c-primary-deep) / .06)',
        card: '0 1px 2px rgb(var(--c-primary-deep) / .05), 0 8px 24px -6px rgb(var(--c-primary-deep) / .14)',
        pill: '0 1px 2px rgb(var(--c-primary-deep) / .07), 0 6px 16px -4px rgb(var(--c-primary-deep) / .12)',
        pop: '0 2px 4px rgb(var(--c-primary-deep) / .05), 0 24px 56px -12px rgb(var(--c-primary-deep) / .26)',
        ring: 'inset 0 0 0 2px rgb(var(--c-ink))',
      },
    },
  },
  plugins: [],
} satisfies Config;
