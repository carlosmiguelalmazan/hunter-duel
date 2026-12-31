/* ===== DUNGEONS: one to four hunters against monsters, room after room, with a boss at the end =====
   The shapes of the rooms are in maps.js. Everything that moves here must give the same result on every device,
   so chance comes from rnd() with numbers both sides know, never from Math.random. */

/* hp, dmg = per hit, spd = walking speed, reach = starts an attack from here, wind = ticks of warning, rest = ticks between attacks,
   r = size, mass = how hard it is to push (lower = harder), fly = crosses gaps, keep = distance it likes, ai = how it fights (see ATTACK) */
const FOES={
 spore:{name:'Spore',hp:24,dmg:7,spd:.66,reach:22,wind:26,rest:44,r:8,ai:'melee',leaves:'cloud'},
 beetle:{name:'Horn Beetle',hp:40,dmg:11,spd:.55,reach:130,wind:38,rest:76,r:10,ai:'charge',mass:.5},
 puff:{name:'Puffweed',hp:26,dmg:8,spd:0,reach:200,wind:30,rest:96,r:9,ai:'lob',mass:.25},
 imp:{name:'Cinder Imp',hp:20,dmg:6,spd:.92,reach:150,wind:28,rest:78,r:7,ai:'shoot',shot:'ember',keep:84},
 kettle:{name:'Kettle',hp:44,dmg:13,spd:.46,reach:34,wind:46,rest:80,r:10,ai:'burst',radius:44,mass:.45},
 hound:{name:'Slag Hound',hp:28,dmg:8,spd:1.12,reach:62,wind:26,rest:66,r:9,ai:'lunge'},
 wisp:{name:'Ring Wisp',hp:20,dmg:6,spd:.7,reach:160,wind:36,rest:92,r:8,ai:'shoot',shot:'star',fan:3,fly:1,keep:96},
 knight:{name:'Star Knight',hp:52,dmg:12,spd:.72,reach:32,wind:32,rest:56,r:9,ai:'sweep',radius:44,shield:1,mass:.5},
 moth:{name:'Moon Moth',hp:20,dmg:7,spd:1.0,reach:70,wind:28,rest:62,r:8,ai:'lunge',fly:1},
 queen:{name:'Queen Mycelia',title:'She was here before the roots',hp:640,dmg:12,spd:.34,reach:60,wind:40,rest:74,r:26,ai:'boss',boss:1,mass:.05,moves:['slam','bombs','brood','ring','slam','bombs']},
 kiln:{name:'The Kiln',title:'Somebody woke it up',hp:740,dmg:13,spd:.5,reach:60,wind:44,rest:70,r:24,ai:'boss',boss:1,mass:.04,moves:['pound','charge','vents','pound','charge']},
 eclipse:{name:'Eclipse Oracle',title:'It has read your last star',hp:780,dmg:13,spd:.62,reach:70,wind:38,rest:62,r:20,ai:'boss',boss:1,fly:1,mass:.05,moves:['scythe','stars','ring','step','beam','scythe']}
};
for(const k in FOES)FOES[k].wild=1;
/* waves: for each room, groups of [monster, how many]; more players add more monsters. The last room holds the boss. */
const DUNGEONS=[
 {id:'glow',name:'Glowcap Hollow',short:'Glowcap',boss:'queen',tip:'Bouncy caps throw you across. Knock monsters into the dark.',rooms:[
  {map:'glow1',name:'Rootgate',waves:[[['spore',4]],[['spore',3],['puff',1]]]},
  {map:'glow2',name:'The Hanging Caps',waves:[[['beetle',2],['spore',2]],[['puff',2],['spore',3]]]},
  {map:'glow3',name:'Lantern Bridge',waves:[[['spore',3],['puff',2]],[['beetle',3],['puff',1]]]},
  {map:'glow4',name:'Old Gills',waves:[[['beetle',2],['spore',4]],[['puff',2],['beetle',2],['spore',2]]]},
  {map:'glowB',name:'The Crown Cap'}]},
 {id:'forge',name:'Sleeping Forge',short:'Forge',boss:'kiln',tip:'Belts carry you. Lure monsters over the fire vents.',rooms:[
  {map:'forge1',name:'Cold Intake',waves:[[['imp',3],['hound',1]],[['hound',2],['imp',2]]]},
  {map:'forge2',name:'Sorting Belts',waves:[[['kettle',2],['imp',2]],[['hound',3],['imp',2]]]},
  {map:'forge3',name:'Tooth and Gear',waves:[[['kettle',2],['hound',2]],[['imp',4],['kettle',1]]]},
  {map:'forge4',name:'Bellows Hall',waves:[[['hound',4],['imp',2]],[['kettle',3],['imp',3]]]},
  {map:'forgeB',name:'The Firebox'}]},
 {id:'star',name:'Starfall Observatory',short:'Starfall',boss:'eclipse',tip:'Star gates join far discs. Mind the little planets.',rooms:[
  {map:'star1',name:'First Light',waves:[[['wisp',2],['moth',2]],[['knight',1],['moth',3]]]},
  {map:'star2',name:'Crescent Walk',waves:[[['knight',2],['wisp',2]],[['moth',4],['wisp',1]]]},
  {map:'star3',name:'The Open Ring',waves:[[['wisp',3],['knight',1]],[['knight',2],['moth',3]]]},
  {map:'star4',name:'Long Orbit',waves:[[['moth',4],['knight',2]],[['wisp',3],['knight',2],['moth',1]]]},
  {map:'starB',name:'The Eyepiece'}]}
];
/* monsters' health and damage on each difficulty; ally, bossAlly = extra health for every hunter after the first */
const TOUGH={easy:{hp:.75,dmg:.6},normal:{hp:1,dmg:1},hard:{hp:1.3,dmg:1.4},ally:.2,bossAlly:.7};
/* areas on the floor: a warning first, then the hit. o = circle, c = cone (half angle), l = line (width); live = ticks it stays,
   every = hits again after so many ticks, fx = effect when it goes off */
