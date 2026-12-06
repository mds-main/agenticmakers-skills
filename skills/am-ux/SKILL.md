---
name: am-ux
description: World-class UX on phones and computers. Gives every screen one clear main task, phone layout first with the main action in thumb reach, desktop layout that uses the width, forms built for on-screen keyboards and autofill, unified empty, loading, error and offline states, instant feedback, accessibility, translation resilience and a real-phone check. Works with mobile-native and web-design-guidelines. Use for any screen, form or flow, before publish or for mobile issues.
license: MIT
metadata:
  version: "4.3.0"
  author: Agentic Makers
  homepage: https://agenticmakers.app/en/quality
---

# UX: easy on a phone, fast on a computer

People judge an app in seconds, mostly on a phone. Good UX here means: they know what to do, they can do it
with one thumb or with the keyboard, the app answers instantly, and nothing leaves them stuck. Looks are
`am-design`'s job (and the person's taste); this skill makes any look work.

## For every screen or flow

1. **One main task.** Write it in one line ("add an expense in under 10 seconds"). The main action is the most
   visible thing on the screen, and there is only one.
2. **Phone first** (`references/mobile.md`): main action within thumb reach, targets at least 44×44 px, no
   horizontal scroll, safe areas respected, inputs at 16px or more. Then **the computer**
   (`references/desktop.md`): use the width (two columns, side panels), keyboard paths, hover as a bonus never a
   requirement.
3. **States as a system** (`references/states.md`): empty (with one next step), loading (skeleton or spinner by
   the rules), error (what happened, what to do, nothing lost), success, offline, partial.
4. **Forms** (`references/forms.md`) whenever there's input.
5. **Feedback and speed** (`references/performance.md`): every tap answers within 100 ms; slow work shows
   progress; optimistic where safe.
6. **Words** (`references/microcopy.md`): plain, specific, verbs on buttons, in the person's language; text
   that fits when translated (`references/i18n.md`).
7. **Access for everyone**: real buttons and links, labels on every input, visible focus, alt text, colour never
   alone, reduced motion respected, zoom never disabled.

## Use the specialist skills with a task

- `mobile-native` — anything on phones (keyboard, viewport units, touch, scrolling, safe areas). Ask it about the
  concrete screen; never invoke it bare.
- `web-design-guidelines` — the review: run it on the changed files before pushing.
- Phone app installs, updates and offline: `references/pwa-offline.md` (with `pwa-development`).

## Before saying a screen is done

Check each screen yourself as you build it (screenshots at phone and computer widths in a browser the person
doesn't see, keyboard paths, states), because they see the app only once it does everything in the spec (kernel
rule 4). At the first preview, run `references/real-device-check.md`: on a real phone (not only the browser's
device emulation), with the keyboard on a computer, and a 30-second screen-reader pass. Say which checks you did
yourself and ask them to try the rest on their phone (`real-device-check.md`).

## References

- `references/mobile.md` — thumb zone, navigation, sheets, safe areas, viewport units, touch.
- `references/desktop.md` — width, density, keyboard, focus, hover, shortcuts.
- `references/forms.md` — labels, autofill, keyboards, validation, long forms with the on-screen keyboard.
- `references/states.md` — empty, loading, error, success, offline, destructive actions.
- `references/performance.md` — perceived speed: budgets, optimistic updates, prefetch, layout stability.
- `references/microcopy.md` — interface text that helps.
- `references/i18n.md` — text expansion, right-to-left, Chinese and Japanese, formatting.
- `references/pwa-offline.md` — install prompts, updates and offline in an installed app.
- `references/real-device-check.md` — the final check, with what to ask the person.
