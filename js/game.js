/* ===== HUNTER DUEL: the game ===== */
const cv=$('game'),cx=cv.getContext('2d');
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const rnd=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)*1.25);
const DIRV=[0,1,2,3,4,5,6,7].map(d=>[Math.sin(d*Math.PI/4),Math.cos(d*Math.PI/4)]);        // 0 = down, turning right
const dirOf=(dx,dy)=>Math.round(Math.atan2(dx,dy)/(Math.PI/4))+8&7;
const RW=384,RH=292;

/* ---------- options ---------- */
/* kit = character of each side, looks[side][character] = its look without the character number */
const freshLooks=()=>[0,1].map(i=>KITS.map(k=>k.looks[i].slice(1)));
let loaded=false,O={kit:[0,0],looks:freshLooks(),mode:'online',arena:0,mute:false,nick:''};
try{O=Object.assign(O,JSON.parse(localStorage.getItem('hunter-duel-2')||'{}'))}catch{}
const store=()=>{try{localStorage.setItem('hunter-duel-2',JSON.stringify(O))}catch{}};
const twoP=()=>O.mode==='two',lookOf=i=>[O.kit[i],...O.looks[i][O.kit[i]]],arena=()=>ARENAS[net?.guest?O.arenaNet||0:O.arena],meI=()=>net?net.me:0;

/* ---------- state ---------- */
let W=320,H=200,mode='menu',tick=0,clock=0,round=1,F=[],mobs=[],shots=[],fx=[],nums=[],props=[],bg=null,shake=0,stop=0,camX=0,camY=0,shoutT=0,phaseT=0,winner=-1,uid=0,simT=0,hs=[];      // hs = the looks of the two fighters
const IMG={},TINT={},THUMB=[],stick={x:0,y:0,id:null},keys=[{},{}];

/* ---------- sound ---------- */
let ac=null;
const wake=()=>{try{ac??=new (window.AudioContext||window.webkitAudioContext)();ac.resume()?.catch?.(()=>{})}catch{}};
function beep(a,b,d,type='square',vol=.045,wait=0){
  if(O.mute||!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+wait;
  o.type=type;o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+d);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0006,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d);
}
const SFX={arrow:()=>{beep(900,1700,.05,'triangle',.05);beep(420,180,.08,'square',.03,.02)},trap:()=>{beep(240,900,.06,'square',.05);beep(900,240,.1,'square',.04,.07)},swing:()=>beep(700,190,.09,'triangle',.07),ice:()=>beep(1500,620,.12,'triangle',.06),blink:()=>{beep(500,1900,.13,'triangle',.06);beep(1900,900,.12,'triangle',.03,.09)},comet:()=>beep(1300,160,.55,'triangle',.05),stun:()=>{beep(1700,300,.1,'square',.05);beep(300,1100,.18,'sawtooth',.03,.05)},freeze:()=>[1800,2400,1500].forEach((f,i)=>beep(f,f*.7,.16,'triangle',.05,i*.05)),hit:()=>beep(220,70,.1),heavy:()=>{beep(260,45,.2,'square',.07);beep(900,300,.08,'square',.03)},clash:()=>{beep(1500,900,.07,'square',.04);beep(2100,1400,.12,'triangle',.05,.03)},dash:()=>beep(200,640,.12,'triangle',.06),wave:()=>beep(1100,240,.22,'sawtooth',.03),
 charge:()=>beep(90,260,.38,'triangle',.08),nova:()=>{beep(120,34,.5,'sawtooth',.09);beep(600,80,.3,'square',.03)},raise:()=>[110,147,175,220].forEach((f,i)=>beep(f,f*1.5,.4,'triangle',.09,i*.09)),full:()=>[660,880].forEach((f,i)=>beep(f,f,.1,'triangle',.07,i*.09)),bell:()=>{beep(880,870,.5,'triangle',.1);beep(1320,1310,.4,'triangle',.05)},ko:()=>{beep(200,30,.8,'sawtooth',.09);beep(90,30,.9,'square',.06)},win:()=>[392,523,659,784,1047].forEach((f,i)=>beep(f,f,.16,'square',.045,i*.1)),pick:()=>beep(520,780,.07)};

/* ---------- arena ---------- */
function buildArena(){
  const t=arena(),c=mk(RW,RH),x=c.getContext('2d'),P=(f,a,b,w,h)=>{x.fillStyle=f;x.fillRect(a|0,b|0,w,h)},L=20,TOP=62,B=RH-16,seed=ARENAS.indexOf(t)*37+5;
  P(t.top,0,0,RW,RH);
  for(let j=0,k=0;TOP+j*20<B;j++)for(let i=-1;i<RW/28+1;i++,k++){
    const X=i*28+(j%2)*14,Y=TOP+j*20,n=rnd(k*3.7+seed);P(n>.55?t.floor:t.f2,X,Y,28,20);P(t.edge,X,Y,27,1);P(t.crack,X+27,Y,1,20);P(t.crack,X,Y+19,28,1);
    if(n>.86){P(t.crack,X+6,Y+5,6,1);P(t.crack,X+11,Y+6,1,5);P(t.crack,X+12,Y+10,7,1)}
    if(n<.12)for(let q=0;q<7;q++)P(t.spot,X+3+rnd(k+q)*20,Y+3+rnd(k+q+50)*13,2,1);
  }
  const mx=RW/2,my=(TOP+B)/2+4;                            // duel ring carved into the floor
  for(const [r,w] of[[74,2],[66,1]])for(let a=0;a<720;a++){const b=a/360*Math.PI;P(a%90<78||w===1?t.edge:t.crack,mx+Math.cos(b)*r,my+Math.sin(b)*r*.66,w,w)}
  for(let j=0;j<4;j++)for(let i=-1;i<RW/24+1;i++){const X=i*24+(j%2)*12,Y=14+j*12,n=rnd(i*5+j*11+seed);P(n>.7?t.wallS:t.wall,X,Y,23,11);P(t.edge,X,Y,23,1);P(t.wallS,X,Y+9,23,2);P(t.top,X+23,Y,1,12);P(t.top,X,Y+11,24,1)}
  P(t.crack,0,TOP,RW,5);P(t.top,0,0,RW,14);P(t.top,0,0,L,RH);P(t.top,RW-L,0,L,RH);P(t.top,0,B,RW,16);P(t.wallS,L,14,2,B-14);P(t.wallS,RW-L-2,14,2,B-14);P(t.wallS,L,B,RW-L*2,3);
  for(let X=52;X<RW-40;X+=66){P(t.flag,X,18,20,30);P(t.flagS,X+15,18,5,30);P(t.flag,X+4,48,12,5);for(let q=0;q<9;q++){const u=q<5?q:8-q;P('#efe6d8',X+9-u,27+q,u*2+2,1)}P(t.flag,X+8,30,4,3)}
  bg=c;props=t.pillars.map(([a,b])=>({k:'pillar',x:RW*a,y:62+(RH-78)*b,r:9}));
  for(const [a,b] of[[30,96],[RW-30,96],[30,RH-34],[RW-30,RH-34]])props.push({k:'crystal',x:a,y:b,r:7});
}
const fighter=(i,wins=0,power=0)=>({i,h:CAST[i],x:RW/2+(i?84:-84),y:RH*.6,r:7,vx:0,vy:0,dir:i?6:2,st:'idle',t:0,fr:0,act:'',hp:RULES.hp,lag:RULES.hp,power,inv:0,flash:0,stun:0,combo:0,comboT:0,slow:0,dizzy:0,cd:{},cdm:{},in:{},wins,ai:{t:0,want:'near',side:1,seen:new WeakMap(),at:0},allies:0,id:++uid});

