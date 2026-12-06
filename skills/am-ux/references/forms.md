# Forms

## Every field
- A visible label (placeholder is an example, not a label). Group related fields.
- The right keyboard and autofill: `type="email"`, `type="tel"`, `inputmode="numeric"` for codes,
  `autocomplete="email"`, `"name"`, `"street-address"`, `"current-password"`, `"new-password"`,
  `"one-time-code"`; `enterkeyhint` ("next", "send", "search").
- Inputs at 16px or more on phones (smaller makes iPhones zoom in).
- Never block paste; don't auto-capitalise or autocorrect emails, codes and usernames.
- Ask only what's needed now; optional fields marked "optional" (not the required ones with asterisks).

## Validation
- Validate on submit and on leaving a field, not on every keystroke; clear an error as soon as it's fixed.
- Errors next to the field, in words that say how to fix it ("Use at least 8 characters"), plus a summary at the
  top for long forms; focus moves to the first error.
- Keep what they typed after an error, always. Validate again on the server (the kernel's 4.1).

## Long forms on a phone
- Split into short steps with a progress indicator ("Step 2 of 4") when there are more than ~6 fields; save
  progress so leaving doesn't lose work.
- The focused field must stay visible above the on-screen keyboard: rely on `interactive-widget=resizes-content`
  and scroll the field into view on focus if it's hidden.
- A sticky submit bar sits above the keyboard and the safe area; it never covers the field being typed.
- Pickers: native date and time inputs on phones; a calendar only when people need to see the month.
- Warn before leaving with unsaved changes.

## Buttons
- One primary button per form, labelled with the outcome ("Create account", "Send invoice"), not "Submit".
- Disable only while submitting, with a spinner in the button; prevent double submission.
