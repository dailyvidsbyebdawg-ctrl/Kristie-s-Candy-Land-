# New art for Astra — Kristie's Candy Land

These **24 images** are new since the first asset list. They all follow the same rules as
`ASSETS.md`: PNG, file names exactly as shown, frames start at `_0`, same cute, glossy,
pastel candy-and-bakery style (soft dark-plum outlines, light from the top-left).

- **9 cured sweets** go in `assets/sprites/` (transparent background, facing LEFT, feet on the
  bottom edge, **4×** the game size, e.g. 32×32 → 128×128).
- **15 cinematic scenes** go in `assets/backgrounds/` (no transparency, **2×** the game size,
  e.g. 1600×448 → 3200×896).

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

## Characters, for reference

- **Kristie:** a young baker; white puffy chef's hat with a pink band, brown ponytail, rosy
  cheeks, pink dress, white apron with a pink heart, dark pink shoes.
- **Baron Von Bland ("Barty"):** tall and thin, grey suit, black bow tie, black top hat, gold
  monocle, curly grey moustache, pale; rides the **Bland-O-Copter**, a grey riveted
  cauldron-pod with a propeller and a crossed-out-candy emblem.
- **The Bland-ifier:** a big grey machine with blinking lights, a satellite dish and a red lever.
