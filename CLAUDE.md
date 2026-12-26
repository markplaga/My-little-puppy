# My little puppy (page title: Pocket puppy)
Static files, no build step. `npm start` serves it, `npm test` checks it in a headless browser. Made from My little kitten: `world.js`, `lens.js`, `sdf.js`, `gift.js` and the interface are nearly the same there.

- 1 unit = 10 cm, y up, the puppy faces +z and its left is +x. Every bone rests unturned.
- `src/puppy.js` builds the body from smooth shapes (`src/sdf.js`) on `src/skeleton.js`; `src/fur.js` holds the fur, skin and eye shaders.
- `src/rig.js`: a pose is about 60 named numbers with springs; it does leg IK, real steps, tail, gaze, breathing. `flop()` swings hanging ears (two joints a side, `ear` and `flap`); `wagT` and `pantT` are set by the mind, not by actions. `src/actions.js`: the tricks. Actions only set targets; an optional `end` cleans up when one is cut short.
- `src/mind.js`: moods, wandering, attention, fetching, tugging, taking treats. `gait()` must reset every target that `attend()` adds to, or it adds up frame after frame. `src/toy.js`: tennis ball, tug rope, bone biscuit; `ball.mouth` and `rope.grab` are functions that say where the mouth is while it holds on. `src/talk.js`: thoughts, understanding and the prompt for Claude. `src/voice.js`: barks, whines, howls and panting, all synthesized.
- `src/world.js`: the places and light. `src/lens.js`: depth of field and tone. `src/app.js`: camera, touch and panels.
- `?fixed` stops automatic quality changes, `?n=` sets the strand count, `window.puppy` is a handle for tests.
- The page must work inside a claude.ai artifact: load nothing from other sites except Google Fonts.
- Models and light data are packed as `.js` with `tools/pack.py`: the artifact host does not give `.glb` or `.bin` files to public visitors.
- `src/gift.js`: the puppy as a present (box, ribbon, opening, bow it wears). Words come from `<script id="gift" type="application/json">` or `#gift&to=&from=&note=&pup=`. Never put a real person's gift words in this repo.
- Breeds are data in `C` in `src/puppy.js`: colors, `pattern` (a branch in `paint()`), `ears` (`hang` or `stand`), `earLen`, `earWide`, `earFur`, `muzzle`, `fluff`, `curl` of the tail. A new breed also needs `assets/<id>.webp`.
- `cabin` has a dog bed (`world.bed`, passed on as `mind.bed`). `Mind.start` puts `bedin` or `bedout` in front of a trick when it belongs on the other side of the rim (`COSY` lists what is done in bed), and keeps the trick in `after`. The bed is a block with `bed: true`, which an action may cross only with `free` set. A present never opens there: the box would stand in the bed.
- Fur: about half the strands are underfur (`aD.w` = 1: short, curly, paler by the coat's `under`), the rest guard hairs; `lock()` makes neighbors lean together. Tips fade out through `alphaToCoverage`, which needs the lens's multisampled target. Strand counts are in `src/app.js`; slow devices thin out on their own.
