# Art asset list — Kristie's Candy Land

> **Status: complete.** Every image listed here exists in `assets/` (made with Astra), plus the
> later additions: 8-frame walk/run cycles, boss machines with attack frames, secret doors,
> cookbook illustrations and the World 7 panorama (see `KRISTIE-RUN-ANIMATION.txt` and
> `NEW-ASSETS-3.txt`). Voice clips are in `assets/voice/`.
>
> The game draws **only these images**. The code-drawn placeholders in `js/sprites.js` are a
> developer fallback that is **off** unless you open the game with `?placeholders=1`.

This document is the specification the art was made from: file names, sizes, frames and anchors.
Use it when replacing or adding an image.

---

## Rules for every image

| Rule | Details |
|---|---|
| Format | PNG with a **transparent background** (except `*_sky` backgrounds and `story_*` / `ending_*` illustrations). |
| File names | `assets/<folder>/<name>_<frame>.png`. Frames start at **0**. Single images are still `_0`, e.g. `assets/sprites/cupcake_0.png`. |
| Resolution | Make each image **4× the "game size"** listed below (e.g. game size 32×42 → 128×168 PNG). The game scales it to fit the box exactly, so keep the same **aspect ratio**. |
| Anchor | Characters, enemies and items are placed **bottom-centre**: feet (or the base) should touch the **bottom edge** of the image, centred left-right. Leave only a few pixels of padding. |
| Facing | **Kristie faces RIGHT.** **Enemies, gumballs and the taffy bat face LEFT.** The game mirrors them for the other direction. |
| Style | Cute, rounded, glossy "candy & bakery" cartoon. Pastel pinks, soft outlines (dark plum `#7a1f4f` works well), bright highlights, no text inside sprites. Everything is a sweet or a baked good. |
| Consistency | Same outline weight, lighting (light from top-left) and palette across all sprites. Animation frames of one action must line up (same size and position). |

Folders: `assets/sprites/`, `assets/tiles/`, `assets/backgrounds/`, `assets/ui/`.

---

## 1. Kristie, the baker (`assets/sprites/`)

**Look:** a friendly young baker. White puffy chef's hat with a pink band, brown hair
in a ponytail, rosy cheeks, pink dress, white apron with a pink heart, white stockings,
dark pink shoes. Chibi proportions in the small form.

Three forms:
- **small** — game size **32×42** (PNG 128×168): the normal, chibi Kristie.
- **big** (after eating a Cupcake) — game size **40×66** (PNG 160×264): taller, less chibi.
- **power** (after the Magic Whisk) — game size **40×66** (PNG 160×264): same as big, but a
  **purple dress** and **red-and-white oven mitts** (she throws cookies).

| File name (add `_0`, `_1`…) | Frames | What it shows |
|---|---|---|
| `kristie_small_idle` | 2 | Standing, gentle breathing / blink |
| `kristie_small_walk` | 8 | Walk cycle (see the run-animation brief for poses and alignment) |
| `kristie_small_run` | 8 | Run cycle (see the run-animation brief) |
| `kristie_small_jump` | 1 | Rising, one arm up |
| `kristie_small_fall` | 1 | Falling, arms out |
| `kristie_small_skid` | 1 | Skidding to turn around, leaning back |
| `kristie_small_cheer` | 1 | Both arms up, big smile (level clear) |
| `kristie_small_dead` | 1 | Dizzy "oh no!" face, arms up (losing a life) |
| `kristie_small_swim` | 2 | Swimming: frame 0 glide, frame 1 stroke |
| `kristie_big_idle` | 2 | as above, big form |
| `kristie_big_walk` | 8 | |
| `kristie_big_run` | 8 | |
| `kristie_big_jump` | 1 | |
| `kristie_big_fall` | 1 | |
| `kristie_big_skid` | 1 | |
| `kristie_big_cheer` | 1 | |
| `kristie_big_swim` | 2 | |
| `kristie_power_idle` | 2 | as above, power form (purple dress, oven mitts) |
| `kristie_power_walk` | 8 | |
| `kristie_power_run` | 8 | |
| `kristie_power_jump` | 1 | |
| `kristie_power_fall` | 1 | |
| `kristie_power_skid` | 1 | |
| `kristie_power_cheer` | 1 | |
| `kristie_power_swim` | 2 | |
| `kristie_power_throw` | 1 | Throwing a cookie forward |
| `kristie_portrait` | 1 | Bust portrait for dialogue (optional), 256×256 |

