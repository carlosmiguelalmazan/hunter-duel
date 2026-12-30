/* ===== EVERYTHING YOU CAN TWEAK WITHOUT TOUCHING THE GAME CODE ===== */
/* settings for the service that introduces two players; empty = PeerJS's free public one */
const PEER_OPTIONS={};
/* the page the invite button copies on claude.ai; anywhere else it makes its own link */
const GAME_LINK='https://claude.ai/artifact/EsHL4o3784JAn1dkA7iQVw';
const RULES={hp:130,wins:2,seconds:60,speed:1.45,dashSpeed:5};
const HUNTERS=[
 {id:'ash',name:'Ash',color:'#ff5a70',bg:'#7a1c33'},
 {id:'vesper',name:'Vesper',color:'#b48cff',bg:'#402a78'},
 {id:'cinder',name:'Cinder',color:'#ff9440',bg:'#91401a'},
 {id:'sol',name:'Sol',color:'#58d6a0',bg:'#175c47'},
 {id:'lumi',name:'Lumi',color:'#6cc4ff',bg:'#1b4a86',fx:'lumi',kit:'mage',pace:.88},
 {id:'lumi2',name:'Lumi',color:'#ff8fd0',bg:'#7a2560',fx:'lumi',kit:'mage',pace:.88,alt:true}      // pink robe, only for when both players pick Lumi
];
/* pace = walking speed compared with the others. Every hunter uses MOVES; the mage replaces some of them with MAGE.
   short = name on the button, dmg = damage, cd = cooldown in ticks (60 = 1 second), wind = ticks before it lands, gain = power earned on hit,
   stuck = ticks a stunned rival cannot move */
