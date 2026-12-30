# Phase X.0: Lola's Notebook

**Status: ready to build.** Settled with Ceej on 30 December 2026.

Lola's Notebook is a small side project to Project The Sun. People draw one tarot card a
day, learn what it means, read a true story about it, and slowly fill Lola's notebook. It
has **its own public repo**, on GitHub Pages. The game is not touched: it stays private, on
itch.io.

README.md says how to run the work, what to ask Ceej and when. This file says what to build.

## 0. How to run this session

Follow README.md. This is a new project, so there is no earlier code. Don't ask Ceej to copy
code over from the game: whatever resembles it is written fresh here.

There are five stops: the plan, the look and feel, Lola's words, GitHub, and the finish.

## 1. What X.0 must prove

One person can open it on a phone, draw today's card in about a minute, and want to
come back tomorrow. Everything else waits.

## 2. What to build

### The daily draw
1. **Ask.** The deck and closed notebook sit on the table. Before the cards can be touched,
   two short prompts guide the player:
   - "Before you touch the cards, think of what you want to ask."
   - "Not a yes or no. Instead of "Will he call?", try "What should I know about him?""

   They choose "I have my question" or "Nothing today". For "Nothing today", offer "What do I
   need today?" instead. They can also tap the notebook to open it.
2. **Shuffle.** The player presses and holds, and the animation starts. The cards lift off
   the table, float in front of them and shuffle on their own, faster the longer they hold.
3. **Let go.** The cards gather into one floating deck.
4. **Cut.** The deck splits into three piles, hovering side by side.
5. **Choose.** The player picks the order: the first pile tapped goes to the bottom, the next in the
   middle, the last on top. They make one deck again.
6. **Draw.** The top card of that deck slides forward, still face down.
7. **Reveal.** The player taps it and it flips. The room goes dark, and the card comes up
   large in the centre so the art gets its moment.
8. **Read.** The card moves to the left and the writing appears on the right, in this order:
   the card's name, its meaning, Lola's words, then a short piece of history. Sources sit
   behind "Where this comes from".
9. **Answer.** "What do you think the cards said to you?", with one optional line.
10. **Finish.** "Keep this card" puts it in the notebook. "Save a picture" makes a picture. The
    X in the corner closes the card without keeping it.

Rules:
- **Draw as often as you like. Only the day's first card can be kept**, by the phone's local
  date. Never tell people off for drawing again, and don't mention "one card a day".
- On later draws there is no Keep button. A quiet line names today's card instead.
- If they close the day's first card with the X, it isn't lost. The notebook offers "Keep
  this card" until midnight.
- For the day's first draw, new cards come first. Until all 22 are kept, never repeat a kept
  one, so the notebook can be finished in 22 days. Later draws can be any card.
- **The choice is real.** The shuffle sets the order, and the top card of the last pile picked is
  the card. Never pick the card first and fake the cut.
- To keep new cards coming first, only cards not yet found can end up on top of a pile.
  When fewer than three are left, two piles may share a top card. This is for the first draw only.
- Save the card the moment a pile is chosen, before it turns, so reloading can't reroll
  it.
- Missing a day costs nothing. No streaks and no guilt.
- Upright cards only in X.0.
- The question stays in the player's head. Never ask them to type it, and never store it.

### Saving a picture
- A portrait picture, 1080 x 1350: the card, its short meaning, Lola's words, what the player
  wrote if anything, the date, and "Lola's Notebook".
- Don't include their question.
- Made on the phone and never uploaded.
- On a phone, use the system share sheet, which can save to photos. On a computer, download
  it. If neither works, show the picture with "press and hold the picture to save it".
- Wait for the fonts before drawing it. Test the longest line and a 120-letter answer.
- Their answer is also kept with that card in the notebook, on the device only.

### The notebook
- Its name is **Mga kwento ni Lola**, on the cover and on the first page. The app itself is
  still called Lola's Notebook.
- Tapping the notebook on the table opens it. (The "Open notebook" button went in phase 2.)
- First page: 22 spaces, in card order. Kept cards show their picture. Missing ones show a
  dashed outline with the number only.
