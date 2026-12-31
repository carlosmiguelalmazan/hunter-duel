/* ===== PLAYING TOGETHER: duels and dungeon parties =====
   Everybody has the page open. In a duel the challenger's page is the host, in a dungeon the page of whoever started the
   run. The host runs the real fight and shares the state 20 to 30 times a second. The others send their inputs, predict
   their own moves so they feel instant, and correct themselves whenever the host's state arrives. Everything travels as
   "presence" in the page's room. Player 0 is always the host; net.me is your own number. */
const IDLIST=Object.keys(MOVES),NB=IDLIST.length,MASK=(1<<NB)-1,NEUTRAL=7<<NB|7<<NB+4,KINDLIST=Object.keys(SHOTS),VER=6,     // raise VER when both players need the same new version
 STATES=['idle','run','atk','cast','dash','hurt','down','win','hop'],MODES=['intro','play','ko','done','next','won','lost'],KINDS=[...Object.keys(SHADOWS),...Object.keys(FOES)],MOBST=['walk','wind','hit','born','hop'];
const R2=v=>Math.round(v*100)/100,N=v=>Number.isFinite(+v)?+v:0,oneOf=(l,i,d=0)=>l[i]??l[d];
let room=null,roomState='loading',net=null,replaying=false,card=null,lobbyKey='',dashHeld=0;
const cleanName=s=>String(s??'').replace(/[^\p{L}\p{N} _.\-]/gu,'').trim().slice(0,12);
const myName=()=>cleanName(O.nick)||KITS[O.kit[0]].name;
const myPeer=()=>room?.peers().find(p=>p.sameTab)?.peer||null;

/* ---------- effects and sounds: played here, and logged so the other player sees them too ---------- */
function ev(e,owner=-1){
  if(replaying)return;
  if(net?.guest){if(owner===net.me)playEv(e);return}             // the guest only predicts its own moves
  playEv(e);if(net){net.log.push([++net.eid,owner,...e]);if(net.log.length>(D?44:14))net.log.shift()}
}
function playEv(e){
  const [k,a,b,c,d,s,on]=e;
  if(k==='f'){if(FX[a])fx.push({k:a,x:N(b),y:N(c),t:0,dir:N(d),s:N(s)||1,on:F[on]||null})}
  else if(k==='n')showNum(e);
  else if(k==='u')startCut(N(a));
  else if(k==='b')burstWeb(N(a),N(b),N(c));
  else if(k==='a')SFX[a]&&Object.hasOwn(SFX,a)&&SFX[a]();
  else if(k==='k'){if(!calm)shake=Math.max(shake,Math.min(20,N(a)))}
  else if(k==='s')shout(String(a).slice(0,30),String(b).slice(0,60),N(c));
}
const snd=(n,o=-1)=>ev(['a',n],o),say=(a,b,t)=>ev(['s',a,b,t]),quake=(n,o=-1)=>ev(['k',n],o);
const addFx=(k,x,y,o={},owner=-1)=>ev(['f',k,R2(x),R2(y),o.dir||0,o.s||1,o.on?o.on.i:-1],owner);
/* a number over a head: kind = n normal, c critical or heavy, h healing; who = the hunter it is about, by = the hunter who did it, ult = 1 for full power */
const num=(x,y,v,kind='n',who=-1,by=-1,ult=0)=>ev(['n',R2(x),R2(y),v,kind,who,by,ult]);

