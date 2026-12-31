/* ===== EVERYTHING YOU CAN TWEAK WITHOUT TOUCHING THE GAME CODE ===== */
/* settings for the service that introduces two players; empty = PeerJS's free public one */
const PEER_OPTIONS={};
/* the page the invite button copies on claude.ai; anywhere else it makes its own link */
const GAME_LINK='https://claude.ai/artifact/EsHL4o3784JAn1dkA7iQVw';
/* crit = chance and strength of a critical hit, only against dungeon monsters; combo = ticks before the hit counter ends;
   cut = ticks the fight stands still for a full-power close-up (never in an online party) */
/* breakBar = size of a boss's break bar as a part of its health, breakLast = ticks it lies open, breakTimes = damage meanwhile */
const RULES={hp:130,wins:2,seconds:60,speed:1.45,dashSpeed:5,crit:.15,critTimes:1.5,breakBar:.2,breakLast:210,breakTimes:1.5,combo:120,cut:54};
/* The assassin uses MOVES; MAGE and ARCHER replace them.
   short = name on the button, dmg = damage, cd = cooldown in ticks (60 = 1 second), wind = ticks before it lands, gain = power earned on hit,
   stuck = ticks a stunned rival cannot move. Thousand Cuts: dmg = each cut, last = when all cuts burst, far = how far it reaches, fall = ticks before the first cut */
const MOVES={
 atk:{name:'Attack',short:'Attack',dmg:[5,5,8],wind:6,reach:34,gain:5},
 dash:{name:'Dash',short:'Dash',cd:52,safe:14},
 wave:{name:'Blade Wave',short:'Wave',dmg:9,cd:150,wind:10,speed:4.1,gain:6},
 nova:{name:'Blade Storm',short:'Storm',dmg:16,cd:360,wind:24,radius:60,gain:7},
 raise:{name:'Thousand Cuts',short:'Cuts',cd:0,wind:24,power:100,dmg:4,last:16,radius:72,far:320,fall:4,every:7,life:53},
 stun:{name:'Stun Strike',short:'Stun',dmg:4,cd:240,wind:15,reach:44,stuck:120,gain:4}
};
/* speed = flight speed, life = ticks it flies, slow = ticks the rival is slowed, fall = ticks before the lance lands, hang = ticks the fireballs wait in the air, wild = their damage in a dungeon. Burning World works like Thousand Cuts */
const MAGE={
 atk:{name:'Firebolt',short:'Attack',dmg:[4,4,7],wind:9,speed:4.2,life:25,gain:4},
 dash:{name:'Ember Step',short:'Step',cd:130,safe:12,far:64},
 wave:{name:'Flame Volley',short:'Volley',dmg:1,wild:2,cd:190,wind:12,balls:5,hang:14,speed:2.7,life:80,turn:.03,slow:20,gain:1},
 nova:{name:'Falling Lance',short:'Lance',dmg:13,cd:330,wind:18,fall:40,radius:32,gain:7},
 raise:{name:'Burning World',short:'Burn',cd:0,wind:24,power:100,dmg:5,last:20,radius:80,far:320,fall:6,every:10,life:76,slow:50},
 stun:{name:'Fire Cage',short:'Cage',dmg:4,cd:240,wind:24,speed:2.8,life:30,stuck:120,gain:4}
};
/* spread = angle between the three arrows, arm = ticks before a trap is ready, chase = how fast the circle of Dragonfall follows the enemy */
const ARCHER={
 atk:{name:'Quick Arrow',short:'Attack',dmg:[3,3,6],wind:7,speed:5,life:26,gain:4},
 dash:{name:'Leap Shot',short:'Leap',cd:70,safe:13,arrow:true},
 wave:{name:'Triple Shot',short:'Triple',dmg:4,cd:170,wind:12,speed:4.4,life:22,spread:.24,gain:3},
 nova:{name:'Snare Trap',short:'Trap',dmg:10,cd:300,wind:14,radius:17,arm:24,life:720,slow:70,gain:6},
 raise:{name:'Dragonfall',short:'Dragon',cd:0,wind:24,power:100,dmg:3,last:16,radius:40,far:320,fall:10,every:8,life:84,chase:.45},
 stun:{name:'Shock Arrow',short:'Shock',dmg:4,cd:240,wind:22,speed:3.6,life:27,stuck:120,gain:4}
};
/* The characters. pace = walking speed, range = distances the computer keeps: too near, too far, shoots from, styles and accent = what Edit look offers,
   looks = ready-made looks: [name, style, hair, skin, outfit, accent, power], numbers from SWATCH below */