const MOVES={
 atk:{name:'Attack',short:'Attack',dmg:[5,5,9],wind:6,reach:34,gain:5},
 dash:{name:'Dash',short:'Dash',cd:52,safe:14},
 wave:{name:'Blade Wave',short:'Wave',dmg:9,cd:150,wind:10,speed:4.1,gain:6},
 nova:{name:'Quake',short:'Quake',dmg:16,cd:360,wind:24,radius:60,gain:7},
 raise:{name:'Raise Shadows',short:'Shadows',cd:0,wind:24,power:100,life:480},
 stun:{name:'Stun Strike',short:'Stun',dmg:4,cd:240,wind:15,reach:44,stuck:120,gain:4}
};
/* speed = flight speed, life = ticks it flies, slow = ticks the rival is slowed, fall = ticks before a comet lands, every = ticks between blizzard comets */
const MAGE={
 atk:{name:'Ice Bolt',short:'Attack',dmg:[4,4,7],wind:9,speed:3.6,life:28,gain:4},
 dash:{name:'Blink',short:'Blink',cd:130,safe:12,far:64},
 wave:{name:'Frost Orb',short:'Orb',dmg:8,cd:190,wind:12,speed:1.75,life:150,turn:.035,slow:90,gain:6},
 nova:{name:'Ice Comet',short:'Comet',dmg:13,cd:330,wind:18,fall:40,radius:32,gain:7},
 raise:{name:'Blizzard',short:'Blizzard',cd:0,wind:24,power:100,life:280,every:26,dmg:8,radius:27},
 stun:{name:'Freeze',short:'Freeze',dmg:4,cd:240,wind:24,speed:2.8,life:30,stuck:120,gain:4}
};
for(const h of HUNTERS){h.fx??=h.id;h.moves=h.kit==='mage'?{...MOVES,...MAGE}:MOVES}
/* things that fly or fall: r = size, s = drawing scale, str = when two collide the weaker one breaks, 0 = cannot be hit */
const SHOTS={wave:{r:16,str:2},bolt:{r:6,str:2,img:'fx_bolt'},ice:{r:6,str:1,img:'fx_ice',s:.8},ice2:{r:9,str:2,img:'fx_ice',s:1.25},orb:{r:10,str:2,img:'fx_orb'},freeze:{r:9,str:2,img:'fx_freeze'},comet:{r:0,str:0,img:'fx_comet'},hail:{r:0,str:0,img:'fx_comet',s:.8},storm:{r:0,str:0}};
const SHADOWS={goblin:{hp:15,dmg:3,spd:1.0,reach:18,wind:22,rest:44,r:8},wolf:{hp:13,dmg:4,spd:1.35,reach:46,wind:26,rest:56,r:9},mage:{hp:11,dmg:4,spd:.7,reach:130,wind:36,rest:72,r:8}};
/* CPU: think = ticks between decisions, react = delay before dodging, dodge/aggro/skill = chances */
const LEVELS={
 easy:{name:'Easy',think:34,react:16,dodge:.12,aggro:.4,skill:.25},
 normal:{name:'Normal',think:18,react:9,dodge:.42,aggro:.68,skill:.55},
 hard:{name:'Hard',think:9,react:4,dodge:.78,aggro:.9,skill:.85}
};
const ARENAS=[
 {id:'stone',name:'Old Hollow',pillars:[[.3,.44],[.7,.44],[.3,.8],[.7,.8]],floor:'#4a4358',f2:'#413a4e',edge:'#5b5269',crack:'#332c3f',wall:'#6a6278',wallS:'#39324a',top:'#251f33',spot:'#5d7a4a',flag:'#8d3a5a',flagS:'#5e2742'},
 {id:'ember',name:'Furnace',pillars:[[.5,.6]],floor:'#5a3c40',f2:'#4e3238',edge:'#704d4b',crack:'#38222d',wall:'#7a5450',wallS:'#44293a',top:'#2a1826',spot:'#e0682f',flag:'#c25a24',flagS:'#83381d'},
 {id:'frost',name:'Frozen Hall',pillars:[[.5,.4],[.5,.84]],floor:'#4b5f84',f2:'#425477',edge:'#6079a3',crack:'#2f3e60',wall:'#7f9cc0',wallS:'#3c5078',top:'#1f2a48',spot:'#cfe8f5',flag:'#3f6fd1',flagS:'#2b4a9c'}
];
/* foot = pixels from the top of the frame to the feet; anims = [first row, frame count]. From sprites/meta.json */
const HUNTER_SHEET={size:64,foot:45,idle:[0,2],run:[2,6],atk:[8,5],cast:[13,3],dash:[16,1],down:[17,1],atk2:[18,5],hurt:[23,1],win:[24,2]};
const SHEETS={goblin:{size:64,foot:45,walk:[0,4],atk:[4,3]},wolf:{size:64,foot:45,walk:[0,4],atk:[4,3]},mage:{size:64,foot:45,walk:[0,4],atk:[4,3]},pillar:{size:64,foot:45},crystal:{size:64,foot:45}};
/* Skill effects: n = frame count, t = ticks per frame, c = frame size. To use another VFX pack, replace the file in sprites/ and update these numbers. */
const FX={fx_hit:{n:5,t:3,c:96},fx_victory:{n:10,t:6,c:96},fx_shadow:{n:8,t:5,c:96},fx_bolt:{n:4,t:5,c:96},fx_stun:{n:7,t:3,c:96},fx_ice:{n:3,t:4,c:96,dirs:1},fx_orb:{n:6,t:5,c:96},fx_freeze:{n:4,t:4,c:96},fx_block:{n:5,t:4,c:96},fx_comet:{n:3,t:4,c:96},fx_spikes:{n:8,t:4,c:96},fx_blink:{n:7,t:3,c:96},fx_flake:{n:9,t:4,c:96,ground:1}};
for(const h of HUNTERS){SHEETS[h.id]=HUNTER_SHEET;if(!h.kit){FX['fx_slash_'+h.id]={n:6,t:3,c:96,dirs:1};FX['fx_wave_'+h.id]={n:3,t:4,c:96,dirs:1}}FX['fx_nova_'+h.fx]={n:8,t:4,c:96,ground:1}}