- Tapping a card opens its page: the card, its date, meaning, Lola's words, what the player
  wrote, and the history. Previous and Next turn the pages.
- A quiet ending when the last card is found.

### Installing it
- An installable web app: manifest, icon, and offline use after the first visit.
- It must still work well as an ordinary web page.
- Ask people to add it to their home screen **before** their first draw. On iPhone,
  the installed app keeps its own storage, so a card drawn in Safari may not carry over.
- Safari can clear a website's saved data if it isn't visited for a while. Check the current
  rule, and say plainly that installing it keeps the notebook safe.
- Never block anyone who doesn't want to install.

## 3. The feel

**You are quietly reading Lola's old notes at a dark table.** She isn't talking to you.
She isn't there. You're alone with what she left behind.

Open docs/lolas-notebook-mock-up.html and play it before planning. It shows the
intended mood, light, pacing and layout. Match the feeling, and improve the drawing. Its
code is a throwaway, so don't build on it.

### The view
- You're sitting at a wooden table, seen from your own seat.
- On the table: Lola's closed notebook, the deck, an oil lamp to one side, a strand of
  sampaguita, and a small Santo Niño on a stand.
- Everything past the table falls into darkness.
- No chair and no sign of another person.

### The light
- **The lamp is the only light**, apart from the embers around the cards. No neon, no moonlight, no glow from anywhere else.
- Every shadow falls away from the lamp. Things further from it are darker.
- The flame wavers gently. Now and then it dips, and the room nearly goes.

### The mood
- Spooky, dim and still. Never a jump scare.
- The Santo Niño is treated with respect. He is a calm presence, never a threat. Don't
  make him move, change his face or use him to frighten.
- Slow on purpose: the question, shuffle, gather, cut, choose, a short pause, the flip, the
  dark, the art, then the words.

### The cards and paper
- Everything looks dated: faded ink, worn edges, a few creases and stains.
- Show the card art in a faded version of its colours. Do this in one step in the code, so the
  original drawings are never changed.
- The notebook's pages are old paper. At the reveal, the writing sits straight on the dark.
  Both look handwritten, and both must be easy to read.
- Card names and Lola's words use **Alegreya**: bold for names, medium italic for her words.
  Everything else uses **Kalam**. Ceej found the earlier cursive font too hard to read.
- Both fonts are in fonts/, with their licences. Bundle them with the app so they work offline.

### The animation
Animation is half of this project. Follow docs/animation-guide.md, and give it real time.

- It should feel like quiet magic. The cards move by themselves. The player only holds,
  lets go and chooses.
- **The lamp does the magic.** Cards are lit by it, cast shadows from it, and dust shows only
  where it reaches. The one exception is the embers, which follow the shuffle and
  scatter when the card is drawn, leaving a few near it. See the guide.
- A press that's too short sets the deck gently back down and asks them to hold longer.
- Holding must never open the phone's own menu or select anything.
- Every step also works with plain buttons and a keyboard: shuffle for me, then left,
  middle or right, then turn the card.
- With reduced motion on, skip the floating and go straight to the cut.
- It must stay smooth on an ordinary Android phone. Test this before Ceej tries it on his phone.

### Sound
- Off until someone turns it on.
- Then: a soft page turn, a card snap, and a faint eerie FM-synth hum, like the game's.

## 4. Content

- On-screen text comes from docs/card-text.md. Turn it into one content file with these fields per
  card: id, number, name, inShort, meaning, lola, history, status (checked or debated) and
  sources. Sources come from the same card in docs/card-stories.md.
- This repo is the main copy. If the game wants the text later, it should take it from here.
- "Debated" stories must sound like gossip on screen. Never show one as settled fact.
- Every story has a small "Where this comes from" link to its sources.
- Don't add, remove or embellish any historical claim. If a line doesn't fit, flag it.
- Lola's lines follow the voice guide's rules for Madam Alam, but the guide has no section for
  Lola. They are drafts until Ceej has read them. Don't rewrite them.
- Some lines describe the picture, such as the jeepney or the perya wheel. If the art changes,
  list the lines that no longer match.

## 5. Art

