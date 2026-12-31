/* ===== HUNTER DUEL: the game ===== */
const cv=$('game'),cx=cv.getContext('2d');
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const rnd=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)*1.25);
const DIRV=[0,1,2,3,4,5,6,7].map(d=>[Math.sin(d*Math.PI/4),Math.cos(d*Math.PI/4)]);        // 0 = down, turning right
const dirOf=(dx,dy)=>Math.round(Math.atan2(dx,dy)/(Math.PI/4))+8&7;
let RW=384,RH=292;                                         // size of the current map

/* ---------- options ---------- */
/* kit = character of each side, looks[side][character] = its look without the character number */
const freshLooks=()=>[0,1].map(i=>KITS.map(k=>k.looks[i].slice(1)));
let loaded=false,O={kit:[0,0],looks:freshLooks(),mode:'dungeon',dungeon:0,level:'normal',arena:0,mute:false,nick:''};
try{O=Object.assign(O,JSON.parse(localStorage.getItem('hunter-duel-2')||'{}'))}catch{}
const store=()=>{try{localStorage.setItem('hunter-duel-2',JSON.stringify(O))}catch{}};
const twoP=()=>O.mode==='two',lookOf=i=>[O.kit[i],...O.looks[i][O.kit[i]]],arena=()=>ARENAS[net?.guest?O.arenaNet||0:O.arena],inRun=()=>O.mode==='dungeon',meI=()=>net?net.me:0;

/* ---------- state ---------- */
let W=320,H=200,mode='menu',tick=0,clock=0,round=1,F=[],mobs=[],shots=[],fx=[],nums=[],props=[],shake=0,stop=0,camX=0,camY=0,shoutT=0,phaseT=0,winner=-1,uid=0,simT=0,hs=[];      // hs = the looks of the two fighters
const IMG={},TINT={},THUMB=[],stick={x:0,y:0,id:null},keys=[{},{}];

/* ---------- sound ---------- */
let ac=null;
const wake=()=>{try{ac??=new (window.AudioContext||window.webkitAudioContext)();ac.resume()?.catch?.(()=>{})}catch{}};
function beep(a,b,d,type='square',vol=.045,wait=0){
  if(O.mute||!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+wait;
  o.type=type;o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+d);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0006,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d);
}
const SFX={fire:()=>{beep(170,60,.18,'sawtooth',.05);beep(820,240,.1,'triangle',.03)},blaze:()=>{beep(95,28,.8,'sawtooth',.09);beep(420,60,.5,'square',.03,.04);beep(1100,200,.3,'triangle',.03,.02)},arrow:()=>{beep(900,1700,.05,'triangle',.05);beep(420,180,.08,'square',.03,.02)},trap:()=>{beep(240,900,.06,'square',.05);beep(900,240,.1,'square',.04,.07)},swing:()=>beep(700,190,.09,'triangle',.07),ice:()=>beep(1500,620,.12,'triangle',.06),blink:()=>{beep(500,1900,.13,'triangle',.06);beep(1900,900,.12,'triangle',.03,.09)},lance:()=>beep(1300,160,.55,'triangle',.05),stun:()=>{beep(1700,300,.1,'square',.05);beep(300,1100,.18,'sawtooth',.03,.05)},cage:()=>{beep(260,880,.16,'sawtooth',.035);beep(180,80,.24,'triangle',.06,.05)},hit:()=>beep(220,70,.1),heavy:()=>{beep(260,45,.2,'square',.07);beep(900,300,.08,'square',.03)},clash:()=>{beep(1500,900,.07,'square',.04);beep(2100,1400,.12,'triangle',.05,.03)},dash:()=>beep(200,640,.12,'triangle',.06),pop:()=>{beep(420,90,.14,'triangle',.07);beep(180,60,.12,'square',.03)},steam:()=>{beep(2600,900,.3,'sawtooth',.02);beep(160,50,.25,'triangle',.07)},flame:()=>{beep(240,60,.3,'sawtooth',.045)},beam:()=>{beep(300,1200,.25,'sawtooth',.03);beep(90,70,.8,'triangle',.07)},heal:()=>{beep(620,930,.1,'triangle',.06);beep(930,1240,.12,'triangle',.05,.07)},fall:()=>beep(900,90,.45,'triangle',.05),jump:()=>beep(260,900,.18,'triangle',.07),land:()=>beep(200,90,.1,'triangle',.07),spawn:()=>{beep(80,190,.35,'triangle',.08);beep(1200,500,.2,'triangle',.025,.1)},wave:()=>beep(1100,240,.22,'sawtooth',.03),
 charge:()=>beep(90,260,.38,'triangle',.08),nova:()=>{beep(120,34,.5,'sawtooth',.09);beep(600,80,.3,'square',.03)},raise:()=>[110,147,175,220].forEach((f,i)=>beep(f,f*1.5,.4,'triangle',.09,i*.09)),full:()=>[660,880].forEach((f,i)=>beep(f,f,.1,'triangle',.07,i*.09)),bell:()=>{beep(880,870,.5,'triangle',.1);beep(1320,1310,.4,'triangle',.05)},ko:()=>{beep(200,30,.8,'sawtooth',.09);beep(90,30,.9,'square',.06)},win:()=>[392,523,659,784,1047].forEach((f,i)=>beep(f,f,.16,'square',.045,i*.1)),pick:()=>beep(520,780,.07)};

/* ---------- arena ---------- */
function loadMap(id){const m=useMap(id);RW=m.w;RH=m.h;props=m.props}
const buildArena=()=>loadMap(arena().id);
const fighter=(i,wins=0,power=0)=>({i,h:CAST[i],x:RW/2+(i?84:-84),y:RH*.6,r:7,vx:0,vy:0,dir:i?6:2,st:'idle',t:0,fr:0,act:'',hp:RULES.hp,lag:RULES.hp,power,inv:0,flash:0,stun:0,combo:0,comboT:0,slow:0,dizzy:0,cd:{},cdm:{},in:{},wins,team:D?0:i,pad:-1,rev:0,over:false,off:false,ai:{t:0,want:'near',side:1,seen:new WeakMap(),at:0},allies:0,id:++uid});

/* ---------- match flow ---------- */
function match(){
  if(D){D=null;zones=[]}
  if(net){hs=[lookOf(0),net.gs[0].look];net.no++;net.gs[0].again=false;net.hq=[];net.last=[NEUTRAL,NEUTRAL];net.gs[0].last=NEUTRAL}else{hs=[lookOf(0),lookOf(1)];store()}
  cast(hs);
  wake();buildArena();round=1;F=[fighter(0),fighter(1)];openArena();newRound();
}
function openArena(){                                      // switch from the menu to the fight
  $('menu').hidden=$('pop').hidden=true;document.body.classList.add('run');document.body.classList.toggle('two',twoP());document.body.classList.toggle('dun',!!D);for(const n of['hud','tools','k0'])$(n).hidden=false;$('k1').hidden=!twoP();$('dun').hidden=!D;$('hud').hidden=!!D;runKey='';
  $('pause').innerHTML=net?'<svg viewBox="0 0 24 24"><path d="M10 4H4v16h6M9 12h11M15 6l6 6-6 6"/></svg><span>Leave</span>':'<svg viewBox="0 0 24 24"><path d="M8 4v16M16 4v16" stroke-width="5"/></svg>';$('pause').setAttribute('aria-label',net?D?'Leave the party':'Leave duel':'Pause');$('k0').style.setProperty('--cbg',CAST[meI()].bg);jumpCam();for(const f of F)f.ox=f.oy=0;bars();if(D)runBars();skins();hud();document.activeElement?.blur?.();
}
function newRound(){
  F=F.map((f,i)=>fighter(i,f.wins,Math.min(30,f.power)));mobs=[];shots=[];fx=[];clearFeel();clock=RULES.seconds*60;mode='intro';phaseT=0;winner=-1;shake=stop=0;jumpCam();
  for(const k of keys)for(const n in k)k[n]=0;
  if(net)net.carry=[0,0];hud();
  const last=F.every(f=>f.wins===RULES.wins-1);say(last?'Final round':'Round '+round,nameOf(0)+' vs '+nameOf(1),72);
}
const jumpCam=()=>{const [x,y]=camAt();camX=x;camY=y};
const nameOf=i=>net?net.names[i]:D?myName():twoP()?'Player '+(i+1):i?'CPU':myName();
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
function pause(){if(net){if(['play','intro','ko','next'].includes(mode))pop(D?'Leave the party?':'Leave the duel?',D?net.guest?'The others go on without you.':'You started this run, so it ends for everyone.':'The fight keeps going while you decide.','Keep fighting',()=>{$('pop').hidden=true;document.activeElement?.blur?.()},D?'Leave':'Leave duel');return}if(mode!=='play'&&mode!=='intro')return;was=mode;mode='pause';for(const k of keys)for(const n in k)k[n]=0;pop('Paused',D?DUNGEONS[D.k].name+', room '+(D.room+1)+' of 5':'Round '+round+', '+F[0].wins+' to '+F[1].wins,'Resume',resume,D?'Leave dungeon':'Change character')}
function resume(){wake();mode=was;$('pop').hidden=true;document.activeElement?.blur?.()}

