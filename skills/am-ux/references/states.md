# States as one system

Design these for every list, page and action, with the same look across the app.

| State | What the person sees |
| --- | --- |
| **Empty (first use)** | What will appear here, why it's useful, and one clear next action ("Add your first expense"). Maybe an example. |
| **Empty (no results)** | What was searched, a way to widen it or clear filters. |
| **Loading < 300 ms** | Nothing extra (avoid flashing a spinner). |
| **Loading 0.3–2 s** | A skeleton that matches the final layout (no jump when content arrives). |
| **Loading > 2 s** | Progress with words ("Generating your summary… about 20 seconds"), and a way to cancel or leave. |
| **Error** | What happened in plain words, what to do (Try again / go back), nothing typed lost, a short reference id for unexpected errors. Never a stack trace. |
| **Partial** | Show what loaded; mark what failed with a retry for that part only. |
| **Success** | Confirm in place (a short message or the new item highlighted); no modal that needs dismissing. |
| **Offline** | A calm banner; what still works; queued actions sent when back online. |

## Destructive actions
- Prefer undo (a 5–10 second "Undo" after deleting) over a confirmation dialog for everyday deletions.
- Confirm only when it can't be undone, naming the thing ("Delete 'Trip to Rome' and its 12 photos?") with a
  danger-coloured button labelled with the action.

## Optimistic updates
- For small, likely-to-succeed actions (like, tick, rename), show the result immediately and roll back with a
  clear message if the server says no. Never for payments or anything irreversible.
