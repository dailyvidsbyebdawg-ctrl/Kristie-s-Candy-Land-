# Kristie's Candy Land 🧁

*A sweet side-scrolling platformer.*

Baron Von Bland has stolen the **Secret Candy Cookbook** and torn out its pages, and his
Bland-ifier has turned Candy Land's friendly sweets sour. Help **Kristie**, the kindest
baker in the land, cross six worlds, recover every recipe, and find out why the Baron hates
sweets so much.

**Play it in your browser:** `https://dailyvidsbyebdawg-ctrl.github.io/Kristie-s-Candy-Land-/`
(after GitHub Pages is turned on — see below).

## The game

- **6 worlds, 24 levels.** Each world has three levels and a castle where the Baron fights you.
  - World 1 **Frosting Fields**: layer-cake hills, cupcakes, marshmallow springs
  - World 2 **Chocolate Caverns**: hot-fudge pools, crumbling cookies, rock-candy spikes
  - World 3 **Cotton Candy Skies**: clouds, gumball balloons, taffy bats
  - World 4 **Sorbet Summit**: slippery ice, falling icicles, an underwater soda level
  - World 5 **Caramel Canyon**: gumball cannons, rolling stale donuts, a lemonade lagoon
  - World 6 **Baron Von Bland's Factory**: conveyor belts, grey gruel, and the final battle
- **Power-ups:** Cupcake (grow big and break wafer bricks), Magic Whisk (throw bouncing
  cookies), Rainbow Lollipop (sugar-rush invincibility), Cherry (extra life).
- **Collectibles:** peppermints (100 = extra life) and **3 hidden Golden Ingredients per
  level** (72 in all).
- **Extras:** a Cookbook with a real recipe for every recovered page, gold stars for finding
  all three golden ingredients in a level, a secret World 7 unlocked by all 72, secret rooms in
  12 levels (stand on the sparkle and press Down / B), a unique boss machine for every castle,
  Normal and Hardcore modes, an optional speedrun timer, and Tap Assist for phones.
- **Features:** checkpoints, 3 save files, world map, story intro and ending, options,
  original chiptune soundtrack, and keyboard, gamepad and touch controls.

## Controls

| Action | Keyboard | Gamepad | Touch |
|---|---|---|---|
| Move | ← → / A D | D-pad / left stick | ◀ ▶ |
| Jump (hold to go higher) / swim | Space, Z, W, ↑ | A | A |
| Run / throw cookies | Shift, X | X / B | B |
| Pause | Esc, P | Start | II |
| Mute music | M | | |

## Turning on GitHub Pages (one time)

1. On GitHub, open the repository → **Settings** → **Pages**.
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
3. Choose the branch with the game on it (e.g. `main`) and the **/ (root)** folder, then **Save**.
4. After a minute the game is live at `https://dailyvidsbyebdawg-ctrl.github.io/Kristie-s-Candy-Land-/`.

## Porting / moving the project

- Clone **everything**, including `assets/` (about 40 MB of PNG and MP3 files). The repository's
  default branch has it all. If a copy shows no art, run `git pull` (old copies predate the art).
- Serve the folder over HTTP rather than opening `index.html` as a file, so every browser loads
  the images, fonts and audio the same way (e.g. `python3 -m http.server 8000`).
- To check the art is found: open the browser console on the game; the loading bar should reach
  100%, and `Art.loadedCount` should equal `Art.total` (both about 330).

## Running it locally

It's plain HTML, CSS and JavaScript with nothing to install. Serve the folder with any static server:

```sh
python3 -m http.server 8000
# then open http://localhost:8000/
```

Tip: `http://localhost:8000/?level=3-2` jumps straight into a level (add `&power=power`
to start with cookie power). Nothing is saved in this mode.

## Story

Cinematics pan across illustrated scenes to tell the story: the theft of the cookbook, the
Baron's **Bland-ifier** souring Candy Land's sweets, a short intro for each world, and a finale.
Kristie doesn't destroy the Baron's minions: stomping one **cures** it, and it hops away as a
happy sweet again. Optional voice clips go in `assets/voice/`; see **[VOICE.md](VOICE.md)** for
the script, grouped into three takes.

## Art

All art lives in `assets/` (made with Astra): `sprites/`, `tiles/`, `backgrounds/`, `ui/`, plus
voice clips in `voice/`. `js/art.js` (`ASSET_LIST`) lists every file the game loads, by the name
pattern `assets/<folder>/<name>_<frame>.png`, and a loading screen waits for all of them.
The code-drawn shapes in `js/sprites.js` are only a developer fallback, switched on with
`?placeholders=1`; in normal play the game shows the real images. See **[ASSETS.md](ASSETS.md)** for the full list of 193 images (all of which exist),
with sizes, frame counts and descriptions.

## For developers

```
index.html          page + touch buttons
css/style.css       layout, font, touch controls
js/config.js        physics tuning, tile types, world themes
js/levels.js        level format + worlds list + levels 1-1, 2-1, 3-1, 4-1, 5-1, 6-4
js/worlds.js        the other 18 levels
js/level.js         level parsing and tile queries
js/physics.js       collision
js/player.js        Kristie
js/enemies.js       enemies
js/items.js         items, cookies, moving platforms, particles
js/boss.js          Baron Von Bland
js/game.js          gameplay for one level
js/art.js           drawing helpers + asset loading (ASSET_LIST)
js/sprites.js       developer-only fallback drawings (?placeholders=1)
js/tiles.js         tile rendering
js/backgrounds.js   parallax backgrounds
js/music.js         the soundtrack (note data)
js/audio.js         WebAudio synth + sound effects
js/hud.js           in-level HUD
js/screens.js       menus, map, ending conversation, credits
js/cinematic.js     panning story cinematics + voice clips
js/main.js          boot, game loop, saves, screen flow
tools/verify-levels.js   bot that proves every level can be finished
```

Levels are ASCII maps; the legend is at the top of `js/levels.js`. After editing a level, run:

```sh
node tools/verify-levels.js          # all levels
node tools/verify-levels.js 5        # just one (index in level order)
```

The bot plays each level with the real physics as small Kristie, ignoring enemies, and
reports `OK` or where it got stuck.

## Credits

Game design, code and music made with Claude Code. Font: [Fredoka](https://github.com/hafontia/Fredoka-One)
(SIL Open Font License, see `fonts/OFL-LICENSE.txt`).