/* ---------- match flow ---------- */
function match(){
  if(net){hs=[lookOf(0),net.theirLook];net.no++;net.again=false;net.hq=[];net.last0=net.last1=NEUTRAL}else{hs=[lookOf(0),lookOf(1)];store()}
  cast(hs);
  wake();buildArena();round=1;F=[fighter(0),fighter(1)];openArena();newRound();
}
function openArena(){                                      // switch from the menu to the fight
  $('menu').hidden=$('pop').hidden=true;document.body.classList.add('run');document.body.classList.toggle('two',twoP());for(const n of['hud','tools','k0'])$(n).hidden=false;$('k1').hidden=!twoP();
  $('pause').innerHTML=net?'Leave':'<svg viewBox="0 0 24 24"><path d="M8 4v16M16 4v16" stroke-width="5"/></svg>';$('pause').setAttribute('aria-label',net?'Leave duel':'Pause');$('k0').style.setProperty('--cbg',CAST[meI()].bg);camX=RW/2-W/2;camY=RH/2-H/2;for(const f of F)f.ox=f.oy=0;bars();skins();hud();document.activeElement?.blur?.();
}
function newRound(){
  F=F.map((f,i)=>fighter(i,f.wins,Math.min(30,f.power)));mobs=[];shots=[];fx=[];nums=[];clock=RULES.seconds*60;mode='intro';phaseT=0;winner=-1;shake=stop=0;camX=RW/2-W/2;camY=RH/2-H/2;
  for(const k of keys)for(const n in k)k[n]=0;
  if(net)net.carry=[0,0];hud();
  const last=F.every(f=>f.wins===RULES.wins-1);say(last?'Final round':'Round '+round,nameOf(0)+' vs '+nameOf(1),72);
}
const nameOf=i=>net?net.names[i]:twoP()?'Player '+(i+1):i?'CPU':myName();
function endRound(w){
  if(mode!=='play')return;winner=w;mode='ko';phaseT=0;for(const m of mobs)m.life=Math.min(m.life,20);
  if(w>=0){F[w].wins++;snd('ko');if(clock>0){const l=F[1-w];addFx('fx_hit',l.x,l.y-10,{s:2.2});addFx('fx_nova_'+F[w].h.id,l.x,l.y,{s:1.8});quake(18)}}
  const name=w<0?'':nameOf(w);say(clock<=0?'Time!':'K.O.',w<0?'Draw, fight again':name+(F[w].wins>=RULES.wins?' wins the duel!':' takes the round'),114);hud();
}
function after(){
  if(winner>=0&&F[winner].wins>=RULES.wins){
    mode='done';if(net){finished();return}const w=F[winner],l=F[1-winner];
    pop(twoP()?nameOf(winner)+' wins!':winner?'Defeated':'You win!',`${nameOf(winner)} beat ${nameOf(1-winner)} ${w.wins} to ${l.wins}.`+(!twoP()&&!winner&&O.mode!=='hard'?' Ready for a tougher rival?':''),'Rematch',match);
  }else{if(winner>=0)round++;newRound()}
}
function pop(t,m,a,f,b='Change character',g=()=>{if(net)endNet('');menu()}){$('pa').disabled=false;$('pb').hidden=!b;$('pb').textContent=b;$('pb').onclick=g;$('pt').textContent=t;$('pm').textContent=m;$('pa').textContent=a;$('pa').onclick=f;$('pop').hidden=false;$('pa').focus({preventScroll:true})}
let was='play';
function pause(){if(net){if(['play','intro','ko'].includes(mode))pop('Leave the duel?','The fight keeps going while you decide.','Keep fighting',()=>{$('pop').hidden=true;document.activeElement?.blur?.()},'Leave duel');return}if(mode!=='play'&&mode!=='intro')return;was=mode;mode='pause';for(const k of keys)for(const n in k)k[n]=0;pop('Paused','Round '+round+', '+F[0].wins+' to '+F[1].wins,'Resume',resume)}
function resume(){wake();mode=was;$('pop').hidden=true;document.activeElement?.blur?.()}

