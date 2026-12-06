# Motion

Motion explains change (where something came from, what it became); it is never decoration.

- **How often it's seen decides:** actions done many times a day (typing, opening a menu with the keyboard)
  get no animation or almost none; rare moments (first success, onboarding) can have more.
- **Durations:** press feedback 100–160 ms; small UI (dropdowns, tooltips) 150–250 ms; panels and sheets up to
  300 ms. Longer feels slow.
- **Easing:** ease-out for things entering and responding; never ease-in for interface motion. Prefer a custom
  curve defined once as a token.
- Animate `transform` and `opacity` only. Popovers scale from where they were opened, never from `scale(0)`.
- Let animations be interrupted (a second tap reverses, doesn't queue).
- `prefers-reduced-motion: reduce`: replace movement with an instant change or a short fade.
- No scroll-triggered fade-and-slide on every section and no hover lift on every card unless the direction is
  built around it.

Detail and examples: `emil-design-eng` (give it a concrete task).