/* ---------- combat ---------- */
const power=(f,n)=>{const b=f.power;f.power=Math.min(100,f.power+n);if(b<100&&f.power>=100)snd('full')};
/* one hit on a hunter or a shadow; returns true if it landed */
function hit(o,dmg,sx,sy,{push=2.4,stun=12,by=null,gain=0,heavy=false,slow=0,stuck=0,ult=0}={}){
  if(o.hp<=0||mode!=='play')return false;
  const a=Math.hypot(o.x-sx,o.y-sy)||1;
  if(o.shadow){const w=o.d.wild,k=w?o.d.mass||1:1;if(w&&o.st==='born')return false;const crit=w&&!!by&&rnd(simT*1.7+o.id*3.1+dmg)<RULES.crit;if(crit)dmg=Math.round(dmg*RULES.critTimes);o.hp-=dmg;o.flash=6;o.kx=(o.x-sx)/a*push*k;o.ky=(o.y-sy)/a*push*k;if(w){stagger(o,{stuck,stun,heavy,slow});if(by)power(by,gain*.55)}num(o.x,o.y-34,Math.round(dmg),crit?'c':'n',-1,by?by.i:-1,ult);addFx('fx_hit',o.x,o.y-14,{s:.45});heavy&&w?snd('heavy'):snd('hit');if(w&&heavy&&!net&&!calm)stop=Math.max(stop,2);return true}
  if(o.inv>0||o.st==='hop'||o.st==='win')return false;
  const held=o.dizzy>0;if(held)push*=.1;                   // a stunned hunter stays put for the whole stun
  o.hp=Math.max(net?.guest?1:0,o.hp-dmg);o.flash=7;o.vx=(o.x-sx)/a*push;o.vy=(o.y-sy)/a*push;num(o.x,o.y-36,Math.round(dmg),heavy?'c':'n',o.i,by?by.i:-1,ult);addFx('fx_hit',o.x,o.y-14,{s:heavy?.8:.5});heavy?snd('heavy'):snd('hit');
  if(slow)o.slow=slow;
  if(stuck){o.st='hurt';o.t=0;o.dizzy=stuck}else if(stun&&!held){o.st='hurt';o.t=0;o.stun=stun;if(heavy)o.inv=stun+16;else if(D)o.inv=stun+14}
  if(!D&&(!calm||net))stop=Math.max(stop,heavy?6:3);if(!D||o.i===meI()||!net)quake(heavy?9:4);
  power(o,dmg*.55);if(by)power(by,gain);
  if(o.hp<=0){o.st='down';o.dizzy=0;o.t=0;o.vx*=1.6;o.vy*=1.6;if(D){o.rev=0;snd('ko')}else endRound(1-o.i)}
  return true;
}
const foes=t=>D?t?[...living(),...mobs.filter(m=>m.team===0&&m.hp>0)]:mobs.filter(m=>m.team&&m.hp>0&&m.st!=='born'):[F[1-t],...mobs.filter(m=>m.team!==t&&m.hp>0)];
/* who a skill aims at: the rival, or in a dungeon the nearest monster, or straight ahead when there is none */
const rival=f=>D?nearest(f,foes(0))||{x:f.x+DIRV[f.dir][0]*70,y:f.y+DIRV[f.dir][1]*60,r:0,hp:0,h:f.h,st:'',none:true}:F[1-f.i];
const nearest=(a,list)=>{let b=null,d=1e9;for(const m of list){const e=dist(a,m);if(e<d){d=e;b=m}}return b};
function use(f,id){
  const M=f.h.moves[id],blink=!!M.far,far=f.h.kit!=='sword';if(mode!=='play'||f.cd[id]>0||(id==='raise'&&f.power<M.power))return false;
  if(['atk','cast','dash','hurt','down'].includes(f.st))return false;
  f.cd[id]=f.cdm[id]=M.cd||0;f.t=0;f.act=id;f.done=false;f.actId=++uid;const o=rival(f);
  if(id==='dash'){f.st='dash';const v=f.in;if(v.x||v.y)f.dir=dirOf(v.x,v.y);f.inv=Math.max(f.inv,M.safe);const [dx,dy]=DIRV[f.dir];f.over=!blink&&canLand(f.x+dx*RULES.dashSpeed*11,f.y+dy*RULES.dashSpeed*9.46,f.r);      // a dash carries over a gap when there is floor behind it
    snd(blink?'blink':'dash',f.i)}
  else if(id==='atk'){f.combo=f.comboT>0?(f.combo+1)%3:0;const n=nearest(f,foes(f.team));if(n&&(far?!D||dist(f,n)<230:dist(f,n)-n.r<54))f.dir=dirOf(n.x-f.x,(n.y-f.y)*1.1);f.st='atk'}
  else if(id==='wave'||id==='stun'){f.dir=dirOf(o.x-f.x,(o.y-f.y)*1.1);f.combo=0;f.st='atk'}
  else{f.st='cast';if(far||id==='raise')f.dir=dirOf(o.x-f.x,(o.y-f.y)*1.1);snd('charge',f.i);if(id==='raise'){f.power=0;ev(['u',f.i],f.i);if(hasCut(f)&&!(D&&net))stop=RULES.cut}}
  return true;
}
function land(f){                                          // where each move lands
  const [dx,dy]=DIRV[f.dir],M=f.h.moves[f.act],o=rival(f);
  if(f.h.kit!=='sword'){spell(f,M,o);return}
  if(f.act==='atk'){
    const n=f.combo,heavy=n===2;snd('swing',f.i);addFx('fx_slash_'+f.h.id,f.x,f.y-12,{dir:f.dir+(n===1?8:0),s:heavy?1.25:1,on:f},f.i);if(heavy)addFx('fx_slash_'+f.h.id,f.x,f.y-12,{dir:f.dir+8,s:1.25,on:f},f.i);f.vx+=dx*(heavy?2.2:1.3);f.vy+=dy*(heavy?2.2:1.3);
    const reach=M.reach+(heavy?7:0);
    shots=shots.filter(s=>{if(s.str&&s.str<3&&s.team!==f.team&&dist(s,f)<reach+10){addFx('fx_hit',s.x,s.y-6,{s:.6});snd('clash');power(f,5);return false}return true});   // a slash cuts projectiles
    for(const m of foes(f.team)){const d=dist(f,m)-m.r;if(d<reach&&(d<8||((m.x-f.x)*dx+(m.y-f.y)*dy)/(Math.hypot(m.x-f.x,m.y-f.y)||1)>-.05))hit(m,M.dmg[n],f.x,f.y,{by:f,gain:M.gain,heavy,push:heavy?6.5:2.2,stun:heavy?24:13})}
    f.comboT=heavy?0:26;
  }else if(f.act==='wave'){
    snd('wave',f.i);const a=Math.atan2(o.y-f.y,o.x-f.x);shots.push(makeShot('wave',f.i,f.x+Math.cos(a)*14,f.y+Math.sin(a)*12,Math.cos(a)*M.speed,Math.sin(a)*M.speed*.9,dirOf(Math.cos(a),Math.sin(a))));
  }else if(f.act==='nova'){
    snd('nova',f.i);quake(13,f.i);addFx('fx_nova_'+f.h.id,f.x,f.y,{s:1.45},f.i);for(const m of foes(f.team))if(dist(f,m)-m.r<M.radius)hit(m,M.dmg,f.x,f.y,{by:f,gain:M.gain,heavy:true,push:7,stun:26});
  }else if(f.act==='stun'){
    const x=f.x+dx*20,y=f.y+dy*16;snd('stun',f.i);addFx('fx_stun',x,y-10,{s:.8},f.i);quake(5,f.i);f.vx+=dx*2.6;f.vy+=dy*2.6;
    for(const m of foes(f.team)){const d=dist(f,m)-m.r;if(d<M.reach&&(d<8||((m.x-f.x)*dx+(m.y-f.y)*dy)/(Math.hypot(m.x-f.x,m.y-f.y)||1)>.3))hit(m,M.dmg,f.x,f.y,{by:f,gain:M.gain,push:1.5,stuck:M.stuck})}
  }else if(f.act==='raise'){                                // gone, then behind the enemy, with the air full of cuts
    const d=Math.hypot(o.x-f.x,o.y-f.y)||1,q=36+(o.r||0),u=(o.x-f.x)/d,v=(o.y-f.y)/d;
    snd('blink',f.i);snd('raise',f.i);addFx('fx_blink_'+f.h.id,f.x,f.y-14,{},f.i);const {x,y}=full(f,M,o);
    if(canLand(x+u*q,y+v*q*.8,f.r)){f.x=x+u*q;f.y=y+v*q*.8;walls(f)}f.dir=dirOf(u,v);f.inv=Math.max(f.inv,30);addFx('fx_blink_'+f.h.id,f.x,f.y-14,{},f.i);
  }
}
function spell(f,M,o){                                     // moves of the mage and the archer
  const n=f.act==='atk'&&!D?nearest(f,foes(f.i)):o,a=Math.atan2(n.y-f.y,n.x-f.x),c=Math.cos(a),s=Math.sin(a),d=dirOf(c,s);
  const fire=(k,v,t=0)=>{const c=Math.cos(a+t),s=Math.sin(a+t);shots.push(makeShot(k,f.i,f.x+c*16,f.y+s*12,c*v,s*v*.9,dirOf(c,s)))};
  if(f.h.kit==='archer'){
    if(f.act==='atk'){const big=f.combo===2;snd('arrow',f.i);fire(big?'arrow3':'arrow',M.speed);f.comboT=big?0:30}
    else if(f.act==='wave'){snd('arrow',f.i);snd('wave',f.i);for(const t of[-1,0,1])fire('fan',M.speed,t*M.spread)}
    else if(f.act==='stun'){snd('stun',f.i);fire('shock',M.speed)}
    else if(f.act==='nova'){snd('trap',f.i);const mine=shots.filter(q=>q.k==='trap'&&q.own===f.i);if(mine.length>1)shots.splice(shots.indexOf(mine[0]),1);shots.push(makeShot('trap',f.i,f.x,f.y,0,0,0))}      // two traps at most
    else{snd('raise',f.i);quake(8,f.i);full(f,M,o)}
    return;
  }
  if(f.act==='atk'){const big=f.combo===2;snd('fire',f.i);fire(big?'fire2':'fire',M.speed);f.comboT=big?0:30}
  else if(f.act==='wave'){                              // the fireballs light up around the mage, then leave one after another
    snd('charge',f.i);for(let i=0;i<M.balls;i++){const b=a+(i-(M.balls-1)/2)*1.05;shots.push(makeShot('ball',f.i,f.x+Math.cos(b)*24,f.y-6+Math.sin(b)*20,c*.1,s*.1,d,-M.hang-i*3))}}
  else if(f.act==='stun'){snd('cage',f.i);fire('cage',M.speed)}
  else if(f.act==='nova'){snd('lance',f.i);shots.push(makeShot('lance',f.i,o.x,o.y,0,0,0))}
  else{snd('raise',f.i);quake(6,f.i);full(f,M,o)}
}
function full(f,M,o){                                      // full power starts where the enemy stands, or as far as it reaches
  const k=Math.min(1,M.far/(Math.hypot(o.x-f.x,o.y-f.y)||1)),s=makeShot('web',f.i,f.x+(o.x-f.x)*k,f.y+(o.y-f.y)*k,0,0,0);shots.push(s);return s;
}
const SHOTMOVE={wave:'wave',fire:'atk',fire2:'atk',ball:'wave',cage:'stun',lance:'nova',arrow:'atk',arrow3:'atk',fan:'wave',shock:'stun',trap:'nova',web:'raise'};
function makeShot(k,own,x,y,vx,vy,dir,t=0,seen=[]){        // own = the hunter it belongs to, -1 = a monster's
  const S=SHOTS[k],by=F[own]||null,team=by?by.team:1,M=k==='bolt'?{dmg:SHADOWS.mage.dmg,life:150,gain:1}:S.img?{dmg:6,life:190,gain:0}:by.h.moves[SHOTMOVE[k]];
  return {k,own,img:S.img?S.img:S.fx?'fx_'+S.fx+'_'+by.h.id:'fx_bolt',s:S.s||1,str:S.str,r:S.r,M,team,x,y,vx,vy,dir,t,life:M.life||90,dmg:k==='ball'&&D?M.wild:k==='fire2'||k==='arrow3'?M.dmg[2]:k==='fire'||k==='arrow'?M.dmg[0]:M.dmg,by,seen:new Set(seen)};
}
function lance(s){                                         // the rival sees where it lands, so it can be walked out of
  if(s.t<s.M.fall)return true;
  snd('nova');snd('blaze');quake(12);const h='_'+s.by.h.id;addFx('fx_scorch'+h,s.x,s.y,{});addFx('fx_nova'+h,s.x,s.y,{s:s.M.radius/42});addFx('fx_pillar'+h,s.x,s.y-26,{});
  for(const m of foes(s.team))if(dist(s,m)-m.r*.5<s.M.radius)hit(m,s.dmg,s.x,s.y,{by:s.by,gain:s.M.gain,heavy:true,push:5,stun:24,slow:40});
  return false;
}
function trap(s){                                          // waits on the floor until the rival or a shadow steps in
  if(mode!=='play'||s.t>=s.life)return false;if(s.t<s.M.arm)return true;
  for(const m of foes(s.team))if(dist(s,m)<s.M.radius&&hit(m,s.dmg,s.x,s.y-1,{by:s.by,gain:s.M.gain,push:1,stun:26,slow:s.M.slow})){snd('trap');quake(7);addFx('fx_nova_'+s.by.h.id,s.x,s.y,{s:.7});return false}
  return true;
}
function web(s){                                           // every full power: small hits on whoever stays inside, then one big hit at the end
  const near=s.M.chase&&s.t<s.life-16&&nearest(s,foes(s.team)),far=near&&dist(s,near);if(far>1){const v=Math.min(1,s.M.chase/far);s.x+=(near.x-s.x)*v;s.y+=(near.y-s.y)*v}
  const M=s.M,q=s.t-M.fall,last=mode!=='play'||s.t>=s.life;if(!last&&(q<0||q%M.every))return true;
  const kit=s.by.h.kit;if(last){snd('nova');snd(kit==='mage'?'blaze':'clash');quake(15);ev(['b',s.own,R2(s.x),R2(s.y)])}else snd(kit==='mage'?'fire':kit==='archer'?'arrow':'swing');
  for(const m of foes(s.team))if(dist(s,m)-m.r*.5<M.radius)hit(m,last?M.last:s.dmg,s.x,s.y,{by:s.by,ult:1,slow:M.slow||24,push:last?6:0,stun:last?26:0,heavy:last});      // small cuts do not stun, so a rival can dash out
  return !last;
}
function walls(a,fly=false){
  const r=a.r;keepIn(a,r,fly);
  for(const p of props){const dx=a.x-p.x,dy=(a.y-p.y)*1.4,d=Math.hypot(dx,dy)||.01,m=r*.7+p.r;if(d<m){a.x+=dx/d*(m-d);a.y+=dy/d*(m-d)/1.4;keepIn(a,r,fly)}}
}
function stepFighter(f){
  const v=f.in,M=f.h.moves[f.act];f.t++;if(f.slow>0)f.slow--;if(f.inv>0)f.inv--;if(f.flash>0)f.flash--;if(f.comboT>0&&f.st!=='atk')f.comboT--;for(const k in f.cd)if(f.cd[k]>0)f.cd[k]--;
  power(f,.015);f.x+=f.vx;f.y+=f.vy;f.vx*=.8;f.vy*=.8;f.lag+=(f.hp-f.lag)*.05;
  if(f.st==='down'){walls(f);return}
  if(f.st==='hop'){stepHop(f);return}
  if(f.dizzy>0){if(!--f.dizzy){f.st='idle';f.inv=24}}     // free again, with a moment to get away
  else if(f.st==='hurt'){if(f.t>=f.stun)f.st='idle'}
  else if(f.st==='dash'&&M.far){                           // blink: gone, then somewhere else
    if(f.t===1)addFx('fx_step_'+f.h.id,f.x,f.y-14,{},f.i);
    if(f.t===5){const [dx,dy]=DIRV[f.dir];f.x+=dx*M.far;f.y+=dy*M.far*.86;walls(f);addFx('fx_step_'+f.h.id,f.x,f.y-14,{},f.i)}
    if(f.t>=10)f.st='idle'}
  else if(f.st==='dash'){const [dx,dy]=DIRV[f.dir];f.x+=dx*RULES.dashSpeed;f.y+=dy*RULES.dashSpeed*.86;if(f.t%3===0&&!replaying)fx.push({ghost:1,x:f.x,y:f.y,dir:f.dir,t:0,h:f.h.id});if(M.arrow&&f.t===7){const o=rival(f),a=Math.atan2(o.y-f.y,o.x-f.x),c=Math.cos(a),q=Math.sin(a),v=f.h.moves.atk.speed;shots.push(makeShot('arrow',f.i,f.x+c*14,f.y+q*11,c*v,q*v*.9,dirOf(c,q)));snd('arrow',f.i)}if(f.t>=11){f.st='idle';f.over=false}}
  else if(f.st==='atk'||f.st==='cast'){
    const cast=f.st==='cast',w=M.wind;f.fr=cast?(f.t<w*.45?0:f.t<w?1:2):f.t<w?0:Math.min(4,1+((f.t-w)/3|0));
    if(f.t>=w&&!f.done){f.done=true;f.lands=true}                 // resolved in update(), so equal timing trades blows
    const end=w+(cast?14:f.act==='atk'&&f.combo===2?22:12);if(f.t>=end&&f.st!=='down')f.st='idle';
  }
  if(f.st==='idle'||f.st==='run'){
    const n=Math.hypot(v.x||0,v.y||0);
    if(n>.15){f.st='run';f.dir=dirOf(v.x,v.y);const sp=RULES.speed*(f.h.pace||1)*(f.slow>0?.6:1);f.x+=v.x*sp;f.y+=v.y*sp*.86}
    else{f.st='idle';const o=rival(f);if(!o.none&&(!D||dist(f,o)<170))f.dir=dirOf(o.x-f.x,(o.y-f.y)*1.1)}
    for(const id of['dash','raise','stun','nova','wave','atk'])if(v[id]&&use(f,id)){if(id==='dash')v.used=true;break}
  }
  walls(f,f.st==='dash'&&f.over);
}
function stepMob(m){
  if(m.d.wild){stepFoe(m);return}
  m.t--;m.anim++;if(m.flash>0)m.flash--;m.x+=m.kx;m.y+=m.ky;m.kx*=.8;m.ky*=.8;
  if(--m.life<=0||m.hp<=0){m.hp=0;addFx('fx_shadow',m.x,m.y-12);return}
  if(mode!=='play')return;
  const f=m.foe?.hp>0&&m.st!=='walk'?m.foe:nearest(m,foes(m.team));m.foe=f;if(!f){m.go=false;walls(m);return}const d=dist(m,f)-f.r,a=Math.atan2(f.y-m.y,f.x-m.x),D=m.d,o={push:1.6,stun:0,by:F[m.own],gain:1,ult:1};
  if(m.st==='walk'){
    m.dir=dirOf(f.x-m.x,f.y-m.y);const s=D.spd*(m.k==='mage'&&d<70?-.8:1);m.go=d>D.reach*.8||s<0;if(m.go){m.x+=Math.cos(a)*s;m.y+=Math.sin(a)*s*.86}
    if(m.t<=0&&d<D.reach){m.st='wind';m.t=m.max0=D.wind;m.ax=f.x;m.ay=f.y}
  }else if(m.st==='wind'){
    if(m.t<=0){m.st='hit';m.t=14;
      if(m.k==='goblin'){if(d<D.reach+9)hit(f,D.dmg,m.x,m.y,o)}
      else if(m.k==='wolf'){const b=Math.atan2(m.ay-m.y,m.ax-m.x);m.kx=Math.cos(b)*8.5;m.ky=Math.sin(b)*7.5;m.t=20;m.bit=false}
      else shots.push(makeShot('bolt',m.own,m.x,m.y-4,Math.cos(a)*1.9,Math.sin(a)*1.7,0))}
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
  for(const s of shots)if(s.str&&s.team!==f.i&&dist(s,f)<74){if(s.k!=='ball')seen(s,L.dodge);else if(!A.seen.has(s)){if(tick-(A.balls??-99)>50){A.balls=tick;seen(s,L.dodge)}else A.seen.set(s,1)}}      // one look for the whole volley
    else if(s.M.fall&&s.team!==f.i&&!A.seen.has(s)){A.seen.set(s,1);if(R()<L.dodge+.25){A.run=s;A.runAt=tick+L.react*1.5}}
  if(o.st==='cast'&&o.act==='nova'&&o.h.kit==='sword'&&d<MOVES.nova.radius+16&&!A.nv){A.nv=o.actId;if(R()<L.dodge+.1){A.at=tick+L.react;A.from=o}}if(o.st!=='cast')A.nv=0;
  if(o.st==='atk'&&o.h.kit==='sword'&&(o.act==='atk'&&d<46||o.act==='stun'&&d<58)&&A.sw!==o.actId){A.sw=o.actId;if(R()<L.dodge*(o.act==='stun'?.8:.45)){A.at=tick+Math.min(L.react,5);A.from=o}}
  if(A.at&&tick>=A.at){A.at=0;const s=A.from,b=s===o?ang+Math.PI+(R()-.5)*1.4:Math.atan2(s.vy,s.vx)+(A.side*Math.PI/2);
    if(s!==o&&d<200&&R()<.35&&dist(s,f)<48){v.atk=1;return}v.x=Math.cos(b);v.y=Math.sin(b);v.dash=1;return}
  if(A.run){const s=A.run,q=dist(s,f);if(!shots.includes(s)||q>s.M.radius+12)A.run=null;else if(tick>=A.runAt){const b=q<3?ang+Math.PI/2:Math.atan2(f.y-s.y,f.x-s.x);v.x=Math.cos(b);v.y=Math.sin(b);if(s.M.fall-s.t<12&&!(f.cd.dash>0))v.dash=1;return}}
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
  fx=fx.filter(f=>++f.t<(f.ghost?14:FX[f.k].n*FX[f.k].t));stepFeel();if(shake>0)shake--;
  if(net?.guest){guestTick();return}
  if(net&&mode!=='play')for(const g of net.gs)g.ack=g.maxG;
  if(D&&['next','won','lost'].includes(mode)&&runBetween())return;
  if(D&&mode==='intro'){phaseT++;if(phaseT>=(DUNGEONS[D.k].rooms[D.room].waves?54:100))mode='play';else{for(const m of mobs)m.anim++;hud();return}}
  if(mode==='intro'){phaseT++;if(phaseT===74){say('Fight!','',44);snd('bell')}if(phaseT>=84)mode='play';return}
  if(mode==='done'){for(const f of F)f.t++;return}
  if(mode==='ko'){phaseT++;if(phaseT<50&&tick%3)return;if(phaseT>=70&&winner>=0&&F[winner].st!=='win'){const w=F[winner];w.st='win';w.dir=0;w.t=0;addFx('fx_victory',w.x,w.y-32);snd('win')}if(phaseT>=190){after();return}}
  if(mode==='play'&&net)hostTick();
  else{if(stop>0){stop--;return}if(mode==='play'){read(0);if(!D){twoP()?read(1):think(F[1],LEVELS[O.mode]);clock--}}sim()}
  if(D&&mode==='play')runFlow();
  if(!D&&mode==='play'&&clock<=0)endRound(F[0].hp===F[1].hp?-1:F[0].hp>F[1].hp?0:1);
  hud();
}
function sim(){                                            // one tick of fighting; must give the same result on both devices
  simT++;const order=simT&1?F:[...F].reverse();                 // no side gets to act first every time
  for(const f of order){if(f.off)continue;if(mode!=='play'&&f.st!=='down'){f.in={};if(f.st==='win'){f.t++;f.lag+=(f.hp-f.lag)*.05;continue}}stepFighter(f)}
  const now=order.filter(f=>f.lands);for(const f of now)f.lands=false;for(const f of now)land(f);
  for(let i=0;i<F.length;i++)for(let j=i+1;j<F.length;j++){const a=F[i],b=F[j],dx=a.x-b.x,dy=a.y-b.y,e=Math.hypot(dx,dy)||.1;if(e<13&&a.st!=='hop'&&b.st!=='hop'&&a.st!=='dash'&&b.st!=='dash'&&a.hp>0&&b.hp>0){const p=(13-e)/2;a.x+=dx/e*p;b.x-=dx/e*p;a.y+=dy/e*p;b.y-=dy/e*p;walls(a);walls(b)}}
  if(D){roomTricks();const all=zones;zones=[];const stay=all.filter(stepZone);zones=stay.concat(zones)}
  for(const m of[...mobs])stepMob(m);mobs=mobs.filter(m=>m.hp>0);
  shots=shots.filter(s=>{
    s.t++;if(s.dead)return false;
    if(s.k==='lance')return lance(s);if(s.k==='trap')return trap(s);if(s.k==='web')return web(s);
    if(s.k==='ball'){if(s.t<0)return true;const o=rival(s.by);if(!s.t){const a=Math.atan2(o.y-s.y,o.x-s.x);s.vx=Math.cos(a)*s.M.speed;s.vy=Math.sin(a)*s.M.speed;s.dir=dirOf(s.vx,s.vy);snd('fire')}let d=Math.atan2(o.y-s.y,o.x-s.x)-Math.atan2(s.vy,s.vx);d=Math.atan2(Math.sin(d),Math.cos(d));d=clamp(d,-s.M.turn,s.M.turn);const c=Math.cos(d),n=Math.sin(d);[s.vx,s.vy]=[s.vx*c-s.vy*n,s.vx*n+s.vy*c]}
    s.x+=s.vx;s.y+=s.vy;
    if(s.k!=='ball')for(const q of shots)if(q!==s&&q.k!=='ball'&&q.str&&q.team!==s.team&&!q.dead&&dist(s,q)<s.r+q.r-4){                                  // fireballs pass other shots, or five of them would be a shield
      if(q.str<=s.str)q.dead=true;if(q.str<s.str){addFx('fx_hit',q.x,q.y-6,{s:.5});snd('clash');continue}addFx('fx_hit',(s.x+q.x)/2,(s.y+q.y)/2-6,{s:.8});snd('clash');return false}
    if(D)for(const o of mobs)if(o.d.shield&&s.team===0&&s.str<3&&s.k!=='cage'&&s.k!=='shock'&&o.st==='walk'&&o.dizzy<=0&&dist(s,o)<s.r+o.r+3&&(DIRV[o.dir][0]*s.vx+DIRV[o.dir][1]*s.vy)<-1){addFx('fx_hit',s.x,s.y-6,{s:.5});snd('clash');return false}      // a knight's shield
    for(const o of foes(s.team))if(!s.seen.has(o.id)&&dist(s,{x:o.x,y:o.y-(s.k==='bolt'?4:0)})<s.r+o.r&&hit(o,s.dmg,s.x-s.vx*3,s.y-s.vy*3,{by:s.by,gain:s.M.gain,ult:s.k==='bolt'?1:0,...IMPACT[s.k]?.(s.M)})){s.seen.add(o.id);if(!o.shadow)return false}
    if(s.k==='ball'&&s.t<8)return true;                      // may start inside a wall when the mage stands next to it
    if(props.some(p=>p.r>8&&Math.hypot(p.x-s.x,(p.y-s.y)*1.3)<12)){addFx('fx_hit',s.x,s.y-4,{s:.5});return false}
    if(wallDist(s.x,s.y)<1){addFx('fx_hit',s.x,s.y-4,{s:.4});return false}
    return s.t<s.life&&s.x>4&&s.x<RW-4&&s.y>(D?6:40)&&s.y<RH-2;
  });
}
const IMPACT={ember:()=>({push:1.6,stun:7}),star:()=>({push:1.6,stun:7}),spit:()=>({push:1.6,stun:7}),wave:()=>({push:4,stun:16}),bolt:()=>({push:1.4,stun:0}),fire:()=>({push:.5,stun:0}),fire2:()=>({push:3,stun:10}),ball:M=>({push:1,stun:0,slow:M.slow}),cage:M=>({push:1,stuck:M.stuck}),arrow:()=>({push:.6,stun:0}),arrow3:()=>({push:3,stun:9}),fan:()=>({push:1.6,stun:6}),shock:M=>({push:1,stuck:M.stuck})};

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
  return f.st==='down'?A.down[0]:f.st==='hurt'?A.hurt[0]:f.st==='dash'?A.dash[0]:f.st==='win'?A.win[0]+(calm?0:(f.t>>4)&1):f.st==='atk'?(f.act==='atk'&&f.combo===1?A.atk2[0]:f.act==='atk'&&f.combo===2&&f.h.kit==='sword'?A.atk3[0]:A.atk[0])+f.fr:f.st==='cast'?A.cast[0]+f.fr:f.st==='run'?A.run[0]+(tick/5|0)%6:A.idle[0]+(calm?0:(tick>>5)&1);
}
function stars(X,Y,r){for(let i=0;i<4;i++){const a=tick*(calm?0:.13)+i*Math.PI/2,x=Math.round(X+Math.cos(a)*r),y=Math.round(Y+Math.sin(a)*r*.29);cx.fillStyle='#17111f';cx.fillRect(x-4,y-2,9,5);cx.fillRect(x-2,y-4,5,9);cx.fillStyle='#ffdf7a';cx.fillRect(x-3,y,7,1);cx.fillRect(x,y-3,1,7);cx.fillRect(x-1,y-1,3,3);cx.fillStyle='#fff';cx.fillRect(x,y,1,1)}}
/* where the camera wants to be: between the two duelists, or on your own hunter in a dungeon */
function camAt(){
  const me=F[meI()]||F[0];if(!me)return [RW/2-W/2,RH/2-H/2];let mx,my;
  if(D){const f=me.hp>0||me.st==='win'?me:living()[0]||me,w=shots.find(s=>s.k==='web'&&s.by===f)||f;      // your own full power pulls the view towards it, but you stay on the screen
    mx=clamp(f.x+clamp((w.x-f.x)*.7,40-W/2,W/2-40)-W/2,-24,RW+24-W);my=f.y+clamp((w.y-f.y)*.7,60-H/2,H/2-60)-14-H/2;return [RW+48<W?(RW-W)/2:mx,RH+40<H?(RH-H)/2:clamp(my,-20,RH+20-H)]}
  mx=(F[0].x+F[1].x)/2;my=(F[0].y+F[1].y)/2-10;return [RW<W?(RW-W)/2:clamp(twoP()?mx-W/2:clamp(mx-W/2,me.x-W+36,me.x-36),0,RW-W),RH<H?(RH-H)/2:clamp(my-H/2,0,RH-H)]
}
function draw(){const all=D?[...F,...mobs]:F;for(const f of all){f.x+=f.ox||0;f.y+=f.oy||0}paintScene();for(const f of all){f.x-=f.ox||0;f.y-=f.oy||0}}
function paintScene(){
  if(mode==='menu'){if(loaded&&tick%2===0&&editing<0)menuScene();if(tick%(editing<0?8:3)===0)portraits();return}
  if(!MAP||!F.length)return;
  const [tx,ty]=camAt();
  camX+=(tx-camX)*.12;camY+=(ty-camY)*.12;const X=Math.round(camX+(shake?Math.sin(shake*2.3)*shake*.3:0)),Y=Math.round(camY+(shake?Math.cos(shake*3.1)*shake*.25:0));
  cx.setTransform(1,0,0,1,0,0);cx.fillStyle='#0d0914';cx.fillRect(0,0,W,H);cx.translate(-X,-Y);drawMapUnder(cx,MAP,D?D.time:tick,X,Y,W,H,calm);const dim=drawDim(X,Y);if(D)drawZones();for(const s of shots)if(s.k==='web'){disc(s.x,s.y,s.M.radius+3,s.by.h.color,.16,.8);drawWeb(s,true)}
  for(const f of F)if(f.st==='cast'&&f.act==='nova'&&f.h.kit==='sword'&&!f.done){const p=f.t/MOVES.nova.wind;disc(f.x,f.y,MOVES.nova.radius+6,f.h.color,.2,.8);disc(f.x,f.y,(MOVES.nova.radius+6)*p,f.h.color,.32,.8)}
  for(const f of fx)if(!f.ghost&&FX[f.k].ground)effect(f.k,f.t/FX[f.k].t|0,0,f.x,f.y,f.s);
  for(const s of shots)if(s.k==='lance'){const p=Math.min(1,s.t/s.M.fall),r=s.M.radius+3;disc(s.x,s.y,r,s.by.h.color,.22,.8);disc(s.x,s.y,r*p,s.by.h.color,.34,.8)}
  for(const s of shots)if(s.k==='trap')effect(s.img,s.t<s.M.arm?0:1+(s.t/12&1),0,s.x,s.y);
  if(D){drawGate();for(const f of F)if(!f.off&&f.st==='down')drawDown(f)}
  for(const f of F)if(!gone(f)){disc(f.x,f.y,9,'#0d0914',.42);foot(f)}
  for(const o of[...props,...mobs,...F].sort((a,b)=>a.y-b.y)){
    if(o.h){
      if(gone(o))continue;const held=!D&&o.dizzy>0&&F[1-o.i].h.kit==='mage',up=o.st==='hop'?Math.round(Math.sin(Math.min(1,o.t/HOP)*Math.PI)*46):0;
      if(o.inv>0&&o.st!=='dash'&&o.st!=='hurt'&&o.st!=='down'&&tick%6<3)cx.globalAlpha=.45;
      sprite(o.h.id,pose(o),o.dir,o.x,o.y-up,o.flash>4?TINT[o.h.id+'_w']:held?TINT[o.h.id+'_h']:o.slow>0?TINT[o.h.id+(!D&&F[1-o.i].h.kit==='mage'?'_h':'_c')]:null);cx.globalAlpha=1;
      if(held)effect('fx_cell_'+F[1-o.i].h.id,o.dizzy>16?(calm?0:(tick/5|0)%3):Math.min(6,3+((16-o.dizzy)/4|0)),0,o.x,o.y-16);
      else if(o.dizzy>0)stars(o.x,o.y-37,14);
      if(o.power>=100&&!calm)for(let i=0;i<4;i++){const q=(tick*.03+i*.25)%1;cx.fillStyle='#ffdf7a';cx.fillRect(Math.round(o.x+Math.sin(i*2.4+tick*.05)*11),Math.round(o.y-q*40),1,3)}
    }else if(o.d?.wild)drawFoe(o);
    else if(o.shadow){
      const A=SHEETS[o.k];disc(o.x,o.y,o.r*1.15,F[o.own].h.color,.35);
      sprite(o.k,o.st==='wind'?A.atk[0]+(o.t<8?1:0):o.st==='hit'?A.atk[0]+(o.t>7?1:2):A.walk[0]+(o.go===false?0:(o.anim/7|0)%4),o.dir,o.x,o.y,TINT[o.k+(o.flash>2?'_w':'_'+F[o.own].h.id)]);
    }else{disc(o.x,o.y,o.r*1.3,'#0d0914',.42);cx.drawImage(dim>.25?shadeOf(o.k):IMG[o.k],Math.round(o.x)-32,Math.round(o.y)-45);if(o.k==='pillar'||o.k==='crystal')disc(o.x,o.y-(o.k==='pillar'?16:8),13,'#8ff7e0',.1,1)}
  }
  for(const f of fx){if(f.ghost){cx.globalAlpha=.5*(1-f.t/14);sprite(f.h,HUNTER_SHEET.dash[0],f.dir,f.x,f.y,TINT[f.h+'_g']);cx.globalAlpha=1}
    else if(!FX[f.k].ground)effect(f.k,f.t/FX[f.k].t|0,f.dir,f.on?f.on.x:f.x,f.on?f.on.y-12:f.y,f.s)}
  for(const s of shots){
    if(s.k==='trap'||s.k==='web')continue;
    const E=FX[s.img],p=s.t/s.M.fall,air=s.k==='lance',h=air?Math.max(0,1-p)*150:0;if(!air)disc(s.x,s.y+9,Math.min(9,s.r),'#0d0914',.35);
    if(s.k==='ball'&&s.t>0){const P=SWATCH.power[s.by.h.look[6]];for(let i=1;i<5;i++){const z=6-i;cx.fillStyle=P[i<3?4:5];cx.fillRect(Math.round(s.x-s.vx*i*2.4+Math.sin(s.t+i*2)*2)-(z>>1),Math.round(s.y-6-s.vy*i*2.4+Math.cos(s.t+i*3)*2)-(z>>1),z,z)}}
    effect(s.img,((s.t+60)/E.t|0)%E.n,s.dir,s.x+(air?h*.7+16*s.s:0),s.y-(air?h+22*s.s:6),s.s*(s.t<0?clamp((s.t+30)/14,.25,1):1));
    if(s.k==='shock')effect('fx_stun',1+(s.t/3&1),0,s.x+s.vx*3,s.y-6+s.vy*3,.34)}
  drawMapOver(cx,MAP,D?D.time:tick,X,Y,W,H,calm);if(D)drawBeams();
  drawWebs();drawNums();
  for(const f of F)if(f.hp>0&&mode!=='done'&&f.st!=='win'&&f.st!=='hop'){const x=Math.round(f.x),y=Math.round(f.y)-47;cx.fillStyle='#17111f';for(let j=0;j<5;j++)cx.fillRect(x-5+j,y-1+j,11-j*2,2);cx.fillStyle=f.h.color;for(let j=0;j<4;j++)cx.fillRect(x-3+j,y+j,7-j*2,1);if(!twoP()&&f.i===meI()&&(!D||F.length>1))digits('YOU',x+1,y-9,f.h.color,1)}
  if(D){for(const f of F)if(f.i!==meI()&&!f.off)pointTo(f,f.h.color,X,Y);if(D.open)pointTo({x:MAP.exit[0],y:MAP.exit[1]},'#c9fff0',X,Y);else if(mode==='play'){const w=wildOnes();if(w.length&&w.length<4)for(const m of w)pointTo(m,'#ff5a70',X,Y)}
    if(mode==='next'||mode==='intro'&&phaseT<16){cx.setTransform(1,0,0,1,0,0);cx.fillStyle='#0d0914';const p=mode==='next'?phaseT/24:1-phaseT/16,h=Math.ceil(H/2*clamp(p,0,1));cx.fillRect(0,0,W,h);cx.fillRect(0,H-h,W,h)}}
  else{const o=F[1-meI()],ex=Math.round(o.x)-X;if((ex<4||ex>W-4)&&o.hp>0){const r=ex>0,x=X+(r?W-9:5),y=Math.round(o.y)-20;cx.fillStyle=o.h.color;for(let j=0;j<7;j++)cx.fillRect(r?x+j-2:x+2-j,y-7+j,1,15-j*2)}}   // rival is off screen
  cx.setTransform(1,0,0,1,0,0);if(dark)cx.drawImage(dark,0,0);drawCut();drawCombo();
}