const KITS=[
 {id:'sword',name:'Assassin',pace:1,moves:MOVES,fx:['nova','slash','wave','whirl','pierce','smoke','blink'],accent:'Scarf',styles:['Spiky','Long','Ponytail','Hood'],looks:[['Ash',0,0,1,0,0,0],['Vesper',0,6,1,3,7,2],['Cinder',0,4,1,2,2,3],['Sol',0,3,1,8,3,4]]},
 {id:'mage',name:'Mage',pace:.93,range:[72,108,112],moves:{...MOVES,...MAGE},fx:['nova','fire','ball','lance','pillar','scorch','step','cage','cell'],accent:'Hat and cape',styles:['Witch hat','Twin tails','Hood','Circlet'],looks:[['Blaze',0,0,0,2,5,3],['Rosa',1,8,0,9,7,5],['Ember',2,4,2,2,0,3],['Fern',3,9,3,6,3,6]]},
 {id:'archer',name:'Archer',pace:.96,range:[80,114,122],moves:{...MOVES,...ARCHER},fx:['nova','arrow','gale','wing','shock','gust','dragon','trap','snare'],accent:'Cape and hat',styles:['Feather cap','Ponytail','Hood','Long'],looks:[['Robin',0,2,1,6,1,6],['Dawn',1,3,0,1,0,4],['Shade',2,1,2,1,7,2],['River',3,7,3,5,8,1]]}
];
/* what each character says to the enemy when they use full power; {foe} becomes the enemy's name */
const TALK={
 sword:['Too slow, {foe}.','You never saw me move.','Count the cuts. I did.','Stand still. It is already over.','Blink and you lose, {foe}.'],
 mage:['Too hot for you, {foe}?','Burn. All of it.','Today\'s forecast: fire.','I hope you like your loss well done.','Hold still, {foe}. You are the candle.'],
 archer:['Run, {foe}. I like a moving target.','I never miss. You will see.','The sky is aiming at you, {foe}.','Duck! Oh, too late.','Say hello to my dragon, {foe}.']
};
const SWATCH={
 hair:[['White','#e9e2d6'],['Black','#40384f'],['Brown','#8a5536'],['Blonde','#f5cf5e'],['Orange','#e8622e'],['Red','#b82f45'],['Violet','#6a4f9e'],['Blue','#4a86d8'],['Pink','#f08fbe'],['Green','#4fae78']],
 skin:[['Fair','#f7d0ae'],['Light','#e3a982'],['Tan','#c58a5e'],['Brown','#94603f'],['Dark','#684331']],
 outfit:[['Navy','#39405c'],['Black','#322e3e'],['Wine','#7a2f3f'],['Violet','#6d2f63'],['Blue','#3f7fd0'],['Teal','#1f7a78'],['Green','#3d7a4a'],['Brown','#7a5238'],['White','#cfd0e2'],['Pink','#c4508f']],
 accent:[['Red','#d8324a'],['Orange','#d8692c'],['Gold','#ffc04a'],['Green','#2f9c74'],['Teal','#3fb8b0'],['Black','#3a3348'],['Blue','#27468c'],['Violet','#a87bff'],['White','#eef0f6'],['Pink','#ff8fd0']],
 /* powers: colour of the player's bars, menu background, then the four shades of every skill */
 power:[['Mint','#4fd9c0','#17595c','#ffffff','#c9fff0','#5fe3cb','#2a8f96'],['Ice','#6cc4ff','#1b4a86','#ffffff','#bff0ff','#5ab4ff','#2a56b8'],['Violet','#b48cff','#402a78','#f3e6ff','#c79bff','#7c4fd0','#3a2272'],['Fire','#ff9440','#91401a','#fff6d8','#ffd070','#f0683c','#9c2740'],
  ['Gold','#f7cf52','#6b5314','#ffffff','#fff0a8','#ffc53a','#c9732a'],['Pink','#ff8fd0','#7a2560','#fff0fa','#ffc0e6','#f062b4','#8a2a78'],['Leaf','#8fdc62','#2c5e26','#faffe0','#d6f59a','#7cc94a','#2f7a44'],['Blood','#ff5a70','#7a1c33','#ffe6e0','#ff9a92','#e0344e','#7a1638']]
};
/* things that fly, fall or wait: r = size, s = drawing scale, str = when two collide the weaker one breaks, 0 = cannot be hit, 3 = cannot be cut, hot = daggers go through it */
const SHOTS={wave:{r:16,str:2,fx:'wave'},fire:{r:6,str:1,hot:1,fx:'fire',s:.8},fire2:{r:9,str:2,hot:1,fx:'fire',s:1.25},ball:{r:7,str:1,hot:1,fx:'ball',s:.8},cage:{r:9,str:2,hot:1,fx:'cage'},lance:{r:0,str:0,fx:'lance',s:1.2},
 arrow:{r:5,str:1,fx:'arrow',s:.85},arrow3:{r:7,str:2,fx:'gale'},fan:{r:5,str:1,fx:'wing',s:.9},shock:{r:8,str:2,fx:'shock'},trap:{r:0,str:0,fx:'trap'},web:{r:0,str:0},
 /* monsters' shots */
 ember:{r:7,str:2,img:'fx_ember'},star:{r:7,str:1,img:'fx_star'},spit:{r:7,str:1,img:'fx_spore'}};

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
const HUNTER_SHEET={size:64,foot:45,idle:[0,2],run:[2,6],atk:[8,5],cast:[13,3],dash:[16,1],down:[17,1],atk2:[18,5],hurt:[23,1],win:[24,2],atk3:[26,5]};
const SHEETS={pillar:{size:64,foot:45},crystal:{size:64,foot:45},
 glowcap:{size:64,foot:45},boiler:{size:64,foot:45},obelisk:{size:64,foot:45},sprout:{size:64,foot:45},cog:{size:64,foot:45},globe:{size:64,foot:45},gate:{size:64,foot:45}};
