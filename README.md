# Lola's Notebook: start here

**Ceej:** you don't need to read this file. Open Claude Code in this folder and send:

> Read README.md and start.

Claude Code will tell you what it's doing, and ask you for one thing at a time.

Everything below is for Claude Code.

---

## What this is

A small, free web app. People ask a question, shuffle a floating deck, draw a tarot card, and
read what Lola wrote about it. The first card of each day can be kept in her notebook, *Mga
kwento ni Lola*, until all 22 are there.

The app is built and works on this computer. The unticked steps below are what's left.

- `npm install` once, then `npm run dev` to work on it.
- `npm run check` runs every check and makes the finished version in dist/.
- `npm run phone` opens the finished version to phones on the same Wi-Fi.
- `npm run content` remakes the card words after docs/card-text.md changes.

## How to guide Ceej

He wants you to lead. He knows what he wants, and he isn't a developer.

- **One thing at a time.** Ask one question, or give one step. Then stop and wait.
- **Plain, short words.** Say what you need, why, and what you suggest.
- **Always offer a default**, so he can just say "yes".
- **Never tell him to edit a file or run a command** if you can do it for him.
- For websites, give the exact page and button names. Check them against the site's current
  help pages first. When he says he's done, check that it worked.
- If he says something looks or feels wrong, believe him. Fix it before moving on.
- Be honest about problems. If one of his ideas would hurt the app, say so once, with the
  reason, then do what he decides.

## The order of work

Read [the plan](docs/phase-x-0-lolas-notebook.md) in full first. Where the two disagree, the
plan wins. Tick these off here as you go, so the next session knows where to carry on.

- [x] **0. Check the folder.** Run through "What's in here" below. If something is missing,
      name it and stop. Check that Git and Node are installed, and help him install them if not.
- [x] **1. Ask A1** (below).
- [x] **2. Plan.** Play the mock-up in a browser. Write a short plan in plain words.
      **STOP: he approves it.**
- [x] **3. Build**, in the order the plan sets.
- [x] **4. Look and feel.** Give him a way to open it on his phone over his home Wi-Fi.
      **STOP: ask A2 and A3.**
- [ ] **5. Lola's words.** **STOP: ask A4.**
- [x] **6. GitHub.** **STOP: ask A5 to A7**, then walk him through the set-up. Nothing leaves
      his computer before A5 is answered.
- [ ] **Phase 2.** Follow [its plan](docs/phase-2-reading-mode.md). It comes before step 5, because Ceej
      paused Lola's words for it.
- [ ] **7. Finish.** Run every check in section 9 of the plan. Open a pull request.
      **STOP: he tests it and merges it himself.**
- [ ] **8. After it's live.** Open the real address, check it works, and give him the link.
      Then replace this README with a short public one, and move these instructions to
      docs/how-we-work.md.

## What to ask him

Ask each one only when its step comes. Write the answer and the date in docs/decisions.md.
Create that file with the first answer. Never ask twice.

| | Ask | If he isn't sure |
|---|---|---|
| **A1** | Which phones can you test on: iPhone, Android, or both? | Test on what he has. List the other as untested |
| **A2** | How do the shuffle, the lights and the reveal feel on your phone? Is anything slow, or too much? | Ask what he'd change first |
| **A3** | People can draw again as often as they like. Does that make each card feel less special? | Keep it |
| **A4** | Lola's words are drafts. Show them five cards at a time and ask which ones don't sound like her. Put his changes in docs/card-text.md for him | Keep them, and note that he hasn't checked them |
| **A5** | This repo will be public. Is it all right to share the game's card art in it? It comes from your private game | **Don't assume yes.** Use plain placeholder cards until he decides |
| **A6** | What's your GitHub username, and is `lolas-notebook` all right as the name? It becomes part of the web address | Suggest `lolas-notebook`. The username must come from him |
| **A7** | Git puts an email address on every change, and in a public repo anyone can see it. Shall I use GitHub's private address for you? | Yes, use the private address |

He may also send drawings at any time. See "Drawings" below.

**Never ask for** a password, an access token or a payment. This project needs none of them.
If GitHub asks him to sign in, he does that himself, in the browser.

## What's in here

| Path | What it is |
|---|---|
| CLAUDE.md | The rules you load every session |
| docs/phase-x-0-lolas-notebook.md | The plan: what to build, and when it's done |
| docs/phase-2-reading-mode.md | The second plan: the pixel notebook, then reading for someone |
| docs/lolas-notebook-mock-up.html | The mock-up he has played and likes. Match it. Don't build on its code |
| docs/animation-guide.md | How things move, the light, the particles, and the limits |
| docs/card-text.md | What every card says on screen |
| docs/card-stories.md | The longer history, and the sources behind it |
| docs/reversed-cards.md | Research for a later phase. **Don't build it now** |
| art/cards/ | 22 cards and the card back, 64 x 112 each |
| art/notebook/ | Stand-ins for the notebook cover, open notebook and app icon |
| src/ | The app: rules/, content/, picture/ and ui/ are kept apart. ceremony.ts, ritual.ts (daily) and reading.ts join them |
| scripts/, tests/ | Makes the content file and the icons, and checks everything |
| fonts/ | Alegreya and Kalam, with their open licences |
| for-ceej/ | Three pages he can draw on. Never goes to GitHub |

## Drawings

Everything has a stand-in, so drawings are never a reason to wait.

**The cards.** He draws these in the workbook that belongs to his game, not here. Once a
finished card is 64 x 112, copy it over the file with the same name in art/cards/.

**The notebook cover, open notebook and app icon.** He draws on the pages in for-ceej/ and
gives the whole page back as a PNG with the same name. Cut out the frame, then reduce it to
the real size with clean pixels:

| Page | Frame starts at (x, y) | Frame size | Real size |
|---|---|---|---|
| notebook-cover | 1236, 130 | 1056 x 1408 | 96 x 128 |
| notebook-open | 1012, 386 | 1280 x 896 | 160 x 112 |
| notebook-app-icon | 1140, 258 | 1152 x 1152 | 64 x 64 |

The page is 2388 x 1668. If a drawing comes back at another size, scale these numbers to match.
Keep to the 14 colours the cards use, and show him the result beside his drawing.
