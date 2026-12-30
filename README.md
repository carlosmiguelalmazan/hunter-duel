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
| `js/data.js` | Health, rounds, damage, cooldowns, CPU difficulty, arenas, characters, ready-made looks and colours. Tweak things here. |
| `js/game.js` | The game itself |
| `js/looks.js` | Paints the characters in the chosen colours, and the Edit look window |
| `js/art.js` | The character and skill pictures the game repaints; made by `blender/pack_art.py`, do not edit by hand |
| `js/p2p.js` | Connects two browsers by link or code, without accounts |
| `js/peerjs.min.js` | PeerJS 1.5.5, the connection library (MIT licence in `js/peerjs-LICENSE.txt`) |
| `js/net.js` | Online duels: lobby, challenges, keeping both screens in step |
| `sprites/` | Pixel art and skill effects (PNG). Characters and their skills are stored as colour maps, so they look odd when opened |
| `blender/*.blend` | Animated 3D models; open in Blender 5.3 or newer |
| `blender/build_models.py` | Builds the models and sprites: `pip install bpy pillow`, then `python build_models.py` (Python 3.13), or `python build_models.py mage0` for one model |
| `blender/build_effects.py` | Builds the skill effects: `pip install numpy pillow` |
| `blender/pack_art.py` | Run this after either script above, or after changing a character or skill picture by hand |

`build_models.py` overwrites the `.blend` files. If you edit a model in Blender, save it under another name.

## Controls
| | Move | Attack | Skill 1 | Skill 2 | Full-power skill | Stun | Dash |
|---|---|---|---|---|---|---|---|
| 1 player or online | WASD | Right click | 1 | 2 | 3 | 4 | Space |
| Player 1 of 2 | WASD | F or right click | 1 | 2 | 3 | 4 | Space |
| Player 2 of 2 | Arrows | Enter | 7 | 8 | 9 | - | 0 |

**Phones and tablets** (best held sideways): put your left thumb anywhere on the left side and the joystick appears under it. On the right, the big red button attacks and the skills sit around it; their names show when a match starts. On phones that allow it, the button at the top of the menu fills the whole screen. A laptop with a touch screen switches between touch and keyboard, whichever you used last.

P or Esc pauses. In an online duel it offers to leave instead, and the fight keeps going.

## Characters
| | Swordsman | Mage | Archer |
|---|---|---|---|
| Attack | Three-hit slash, up close | Three ice bolts | Three quick arrows, the third hits harder |
| Skill 1 | Blade Wave | Frost Orb: follows the rival and slows them | Triple Shot: three arrows in a fan |
| Skill 2 | Quake around you | Ice Comet: falls where the rival stands | Snare Trap: waits on the floor, hurts and slows; two at a time |
| Full power | Raise Shadows | Blizzard: comets keep falling on the rival | Dragon Arrow: one huge arrow that flies through pillars |
| Stun | Stun Strike, up close | Freeze, a short-range shot | Shock Arrow, a short-range shot |
| Dash | Dash | Blink: vanish and reappear further on | Leap Shot: jump and shoot an arrow |

A stun holds the rival for 2 seconds and has a 4-second cooldown. The mage and the archer walk a little slower. The numbers are in `MOVES`, `MAGE` and `ARCHER` in `js/data.js`.

## Edit look
Press **Edit look** beside the characters to change hair, skin, outfit, scarf or hat, and the colour of the powers, or start from a ready-made look such as Ash, Vesper, Cinder or Sol. Looks change nothing in the fight. They are saved in your browser, and your friend sees them online. If both players choose the same power colour, the second player gets another one, so you can tell the skills apart.

To add a colour or a ready-made look, edit `SWATCH` or `KITS` in `js/data.js`.

## Swapping a skill effect
Frames run left to right. Sheets with directions have 8 rows, one per direction; `fx_slash` has 16 (8 directions, then the return swing).

- `fx_hit`, `fx_victory`, `fx_shadow`, `fx_bolt`, `fx_stun`: put the new PNG in `sprites/`, then update `n` (frame count), `t` (ticks per frame) and `c` (frame size) under `FX` in `js/data.js`.
- The others take on the player's power colour. Draw them in only these four colours, light to dark: `#ffffff`, `#c9fff0`, `#5fe3cb`, `#2a8f96`. Save over the PNG in `sprites/`, run `python blender/pack_art.py`, and update the same numbers under `POWERFX`.
