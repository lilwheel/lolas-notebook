# Phase 2: a notebook in pixels, and reading for someone

**Status: both parts are built. Ceej still has to try them on his iPhone and iPad.**
Settled with Ceej on 30 December 2026. The rules in phase-x-0-lolas-notebook.md still hold,
except where this file changes them.

## Why
The notebook should belong to the same world as the table. And a player should be able to use the
app to read three cards for a person sitting in front of them (the client).

## Not doing
Nothing online, no accounts, no typed questions. No names for the three places. No reversed cards.
Readings never touch the daily card or the notebook, and are not stored after leaving.

## Part 1: small changes and the notebook
- "Sound off" becomes a pixel speaker, in the same gold.
- The "Open notebook" button goes. Tapping the notebook opens it. A keyboard or a screen reader
  finds an invisible button lying on the notebook.
- Pixels for the notebook's paper, edges, frames, titles, numbers and buttons. Pages fade in.
- **Long text stays in Kalam and Alegreya.** Ceej chose this, because long text must be easy to read.

How it is made: `picture/light.ts` holds the lamp's steps, shared by the table and the paper.
`picture/letters.ts` holds a 5 x 7 alphabet drawn for this app. `picture/paper.ts` draws the page.
`ui/pixels.ts` turns them into page elements, sized by one CSS value, `--px`.

## Part 2: reading mode
1. "Reading mode" sits at the upper right. The notebook, the loose sampaguita and their
   shadows fade in place. Specks drift up from them and end in a small burst. The deck slides to the
   side. A little over a second.
2. The lamp and the Santo Nino stay where they are, and the garland at his feet stays.
3. The client shuffles once and cuts once, as in the daily draw. That is how readings are usually done:
   shuffle, cut in three, put the piles back together, then take the cards off the top.
4. The card comes up with no writing. "Show meaning" brings up its meaning and Lola's words. It is
   off again for each new card.
5. "Place on the table" sets it down. The next two come straight off the
   top of the same deck, by tapping it, so no card repeats.
6. The three cards lie in a row, a little smaller, because three at full size don't fit across an
   iPhone. Tapping one shows it large. Small cards are lettered again with their number and name.
   A "New reading" button clears them and starts again.
7. After the third, a pixel save icon appears at the lower right. It makes a clean picture of the
   table and the cards, without buttons, and uses the same share menu as the daily card.
8. "Back to daily reading" sits at the upper right in this mode, and everything fades back in.
9. With reduced motion on, things change places at once. Every step works by keyboard.

## Guide text, in both modes
A second icon under the speaker turns the text at the bottom off and on. The phone remembers it.
- Off hides the lines and every button that touching the table can do instead. The rest stay, such
  as "Show meaning" and "Keep this card".
- The daily card then skips the two lines about the question, and the cards can be held at once.
- Lines that matter always show: the home screen offer, and anything that went wrong.
- A keyboard or a screen reader still finds everything.

## Easier taps, in both modes
- At the start of the daily card, a tap anywhere moves the lines on. It does the same as the first
  button. The notebook, the Santo Nino and the corner icons still answer for themselves.
- The notebook's X is a tab on the page's own upper right corner, however wide the screen is.
- The cut has an Undo. It puts back the last pile picked, until the third one. Then the card is saved.

## Settings
Corner icons are gold when on, and grey with a cross when off. A wheel under them opens Settings:
- **Volume.** Moving it up turns the sound on. All the way down turns it off.
- **Animation.** A slider with three stops:
  - **90s:** the original. 24 pictures a second, big pixels, slow on purpose.
  - **HD-2D:** the middle, and where everyone starts. The table stays in big pixels. Cards, embers and
    dust are drawn over it at full sharpness, as often as the screen can show, with soft shadows and
    a glow from the lamp. Everything takes a little over half the time.
  - **Fade:** nothing moves. Every change is one quick fade. If the phone asks for less motion, it
    starts here until they choose.
- **How the shuffle works.** A small note. If the rules of the draw change, change the note too.

The phone remembers the volume and the animation. The sound itself always starts off.

## Hidden: the Santo Nino topples
Tap him while the table is quiet and he tips over at once, towards the lamp. The dust near the lamp
stops for about a second, then hurries over and clumsily stands him up again. He never breaks and
his face never changes: the joke is on the helpers. With animation off he stays standing. Nothing on
screen hints at it. The timing is in `picture/tumble.ts`.

## Approaches considered
- **Notebook:** drawing whole pages on the canvas would lose text size settings, scrolling and
  screen readers. Pixel filters over the web page blur the text. Chosen: real page elements, with
  pixel drawings for everything but long text.
- **Reading mode:** a separate page would lose the change of table. Adding it to `ritual.ts` would tangle two
  sets of rules. Chosen: `reading.ts` beside `ritual.ts`, with the shuffle, cut and turn they share
  in `ceremony.ts`.

## Done when
- [ ] Both parts look and feel right to Ceej on his iPhone and iPad.
- [x] Notebook works by keyboard, with large text, sideways, and with reduced motion.
- [x] Every card name, number and button has all its letters (tested).
- [x] A reading never repeats a card, and the piles go back in the order picked (tested).
- [x] A reading leaves the saved daily progress exactly as it was (checked in the browser).
- [x] Leaving halfway and turning the phone behave. Reloading goes back to the daily card.
- [x] The saved picture shows three cards and no buttons.