const ZONES={
 slam:{o:1,live:5,fx:'fx_smash',size:52,snd:'nova',push:6,stun:22,shake:12},
 spore:{o:1,live:4,fx:'fx_puff',size:34,snd:'pop',lob:'fx_spore',after:'cloud',push:2,stun:10},
 cloud:{o:1,live:180,every:36,push:0,stun:0,share:.4},
 steam:{o:1,live:5,fx:'fx_puff',size:36,snd:'steam',push:5,stun:18,shake:5},
 fire:{o:1,live:22,every:30,fx:'fx_flame',size:22,snd:'flame',push:3,stun:12},
 star:{o:1,live:4,fx:'fx_starfall',size:30,snd:'ice',fall:'fx_star',push:3,stun:12},
 sweep:{c:1.05,live:5,snd:'swing',push:4,stun:16},
 path:{l:20,live:0},road:{l:46,live:0},
 beam:{l:15,live:170,every:14,snd:'beam',push:2,stun:8},
 heart:{o:1,live:1200}
};
const ZK=Object.keys(ZONES),DLV=Object.keys(LEVELS);
let D=null,zones=[];                                       // D = the run: dungeon, level, players at the start, room, wave, gate open, spare lives, monsters beaten, ticks, waiting time
const hurts=v=>Math.max(1,Math.round(v*TOUGH[DLV[D.lv]].dmg)),lifeOf=k=>Math.round(FOES[k].hp*TOUGH[DLV[D.lv]].hp*(1+(D.n-1)*(FOES[k].boss?TOUGH.bossAlly:TOUGH.ally)));
const living=()=>F.filter(f=>f.hp>0&&!f.off),wildOnes=()=>mobs.filter(m=>m.d.wild);
const zone=(k,x,y,r,wait,dmg,o={})=>{if(zones.length<40)zones.push({k,x,y,r,a:0,t:0,w:wait,dmg,spin:0,own:0,sx:x,sy:y,...o})};

/* ---------- finding the way: distances to a target over the walkable floor, in steps of 16 pixels ---------- */
function navOf(m){
  if(m.nav)return m.nav;const w=Math.ceil(m.w/16),h=Math.ceil(m.h/16),ok=new Uint8Array(w*h);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)ok[j*w+i]=canLand(i*16+8,j*16+8,6)?1:0;
  return m.nav={w,h,ok,flows:new Map(),pads:(m.pads||[]).map(p=>({p,from:(p.y>>4)*w+(p.x>>4),to:(p.ty>>4)*w+(p.tx>>4)}))};
}
function flowTo(x,y){
  const n=navOf(MAP),cx=clamp(x>>4,0,n.w-1),cy=clamp(y>>4,0,n.h-1);let c=cy*n.w+cx;
  if(!n.ok[c]){let b=1e9;for(let j=-2;j<3;j++)for(let i=-2;i<3;i++){const X=cx+i,Y=cy+j;if(X<0||Y<0||X>=n.w||Y>=n.h||!n.ok[Y*n.w+X])continue;const d=i*i+j*j;if(d<b){b=d;c=Y*n.w+X}}}
  let f=n.flows.get(c);if(f)return f;
  f=new Int16Array(n.w*n.h).fill(-1);f[c]=0;const q=[c];
  for(let k=0;k<q.length;k++){const p=q[k];for(const l of n.pads)if(l.to===p&&f[l.from]<0){f[l.from]=f[p]+1;q.push(l.from)}const i=p%n.w,j=p/n.w|0,s=(X,Y)=>X>=0&&Y>=0&&X<n.w&&Y<n.h&&n.ok[Y*n.w+X];
    for(const [a,b] of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]])if(s(i+a,j+b)&&s(i+a,j)&&s(i,j+b)){const t=p+a+b*n.w;if(f[t]<0){f[t]=f[p]+1;q.push(t)}}}
  if(n.flows.size>400)n.flows.clear();n.flows.set(c,f);return f;
}
function clearWay(x,y,tx,ty,r){const d=Math.hypot(tx-x,ty-y),n=Math.ceil(d/9);for(let i=1;i<n;i++){const X=x+(tx-x)*i/n,Y=y+(ty-y)*i/n;if(edgeDist(X,Y)<r||wallDist(X,Y)<r)return false}return !props.some(p=>{const k=clamp(((p.x-x)*(tx-x)+(p.y-y)*(ty-y))/(d*d||1),0,1);return Math.hypot(x+(tx-x)*k-p.x,(y+(ty-y)*k-p.y)*1.3)<p.r+r-3})}
function wayTo(m,o){                                       // the next point to walk to
  if(clearWay(m.x,m.y,o.x,o.y,5))return o;
  const n=navOf(MAP),f=flowTo(o.x,o.y);let i=clamp(m.x>>4,0,n.w-1),j=clamp(m.y>>4,0,n.h-1),best=null;
  for(let s=0;s<5;s++){let b=null,d=1e9;for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){const X=i+u,Y=j+v;if(X<0||Y<0||X>=n.w||Y>=n.h)continue;const q=f[Y*n.w+X];if(q>=0&&q<d){d=q;b=[X,Y]}}
    if(!b)break;const was=j*n.w+i;[i,j]=b;if(d>0&&j*n.w+i===was){const l=n.pads.find(l=>l.from===was);if(l&&!s)best={x:l.p.x,y:l.p.y};break}const p={x:i*16+8,y:j*16+8};if(best&&!clearWay(m.x,m.y,p.x,p.y,5))break;best=p;if(!d)break}
  return best||m;
}
function goTo(m,o,s,turn=0){
  if(m.d.fly){m.wx=o.x;m.wy=o.y}else if(m.anim%8===0||!m.wx||Math.hypot(m.wx-m.x,m.wy-m.y)<4){const p=wayTo(m,o);m.wx=p.x|0;m.wy=p.y|0}
  const a=Math.atan2(m.wy-m.y,m.wx-m.x)+turn;if(Math.hypot(m.wx-m.x,m.wy-m.y)<2)return false;m.x+=Math.cos(a)*s;m.y+=Math.sin(a)*s*.86;m.dir=dirOf(Math.cos(a),Math.sin(a));return true;
}