for(const k of['spore','beetle','puff','imp','kettle','hound','wisp','knight','moth'])SHEETS[k]={size:64,foot:45,walk:[0,4],atk:[4,3]};
for(const k of['queen','kiln','eclipse'])SHEETS[k]={size:128,foot:89,walk:[0,4],atk:[4,3],atk2:[7,3],down:[10,1]};
/* Skill effects: n = frame count, t = ticks per frame, c = frame size. To use another VFX pack, replace the file in sprites/ and update these numbers. */
const FX={fx_hit:{n:5,t:3,c:96},fx_victory:{n:10,t:6,c:96},fx_shadow:{n:8,t:5,c:96},fx_stun:{n:7,t:3,c:96},
 fx_spore:{n:4,t:5,c:96},fx_puff:{n:8,t:4,c:96,ground:1},fx_ember:{n:4,t:4,c:96},fx_flame:{n:8,t:3,c:96},fx_star:{n:4,t:5,c:96},fx_starfall:{n:8,t:3,c:96},fx_smash:{n:8,t:3,c:96,ground:1},fx_heal:{n:8,t:4,c:96},fx_revive:{n:10,t:4,c:96},fx_warp:{n:7,t:3,c:96}};
/* effects repainted in each player's power colour; these come from js/art.js, see the README */
const POWERFX={slash:{n:6,t:3,c:96,dirs:1},wave:{n:3,t:4,c:96,dirs:1},nova:{n:8,t:4,c:96,ground:1},fire:{n:3,t:4,c:96,dirs:1},ball:{n:4,t:4,c:96},cage:{n:4,t:4,c:96},cell:{n:7,t:4,c:96},lance:{n:3,t:4,c:96},pillar:{n:8,t:4,c:96},scorch:{n:8,t:6,c:96,ground:1},step:{n:7,t:3,c:96},blink:{n:7,t:3,c:96},arrow:{n:2,t:4,c:96,dirs:1},gale:{n:3,t:3,c:96,dirs:1},wing:{n:3,t:4,c:96,dirs:1},shock:{n:3,t:3,c:96,dirs:1},gust:{n:6,t:3,c:96},snare:{n:8,t:4,c:96},whirl:{n:8,t:3,c:96},pierce:{n:6,t:3,c:96,dirs:1},smoke:{n:6,t:3,c:96},dragon:{n:3,t:3,c:96,dirs:1},trap:{n:3,t:10,c:96,ground:1}};
