# Hunter Duel

A pixel-art action game for one to four players: fight through dungeons alone or as a party, or duel a friend, the computer, or someone on the same keyboard.

Open `index.html` in a browser to play. Nothing to install, and dungeons alone and duels on one device work offline (only the font comes from the web).

## Dungeons
| Dungeon | Where you fight | Watch out for | Boss |
|---|---|---|---|
| Glowcap Hollow | On top of giant mushrooms | Bouncy caps throw you across gaps, spore clouds | Queen Mycelia |
| Sleeping Forge | On gears, a wrench and a face made of machines | Moving belts, flame vents | The Kiln |
| Starfall Observatory | On a moon, a ringed planet and a star map | Star gates, planets that circle the room | Eclipse Oracle |

Each dungeon has four rooms and a boss room, on Easy, Normal or Hard. Beat every wave, then walk into the gate. Under a boss's health is its break bar: hits wear it down, heavy hits and stuns faster. When it is empty the boss is helpless for 3.5 seconds and takes 1.5 times the damage; then the bar fills up again (`breakBar`, `breakLast` and `breakTimes` in `RULES`). Red areas on the floor show where a monster is about to strike; dodge or dash out. Hearts heal.

**Falling:** a fallen party member gets up when a friend stands beside them for a moment. If everybody is down, one second wind per run brings the party back; alone, you get it too. More players means more and tougher monsters. Your best time for each dungeon and difficulty is saved in your browser.

## Playing with friends online, no account needed
The game has to be on a web address first. Any free static host works (GitHub Pages, Netlify, Cloudflare Pages): put this whole folder there, with `index.html` at the top.
1. Open your game's address and press **Invite a friend**. This copies a link.
2. Send the link. Your friends open it in any browser, on a phone or PC. Up to three can join you.
3. When their names appear, press **Enter with 2** (or 3, or 4) to start a dungeon together. For a duel, open the **Duel a friend** tab and press **Challenge**; they press **Accept**.

Whoever made the link starts the dungeon, and the run plays on that person's page: if they close it, the run ends for everybody. When anyone else leaves, the others go on. A friend who comes back or arrives late joins the next run.

Keep your page open while you wait. The code in the link is new each time you open the game in a new tab. Everybody needs the same version of the game; if the lobby says so, refresh the page.

If you both have this folder on a PC, you can also open `index.html` directly and type the 6-character code instead of using a link.

How it connects: the browsers talk directly to each other (WebRTC), so you can see each other's internet address. PeerJS's free public service introduces them and relays the game if a direct connection is not possible. To use your own service, set `PEER_OPTIONS` in `js/data.js`. A few strict networks, such as school or office Wi-Fi, may block it.

The copy on claude.ai works differently: there, everybody must be signed in and your friends must be invited with Share.

| Folder | Contents |
|---|---|
| `js/data.js` | Health, rounds, damage, cooldowns, CPU difficulty, arenas, characters, ready-made looks and colours. Tweak things here. |
| `js/dungeon.js` | Dungeons: rooms and waves, monsters, bosses, warnings on the floor, reviving |
| `js/maps.js` | The shape and look of every room and arena |
| `js/game.js` | Fighting, drawing, menu and controls |
| `js/feel.js` | Damage numbers, hit counter, and the close-up and darkness of a full-power skill. Pictures only, it never changes the fight |
| `js/looks.js` | Paints the characters in the chosen colours, and the Edit look window |
| `js/art.js` | The character and skill pictures the game repaints; made by `blender/pack_art.py`, do not edit by hand |
| `js/p2p.js` | Connects up to four browsers by link or code, without accounts |
| `js/peerjs.min.js` | PeerJS 1.5.5, the connection library (MIT licence in `js/peerjs-LICENSE.txt`) |
| `js/net.js` | Online play: lobby, parties, challenges, keeping every screen in step. Raise `VER` when a change would not work together with the old version |
| `sprites/` | Pixel art and skill effects (PNG). Characters and their skills are stored as colour maps, so they look odd when opened |
| `blender/*.blend` | Animated 3D models; open in Blender 5.3 or newer |
| `blender/build_models.py` | Builds the models and sprites: `pip install bpy pillow`, then `python build_models.py` (Python 3.13), or `python build_models.py mage0` for one model |
| `blender/build_foes.py`, `blender/build_props.py` | The same for monsters and bosses, and for things standing in the rooms. `kit3d.py` holds the parts they share |
| `blender/build_effects.py` | Builds the skill effects: `pip install numpy pillow` |
| `blender/build_faces.py` | Draws the close-up faces for full-power skills: `pip install pillow` |
| `blender/pack_art.py` | Run this after any of the scripts above, or after changing a character or skill picture by hand |

