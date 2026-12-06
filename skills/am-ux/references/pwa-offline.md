# Installed apps (PWA): install, update, offline

- **Install prompt:** never on the first visit. Offer it after a moment of value ("Add it to your home screen to
  open it like an app"), as a dismissible banner. iPhone: show the steps (Safari → Share → **Add to Home
  Screen**) because there's no automatic prompt.
- **Standalone look:** `display: standalone`, `theme_color` matching the tokens, safe areas respected, no browser
  bars, so navigation must be complete inside the app (a back button where needed).
- **Updates:** when a new version is ready, show "A new version is ready · Reload" instead of reloading under the
  person's feet; never lose what they're typing.
- **Offline:** an offline page that says what still works; cached recent data shown read-only with its age;
  actions queued and sent later where safe, with a visible "waiting to send" state.
- **Notifications:** ask only after the person turns on something that needs them, explaining what they'll get.
- Build details: `pwa-development` and `am-stack/references/pwa.md`.
