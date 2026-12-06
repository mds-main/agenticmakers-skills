# DESIGN.md template

```markdown
# Design: <direction name>

**In one sentence:** <what it should feel like and for whom>. Chosen because <one line>.
**Asked for by the person:** <their words, if they named a style; otherwise "proposed and chosen">

## Colour (roles, light / dark)
| Role | Light | Dark | Used for |
| --- | --- | --- | --- |
| bg | #… | #… | page background |
| surface | #… | #… | panels, sheets, inputs |
| text | #… | #… | body text (≥ 4.5:1 on bg) |
| muted | #… | #… | secondary text (≥ 4.5:1) |
| accent | #… | #… | the main action, links, focus |
| on-accent | #… | #… | text on accent |
| border | #… | #… | dividers, input borders |
| success / warning / danger | … | … | states, never decoration |

## Type
Display: <face>, weights … · Body: <face> · Mono (if any): <face>
Scale (rem): 0.875 · 1 · 1.125 · 1.375 · 1.75 · 2.25 · 3 (adjust the ratio to the direction)
Body line height 1.5–1.6; measure 60–75 characters; numbers tabular in tables.

## Space, shape, depth
Spacing steps (px): 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64
Radius: <0 / 4 / 8 / 16 / full> and where · Borders vs shadows: <which carries structure>

## Motion
Durations: press 100–160 ms · small UI 150–250 ms · panels ≤ 300 ms · Easing: <ease-out curve>
Reduced motion: <what replaces movement>

## Icons and images
<one icon set, stroke width> · <photography / illustration / none, and its treatment>

## Voice
Interface text: <plain, short, sentence case, verbs on buttons; tone in three words>

## Signature
<the one bold thing>

## Do / don't
- Do …
- Don't …
```

## Into code

```css
:root { --bg: #…; --surface: #…; --text: #…; --muted: #…; --accent: #…; --on-accent: #…; --border: #…;
  --radius: 8px; --space-1: 4px; /* … */ --dur-fast: 140ms; --ease-out: cubic-bezier(.2,.8,.2,1); }
@media (prefers-color-scheme: dark) { :root { --bg: #…; /* … */ } }
```

Set `color-scheme: light dark` and one `<meta name="theme-color">` per scheme. Components read only tokens.
When the direction changes, DESIGN.md changes first, then the tokens, then nothing else needs to.