/* ---------- HUD ---------- */
function shout(a,b,t){
  const box=$('shout'),s=document.createElement('small'),ko=a==='K.O.';s.textContent=b;box.className=ko?'ko':'';box.replaceChildren();
  if(ko){const d=document.createElement('div'),e=document.createElement('b');d.className='band';e.textContent=a;d.append(e,s);box.append(d)}else box.append(a,s);shoutT=t;
}
const MOUSE='<svg viewBox="0 0 18 22" aria-label="Right click"><path d="M10 1h3v1h2v2h1v6h-6z" fill="#ffdf7a"/><path d="M5 1h8v1h2v2h1v14h-1v2h-2v1H5v-1H3v-2H2V4h1V2h2zM9 1v9M2 10h14" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
const LABEL={one:[MOUSE,'1','2','3','4','Space'],p1:['F','1','2','3','4','Space'],p2:['Enter','7','8','9','-','0']},IDS=['atk','wave','nova','raise','stun','dash'];
function bars(){for(const i of twoP()?[0,1]:[0])$('k'+i).innerHTML=IDS.map((s,n,_,m=CAST[twoP()?i:meI()].moves[s])=>`<button data-s="${s}" tabindex="-1" aria-label="${m.name}"><canvas width="48" height="48"></canvas><kbd>${LABEL[twoP()?i?'p2':'p1':'one'][n]}</kbd><span>${m.short}</span><i></i><b></b></button>`).join('');
  for(const i of[0,1]){if(i&&!twoP()){if(!D)face($('s1').querySelector('.face'),CAST[1].look);continue}const h=CAST[twoP()?i:meI()];for(const b of $('k'+i).children)icon(b.firstChild,b.dataset.s,h);face($('s'+i).querySelector('.face'),CAST[i].look)}
}
const gone=f=>f.st==='dash'&&!!f.h.moves.dash.far&&f.t<5;
const CROP={atk:[42,13,89,77],wave:[19,22,60,74],nova:[11,25,85,71],raise:[16,16,80,80],dash:[10,31,72,72],stun:[15,15,81,81]},WEBICON=[[18,30,78,62,3],[24,74,70,20,4],[20,52,76,40,2],[40,18,56,78,3]],MAGECROP={atk:[32,34,70,62],wave:[23,23,73,73],nova:[14,18,74,78],raise:[6,12,90,84],stun:[22,22,74,74],dash:[14,12,82,72]},BOWCROP={atk:[25,34,73,62],wave:[20,18,78,78],nova:[27,33,69,63],raise:[10,22,88,74],stun:[22,28,84,68],dash:[10,31,72,72]};   // left, top, right, bottom of each picture (fixed, so it also works from a folder)
function icon(c,s,h){                                      // skill pictures come from the real effects, in the hunter's colours
  const t=mk(96,96),x=t.getContext('2d'),mage=h.kit==='mage',bow=h.kit==='archer',fr=(k,n,row=0,y=0,z=96)=>x.drawImage(IMG[k==='fx_stun'?k:k+'_'+h.id],n*96,row*96,96,96,(96-z)/2,(96-z)/2+y,z,z),D=HUNTER_SHEET.dash[0]*64;
  if(mage){if(s==='dash'){x.globalAlpha=.5;x.drawImage(TINT[h.id+'_g'],128,D,64,64,2,14,64,64);x.globalAlpha=1;x.drawImage(IMG[h.id],128,D,64,64,28,14,64,64);x.fillStyle='#fff';for(const [a,b,r] of[[24,22,3],[74,62,3],[22,60,2],[76,24,2]])for(let j=-r;j<=r;j++)x.fillRect(a-r+Math.abs(j),b+j,2*(r-Math.abs(j))+1,1)}else if(s==='raise')flames([[26,84,13,46,.1],[70,84,13,50,.5],[48,86,20,72,.3]],SWATCH.power[h.look[6]],x);else fr(...{atk:['fx_fire',0,2],wave:['fx_ball',0],nova:['fx_lance',0],stun:['fx_cage',0]}[s])}
  else if(bow&&s!=='dash'){if(s==='wave'){fr('fx_arrow',0,3,-11);fr('fx_arrow',0,2);fr('fx_arrow',0,1,11)}else if(s==='stun'){fr('fx_arrow',0,2);x.drawImage(IMG.fx_stun,96,0,96,96,48,29,38,38)}else fr(...{atk:['fx_arrow',0,2],nova:['fx_trap',1],raise:['fx_dragon',0,2]}[s])}
  else if(s==='stun')fr('fx_stun',1);else if(s==='atk')fr('fx_slash',2,2);else if(s==='wave')fr('fx_wave',1,2);else if(s==='nova')fr('fx_nova',3,0);
  else if(s==='raise')for(const [a,b,c,d,w] of WEBICON)for(const [col,z] of[[h.color,w+2],['#fff',w]]){x.strokeStyle=col;x.lineWidth=z;x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke()}
  else for(const [n,a] of[[0,.35],[1,.65],[2,1]]){x.globalAlpha=a;x.drawImage(n<2?TINT[h.id+'_g']:IMG[h.id],128,D,64,64,n*13+2,16,64,64)}
  const [l,u,e,d]=(mage?MAGECROP:bow?BOWCROP:CROP)[s];
  const w=e-l,q=d-u,z=Math.min(48/w,48/q,2),o=c.getContext('2d');o.imageSmoothingEnabled=z<1;o.imageSmoothingQuality='high';o.clearRect(0,0,48,48);if(w>0)o.drawImage(t,l,u,w,q,Math.round(24-w*z/2),Math.round(24-q*z/2),w*z,q*z)
}
const powerOf=i=>{const p=SWATCH.power[O.looks[i][O.kit[i]][5]];return {color:p[1],bg:p[2]}};
function skins(){const r=document.documentElement.style,inMenu=mode==='menu',a=inMenu?powerOf(0):CAST[0],b=!inMenu?CAST[D?0:1]:inRun()?{color:'#9fe8d8',bg:['#123c44','#4a2420','#1f2458'][O.dungeon]}:O.mode==='online'?{color:'#9fe8d8',bg:'#1d3b46'}:powerOf(1);r.setProperty('--a',a.color);r.setProperty('--b',b.color);r.setProperty('--abg',a.bg);r.setProperty('--bbg',b.bg)}
let sec=-1;
function hud(){
  if(D)runHud();
  F.forEach((f,i)=>{if(!D){const e=$('s'+i),q=s=>e.querySelector(s);q('.hp').style.transform=`scaleX(${f.hp/RULES.hp})`;q('.lag').style.transform=`scaleX(${f.lag/RULES.hp})`;q('.pow i').style.transform=`scaleX(${f.power/100})`;q('.pow').classList.toggle('full',f.power>=100);
    const n=nameOf(i),w=f.wins+n;if(e.dataset.w!==w){e.dataset.w=w;q('.nm').textContent=n;q('.pips').innerHTML=Array.from({length:RULES.wins},(_,k)=>`<b class="${k<f.wins?'w':''}"></b>`).join('');e.setAttribute('aria-label',`${n}, ${f.wins} rounds won`)}}
    const bar=twoP()?i:i===meI()?0:-1;if(bar>=0)for(const b of $('k'+bar).children){const s=b.dataset.s,p=s==='raise'?1-f.power/100:f.cd[s]>0?f.cd[s]/f.cdm[s]:0;b.querySelector('i').style.transform=`scaleY(${p.toFixed(2)})`;const left=s!=='raise'&&f.cd[s]>40?String(Math.ceil(f.cd[s]/60)):'',num=b.lastChild;if(num.textContent!==left)num.textContent=left;if(s==='raise')b.classList.toggle('ready',f.power>=100)}});
  $('k0').classList.toggle('names',D?D.room===0&&D.time<200:mode==='intro'||mode==='play'&&round===1&&clock>RULES.seconds*60-150);      // on phones the skills show their names at the start
  const s=Math.max(0,Math.ceil(clock/60));if(s!==sec){sec=s;$('clock').textContent=s;$('clock').style.color=s<=10?'#ff7a6a':''}
}

