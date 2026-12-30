/* ===== ONLINE DUELS =====
   Both players have the page open. The challenger's page is the host: it runs the real match and shares the
   state about 30 times a second. The guest's page sends its inputs, predicts its own moves so they feel instant,
   and corrects itself whenever the host's state arrives. Everything travels as "presence" in the page's room. */
const IDLIST=Object.keys(MOVES),NB=IDLIST.length,MASK=(1<<NB)-1,NEUTRAL=7<<NB|7<<NB+4,KINDLIST=Object.keys(SHOTS),VER=4,     // raise VER when both players need the same new version
 STATES=['idle','run','atk','cast','dash','hurt','down','win'],MODES=['intro','play','ko','done'],KINDS=Object.keys(SHADOWS);
const R2=v=>Math.round(v*100)/100,N=v=>Number.isFinite(+v)?+v:0,oneOf=(l,i,d=0)=>l[i]??l[d];
let room=null,roomState='loading',net=null,replaying=false,card=null,lobbyKey='',dashHeld=0;
const cleanName=s=>String(s??'').replace(/[^\p{L}\p{N} _.\-]/gu,'').trim().slice(0,12);
const myName=()=>cleanName(O.nick)||KITS[O.kit[0]].name;
const myPeer=()=>room?.peers().find(p=>p.sameTab)?.peer||null;

/* ---------- effects and sounds: played here, and logged so the other player sees them too ---------- */
function ev(e,owner=-1){
  if(replaying)return;
  if(net?.guest){if(owner===1)playEv(e);return}             // the guest only predicts its own moves
  playEv(e);if(net){net.log.push([++net.eid,owner,...e]);if(net.log.length>14)net.log.shift()}
}
function playEv(e){
  const [k,a,b,c,d,s,on]=e;
  if(k==='f'){if(FX[a])fx.push({k:a,x:N(b),y:N(c),t:0,dir:N(d),s:N(s)||1,on:F[on]||null})}
  else if(k==='n')nums.push({x:N(a),y:N(b),v:String(c).slice(0,4),c:String(d),s:N(s)||1,t:0});
  else if(k==='a')SFX[a]&&Object.hasOwn(SFX,a)&&SFX[a]();
  else if(k==='k'){if(!calm)shake=Math.max(shake,Math.min(20,N(a)))}
  else if(k==='s')shout(String(a).slice(0,30),String(b).slice(0,60),N(c));
}
const snd=(n,o=-1)=>ev(['a',n],o),say=(a,b,t)=>ev(['s',a,b,t]),quake=(n,o=-1)=>ev(['k',n],o);
const addFx=(k,x,y,o={},owner=-1)=>ev(['f',k,R2(x),R2(y),o.dir||0,o.s||1,o.on?o.on.i:-1],owner);
const num=(x,y,v,c,s=1)=>ev(['n',R2(x),R2(y),v,c,s]);

/* ---------- inputs as one small number per tick ---------- */
function encode(){
  const k=keys[0];let x=(k.r?1:0)-(k.l?1:0),y=(k.d?1:0)-(k.u?1:0);if(stick.x||stick.y){x=stick.x;y=stick.y}
  const n=Math.max(1,Math.hypot(x,y));dashHeld=k.dash?dashHeld+1:0;let b=0;
  IDLIST.forEach((s,i)=>{if(k[s]&&!(s==='dash'&&dashHeld>12))b|=1<<i});
  return b|Math.round(x/n*7)+7<<NB|Math.round(y/n*7)+7<<NB+4;
}
function decode(f,e,extra){e=N(e)|0;const v=f.in;v.x=((e>>NB&15)-7)/7;v.y=((e>>NB+4&15)-7)/7;IDLIST.forEach((s,i)=>v[s]=(e|extra)>>i&1)}
function advance(a,b){                                     // one tick of a live online round, identical on both sides
  clock--;if(stop>0){stop--;net.carry[0]|=a&MASK;net.carry[1]|=b&MASK;return}
  decode(F[0],a,net.carry[0]);decode(F[1],b,net.carry[1]);net.carry=[0,0];sim();
}