/* ---------- inputs as one small number per tick ---------- */
function encode(){
  const k=keys[0];let x=(k.r?1:0)-(k.l?1:0),y=(k.d?1:0)-(k.u?1:0);if(stick.x||stick.y){x=stick.x;y=stick.y}
  const n=Math.max(1,Math.hypot(x,y));dashHeld=k.dash?dashHeld+1:0;let b=0;
  IDLIST.forEach((s,i)=>{if(k[s]&&!(s==='dash'&&dashHeld>12))b|=1<<i});
  return b|Math.round(x/n*7)+7<<NB|Math.round(y/n*7)+7<<NB+4;
}
function decode(f,e,extra){e=N(e)|0;const v=f.in;v.x=((e>>NB&15)-7)/7;v.y=((e>>NB+4&15)-7)/7;IDLIST.forEach((s,i)=>v[s]=(e|extra)>>i&1)}
function advance(inp){                                     // one tick of a live online fight, identical on every side
  if(stop>0){stop--;inp.forEach((v,i)=>net.carry[i]|=v&MASK);return}if(!D)clock--;
  F.forEach((f,i)=>decode(f,inp[i]??NEUTRAL,net.carry[i]));net.carry=F.map(()=>0);sim();
}

/* ---------- state of the fight, in and out ---------- */
const I=Math.round,R1=v=>Math.round(v*10)/10;
function pack(){
  const n=net,ids=new Map(mobs.map((m,i)=>[m,i+4]));F.forEach((f,i)=>ids.set(f,i));
  const s=[n.q,++n.seq,n.no,simT,MODES.indexOf(mode),phaseT,round,winner,clock,stop,n.carry,n.gs.map(g=>g.ack),uid,O.arena,hs,
    F.map(f=>[R2(f.x),R2(f.y),R2(f.vx),R2(f.vy),f.dir,STATES.indexOf(f.st),f.t,f.fr,Math.max(0,IDLIST.indexOf(f.act)),R2(f.hp),R2(f.power),f.inv,f.flash,f.stun,f.combo,f.comboT,IDLIST.map(k=>f.cd[k]||0),f.done?1:0,f.actId||0,f.wins,f.id,f.slow,f.dizzy,f.pad,f.rev||0,f.over?1:0,f.off?1:0]),
    mobs.map(m=>[KINDS.indexOf(m.k),R1(m.x),R1(m.y),m.own,R1(m.hp),m.dir,MOBST.indexOf(m.st),m.t,m.life,R1(m.kx),R1(m.ky),m.max0,R2(m.ax||0),R2(m.ay||0),m.bit?1:0,m.d.wild?-1:ids.get(m.foe)??-1,m.go===false?0:1,m.anim,m.id,...(m.d.wild?[m.dizzy,m.slow,m.act,m.n,m.wx,m.wy,m.flash]:[])]),
    shots.map(s=>[KINDLIST.indexOf(s.k),R1(s.x),R1(s.y),R2(s.vx),R2(s.vy),s.dir,s.t,s.own,[...s.seen],...(s.own<0?[s.dmg]:[])]),n.hq,n.last,n.log,n.names,
    D?[D.k,D.lv,D.n,D.room,D.wave,D.open,D.gate,D.lives,D.kills,D.time,D.wait,D.won]:0,zones.map(z=>[ZK.indexOf(z.k),I(z.x),I(z.y),I(z.r),R2(z.a),z.t,z.w,z.dmg,z.spin,z.own,I(z.sx),I(z.sy)])];
  const max=D?9000:3600;while(s[20].length&&JSON.stringify(s).length>max)s[20]=s[20].slice(4);
  return s;
}
function unpack(s){
  const n=net,[, ,no,st,md,ph,rd,wn,ck,sp,ca,ack,ud,ar,h,fs,ms,ss,hq,la,log,names,dn,zs]=s,fresh=!F.length||no!==n.no,room0=D?D.room:-1;
  if(Array.isArray(dn)&&DUNGEONS[dn[0]]){const v=dn.map(N);D={k:v[0],lv:clamp(v[1]|0,0,DLV.length-1),n:clamp(v[2]|0,1,4),room:clamp(v[3]|0,0,4),wave:v[4],open:v[5],gate:v[6],lives:v[7],kills:v[8],time:v[9],wait:v[10],won:v[11]}}else{D=null;zones=[]}
  const moved=D&&(fresh||D.room!==room0),newR=fresh||moved||!D&&(rd!==round||(mode!=='intro'&&MODES[md]==='intro'));
  if(fresh){n.no=no;O.arenaNet=ARENAS[ar]?ar:0;hs=h.slice(0,4).map(cleanLook);cast(hs);n.names=hs.map((_,i)=>cleanName(names[i]));if(!D)buildArena();F=hs.map((_,i)=>fighter(i))}
  if(moved)loadMap(DUNGEONS[D.k].rooms[D.room].map);
  if(newR){fx=[];clearFeel();for(const f of F)f.lag=RULES.hp}
  simT=N(st);phaseT=N(ph);round=N(rd);winner=N(wn);clock=N(ck);stop=N(sp);n.carry=F.map((_,i)=>N(ca[i]));n.ack=N(ack[n.me-1]);uid=N(ud);n.hq=hq.slice(0,8).map(N);n.last=F.map((_,i)=>N(la[i]??NEUTRAL));n.steps=0;
  fs.forEach((a,i)=>{const f=F[i];if(!f)return;const [x,y,vx,vy,dir,sti,t,fr,act,hp,pw,inv,fl,stn,co,cT,cd,done,actId,wins,id,slow,dizzy,pad,rev,over,off]=a;
    Object.assign(f,{x:N(x),y:N(y),vx:N(vx),vy:N(vy),dir:N(dir)&7,st:oneOf(STATES,sti),t:N(t),fr:clamp(N(fr)|0,0,4),act:oneOf(IDLIST,act),hp:clamp(N(hp),0,RULES.hp),power:clamp(N(pw),0,100),inv:N(inv),flash:N(fl),stun:N(stn),combo:clamp(N(co)|0,0,2),comboT:N(cT),done:!!done,lands:false,actId:N(actId),wins:N(wins),id:N(id),slow:N(slow),dizzy:N(dizzy),team:D?0:i,pad:N(pad),rev:N(rev),over:!!over,off:!!off});
    IDLIST.forEach((k,j)=>{f.cd[k]=N(cd[j]);f.cdm[k]=f.h.moves[k].cd||0})});
  if(fresh){openArena();jumpCam()}else if(moved)jumpCam();
  mobs=ms.slice(0,24).map(a=>{const k=oneOf(KINDS,a[0]),d=SHADOWS[k]||FOES[k],own=F[a[3]]?a[3]:-1,wild=!!d.wild,max=wild?D?lifeOf(k):1:d.hp;return {shadow:true,k,d,own,team:wild?1:F[own]?F[own].team:0,x:N(a[1]),y:N(a[2]),hp:N(a[4]),max,r:d.r,dir:N(a[5])&7,st:oneOf(MOBST,a[6]),t:N(a[7]),life:N(a[8]),kx:N(a[9]),ky:N(a[10]),max0:N(a[11])||1,ax:N(a[12]),ay:N(a[13]),bit:!!a[14],foeI:N(a[15]),go:!!a[16],anim:N(a[17]),id:N(a[18]),dizzy:N(a[19]),slow:N(a[20]),act:clamp(N(a[21])|0,0,(d.moves?.length||20)-1),n:N(a[22]),wx:N(a[23]),wy:N(a[24]),flash:N(a[25])}}).filter(m=>m.d.wild?D:m.own>=0);
  for(const m of mobs)m.foe=m.foeI<0?null:m.foeI<4?F[m.foeI]||null:mobs[m.foeI-4]||null;
  shots=ss.slice(0,70).filter(a=>F[a[7]]||SHOTS[KINDLIST[a[0]]]?.img).map(a=>{const k=oneOf(KINDLIST,a[0]),q=makeShot(k,SHOTS[k].img?-1:N(a[7]),N(a[1]),N(a[2]),N(a[3]),N(a[4]),N(a[5])&7,N(a[6]),a[8]);if(a[9])q.dmg=N(a[9]);return q});
  zones=D&&Array.isArray(zs)?zs.slice(0,50).map(a=>({k:oneOf(ZK,a[0]),x:N(a[1]),y:N(a[2]),r:N(a[3]),a:N(a[4]),t:N(a[5]),w:N(a[6]),dmg:N(a[7]),spin:N(a[8]),own:N(a[9]),sx:N(a[10]),sy:N(a[11])})):[];
  const was=mode;mode=oneOf(MODES,md);
  for(const e of log)if(e[0]>n.eid){n.eid=e[0];if(e[1]!==n.me)playEv(e.slice(2))}
  if(mode==='done'&&was!=='done')D?runResult():finished();else if(was==='done'&&mode!=='done')$('pop').hidden=true;
}