/* ---------- monsters ---------- */
/* the break bar of a boss: hits wear it down, heavy hits and stuns faster; when it is empty the boss lies open for a while */
const barOf=k=>FOES[k].boss?Math.round(lifeOf(k)*RULES.breakBar):0,broken=m=>!!m.d.boss&&m.brk<=0;
function breakBoss(m){
  m.brk=0;m.dizzy=RULES.breakLast;m.st='walk';m.t=50;calmDown(m);addFx('fx_smash',m.x,m.y,{s:1.6});num(m.x,m.y-28,'BREAK','b');snd('break');quake(16);if(!net&&!calm)stop=10;
}
function spawn(k,x,y,t=34){
  const d=FOES[k],hp=lifeOf(k),m={id:++uid,mob:true,k,d,x,y,team:1,own:-1,hp,max:hp,r:d.r,dir:0,st:'born',t,life:1e6,anim:uid*5%40,kx:0,ky:0,ax:0,ay:0,wx:0,wy:0,flash:0,max0:t,act:0,n:0,dizzy:0,slow:0,bit:false,go:false,brk:barOf(k)};mobs.push(m);return m;
}
const calmDown=m=>{zones=zones.filter(z=>z.own!==m.id||z.t>=z.w&&z.k!=='beam')};       // an interrupted monster takes its warnings back
function stagger(m,{stuck,stun,heavy,slow,dmg}){               // what a hunter's hit does to a monster, besides damage
  if(slow)m.slow=slow;if(m.st==='born')return;
  if(m.d.boss){
    if(broken(m)||m.hp<=0)return;
    m.brk-=dmg*(heavy?1.5:1)+(stuck?barOf(m.k)*.2:0);if(m.brk<=0){breakBoss(m);return}
    if(stuck&&m.st==='walk')m.dizzy=Math.max(m.dizzy,Math.round(stuck*.35));return
  }
  if(stuck){m.dizzy=stuck;m.st='walk';m.t=20;calmDown(m)}else if(heavy&&stun&&m.st!=='hit'){m.st='walk';m.t=Math.max(m.t,24);calmDown(m)}
}
function beaten(m,fell){
  calmDown(m);if(D.kills<9999)D.kills++;if(fell){addFx('fx_warp',m.x,m.y,{s:.6});snd('fall')}else{addFx(m.d.boss?'fx_smash':'fx_shadow',m.x,m.y-12,{s:m.d.boss?2:1});snd(m.d.boss?'ko':'pop')}
  if(m.d.leaves&&!fell)zone(m.d.leaves,m.x,m.y,24,24,hurts(m.d.dmg));
  if(!m.d.boss&&!fell&&rnd(m.id*3.3+D.room)<.2)zone('heart',m.x,m.y,13,20,0);
}
/* ways to fight; each gets the monster, its target, the distance and the angle. wind = the warning starts, hit = it strikes, act = every tick of the attack, true when over */
const ATTACK={
 melee:{hit(m,o,d){if(d<m.d.reach+9)hit(o,hurts(m.d.dmg),m.x,m.y,{push:3,stun:12})},act:m=>m.t<=0,time:16},
 charge:{wind(m,o,d,a){m.ax=a;zone('path',m.x,m.y,150,m.d.wind,0,{a,own:m.id})},
  act(m,o,d){const s=4.3,x=m.x+Math.cos(m.ax)*s,y=m.y+Math.sin(m.ax)*s*.9;if(!m.bit&&d<m.r+2){m.bit=true;hit(o,hurts(m.d.dmg),m.x,m.y,{push:6,stun:22,heavy:true})}
   if(edgeDist(x,y)<m.r||wallDist(x,y)<m.r||props.some(p=>Math.hypot(p.x-x,(p.y-y)*1.3)<p.r+m.r-2)){m.dizzy=64;quake(5);snd('clash');return true}m.x=x;m.y=y;return m.t<=0},time:36},
 lob:{hit(m,o){zone('spore',o.x,o.y,26,54,hurts(m.d.dmg),{sx:m.x,sy:m.y-14});snd('trap')},act:m=>m.t<=0,time:16},
 shoot:{hit(m,o,d,a){const n=m.d.fan||1;for(let i=0;i<n;i++)spit(m,m.d.shot,a+(i-(n-1)/2)*.3,m.d.shot==='star'?1.9:2.2);snd('wave')},act:m=>m.t<=0,time:16},
 burst:{wind(m){zone('steam',m.x,m.y,m.d.radius,m.d.wind,hurts(m.d.dmg),{own:m.id})},act:m=>m.t<=0,time:18},
 sweep:{wind(m,o,d,a){m.ax=a;zone('sweep',m.x,m.y,m.d.radius,m.d.wind,hurts(m.d.dmg),{a,own:m.id})},act:m=>m.t<=0,time:18},
 lunge:{wind(m,o){m.ax=Math.atan2(o.y-m.y,o.x-m.x)},hit(m,o){m.ax=Math.atan2(o.y-m.y,o.x-m.x)},act(m,o,d){const s=5.4*Math.min(1,m.t/12);m.x+=Math.cos(m.ax)*s;m.y+=Math.sin(m.ax)*s*.9;if(!m.bit&&d<m.r+2){m.bit=true;hit(o,hurts(m.d.dmg),m.x,m.y,{push:3,stun:10})}return m.t<=0},time:20}
};
const spit=(m,k,a,v,y=4)=>{if(shots.length<56){const s=makeShot(k,-1,m.x+Math.cos(a)*m.r,m.y-y+Math.sin(a)*m.r*.8,Math.cos(a)*v,Math.sin(a)*v*.9,0);s.dmg=hurts(m.d.boss?9:m.d.dmg);shots.push(s)}};
const onFloor=(x,y,r=8)=>{const p={x,y,r};walls(p);return p};
const near=(m,i,r)=>{const a=rnd(m.id+m.n*7+i*3.1)*6.28,q=Math.sqrt(rnd(m.n*5+i*1.7))*r;return onFloor(m.x+Math.cos(a)*q,m.y+Math.sin(a)*q*.75)};
const angry=m=>m.hp<m.max*.5;
/* boss moves: wind = ticks of warning, time = ticks it lasts, row = attack picture */
const BOSS={
 slam:{wind:48,time:26,row:'atk',start(m){zone('slam',m.x,m.y,angry(m)?92:80,48,hurts(15),{own:m.id})}},
 bombs:{wind:30,time:86,row:'atk2',act(m,o,q){if(q%26===1){const P=living();for(const f of P)zone('spore',f.x,f.y,27,54,hurts(m.d.dmg),{sx:m.x,sy:m.y-50});for(let i=0;i<(angry(m)?3:1);i++){const p=near(m,q+i,150);zone('spore',p.x,p.y,27,54,hurts(m.d.dmg),{sx:m.x,sy:m.y-50})}snd('trap')}}},
 brood:{wind:40,time:30,row:'atk2',hit(m){const n=Math.min(2+D.n,9-wildOnes().length);for(let i=0;i<n;i++){const p=near(m,i,90);spawn('spore',p.x,p.y);addFx('fx_warp',p.x,p.y-10)}snd('raise')}},
 ring:{wind:36,time:70,row:'atk2',act(m,o,q){const star=m.k==='eclipse',n=star?18:12;if(q%24===1){const s=q/24|0,gap=star?Math.round((Math.atan2(o.y-m.y,o.x-m.x)/6.283+1)*n)%n+s*2:-9;for(let i=0;i<n;i++)if(!star||Math.min((i-gap+n*4)%n,(gap-i+n*4)%n)>1)spit(m,star?'star':'spit',(i+(star?0:s%2*.5))/n*6.283,star?1.55:1.7,16);snd('wave')}}},
 pound:{wind:44,time:34,row:'atk',start(m,o,a){m.ax=a;m.ay=0;zone('slam',m.x+Math.cos(a)*34,m.y+Math.sin(a)*26,42,44,hurts(16),{own:m.id})},hit(m){for(const t of angry(m)?[-.55,0,.55]:[0])for(let i=0;i<7;i++){const x=m.x+Math.cos(m.ax+t)*(66+i*30),y=m.y+Math.sin(m.ax+t)*(66+i*30)*.86;if(edgeDist(x,y)>4)zone('fire',x,y,19,14+i*8,hurts(12))}}},
 charge:{wind:54,time:86,row:'atk2',start(m,o,a){m.ax=a;m.bit=false;zone('road',m.x,m.y,330,54,0,{a,own:m.id})},act(m,o,q){const s=angry(m)?5:4.4,x=m.x+Math.cos(m.ax)*s,y=m.y+Math.sin(m.ax)*s*.9;for(const f of foes(1))if(dist(f,m)-f.r<m.r+2)hit(f,hurts(17),m.x,m.y,{push:8,stun:26,heavy:true});if(edgeDist(x,y)<m.r-4){m.dizzy=angry(m)?90:130;quake(14);snd('nova');addFx('fx_smash',x,y);return true}m.x=x;m.y=y;if(q%6===0&&angry(m))zone('fire',m.x,m.y,16,22,hurts(8))}},
 vents:{wind:36,time:64,row:'atk',act(m,o,q){if(q%28===1){const n=14;for(let i=0;i<n;i++)spit(m,'ember',(i+(q>20?.5:0))/n*6.283,2,16);if(angry(m))for(const f of living()){zone('fire',f.x,f.y,22,40,hurts(12));const p=near(m,q,140);zone('fire',p.x,p.y,22,40,hurts(12))}snd('flame')}}},
 scythe:{wind:36,time:24,row:'atk',start(m,o,a){if(angry(m)||dist(m,o)>110)warp(m,o,54);a=Math.atan2(o.y-m.y,o.x-m.x);m.ax=a;zone('sweep',m.x,m.y,96,36,hurts(16),{a,own:m.id})}},
 stars:{wind:30,time:112,row:'atk2',act(m,o,q){if(q%(angry(m)?12:16)===1){const P=living(),f=P[(q/12|0)%P.length];if(f){const v=q%32<16?0:26;zone('star',f.x+(f.in.x||0)*v,f.y+(f.in.y||0)*v*.8,24,46,hurts(m.d.dmg));snd('comet')}}}},
 step:{wind:14,time:20,row:'atk2',hit(m,o){warp(m,o,120);for(let i=0;i<8;i++)spit(m,'star',i/8*6.283,1.8,16)}},
 beam:{wind:52,time:172,row:'atk2',start(m,o,a){const n=angry(m)?3:2;for(let i=0;i<n;i++)zone('beam',m.x,m.y-6,300,52,hurts(9),{a:a+.6+i*6.283/n,spin:(m.n&1?1:-1)*(angry(m)?.0125:.0105),own:m.id})}}
};
function warp(m,o,d){addFx('fx_warp',m.x,m.y-20,{s:1.4});const a=rnd(m.id+m.n*9)*6.28,p=onFloor(o.x+Math.cos(a)*d,o.y+Math.sin(a)*d*.8,m.r);m.x=p.x;m.y=p.y;addFx('fx_warp',m.x,m.y-20,{s:1.4});snd('blink')}
function stepFoe(m){
  const d=m.d;m.anim++;if(m.flash>0)m.flash--;if(m.slow>0)m.slow--;const flung=Math.hypot(m.kx,m.ky)>2;m.x+=m.kx;m.y+=m.ky;m.kx*=.8;m.ky*=.8;
  if(m.hp<=0){beaten(m);return}
  if(flung&&!d.fly&&!d.boss){keepIn(m,m.r,true);if(edgeDist(m.x,m.y)<-5){m.hp=0;beaten(m,true)}return}      // knocked over the edge
  if(m.st==='hop'){const p=MAP.pads?.[m.act];m.t--;if(!p||m.t<=0){m.st='walk';m.t=20;m.act=0;m.wx=0}else{const k=1-m.t/HOP;m.x=p.x+(p.tx-p.x)*k;m.y=p.y+(p.ty-p.y)*k}return}
  if(mode==='play'){
    if(m.dizzy>0){if(!--m.dizzy&&broken(m))m.brk=barOf(m.k)}
    else if(m.st==='born'){if(--m.t<=0){m.st='walk';m.t=d.boss?50:14+m.id*7%30}}
    else{
      const o=nearest(m,foes(1));if(o)d.boss?stepBoss(m,o):stepWild(m,o,d);
    }
  }
  for(const q of mobs)if(q!==m&&q.d.wild&&!d.boss){const dx=m.x-q.x,dy=m.y-q.y,e=Math.hypot(dx,dy)||.1,n=(m.r+q.r)*.9;if(e<n){m.x+=dx/e*(n-e)*.4;m.y+=dy/e*(n-e)*.4}}
  walls(m,d.fly);
}
function takePad(m){                                       // walkers use the caps and gates too when their way leads over one
  const i=(MAP.pads||[]).findIndex(p=>p.x===m.wx&&p.y===m.wy&&Math.hypot(p.x-m.x,p.y-m.y)<7);if(i<0)return false;
  m.st='hop';m.t=HOP;m.act=i;addFx(MAP.theme==='star'?'fx_warp':'fx_hit',m.x,m.y-10,{s:.6});return true;
}
function stepWild(m,o,d){
  const A=ATTACK[d.ai],q=dist(m,o)-o.r,a=Math.atan2(o.y-m.y,o.x-m.x),s=d.spd*(m.slow>0?.55:1);m.t--;
  if(m.st==='walk'){
    m.go=true;
    if(d.keep&&q<d.keep){m.x-=Math.cos(a)*s*.8;m.y-=Math.sin(a)*s*.7;m.dir=dirOf(Math.cos(a),Math.sin(a))}
    else if(d.keep&&q<d.reach*.8&&(d.fly||clearWay(m.x,m.y,o.x,o.y,2))){const t=a+(m.id&1?1.57:-1.57);m.x+=Math.cos(t)*s*.6;m.y+=Math.sin(t)*s*.5;m.dir=dirOf(Math.cos(a),Math.sin(a))}
    else if(!d.fly&&s&&takePad(m));
    else if(q>(d.keep||d.ai==='charge'?d.reach*.55:d.reach*.7)&&s)goTo(m,o,s,d.fly?Math.sin(m.anim*.05)*.6:0);
    else{m.go=false;m.dir=dirOf(Math.cos(a),Math.sin(a))}
    if(m.t<=0&&q<d.reach&&(d.fly||d.ai==='lob'||clearWay(m.x,m.y,o.x,o.y,3))){m.st='wind';m.t=m.max0=d.wind;m.bit=false;m.dir=dirOf(Math.cos(a),Math.sin(a));A.wind?.(m,o,q,a)}
  }else if(m.st==='wind'){if(m.t<=0){m.st='hit';m.t=A.time;A.hit?.(m,o,q,a)}}
  else if(A.act(m,o,q,a)){m.st='walk';m.t=d.rest+m.id*11%24}
}
function stepBoss(m,o){
  const d=m.d,q=dist(m,o)-o.r,a=Math.atan2(o.y-m.y,o.x-m.x),B=BOSS[d.moves[m.act]];m.t--;
  if(m.st==='walk'){m.go=q>d.reach;if(m.go)goTo(m,o,d.spd*(m.slow>0?.7:1));else m.dir=dirOf(Math.cos(a),Math.sin(a));if(m.t<=0){m.act=m.n++%d.moves.length;const N=BOSS[d.moves[m.act]];m.st='wind';m.t=m.max0=N.wind;m.dir=dirOf(Math.cos(a),Math.sin(a));N.start?.(m,o,a)}}
  else if(m.st==='wind'){if(m.t<=0){m.st='hit';m.t=m.max0=B.time;B.hit?.(m,o,a)}}
  else if(B.act?.(m,o,m.max0-m.t,a)||m.t<=0){m.st='walk';m.t=Math.round(d.rest*(angry(m)?.65:1))}
}

