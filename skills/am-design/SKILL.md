---
name: am-design
description: Gives each app a look of its own instead of the generic AI style. Agrees one visual direction with the user (their named style always wins), writes DESIGN.md tokens (colour, type, spacing, radius, elevation, motion, voice) and a signature element, applies tokens once in code and checks every screen against AI design tells. Works with frontend-design and emil-design-eng. Use during the spec, before any screen, for a redesign, brand, theme or dark mode, or when an app looks generic.
license: MIT
metadata:
  version: "4.3.0"
  author: Agentic Makers
  homepage: https://agenticmakers.app/en/quality
---

# Design: one look of its own, written down

Most AI-built apps look alike because the agent falls back on the same defaults every time. This skill makes
the look a decision, taken once with the person **during the spec** (it's part of what they approve), written in
`DESIGN.md`, and followed on every screen from the first one. Use it without being asked whenever a screen is
built or changed (kernel rule 14): the first thing the person sees must already look like *their* app.

## The person's taste comes first

- **They name a style, a brand, a reference or colours** ("like Notion", "brutalist", "pastel", "our logo's
  green", "dark like a code editor"): that is the direction. Don't debate taste and don't steer it towards
  yours. Translate it faithfully into tokens. If something in it would make the app hard to use (low-contrast
  text, tiny tap targets, motion that can't be turned off), say so once, in one plain sentence, and offer the
  closest version of *their* style that works; they decide.
- **They're unsure or say "you choose"**: run the short discovery below and recommend.
- An app that already exists keeps its look unless they ask for a change (`am-adopt`).

## Discovery (only when they have no preference; three questions at most)

Ask one at a time, each with a suggested answer they can accept:

1. Who uses it, and where? (on a phone in a hurry, at a desk for hours, once a month…)
2. Three words for how it should feel. (calm, playful, precise, warm, bold, trustworthy…)
3. Something they love the look of: a website, an object, a place, a magazine, a film.

Then propose **two clearly different directions** (`references/directions.md`), each as: a name, one sentence,
the palette in words, the type pairing, and the one signature element. Recommend one and say why in one line.
They pick (or mix).

## Write DESIGN.md

Use the template in `references/tokens.md`: direction and why, colour roles (light and dark), type (faces,
scale, weights), spacing, radius, borders and elevation, motion, icons, imagery, voice of the interface text,
the signature element, and a short do/don't list. Keep it under one screen; it's the brief for every screen.

## Apply it

1. Put the tokens in one place (CSS custom properties in `app/globals.css`, or the Tailwind theme); components
   use tokens, never raw colour values or one-off sizes.
2. Self-host the fonts (`next/font`), at most two families plus a mono if needed.
3. Build screens with `frontend-design`, and polish details and motion with `emil-design-eng`. Always give them
   a concrete task ("design the empty dashboard following DESIGN.md"), never a bare invocation.
4. Usability is `am-ux`'s job: every screen also passes its checks on a phone and a computer.
5. Icon sets, fonts and other interface libraries are your choice (kernel rule 13): pick what fits `DESIGN.md`
   and install it without asking. The person decides the look, never the tools behind it.

## Review every screen before anyone sees it

The person sees the app only once it does everything in the spec (kernel rule 4), so review each screen as you
build it, in a browser or tool they don't see (a headless screenshot, a background tab), at phone and computer
widths. Run `references/anti-generic.md`: if three or more tells show up and the person didn't ask for them, fix
them. Before the first preview, review every screen again, together with `am-ux`'s checks. At the preview, ask
one question: "Does this feel like *your* app?"

## References

- `references/directions.md` — finding a direction from a few words; contrasting pairs to propose.
- `references/tokens.md` — the DESIGN.md template and how to turn it into CSS variables.
- `references/anti-generic.md` — the tells of AI-made interfaces and what to do instead.
- `references/type-and-colour.md` — type scales, pairing, colour roles, contrast, dark mode.
- `references/motion.md` — when to animate, durations and easing, reduced motion.
- `references/credits.md` — sources and licences of the ideas adapted here.
