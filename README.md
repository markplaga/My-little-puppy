# My little puppy

A lifelike 3D puppy that keeps you company, in the browser. Stroke it, talk to it, throw it a ball, and watch what it's thinking. The sister of [My little kitten](https://github.com/markplaga/My-little-kitten).

![Biscuit, a golden retriever puppy, bringing back a tennis ball](docs/fetch.webp)
![Waffles, a beagle puppy, in a play bow among daisies](docs/meadow.webp)
![Biscuit in a plaid dog bed in front of a log fire](docs/cabin.webp)
![Koda, a husky puppy, tugging on a rope](docs/tug.webp)
![Biscuit and Charlie, two puppies on two people's screens, saying hello nose to nose](docs/friends.webp)

![Juniper, a ragdoll kitten, curled up against Biscuit, a golden retriever puppy](docs/kitten.webp)

## What you can do

- **Talk to it.** Type or speak. It barks, yips, whines or howls back, and a thought bubble shows what's on its mind.
- **Stroke it.** Drag over the fur and it leans in and wags. Tap its nose for a boop.
- **Play.** Throw a tennis ball and it runs, picks it up and brings it back to you. Swing a rope for it to grab and tug. Or feed it a bone biscuit by hand; hold it high and it sits up and begs.
- **Call it over.** Tap the floor and it trots there.
- **Ask for tricks.** Two dozen, including fetch, shake hands, high five, roll over, spin, speak, play dead, play bow, dig, howl, sploot and zoomies. Left alone, it chooses for itself.
- **Five puppies.** Biscuit, a golden retriever; Waffles, a tricolor beagle; Charlie, a chestnut and white Cavalier King Charles spaniel; Koda, a husky with ice-blue eyes; and Pepper, a black labrador.
- **Invite a kitten.** Tap **Friend** and pick one of four from My little kitten. It puffs up first and the puppy lies down to look small; then they sniff noses, play tag and cuddle up. The kitten has its own mind and may ambush that wagging tail. Stroke it, share the toys, or call it by name: “Juniper, roll over”. No second person needed.
- **Invite a friend.** Two people, each on their own device with their own puppy, in the same place. See below.
- **See it in your own room.** Tap the paw in a frame at the top and point your phone at the floor. See below.
- **Go for a walk.** Put the leash on and head out: town, country lane, woods or seaside, in sun, rain, snow or wind. See below.
- **Six places.** Lounge, log cabin, fireside, meadow, loft and a terrace in Venice. In the cabin the puppy has its own bed by the fire: it walks in, turns round and settles down to sleep. Tap the bed to send it there.
- **Your own light.** Time of day, sun direction, brightness, warmth and lamps.
- **Take its photo** with the camera button and save it.

It remembers you between visits, on your own device.

## In your own room

Tap the button with a paw in a frame (or **Places**, then **See it in your own room**), allow the camera, and point the phone at the floor. The puppy sits there, with a shadow, and stays put while you tilt and turn.

![Biscuit sitting on a rug, as on a phone (the floor is a test picture)](docs/room.webp)

- Tap the floor to call it there, pinch to make it the right size, stroke it, throw the ball, ask for tricks, take its photo.
- It goes darker or warmer with the light in the room, and comes along when you turn away.
- It feels the phone turn, but not you walking: when you step to another spot, it moves with you. It can't hide behind furniture either.
- Without a motion sensor, such as on a laptop, drag to line it up with the floor.
- The camera picture stays on your device. The page needs https, and a Claude artifact may not allow the camera.

## Out for a walk

Tap **Walk**, choose where to go and what the weather is like, and put the leash on.

![A child kneeling in the snowy woods to stroke Biscuit](docs/walk-snow.webp)
![Charlie the Cavalier meeting another puppy on a windy country lane](docs/walk-country.webp)
![Biscuit jumping in a puddle on a rainy street](docs/walk-rain.webp)

- **You lead.** Stop, walk or run. Tap ahead and the puppy runs there; drag to look around. You can also say it: "run", "wait", "go home". Tricks work outside too.
- **You meet others.** People on their own walks, some with a dog. Say hello and let the dogs play, let someone stroke your puppy or give it a treat, race a jogger, or walk on by.
- **Things happen.** Puddles, leaf heaps, a runaway hat, a snowman, squirrels, ducks crossing, pigeons, a crab, a butterfly, a very good stick. You choose what to do each time.
- **The weather matters.** Rain wets the coat and brings out umbrellas, snow settles on the fur and keeps paw prints, wind blows ears and leaves about.
- **A diary.** Back home, a page with photos shows what you did together.

A walk is for one person and their puppy. If a friend has joined, say goodbye first. A visiting kitten waits at home.

## Two puppies, two people

Tap **Friend**, then **Invite a friend**, and send the link or read out the eight-character code. When your friend opens it, their puppy walks into your place, wearing a blue bow. The two sniff noses, kiss, play tag, howl together and cuddle up, when you ask or by themselves. You share one tennis ball, the place and the light, and you can stroke each other's puppy. There is room for two.

- Both pages have to stay open. If the connection drops, the visitor's page tries again by itself.
- The two browsers talk to each other directly (WebRTC), so each can see the other's internet address. The free [PeerJS](https://peerjs.com) service introduces them, and may pass the traffic on when a direct connection isn't possible. It is contacted only when you invite or join.
- Your friend receives your puppy's movements, sounds and own thoughts. What you type or say to your puppy, and the answers to it, are not sent.
- Some work and school networks block this kind of connection. So does a Claude artifact.

## Give one as a present

Add this to the address, and the puppy arrives in a white box tied with a red velvet ribbon, with a note:

```
#gift&to=Ann&from=Bo&note=Merry%20Christmas!&pup=golden
```

`pup` can be `golden`, `beagle`, `cavalier`, `husky` or `labrador`. The words stay in the link and are not sent to the server.

## Run it

```
npm start     # then open http://localhost:8000
npm test      # runs every trick, five minutes of free play, the toys, the talk, all six places, your own room with a made-up camera, the walks, two puppies together and a visiting kitten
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
- three.js 0.170 (MIT). PeerJS 1.5.5 (MIT), loaded only when you invite or join a friend.
- Furniture, surfaces: Poly Haven, CC0, through the `fitout-assets` package.
- Surroundings: CC0 HDRIs through `@pmndrs/assets`; the city loft photo is the owner's own.
- Tree leaves and bark: [EZ-Tree](https://github.com/dgreenheck/ez-tree) by Daniel Greenheck, MIT (`assets/walk/LICENSE`). Its bark comes from texturecan.com and Poly Haven.
- The streets, people, other animals and weather on walks are made in code.
- The puppy, its rig, movement and sounds are made in code.