/* ---------- lobby ---------- */
const SHEETOF=new Map(),sheetFor=l=>{const k=l.join();if(!SHEETOF.has(k)){if(SHEETOF.size>12)SHEETOF.clear();SHEETOF.set(k,paintBody(l))}return SHEETOF.get(k)};
let seats=[];                                              // friends and free places: {c: canvas, look, flip}
/* a player, or a free place with a plus, on a round stone lit in their own colour */
function drawSeat(c,sheet,colour,dir=0,flip=false){
  const x=c.getContext('2d'),row=(y,rx,ry,h,f)=>{x.fillStyle=f;for(let j=-ry;j<=ry;j++){const w=Math.round(rx*Math.sqrt(1-(j/(ry+.5))**2));x.fillRect(22-w,y+j,w*2,h)}};x.clearRect(0,0,44,48);
  row(37,20,6,5,'#17111f');row(37,19,5,4,sheet?'#2c2238':'#1f182a');row(37,19,5,1,colour);row(37,17,4,1,sheet?'#5a4c70':'#2f263d');
  if(!sheet){x.fillStyle='#17111f';x.fillRect(18,14,8,18);x.fillRect(13,19,18,8);x.fillStyle=colour;x.fillRect(20,16,4,14);x.fillRect(15,21,14,4);return}
  x.save();if(flip){x.translate(44,0);x.scale(-1,1)}x.drawImage(sheet,dir*64,(calm?0:(tick>>5)&1)*64+8,64,48,-10,0,64,48);x.restore();
}
function portraits(){
  if(!loaded)return;if(editing>=0){drawPreview();return}const duel=!inRun();
  drawSeat($('p0'),hero(0),powerOf(0).color,duel?1:0);if(!$('foe').hidden)drawSeat($('p1'),hero(1),powerOf(1).color,1,true);
  for(const s of seats)drawSeat(s.c,s.look&&sheetFor(s.look),s.look?SWATCH.power[s.look[6]][1]:s.off?'#6d5f80':'#ffdf7a',duel&&s.look?1:0,duel);
}
/* the chosen place, live behind the lobby; the view drifts slowly from side to side */
function menuScene(){
  if(!MAP)return;const t=calm?0:tick,X=Math.round((MAP.w-W)/2+Math.sin(t*.0025)*Math.min(70,MAP.w*.12)),Y=Math.round((MAP.h-H)/2);
  cx.setTransform(1,0,0,1,0,0);cx.fillStyle='#0d0914';cx.fillRect(0,0,W,H);cx.translate(-X,-Y);drawMapUnder(cx,MAP,t,X,Y,W,H,calm);
  for(const p of[...MAP.props].sort((a,b)=>a.y-b.y))cx.drawImage(IMG[p.k],Math.round(p.x)-32,Math.round(p.y)-45);
  drawMapOver(cx,MAP,t,X,Y,W,H,calm);cx.setTransform(1,0,0,1,0,0);
}
function menu(){
  mode='menu';F=[];$('k0').style.removeProperty('--cbg');shoutT=0;$('shout').innerHTML=$('shout').className='';for(const n of['hud','tools','k0','k1','pop'])$(n).hidden=true;$('menu').hidden=false;document.body.classList.remove('run','two');skins();
  D=null;zones=[];document.body.classList.remove('dun');$('dun').hidden=true;const run=inRun(),online=O.mode==='online'||run,cpu=!!LEVELS[O.mode],at=run?DUNGEONS[O.dungeon]:ARENAS[O.arena];if(cpu)O.level=O.mode;
  $('menu').className=[run?'dungeon':'duel',online?'online':'versus'].join(' ');$('lvBox').hidden=!cpu&&!run;$('mid').hidden=run;$('foe').hidden=$('c1').hidden=$('n0').hidden=online;$('lobby').hidden=$('lobbyMsg').hidden=$('nick').hidden=!online;$('invBtn').hidden=!run;if(!online){seats=[];$('people').replaceChildren()}
  $('mapName').textContent=at.name;$('mapInfo').textContent=run?`4 rooms, then ${FOES[at.boss].name}`:'Duel, best of three rounds';if(loaded)useMap(run?at.rooms[0].map:at.id);
  for(const i of[0,1]){
    const who=twoP()?'Player '+(i+1):i?'Computer':'You',kit=KITS[O.kit[i]].name;$('n'+i).textContent=who;$('r'+i).textContent=kit;$('p'+i).parentNode.style.setProperty('--sc',powerOf(i).color);
    $('c'+i).innerHTML=KITS.map((q,n)=>`<button data-n="${n}" aria-label="${q.name}" title="${q.name}" aria-pressed="${n===O.kit[i]}"><canvas width="26" height="26"></canvas></button>`).join('')+'<button class="look" data-e="1">Edit look</button>';
    if(loaded)$('c'+i).querySelectorAll('canvas').forEach((c,n)=>face(c,[n,...O.looks[i][n]]));
  }
  const touchOnly=matchMedia('(hover:none)').matches;if(touchOnly&&twoP())O.mode='dungeon';
  const seg=(id,l,on)=>$(id).innerHTML=l.map(([k,n])=>`<button data-m="${k}" aria-pressed="${k===on}">${n}</button>`).join('');
  seg('modes',[['dungeon','Dungeon'],['online','Duel <i>a </i>friend'],['cpu','Duel <i>computer</i><b>CPU</b>'],...(touchOnly?[]:[['two','Same keyboard']])],cpu?'cpu':O.mode);seg('levels',Object.entries(LEVELS).map(([k,l])=>[k,l.name]),run?O.level:O.mode);
  const places=run?DUNGEONS:ARENAS,done=i=>run&&O.best?.[DUNGEONS[i].id+'-'+O.level];$('arenas').innerHTML=places.map((a,i)=>`<button data-a="${i}" aria-pressed="${i===(run?O.dungeon:O.arena)}"><canvas width="192" height="78"></canvas><div>${run?`<i>${a.name}</i><b>${a.short}</b><small class="${done(i)?'won':''}">${done(i)?'Best '+timeText(done(i)):'Not cleared'}</small>`:a.name}</div></button>`).join('');
  if(loaded)[...$('arenas').querySelectorAll('canvas')].forEach((c,i)=>{const id=run?DUNGEONS[i].rooms[0].map:ARENAS[i].id;if(!THUMB[id])mapThumb(id,THUMB[id]=mk(192,78));c.getContext('2d').drawImage(THUMB[id],0,0)});
  $('fight').className='main';if(loaded)$('fight').disabled=false;$('fight').textContent=loaded?run?'Enter dungeon':online?P2P?'Invite a friend':'Copy game link':'Fight':'Loading…';if(online){showInLobby();lobby(true)}else if(card)showInLobby();
  $('keys').innerHTML=(twoP()?[['<b>Player 1</b>',''],['WASD','Move'],['F','Attack, or right click'],['1 2 3 4','Skills'],['Space','Dash'],['<b>Player 2</b>',''],['Arrows','Move'],['Enter','Attack'],['7 8 9 -','Skills'],['0','Dash']]:[['WASD','Move'],['Right click','Attack'],['Space',KITS[O.kit[0]].moves.dash.short],...['wave','nova','raise','stun'].map((s,n)=>[n+1,KITS[O.kit[0]].moves[s].short+(s==='raise'?', at full power':'')]),[online&&!run?'Esc':'P',online&&!run?'Leave':'Pause']]).map(([k,t])=>`<span>${t?`<kbd>${k}</kbd>${t}`:k}</span>`).join('');
  portraits();
}