/* ---------- areas on the floor, and what the room itself does ---------- */
function inZone(z,f){
  const Z=ZONES[z.k];if(Z.o)return dist(z,f)-f.r*.5<z.r;
  const dx=f.x-z.x,dy=f.y-z.y;if(Z.c){const e=Math.atan2(dy,dx)-z.a;return dist(z,f)-f.r<z.r&&(Math.abs(Math.atan2(Math.sin(e),Math.cos(e)))<Z.c||dist(z,f)<12)}
  const c=Math.cos(z.a),s=Math.sin(z.a),u=dx*c+dy*s;return u>0&&u<z.r&&Math.abs(dy*c-dx*s)<Z.l/2+f.r*.5;
}
function stepZone(z){
  const Z=ZONES[z.k],m=z.own?mobs.find(q=>q.id===z.own):null;z.t++;z.a+=z.t>z.w?z.spin:0;
  if(z.k==='heart'){if(z.t>z.w&&mode==='play')for(const f of living())if(dist(z,f)<z.r+4&&f.hp<RULES.hp){mend(f,16);addFx('fx_heal',f.x,f.y-14,{s:.8});snd('heal');return false}return z.t<Z.live}
  if(z.own&&z.k==='beam'){if(!m||m.hp<=0)return false}
  if(z.t===z.w&&Z.live){if(Z.fx)addFx(Z.fx,z.x,z.y-(Z.fx==='fx_flame'?14:0),{s:z.r/Z.size});if(Z.snd)snd(Z.snd);if(Z.shake)quake(Z.shake)}
  if(z.t>=z.w&&z.t<z.w+Z.live&&mode==='play'&&((z.t-z.w)%(Z.every||1e4)===0))
    for(const f of foes(1))if(inZone(z,f))hit(f,Math.max(1,Math.round(z.dmg*(Z.share||1))),z.x,z.y,{push:Z.push,stun:Z.stun,heavy:z.dmg>=15});
  if(z.t>=z.w+Z.live){if(Z.after)zone(Z.after,z.x,z.y,z.r,8,z.dmg);return false}
  return true;
}
function roomTricks(){                                     // belts, fire vents, planets, bouncy caps and star gates
  const m=MAP,all=[...living(),...mobs.filter(q=>q.hp>0)];
  for(const b of m.belts||[])for(const f of all)if(f.x>b.x&&f.x<b.x+b.w&&f.y>b.y&&f.y<b.y+b.h&&f.st!=='hop'&&!f.d?.fly){f.x+=b.dx;f.y+=b.dy;walls(f)}
  if(simT%16===0)for(const v of m.vents||[])if(ventState(v,D.time)===2)for(const f of all)if(dist(v,f)-f.r*.5<v.r&&f.st!=='hop')hit(f,f.h?hurts(9):14,v.x,v.y,{push:3,stun:12});
  for(const o of m.orbits||[]){const [x,y]=orbitPos(o,D.time);for(const f of all)if(f.st!=='hop'&&Math.hypot(f.x-x,(f.y-y)*1.2)<o.r+f.r-1&&(f.h||simT%20===0))hit(f,f.h?hurts(9):14,x,y,{push:6,stun:18,heavy:true})}
  for(const f of living()){
    if(f.st==='hop')continue;const p=(m.pads||[]).findIndex(q=>Math.hypot(q.x-f.x,(q.y-f.y)*1.3)<13);if(p<0)f.pad=-1;
    else if(f.pad!==-2&&f.pad!==p&&mode==='play'&&f.dizzy<=0&&['idle','run','dash'].includes(f.st)){f.st='hop';f.t=0;f.pad=p;f.inv=Math.max(f.inv,36);snd(m.theme==='star'?'blink':'jump',f.i);if(m.theme==='star')addFx('fx_warp',f.x,f.y-14,{},f.i)}
  }
}
const HOP=30;
function stepHop(f){                                       // in the air between two pads, or gone between two star gates
  const p=MAP.pads?.[f.pad];if(!p){f.st='idle';return}const k=Math.min(1,f.t/HOP);f.x=p.x+(p.tx-p.x)*k;f.y=p.y+(p.ty-p.y)*k;f.dir=dirOf(p.tx-p.x,p.ty-p.y);
  if(f.t>=HOP){f.st='idle';f.pad=-2;if(MAP.theme==='star')addFx('fx_warp',f.x,f.y-14,{},f.i);else snd('land',f.i)}
}