/* ---------- each tick ---------- */
const presenceOf=id=>room.peers().find(q=>q.peer===id)?.presence;
function netTick(){                                        // returns false while the fight has to wait
  const n=net,now=performance.now();
  if(n.guest){
    const p=presenceOf(n.peer),d=p?.d;
    if(p&&d&&d.q!==n.q){endNet(n.friend+(n.run?' ended the run':' left the duel'));return false}
    if(!p){n.gone??=now;if(now-n.gone>(n.run?3000:6000)){endNet(n.friend+' disconnected');return false}}else n.gone=null;
    try{
      const s=p?.s;
      if(Array.isArray(s)&&s[0]===n.q&&s[1]>n.seq){
        n.seq=s[1];n.heard=now;const old=F.map(f=>[f.x+(f.ox||0),f.y+(f.oy||0)]),r=round,m=D?.room,k=n.no,ms=new Map(mobs.map(q=>[q.id,[q.x+(q.ox||0),q.y+(q.oy||0)]]));unpack(s);
        if(mode==='play'&&n.g-n.ack<45){replaying=true;for(let g=n.ack+1;g<=n.g;g++)advance(others(n.hist[g&63]??NEUTRAL));replaying=false}
        const same=r===round&&m===D?.room&&k===n.no,ease=(f,o)=>{if(o&&same){f.ox=o[0]-f.x;f.oy=o[1]-f.y;if(Math.hypot(f.ox,f.oy)>48)f.ox=f.oy=0}else f.ox=f.oy=0};
        F.forEach((f,i)=>ease(f,old[i]));if(D)for(const q of mobs)ease(q,ms.get(q.id));
      }
    }catch(e){replaying=false;console.warn('bad packet',e)}
    const quiet=now-n.heard;if(quiet>15000){endNet('Lost the connection to '+n.friend);return false}
    return waitFor(quiet>1200);
  }
  let quiet=0;
  n.gs.forEach((g,j)=>{
    if(g.left)return;const p=presenceOf(g.peer),d=p?.d,here=d&&d.q===n.q;if(here)g.seen=true;
    const gone=p?0:now-(g.gone??=now);if(p)g.gone=null;
    if(p&&d&&!here&&(g.seen||!n.run)||gone>(n.run?2000:6000)||now-g.heard>15000){
      if(!n.run){endNet(g.name+(p?' left the duel':' disconnected'));return}
      g.left=true;const f=F[j+1];if(f){f.off=true;f.hp=0;f.st='down'}say(g.name+' left','',70);return;
    }
    try{const i=p?.i;if(Array.isArray(i)&&i[0]===n.q&&i[1]>g.maxG){g.heard=now;const t=N(i[1]),h=i[2];for(let k=0;k<h.length&&k<24;k++)g.in[(t-k)&63]=N(h[k]);if(!g.maxG)g.ack=t-1;g.maxG=t}}catch(e){console.warn('bad packet',e)}
    quiet=Math.max(quiet,now-g.heard);
  });
  if(!net)return false;
  if(n.run)return true;                                    // a party does not stand still for one slow connection
  if(mode==='done'&&n.gs[0].again!==undefined&&n.again&&presenceOf(n.gs[0].peer)?.r===n.no)match();
  return waitFor(quiet>1200);
}
function waitFor(on){const n=net;if(on){if(!n.wait||shoutT<10)shout('Hold on','Waiting for '+n.friend,60);n.wait=true;return false}if(n.wait){n.wait=false;$('shout').innerHTML=$('shout').className='';shoutT=0}return true}
/* what a guest assumes the others are pressing right now */
function others(mine){const n=net,l=[...n.last],v=n.steps<n.hq.length?n.hq[n.steps]:n.hq.length?n.hq[n.hq.length-1]:n.last[0];n.steps++;l[0]=v;l[n.me]=mine;return l}
function guestTick(){
  const n=net;n.g++;const e=encode();n.hist[n.g&63]=e;
  if(mode==='play'&&F.length&&n.g-n.ack<45)advance(others(e));
  for(const f of D?[...F,...mobs]:F){f.ox=(f.ox||0)*.82;f.oy=(f.oy||0)*.82}if(mode!=='play')for(const f of F)f.lag+=(f.hp-f.lag)*.05;
  if(D&&['won','next','lost'].includes(mode))phaseT++;
  if(F.length)hud();
}
function guestInput(g){                                    // host side: next input from a guest, in order
  const have=g.maxG-g.ack;let extra=0;
  if(have>6)while(g.maxG-g.ack>3){g.ack++;extra|=(g.in[g.ack&63]||0)&MASK}
  if(g.maxG>g.ack){g.ack++;g.last=g.in[g.ack&63]??g.last}
  return g.left||performance.now()-g.heard>700?NEUTRAL:g.last|extra;
}
function hostTick(){                                       // in a duel 3 ticks of delay even out the host's advantage
  const n=net;if(D)n.last[0]=encode();else{n.hq.push(encode());n.last[0]=n.hq.length>3?n.hq.shift():NEUTRAL}
  n.gs.forEach((g,i)=>n.last[i+1]=guestInput(g));n.last.length=F.length;advance(n.last);
}
function netSend(){
  const n=net;if(!n||n.sent===tick||tick%(n.run&&!n.guest?3:2))return;n.sent=tick;
  if(n.guest)room.presence({i:[n.q,n.g,Array.from({length:Math.min(20,n.g)},(_,k)=>n.hist[(n.g-k)&63]??NEUTRAL)]}).catch(()=>{});
  else if(F.length)room.presence({s:pack()}).catch(e=>console.warn('send',e?.code));
}