/* ---------- combat ---------- */
const power=(f,n)=>{const b=f.power;f.power=Math.min(100,f.power+n);if(b<100&&f.power>=100)snd('full')};
/* one hit on a hunter or a shadow; returns true if it landed */
function hit(o,dmg,sx,sy,{push=2.4,stun=12,by=null,gain=0,heavy=false,slow=0,stuck=0}={}){
  if(o.hp<=0||mode!=='play')return false;
  const a=Math.hypot(o.x-sx,o.y-sy)||1;
  if(o.shadow){o.hp-=dmg;o.flash=6;o.kx=(o.x-sx)/a*push;o.ky=(o.y-sy)/a*push;num(o.x,o.y-34,dmg,'#ffffff');addFx('fx_hit',o.x,o.y-14,{s:.45});snd('hit');return true}
  if(o.inv>0)return false;
  const held=o.dizzy>0;if(held)push*=.1;                   // a stunned hunter stays put for the whole stun
  o.hp=Math.max(net?.guest?1:0,o.hp-dmg);o.flash=7;o.vx=(o.x-sx)/a*push;o.vy=(o.y-sy)/a*push;num(o.x,o.y-36,dmg,heavy?'#ffdf7a':'#ffffff',heavy?2:1);addFx('fx_hit',o.x,o.y-14,{s:heavy?.8:.5});heavy?snd('heavy'):snd('hit');
  if(slow)o.slow=slow;
  if(stuck){o.st='hurt';o.t=0;o.dizzy=stuck}else if(stun&&!held){o.st='hurt';o.t=0;o.stun=stun;if(heavy)o.inv=stun+16}
  if(!calm||net)stop=heavy?6:3;quake(heavy?9:4);
  power(o,dmg*.55);if(by)power(by,gain);
  if(o.hp<=0){o.st='down';o.dizzy=0;o.t=0;o.vx*=1.6;o.vy*=1.6;endRound(1-o.i)}
  return true;
}
const foes=i=>[F[1-i],...mobs.filter(m=>m.team!==i&&m.hp>0)];
const nearest=(a,list)=>{let b=null,d=1e9;for(const m of list){const e=dist(a,m);if(e<d){d=e;b=m}}return b};
function use(f,id){
  const M=f.h.moves[id],blink=!!M.far,far=f.h.kit!=='sword';if(mode!=='play'||f.cd[id]>0||(id==='raise'&&f.power<M.power))return false;
  if(['atk','cast','dash','hurt','down'].includes(f.st))return false;
  f.cd[id]=f.cdm[id]=M.cd||0;f.t=0;f.act=id;f.done=false;f.actId=++uid;const o=F[1-f.i];
  if(id==='dash'){f.st='dash';const v=f.in;if(v.x||v.y)f.dir=dirOf(v.x,v.y);f.inv=Math.max(f.inv,M.safe);snd(blink?'blink':'dash',f.i)}
  else if(id==='atk'){f.combo=f.comboT>0?(f.combo+1)%3:0;const n=nearest(f,foes(f.i));if(far||dist(f,n)<62)f.dir=dirOf(n.x-f.x,(n.y-f.y)*1.1);f.st='atk'}
  else if(id==='wave'||id==='stun'){f.dir=dirOf(o.x-f.x,(o.y-f.y)*1.1);f.combo=0;f.st='atk'}
  else{f.st='cast';if(far)f.dir=dirOf(o.x-f.x,(o.y-f.y)*1.1);snd('charge',f.i);if(id==='raise')f.power=0}
  return true;
}
function land(f){                                          // where each move lands
  const [dx,dy]=DIRV[f.dir],M=f.h.moves[f.act],o=F[1-f.i];
  if(f.h.kit!=='sword'){spell(f,M,o);return}
  if(f.act==='atk'){
    const n=f.combo,heavy=n===2;snd('swing',f.i);addFx('fx_slash_'+f.h.id,f.x,f.y-12,{dir:f.dir+(n===1?8:0),s:heavy?1.25:1,on:f},f.i);f.vx+=dx*(heavy?2.2:1.3);f.vy+=dy*(heavy?2.2:1.3);
    const reach=M.reach+(heavy?7:0);
    shots=shots.filter(s=>{if(s.str&&s.str<3&&s.team!==f.i&&dist(s,f)<reach+10){addFx('fx_hit',s.x,s.y-6,{s:.6});snd('clash');power(f,5);return false}return true});   // a slash cuts projectiles
    for(const m of foes(f.i)){const d=dist(f,m)-m.r;if(d<reach&&(d<8||((m.x-f.x)*dx+(m.y-f.y)*dy)/(Math.hypot(m.x-f.x,m.y-f.y)||1)>-.05))hit(m,M.dmg[n],f.x,f.y,{by:f,gain:M.gain,heavy,push:heavy?6.5:2.2,stun:heavy?24:13})}
    f.comboT=heavy?0:26;
  }else if(f.act==='wave'){
    snd('wave',f.i);const a=Math.atan2(o.y-f.y,o.x-f.x);shots.push(makeShot('wave',f.i,f.x+Math.cos(a)*14,f.y+Math.sin(a)*12,Math.cos(a)*M.speed,Math.sin(a)*M.speed*.9,dirOf(Math.cos(a),Math.sin(a))));
  }else if(f.act==='nova'){
    snd('nova',f.i);quake(13,f.i);addFx('fx_nova_'+f.h.id,f.x,f.y,{s:1.45},f.i);for(const m of foes(f.i))if(dist(f,m)-m.r<M.radius)hit(m,M.dmg,f.x,f.y,{by:f,gain:M.gain,heavy:true,push:7,stun:26});
  }else if(f.act==='stun'){
    const x=f.x+dx*20,y=f.y+dy*16;snd('stun',f.i);addFx('fx_stun',x,y-10,{s:.8},f.i);quake(5,f.i);f.vx+=dx*2.6;f.vy+=dy*2.6;
    for(const m of foes(f.i)){const d=dist(f,m)-m.r;if(d<M.reach&&(d<8||((m.x-f.x)*dx+(m.y-f.y)*dy)/(Math.hypot(m.x-f.x,m.y-f.y)||1)>.3))hit(m,M.dmg,f.x,f.y,{by:f,gain:M.gain,push:1.5,stuck:M.stuck})}
  }else if(f.act==='raise'){
    snd('raise',f.i);for(const m of mobs)if(m.team===f.i)m.life=0;
    ['goblin','wolf','mage'].forEach((k,i)=>{const a=i*2.09+(f.i?Math.PI:0),d=SHADOWS[k],m={id:++uid,shadow:true,k,d,x:f.x+Math.cos(a)*30,y:f.y+Math.sin(a)*22,team:f.i,hp:d.hp,max:d.hp,r:d.r,dir:f.dir,st:'walk',t:18+i*8,life:M.life,anim:i*5,kx:0,ky:0,flash:0,max0:1};mobs.push(m);addFx('fx_shadow',m.x,m.y-14,{},f.i)});
  }
}
function spell(f,M,o){                                     // moves of the mage and the archer
  const n=f.act==='atk'?nearest(f,foes(f.i)):o,a=Math.atan2(n.y-f.y,n.x-f.x),c=Math.cos(a),s=Math.sin(a),d=dirOf(c,s);
  const fire=(k,v,t=0)=>{const c=Math.cos(a+t),s=Math.sin(a+t);shots.push(makeShot(k,f.i,f.x+c*16,f.y+s*12,c*v,s*v*.9,dirOf(c,s)))};
  if(f.h.kit==='archer'){
    if(f.act==='atk'){const big=f.combo===2;snd('arrow',f.i);fire(big?'arrow3':'arrow',M.speed);f.comboT=big?0:30}
    else if(f.act==='wave'){snd('arrow',f.i);snd('wave',f.i);for(const t of[-1,0,1])fire('fan',M.speed,t*M.spread)}
    else if(f.act==='stun'){snd('stun',f.i);fire('shock',M.speed)}
    else if(f.act==='nova'){snd('trap',f.i);const mine=shots.filter(q=>q.k==='trap'&&q.team===f.i);if(mine.length>1)shots.splice(shots.indexOf(mine[0]),1);shots.push(makeShot('trap',f.i,f.x,f.y,0,0,0))}      // two traps at most
    else{snd('raise',f.i);quake(8,f.i);fire('dragon',M.speed);f.vx-=c*4;f.vy-=s*4}
    return;
  }
  if(f.act==='atk'){const big=f.combo===2;snd('ice',f.i);fire(big?'ice2':'ice',M.speed);f.comboT=big?0:30}
  else if(f.act==='wave'){snd('wave',f.i);fire('orb',M.speed)}
  else if(f.act==='stun'){snd('freeze',f.i);fire('freeze',M.speed)}
  else if(f.act==='nova'){snd('comet',f.i);shots.push(makeShot('comet',f.i,o.x,o.y,0,0,0))}
  else{snd('raise',f.i);addFx('fx_flake_'+f.h.id,f.x,f.y,{s:1.4},f.i);shots.push(makeShot('storm',f.i,f.x,f.y,0,0,0))}
}
const SHOTMOVE={wave:'wave',ice:'atk',ice2:'atk',orb:'wave',freeze:'stun',comet:'nova',hail:'raise',storm:'raise',arrow:'atk',arrow3:'atk',fan:'wave',shock:'stun',trap:'nova',dragon:'raise'};
function makeShot(k,team,x,y,vx,vy,dir,t=0,seen=[]){
  const S=SHOTS[k],by=F[team],M=k==='bolt'?{dmg:SHADOWS.mage.dmg,life:150,gain:1}:by.h.moves[SHOTMOVE[k]];
  return {k,img:S.fx?'fx_'+S.fx+'_'+by.h.id:'fx_bolt',s:S.s||1,str:S.str,r:S.r,M,team,x,y,vx,vy,dir,t,life:k==='hail'?99:M.life||90,dmg:k==='ice2'||k==='arrow3'?M.dmg[2]:k==='ice'||k==='arrow'?M.dmg[0]:M.dmg,by,seen:new Set(seen)};
}
const HAILFALL=44,fallOf=s=>s.k==='hail'?HAILFALL:s.M.fall;
function comet(s){                                         // the rival sees where it lands, so it can be walked out of
  if(s.t<fallOf(s))return true;
  const big=s.k==='comet';snd('nova');snd('freeze');quake(big?12:6);addFx('fx_nova_'+s.by.h.id,s.x,s.y,{s:s.M.radius/42});addFx('fx_spikes_'+s.by.h.id,s.x,s.y-24,{s:big?1:.8});
  for(const m of foes(s.team))if(dist(s,m)-m.r*.5<s.M.radius)hit(m,s.dmg,s.x,s.y,{by:s.by,gain:big?s.M.gain:2,heavy:big,push:big?5:2.5,stun:big?24:10,slow:40});
  return false;
}
function trap(s){                                          // waits on the floor until the rival or a shadow steps in
  if(mode!=='play'||s.t>=s.life)return false;if(s.t<s.M.arm)return true;
  for(const m of foes(s.team))if(dist(s,m)<s.M.radius&&hit(m,s.dmg,s.x,s.y-1,{by:s.by,gain:s.M.gain,push:1,stun:26,slow:s.M.slow})){snd('trap');quake(7);addFx('fx_nova_'+s.by.h.id,s.x,s.y,{s:.7});return false}
  return true;
}
function walls(a){
  const r=a.r;a.x=clamp(a.x,24+r,RW-24-r);a.y=clamp(a.y,70+r*.5,RH-20-r*.5);
  for(const p of props){const dx=a.x-p.x,dy=(a.y-p.y)*1.4,d=Math.hypot(dx,dy)||.01,m=r*.7+p.r;if(d<m){a.x+=dx/d*(m-d);a.y+=dy/d*(m-d)/1.4}}
}
function stepFighter(f){
  const v=f.in,M=f.h.moves[f.act];f.t++;if(f.slow>0)f.slow--;if(f.inv>0)f.inv--;if(f.flash>0)f.flash--;if(f.comboT>0&&f.st!=='atk')f.comboT--;for(const k in f.cd)if(f.cd[k]>0)f.cd[k]--;
  power(f,.015);f.x+=f.vx;f.y+=f.vy;f.vx*=.8;f.vy*=.8;f.lag+=(f.hp-f.lag)*.05;
  if(f.st==='down'){walls(f);return}
  if(f.dizzy>0){if(!--f.dizzy){f.st='idle';f.inv=24}}     // free again, with a moment to get away
  else if(f.st==='hurt'){if(f.t>=f.stun)f.st='idle'}
  else if(f.st==='dash'&&M.far){                           // blink: gone, then somewhere else
    if(f.t===1)addFx('fx_blink_'+f.h.id,f.x,f.y-14,{},f.i);
    if(f.t===5){const [dx,dy]=DIRV[f.dir];f.x+=dx*M.far;f.y+=dy*M.far*.86;walls(f);addFx('fx_blink_'+f.h.id,f.x,f.y-14,{},f.i)}
    if(f.t>=10)f.st='idle'}
  else if(f.st==='dash'){const [dx,dy]=DIRV[f.dir];f.x+=dx*RULES.dashSpeed;f.y+=dy*RULES.dashSpeed*.86;if(f.t%3===0&&!replaying)fx.push({ghost:1,x:f.x,y:f.y,dir:f.dir,t:0,h:f.h.id});if(M.arrow&&f.t===7){const o=F[1-f.i],a=Math.atan2(o.y-f.y,o.x-f.x),c=Math.cos(a),q=Math.sin(a),v=f.h.moves.atk.speed;shots.push(makeShot('arrow',f.i,f.x+c*14,f.y+q*11,c*v,q*v*.9,dirOf(c,q)));snd('arrow',f.i)}if(f.t>=11)f.st='idle'}
  else if(f.st==='atk'||f.st==='cast'){
    const cast=f.st==='cast',w=M.wind;f.fr=cast?(f.t<w*.45?0:f.t<w?1:2):f.t<w?0:Math.min(4,1+((f.t-w)/3|0));
    if(f.t>=w&&!f.done){f.done=true;f.lands=true}                 // resolved in update(), so equal timing trades blows
    const end=w+(cast?14:f.act==='atk'&&f.combo===2?22:12);if(f.t>=end&&f.st!=='down')f.st='idle';
  }
  if(f.st==='idle'||f.st==='run'){
    const n=Math.hypot(v.x||0,v.y||0);
    if(n>.15){f.st='run';f.dir=dirOf(v.x,v.y);const sp=RULES.speed*(f.h.pace||1)*(f.slow>0?.6:1);f.x+=v.x*sp;f.y+=v.y*sp*.86}
    else{f.st='idle';const o=F[1-f.i];f.dir=dirOf(o.x-f.x,(o.y-f.y)*1.1)}
    for(const id of['dash','raise','stun','nova','wave','atk'])if(v[id]&&use(f,id)){if(id==='dash')v.used=true;break}
  }
  walls(f);
}
function stepMob(m){
  m.t--;m.anim++;if(m.flash>0)m.flash--;m.x+=m.kx;m.y+=m.ky;m.kx*=.8;m.ky*=.8;
  if(--m.life<=0||m.hp<=0){m.hp=0;addFx('fx_shadow',m.x,m.y-12);return}
  if(mode!=='play')return;
  const f=m.foe?.hp>0&&m.st!=='walk'?m.foe:nearest(m,foes(m.team));m.foe=f;const d=dist(m,f)-f.r,a=Math.atan2(f.y-m.y,f.x-m.x),D=m.d,o={push:1.6,stun:0,by:F[m.team],gain:1};
  if(m.st==='walk'){
    m.dir=dirOf(f.x-m.x,f.y-m.y);const s=D.spd*(m.k==='mage'&&d<70?-.8:1);m.go=d>D.reach*.8||s<0;if(m.go){m.x+=Math.cos(a)*s;m.y+=Math.sin(a)*s*.86}
    if(m.t<=0&&d<D.reach){m.st='wind';m.t=m.max0=D.wind;m.ax=f.x;m.ay=f.y}
  }else if(m.st==='wind'){
    if(m.t<=0){m.st='hit';m.t=14;
      if(m.k==='goblin'){if(d<D.reach+9)hit(f,D.dmg,m.x,m.y,o)}
      else if(m.k==='wolf'){const b=Math.atan2(m.ay-m.y,m.ax-m.x);m.kx=Math.cos(b)*8.5;m.ky=Math.sin(b)*7.5;m.t=20;m.bit=false}
      else shots.push(makeShot('bolt',m.team,m.x,m.y-4,Math.cos(a)*1.9,Math.sin(a)*1.7,0))}
  }else{if(m.k==='wolf'&&!m.bit&&d<11){m.bit=true;hit(f,D.dmg,m.x,m.y,o)}if(m.t<=0){m.st='walk';m.t=D.rest}}
  for(const q of mobs)if(q!==m){const dx=m.x-q.x,dy=m.y-q.y,e=Math.hypot(dx,dy)||.1,n=(m.r+q.r)*.85;if(e<n){m.x+=dx/e*(n-e)*.4;m.y+=dy/e*(n-e)*.4}}
  walls(m);
}