/* ---------- match state in and out ---------- */
function pack(){
  const n=net,ids=new Map(mobs.map((m,i)=>[m,i+2]));F.forEach((f,i)=>ids.set(f,i));
  const s=[n.q,++n.seq,n.no,simT,MODES.indexOf(mode),phaseT,round,winner,clock,stop,n.carry,n.ack,uid,O.arena,hs,
    F.map(f=>[R2(f.x),R2(f.y),R2(f.vx),R2(f.vy),f.dir,STATES.indexOf(f.st),f.t,f.fr,Math.max(0,IDLIST.indexOf(f.act)),R2(f.hp),R2(f.power),f.inv,f.flash,f.stun,f.combo,f.comboT,IDLIST.map(k=>f.cd[k]||0),f.done?1:0,f.actId||0,f.wins,f.id,f.slow,f.dizzy]),
    mobs.map(m=>[KINDS.indexOf(m.k),R2(m.x),R2(m.y),m.team,m.hp,m.dir,m.st,m.t,m.life,R2(m.kx),R2(m.ky),m.max0,R2(m.ax||0),R2(m.ay||0),m.bit?1:0,ids.get(m.foe)??-1,m.go===false?0:1,m.anim,m.id]),
    shots.map(s=>[KINDLIST.indexOf(s.k),R2(s.x),R2(s.y),R2(s.vx),R2(s.vy),s.dir,s.t,s.team,[...s.seen]]),n.hq,n.last0,n.log,n.names];
  while(s[20].length&&JSON.stringify(s).length>3600)s[20]=s[20].slice(1);
  return s;
}
function unpack(s){
  const n=net,[, ,no,st,md,ph,rd,wn,ck,sp,ca,ack,ud,ar,h,fs,ms,ss,hq,l0,log,names]=s,fresh=!F.length||no!==n.no,newR=fresh||rd!==round||(mode!=='intro'&&MODES[md]==='intro');
  if(fresh){n.no=no;O.arenaNet=ARENAS[ar]?ar:0;hs=[cleanLook(h[0]),cleanLook(h[1])];cast(hs);n.names=[cleanName(names[0]),cleanName(names[1])];buildArena();F=[fighter(0),fighter(1)];openArena()}
  if(newR){fx=[];nums=[];for(const f of F)f.lag=RULES.hp}
  simT=N(st);phaseT=N(ph);round=N(rd);winner=N(wn);clock=N(ck);stop=N(sp);n.carry=[N(ca[0]),N(ca[1])];n.ack=N(ack);uid=N(ud);n.hq=hq.slice(0,8).map(N);n.last0=N(l0);n.steps=0;
  fs.forEach((a,i)=>{const f=F[i];if(!f)return;const [x,y,vx,vy,dir,sti,t,fr,act,hp,pw,inv,fl,stn,co,cT,cd,done,actId,wins,id,slow,dizzy]=a;
    Object.assign(f,{x:N(x),y:N(y),vx:N(vx),vy:N(vy),dir:N(dir)&7,st:oneOf(STATES,sti),t:N(t),fr:clamp(N(fr)|0,0,4),act:oneOf(IDLIST,act),hp:clamp(N(hp),0,RULES.hp),power:clamp(N(pw),0,100),inv:N(inv),flash:N(fl),stun:N(stn),combo:clamp(N(co)|0,0,2),comboT:N(cT),done:!!done,lands:false,actId:N(actId),wins:N(wins),id:N(id),slow:N(slow),dizzy:N(dizzy)});
    IDLIST.forEach((k,j)=>{f.cd[k]=N(cd[j]);f.cdm[k]=f.h.moves[k].cd||0})});
  mobs=ms.slice(0,8).map(a=>{const k=oneOf(KINDS,a[0]),d=SHADOWS[k];return {shadow:true,k,d,x:N(a[1]),y:N(a[2]),team:a[3]?1:0,hp:N(a[4]),max:d.hp,r:d.r,dir:N(a[5])&7,st:['walk','wind','hit'].includes(a[6])?a[6]:'walk',t:N(a[7]),life:N(a[8]),kx:N(a[9]),ky:N(a[10]),max0:N(a[11])||1,ax:N(a[12]),ay:N(a[13]),bit:!!a[14],foeI:N(a[15]),go:!!a[16],anim:N(a[17]),id:N(a[18]),flash:0}});
  for(const m of mobs)m.foe=m.foeI<0?null:m.foeI<2?F[m.foeI]:mobs[m.foeI-2];
  shots=ss.slice(0,24).map(a=>makeShot(oneOf(KINDLIST,a[0]),a[7]?1:0,N(a[1]),N(a[2]),N(a[3]),N(a[4]),N(a[5])&7,N(a[6]),a[8]));
  const md2=oneOf(MODES,md),was=mode;mode=md2;
  for(const e of log)if(e[0]>n.eid){n.eid=e[0];if(e[1]!==1)playEv(e.slice(2))}
  if(mode==='done'&&was!=='done')finished();else if(was==='done'&&mode!=='done')$('pop').hidden=true;
}

