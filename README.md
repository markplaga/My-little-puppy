# My little puppy

A lifelike 3D puppy that keeps you company, in the browser. Stroke it, talk to it, throw it a ball, and watch what it's thinking. The sister of [My little kitten](https://github.com/markplaga/My-little-kitten).

![Biscuit, a golden retriever puppy, bringing back a tennis ball](docs/fetch.webp)
![Waffles, a beagle puppy, in a play bow among daisies](docs/meadow.webp)
![Biscuit in a plaid dog bed in front of a log fire](docs/cabin.webp)
![Koda, a husky puppy, tugging on a rope](docs/tug.webp)

## What you can do

- **Talk to it.** Type or speak. It barks, yips, whines or howls back, and a thought bubble shows what's on its mind.
- **Stroke it.** Drag over the fur and it leans in and wags. Tap its nose for a boop.
- **Play.** Throw a tennis ball and it runs, picks it up and brings it back to you. Swing a rope for it to grab and tug. Or feed it a bone biscuit by hand; hold it high and it sits up and begs.
- **Call it over.** Tap the floor and it trots there.
- **Ask for tricks.** Two dozen, including fetch, shake hands, high five, roll over, spin, speak, play dead, play bow, dig, howl, sploot and zoomies. Left alone, it chooses for itself.
- **Five puppies.** Biscuit, a golden retriever; Waffles, a tricolor beagle; Charlie, a chestnut and white Cavalier King Charles spaniel; Koda, a husky with ice-blue eyes; and Pepper, a black labrador.
- **Six places.** Lounge, log cabin, fireside, meadow, loft and a terrace in Venice. In the cabin the puppy has its own bed by the fire: it walks in, turns round and settles down to sleep. Tap the bed to send it there.
- **Your own light.** Time of day, sun direction, brightness, warmth and lamps.
- **Take its photo** with the camera button and save it.

It remembers you between visits, on your own device.

## Give one as a present

Add this to the address, and the puppy arrives in a white box tied with a red velvet ribbon, with a note:

```
#gift&to=Ann&from=Bo&note=Merry%20Christmas!&pup=golden
```

`pup` can be `golden`, `beagle`, `cavalier`, `husky` or `labrador`. The words stay in the link and are not sent to the server.

## Run it

```
npm start     # then open http://localhost:8000
npm test      # runs every trick, five minutes of free play, the toys, the talk and all six places
```

There is no build step: the page is plain files. To put it online with GitHub Pages, open Settings, then Pages, and choose the default branch and the root folder. The test needs Playwright.

## How it's made

- The puppy's body is a mathematical shape, turned into a mesh as the page loads and covered in up to 210,000 strands of fur: long guard hairs over soft curly down, gathered in small locks and lit like real hair.
- Movement comes from a skeleton with springs on every joint. The paws take real steps and stay put on the ground; nothing is a recorded animation.
- Hanging ears are loose joints with weight, so they swing when it runs, flop when it tilts its head and fall open when it lies on its back.
- The wag starts at the hips and grows with its mood. After a run it pants, and the sound follows the tongue.
- Barks, whines, howls and crunching are made live from scratch, with no recordings.
- As it loads, the page times itself and picks a level of detail the device can draw smoothly.
- In a Claude artifact, Claude can write the puppy's replies. Elsewhere it uses its own built-in ones, and what you type stays on your device. Speaking uses your browser's own speech recognition, which may send audio to the browser's maker.
- The fonts come from Google Fonts. Everything else is in this folder.

## Credits
- three.js 0.170 (MIT).
- Furniture, surfaces: Poly Haven, CC0, through the `fitout-assets` package.
- Surroundings: CC0 HDRIs through `@pmndrs/assets`; the city loft photo is the owner's own.
- The puppy, its rig, movement and sounds are made in code.
