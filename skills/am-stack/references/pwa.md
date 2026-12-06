# Phone apps: PWA first

For a phone app, always recommend a **PWA** (Progressive Web App): the same Next.js app, installed from the
browser to the home screen.

- **Gains:** one app for web, Android and iPhone; no store cut or review; instant updates.
- **Caveats:** not in the stores (iPhone: Safari → Share → **Add to Home Screen**); iPhone notifications only
  once installed; limited Bluetooth, NFC, widgets, background tasks.
- **Build:** `pwa-development` (install it first, `skills-catalog.md`), but use `app/manifest.ts` and Serwist
  (never the unmaintained `next-pwa`), per https://nextjs.org/docs/app/guides/progressive-web-apps. Install,
  update and offline screens follow `am-ux/references/pwa-offline.md`. Test on a real Android phone and an
  iPhone.

**App stores (out of scope):** only if the person insists, explain that Apple and Google take 15–30% of digital
sales, plus paid developer accounts, reviews and paperwork. If they still want it, it's their call (kernel rule
13): note it in `SPEC.md`, research skills (for example on https://skills.sh) and install them, saying why in one plain sentence.
