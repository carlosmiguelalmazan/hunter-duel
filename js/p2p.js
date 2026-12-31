/* ===== PLAYING BY LINK, NO ACCOUNT NEEDED =====
   Used when the game runs on an ordinary web address (not on claude.ai). One player hosts and up to three others
   connect straight to that browser with WebRTC; the host passes on what the guests need to know about each other.
   PeerJS's free public service only introduces them; it does not carry the fight unless two networks refuse a direct
   connection. This file offers the same calls as the claude.ai room, so net.js works on both. */
const P2P=!window.claude?.use&&!/claude/.test(location.hostname);
const CODE=/^[A-HJ-NP-Z2-9]{6}$/,LETTERS='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',ROOM_MAX=4;
function p2pRoom(){
  const rand=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(v=>LETTERS[v%LETTERS.length]).join('');
  const id=rand(12).toLowerCase(),me=p=>Object.freeze({peer:id,by:null,isMe:true,sameTab:true,kind:'viewer',guest:false,presence:p,updatedAt:Date.now()});
  const them=(peer,p)=>Object.freeze({peer,by:null,isMe:false,sameTab:false,kind:'viewer',guest:true,presence:Object.freeze(p),updatedAt:Date.now()});
  const obj=o=>!!o&&typeof o==='object'&&!Array.isArray(o),okId=s=>typeof s==='string'&&/^[a-z0-9]{12}$/.test(s)&&s!==id,FULL=`That party is full (${ROOM_MAX} players).`;
  // links: one per direct connection (a guest has only the one to the host). far: the other guests, as told by the host.
  let role='',code='',peer=null,links=[],mine={},json=null,seq=0,tries=0,timer=0,run=0,status='',snap=[me({})],queued=false;const subs=[],far=new Map();
  const seen=()=>[...links,...far.values()].filter(l=>l.who).map(l=>l.who);
  const change=()=>{snap=Object.freeze([me(mine),...seen()]);if(!queued){queued=true;setTimeout(()=>{queued=false;for(const f of subs)f({peers:snap})},16)}};
  const say=s=>{if(s!==status){status=s;change()}},later=(f,ms)=>{clearTimeout(timer);const r=run;timer=setTimeout(()=>r===run&&f(),ms)};
  const load=()=>window.Peer?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='js/peerjs.min.js';s.onload=ok;s.onerror=()=>{s.remove();no()};document.head.append(s)});
  const waiting=()=>say(location.protocol==='file:'?'Waiting for your friends. They type this code in their copy of the game. Keep this open.':'Waiting for your friends. Send them the link or this code, and keep this page open.');
  const free=l=>l.c.open&&!(l.c.dataChannel?.bufferedAmount>65536),send=(l,s)=>{try{l.c.send(s);return true}catch{return false}};      // s is JSON text already
  function hide(l){                                         // host: this guest is no longer here, tell the others
    if(!l.who)return;l.who=null;if(role!=='host'||links.some(o=>o!==l&&o.pid===l.pid))return;
    for(const o of links)if(o.pid&&o!==l){o.sent.delete(l.pid);if(o.c.open)send(o,`{"id":"${id}","n":${++seq},"o":[["${l.pid}",${l.rx},0]]}`)}
  }
  function drop(l){if(!links.includes(l))return;links=links.filter(o=>o!==l);hide(l);if(role!=='host')far.clear();try{l.c.close()}catch{}change()}
  const dropAll=()=>{for(const l of links)drop(l);far.clear();change()};
  function lost(l){drop(l);if(role==='host'){if(!seen().length)waiting()}else if(role==='guest'){say('Connection lost. Trying again…');later(dial,1500)}}
  function relay(y,tick){                                   // host: guest y as the other guests should see it, in full only for the one y is duelling
    const now=Date.now();let all='';
    for(const x of links){
      if(x===y||!x.pid||!free(x))continue;const s=x.sent.get(y.pid),full=y.to===x.pid;if(s&&s.j===y.j&&now-s.at<950&&(tick||!full))continue;
      if(full)all||=JSON.stringify(y.who.presence);
      if(send(x,`{"id":"${id}","n":${++seq},"o":[["${y.pid}",${y.rx},${full&&all.length<12000?all:y.j?`{"d":${y.j}}`:'{}'}]]}`))x.sent.set(y.pid,{j:y.j,at:now});
    }
  }
  function told(o,now){                                     // guest: news about the other guests
    for(const e of o.slice(0,ROOM_MAX-1)){
      if(!Array.isArray(e))continue;const [i,n,p]=e;if(!okId(i)||links[0].pid===i||!Number.isFinite(n)||p&&!obj(p))continue;
      let f=far.get(i);if(n<(f?.rx??0))continue;if(!p){if(f){f.rx=n;f.who=null}continue}
      if(f&&n===f.rx){if(f.who)f.heard=now;continue}
      if(!f?.who&&[...far.values()].filter(v=>v.who).length>=ROOM_MAX-2)continue;
      if(!f)far.set(i,f={});f.rx=n;f.heard=now;f.who=them(i,p);
    }
  }
  function seat(l,pid){                                     // host: first words of a guest. True if there is a place for them
    const in_=links.filter(o=>o!==l&&o.pid),same=in_.find(o=>o.pid===pid),old=same||in_.filter(o=>Date.now()-o.heard>3500).sort((a,b)=>a.heard-b.heard)[0];
    if(!old&&in_.length>=ROOM_MAX-1){links=links.filter(o=>o!==l);send(l,'{"full":1}');setTimeout(()=>l.c.close(),500);return false}
    l.pid=pid;if(old)drop(old);return true;
  }
  function attach(c){
    const l={c,pid:'',who:null,rx:0,heard:Date.now(),sentAt:0,dirty:true,sent:new Map(),j:'',to:''},here=()=>links.includes(l);links.push(l);
    const text=c.stringify;c.stringify=v=>typeof v==='string'?v:text(v);
    c.on('open',()=>{if(!here())return;tries=0;l.heard=Date.now();l.dirty=true;if(!seen().length&&status!==FULL)say('Connected. Waiting for your friend’s game…')});
    c.on('data',m=>{
      if(!here()||!obj(m))return;
      if(m.full&&role==='guest'){say(FULL);drop(l);later(dial,5000);return}
      if(!okId(m.id)||l.pid&&m.id!==l.pid||!Number.isFinite(m.n))return;
      const now=Date.now(),fresh=m.n>l.rx&&obj(m.p);if(!l.pid){if(role!=='host')l.pid=m.id;else if(!fresh||!seat(l,m.id))return}
      l.heard=now;if(role==='guest'&&Array.isArray(m.o))told(m.o,now);
      if(fresh){
        l.rx=m.n;l.who=them(m.id,m.p);if(status===FULL)status='Connected.';
        if(role==='host'){const d=m.p.d;l.j=obj(d)?JSON.stringify(d):'';if(l.j.length>3000)l.j='';l.to=l.j&&d.to;relay(l)}
      }
      change();
    });
    c.on('close',()=>here()&&lost(l));c.on('error',e=>{if(e?.type==='message-too-big')console.warn('too much to send');else if(here())lost(l)});
  }
  async function start(r,c){                                // r = 'host' or 'guest'
    run++;clearTimeout(timer);dropAll();try{peer?.destroy()}catch{}peer=null;role=r;code=c;tries=0;
    try{r==='host'?sessionStorage.setItem('hunter-duel-code',c):sessionStorage.removeItem('hunter-duel-code')}catch{}
    r==='host'?waiting():say('Connecting to your friend…');change();open();
  }
  async function open(){
    const r=run;try{await load()}catch{if(r===run){say('Could not load the online part. Trying again…');later(open,4000)}return}
    if(r!==run)return;
    const p=peer=new Peer(role==='host'?'hunterduel-'+code:'hunterduel-g-'+rand(14),{...PEER_OPTIONS,debug:0}),mineNow=()=>r===run&&peer===p;
    p.on('open',()=>{if(!mineNow())return;role==='host'?links.length||waiting():links.length||dial()});
    p.on('connection',c=>{if(!mineNow()||role!=='host'||c.serialization!=='json')c.close();else attach(c)});     // seat() decides once they speak
    p.on('disconnected',()=>{if(mineNow()&&!p.destroyed)setTimeout(()=>{if(mineNow()&&p.disconnected&&!p.destroyed)p.reconnect()},1500)});
    p.on('error',e=>{
      if(!mineNow())return;const t=e?.type;
      if(t==='browser-incompatible'){role='';say('This browser cannot play online. Try Chrome, Edge, Firefox or Safari.');return}
      if(t==='peer-unavailable'){dropAll();say('Your friend’s game is not open yet. Waiting for them…');later(dial,3000);return}
      if(t==='webrtc')return;
      if(links.some(l=>l.c.open))return;                    // the fight itself does not need the introduction service
      if(t!=='unavailable-id')say('Could not reach the connection service. Trying again…');
      if(p.destroyed||t==='unavailable-id'){try{p.destroy()}catch{}peer=null;later(open,3500)}
    });
  }
  function dial(){
    if(role!=='guest')return;if(!peer||peer.destroyed){open();return}
    if(peer.disconnected){try{peer.reconnect()}catch{}later(dial,2000);return}
    dropAll();const c=peer.connect('hunterduel-'+code,{reliable:false,serialization:'json'});if(!c){later(dial,3000);return}
    attach(c);later(()=>{if(links[0]?.c===c&&!c.open){tries++;say(tries>1?'The two networks will not connect. Try other Wi‑Fi or mobile data on one side.':'Still connecting…');dial()}},12000);
  }
  setInterval(()=>{
    const now=Date.now();
    for(const l of links){
      if((l.pid||role==='guest')&&(l.dirty||now-l.sentAt>1000)&&free(l)){json??=JSON.stringify(mine);l.dirty=false;l.sentAt=now;send(l,`{"id":"${id}","n":${++seq},"p":${json}}`)}
      if(l.who&&now-l.heard>7000){hide(l);if(role!=='host')far.clear();if(!seen().length)status='Your friend went quiet. Waiting for them to come back…';change()}
      if(now-l.heard>20000)lost(l);else if(l.who&&role==='host')relay(l,true);
    }
    for(const [i,f] of far){const q=links[0].heard-f.heard;if(q>4000&&f.who){f.who=null;change()}if(q>30000)far.delete(i)}      // the host no longer lists them
  },33);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&peer?.disconnected&&!peer.destroyed)try{peer.reconnect()}catch{}});
  addEventListener('pagehide',e=>{if(!e.persisted)try{peer?.destroy()}catch{}});
  return {
    max:ROOM_MAX,size:()=>snap.length,leader:()=>role==='host'?id:role==='guest'&&links[0]?.pid||'',
    peers:()=>snap,connected:()=>true,onConnection:f=>{setTimeout(()=>f(true),0)},onPeers:f=>{subs.push(f);change()},
    presence:async patch=>{const m={...mine};for(const k in patch)patch[k]===null?delete m[k]:m[k]=patch[k];mine=m;json=null;for(const l of links)l.dirty=true;change()},
    status:()=>status,role:()=>role,code:()=>code,joined:()=>snap.length>1,
    invite(){if(role!=='host')start('host',rand(6));return location.protocol==='file:'?code:location.href.split('#')[0]+'#'+code},
    join(c){c=String(c).toUpperCase().replace(/[^A-Z0-9]/g,'');if(!CODE.test(c)){say('A code has 6 letters or numbers. Check it and try again.');return false}start('guest',c);return true},
    leave(){run++;clearTimeout(timer);dropAll();try{peer?.destroy()}catch{}peer=null;role=code=status='';try{sessionStorage.removeItem('hunter-duel-code')}catch{}if(location.hash)history.replaceState(null,'',location.href.split('#')[0]);change()},
    resume(){let c='';try{c=sessionStorage.getItem('hunter-duel-code')||''}catch{}const h=location.hash.slice(1).toUpperCase();if(CODE.test(h))this.join(h);else if(CODE.test(c))start('host',c)},
  };
}