/* ---------- how a run goes (decided by one device: the one that started it) ---------- */
function enterRoom(){
  const R=DUNGEONS[D.k].rooms[D.room];loadMap(R.map);mobs=[];shots=[];zones=[];fx=[];clearFeel();mode='intro';phaseT=0;D.wave=0;D.open=0;D.gate=0;D.wait=0;stop=shake=0;
  F.forEach((f,i)=>{const [x,y]=MAP.start[i%4],n=fighter(i,0,f.power);Object.assign(n,{x,y,hp:f.hp>0?f.hp:Math.round(RULES.hp*.5),off:f.off});if(n.off)n.hp=0;n.lag=n.hp;F[i]=n});jumpCam();
  const boss=!R.waves;if(boss){const [x,y]=MAP.boss,m=spawn(DUNGEONS[D.k].boss,x,y,60);m.dir=dirOf(F[0].x-x,F[0].y-y);say(m.d.name,m.d.title,130);snd('raise')}else say(D.room?R.name:DUNGEONS[D.k].name,D.room?'Room '+(D.room+1)+' of 5':R.name,96);
  if(net)net.carry=F.map(()=>0);for(const k of keys)for(const n in k)k[n]=0;hud();
}
function nextWave(){
  const W=DUNGEONS[D.k].rooms[D.room].waves[D.wave++],P=[...MAP.spawn].sort((a,b)=>rnd(a[0]+D.wave*7+a[1])-rnd(b[0]+D.wave*7+b[1]));let i=0;
  const far=P.filter(([x,y])=>living().every(f=>Math.hypot(f.x-x,f.y-y)>76));if(far.length>2)P.splice(0,P.length,...far);
  for(const [k,n] of W)for(let j=0;j<Math.round(n*(1+(D.n-1)*.25))&&i<11;j++,i++){const [x,y]=P[i%P.length],r=(i/P.length|0)*14,p=onFloor(x+r,y+r*.6,9);spawn(k,p.x,p.y,34+i*5);addFx('fx_warp',p.x,p.y-12)}
  snd('spawn');
}
const mend=(f,n)=>{const b=f.hp;f.hp=Math.min(RULES.hp,b+n);if(f.hp-b>=1)num(f.x,f.y-44,'+'+Math.round(f.hp-b),'h',f.i)};
function standUp(f,share){f.hp=Math.round(RULES.hp*share);num(f.x,f.y-44,'+'+f.hp,'h',f.i);f.st='idle';f.t=0;f.rev=0;f.inv=90;f.dizzy=f.slow=0;f.cd={...f.cd};addFx('fx_revive',f.x,f.y-14);snd('win')}
function runFlow(){
  D.time++;const up=living(),wild=wildOnes();
  for(const f of F)if(f.hp<=0&&!f.off&&f.st==='down'){
    const pal=up.some(q=>dist(q,f)<34);if(D.n===1?D.lives>0:pal)f.rev++;else f.rev=Math.max(0,(f.rev||0)-1);
    if(f.rev>=(D.n===1?110:100)){if(D.n===1){D.lives--;say('Second wind','',60)}standUp(f,.5)}}
  if(!up.length&&D.n>1&&D.lives>0&&F.every(f=>f.off||f.st==='down'&&f.t>70)){D.lives--;say('Second wind','Everyone gets up',80);for(const f of F)if(!f.off)standUp(f,.5)}
  if(!up.length&&!D.lives&&F.every(f=>f.hp<=0)){mode='lost';phaseT=0;say('Fallen',D.n>1?'The whole party is down':'The dungeon wins this time',150);snd('ko');return}
  const R=DUNGEONS[D.k].rooms[D.room];
  if(!D.open&&!wild.length){
    if(!R.waves){mode='won';phaseT=0;shots=[];zones=[];say('Victory',FOES[DUNGEONS[D.k].boss].name+' is beaten',190);snd('win');return}
    if(D.wave<R.waves.length){if(D.wait++>=(D.wave?40:6)){D.wait=0;nextWave()}}
    else if(D.wait++>26){D.open=1;D.gate=0;zones=zones.filter(z=>z.k==='heart');say('Room clear','Go to the gate',100);snd('win');for(const f of F)if(!f.off){if(f.hp<=0)standUp(f,.4);else{mend(f,Math.round(RULES.hp*.2));addFx('fx_heal',f.x,f.y-14)}}}
  }
  if(!R.waves&&wild.length&&!wild.some(m=>m.d.boss)){for(const m of wild)m.hp=0}      // the boss's helpers go with it
  if(D.open){const [x,y]=MAP.exit,at=up.filter(f=>Math.hypot(f.x-x,(f.y-y)*1.2)<26).length;if(at)D.gate++;else D.gate=0;if(at&&at===up.length&&D.gate>8||D.gate>360){D.room++;mode='next';phaseT=0;snd('blink')}}
}
function runBetween(){                                     // walking through the gate, winning, falling
  phaseT++;
  if(mode==='next'){if(phaseT>=26)enterRoom();return true}
  if(mode==='won'){if(phaseT===30)for(const f of F)if(!f.off){if(f.hp<=0)f.hp=1;f.st='win';f.dir=0;f.t=0;addFx('fx_victory',f.x,f.y-32)}if(phaseT>=230)runOver(true)}
  if(mode==='lost'&&phaseT>=170)runOver(false);
  return false;
}
const timeText=t=>(t/3600|0)+':'+String((t/60|0)%60).padStart(2,'0');
/* every finished run is written down here, and only here */
function saveRun(){const k=DUNGEONS[D.k].id+'-'+DLV[D.lv];O.best={...O.best};if(!(O.best[k]<=D.time))O.best[k]=D.time;store()}
function runOver(won){
  mode='done';D.won=won?1:0;runResult();
}
function runResult(){                                      // shown on every device
  const G=DUNGEONS[D.k],won=!!D.won;if(won)saveRun();
  const lead=!net||!net.guest;pop(won?'Dungeon cleared!':'You fell',won?`${G.name} on ${LEVELS[DLV[D.lv]].name} in ${timeText(D.time)}. ${D.kills} monsters beaten.`:`${G.name}, room ${D.room+1} of 5. ${D.kills} monsters beaten.`,lead?won?'Play again':'Try again':'Waiting for '+net.friend+'…',lead?()=>againRun():()=>{},net?'Leave party run':'Back to menu',()=>{if(net)endNet('');menu()});if(!lead)$('pa').disabled=true;
}
function startRun(){                                       // solo, or the leader of a party; net is already set up for a party
  if(net){net.no++;hs=[lookOf(0),...net.gs.map(g=>g.look)];net.names=[myName(),...net.gs.map(g=>g.name)];for(const g of net.gs)g.last=NEUTRAL;net.hq=[]}else{hs=[lookOf(0)];store()}
  cast(hs);wake();D={k:O.dungeon,lv:Math.max(0,DLV.indexOf(O.level||'normal')),n:1+(net?net.gs.filter(g=>!g.left).length:0),room:0,wave:0,open:0,gate:0,lives:1,kills:0,time:0,wait:0,won:0};round=1;winner=-1;simT=0;clock=0;
  F=hs.map((_,i)=>fighter(i));if(net)net.gs.forEach((g,i)=>{if(g.left)F[i+1].off=true});loadMap(DUNGEONS[D.k].rooms[0].map);openArena();enterRoom();
}

