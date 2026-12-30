# Hunter Duel

Open `index.html` in a browser to play against the CPU or on one keyboard. Nothing to install, and it works offline (only the font comes from the web).

## Playing a friend online, no account needed
The game has to be on a web address first. Any free static host works (GitHub Pages, Netlify, Cloudflare Pages): put this whole folder there, with `index.html` at the top.
1. Open your game's address and press **Invite a friend**. This copies a link.
2. Send the link. Your friend opens it in any browser, on a phone or PC.
3. When their name appears, press **Challenge**; they press **Accept**.

Keep your page open while you wait. The code in the link is new each time you open the game in a new tab.

If you both have this folder on a PC, you can also open `index.html` directly and type the 6-character code instead of using a link.

How it connects: the two browsers talk directly to each other (WebRTC), so each side can see the other's internet address. PeerJS's free public service introduces them and relays the game if a direct connection is not possible. To use your own service, set `PEER_OPTIONS` in `js/data.js`. A few strict networks, such as school or office Wi-Fi, may block it.

The copy on claude.ai works differently: there, both players must be signed in and your friend must be invited with Share.

| Folder | Contents |
|---|---|
| `js/data.js` | Health, rounds, damage, cooldowns, CPU difficulty, arenas, hunter names and colours. Tweak things here. |
| `js/game.js` | The game itself |
| `js/p2p.js` | Connects two browsers by link or code, without accounts |
| `js/peerjs.min.js` | PeerJS 1.5.5, the connection library (MIT licence in `js/peerjs-LICENSE.txt`) |
| `js/net.js` | Online duels: lobby, challenges, keeping both screens in step |
| `sprites/` | Pixel art and skill effects (PNG) |
| `blender/*.blend` | Animated 3D models; open in Blender 5.3 or newer |
| `blender/build_models.py` | Builds the models and sprites: `pip install bpy pillow`, then `python build_models.py` (Python 3.13), or `python build_models.py lumi` for one model |
| `blender/build_effects.py` | Builds the skill effects: `pip install numpy pillow` |

`build_models.py` overwrites the `.blend` files. If you edit a model in Blender, save it under another name.

## Controls
| | Move | Attack | Skill 1 | Skill 2 | Full-power skill | Stun | Dash |
|---|---|---|---|---|---|---|---|
| 1 player or online | WASD | Right click | 1 | 2 | 3 | 4 | Space |
| Player 1 of 2 | WASD | F or right click | 1 | 2 | 3 | 4 | Space |
| Player 2 of 2 | Arrows | Enter | 7 | 8 | 9 | - | 0 |
| Phone | Joystick | Attack button | 1 | 2 | 3 | 4 | 5 |

P or Esc pauses. In an online duel it offers to leave instead, and the fight keeps going.

## Hunters
| | Ash, Vesper, Cinder, Sol (sword) | Lumi (ice mage) |
|---|---|---|
| Attack | Three-hit slash, up close | Three ice bolts, from a distance |
| Skill 1 | Blade Wave | Frost Orb: follows the rival and slows them |
| Skill 2 | Quake around you | Ice Comet: falls where the rival stands |
| Full power | Raise Shadows | Blizzard: comets keep falling on the rival |
| Stun | Stun Strike, up close | Freeze, a short-range shot |
| Dash | Dash | Blink: vanish and reappear further on |

A stun holds the rival for 2 seconds and has a 4-second cooldown. Lumi walks a little slower than the others. The numbers are in `MOVES` and `MAGE` in `js/data.js`.

## Swapping a skill effect
Put the new PNG sheet in `sprites/`, then update `n` (frame count), `t` (ticks per frame) and `c` (frame size) under `FX` in `js/data.js`. Frames run left to right. `fx_wave_*` has 8 rows, one per direction; `fx_slash_*` has 16 (8 directions, then the return swing).