/* ---------- CPU rival ---------- */
function think(f,L){
  const A=f.ai,o=F[1-f.i],v=f.in,d=dist(f,o),ang=Math.atan2(o.y-f.y,o.x-f.x),R=Math.random,far=f.h.kit!=='sword',bow=f.h.kit==='archer',stunAt=bow?84:far?80:40,[near,wide,reach]=f.h.range||[];
  v.atk=v.dash=v.wave=v.nova=v.raise=v.stun=0;
  // spot danger once, then dodge after a human-like delay
  const seen=(k,p)=>{if(!A.seen.has(k)){A.seen.set(k,1);if(R()<p){A.at=tick+L.react;A.from=k}}};
  for(const s of shots)if(s.str&&s.team!==f.i&&dist(s,f)<74)seen(s,L.dodge);else if(fallOf(s)&&s.k!=='storm'&&s.team!==f.i&&!A.seen.has(s)){A.seen.set(s,1);if(R()<L.dodge+.25){A.run=s;A.runAt=tick+L.react*1.5}}
  if(o.st==='cast'&&o.act==='nova'&&o.h.kit==='sword'&&d<MOVES.nova.radius+16&&!A.nv){A.nv=o.actId;if(R()<L.dodge+.1){A.at=tick+L.react;A.from=o}}if(o.st!=='cast')A.nv=0;
  if(o.st==='atk'&&o.h.kit==='sword'&&(o.act==='atk'&&d<46||o.act==='stun'&&d<58)&&A.sw!==o.actId){A.sw=o.actId;if(R()<L.dodge*(o.act==='stun'?.8:.45)){A.at=tick+Math.min(L.react,5);A.from=o}}
  if(A.at&&tick>=A.at){A.at=0;const s=A.from,b=s===o?ang+Math.PI+(R()-.5)*1.4:Math.atan2(s.vy,s.vx)+(A.side*Math.PI/2);
    if(s!==o&&d<200&&R()<.35&&dist(s,f)<48){v.atk=1;return}v.x=Math.cos(b);v.y=Math.sin(b);v.dash=1;return}
  if(A.run){const s=A.run,q=dist(s,f);if(!shots.includes(s)||q>s.M.radius+12)A.run=null;else if(tick>=A.runAt){const b=q<3?ang+Math.PI/2:Math.atan2(f.y-s.y,f.x-s.x);v.x=Math.cos(b);v.y=Math.sin(b);if(fallOf(s)-s.t<12&&!(f.cd.dash>0))v.dash=1;return}}
  if(--A.t<=0){
    A.t=L.think*(.7+R()*.6)|0;if(R()<.3)A.side*=-1;A.plan='';
    if(f.power>=100&&d>48&&R()<L.skill)A.plan='raise';
    else if(d<stunAt&&!(f.cd.stun>0)&&!o.dizzy&&R()<L.skill*.55)A.plan='stun';
    else if((bow?d<110:far?d<190:d<54)&&!(f.cd.nova>0)&&R()<L.skill*.5)A.plan='nova';
    else if((bow?d<92:d>58)&&!(f.cd.wave>0)&&R()<L.skill*.75)A.plan='wave';
    A.want=R()<L.aggro||o.dizzy>40&&R()<.5+L.skill?'near':R()<.5?'side':'far';if(f.hp<25&&o.hp>45&&R()<.35)A.want='far';
  }
  if(A.plan){v[A.plan]=1;if(f.st==='cast'||f.act===A.plan&&f.st==='atk')A.plan=''}
  else if(far?d<reach&&R()<.05+L.aggro*.16:d<44&&(A.want==='near'||f.comboT>0&&R()<L.aggro))v.atk=1;
  else if(!far&&A.want==='near'&&(o.h.kit!=='sword'?d>52&&R()<L.aggro*.07:d>120&&R()<L.aggro*.02))v.dash=1;
  let b=ang;
  if(far){                                                 // keep the rival at shooting range, jump out when cornered
    if(d<46&&!o.dizzy&&!(f.cd.dash>0)&&R()<L.dodge*.09){const c=Math.atan2(RH*.6-f.y,RW/2-f.x);b=Math.hypot(f.x-RW/2,f.y-RH*.6)>70?c:ang+Math.PI;v.x=Math.cos(b);v.y=Math.sin(b);v.dash=1;return}
    b+=d<near?Math.PI-A.side*.6:d>wide?A.side*.3:A.side*1.5;
  }else if(A.want==='near'){b+=d>70?A.side*.35:0;if(d<26)b=null}else if(A.want==='side')b+=A.side*1.5;else b+=Math.PI+A.side*.7;
  if(b!==null)for(const s of shots)if(s.k==='trap'&&s.team!==f.i){if(!A.seen.has(s))A.seen.set(s,R()<L.dodge+.3?2:1);const q=Math.hypot(s.x-f.x,s.y-f.y),t=Math.atan2(s.y-f.y,s.x-f.x)-b;if(A.seen.get(s)===2&&q<36&&Math.cos(t)>.3)b+=Math.sin(t)>0?-1.3:1.3}      // walks around traps it noticed
  v.x=b===null?0:Math.cos(b);v.y=b===null?0:Math.sin(b);
}
function read(i){                                          // keyboard and touch
  const k=keys[i],v=F[i].in;let x=(k.r?1:0)-(k.l?1:0),y=(k.d?1:0)-(k.u?1:0);if(!i&&(stick.x||stick.y)){x=stick.x;y=stick.y}
  const n=Math.hypot(x,y);v.x=n>1?x/n:x;v.y=n>1?y/n:y;if(v.used){v.used=false;k.dash=0}for(const s in MOVES)v[s]=k[s];
}
function update(){
  tick++;if(shoutT&&!--shoutT)$('shout').innerHTML=$('shout').className='';
  if(mode==='menu'){if(tick%20===0)lobby();return}
  if(mode==='pause')return;
  if(net&&!netTick())return;
  fx=fx.filter(f=>++f.t<(f.ghost?14:FX[f.k].n*FX[f.k].t));nums=nums.filter(n=>++n.t<44);if(shake>0)shake--;
  if(net?.guest){guestTick();return}
  if(net&&mode!=='play')net.ack=net.maxG;
  if(mode==='intro'){phaseT++;if(phaseT===74){say('Fight!','',44);snd('bell')}if(phaseT>=84)mode='play';return}
  if(mode==='done'){for(const f of F)f.t++;return}
  if(mode==='ko'){phaseT++;if(phaseT<50&&tick%3)return;if(phaseT>=70&&winner>=0&&F[winner].st!=='win'){const w=F[winner];w.st='win';w.dir=0;w.t=0;addFx('fx_victory',w.x,w.y-32);snd('win')}if(phaseT>=190){after();return}}
  if(mode==='play'&&net)hostTick();
  else{if(stop>0){stop--;return}if(mode==='play'){read(0);twoP()?read(1):think(F[1],LEVELS[O.mode]);clock--}sim()}
  if(mode==='play'&&clock<=0)endRound(F[0].hp===F[1].hp?-1:F[0].hp>F[1].hp?0:1);
  hud();
}
function sim(){                                            // one tick of fighting; must give the same result on both devices
  simT++;const order=simT&1?F:[F[1],F[0]];                 // no side gets to act first every time
  for(const f of order){if(mode!=='play'&&f.st!=='down'){f.in={};if(f.st==='win'){f.t++;f.lag+=(f.hp-f.lag)*.05;continue}}stepFighter(f)}
  const now=order.filter(f=>f.lands);for(const f of now)f.lands=false;for(const f of now)land(f);
  const [a,b]=F,dx=a.x-b.x,dy=a.y-b.y,e=Math.hypot(dx,dy)||.1;if(e<13&&a.st!=='dash'&&b.st!=='dash'&&a.hp>0&&b.hp>0){const p=(13-e)/2;a.x+=dx/e*p;b.x-=dx/e*p;a.y+=dy/e*p;b.y-=dy/e*p;walls(a);walls(b)}
  for(const m of[...mobs])stepMob(m);mobs=mobs.filter(m=>m.hp>0);
  const born=[];
  shots=shots.filter(s=>{
    s.t++;if(s.dead)return false;
    if(s.k==='comet'||s.k==='hail')return comet(s);if(s.k==='trap')return trap(s);
    if(s.k==='storm'){if(mode!=='play')return false;if(s.t%s.M.every===1){const o=F[1-s.team],q=s.t/s.M.every|0,a=q*2.4,w=q%3?22:0;born.push(makeShot('hail',s.team,clamp(o.x+Math.cos(a)*w,40,RW-40),clamp(o.y+Math.sin(a)*w*.7,84,RH-34),0,0,0));snd('comet')}return s.t<s.life}
    if(s.k==='orb'){const o=F[1-s.team];let d=Math.atan2(o.y-s.y,o.x-s.x)-Math.atan2(s.vy,s.vx);d=Math.atan2(Math.sin(d),Math.cos(d));d=clamp(d,-s.M.turn,s.M.turn);const c=Math.cos(d),n=Math.sin(d);[s.vx,s.vy]=[s.vx*c-s.vy*n,s.vx*n+s.vy*c]}
    s.x+=s.vx;s.y+=s.vy;
    for(const q of shots)if(q!==s&&q.str&&q.team!==s.team&&!q.dead&&dist(s,q)<s.r+q.r-4){if(q.str<=s.str)q.dead=true;if(q.str<s.str){addFx('fx_hit',q.x,q.y-6,{s:.5});snd('clash');continue}addFx('fx_hit',(s.x+q.x)/2,(s.y+q.y)/2-6,{s:.8});snd('clash');return false}
    for(const o of foes(s.team))if(!s.seen.has(o.id)&&dist(s,{x:o.x,y:o.y-(s.k==='bolt'?4:0)})<s.r+o.r&&hit(o,s.dmg,s.x-s.vx*3,s.y-s.vy*3,{by:s.by,gain:s.M.gain,...IMPACT[s.k]?.(s.M)})){s.seen.add(o.id);if(!o.shadow)return false}
    if(s.k!=='dragon'&&props.some(p=>p.k==='pillar'&&Math.hypot(p.x-s.x,(p.y-s.y)*1.3)<12)){addFx('fx_hit',s.x,s.y-4,{s:.5});return false}
    return s.t<s.life&&s.x>14&&s.x<RW-14&&s.y>58&&s.y<RH-14;
  });
  shots.push(...born);
}
const IMPACT={wave:()=>({push:4,stun:16}),bolt:()=>({push:1.4,stun:0}),ice:()=>({push:.5,stun:0}),ice2:()=>({push:3,stun:10}),orb:M=>({push:2,stun:12,slow:M.slow}),freeze:M=>({push:1,stuck:M.stuck}),arrow:()=>({push:.6,stun:0}),arrow3:()=>({push:3,stun:9}),fan:()=>({push:1.6,stun:6}),shock:M=>({push:1,stuck:M.stuck}),dragon:()=>({push:8,stun:28,heavy:true})};

