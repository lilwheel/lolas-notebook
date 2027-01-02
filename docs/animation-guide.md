# Lola's Notebook: animation guide

Read with phase-x-0-lolas-notebook.md, and play
lolas-notebook-mock-up.html beside it: every number below is running in there.

**The one idea: the lamp does the magic.** Cards, dust and shadow all answer to one flame.
Nothing glows by itself.

"Sourced" marks something found in the research. "Our call" marks a value we chose by eye,
which can be changed freely. We don't have the exact settings of any of these games.

## 1. What we take from each game

| Game | What it does | What we do with it |
|---|---|---|
| Sea of Stars | Light is worked out live, adds volume and guides the eye. Many small background movements. Animation is the studio's biggest cost. (Sourced) | Light every card by its distance from the flame. Keep the flame and dust always moving a little. |
| Final Fantasy VI era | Floating things hover on an offset while their shadow stays down. Colours can be added together for light, and the picture can be bent line by line. (Sourced, from hardware and hacking notes) | Card and shadow move apart. Dust is added light. The table ripples for a moment as the deck lifts. |
| Chained Echoes | Rebuilds old games as people remember them, not as they really were. (Sourced) | Old limits for the look, modern smoothness for the motion. |
| Octopath-style 2D | Plain effects looked flat until they carried a light that cast shadows. (Sourced) | No effect without the lamp's light and a shadow. |
| Card games such as Balatro | Each card floats on its own rhythm, leans as it moves, and settles with a small overshoot. (Sourced from fan rebuilds, not its developer) | Each card chases its place on a spring. |

We found no detailed study of how FF6 animates its spells, so that row describes the
hardware tricks of the time rather than that game's own method.

## 2. The floating cards

- **Lift:** one card after another, top card first, over about a second. Never the whole
  deck as a block. The flame dips as it starts.
- **Ripple:** the table bends by up to 2 pixels, line by line, while the deck lifts. It is
  gone by the time the ring forms.
- **Ring:** cards further back are smaller, darker and drawn first. It speeds up the longer
  the player holds, up to a limit.
- **Spring:** every card chases its place and never jumps to it. In the mock-up, pull is
  0.045 and keep is 0.8, at 60 steps a second. (Our call)
- **Lean:** cards tilt into their movement, up to about 17 degrees. (Our call)
- **Shadow:** stays on the table, slides away from the lamp, and gets smaller as the card
  rises.
- **Edge light:** a one-pixel warm line on the side facing the lamp, fading with distance.
- **Hover:** each pile bobs on its own timing, about 4 pixels. Never in step.

**Two looks share one set of movements.** This guide describes the 90s look. HD-2D moves the same cards,
embers and dust, 1.8 times as fast, and only draws them differently (`picture/smooth.ts`). Change a
movement once, and both follow.

## 3. Particles

There are two kinds, and both are the colour of the lamp.

**Dust** is always there. 70 motes, one pixel each. A mote shows only where the lamp reaches it.
It drifts slowly, rises above the flame, and is dragged round by the wind of the cards.

**Embers** belong to the cards. There are 220, and none show while the table is at rest.
- **Clearing the table for a reading:** things fade in place, and their shadows with them. Half the
  embers come loose all over them, drift up, and end in one small burst. Nothing spins.
- As the player holds, embers rise from around the lamp and stream towards the cards. Each one
  circles its own card, a little late, so the ring leaves a loose trail of light.
- At the cut, they leave their own cards and hang over all three piles as one loose cloud,
  **behind the cards**. A card always hides the embers it covers. A third fade out here, leaving
  about 147, and the cloud spreads a little past the outer piles. They wander slowly. They never
  split into three groups or circle a pile.
- When the chosen pile's top card is drawn, they burst outward from behind it, each at its own
  speed and angle, and most fade as they go.
- A third of those (49) drift back and stay with the card through the reveal and the reading. They
  wander rather than circle, up to about a card's width beyond each side, and may cross the art.
- So every step leaves fewer: 220 in the shuffle, 147 at the cut, 49 with the card, then none.
- When the card is kept or closed, they scatter and fade in about a second. They never travel
  with the card.
- Each is one pixel. Every second one has a faint cross. A fast one leaves two fading pixels
  behind it. They twinkle at different speeds.

(All counts are our call.) No other colours, no stars, and no sound of their own.

## 4. The flame

- The flicker is three slow waves added together at uneven speeds, so it never visibly
  repeats. Only the tip leans. The base stays still.
- The whole room follows the flame's brightness, by about 3 to 5 percent.
- It dips at three moments: the lift, just before the flip, and now and then for no reason.

## 5. The reveal

It should feel like the card reveal in Project The Sun. **Write it fresh for this app.**
Don't ask Ceej to copy code or files over from the game.

1. The player taps. The flame dips and the card sinks 4 pixels: a breath before the move.
2. It flips sideways, rising a little, in about three quarters of a second.
3. Time stops. The room, the table and the lamp sink to near black.
4. The card rises to the centre at double size, face to the player. One band of lamplight
   crosses it. Hold for a moment: this is where people look at the art.
5. The card moves to the left. On a phone it returns to true size. On a wide screen it stays
   double.
6. The writing appears on the right, line by line: name, meaning, Lola's words, history.
7. Keep it, and the card flies into the notebook. Close it, and the card turns over and goes
   back to the deck. Either way the light comes back.

## 6. Keeping it pixel art

- Everything sits on one low-resolution grid, scaled up by whole numbers.
- Work out movement 60 times a second, but show about 24 pictures a second.
- **Turned cards:** the mock-up turns them live, in steps. For the real thing, draw the
  small floating card back at 9 to 13 fixed angles and pick the nearest, so its edges stay
  clean.
- Pauses matter as much as movement. Keep the holds.

## 7. Limits

- Aim for 24 pictures a second while shuffling on an ordinary Android phone, and never
  under 18. If it's slower, halve the embers first, then the dust, then the ripple.
- When nothing is moving, drop to about 12 pictures a second. Stop when the app is hidden.
- With reduced motion on: no floating, ripple, dust, embers, sweep or line-by-line text. The
  question, cut, card and writing all still work.
- No flashing. The dip is a dimming, never a strobe.

## 8. Check it by looking

- [ ] Freeze any frame. Can you point to where the light comes from?
- [ ] Do shadows separate from the cards as they rise?
- [ ] Does any card snap, pop or jump?
- [ ] Is any dust visible in the dark?
- [ ] Watch the flame for 30 seconds. Can you spot it repeating?
- [ ] Does the reveal give the art a moment before the words arrive?
