# Build plan

**Status: approved by Ceej, 30 December 2026.** Written 30 December 2026.

What to build is in phase-x-0-lolas-notebook.md. This page only says in what order, and what I
found when I played the mock-up at iPhone and iPad sizes.

## The order

1. **The rules, with no pictures.** The shuffle, the cut, one kept card a day, new cards first,
   midnight. Tested over thousands of pretend draws and a pretend 22 days.
2. **The words.** All 22 cards go into one content file, made from card-text.md, with sources
   from card-stories.md.
3. **The table.** Lamp, notebook, deck, sampaguita, Santo Niño, and the light and shadows.
4. **The ritual.** Ask, hold, float, cut, choose, flip, the dark, the writing. This gets the most
   time.
5. **The notebook.** The 22 spaces, the pages, Keep, and the X.
6. **Saving a picture, and sound.**
7. **Installing and offline.**
8. **Buttons only, keyboard only, large text, screen reader, reduced motion.**

Then Ceej tries it on his iPhone and iPad.

## What I'd do differently from the mock-up

- **Keep is hidden on iPhone.** The writing is longer than the screen, so you have to scroll to
  find "Keep this card". I'd hold "Keep this card" and "Save a picture" in a quiet line at the
  bottom, always in view, once the writing has appeared.
- **The order is set by the shuffle.** The mock-up picks the three top cards after the cut. The
  real one sets them during the shuffle, as the plan asks.
- **The embers follow Ceej's notes of 30 December 2026.** They're already in the mock-up and in the
  animation guide.

## Good to know

- **iPhone and iPad will have separate notebooks.** There are no accounts, so a card kept on one
  won't appear on the other.
- **Safari can clear the notebook after 7 days without a tap on the site.** Apple's browser team
  says apps on the home screen are exempt from that rule. They can still lose data in rarer
  cases, such as a very full phone. So the app will say that installing is the safer way to keep
  the notebook, not that it can never be lost.
  Sources: https://webkit.org/tracking-prevention/ and
  https://webkit.org/blog/14403/updates-to-storage-policy/
- **Some things can only be tested after it's live.** Offline use and the iPhone share sheet need
  a secure web address, which the home Wi-Fi test doesn't have. The look, feel, sound and drawing
  can all be tested at home. The rest gets tested on the real address, right after Ceej merges.
- **Android stays untested on a real phone.** I'll test at Android sizes on this computer, and
  say so in the final report.

## Tools

TypeScript and Vite, as the plan says. Nothing else is added: the tests use what comes with Node,
and the offline part is written by hand.

## Before it goes public

Open every source link. The research notes say many were only checked through summaries.