/* ---------- each tick ---------- */
function netTick(){                                        // returns false while the match has to wait
  const n=net,p=room.peers().find(q=>q.peer===n.peer),d=p?.presence.d,now=performance.now();
  if(p&&d&&(d.to!==n.mine||d.q!==n.q)){endNet(n.friend+' left the duel');return false}
  if(!p){n.gone??=now;if(now-n.gone>5000){endNet(n.friend+' disconnected');return false}}else n.gone=null;
  try{
    if(n.guest){
      const s=p?.presence.s;
      if(Array.isArray(s)&&s[0]===n.q&&s[1]>n.seq){
        n.seq=s[1];n.heard=now;const old=F.map(f=>[f.x+(f.ox||0),f.y+(f.oy||0)]),r=round;unpack(s);
        if(mode==='play'&&n.g-n.ack<45){replaying=true;for(let g=n.ack+1;g<=n.g;g++)advance(hostInput(),n.hist[g&63]??NEUTRAL);replaying=false}
        F.forEach((f,i)=>{const o=old[i];if(o&&r===round){f.ox=o[0]-f.x;f.oy=o[1]-f.y;if(Math.hypot(f.ox,f.oy)>48)f.ox=f.oy=0}else f.ox=f.oy=0});
      }
    }else{
      const i=p?.presence.i;
      if(Array.isArray(i)&&i[0]===n.q&&i[1]>n.maxG){n.heard=now;const g=N(i[1]),h=i[2];for(let k=0;k<h.length&&k<24;k++)n.in[(g-k)&63]=N(h[k]);if(!n.maxG)n.ack=g-1;n.maxG=g}
      if(mode==='done'&&n.again&&p?.presence.r===n.no)match();
    }
  }catch(e){replaying=false;console.warn('bad packet',e)}
  const quiet=now-n.heard;if(quiet>15000){endNet('Lost the connection to '+n.friend);return false}
  if(quiet>1200){if(!n.wait||shoutT<10)shout('Hold on','Waiting for '+n.friend,60);n.wait=true;return false}
  if(n.wait){n.wait=false;$('shout').innerHTML=$('shout').className='';shoutT=0}
  return true;
}
function hostInput(){const n=net,v=n.steps<n.hq.length?n.hq[n.steps]:n.hq.length?n.hq[n.hq.length-1]:n.last0;n.steps++;return v}
function guestTick(){
  const n=net;n.g++;const e=encode();n.hist[n.g&63]=e;
  if(mode==='play'&&F.length&&n.g-n.ack<45)advance(hostInput(),e);
  for(const f of F){f.ox=(f.ox||0)*.82;f.oy=(f.oy||0)*.82;if(mode!=='play')f.lag+=(f.hp-f.lag)*.05}
  if(F.length)hud();
}
function guestInput(){                                     // host side: next input from the guest, in order
  const n=net,have=n.maxG-n.ack;let extra=0;
  if(have>6)while(n.maxG-n.ack>3){n.ack++;extra|=(n.in[n.ack&63]||0)&MASK}
  if(n.maxG>n.ack){n.ack++;n.last1=n.in[n.ack&63]??n.last1}
  return n.last1|extra;
}
function hostTick(){const n=net;n.hq.push(encode());n.last0=n.hq.length>3?n.hq.shift():NEUTRAL;advance(n.last0,guestInput())}   // 3 ticks of delay evens out the host's advantage
function netSend(){
  const n=net;if(!n||n.sent===tick||tick%2)return;n.sent=tick;
  if(n.guest)room.presence({i:[n.q,n.g,Array.from({length:Math.min(20,n.g)},(_,k)=>n.hist[(n.g-k)&63]??NEUTRAL)]}).catch(()=>{});
  else if(F.length)room.presence({s:pack()}).catch(e=>console.warn('send',e?.code));
}