/* ---------- drawing ---------- */
const DANGER='#ff4d5e';
function sector(x,y,r,a,w,c,al){cx.fillStyle=c;cx.globalAlpha=al;cx.beginPath();cx.moveTo(x,y);for(let i=-8;i<=8;i++){const b=a+w*i/8;cx.lineTo(Math.round(x+Math.cos(b)*r),Math.round(y+Math.sin(b)*r*.8))}cx.closePath();cx.fill();cx.globalAlpha=1}
function strip(x,y,len,a,w,c,al){const u=Math.cos(a),v=Math.sin(a),h=w/2;cx.fillStyle=c;cx.globalAlpha=al;cx.beginPath();cx.moveTo(x-v*h,y+u*h);cx.lineTo(x+u*len-v*h,y+v*len+u*h);cx.lineTo(x+u*len+v*h,y+v*len-u*h);cx.lineTo(x+v*h,y-u*h);cx.closePath();cx.fill();cx.globalAlpha=1}
const rim=(x,y,r,c,al)=>{cx.fillStyle=c;cx.globalAlpha=al;const n=Math.max(16,r*1.6|0);for(let i=0;i<n;i++){const b=i/n*6.283;cx.fillRect(Math.round(x+Math.cos(b)*r)-1,Math.round(y+Math.sin(b)*r*.8),2,1)}cx.globalAlpha=1};
function drawZones(){
  for(const z of zones){const Z=ZONES[z.k],p=Math.min(1,z.t/z.w),hot=z.t>=z.w;
    if(z.k==='heart'){const y=z.y-6+(calm?0:Math.round(Math.sin(z.t*.1)*2));if(z.t>Z.live-240&&z.t%16<8)continue;disc(z.x,z.y,6,'#0d0914',.4);cx.fillStyle='#17111f';cx.fillRect(z.x-6|0,y-6|0,13,8);cx.fillRect(z.x-4|0,y+2|0,9,3);cx.fillRect(z.x-1|0,y+4|0,3,3);cx.fillStyle='#ff5a70';cx.fillRect(z.x-5|0,y-5|0,5,6);cx.fillRect(z.x+1|0,y-5|0,5,6);cx.fillRect(z.x-3|0,y-3|0,7,6);cx.fillRect(z.x-1|0,y+3|0,3,2);cx.fillStyle='#ffd0d8';cx.fillRect(z.x-4|0,y-4|0,2,2);continue}
    if(z.k==='cloud'){const q=Math.min(1,(z.t)/20,(z.w+Z.live-z.t)/30);for(let i=0;i<7;i++){const a=i*2.4+z.t*.012,r=z.r*(.2+.62*rnd(i+3));disc(z.x+Math.cos(a)*r,z.y+Math.sin(a)*r*.7-3,z.r*.42,i%2?'#a05ad8':'#d070c8',.2*q,.7)}rim(z.x,z.y,z.r,'#e9a0ff',.5*q);continue}
    if(Z.o){if(!hot){disc(z.x,z.y,z.r,DANGER,.2,.8);disc(z.x,z.y,z.r*p,DANGER,.3,.8);rim(z.x,z.y,z.r,'#ffd0c8',.9)}else if(z.k==='fire')disc(z.x,z.y,z.r,'#ff9440',.4,.8)}
    else if(Z.c){if(!hot){sector(z.x,z.y,z.r,z.a,Z.c,DANGER,.2);sector(z.x,z.y,z.r*p,z.a,Z.c,DANGER,.32)}else sector(z.x,z.y,z.r,z.a,Z.c,'#fff',.6*(1-(z.t-z.w)/Z.live))}
    else if(z.k==='beam'){if(!hot){strip(z.x,z.y,z.r,z.a,2+p*3,DANGER,.35+.4*p)}}
    else{strip(z.x,z.y,z.r,z.a,Z.l,DANGER,.18);strip(z.x,z.y,z.r*p,z.a,Z.l,DANGER,.26)}
  }
}
function drawBeams(){for(const z of zones)if(z.k==='beam'&&z.t>=z.w){const f=(z.t>>2)&1,e=Math.min(1,(z.w+ZONES.beam.live-z.t)/12);strip(z.x,z.y,z.r,z.a,17*e,'#ff8ad0',.35);strip(z.x,z.y,z.r,z.a,(9+f*2)*e,'#ffd86a',.85);strip(z.x,z.y,z.r,z.a,4*e,'#fff',1)}
  for(const z of zones){const Z=ZONES[z.k];if(z.t>=z.w)continue;const p=z.t/z.w;if(Z.lob){const x=z.sx+(z.x-z.sx)*p,y=z.sy+(z.y-z.sy)*p-Math.sin(p*Math.PI)*70;effect(Z.lob,(z.t/5|0)%FX[Z.lob].n,0,x,y,1)}else if(Z.fall){effect(Z.fall,(z.t/4|0)%FX[Z.fall].n,0,z.x+(1-p)*60,z.y-(1-p)*150,1)}}}
