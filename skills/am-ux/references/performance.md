# Perceived speed

- **Budgets:** feedback to a tap or click within 100 ms (pressed state, spinner in the button); a screen change
  within 1 s; anything longer shows progress (see `states.md`).
- **Keep old content visible** while new content loads (stale-while-revalidate); never blank the screen.
- **Prefetch on intent:** links in view or hovered (Next.js `<Link>` does this); preload the next step of a flow.
- **Optimistic UI** for small actions (`states.md`).
- **Layout stability:** explicit image and video sizes, reserved space for late content, fonts with fallbacks
  that match metrics; no banner pushing content down after load.
- **Core Web Vitals** as the check: LCP < 2.5 s, INP < 200 ms, CLS < 0.1 on a mid-range phone on 4G
  (`vercel-react-best-practices` for the code side).
- **Spinners:** a slightly fast-spinning spinner feels quicker than a slow one; progress bars that move steadily
  feel quicker than ones that jump.
