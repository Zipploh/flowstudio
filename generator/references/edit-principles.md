# Short-form editing principles (read before writing plan.json)

Adapted from TakeOff-Team/claude-shortform-video-editor (`references/principles.md`, `clipping.md`, `qa.md`, MIT), rewritten for FlowStudio's job folder, HyperFrames build and safe zone. The founder's style (`data/styles/<slug>/style.md`) decides how it looks; this file decides how an edit works.

## The one rule: show what is being said, the moment it is said
- Every visual exists to make the viewer understand faster. Say "fixed package" and the package card appears; say "34" and the number is on screen, on that word.
- **Start each graphic on the word that names its thing** (use the word timings in `work/cutlist.json` / `transcript.json`), not at the start of the beat.
- **Show the literal thing**: the real screen, the real list, the real number. Not a generic icon.
- **Never decorate.** If nothing literal fits a line, show the face. A face beat is never wrong; a wrong graphic always is.

## Hook (first 1.5 s)
- Frame 0 is a picture of the first sentence: the founder already talking with the hook headline, or the literal thing named.
- No logo, no title card that only repeats the words, no slow zoom.

## Pace
- A change every ~1.2-2.5 s (median ~2 s in the references). Split a long sentence at its natural halves; each half can get its own visual.
- **Something moves inside any beat over ~2.5 s**: a list row, a counter, a mark drawing on, a punch-in.
- **Face breathers**: give the face 0.8 s+ between graphic runs. Viewers follow people.
- Never the same layout twice in a row unless it is a deliberate sequence. Hard cuts on the word, no crossfades.

## Real beats fake (order of preference)
1. The founder's own screen recordings and B-roll (`input/broll/`)
2. Real screenshots of the real thing
3. A built motion-library graphic using the script's real words and numbers
4. An icon, only when it IS the noun
Never invent numbers, names, reviews or results. Never use film/TV or other people's footage.

## Restraint
- One accent colour, one caption style, one canvas, one or two fonts.
- Big, few words; a graphic reads in under a second. If it needs a paragraph it is two beats.

## Clipping (what cutlist.py must achieve; check with verify_cut.py)
- Follow the script in order. A take in the founder's own words still counts: keep what they said.
- The LAST clean take of each line wins.
- **Nothing said twice**: no line, phrase or word repeated in the cut.
- **No dead space**: no pause over ~0.12-0.15 s anywhere, inside a take or between takes.
- No stutters, false starts, uh/um, laughs, breaths, clicks.
- The very last word keeps its full tail.

## Captions
- 1-3 words at a time at natural breaks; never end a caption on a weak word ("the", "to", "your", "a").
- Names and brands spelled right; a wrong word on screen is worse than none.
- Off the mouth, inside the safe zone (1080x1920: y 230-1440, right 230 px clear).

## Ending
- End on the CTA line on the face, CTA on screen. Keep the last syllable.