/* ---------- lobby ---------- */
function setCard(patch){card={...card,...patch};room?.presence({d:card,...(card.a==='open'?{s:null,i:null,r:null}:{})}).catch(()=>{})}
function showInLobby(){if(!room)return;if(O.mode==='online'){const o=card||{to:null,q:0,ac:0};setCard({...o,n:myName(),l:lookOf(0),v:VER,a:'open'})}else if(card){card=null;room.presence({d:null,s:null,i:null,r:null}).catch(()=>{})}}
function challenge(peer){setCard({to:peer,q:1+Math.floor(Math.random()*1e9),ac:0});lobby(true)}
function accept(p){setCard({to:p.peer,q:p.presence.d.q,ac:1});lobby(true)}
function lobby(force){
  if(mode!=='menu'||O.mode!=='online')return;
  const mine=myPeer(),others=(room?.peers()||[]).filter(p=>p.kind==='viewer'&&!p.sameTab&&p.presence.d&&typeof p.presence.d==='object');
  for(const p of others){const d=p.presence.d;
    if(card?.to===p.peer&&d.to===mine){
      if(d.q===card.q){startNet(p,!!card.ac);return}
      if(d.a==='open'&&!card.ac&&!d.ac&&mine>p.peer){accept(p);return}     // both challenged at once
    }}
  if(card?.to&&!others.some(p=>p.peer===card.to))setCard({to:null,ac:0});
  const asking=p=>p.presence.d.a==='open'&&p.presence.d.to===mine&&card?.to!==p.peer;others.sort((a,b)=>asking(b)-asking(a));   // challengers first
  const key=JSON.stringify([roomState,P2P&&room?[room.status(),room.role()]:0,card?.to,others.map(p=>[p.peer,p.presence.d,p.isMe])]);if(key===lobbyKey&&!force)return;lobbyKey=key;
  friendAct=null;const one=P2P&&others[0];
  if(P2P&&room){                                           // playing by link: one friend, so the big button does everything
    const hosting=room.role()==='host',b=$('fight');$('join').hidden=!!one||room.role()!=='';$('invite').hidden=!!one||!hosting;$('myCode').textContent=room.code();let t=hosting?shareLabel():'Invite a friend',busy=false;
    if(one){const d=one.presence.d,sent=card?.to===one.peer;busy=d.a!=='open'||d.v!==VER;t=d.v!==VER?'Refresh the page':busy?'In a duel':asking(one)?'Accept duel':sent?'Cancel':'Challenge';friendAct=asking(one)?()=>accept(one):sent?()=>{setCard({to:null,ac:0});lobby(true)}:()=>challenge(one.peer)}
    if(one||!inviteBusy)b.textContent=t;b.disabled=busy;
  }
  const box=$('people'),el=(t,c,s)=>{const e=document.createElement(t);if(c)e.className=c;if(s)e.textContent=s;return e};box.replaceChildren();
  $('lobbyMsg').textContent=roomState==='loading'?'Connecting…':P2P&&room&&!others.length?room.status()||'Press Invite a friend and send them the link. They need no account. You connect directly, so you can see each other’s internet address.':roomState==='off'?'Online play is not available here. Open the game on claude.ai while signed in, using an invite.':others.length?P2P?one.presence.d.v!==VER?'One of you has an older version of the game. Both refresh the page, then invite again.':asking(one)?'Your friend is ready to fight.':card?.to?'Challenge sent. Waiting for them to accept.':'Your friend is here. Pick your character, then challenge them.':'Here now':'Your friend is not here yet. Invite them with Share on this page, then send them the link. They show up here when they open it.';
  for(const p of others){
    const d=p.presence.d,row=el('div','row'),h=KITS[cleanLook(d.l)[0]],c=mk(26,26);face(c,cleanLook(d.l));
    if(asking(p))row.classList.add('asks');const asks=asking(p),busy=d.a!=='open'||d.v!==VER,sent=card?.to===p.peer,name=(cleanName(d.n)||h.name)+(p.isMe?' (your other tab)':'');
    const t=el('span','',name);t.append(el('small','',asks?'challenges you!':sent?'waiting for an answer':d.v!==VER?'needs to refresh the page':busy?'in a duel':'ready'));
    const b=el('button',asks?'yes':'',asks?'Accept':sent?'Cancel':'Challenge');b.disabled=busy;b.id='duel-'+p.peer;b.setAttribute('aria-label',b.textContent+' '+name);
    b.onclick=()=>{wake();SFX.pick();asks?accept(p):sent?(setCard({to:null,ac:0}),lobby(true)):challenge(p.peer)};row.append(c,t);if(!P2P)row.append(b);box.append(row);
  }
}
function startNet(p,guest){
  const d=p.presence.d,f=cleanName(d.n)||KITS[cleanLook(d.l)[0]].name;
  net={peer:p.peer,mine:myPeer(),q:card.q,guest,me:guest?1:0,friend:f,theirLook:cleanLook(d.l),names:guest?['','']:[myName(),f],seq:0,no:0,eid:0,log:[],carry:[0,0],ack:0,maxG:0,g:0,hist:[],in:[],hq:[],last0:NEUTRAL,last1:NEUTRAL,steps:0,heard:performance.now(),again:false};
  setCard({a:'duel'});
  if(guest){F=[];mode='link';$('menu').hidden=true;document.body.classList.add('run');shout('Get ready','Joining '+f,600)}else match();
}
function endNet(msg){if(!net)return;net=null;setCard({to:null,ac:0,a:'open'});if(mode==='menu')return;mode='done';for(const k of keys)for(const s in k)k[s]=0;shoutT=0;$('shout').innerHTML=$('shout').className='';pop('Duel over',msg+'.','Back to the lobby',menu,'')}
function finished(){                                       // match result, on both sides
  const n=net,w=F[winner],l=F[1-winner],win=winner===n.me;n.again=false;
  pop(win?'You win!':'Defeated',`${n.names[winner]} beat ${n.names[1-winner]} ${w.wins} to ${l.wins}.`,'Rematch',()=>{n.again=true;room.presence({r:n.no}).catch(()=>{});$('pa').textContent='Waiting for '+n.friend+'…';$('pa').disabled=true},'Leave duel');
}
let inviteBusy=0,friendAct=null;
const canShare=()=>location.protocol!=='file:'&&matchMedia('(hover:none)').matches&&!!navigator.share,shareLabel=()=>location.protocol==='file:'?'Copy code':canShare()?'Send link':'Copy link';
async function invite(){                                   // the big button in online mode
  const b=$('fight'),link=P2P&&room?room.invite():GAME_LINK,web=link.startsWith('http'),show=(t)=>{b.textContent=t;clearTimeout(inviteBusy);inviteBusy=setTimeout(()=>{inviteBusy=0;if(mode==='menu'&&O.mode==='online'){if(P2P)lobby(true);else b.textContent='Copy game link'}},1800)};
  if(P2P&&canShare())try{await navigator.share({title:'Hunter Duel',text:'Duel me in Hunter Duel!',url:link});return}catch(e){if(e?.name==='AbortError')return}
  try{await navigator.clipboard.writeText(link);show(web?'Link copied':'Code copied')}catch{show('Copy blocked');$('lobbyMsg').textContent='Copy this by hand: '+link}
}
async function goOnline(){
  if(P2P){room=p2pRoom();$('join').onsubmit=e=>{e.preventDefault();wake();room.join($('code').value);lobby(true)};addEventListener('hashchange',()=>{if(mode==='menu')room.resume()});if(!net&&CODE.test(location.hash.slice(1).toUpperCase())&&O.mode!=='online'){O.mode='online';menu()}room.resume()}
  else try{room=await window.claude?.use?.('room')||null}catch{room=null}
  if(!room){roomState='off';lobby(true);return}
  const dead=()=>{roomState='off';room=null;if(net){net=null;mode='done';pop('Duel over','The connection was closed.','Back to the menu',menu,'')}else lobby(true)};
  room.onConnection(c=>{roomState=c?'on':'loading';if(c&&mode==='menu')showInLobby();lobby(true)},dead);room.onPeers(()=>lobby(),()=>{});
}
