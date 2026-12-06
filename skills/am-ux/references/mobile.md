# Phones

## Reach
- The bottom third of the screen is easy for a thumb; the top corners are hard. Put the main action and the
  main navigation at the bottom; put rare or destructive actions out of easy reach.
- Bottom navigation for 2–5 top-level places (icons with labels); more than five → a "More" place or rethink.
- A floating main action is fine for one action used constantly; never two.
- Sheets that slide from the bottom beat centred dialogs on phones: closer to the thumb, swipe down to close
  (always also a visible close button).

## Touch
- Targets at least 44×44 px (48 on Android-heavy audiences) with 8 px between neighbours; enlarge small icons'
  hit area with padding, not the icon.
- Every gesture has a visible alternative (a button for swipe-to-delete).
- `touch-action: manipulation` on controls (no double-tap zoom delay); `overscroll-behavior: contain` in sheets
  and inner scroll areas; horizontal carousels `touch-action: pan-y` so vertical scrolling still works.
- Hover effects only under `@media (hover: hover) and (pointer: fine)` so they don't stick after a tap.

## Viewport
- `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">`.
  Never `user-scalable=no` or `maximum-scale=1`: fix the cause instead (usually inputs under 16px).
- `100dvh` for full-height app shells, `100svh` for heroes; never `100vh` on phones.
- Safe areas: `padding-bottom: max(16px, env(safe-area-inset-bottom))` on bottom bars; same for notches.
- No horizontal scroll at 320 px wide. Long words and URLs wrap (`overflow-wrap: anywhere`).

## Content
- One column; the most important thing first; collapse secondary detail.
- Tables become cards or a list with the two key values on phones; or keep the table with a sticky first column
  and horizontal scroll inside it (never the page).
- Images with explicit width and height (no layout jump) and `sizes` set.