`build_models.py` overwrites the `.blend` files. If you edit a model in Blender, save it under another name.

## Controls
| | Move | Attack | Skill 1 | Skill 2 | Full-power skill | Stun | Dash |
|---|---|---|---|---|---|---|---|
| 1 player or online | WASD | Right click | 1 | 2 | 3 | 4 | Space |
| Player 1 of 2 | WASD | F or right click | 1 | 2 | 3 | 4 | Space |
| Player 2 of 2 | Arrows | Enter | 7 | 8 | 9 | - | 0 |

**Phones and tablets** (best held sideways): put your left thumb anywhere on the left side and the joystick appears under it. On the right, the big red button attacks and the skills sit around it; their names show when a match starts. On phones that allow it, the button at the top of the menu fills the whole screen. A laptop with a touch screen switches between touch and keyboard, whichever you used last.

P or Esc pauses. Online it offers to leave instead, and the fight keeps going.

## Characters
| | Assassin | Mage | Archer |
|---|---|---|---|
| Attack | Right dagger, left dagger, then both at once, up close | Three bolts of fire, the third is bigger | Three quick arrows, the third hits harder |
| Skill 1 | Blade Wave | Flame Volley: five fireballs wait around the mage, then chase the rival and slow them | Triple Shot: three arrows in a fan |
| Skill 2 | Blade Storm: daggers fly around you | Falling Lance: a burning spear falls where the rival stands | Snare Trap: waits on the floor, hurts and slows; two at a time |
| Full power | Thousand Cuts: vanish, appear behind the enemy, and every cut bursts at once | Burning World: a ring of fire closes in around the enemy, then everything burns | Dragonfall: a circle follows the enemy while arrows rain down, then a dragon arrow falls |
| Stun | Stun Strike, up close | Fire Cage, a short-range shot | Shock Arrow, a short-range shot |
| Dash | Dash | Ember Step: vanish and reappear further on | Leap Shot: jump and shoot an arrow |

A stun holds the rival for 2 seconds and has a 4-second cooldown. The mage and the archer walk a little slower. The numbers are in `MOVES`, `MAGE` and `ARCHER` in `js/data.js`.

## Numbers and hits
White is normal damage, gold is a critical or heavy hit, red is damage you take, green is healing. Critical hits (15%, 1.5 times the damage) only happen against dungeon monsters, so luck never decides a duel. The counter on the left adds up your hits and ends after 2 seconds without one. After a full-power skill, TOTAL shows the damage it did.

A full-power close-up holds the fight still for about a second. In an online party the fight goes on, and only you see your own close-up. Change these numbers in `RULES` in `js/data.js`. The faces are drawn by `blender/build_faces.py`, one for each character and hair style.

All three full-power skills work the same way (`web()` in `js/game.js`): an area with small hits, then one big hit at the end. A rival can dash out of it. Their numbers are the `raise` lines in `js/data.js`.

Every full-power skill also says a line to the enemy. The lines are in `TALK` in `js/data.js`, five for each character; `{foe}` becomes the enemy's name. In an online party only you see your own.

## Edit look
Press **Edit look** beside the characters to change hair, skin, outfit, scarf or hat, and the colour of the powers, or start from a ready-made look such as Ash, Vesper, Cinder or Sol. Looks change nothing in the fight. They are saved in your browser, and your friend sees them online. If both players choose the same power colour, the second player gets another one, so you can tell the skills apart.

To add a colour or a ready-made look, edit `SWATCH` or `KITS` in `js/data.js`.

## Changing the dungeons
All in `js/dungeon.js`:
- `DUNGEONS`: the rooms of each dungeon, their map, and the waves, such as `[['spore',4],['puff',1]]`.
- `FOES`: health, damage, speed and moves of every monster and boss.
- `TOUGH`: how much harder Easy, Normal and Hard are, and what each extra player adds.

Finished runs are saved in one function, `saveRun()`. That is the place to connect a database later.

## Swapping a skill effect
Frames run left to right. Sheets with directions have 8 rows, one per direction; `fx_slash` has 16 (8 directions, then the return swing).

- `fx_hit`, `fx_victory`, `fx_shadow`, `fx_stun`: put the new PNG in `sprites/`, then update `n` (frame count), `t` (ticks per frame) and `c` (frame size) under `FX` in `js/data.js`.
- The others take on the player's power colour. Draw them in only these four colours, light to dark: `#ffffff`, `#c9fff0`, `#5fe3cb`, `#2a8f96`. Save over the PNG in `sprites/`, run `python blender/pack_art.py`, and update the same numbers under `POWERFX`.