/* ---------- drawing ---------- */
const FONT={Y:[5,5,2,2,2],O:[7,5,5,5,7],U:[5,5,5,5,7],'0':[7,5,5,5,7],'1':[2,6,2,2,7],'2':[7,1,7,4,7],'3':[7,1,7,1,7],'4':[5,5,7,1,1],'5':[7,4,7,1,7],'6':[7,4,7,5,7],'7':[7,1,2,2,2],'8':[7,5,7,5,7],'9':[7,5,7,1,7]};
function digits(v,x,y,c,s){
  x=Math.round(x-v.length*2*s);y=Math.round(y);
  for(const pass of[0,1])for(let i=0;i<v.length;i++)(FONT[v[i]]||[]).forEach((r,j)=>{for(let b=0;b<3;b++)if(r&(4>>b)){cx.fillStyle=pass?c:'#17111f';pass?cx.fillRect(x+(i*4+b)*s,y+j*s,s,s):cx.fillRect(x+(i*4+b)*s-1,y+j*s-1,s+2,s+2)}});
}
function sprite(k,row,dir,x,y,img){
  const s=SHEETS[k],z=s.size,f=dir>4,c=f?8-dir:dir;x=Math.round(x);y=Math.round(y);
  if(f){cx.save();cx.translate(x,0);cx.scale(-1,1);cx.drawImage(img||IMG[k],c*z,row*z,z,z,-z/2,y-s.foot,z,z);cx.restore()}
  else cx.drawImage(img||IMG[k],c*z,row*z,z,z,x-z/2,y-s.foot,z,z);
}
function effect(k,fr,dir,x,y,s=1){const f=FX[k],c=f.c,z=Math.round(c*s);cx.drawImage(IMG[k],fr*c,(f.dirs?dir:0)*c,c,c,Math.round(x-z/2),Math.round(y-z/2),z,z)}
const disc=(x,y,r,c,a,k=.42)=>{cx.fillStyle=c;cx.globalAlpha=a;const h=Math.ceil(r*k);for(let j=-h;j<=h;j++){const w=Math.round(r*Math.sqrt(Math.max(0,1-(j/(r*k))**2)));cx.fillRect(Math.round(x)-w,Math.round(y)+j,w*2,1)}cx.globalAlpha=1};
function foot(f){                                          // coloured ring: whose hunter is whose
  cx.fillStyle=f.h.color;const x=Math.round(f.x),y=Math.round(f.y);for(let a=0;a<44;a++){const b=a/22*Math.PI;cx.fillRect(x+Math.round(Math.cos(b)*13),y+Math.round(Math.sin(b)*5.5),2,1)}
}
let dark=null;
function makeDark(){                                       // soft vignette with a dithered edge
  const B=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];dark=mk(W,H);const x=dark.getContext('2d'),d=x.createImageData(W,H);
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const r=Math.hypot((i-W/2)/(W/2),(j-H/2)/(H/2)),v=clamp((r-.78)*4,0,2),b=Math.floor(v)+(v%1>(B[(j&3)*4+(i&3)]+.5)/16?1:0),k=(j*W+i)*4;d.data[k]=16;d.data[k+1]=9;d.data[k+2]=26;d.data[k+3]=[0,52,104][Math.min(2,b)]}
  x.putImageData(d,0,0);
}
function pose(f){
  const A=HUNTER_SHEET;
  return f.st==='down'?A.down[0]:f.st==='hurt'?A.hurt[0]:f.st==='dash'?A.dash[0]:f.st==='win'?A.win[0]+(calm?0:(f.t>>4)&1):f.st==='atk'?(f.act==='atk'&&f.combo===1?A.atk2[0]:A.atk[0])+f.fr:f.st==='cast'?A.cast[0]+f.fr:f.st==='run'?A.run[0]+(tick/5|0)%6:A.idle[0]+(calm?0:(tick>>5)&1);
}
function draw(){for(const f of F){f.x+=f.ox||0;f.y+=f.oy||0}paintScene();for(const f of F){f.x-=f.ox||0;f.y-=f.oy||0}}
function paintScene(){
  if(mode==='menu'){if(tick%(editing<0?8:3)===0)portraits();return}
  if(!bg||!F.length)return;
  const mx=(F[0].x+F[1].x)/2,my=(F[0].y+F[1].y)/2-10,tx=RW<W?(RW-W)/2:clamp(twoP()?mx-W/2:clamp(mx-W/2,F[meI()].x-W+36,F[meI()].x-36),0,RW-W),ty=RH<H?(RH-H)/2:clamp(my-H/2,0,RH-H);
  camX+=(tx-camX)*.12;camY+=(ty-camY)*.12;const X=Math.round(camX+(shake?Math.sin(shake*2.3)*shake*.3:0)),Y=Math.round(camY+(shake?Math.cos(shake*3.1)*shake*.25:0));
  cx.setTransform(1,0,0,1,0,0);cx.fillStyle=arena().top;cx.fillRect(0,0,W,H);cx.translate(-X,-Y);cx.drawImage(bg,0,0);
  for(const f of F)if(f.st==='cast'&&f.act==='nova'&&f.h.kit==='sword'&&!f.done){const p=f.t/MOVES.nova.wind;disc(f.x,f.y,MOVES.nova.radius+6,f.h.color,.2,.8);disc(f.x,f.y,(MOVES.nova.radius+6)*p,f.h.color,.32,.8)}
  for(const f of fx)if(!f.ghost&&FX[f.k].ground)effect(f.k,f.t/FX[f.k].t|0,0,f.x,f.y,f.s);
  for(const s of shots)if(s.k==='comet'||s.k==='hail'){const p=Math.min(1,s.t/fallOf(s)),r=s.M.radius+3;disc(s.x,s.y,r,s.by.h.color,.22,.8);disc(s.x,s.y,r*p,s.by.h.color,.34,.8)}
  for(const s of shots)if(s.k==='trap')effect(s.img,s.t<s.M.arm?0:1+(s.t/12&1),0,s.x,s.y);
  for(const f of F)if(f.st==='cast'&&f.act==='raise'&&f.h.kit==='archer'&&!f.done){const o=F[1-f.i],a=Math.atan2(o.y-f.y,o.x-f.x),p=f.t/f.h.moves.raise.wind;cx.fillStyle=f.h.color;cx.globalAlpha=.25+.5*p;for(let i=16;i<330;i+=9)cx.fillRect(Math.round(f.x+Math.cos(a)*i),Math.round(f.y+Math.sin(a)*i*.9),4,2);cx.globalAlpha=1}      // aim line warns the rival
  for(const f of F)if(!gone(f)){disc(f.x,f.y,9,'#0d0914',.42);foot(f)}
  for(const o of[...props,...mobs,...F].sort((a,b)=>a.y-b.y)){
    if(o.h){
      if(gone(o))continue;const ice=o.dizzy>0&&F[1-o.i].h.kit==='mage';
      if(o.inv>0&&o.st!=='dash'&&o.st!=='hurt'&&o.st!=='down'&&tick%6<3)cx.globalAlpha=.45;
      sprite(o.h.id,pose(o),o.dir,o.x,o.y,o.flash>4?TINT[o.h.id+'_w']:ice||o.slow>0?TINT[o.h.id+'_c']:null);cx.globalAlpha=1;
      if(ice)effect('fx_block_'+F[1-o.i].h.id,o.dizzy>14?0:Math.min(4,1+((14-o.dizzy)/4|0)),0,o.x,o.y-16);
      else if(o.dizzy>0)for(let i=0;i<4;i++){const a=tick*(calm?0:.13)+i*Math.PI/2,x=Math.round(o.x+Math.cos(a)*14),y=Math.round(o.y-37+Math.sin(a)*4);cx.fillStyle='#17111f';cx.fillRect(x-4,y-2,9,5);cx.fillRect(x-2,y-4,5,9);cx.fillStyle='#ffdf7a';cx.fillRect(x-3,y,7,1);cx.fillRect(x,y-3,1,7);cx.fillRect(x-1,y-1,3,3);cx.fillStyle='#fff';cx.fillRect(x,y,1,1)}
      if(o.power>=100&&!calm)for(let i=0;i<4;i++){const q=(tick*.03+i*.25)%1;cx.fillStyle='#ffdf7a';cx.fillRect(Math.round(o.x+Math.sin(i*2.4+tick*.05)*11),Math.round(o.y-q*40),1,3)}
    }else if(o.shadow){
      const A=SHEETS[o.k];disc(o.x,o.y,o.r*1.15,F[o.team].h.color,.35);
      sprite(o.k,o.st==='wind'?A.atk[0]+(o.t<8?1:0):o.st==='hit'?A.atk[0]+(o.t>7?1:2):A.walk[0]+(o.go===false?0:(o.anim/7|0)%4),o.dir,o.x,o.y,TINT[o.k+(o.flash>2?'_w':'_'+F[o.team].h.id)]);
    }else{disc(o.x,o.y,o.r*1.3,'#0d0914',.42);cx.drawImage(IMG[o.k],Math.round(o.x)-32,Math.round(o.y)-45);disc(o.x,o.y-(o.k==='pillar'?16:8),13,'#8ff7e0',.1,1)}
  }
  for(const f of fx){if(f.ghost){cx.globalAlpha=.5*(1-f.t/14);sprite(f.h,HUNTER_SHEET.dash[0],f.dir,f.x,f.y,TINT[f.h+'_g']);cx.globalAlpha=1}
    else if(!FX[f.k].ground)effect(f.k,f.t/FX[f.k].t|0,f.dir,f.on?f.on.x:f.x,f.on?f.on.y-12:f.y,f.s)}
  for(const s of shots){
    if(s.k==='trap')continue;
    if(s.k==='storm'){for(let i=0;i<46;i++){const q=(tick*(.006+rnd(i)*.006)+rnd(i+9))%1;cx.fillStyle=i%3?'#e6f7ff':'#9fdcff';cx.globalAlpha=.75;cx.fillRect(Math.round(X+((rnd(i+40)*W-q*60)%W+W)%W),Math.round(Y+q*(H+8)-4),i%4?1:2,i%4?2:2)}cx.globalAlpha=1;continue}
    const E=FX[s.img],p=s.t/fallOf(s),air=s.k==='comet'||s.k==='hail',h=air?Math.max(0,1-p)*150:0;if(!air)disc(s.x,s.y+9,Math.min(9,s.r),'#0d0914',.35);
    effect(s.img,(s.t/E.t|0)%E.n,s.dir,s.x+(air?h*.7+16*s.s:0),s.y-(air?h+22*s.s:6),s.s);
    if(s.k==='shock')effect('fx_stun',1+(s.t/3&1),0,s.x+s.vx*3,s.y-6+s.vy*3,.34)}
  for(const n of nums)digits(n.v,n.x,n.y-(n.t<14?n.t:14+(n.t-14)*.2),n.c,n.s);
  for(const f of F)if(f.hp>0&&mode!=='done'&&f.st!=='win'){const x=Math.round(f.x),y=Math.round(f.y)-47;cx.fillStyle='#17111f';for(let j=0;j<5;j++)cx.fillRect(x-5+j,y-1+j,11-j*2,2);cx.fillStyle=f.h.color;for(let j=0;j<4;j++)cx.fillRect(x-3+j,y+j,7-j*2,1);if(!twoP()&&f.i===meI())digits('YOU',x+1,y-9,f.h.color,1)}
  const o=F[1-meI()],ex=Math.round(o.x)-X;if((ex<4||ex>W-4)&&o.hp>0){const r=ex>0,x=X+(r?W-9:5),y=Math.round(o.y)-20;cx.fillStyle=o.h.color;for(let j=0;j<7;j++)cx.fillRect(r?x+j-2:x+2-j,y-7+j,1,15-j*2)}   // rival is off screen
  cx.setTransform(1,0,0,1,0,0);if(dark)cx.drawImage(dark,0,0);
}

