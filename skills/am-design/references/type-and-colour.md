# Type and colour

## Type
- Two families at most (display + body), plus a mono only if the app shows code, numbers in tables or IDs.
- Pick faces with character that fit the direction; avoid defaulting to the same system sans every app uses.
- A scale with a clear ratio (1.2 calm, 1.25 balanced, 1.333 expressive). Body 16px minimum on phones.
- Line height 1.5–1.6 for body, 1.1–1.25 for large headings; measure 60–75 characters.
- Sentence case for headings and buttons. Tabular numbers (`font-variant-numeric: tabular-nums`) in tables and
  prices. `text-wrap: balance` for headings, `pretty` for paragraphs.
- Self-host with `next/font`; subset; `font-display: swap`. Check the languages the app needs (accents, CJK).

## Colour
- Define roles, not paint: bg, surface, text, muted, accent, on-accent, border, states.
- Contrast: body text and muted text ≥ 4.5:1; large text and UI parts (input borders, icons) ≥ 3:1.
- State colours (success, warning, danger) are for states only, always with an icon or words too, never colour
  alone.
- Dark mode is its own palette, not an inversion: lift surfaces slightly instead of using pure black; lower
  saturation of the accent; re-check contrast.
- Tint neutrals towards the accent's hue a little: it makes a palette feel chosen.
