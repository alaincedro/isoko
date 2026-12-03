# IsokoX brand identity (v1, 3 Dec 2026)

The rules every screen follows. Tokens live once in `src/app/globals.css` (`:root`, colour values) and are named in `tailwind.config.ts`. **Never write a hex colour in `src/`**: pick the token whose job it is. If no token fits, add one here first.

Benchmarks studied: dignity.rw (studied in depth: CSS, colour areas, type, copy), Airbnb, Amazon, eBay, Alibaba, Shopify Polaris, Stripe.

## 1. What IsokoX stands for
**Rwanda's trusted marketplace for stays, homes, land, vehicles and products.** Three promises, in this order:
1. **Checked.** Listings and stores are verified by our team before they go live.
2. **Direct.** Buyers deal with owners and businesses; no commission for buyers.
3. **Safe money.** Payments can be held until the handover (IsokoX Protect).

## 2. Voice and tone
Plain, calm, specific. We sound like a helpful neighbour who knows the market, not an advert.
- **Short declarative sentences.** "Payments held until handover." not "Enjoy peace of mind with our innovative escrow solution!"
- **Say the number.** "We call you back within 24 hours", "RWF 5,000", "60 days". Never "fast", "cheap", "soon".
- **Promise, then proof** (copied from dignity.rw's "five promises" block): a promise is one line, the proof is one line under it.
- **Two-tone headlines** for big moments only (dignity.rw): the claim in the main colour, the payoff in the accent. "Buy, sell and rent **across Rwanda.**" / "Can't find it? **Tell us what you need.**"
- **Sentence case** everywhere (buttons, titles, menus). Uppercase only in `.eyebrow` labels.
- **Buttons say the outcome**: "Pay and hold safely", "Send order", "Start the auction". Never "Submit", "Click here", "OK".
- **Errors** say what happened and what to do, without blame: "Choose MTN MoMo or Airtel Money and enter a valid number."
- No exclamation marks, no emoji in UI copy, no "Oops". English now; Kinyarwanda for navigation.

## 3. Logo
- The wordmark is Alain's design (`public/brand`, `Logo` in `src/components/Chrome.tsx`): heavy capitals, the X's arm sweeping up-left. **The shape never changes.**
- Two versions only: **ink letters + mint X** on white or light surfaces; **white letters + ink X** on dark or photo backgrounds. Never mint letters, never on mint, never outlined, stretched, rotated, recoloured or with effects.
- Clear space: the height of the "I" on every side. Minimum height: 22px on screen (26px in the header on phones).
- App icon (`src/app/icon.svg`): the X on a mint tile, 14px radius at 64px.
- Logo or brand-colour changes are previewed and approved by Alain before they ship.

## 4. Colour
### Roles
| Token (Tailwind) | Value | Job |
|---|---|---|
| `primary` | #13D0AA | Mint. Primary buttons, search button, active tab marker, badges, highlights. **A fill, never text on white.** |
| `primary-hover` | #1BE9B6 | Hover and the top of the primary button's gradient |
| `primary-fg` | #0B1012 | Text and icons on mint |
| `primary-soft` | #D6F5F3 | Brand chips, selected rows, icon tiles on hover |
| `primary-mist` | #F0FFF8 | Faint wash behind brand panels and photo placeholders |
| `primary-deep` | #06463A | Deep green. The home hero band, brand text on light, icons that carry the brand. Also tints every shadow |
| `ink` | #0B1012 | Headings, primary text, dark buttons, dark bands |
| `ink-soft` | #3A4341 | Body copy and secondary text |
| `mute` | #5B6563 | Meta, captions, placeholders, table headers |
| `surface` | #FFFFFF | Page and cards |
| `surface-muted` | #F4F6F5 | Bands, panels, footer, hover on white |
| `surface-sunken` | #E9EDEB | Hover on muted, pressed, neutral chips, empty tracks |
| `line` | #E1E6E4 | Hairlines between content (decorative) |
| `line-strong` | #868F8C | Borders of controls (fields, checkboxes, outline buttons, toggles off) |
| `success` / `success-soft` | #0B5D33 / #E3F4EA | Live, paid, done, "open now" |
| `warning` / `warning-soft` | #6B4300 / #FFF1D6 | Waiting, in review, ending soon |
| `danger` / `danger-soft` | #B42318 / #FDE7E9 | Errors, rejected, outbid, cancel, closing within 24 h |
| `info` / `info-soft` | #134A8E / #E7EFFB | Confirmed, scheduled, "you are selling", service |

Neutrals carry a trace of the brand's green (hue ≈160°) instead of the old warm greys, as dignity.rw tints its stone neutrals toward its brand. Mint then sits in the page instead of looking pasted on.

Category tints (`catTint` in `src/lib/catalog.ts`) are decorative backgrounds behind store logos and banners; they are data, not UI colours, and never carry text.

### Proportions: 60 / 30 / 10
- **60% surface**: white and `surface-muted`. Most of every screen.
- **30% ink and deep green**: text, the dark request band, the home hero, dark buttons.
- **10% mint**: only things you can act on or that mark "you are here" (primary buttons, search button, active tab, badges, the accent words of a two-tone headline). If everything is mint, nothing is. One primary button per view; the rest are dark, outline or soft.
- Status colours appear only on status: chips, alerts, countdowns. Never as decoration.
- On dark (`ink`, `primary-deep`): text is white (90% for body, 70% for secondary); mint is allowed as text there (5.5:1 on deep green).

### Status components (one per meaning)
- Chips: `.chip` + `.chip-success | -warning | -danger | -info | -neutral | -primary`. Status maps (`tone` in `src/lib/*.ts`) use the same six names.
- Alerts: `.note` + `.note-success | -warning | -danger | -info`. Errors also get `role="alert"`.

### Contrast (WCAG 2.2 AA, checked 3 Dec 2026; axe-core clean on 20 pages)
| Pair | Ratio | Use |
|---|---|---|
| ink on white / muted / sunken | 19.1 / 17.6 / 16.2 | text |
| ink-soft on white / muted / sunken | 10.2 / 9.4 / 8.6 | text |
| mute on white / muted / sunken / mist / primary-soft | 6.0 / 5.6 / 5.1 / 5.8 / 5.2 | text |
| primary-fg on primary / primary-hover | 9.7 / 12.2 | button text |
| primary-deep on primary-soft / white | 9.4 / 10.8 | text |
| white on ink / primary-deep | 19.1 / 10.8 | text |
| mint on primary-deep | 5.5 | large text, icons |
| success, warning, danger, info on their soft fill | 7.0, 7.8, 5.6, 7.6 | text |
| line-strong on white / muted | 3.3 / 3.1 | control borders (1.4.11) |
| mint on white | 1.98 | **forbidden for text or as the only boundary** |

## 5. Type
Geist (Google Fonts), weights 400 / 500 / 600 / 700 / 800. Tabular numbers for prices in tables.

| Role | Token / class | Size | Weight, tracking |
|---|---|---|---|
| Display (home hero only) | `.display` | 40 → 52 → 64px, line 0.98 | 800, −0.045em |
| Page title (one per page) | `.page-title` or `text-title` | 28 → 36px / 32px | 700, −0.025em |
| Section title (h2) | `.section-title` | 22 → 26px | 700, −0.02em |
| Heading (h3, card titles in panels) | `text-heading` | 22px | 600–700 |
| Subhead / lead | `text-subhead` | 17px | 400–600 |
| Body | `text-body` | 15px | 400–500 |
| Small (meta, card details) | `text-small` | 13px | 400–500 |
| Micro (badges, legal) | `text-micro` | 11px | 500–600 |
| Eyebrow | `.eyebrow` | 12px uppercase, +0.12em | 600, `mute` |

Headings tighten (negative tracking), body never does. Lines of reading text stay under ~72 characters (`max-w-[640px]`).

## 6. Spacing and layout
- 4px base grid (Tailwind's scale). Common steps: 8, 12, 16, 24, 40, 64.
- Page gutter: 16px on phones, 40px from `md`. Max width 1440px (lists), 1280px (footer, forms), 640px (reading text).
- Section rhythm: 40px between home sections, 56–64px between major bands; dignity.rw uses 80px bands, which suits a brochure, not a marketplace with dense rows.
- Touch targets ≥ 44px; buttons 48px; fields 52px.

## 7. Radius
`lg` 10px small controls and inline buttons · `xl` 14px fields, tiles, alerts · `2xl` 20px cards and photos · `3xl` 28px hero panels and menus · `full` buttons, chips, search bar, avatars. Nothing square, nothing in between.

## 8. Elevation
Flat by default: cards are a hairline (`border-line`), not a shadow. Shadows are tinted with deep green, never grey-black (dignity.rw tints its shadows with its brand blue).
- `shadow-xs`: badges on photos, segmented-control thumbs.
- `shadow-pill`: the search bar, floating chips.
- `shadow-card`: cards on hover, sticky side boxes.
- `shadow-pop`: menus, popovers, dialogs, dragged items, toasts.
- `shadow-ring`: an inset 2px ink ring for focused composite fields.
- Focus: every focusable element shows a 2px ink outline (`:focus-visible`); fields add a mint halo.

## 9. Imagery
- Real photos of the actual item, never stock. Daylight, level horizon, the whole item in frame; first photo is the outside (homes, land) or a three-quarter front (vehicles).
- Photos 20:19 in rows, 4:3 on item pages, `rounded-2xl`, no filters, no text or watermarks on photos (badges sit in the corner on white).
- Empty states use a large thin-line icon on `primary-mist`, never illustrations of people.

## 10. Icons
- One set: the line icons in `src/components/Icon.tsx` (24px grid, round caps and joins, stroke 1.7; 2–2.4 inside buttons and chips). Sizes 16 / 18 / 20 / 24.
- Icons inherit the text colour (`currentColor`); colour them with a token class (`text-success`, `text-primary-deep`), never a hex.
- An icon never stands alone on an action without an `aria-label`; decorative icons are `aria-hidden`.

## 11. Components (short)
- **Buttons**: `.btn-primary` (mint, one per view), `.btn-dark` (ink), `.btn-outline` (white, `line-strong` border), `.btn-soft` (`surface-muted`). All pills, 48px.
- **Fields**: `.field` (white, `line-strong` border, ink border + mint halo on focus), `.lbl` above.
- **Cards**: `.card` (white, hairline, `rounded-2xl`).
- **Tables**: `.th` / `.td`.
