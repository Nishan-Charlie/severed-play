# Credits and licences

| Asset | Author | Licence | Used for |
|---|---|---|---|
| KayKit Dungeon Remastered 1.0 | Kay Lousberg, kaylousberg.com | CC0 1.0 | Barrels, crates, kegs, chests, banners, tables, weapons |
| KayKit Halloween Bits 1.0 | Kay Lousberg, kaylousberg.com | CC0 1.0 | Trees, graves, pumpkins, fences, lantern posts, shrines |
| Kenney Nature Kit 2.1 | Kenney, kenney.nl | CC0 1.0 | Mushrooms, stumps, log stacks, bushes, wildflowers, obelisks, signs, statues |
| KayKit Forest Nature Pack 1.0 (free) | Kay Lousberg, kaylousberg.com | CC0 1.0 (License.txt in the pack) | Seventeen tree models (oaks, umbrella and block-crowned trees, pines, bare and crooked trees), eight bushes (round, lumpy, spiky, berry, bloom, flat), four fern and grass clumps and seven rocks, grey-scaled at bake time so each area paints them in its own colours (`tools/bake_props.py`). Source: https://kaylousberg.itch.io/kaykit-forest |
| Kenney Graveyard Kit 5.0 | Kenney, kenney.nl | CC0 1.0 | Ghost, Keeper, Skeleton, Vampire, Zombie character models, altars, coffins, braziers |
| Kenney Furniture Kit 1.0 ("Desk Chair", `chairDesk.obj`) | Kenney, kenney.nl | CC0 1.0 (License.txt in the pack) | Reactor Rex's chair: the caster base and the seat with its back, mirrored to the full model, recoloured and scaled up, under a code-built racing back (`tools/bake_bosses.py`, `assets/bosses.json`). Source: https://opengameart.org/content/furniture-kit |
| KayKit Dungeon Remastered 1.0, Halloween Bits 1.0, Furniture Bits 1.0 (arena set pieces) | Kay Lousberg, kaylousberg.com | CC0 1.0 (Assets/LICENSE.txt in each pack) | Boss arenas (`src/world/arenas.js`): armchair, standing lamp, cabinet, decorated pillar, column, gold coin stack, banners, shield banners, barriers, rubble, broken sword, dead tree, candles, skull and bones, skull post, crypt, baked by `tools/bake_props.py arena` (list `ARENA`) and recoloured per arena. Sources: https://github.com/KayKit-Game-Assets (mirrors of kaylousberg.itch.io) |
| Town Theme RPG, Battle Theme A, Mysterious Ambience | cynicmusic (OpenGameArt) | CC0 1.0 | Calm, exploration, and combat music (`assets/music/`) |
| Boss Battle Theme | CleytonRX (OpenGameArt) | CC0 1.0 | Boss music (`assets/music/boss.mp3`) |
| Wind Ambience (`wind1`) | OpenGameArt | CC0 1.0 | Ambient wind (`assets/sounds/wind.mp3`) |
| Sound effects, npm `@fastmotion/sfx` 0.7.0 | SFX Kit by Wyzowl | CC0 1.0 (sounds) | Files in `assets/sounds` |
| Three.js | three.js authors | MIT | Graphics |
| Rapier | Dimforge | Apache 2.0 | Physics |
| Grenze (bundled in assets/fonts, from github.com/google/fonts) | The Grenze Project Authors, Omnibus-Type | SIL Open Font License 1.1 (assets/fonts/OFL.txt) | The one typeface for all text and numbers |
| Aura icon (`assets/ui/aura.png`) | The project owner | Supplied by the owner for this game |
| Quaternius Lowpoly Medieval Weapons | Quaternius, quaternius.com | CC0 1.0 (stated on the pack page) | Daggers, scythe, hammer, halberd, greataxe, spear, greatsword, moon blade, encore blade, rapier and the two bows, baked to `assets/weapons.json` (`tools/bake_weapons.py`). Source: https://quaternius.itch.io/lowpoly-medieval-weapons |
| Quaternius Ultimate Gun Pack | Quaternius, quaternius.com | CC0 1.0 (License.txt in the pack) | One pistol, painted goo green, for the goo gun. Source: https://quaternius.itch.io/50-lowpoly-guns |
| KayKit Adventurers 2.0 (free) | Kay Lousberg, kaylousberg.com | CC0 1.0 (License.txt in the pack) | Mage staff, wand (sling staff) and crossbow. Source: https://kaylousberg.itch.io/kaykit-adventurers |
| KayKit Skeletons 1.1 (free) | Kay Lousberg, kaylousberg.com | CC0 1.0 (License.txt in the pack) | Skeleton blade, used for the cleaver. Source: https://kaylousberg.itch.io/kaykit-skeletons |
| Free Controller & Key Prompts (Xbox Series, PS5, keyboard and mouse glyphs, 90 PNGs) | Nicolae (Xelu) Berbece, Those Awesome Guys | CC0 1.0 (stated in the pack's Readme.txt and on its page) | HUD and menu button prompts (`assets/ui/prompts/`, `src/ui/glyphs.js`). Source: https://thoseawesomeguys.com/prompts/ |
| 16x16 Block Texture Set | ARoachIFoundOnMyPillow (OpenGameArt) | CC0 1.0 (stated on the pack page) | Hand-pixelled stone, brick, wood, planks, leather, bone, dirt, grass, leaves, mud, snow, gravel and cobble detail tiles, reduced to brightness in `assets/surface/atlas.png` (`tools/bake_surfaces.py`). Source: https://opengameart.org/content/16x16-block-texture-set |
| Tiny Texture Pack 2 (`Metal_17`, `Elements_13`, `Elements_16`) | Screaming Brain Studios | CC0 1.0 (License.txt in the pack) | The metal detail tile in `assets/surface/atlas.png`, and the murky and clear water tiles in `assets/surface/water.png`. Source: https://opengameart.org/content/tiny-texture-pack-2 |
| Weapon icons | Lorc, Delapouite and contributors, game-icons.net | CC BY 3.0 | Icons |

The Blender-made enemies in `assets/foes.json` were modelled for this project (`tools/blender/build_foes.py`); no outside asset is used in them. The same is true of the creatures in `assets/creatures.json`, the mythic bosses in `assets/mythics.json` and the arena pieces in `assets/arenas.json` (`tools/blender/build_creatures.py`, `build_bosses.py`, `build_arena_props.py`).

CC0 asks for no credit; it is given with thanks. Characters, enemies, terrain, interface, music and writing were made for this project.
