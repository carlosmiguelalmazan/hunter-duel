/* ===== PLAYING BY LINK, NO ACCOUNT NEEDED =====
   Used when the game runs on an ordinary web address (not on claude.ai). The two browsers connect straight to each
   other with WebRTC. PeerJS's free public service only introduces them; it does not carry the fight unless the two
   networks refuse a direct connection. This file offers the same calls as the claude.ai room, so net.js works on both. */
const P2P=!window.claude?.use&&!/claude/.test(location.hostname);
const CODE=/^[A-HJ-NP-Z2-9]{6}$/,LETTERS='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function p2pRoom(){
  const rand=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(v=>LETTERS[v%LETTERS.length]).join('');
  const id=rand(12).toLowerCase(),me=p=>Object.freeze({peer:id,by:null,isMe:true,sameTab:true,kind:'viewer',guest:false,presence:p,updatedAt:Date.now()});
  let role='',code='',peer=null,conn=null,other=null,mine={},dirty=false,seq=0,rx=0,heard=0,sentAt=0,tries=0,timer=0,run=0,status='',snap=[me({})],queued=false;const subs=[];
  const change=()=>{snap=Object.freeze(other?[me(mine),other]:[me(mine)]);if(!queued){queued=true;setTimeout(()=>{queued=false;for(const f of subs)f({peers:snap})},16)}};
  const say=s=>{if(s!==status){status=s;change()}},later=(f,ms)=>{clearTimeout(timer);const r=run;timer=setTimeout(()=>r===run&&f(),ms)};
  const load=()=>window.Peer?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='js/peerjs.min.js';s.onload=ok;s.onerror=()=>{s.remove();no()};document.head.append(s)});
  const waiting=()=>say(location.protocol==='file:'?'Your code is '+code+'. Your friend types it in their copy of the game. Keep this open.':'Send your friend the link, or the code '+code+'. They show up here when they open it. Keep this page open.');
  function drop(){const c=conn;conn=null;other=null;rx=0;try{c?.close()}catch{}change()}
  function lost(){drop();if(role==='host')waiting();else if(role==='guest'){say('Connection lost. Trying again…');later(dial,1500)}}
  function attach(c){
    conn=c;rx=0;heard=Date.now();
    c.on('open',()=>{if(conn!==c)return;tries=0;heard=Date.now();dirty=true;say('Connected. Waiting for your friend’s game…')});
    c.on('data',m=>{
      if(conn!==c||!m||typeof m!=='object')return;
      if(m.full){say('That duel already has two players.');drop();later(dial,5000);return}
      if(typeof m.id!=='string'||!/^[a-z0-9]{12}$/.test(m.id)||m.id===id||!Number.isFinite(m.n)||m.n<=rx||!m.p||typeof m.p!=='object'||Array.isArray(m.p))return;
      rx=m.n;heard=Date.now();other=Object.freeze({peer:m.id,by:null,isMe:false,sameTab:false,kind:'viewer',guest:true,presence:Object.freeze(m.p),updatedAt:heard});change();
    });
    c.on('close',()=>conn===c&&lost());c.on('error',()=>conn===c&&lost());
  }
  async function start(r,c){                                // r = 'host' or 'guest'
    run++;clearTimeout(timer);drop();try{peer?.destroy()}catch{}peer=null;role=r;code=c;tries=0;
    try{r==='host'?sessionStorage.setItem('hunter-duel-code',c):sessionStorage.removeItem('hunter-duel-code')}catch{}
    r==='host'?waiting():say('Connecting to your friend…');change();open();
  }
  async function open(){
    const r=run;try{await load()}catch{if(r===run){say('Could not load the online part. Trying again…');later(open,4000)}return}
    if(r!==run)return;
    const p=peer=new Peer(role==='host'?'hunterduel-'+code:'hunterduel-g-'+rand(14),{...PEER_OPTIONS,debug:0}),mineNow=()=>r===run&&peer===p;
    p.on('open',()=>{if(!mineNow())return;role==='host'?conn||waiting():conn||dial()});
    p.on('connection',c=>{
      if(!mineNow()||role!=='host'){c.close();return}
      if(conn&&other&&conn.peer!==c.peer&&Date.now()-heard<2500){c.on('open',()=>{c.send({full:1});setTimeout(()=>c.close(),500)});return}
      if(conn)drop();attach(c);
    });
    p.on('disconnected',()=>{if(mineNow()&&!p.destroyed)setTimeout(()=>{if(mineNow()&&p.disconnected&&!p.destroyed)p.reconnect()},1500)});
    p.on('error',e=>{
      if(!mineNow())return;const t=e?.type;
      if(t==='browser-incompatible'){role='';say('This browser cannot play online. Try Chrome, Edge, Firefox or Safari.');return}
      if(t==='peer-unavailable'){drop();say('Your friend’s game is not open yet. Waiting for them…');later(dial,3000);return}
      if(t==='webrtc')return;
      if(conn?.open)return;                                 // the fight itself does not need the introduction service
      if(t!=='unavailable-id')say('Could not reach the connection service. Trying again…');
      if(p.destroyed||t==='unavailable-id'){try{p.destroy()}catch{}peer=null;later(open,3500)}
    });
  }
  function dial(){
    if(role!=='guest')return;if(!peer||peer.destroyed){open();return}
    if(peer.disconnected){try{peer.reconnect()}catch{}later(dial,2000);return}
    drop();const c=peer.connect('hunterduel-'+code,{reliable:false,serialization:'json'});if(!c){later(dial,3000);return}
    attach(c);later(()=>{if(conn===c&&!c.open){tries++;say(tries>1?'The two networks will not connect. Try other Wi‑Fi or mobile data on one side.':'Still connecting…');dial()}},12000);
  }
  setInterval(()=>{
    const now=Date.now();if(conn?.open){
      if((dirty||now-sentAt>1000)&&!(conn.dataChannel?.bufferedAmount>65536)){dirty=false;sentAt=now;try{conn.send({id,n:++seq,p:mine})}catch{}}
      if(other&&now-heard>7000){other=null;status='Your friend went quiet. Waiting for them to come back…';change()}
      if(now-heard>20000)lost();
    }},33);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&peer?.disconnected&&!peer.destroyed)try{peer.reconnect()}catch{}});
  addEventListener('pagehide',e=>{if(!e.persisted)try{peer?.destroy()}catch{}});
  return {
    peers:()=>snap,connected:()=>true,onConnection:f=>{setTimeout(()=>f(true),0)},onPeers:f=>{subs.push(f);change()},
    presence:async patch=>{const m={...mine};for(const k in patch)patch[k]===null?delete m[k]:m[k]=patch[k];mine=m;dirty=true;change()},
    status:()=>status,role:()=>role,joined:()=>!!other,
    invite(){if(role!=='host')start('host',rand(6));return location.protocol==='file:'?code:location.href.split('#')[0]+'#'+code},
    join(c){c=String(c).toUpperCase().replace(/[^A-Z0-9]/g,'');if(!CODE.test(c)){say('A code has 6 letters or numbers. Check it and try again.');return false}start('guest',c);return true},
    resume(){let c='';try{c=sessionStorage.getItem('hunter-duel-code')||''}catch{}const h=location.hash.slice(1).toUpperCase();if(CODE.test(h))this.join(h);else if(CODE.test(c))start('host',c)},
  };
}