- The cards are in art/cards/, named like `cards-19-the-sun.png`, with `cards-back.png`. Each is
  64 x 112 pixels. Scale by whole numbers with no smoothing.
- **Ask before making this art public** (A5 in README.md). It comes from his private game.
- Load every image by its file name, so a finished drawing replaces a stand-in with no code
  change. README.md says how his drawings come back.
- Make simple stand-ins for the notebook cover (96 x 128), open notebook (160 x 112) and app
  icon (64 x 64). Draw the table, lamp, sampaguita and Santo Niño in code, as the mock-up does.
- The cards use 14 colours. Take the palette from them, and use it for everything else.
- **The card back must look the same upside down**, so reversed cards can be added later
  without giving themselves away. The current one does. Add a check, so a new drawing can't
  break it.

## 6. How to build it

- TypeScript and Vite, with plain canvas for the table. No game engine.
- No accounts, no server, no tracking. Progress stays on the player's device.
- Handle missing or cleared storage without crashing.
- No new dependency without asking.
- Keep the picture, the rules and the content apart, so the draw can be tested without
  drawing anything.

## 7. Not in X.0

| Later | Why it waits |
|---|---|
| Daily notification (X.1) | A static page can't send one by itself. It needs a small scheduled sender and a stored sign-up for each phone. |
| Reading with several cards | Get the one-card ritual right first. Now planned in phase-2-reading-mode.md. |
| Reversed cards | Planned as a second lap, once all 22 are found. See docs/reversed-cards.md. |
| The other 56 cards | Their stories haven't been researched. |
| A true home screen widget | It needs a native app, and Ceej doesn't want app store fees for now. |

## 8. Hosting: one public repo on GitHub Pages

One repo holds everything, and GitHub Pages serves the site from it. No second repo, no
copying and no access tokens. The game's repo is not involved.

### Setting it up, one step at a time
1. **Create the repo.** Public, empty, under his account. Ask A5 to A7 first.
2. **Send the files up**, on a branch, with a pull request. Before the first push, check that
   for-ceej/ and his own email address aren't in it.
3. **Turn on GitHub Pages**, with GitHub Actions as the source.

Then:
- Run the checks first on every publish. If one fails, publish nothing.
- Publish only when something is merged to main, plus a manual button.
- Set the site's base path to match the repo name, or images and offline use will break.
- Everything in this repo can be read by anyone, including docs/ and the stories. Ceej knows
  and is fine with that. Never put anything from the game's story in here.

The first publish happens after he merges. Don't publish before that.

## 9. Done when

- [ ] A first-time player draws a card in about a minute, with no instructions.
- [ ] Only the day's first card can be kept, and that resets after local midnight.
- [ ] All 22 cards can be kept in 22 days with no repeats, tested with a simulated clock.
- [ ] Drawing again, closing with the X, and keeping later from the notebook all work.
- [ ] Progress survives closing the app and restarting the phone.
- [ ] It works offline after the first visit.
- [ ] It installs on a real iPhone and a real Android phone.
- [ ] The whole ritual can be done with buttons alone, and with a keyboard alone.
- [ ] Reduced-motion settings are respected.
- [ ] The card always matches the pile that was chosen, tested over many simulated draws.
- [ ] Reloading after choosing a pile shows the same card.
- [ ] Text is readable at large phone text sizes, and works with a screen reader.
- [ ] The question comes before the deck can be touched, and is never stored.
- [ ] A picture saves on a real iPhone, a real Android phone and a computer.
- [ ] The animation guide's own checklist passes.
- [ ] Nothing in the scene is lit by anything but the lamp and the embers.
- [ ] Nothing from the game is in the repo, except card art he agreed to share.

## 10. Finish

Make small commits, and judge every check by its exit code. If the same fix fails
twice, stop and write down the problem.

End with a clean-up audit: everything works, no unused assets or
code, no duplicated work, and documentation up to date. Then write the session report,
including anything that felt slow, confusing or dull when you played it.

Open a pull request. Do not merge it. End by telling Ceej, in order: what to test, how to
merge, how to turn on Pages if that is still waiting, and the web address to open.