## 2. Enemies — the Baron's "soured sweets" (`assets/sprites/`, facing LEFT)

| File name | Frames | Game size (PNG) | Description |
|---|---|---|---|
| `sourball_walk` | 2 | 32×32 (128×128) | Lime-green sour gumball with sugar crystals, angry eyebrows, frown, tiny feet. Walk cycle. |
| `sourball_squash` | 1 | 32×32 | Same, flattened after a stomp. |
| `gruel_walk` | 2 | 32×32 | Grey blob of bland gruel, droopy bored eyes, flat mouth (factory minion). |
| `gruel_squash` | 1 | 32×32 | Flattened gruel blob. |
| `donut_roll` | 1 | 32×32 | Stale donut with grey-green icing and angry eyes. **The game spins this image** as it rolls. |
| `donut_squash` | 1 | 32×32 | Flattened donut. |
| `jellybean_idle` | 1 | 26×32 (104×128) | Purple/pink jelly bean, standing, grumpy. |
| `jellybean_hop` | 1 | 26×32 | Stretched mid-hop. |
| `jellybean_squash` | 1 | 26×32 | Flattened. |
| `jawbreaker_walk` | 2 | 32×32 | Glossy red jawbreaker with white swirl stripes, little legs, angry eyes. |
| `jawbreaker_ball` | 1 | 32×32 | Tucked into a ball (no legs, eyes closed) — can be kicked. |
| `taffybat_fly` | 2 | 40×28 (160×112) | Wrapped taffy candy whose twisted wrapper ends are bat wings; tiny fangs. Wings up / down. |
| `urchin_walk` | 2 | 36×34 (144×136) | Blue rock-candy ball covered in white crystal spikes (can't be stomped). |
| `fudgeblob` | 2 | 28×30 (112×120) | Drop of hot fudge with angry eyes: frame 0 jumping up, frame 1 falling. |
| `gumball` | 1 | 22×22 (88×88) | Angry flying gumball fired from gumball machines. |
| `gummyfish_swim` | 2 | 36×22 (144×88) | Translucent orange gummy fish, tail flick. |
| `icicle` | 1 | 20×32 (80×128) | Sugar-ice icicle hanging point-down. |

### Cured sweets (`assets/sprites/`, facing LEFT)

When Kristie stomps or bonks an enemy she **cures** it: the Bland-ifier's spell breaks and it
turns back into a happy sweet that hops away. One frame each, same game size as the enemy:

| File name | Game size | Description |
|---|---|---|
| `sourball_happy_0` | 32×32 | The sourball cured into a sunny **yellow lemon drop**, big smile, rosy cheeks. |
| `donut_happy_0` | 32×32 | Fresh donut with **pink icing and rainbow sprinkles**, smiling. |
| `jellybean_happy_0` | 26×32 | Jelly bean, happy and bouncy. |
| `jawbreaker_happy_0` | 32×32 | Jawbreaker in soft **pink and white** swirls, smiling, legs out. |
| `taffybat_happy_0` | 40×28 | Taffy wrapper with wings, no fangs, big smile. |
| `urchin_happy_0` | 36×34 | Sugar urchin in lighter blue with softer spikes, smiling. |
| `fudgeblob_happy_0` | 28×30 | Warm fudge drop, smiling. |
| `gumball_happy_0` | 22×22 | Gumball, smiling. |
| `gummyfish_happy_0` | 36×22 | Gummy fish, smiling. |

(Gruel blobs are the Baron's own creation, not sweets, so they have no cured version.)

## 3. Baron Von Bland (`assets/sprites/`)

**Look:** tall, thin, stern gentleman. Grey suit, white shirt, black bow tie, black top hat
with a grey band, gold monocle, curly grey moustache, pale face. Everything about him is
grey and bland. In the ending he is sad, then happy holding a slice of rainbow cake.

| File name | Frames | Game size (PNG) | Description |
|---|---|---|---|
| `baron_copter` | 2 | 100×84 (400×336) | Baron sitting in his **Bland-O-Copter**: a grey steel cauldron-pod with rivets, a "no sweets" crossed-out-candy emblem, and a propeller on top (frame 0/1 = propeller blur). Angry face. |
| `baron_copter_hurt` | 1 | 100×84 | Same, startled / hurt, hat askew. |
| `baron_copter_defeated` | 1 | 100×84 | Smoking, dented, dizzy eyes. |
| `baron_stand` | 1 | 40×100 (160×400) | Standing, arms down, scowling (game over screen). |
| `baron_sad` | 1 | 40×100 | Standing, sad and remorseful (ending). |
| `baron_happy` | 1 | 40×100 | Smiling, holding a slice of rainbow cake (ending). |
| `baron_portrait` | 1 | 256×256 | Bust portrait for dialogue (optional). |

## 4. Items (`assets/sprites/`)

| File name | Game size (PNG) | Description |
|---|---|---|
| `candy_0` | 26×20 (104×80) | Red-and-white peppermint swirl in a twisted wrapper (the "coin"). The game spins it. |
| `cupcake_0` | 28×30 (112×120) | Pink-frosted cupcake with sprinkles and a cherry (grow power-up). |
| `whisk_0` | 26×30 (104×120) | Sparkling magic whisk with a pink handle (cookie-throw power-up). |
| `lollipop_0` | 24×32 (96×128) | Rainbow swirl lollipop (invincibility). |
| `cherry_0` | 28×28 (112×112) | Pair of shiny cherries (extra life). |
| `ingredient_1_0` | 28×28 | **Golden Egg** (secret collectible, glowing). |
| `ingredient_2_0` | 28×28 | **Golden Butter** stick. |
| `ingredient_3_0` | 28×28 | **Golden Sugar Cube**. |
| `recipe_page_0` | 28×36 (112×144) | Torn cookbook page with a heart and handwritten lines (level goal). |
| `cookbook_0` | 34×40 (136×160) | The Secret Candy Cookbook: pink hardcover with a golden cupcake emblem. |
| `cookie_0` | 14×14 (56×56) | Chocolate-chip cookie Kristie throws (the game spins it). |
| `checkpoint_off_0` | 40×52 (160×208) | Giant cupcake with an unlit candle (checkpoint, not reached). |
| `checkpoint_on_0` | 40×52 | Same cupcake, pink frosting, candle lit. |
| `platform_0` | 96×14 (384×56) | Wafer-biscuit plank for moving platforms. |

## 5. Tiles (`assets/tiles/`) — all **32×32 game size (PNG 128×128)**, square, no transparency needed except where noted

Shared tiles:

| File name | Frames | Description |
|---|---|---|
| `brick` | 1 | Breakable wafer-cookie block (cross-hatch wafer pattern). |
| `block` | 2 | Sprinkle block — pink frosted cube with rainbow sprinkles and a sparkle (hit it from below). Frame 1 = sparkle bigger (it pulses). |
| `block_used` | 1 | Plain graham-cracker block after it's been used. |
| `hard` | 1 | Unbreakable rock-candy block (faceted pink crystal). |
| `spikes` | 1 | Row of sugar-crystal spikes, transparent background, spikes in the lower ~2/3. |
| `ice` | 1 | Slippery glassy ice block (pale blue). |
| `spring` | 2 | Marshmallow spring: frame 0 normal, frame 1 squashed. Transparent background. |
| `crumble` | 1 | Cracked chocolate-chip cookie block that crumbles when stood on. |
| `cannon` | 1 | Gumball machine (red base, glass globe of gumballs) that fires gumballs. |
| `conveyor` | 4 | Factory conveyor belt; 4 frames of the belt moving right (the game reverses for left). |
| `water_top` | 2 | Surface of fizzy soda water (semi-transparent, with bubbles). |
| `water_fill` | 1 | Under-water fill (semi-transparent). |

Per-world tiles — make one set for each world key:
`cake` (Frosting Fields), `choco` (Chocolate Caverns), `cloud` (Cotton Candy Skies),
`ice` (Sorbet Summit), `caramel` (Caramel Canyon), `factory` (Baron's Factory).

| File name pattern | Frames | Description |
|---|---|---|
| `<world>_top` | 1 | Ground block with the top surface showing (e.g. cake: pink frosting with drips & sprinkles over sponge cake; choco: glossy ganache over brownie; cloud: fluffy cotton candy; ice: whipped-cream snow over sorbet; caramel: crispy crust over caramel rock; factory: grey riveted steel with a yellow hazard stripe). |
| `<world>_fill` | 1 | The same ground without the top (inside of the ground). Must tile seamlessly with itself and below `_top`. |
| `<world>_oneway` | 1 | Thin jump-through platform in the **top third** of the tile, rest transparent (cake: candy-cane plank; choco: biscuit; cloud: little cloud; ice: ice-cream wafer; caramel: pretzel rod; factory: metal grate). |
| `<world>_liquid_top` | 2 | Surface of the deadly hot liquid (cake/choco: bubbling hot fudge; ice: icy slush; caramel: molten caramel; factory: grey gruel; cloud: unused, any). Two wave frames. |
| `<world>_liquid_fill` | 1 | The liquid below the surface. |

So for example: `assets/tiles/cake_top_0.png`, `assets/tiles/choco_liquid_top_1.png`.

## 6. Backgrounds (`assets/backgrounds/`)

Game size of the screen is **1024×448** (make 2048×896). Three layers per world, drawn
back to front with parallax:

| File name pattern | Description |
|---|---|
| `<world>_sky_0` | Full background, **no transparency**, stretched to fill the screen (sky gradient, sun, distant glow). |
| `<world>_far_0` | Far scenery strip, **transparent sky**, must **repeat seamlessly left-right**. Lower half of the image mostly (mountains, skyline). |
| `<world>_near_0` | Nearer scenery strip, transparent, repeats left-right (hills, trees, props). |

Ideas: **cake** — frosting-capped purple mountains, pink hills, giant lollipop trees, candy canes.
**choco** — dark chocolate cave, stalactites, glowing pink rock candy crystals.
**cloud** — pastel sky, cotton candy cloud banks, gumball hot-air balloons, floating cake islands.
**ice** — lavender sky, ice-cream-scoop mountains, waffle-cone trees, falling sugar snow.
**caramel** — sunset canyon, caramel mesas dripping, pretzel cacti, pies cooling on rocks.
**factory** — grey industrial factory, smokestacks, gears, pipes, signs saying "NO SWEETS" and "BLAND IS BEAUTIFUL".

Screen backdrops (same folder, **no transparency**, 2048×896):

| File name | Description |
|---|---|
| `title_bg_0` | Title screen backdrop: sunny pink candy land panorama with room for the logo in the upper middle. |
| `map_bg_0` | World map backdrop (used for every world). |

### Cinematic scenes (same folder)

The story is told with **wide panoramas the camera slowly pans and zooms across** while
captions appear. Each scene is a single finished illustration (**no transparency**), with all
characters painted in. Make them **2× the game size** shown. The camera starts on the left
part and drifts right (details per scene below), so spread the action across the width.
Leave the **bottom ~15%** fairly simple (it's ground); captions sit in a strip below the picture.

| File name | Game size (PNG) | What it shows (left → right) |
|---|---|---|
| `cine_kingdom_0` | 1600×448 (3200×896) | Candy Land on a sunny day: frosting-capped hills, lollipop trees, and lots of **happy** sweets (lemon drops, jelly beans, pink donuts, gumballs, jawbreakers) strolling and bouncing along a pink frosting road. |
| `cine_bakery_0` | 1200×448 (2400×896) | Kristie's pink bakery (giant cupcake on the roof, scalloped awning). Kristie stands to the right of the door; beside her the **Secret Candy Cookbook glows** on a pedestal. Camera ends zoomed on Kristie and the book (right of centre). |
| `cine_storm_0` | 1400×448 (2800×896) | Same bakery at night in a storm (purple sky, rain, lightning). On the right, Baron Von Bland's Bland-O-Copter descends out of the clouds. |
| `cine_theft_0` | 1400×448 (2800×896) | Night. Baron in his copter on the left clutching the cookbook, tearing out pages that **flutter away across the sky to the right**. |
| `cine_blandify_0` | 1600×448 (3200×896) | Daytime. Baron (left) fires the grey **Bland-ifier ray** across a crowd of sweets. Sweets the ray has hit (left half) are grey, sour and grumpy; those not yet hit (right) are still colourful and happy, looking alarmed. |
| `cine_hero_0` | 1400×448 (2800×896) | Sunrise. Kristie on a hilltop (left), apron tied, whisk raised, cheering. To the right, a path winds toward six distant lands on the horizon (pink cake hills, chocolate caves, cotton-candy clouds, sorbet mountains, caramel canyon, a grey factory), with recipe pages glinting in the sky. |
| `cine_world1_0` | 1400×448 | Frosting Fields gone sour: meadows with grumpy sourballs, jelly beans and jawbreakers on patrol; a grey "BLAND" flag on the far right. |
| `cine_world2_0` | 1400×448 | Chocolate Caverns: bubbling hot fudge, crumbling cookie bridges, grumpy sugar urchins and fudge blobs; "BLAND" flag far right. |
| `cine_world3_0` | 1400×448 | Cotton Candy Skies: pastel clouds, soured taffy bats flapping, grumpy jelly beans on clouds; recipe pages caught in the wind. |
| `cine_world4_0` | 1400×448 | Sorbet Summit frozen solid: icy slopes, icicles, grumpy urchins, gummy fish under the ice, stale donuts. |
| `cine_world5_0` | 1400×448 | Caramel Canyon: molten caramel, gumball cannons on the mesas, rolling stale donuts, grumpy gumballs. |
| `cine_world6_0` | 1400×448 | Baron Von Bland's grey factory: smokestacks, conveyor belts, gruel blobs, and the huge **Bland-ifier machine** humming on the far right. |
| `cine_switchoff_0` | 1400×448 | Inside the factory: Kristie (left) and a remorseful Baron beside the giant Bland-ifier; the Baron pulls the big red lever to switch it **off** and a **rainbow wave** bursts out of the machine. |
| `cine_celebrate_0` | 1600×448 | Candy Land colourful again: all the cured sweets cheering and bouncing; Kristie in the middle holding up the cookbook as pages fly back into it from both sides. |
| `cine_baking_0` | 1200×448 | Outside the pink bakery: Kristie and Barty (the Baron, now smiling, wearing an apron) with a giant rainbow layer cake between them; little hearts floating up. Camera ends zoomed on the two of them (right of centre). |

## 7. UI (`assets/ui/`)

| File name | Size (PNG) | Description |
|---|---|---|
| `logo_0` | ~2080×800 | Title logo: "Kristie's" (smaller, script-like) above "CANDY LAND" in big bubbly rainbow candy letters, with "The Secret Candy Cookbook" ribbon. Transparent. |
| `hud_life_0` | 104×104 | Kristie's head icon for the lives counter. |
| `hud_candy_0` | 104×104 | Peppermint icon for the candy counter. |
| `hud_ingredient_empty_0` | 88×88 | Empty slot outline for a missing golden ingredient. |
| `map_node_0` | 240×240 | Round candy button for a level on the world map. |
| `map_node_locked_0` | 240×240 | Greyed, locked version. |
| `map_node_castle_0` | 240×240 | Castle / boss level button. |
| `panel_0` | optional | Menu panel. **Leave this out** unless it stretches well — panels are drawn at many sizes. |
| `button_0`, `button_selected_0` | optional | Menu buttons. Same caveat as `panel`. |

---

## Testing new art

1. Put the PNGs in the folders above (create `assets/sprites`, `assets/tiles`, …).
2. Run a local server in the game folder, e.g. `python3 -m http.server 8000`, then open
   `http://localhost:8000/`.
3. Jump straight into any level with `?level=` — for example
   `http://localhost:8000/?level=2-3` or `?level=4-4&power=power` (power can be `small`, `big`
   or `power`). Nothing is saved in this mode.
4. If an image looks stretched, check its aspect ratio against the game size above.