/* ---------- HUD ---------- */
function shout(a,b,t){
  const box=$('shout'),s=document.createElement('small'),ko=a==='K.O.';s.textContent=b;box.className=ko?'ko':'';box.replaceChildren();
  if(ko){const d=document.createElement('div'),e=document.createElement('b');d.className='band';e.textContent=a;d.append(e,s);box.append(d)}else box.append(a,s);shoutT=t;
}
const MOUSE='<svg viewBox="0 0 18 22" aria-label="Right click"><path d="M10 1h3v1h2v2h1v6h-6z" fill="#ffdf7a"/><path d="M5 1h8v1h2v2h1v14h-1v2h-2v1H5v-1H3v-2H2V4h1V2h2zM9 1v9M2 10h14" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
const LABEL={one:[MOUSE,'1','2','3','4','Space'],p1:['F','1','2','3','4','Space'],p2:['Enter','7','8','9','-','0']},IDS=['atk','wave','nova','raise','stun','dash'];
function bars(){for(const i of[0,1])$('k'+i).innerHTML=IDS.map((s,n,_,m=CAST[twoP()?i:meI()].moves[s])=>`<button data-s="${s}" tabindex="-1" aria-label="${m.name}"><canvas width="48" height="48"></canvas><kbd>${LABEL[twoP()?i?'p2':'p1':'one'][n]}</kbd><span>${m.short}</span><i></i><b></b></button>`).join('');
  for(const i of[0,1]){const h=CAST[twoP()?i:meI()];for(const b of $('k'+i).children)icon(b.firstChild,b.dataset.s,h);face($('s'+i).querySelector('.face'),CAST[i].look)}
}
const gone=f=>f.st==='dash'&&!!f.h.moves.dash.far&&f.t<5;
const CROP={atk:[42,13,89,77],wave:[19,22,60,74],nova:[11,25,85,71],raise:[34,37,62,65],dash:[10,31,72,72],stun:[15,15,81,81]},MAGECROP={atk:[32,34,70,62],wave:[23,23,73,73],nova:[14,18,74,78],raise:[6,12,90,84],stun:[22,22,74,74],dash:[14,12,82,72]},BOWCROP={atk:[25,34,73,62],wave:[20,18,78,78],nova:[27,33,69,63],raise:[10,22,88,74],stun:[22,28,84,68],dash:[10,31,72,72]};   // left, top, right, bottom of each picture (fixed, so it also works from a folder)
function icon(c,s,h){                                      // skill pictures come from the real effects, in the hunter's colours
  const t=mk(96,96),x=t.getContext('2d'),mage=h.kit==='mage',bow=h.kit==='archer',fr=(k,n,row=0,y=0,z=96)=>x.drawImage(IMG[k==='fx_stun'?k:k+'_'+h.id],n*96,row*96,96,96,(96-z)/2,(96-z)/2+y,z,z),D=HUNTER_SHEET.dash[0]*64;
  if(mage){if(s==='dash'){x.globalAlpha=.5;x.drawImage(TINT[h.id+'_g'],128,D,64,64,2,14,64,64);x.globalAlpha=1;x.drawImage(IMG[h.id],128,D,64,64,28,14,64,64);x.fillStyle='#fff';for(const [a,b,r] of[[24,22,3],[74,62,3],[22,60,2],[76,24,2]])for(let j=-r;j<=r;j++)x.fillRect(a-r+Math.abs(j),b+j,2*(r-Math.abs(j))+1,1)}else fr(...{atk:['fx_ice',0,2],wave:['fx_orb',0],nova:['fx_comet',0],raise:['fx_flake',4],stun:['fx_freeze',0]}[s])}
  else if(bow&&s!=='dash'){if(s==='wave'){fr('fx_arrow',0,3,-11);fr('fx_arrow',0,2);fr('fx_arrow',0,1,11)}else if(s==='stun'){fr('fx_arrow',0,2);x.drawImage(IMG.fx_stun,96,0,96,96,48,29,38,38)}else fr(...{atk:['fx_arrow',0,2],nova:['fx_trap',1],raise:['fx_dragon',0,2]}[s])}
  else if(s==='stun')fr('fx_stun',1);else if(s==='atk')fr('fx_slash',2,2);else if(s==='wave')fr('fx_wave',1,2);else if(s==='nova')fr('fx_nova',3,0);
  else if(s==='raise')x.drawImage(tint(IMG.goblin,h.color,.45),0,0,64,64,16,16,64,64);
  else for(const [n,a] of[[0,.35],[1,.65],[2,1]]){x.globalAlpha=a;x.drawImage(n<2?TINT[h.id+'_g']:IMG[h.id],128,D,64,64,n*13+2,16,64,64)}
  const [l,u,e,d]=(mage?MAGECROP:bow?BOWCROP:CROP)[s];
  const w=e-l,q=d-u,z=Math.min(48/w,48/q,2),o=c.getContext('2d');o.imageSmoothingEnabled=z<1;o.imageSmoothingQuality='high';o.clearRect(0,0,48,48);if(w>0)o.drawImage(t,l,u,w,q,Math.round(24-w*z/2),Math.round(24-q*z/2),w*z,q*z)
}
const powerOf=i=>{const p=SWATCH.power[O.looks[i][O.kit[i]][5]];return {color:p[1],bg:p[2]}};
function skins(){const r=document.documentElement.style,inMenu=mode==='menu',a=inMenu?powerOf(0):CAST[0],b=!inMenu?CAST[1]:O.mode==='online'?{color:'#9fe8d8',bg:'#1d3b46'}:powerOf(1);r.setProperty('--a',a.color);r.setProperty('--b',b.color);r.setProperty('--abg',a.bg);r.setProperty('--bbg',b.bg)}
let sec=-1;
function hud(){
  F.forEach((f,i)=>{const e=$('s'+i),q=s=>e.querySelector(s);q('.hp').style.transform=`scaleX(${f.hp/RULES.hp})`;q('.lag').style.transform=`scaleX(${f.lag/RULES.hp})`;q('.pow i').style.transform=`scaleX(${f.power/100})`;q('.pow').classList.toggle('full',f.power>=100);
    const n=nameOf(i),w=f.wins+n;if(e.dataset.w!==w){e.dataset.w=w;q('.nm').textContent=n;q('.pips').innerHTML=Array.from({length:RULES.wins},(_,k)=>`<b class="${k<f.wins?'w':''}"></b>`).join('');e.setAttribute('aria-label',`${n}, ${f.wins} rounds won`)}
    const bar=twoP()?i:i===meI()?0:-1;if(bar>=0)for(const b of $('k'+bar).children){const s=b.dataset.s,p=s==='raise'?1-f.power/100:f.cd[s]>0?f.cd[s]/f.cdm[s]:0;b.querySelector('i').style.transform=`scaleY(${p.toFixed(2)})`;const left=s!=='raise'&&f.cd[s]>40?String(Math.ceil(f.cd[s]/60)):'',num=b.lastChild;if(num.textContent!==left)num.textContent=left;if(s==='raise')b.classList.toggle('ready',f.power>=100)}});
  $('k0').classList.toggle('names',mode==='intro'||mode==='play'&&round===1&&clock>RULES.seconds*60-150);      // on phones the skills show their names at the start
  const s=Math.max(0,Math.ceil(clock/60));if(s!==sec){sec=s;$('clock').textContent=s;$('clock').style.color=s<=10?'#ff7a6a':''}
}

