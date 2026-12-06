# Before a screen is done

## On a real phone

Before the push: the dev server on the same Wi-Fi (`npm run dev -- -H 0.0.0.0`, then `http://<the computer's
local IP>:3000` on the phone). After it: the live address.

- [ ] The main action is reachable with one thumb; nothing important hides in the top corners.
- [ ] Typing in each field: the right keyboard, autofill works, the field stays visible above the keyboard, the
      page doesn't zoom.
- [ ] No horizontal scroll; nothing under the notch or the home bar.
- [ ] Rotating the phone or the keyboard opening doesn't break the layout.
- [ ] Slow network (the person can try on mobile data): loading states show, nothing jumps.

Device emulation in a browser checks layout only, never touch, keyboard or safe areas: say which items you
checked yourself and which the person confirmed.

## On a computer
- [ ] Tab through the screen: order makes sense, focus always visible, Escape closes overlays, Enter submits.
- [ ] 200% zoom: still usable.
- [ ] Wide window: the layout uses the space sensibly.

## For everyone
- [ ] Screen reader for 30 seconds (VoiceOver: Cmd+F5 on Mac; TalkBack or VoiceOver on the phone): headings,
      buttons and fields are announced with sensible names.
- [ ] Every state from `states.md` exists for this screen.
- [ ] `web-design-guidelines` review on the changed files: fix what it finds or explain why not.