/* ---------- controls ---------- */
const MOVE1={KeyA:'l',KeyD:'r',KeyW:'u',KeyS:'d'},ARROWS={ArrowLeft:'l',ArrowRight:'r',ArrowUp:'u',ArrowDown:'d'};
const ONE={...MOVE1,Space:'dash',Digit1:'wave',Digit2:'nova',Digit3:'raise',Digit4:'stun'},P1={...ONE,KeyF:'atk'},P2={...ARROWS,Enter:'atk',NumpadEnter:'atk',Digit7:'wave',Digit8:'nova',Digit9:'raise',Minus:'stun',Digit0:'dash'};
const bind=c=>twoP()?P1[c]?[0,P1[c]]:P2[c]?[1,P2[c]]:null:ONE[c]?[0,ONE[c]]:null;
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||mode==='menu')return;if(net&&e.code==='Escape'&&!$('pop').hidden&&mode!=='done'){$('pop').hidden=true;return}
  if((e.code==='Escape'||e.code==='KeyP')&&!e.repeat){mode==='pause'?resume():pause();return}
  const b=bind(e.code);if(b&&['play','intro','ko','next'].includes(mode)){if(canHover.matches)setTouch(false);if(!e.repeat)keys[b[0]][b[1]]=1;e.preventDefault()}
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
for(const i of[0,1])pick('c'+i,(n,k)=>{if(k==='e')editLook(i);else O.kit[i]=+n});pick('modes',m=>O.mode=m==='cpu'?O.level||'normal':m);pick('levels',m=>{O.level=m;if(!inRun())O.mode=m});pick('arenas',a=>{if(inRun())O.dungeon=+a;else O.arena=+a});
$('nick').value=O.nick;$('nick').oninput=()=>{O.nick=cleanName($('nick').value);store();showInLobby()};
$('invBtn').onclick=()=>{wake();SFX.pick();invite()};
$('fight').onclick=()=>{if(inRun()){wake();enterDungeon();return}if(O.mode!=='online')return match();wake();if(friendAct){SFX.pick();friendAct()}else invite()};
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
  d=d||{};if(!ARENAS[O.arena]||(!LEVELS[O.mode]&&!twoP()&&O.mode!=='online'&&!inRun()))O={mode:'dungeon',arena:0,mute:!!O.mute,nick:cleanName(O.nick)};
  if(!DUNGEONS[O.dungeon])O.dungeon=0;if(!LEVELS[O.level])O.level='normal';if(!O.best||typeof O.best!=='object')O.best={};
  if(O.me!==undefined){                                    // settings from the version with four sword hunters: keep the look that was picked
    O.kit=[0,0];O.looks=freshLooks();[O.me,O.foe].forEach((h,i)=>{if(h===4)O.kit[i]=1;else if(KITS[0].looks[h])O.looks[i][0]=KITS[0].looks[h].slice(1)});delete O.me;delete O.foe}
  for(const l of O.looks||[])if(l?.[1]?.join?.()==='0,0,0,4,6,1')l[1]=KITS[1].looks[0].slice(1);      // the mage used to be made of ice; a look nobody changed follows the new one
  O.kit=[0,1].map(i=>KITS[O.kit?.[i]]?O.kit[i]:0);const f=freshLooks();O.looks=f.map((q,i)=>q.map((l,k)=>Array.isArray(O.looks?.[i]?.[k])?cleanLook([k,...O.looks[i][k]]).slice(1):l));
  muteText();menu();
  Promise.all([loadArt(),...[...Object.keys(SHEETS),...Object.keys(FX)].map(n=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>{IMG[n]=i;ok()};i.onerror=()=>no(n);i.src='sprites/'+n+'.png'}))]).then(()=>{
    loaded=true;
    for(const k of KINDS){TINT[k+'_w']=tint(IMG[k],'#ffffff',.85);TINT[k+'_c']=tint(IMG[k],'#8fdcff',.42);TINT[k+'_h']=tint(IMG[k],'#ff8a3c',.42);if(FOES[k])TINT[k+'_r']=tint(IMG[k],'#ff5a4a',.4)}
    TINT.gate_off=tint(IMG.gate,'#17111f',.6);
    $('fight').disabled=false;menu();goOnline();new ResizeObserver(resize).observe($('stage'));resize();
    if(d.on&&d.wins?.length===2&&O.mode!=='online'&&!inRun()){match();round=d.round;F.forEach((f,i)=>f.wins=d.wins[i]);newRound();pause()}
    requestAnimationFrame(t=>{last=t;loop(t)});
  }).catch(n=>{$('fight').textContent='Could not load, refresh';console.error('image failed: '+n)});
}
hot?.ready?hot.ready(start):start(hot?.data);