/* ---------- versus screen ---------- */
function portraits(){
  if(!loaded)return;if(editing>=0){drawPreview();return}
  for(const i of O.mode==='online'?[0]:[0,1]){const c=$('p'+i).getContext('2d');c.clearRect(0,0,64,58);c.save();if(i){c.translate(64,0);c.scale(-1,1)}c.drawImage(hero(i),64,(calm?0:(tick>>5)&1)*64,64,58,10,6,64,58);c.restore()}
}
function menu(){
  mode='menu';F=[];$('k0').style.removeProperty('--cbg');shoutT=0;$('shout').innerHTML=$('shout').className='';for(const n of['hud','tools','k0','k1','pop'])$(n).hidden=true;$('menu').hidden=false;document.body.classList.remove('run','two');skins();
  const online=O.mode==='online',cpu=!!LEVELS[O.mode];if(cpu)O.level=O.mode;$('menu').classList.toggle('online',online);$('lvBox').hidden=!cpu;$('lobby').hidden=!online;$('mid').hidden=$('p1').hidden=$('n1').hidden=$('c1').hidden=online;
  for(const i of[0,1]){
    $('n'+i).innerHTML=`${KITS[O.kit[i]].name} <small>${twoP()?'Player '+(i+1):i?'CPU':'You'}</small>`;
    $('c'+i).innerHTML=KITS.map((q,n)=>`<button data-n="${n}" aria-label="${q.name}" title="${q.name}" aria-pressed="${n===O.kit[i]}"><canvas width="26" height="26"></canvas></button>`).join('')+'<button class="look" data-e="1">Edit look</button>';
    if(loaded)$('c'+i).querySelectorAll('canvas').forEach((c,n)=>face(c,[n,...O.looks[i][n]]));
  }
  const touchOnly=matchMedia('(hover:none)').matches;if(touchOnly&&twoP())O.mode='online';
  const seg=(id,l,on)=>$(id).innerHTML=l.map(([k,n])=>`<button data-m="${k}" aria-pressed="${k===on}">${n}</button>`).join('');
  seg('modes',[['online','Online'],['cpu','Computer'],...(touchOnly?[]:[['two','Same keyboard']])],cpu?'cpu':O.mode);seg('levels',Object.entries(LEVELS).map(([k,l])=>[k,l.name]),O.mode);
  $('arenas').innerHTML=ARENAS.map((a,i)=>`<button data-a="${i}" aria-pressed="${i===O.arena}"><canvas width="192" height="78"></canvas>${a.name}</button>`).join('');[...$('arenas').querySelectorAll('canvas')].forEach((c,i)=>THUMB[i]&&c.getContext('2d').drawImage(THUMB[i],96,34,192,78,0,0,192,78));
  $('fight').textContent=loaded?online?P2P?'Invite a friend':'Copy game link':'Fight':'Loading…';if(online){showInLobby();lobby(true)}else if(card)showInLobby();
  if(loaded)$('fight').disabled=false;$('keys').innerHTML=(twoP()?[['<b>Player 1</b>',''],['WASD','Move'],['F','Attack, or right click'],['1 2 3 4','Skills'],['Space','Dash'],['<b>Player 2</b>',''],['Arrows','Move'],['Enter','Attack'],['7 8 9 -','Skills'],['0','Dash']]:[['WASD','Move'],['Right click','Attack'],['Space',KITS[O.kit[0]].moves.dash.short],...['wave','nova','raise','stun'].map((s,n)=>[n+1,KITS[O.kit[0]].moves[s].short+(s==='raise'?', at full power':'')]),[online?'Esc':'P',online?'Leave':'Pause']]).map(([k,t])=>`<span>${t?`<kbd>${k}</kbd>${t}`:k}</span>`).join('');
  portraits();
}