function drawFoe(o){
  const A=SHEETS[o.k],big=o.d.boss,at=big&&o.st!=='walk'&&o.st!=='born'?A[BOSS[o.d.moves[o.act]].row]:A.atk;
  if(o.st==='born'){const p=1-o.t/o.max0;cx.globalAlpha=clamp(p*1.5-.3,0,1);disc(o.x,o.y,o.r*1.2*p,'#0d0914',.42)}else disc(o.x,o.y,o.r*1.25,'#0d0914',o.d.fly?.3:.42);
  const row=o.st==='wind'?at[0]:o.st==='hit'?at[0]+(o.t>(o.max0>40?6:9)?1:2):A.walk[0]+(o.go===false||o.dizzy>0||mode==='intro'?0:(o.anim/(big?9:7)|0)%4);
  const jig=o.st==='wind'&&!calm&&o.t<12?(o.t&2)-1:0,up=o.st==='hop'?-Math.round(Math.sin(o.t/HOP*Math.PI)*40):o.d.fly&&!calm?Math.round(Math.sin(o.anim*.08)*2):0;
  if(o.st==='born')cx.globalAlpha=clamp(1.3-o.t/o.max0*1.6,0,1);
  const lit=o.flash>2;sprite(o.k,row,o.dir,o.x+jig,o.y+up,lit&&!o.d.boss?TINT[o.k+'_w']:o.slow>0?TINT[o.k+(CAST.some(h=>h.kit==='mage')?'_h':'_c')]:o.st==='wind'&&o.t%8<4&&!big?TINT[o.k+'_r']:null);if(lit&&o.d.boss){cx.globalAlpha*=.4;sprite(o.k,row,o.dir,o.x+jig,o.y+up,TINT[o.k+'_w'])}cx.globalAlpha=1;
  const top=o.y-(big?100:38);
  if(o.dizzy>0)stars(o.x,top+4,big?22:12);if(broken(o))rim(o.x,o.y,o.r*1.5+3*Math.sin(tick*.2),'#9fe6ff',.8);
  if(!big&&o.hp<o.max&&o.hp>0){const w=20,x=Math.round(o.x-w/2),y=Math.round(top-4);cx.fillStyle='#17111f';cx.fillRect(x-1,y-1,w+2,4);cx.fillStyle='#ff5a70';cx.fillRect(x,y,Math.max(1,Math.round(w*o.hp/o.max)),2)}
  if(o.st==='wind'&&!big){const x=Math.round(o.x),y=Math.round(top-14);cx.fillStyle='#17111f';cx.fillRect(x-2,y-1,5,11);cx.fillStyle='#ffdf7a';cx.fillRect(x-1,y,3,6);cx.fillRect(x-1,y+7,3,2)}
}
function drawGate(){const [x,y]=MAP.exit;if(DUNGEONS[D.k].rooms[D.room].waves===undefined)return;disc(x,y,15,'#0d0914',.42);if(D.open){disc(x,y,24,'#8ff7e0',.16,.8);rim(x,y,24,'#c9fff0',.4+.3*Math.sin(tick*.1))}cx.globalAlpha=D.open?1:.45;sprite('gate',D.open?(tick/6|0)%4:0,0,x,y,D.open?null:TINT.gate_off);cx.globalAlpha=1}
function drawDown(f){                                      // a fallen hunter and how far the rescue is
  const x=Math.round(f.x),y=Math.round(f.y),k=(f.rev||0)/(D.n===1?110:100);rim(x,y,28,f.h.color,.35+.25*Math.sin(tick*.12));if(k>0){cx.fillStyle='#17111f';cx.fillRect(x-14,y-26,28,6);cx.fillStyle='#ffdf7a';cx.fillRect(x-12,y-24,Math.round(24*Math.min(1,k)),2)}
  else if(D.n>1&&tick%40<28){cx.fillStyle='#17111f';cx.fillRect(x-5,y-31,11,11);cx.fillStyle='#ff5a70';cx.fillRect(x-1,y-29,3,7);cx.fillRect(x-3,y-27,7,3)}
}
/* arrow at the edge of the screen for something out of sight */
function pointTo(o,color,X,Y){
  const sx=o.x-X,sy=o.y-14-Y,m=12;if(sx>4&&sx<W-4&&sy>8&&sy<H-4)return;const a=Math.atan2(sy-H/2,sx-W/2),c=Math.cos(a),s=Math.sin(a),k=Math.min((W/2-m)/Math.abs(c||1e-6),(H/2-m-8)/Math.abs(s||1e-6)),x=X+W/2+c*k,y=Y+H/2+s*k+4;
  for(const [r,q] of[[8,'#17111f'],[6,color]]){cx.fillStyle=q;cx.beginPath();cx.moveTo(x+c*r,y+s*r);cx.lineTo(x-c*r*.7-s*r*.8,y-s*r*.7+c*r*.8);cx.lineTo(x-c*r*.7+s*r*.8,y-s*r*.7-c*r*.8);cx.closePath();cx.fill()}
}