/* ---------- lobby ---------- */
function setCard(patch){card={...card,...patch};room?.presence({d:card,...(card.a==='open'?{s:null,i:null,r:null}:{})}).catch(()=>{})}
function showInLobby(){if(!room)return;if(O.mode==='online'||inRun()){const o=card||{to:null,q:0,ac:0};setCard({...o,n:myName(),l:lookOf(0),v:VER,m:inRun()?'run':'duel',a:'open',team:null})}else if(card){card=null;room.presence({d:null,s:null,i:null,r:null}).catch(()=>{})}}
function challenge(peer){setCard({to:peer,q:1+Math.floor(Math.random()*1e9),ac:0});lobby(true)}
function accept(p){setCard({to:p.peer,q:p.presence.d.q,ac:1});lobby(true)}
const crew=()=>(room?.peers()||[]).filter(p=>p.kind==='viewer'&&!p.sameTab&&p.presence.d&&typeof p.presence.d==='object');
/* the leader starts the dungeon for everyone. By link that is whoever made the link, on claude.ai the first in the list */
const leaderId=()=>room?room.leader?room.leader():[myPeer(),...crew().map(p=>p.peer)].sort()[0]:'',leading=()=>!room||!crew().length||leaderId()===myPeer();
const readyOnes=()=>crew().filter(p=>{const d=p.presence.d;return d.a==='open'&&d.v===VER&&d.m==='run'}).slice(0,3),nameFrom=d=>cleanName(d?.n)||KITS[cleanLook(d?.l)[0]].name;
let followed='',lastRun=0;
function lobby(force){
  if(mode!=='menu'||O.mode!=='online'&&!inRun())return;
  const mine=myPeer(),others=crew(),run=inRun(),boss=others.find(p=>p.peer===leaderId());
  for(const p of others){const d=p.presence.d;
    if(d.a==='run'&&Array.isArray(d.team)&&d.team.includes(mine)&&d.q+'/'+d.k!==lastRun&&d.v===VER&&card?.a==='open'){joinRun(p);return}
    if(card?.to===p.peer&&d.to===mine&&d.a!=='run'){
      if(d.q===card.q){startNet(p,!!card.ac);return}
      if(d.a==='open'&&!card.ac&&!d.ac&&mine>p.peer){accept(p);return}     // both challenged at once
    }}
  if(card?.to&&!others.some(p=>p.peer===card.to))setCard({to:null,ac:0});
  if(boss&&P2P&&followed!==boss.peer&&boss.presence.d.m){followed=boss.peer;const m=boss.presence.d.m==='run'?'dungeon':'online';if(O.mode!==m){O.mode=m;menu();return}}      // come in where the leader is
  const asking=p=>p.presence.d.a==='open'&&p.presence.d.to===mine&&card?.to!==p.peer;others.sort((a,b)=>asking(b)-asking(a));   // challengers first
  const key=JSON.stringify([run,roomState,P2P&&room?[room.status(),room.role()]:0,card?.to,others.map(p=>[p.peer,p.presence.d,p.isMe])]);if(key===lobbyKey&&!force)return;lobbyKey=key;
  friendAct=null;const one=P2P&&others.length===1&&others[0],hosting=P2P&&room?.role()==='host',guest=P2P&&room?.role()==='guest';
  if(P2P&&room){                                           // with one friend in a duel lobby, the big button does everything
    const b=$('fight');$('join').hidden=!!others.length||room.role()!=='';$('invite').hidden=!!others.length||!hosting;$('myCode').textContent=room.code();
    if(!run){let t=hosting?shareLabel():'Invite a friend',busy=false;
      if(one){const d=one.presence.d,sent=card?.to===one.peer;busy=d.a!=='open'||d.v!==VER;t=d.v!==VER?'Refresh the page':busy?d.a==='run'||d.a==='solo'?'In a dungeon':'In a duel':asking(one)?'Accept duel':sent?'Cancel':'Challenge';friendAct=asking(one)?()=>accept(one):sent?()=>{setCard({to:null,ac:0});lobby(true)}:()=>challenge(one.peer)}
      if(one||!inviteBusy)b.textContent=t;b.disabled=busy||guest&&!one}
  }
  if(run&&loaded){                                         // dungeon: everybody here goes in together
    const b=$('fight'),lead=leading(),n=readyOnes().length+1,i=$('invBtn');b.disabled=!lead;b.textContent=lead?n>1?'Enter with '+n:'Enter dungeon':'Waiting for '+(boss?nameFrom(boss.presence.d):'the leader');
    if(!inviteBusy)i.textContent=guest?'Leave party':hosting?shareLabel():P2P?'Invite a friend':'Copy game link';i.hidden=hosting&&others.length>2;b.classList.toggle('long',b.textContent.length>16);
  }
  const box=$('people'),el=(t,c,s)=>{const e=document.createElement(t);if(c)e.className=c;if(s)e.textContent=s;return e};box.replaceChildren();seats=[];const heroC=()=>{const c=mk(44,48);c.className='hero';return c};
  $('lobbyMsg').textContent=roomState==='loading'?'Connecting…':P2P&&room&&!others.length?room.status()||(run?'Play alone or with up to 3 friends. You connect directly, so you can see each other’s internet address.':'Press Invite a friend and send them the link. They need no account. You connect directly, so you can see each other’s internet address.'):roomState==='off'?run?'Online play is not available here. You can still go in alone.':'Online play is not available here. Open the game on claude.ai while signed in, using an invite.':
    run?!others.length?'Your friends show up here when they open your link.':leading()?'Press Enter when everybody is here.':'You go in when '+nameFrom(boss?.presence.d)+' starts. Pick your character meanwhile.':
    others.length?P2P?others.some(p=>p.presence.d.v!==VER)?'One of you has an older version of the game. Both refresh the page, then invite again.':others.some(asking)?'Your friend is ready to fight.':card?.to?'Challenge sent. Waiting for them to accept.':'Your friend is here. Pick your character, then challenge them.':'Here now':'Your friend is not here yet. Invite them with Share on this page, then send them the link. They show up here when they open it.';
  for(const p of others){
    const d=p.presence.d,look=cleanLook(d.l),row=el('section','seat row'),plate=el('div','plate'),c=heroC();plate.style.setProperty('--sc',SWATCH.power[look[6]][1]);seats.push({c,look});
    if(asking(p))row.classList.add('asks');const asks=asking(p),old=d.v!==VER,busy=d.a!=='open'||old,sent=card?.to===p.peer,name=nameFrom(d)+(p.isMe?' (your other tab)':'');
    const t=el('span','',name);t.append(el('small','',asks?'wants a duel':sent?'waiting for an answer':old?'needs to refresh the page':d.a==='run'||d.a==='solo'?'in a dungeon':busy?'in a duel':run&&d.m!=='run'?'looking at duels':!run&&d.m==='run'?'at the dungeons':p===boss&&!leading()?'leader':'ready'));
    const b=el('button',asks?'yes':'',asks?'Accept':sent?'Cancel':'Challenge');b.disabled=busy;b.id='duel-'+p.peer;b.setAttribute('aria-label',b.textContent+' '+name);
    b.onclick=()=>{wake();SFX.pick();asks?accept(p):sent?(setCard({to:null,ac:0}),lobby(true)):challenge(p.peer)};plate.append(t);if(run?asks||sent:!one)plate.append(b);row.append(c,plate);box.append(row);
  }
  for(let i=others.length;i<(run?3:1);i++){                  // free places: press one to invite
    const b=el('button','seat empty'),c=heroC(),off=guest||loaded&&!P2P&&roomState==='loading',plate=el('div','plate');plate.append(el('span','',guest?'Empty':'Invite'));b.disabled=off;b.setAttribute('aria-label',guest?'Free place':'Invite a friend');b.onclick=()=>{wake();SFX.pick();invite()};seats.push({c,off});b.append(c,plate);box.append(b);
  }
  portraits();
}
const newNet=o=>({mine:myPeer(),no:0,seq:0,eid:0,log:[],carry:[0,0,0,0],ack:0,g:0,hist:[],hq:[],last:[NEUTRAL,NEUTRAL,NEUTRAL,NEUTRAL],steps:0,heard:performance.now(),again:false,gs:[],names:['','','',''],...o});
const mate=p=>({peer:p.peer,name:nameFrom(p.presence.d),look:cleanLook(p.presence.d.l),in:[],maxG:0,ack:0,last:NEUTRAL,heard:performance.now(),again:false,left:false,seen:false,gone:null});
function startNet(p,guest){                                // a duel; the challenger's page is the host
  const g=mate(p);net=newNet({peer:p.peer,q:card.q,guest,me:guest?1:0,friend:g.name,gs:[g],names:guest?['','']:[myName(),g.name]});
  setCard({a:'duel'});if(editing>=0)closeEdit();
  if(guest)joining();else match();
}
function joining(){F=[];D=null;mode='link';$('menu').hidden=true;document.body.classList.add('run');shout('Get ready','Joining '+net.friend,600)}
function enterDungeon(){
  if(!leading())return;const team=room?readyOnes():[];net=null;
  if(team.length){const q=1+Math.floor(Math.random()*1e9);net=newNet({run:true,q,guest:false,me:0,friend:team.length>1?'your friends':nameFrom(team[0].presence.d),gs:team.map(mate)});setCard({a:'run',q,k:1,to:null,ac:0,team:team.map(p=>p.peer)})}
  else if(card)setCard({a:'solo',to:null,ac:0});
  startRun();
}
function againRun(){                                       // the next run also takes along friends who are waiting in the lobby
  const n=net;if(n){const wait=readyOnes();n.gs.forEach((g,i)=>{if(g.left&&wait.length)n.gs[i]=mate(wait.shift())});while(n.gs.length<3&&wait.length)n.gs.push(mate(wait.shift()));setCard({k:n.no+1,team:n.gs.map(g=>g.left?'':g.peer)})}
  startRun();
}
function joinRun(p){
  const d=p.presence.d;if(editing>=0)closeEdit();lastRun=d.q+'/'+d.k;net=newNet({run:true,peer:p.peer,q:d.q,guest:true,me:d.team.indexOf(myPeer())+1,friend:nameFrom(d)});
  setCard({a:'run',q:d.q,to:p.peer,ac:0});joining();
}
function endNet(msg){if(!net)return;const run=net.run,d=run&&net.guest&&presenceOf(net.peer)?.d;if(d)lastRun=d.q+'/'+d.k;net=null;setCard({to:null,ac:0,a:'open',q:0,team:null});if(mode==='menu')return;mode='done';for(const k of keys)for(const s in k)k[s]=0;shoutT=0;$('shout').innerHTML=$('shout').className='';pop(run?'Run over':'Duel over',msg+'.','Back to the lobby',menu,'')}
function finished(){                                       // duel result, on both sides
  const n=net,w=F[winner],l=F[1-winner],win=winner===n.me;n.again=false;
  pop(win?'You win!':'Defeated',`${n.names[winner]} beat ${n.names[1-winner]} ${w.wins} to ${l.wins}.`,'Rematch',()=>{n.again=true;room.presence({r:n.no}).catch(()=>{});$('pa').textContent='Waiting for '+n.friend+'…';$('pa').disabled=true},'Leave duel');
}
let inviteBusy=0,friendAct=null;
const canShare=()=>location.protocol!=='file:'&&matchMedia('(hover:none)').matches&&!!navigator.share,shareLabel=()=>location.protocol==='file:'?'Copy code':canShare()?'Send link':'Copy link';
async function invite(){                                   // the big button in online mode
  const run=inRun(),b=$(run?'invBtn':'fight');if(run&&P2P&&room?.role()==='guest'){room.leave();followed='';lobby(true);return}
  const link=P2P&&room?room.role()==='guest'?location.href.split('#')[0]+'#'+room.code():room.invite():GAME_LINK,web=link.startsWith('http'),show=(t)=>{b.textContent=t;clearTimeout(inviteBusy);inviteBusy=setTimeout(()=>{inviteBusy=0;if(mode==='menu'&&(O.mode==='online'||inRun())){if(P2P)lobby(true);else b.textContent='Copy game link'}},1800)};
  if(P2P&&canShare())try{await navigator.share({title:'Hunter Duel',text:run?'Join my party in Hunter Duel!':'Duel me in Hunter Duel!',url:link});return}catch(e){if(e?.name==='AbortError')return}
  try{await navigator.clipboard.writeText(link);show(web?'Link copied':'Code copied')}catch{show('Copy blocked');$('lobbyMsg').textContent='Copy this by hand: '+link}
}
async function goOnline(){
  if(P2P){room=p2pRoom();$('join').onsubmit=e=>{e.preventDefault();wake();room.join($('code').value);lobby(true)};addEventListener('hashchange',()=>{if(mode==='menu')room.resume()});if(!net&&CODE.test(location.hash.slice(1).toUpperCase())&&O.mode!=='online'&&!inRun()){O.mode='dungeon';menu()}room.resume()}
  else{const t=setTimeout(()=>{if(roomState==='loading'){roomState='off';lobby(true)}},4000);try{room=await window.claude?.use?.('room')||null}catch{room=null}clearTimeout(t);if(room&&roomState==='off')roomState='loading'}      // no answer: play alone meanwhile
  if(!room){roomState='off';lobby(true);return}
  const dead=()=>{roomState='off';room=null;if(net){net=null;mode='done';pop('Connection closed','The online part of the page stopped.','Back to the menu',menu,'')}else lobby(true)};
  room.onConnection(c=>{roomState=c?'on':'loading';if(c&&mode==='menu')showInLobby();lobby(true)},dead);room.onPeers(()=>lobby(),()=>{});
}