/* ---------- controls ---------- */
const MOVE1={KeyA:'l',KeyD:'r',KeyW:'u',KeyS:'d'},ARROWS={ArrowLeft:'l',ArrowRight:'r',ArrowUp:'u',ArrowDown:'d'};
const ONE={...MOVE1,Space:'dash',Digit1:'wave',Digit2:'nova',Digit3:'raise',Digit4:'stun'},P1={...ONE,KeyF:'atk'},P2={...ARROWS,Enter:'atk',NumpadEnter:'atk',Digit7:'wave',Digit8:'nova',Digit9:'raise',Minus:'stun',Digit0:'dash'};
const bind=c=>twoP()?P1[c]?[0,P1[c]]:P2[c]?[1,P2[c]]:null:ONE[c]?[0,ONE[c]]:null;
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||mode==='menu')return;if(net&&e.code==='Escape'&&!$('pop').hidden&&mode!=='done'){$('pop').hidden=true;return}
  if((e.code==='Escape'||e.code==='KeyP')&&!e.repeat){mode==='pause'?resume():pause();return}
  const b=bind(e.code);if(b&&['play','intro','ko'].includes(mode)){if(canHover.matches)setTouch(false);if(!e.repeat)keys[b[0]][b[1]]=1;e.preventDefault()}
});
addEventListener('keyup',e=>{for(const [i,m] of[[0,P1],[1,P2]])if(m[e.code])keys[i][m[e.code]]=0});
const away=()=>{if(net){for(const k in keys[0])keys[0][k]=0}else pause()};addEventListener('blur',away);document.addEventListener('visibilitychange',()=>document.hidden&&away());addEventListener('contextmenu',e=>{if(e.target.tagName!=='INPUT')e.preventDefault()});
/* touch layout: on for phones and tablets; a laptop with a touch screen switches to whichever was used last */
const setTouch=on=>document.documentElement.classList.toggle('touch',on),canHover=matchMedia('(hover:hover)');setTouch(matchMedia('(pointer:coarse)').matches);
addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')setTouch(true);else if(canHover.matches)setTouch(false)},true);
/* the joystick appears under the thumb, anywhere on the left, and follows it when it slides too far */
const held=new Map(),moveStick=e=>{
  const s=$('stick'),R=s.offsetWidth*.4;let x=e.clientX-stick.ox,y=e.clientY-stick.oy,n=Math.hypot(x,y);
  if(n>R*1.6){const k=1-R*1.6/n;stick.ox+=x*k;stick.oy+=y*k;x-=x*k;y-=y*k;n=R*1.6}
  const z=$('zone').getBoundingClientRect(),w=s.offsetWidth/2;s.style.left=stick.ox-z.left-w+'px';s.style.top=stick.oy-z.top-w+'px';s.style.bottom='auto';
  const m=n/R,k=m<.18?0:1/Math.max(R,n);stick.x=x*k;stick.y=y*k;s.firstChild.style.transform=`translate(${stick.x*R*.8}px,${stick.y*R*.8}px)`};
const dropStick=()=>{const s=$('stick');stick.id=null;stick.x=stick.y=0;s.classList.remove('on');s.removeAttribute('style');s.firstChild.style.transform=''};
$('zone').addEventListener('pointerdown',e=>{
  e.preventDefault();if(stick.id!==null)return;const z=$('zone').getBoundingClientRect(),w=$('stick').offsetWidth/2,fit=(v,a,b)=>Math.max(a,Math.min(b,v));
  stick.id=e.pointerId;stick.ox=fit(e.clientX,z.left+w,z.right-w);stick.oy=fit(e.clientY,z.top+w,z.bottom-w);$('stick').classList.add('on');moveStick(e)});
addEventListener('pointermove',e=>e.pointerId===stick.id&&moveStick(e));
const nearBtn=(box,e)=>{let b=null,m=14;for(const q of box.children){const r=q.getBoundingClientRect(),d=Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)-r.width/2;if(d<m){m=d;b=q}}return b};      // a near miss still counts
for(const i of[0,1])$('k'+i).addEventListener('pointerdown',e=>{const b=e.target.closest('button')||(e.pointerType!=='mouse'&&nearBtn($('k'+i),e));if(!b)return;e.preventDefault();b.releasePointerCapture?.(e.pointerId);keys[i][b.dataset.s]=1;held.set(e.pointerId,[i,b.dataset.s,b]);b.classList.add('on')});
const atkBtn=()=>$('k0').querySelector('[data-s=atk]');let rmb=false;    // right mouse button attacks, for player 1
$('stage').addEventListener('mousedown',e=>{if(e.button!==2||!['play','intro','ko'].includes(mode)||!$('pop').hidden)return;e.preventDefault();rmb=true;keys[0].atk=1;atkBtn()?.classList.add('on')});
addEventListener('mouseup',e=>{if(e.button!==2||!rmb)return;rmb=false;keys[0].atk=0;atkBtn()?.classList.remove('on')});
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(e.pointerId===stick.id)dropStick();const s=held.get(e.pointerId);if(s){held.delete(e.pointerId);keys[s[0]][s[1]]=0;s[2].classList.remove('on')}});
const pick=(id,f)=>$(id).onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const [k,v]=Object.entries(b.dataset)[0];f(v,k);store();wake();SFX.pick();if(editing>=0)return;menu();$(id).querySelector(`[data-${k}="${v}"]`)?.focus()};
for(const i of[0,1])pick('c'+i,(n,k)=>{if(k==='e')editLook(i);else O.kit[i]=+n});pick('modes',m=>O.mode=m==='cpu'?O.level||'normal':m);pick('levels',m=>O.mode=m);pick('arenas',a=>O.arena=+a);
$('nick').value=O.nick;$('nick').oninput=()=>{O.nick=cleanName($('nick').value);store();showInLobby()};
$('fight').onclick=()=>{if(O.mode!=='online')return match();wake();if(friendAct){SFX.pick();friendAct()}else invite()};
$('pause').onclick=pause;
/* full screen hides the browser's bars; phones that allow it also stay sideways */
$('full').hidden=!document.fullscreenEnabled;$('full').onclick=()=>{SFX.pick();if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen({navigationUI:'hide'}).then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{})};
document.addEventListener('fullscreenchange',()=>$('full').setAttribute('aria-label',document.fullscreenElement?'Leave full screen':'Full screen'));
const muteText=()=>{$('mute').innerHTML='<svg viewBox="0 0 24 24"><path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor"/><path d="'+(O.mute?'M16 9l6 6M22 9l-6 6':'M16 8.5v7M20 6v12')+'"/></svg>';$('mute').setAttribute('aria-label',O.mute?'Turn sound on':'Turn sound off')};$('mute').onclick=()=>{O.mute=!O.mute;store();wake();muteText();$('mute').blur()};

/* ---------- start ---------- */
function resize(){
  const d=devicePixelRatio||1,r=$('stage').getBoundingClientRect(),w=r.width*d,h=r.height*d;if(!w||!h)return;
  const s=Math.max(1,Math.floor(Math.min(w/(h>w?250:320),h/200)));W=Math.ceil(w/s);H=Math.ceil(h/s);cv.width=W;cv.height=H;cv.style.width=W*s/d+'px';cv.style.height=H*s/d+'px';cx.imageSmoothingEnabled=false;makeDark();
}
const tint=(img,c,a)=>{const t=mk(img.width,img.height),x=t.getContext('2d');x.drawImage(img,0,0);x.globalCompositeOperation='source-atop';x.globalAlpha=a;x.fillStyle=c;x.fillRect(0,0,t.width,t.height);return t};
let last=0,acc=0;
function loop(t){acc=Math.min(100,acc+t-last);last=t;while(acc>=1000/60){update();acc-=1000/60}draw();if(net)netSend();requestAnimationFrame(loop)}
const hot=window.claude?.hot;
hot?.snapshot?.(()=>({on:!net&&mode!=='menu'&&mode!=='done',round,wins:F.map(f=>f.wins)}));
function start(d){
  d=d||{};if(!ARENAS[O.arena]||(!LEVELS[O.mode]&&!twoP()&&O.mode!=='online'))O={mode:'online',arena:0,mute:!!O.mute,nick:cleanName(O.nick)};
  if(O.me!==undefined){                                    // settings from the version with four sword hunters: keep the look that was picked
    O.kit=[0,0];O.looks=freshLooks();[O.me,O.foe].forEach((h,i)=>{if(h===4)O.kit[i]=1;else if(KITS[0].looks[h])O.looks[i][0]=KITS[0].looks[h].slice(1)});delete O.me;delete O.foe}
  O.kit=[0,1].map(i=>KITS[O.kit?.[i]]?O.kit[i]:0);const f=freshLooks();O.looks=f.map((q,i)=>q.map((l,k)=>Array.isArray(O.looks?.[i]?.[k])?cleanLook([k,...O.looks[i][k]]).slice(1):l));
  muteText();menu();
  Promise.all([loadArt(),...[...Object.keys(SHEETS),...Object.keys(FX)].map(n=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>{IMG[n]=i;ok()};i.onerror=()=>no(n);i.src='sprites/'+n+'.png'}))]).then(()=>{
    loaded=true;
    for(const k in SHADOWS)TINT[k+'_w']=tint(IMG[k],'#ffffff',.85);
    const keep=O.arena;ARENAS.forEach((_,i)=>{O.arena=i;buildArena();THUMB[i]=bg});O.arena=keep;
    $('fight').disabled=false;menu();goOnline();new ResizeObserver(resize).observe($('stage'));resize();
    if(d.on&&d.wins?.length===2&&O.mode!=='online'){match();round=d.round;F.forEach((f,i)=>f.wins=d.wins[i]);newRound();pause()}
    requestAnimationFrame(t=>{last=t;loop(t)});
  }).catch(n=>{$('fight').textContent='Could not load, refresh';console.error('image failed: '+n)});
}
hot?.ready?hot.ready(start):start(hot?.data);