/* ---------- health of the party, the boss, and how far the run is ---------- */
function runBars(){
  $('party').innerHTML=F.map((f,i)=>`<div class="mate${i===meI()?' me':''}" style="--c:${CAST[i].color};--fbg:${CAST[i].bg}"><canvas class="face" width="26" height="26"></canvas><div><p><span class="nm"></span></p><div class="bar"><i class="lag"></i><i class="hp"></i></div>${i===meI()?'<div class="pow"><i></i></div>':''}</div></div>`).join('');
  const box=$('party');[...box.children].forEach((e,i)=>{e.querySelector('.nm').textContent=nameOf(i);face(e.querySelector('canvas'),CAST[i].look)});box.prepend(box.children[meI()]);box.dataset.o=F.map((_,i)=>i).sort((a,b)=>(b===meI())-(a===meI())||a-b).join();
}
let runKey='';
function runHud(){
  const el=$('party').children,ord=($('party').dataset.o||'').split(',');if(el.length!==F.length)return;
  ord.forEach((i,n)=>{const f=F[i],e=el[n],q=s=>e.querySelector(s);q('.hp').style.transform=`scaleX(${f.hp/RULES.hp})`;q('.lag').style.transform=`scaleX(${f.lag/RULES.hp})`;e.classList.toggle('out',f.hp<=0);if(e.hidden!==f.off)e.hidden=f.off;const p=q('.pow i');if(p){p.style.transform=`scaleX(${f.power/100})`;p.parentNode.classList.toggle('full',f.power>=100)}});
  const b=mobs.find(m=>m.d.boss);if($('boss').hidden!==!b)$('boss').hidden=!b;if(b){const e=$('boss').querySelector('.brk'),down=broken(b);$('boss').querySelector('p').textContent=b.d.name;e.classList.toggle('open',down);e.firstChild.style.transform=`scaleX(${down?b.dizzy/RULES.breakLast:b.brk/barOf(b.k)})`;$('boss').querySelector('.hp').style.transform=`scaleX(${Math.max(0,b.hp/b.max)})`}
  const R=DUNGEONS[D.k].rooms[D.room],left=wildOnes().length,key=[D.room,D.wave,D.open,left,D.lives,D.n].join();if(key===runKey)return;runKey=key;
  $('prog').innerHTML=`<div class="dots">${DUNGEONS[D.k].rooms.map((_,i)=>`<b class="${i<D.room?'w':i===D.room?'on':''}"></b>`).join('')}</div><span>${D.open?'Go to the gate':!R.waves?'':`Wave ${Math.max(1,D.wave)}/${R.waves.length}${D.wave&&left?` · ${left} left`:''}`}</span><small>${D.lives?'1 second wind':'No second wind'}</small>`;
}
