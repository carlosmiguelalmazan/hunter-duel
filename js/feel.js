/* ===== HOW HITS FEEL: damage numbers, hit counter, and the full-power close-up =====
   Only pictures: nothing here changes the fight. It is fed by events (playEv in net.js), so every screen shows the same. */
/* 7x9 pixel letters: one number per row, 64 = leftmost pixel */
const GLYPH={0:[62,127,99,99,99,99,99,127,62],1:[28,60,124,28,28,28,28,127,127],2:[62,127,99,7,14,28,56,127,127],3:[126,127,3,30,31,3,3,127,126],4:[15,31,59,115,99,127,127,3,3],
 5:[127,127,96,126,127,3,99,127,62],6:[62,126,96,126,127,99,99,127,62],7:[127,127,7,14,14,28,28,56,56],8:[62,127,99,62,127,99,99,127,62],9:[62,127,99,99,127,63,3,63,62],
 B:[126,127,99,126,127,99,99,127,126],E:[127,127,96,124,124,96,96,127,127],K:[99,102,108,120,120,108,102,99,99],R:[126,127,99,99,127,126,110,103,99],
 '+':[0,28,28,127,127,127,28,28,0],A:[28,62,119,99,99,127,127,99,99],H:[99,99,99,127,127,99,99,99,99],I:[63,63,12,12,12,12,12,63,63],L:[96,96,96,96,96,96,96,127,127],
 O:[62,127,99,99,99,99,99,127,62],S:[63,127,96,126,63,3,3,127,126],T:[63,63,12,12,12,12,12,12,12]};
/* colour of the top and the bottom of a number */
const NUMC={n:['#ffffff','#cfc6e4'],c:['#fff6b8','#ffb52e'],me:['#ffb3aa','#ff3148'],pal:['#e8b8c4','#b0687c'],h:['#dcffc4','#4fdc76'],b:['#ffffff','#7fd8ff']};
const WORDS=new Map();
function word(v,c){                                        // slanted, with a dark outline; painted once, then reused
  const key=c+v;let k=WORDS.get(key);if(k)return k;if(WORDS.size>300)WORDS.clear();
  k=mk(v.length*8+4,12);const x=k.getContext('2d'),at=(i,j)=>i*8+((8-j)/3|0);
  for(const ink of[1,0])for(let i=0;i<v.length;i++)(GLYPH[v[i]]||[]).forEach((r,j)=>{for(let b=0;b<7;b++)if(r&(64>>b)){x.fillStyle=ink?'#17111f':NUMC[c][j<4?0:1];ink?x.fillRect(at(i,j)+b,j,3,4):x.fillRect(at(i,j)+b+1,j+1,1,1)}});
  WORDS.set(key,k);return k;
}
/* x is the middle, or the left (side 0) or right (side 1) end */
function drawWord(v,c,x,y,s,side=-1){const k=word(v,c),w=k.width*s;cx.drawImage(k,Math.round(side<0?x-w/2:side?x-w:x),Math.round(y),w,k.height*s);return w}

let talkT=0,said=[],cut=null,bursts=[],combos=[],totals=[],numN=0;          // cut = {i, t, whole}, combos and totals = one for each hunter
const cutEnd=()=>{const M=(F[cut.i]?.h.moves||MOVES).raise;return RULES.cut+M.wind+M.life+24},mine=i=>i===meI()||twoP(),hasCut=f=>!!RAW['cut_'+f.h.kit+f.h.look[1]];
function clearFeel(){nums=[];bursts=[];combos=[];totals=[];cut=null;talkT=0;$('talk').hidden=true}
function showNum([,x,y,v,kind,who,by,ult]){
  who=N(who??-1);by=N(by??-1);v=String(v).slice(0,5);kind=kind==='c'||kind==='h'||kind==='b'?kind:'n';
  const hurt=who>=0&&kind!=='h'&&(D||mine(who)),c=hurt?mine(who)?'me':'pal':kind;
  nums.push({x:N(x)+(numN++*2%5-2)*9,y:N(y),v,c,s:kind==='b'?3:kind==='c'?2:1,t:0});if(nums.length>60)nums.shift();
  if(kind==='h'||!F[by])return;
  const k=combos[by]??={n:0,t:0};k.n=k.t<RULES.combo?k.n+1:1;k.t=0;
  if(ult&&totals[by])totals[by].sum+=N(v);
}
function startCut(i){
  const f=F[i];if(!f)return;const M=f.h.moves.raise;totals[i]={sum:0,t:0,show:0,end:M.wind+M.life+6};
  if(!D||mine(i))trashTalk(i);
  if(hasCut(f)&&(!D||mine(i)))cut={i,t:0,whole:!(D&&net)};      // in a party the fight goes on, so only your own close-up shows, and it is smaller
}
const TALKSEED=Math.floor(Math.random()*99);
/* the lines come in turn, starting somewhere else each time; online both screens start at the same one */
function trashTalk(i){
  const f=F[i],l=TALK[f.h.kit],n=said[i]=(said[i]??-1)+1,o=rival(f),foe=D?o.d?.name||'monster':nameOf(1-i),e=$('talk'),whole=!(D&&net);
  e.textContent=l[((net?net.q%99:TALKSEED)+i*2+n)%l.length].replace('{foe}',foe);e.style.setProperty('--c',f.h.color);
  const s=whole?W>560&&H>300?3:2:1;e.style.top=(hasCut(f)?((whole?.47:.34)+(whole?26*s:23)/H)*100+(!whole?1:H<300?-6:3):24).toFixed(1)+'%';e.style.setProperty('--y',whole?'-50%':'0%');e.hidden=true;void e.offsetWidth;e.hidden=false;talkT=RULES.cut+36;
}
function burstWeb(i,x,y){if(F[i])bursts.push({i,x,y,t:0})}
function stepFeel(){                                       // full power is timed in fight time, so it waits whenever the fight is held still
  const held=stop>0;
  nums=nums.filter(n=>++n.t<46);bursts=bursts.filter(r=>++r.t<30);if(cut&&(!held||cut.t<=RULES.cut)&&++cut.t>cutEnd())cut=null;if(talkT&&!--talkT)$('talk').hidden=true;for(const k of combos)if(k)k.t++;
  totals.forEach((q,i)=>{if(!q)return;if(!held)q.t++;if(q.show)q.show++;else if(q.t>=q.end||mode==='won'||mode==='ko')q.show=1;if(q.show>110||q.show&&!q.sum)totals[i]=null});
}

/* ---------- on the field ---------- */
function drawNums(){for(const n of nums){const pop=calm||n.t>3?0:1,s=n.s+pop;cx.globalAlpha=n.t>38?(46-n.t)/8:1;drawWord(n.v,n.c,n.x,n.y-(n.t<12?n.t*1.3:16+(n.t-12)*.2)-5*s,s)}cx.globalAlpha=1}
/* the place goes dark around the fighters while full power is used; returns how dark */
function drawDim(X,Y){
  if(!cut)return 0;const end=cutEnd(),a=(cut.whole?.72:.4)*clamp(Math.min(cut.t/8,(end-cut.t)/26),0,1);cx.globalAlpha=a;cx.fillStyle='#0a0614';cx.fillRect(X,Y,W,H);if(cut.t>RULES.cut+20){cx.globalAlpha=a*.4;cx.fillStyle=SWATCH.power[F[cut.i].h.look[6]][6];cx.fillRect(X,Y,W,H)}cx.globalAlpha=1;return a;
}
const shadeOf=k=>TINT[k+'_d']??=tint(IMG[k],'#0a0614',.6);
/* Thousand Cuts: lines of light that stay in the air until they all burst. t = ticks since they began, out = ticks since the burst */
const CUTN=30;
function webLines(x,y,P,t,out,seed){
  for(let i=0;i<CUTN;i++){
    const age=t-2-i*1.5;if(age<0)continue;const a=rnd(seed+i)*Math.PI,off=(rnd(seed+i+60)-.5)*92,len=74+rnd(seed+i+30)*78,grow=Math.min(1,age/3),c=Math.cos(a),n=Math.sin(a)*.8,mx=x-n*off,my=y-14+c*off*.62;
    const fade=out<0?1:Math.max(0,1-out/16),hot=out>=0&&out<5||age<5,wide=out>=0?1+Math.max(0,4-out)*.9:age<5?2:1,step=2/Math.max(Math.abs(c),Math.abs(n)),flat=Math.abs(c)>Math.abs(n),jump=out>0?out*(1+rnd(seed+i+90)*2.4)*(i&1?1:-1):0;
    for(const [col,w] of[[P[5],wide+2],[hot?'#fff':P[4],wide]]){cx.fillStyle=col;cx.globalAlpha=fade*(w>wide?.45:1);const z=Math.max(1,Math.round(w));cx.beginPath();
      for(let q=-len;q<-len+2*len*grow;q+=step){if(out>2&&rnd(i*50+(q|0)>>3)<out/16)continue;const v=Math.abs(q)>len*.72?1:z,X=Math.round(mx+c*q-n*jump),Y=Math.round(my+n*q+c*jump*.6);flat?cx.rect(X,Y-(v>>1),2,v):cx.rect(X-(v>>1),Y,v,2)}cx.fill()}
  }
  cx.globalAlpha=1;
}
/* Burning World: the mage throws a spark, a ring of fire closes in around the enemy, then everything burns */
function flames(list,P,c=cx){                              // list of [x, y, half width, height, seed]; all share four layers, so neighbours melt into one fire
  const T=calm?0:tick,L=[[1,1,P[6]],[.8,.86,P[5]],[.52,.6,P[4]],[.26,.34,P[3]]].map(([w,h,k])=>[w,h,k,new Path2D]);
  for(const [x,y,w,h,n] of list){const tall=h*(.86+.14*Math.sin(T*.42+n*9));if(tall<2)continue;
    for(const [kw,kh,,q] of L)for(let j=0,m=tall*kh;j<m;j+=2){const p=j/m,b=Math.round(w*kw*(p<.28?1.12*(p/.28)**.45:1.12*((1-p)/.72)**.85));if(b>0)q.rect(Math.round(x+Math.sin(T*.24+n*6+j*.13)*w*.42*(j/tall))-b,Math.round(y-j)-2,b*2,2)}}
  for(const [,,k,q] of L){c.fillStyle=k;c.fill(q)}
}
const FIRERING=24;
function embers(P){                                        // rise over the whole screen while the fire burns
  for(let i=0;i<40;i++){const q=(tick*(calm?0:.005+rnd(i)*.008)+rnd(i+9))%1;cx.fillStyle=i%3?P[4]:P[5];cx.globalAlpha=1-q;cx.fillRect(Math.round(camX+(rnd(i+40)*W+Math.sin(q*9+i)*9+W)%W),Math.round(camY+(1-q)*(H+8)-4),i%4?1:2,2)}cx.globalAlpha=1;
}
function drawFire(s,P,back){
  const shut=clamp((s.t-s.life+18)/16,0,1),r=s.M.radius*(1-.68*shut),list=[];
  if(back){cx.globalAlpha=1;disc(s.x,s.y,r,P[6],.5*clamp(s.t/20,0,1),.8);disc(s.x,s.y,r*(.55+.12*Math.sin(calm?0:tick*.2)),P[5],.35*clamp(s.t/20,0,1),.8)}
  else if(s.t<9){                                          // the spark that lights it
    const n=26,x=s.by.x,y=s.by.y-20;for(let i=0;i<n;i++){const p=i/n;if(p>s.t/5||p<(s.t-4)/5)continue;const z=2+p*4|0,X=Math.round(x+(s.x-x)*p),Y=Math.round(y+(s.y-y)*p);cx.fillStyle=P[5];cx.fillRect(X-z,Y-z,z*2,z*2);cx.fillStyle=P[3];cx.fillRect(X-(z>>1),Y-(z>>1),z,z)}}
  for(let i=0;i<FIRERING;i++){                             // two flames run around the ring and meet
    const at=3+Math.abs(i-FIRERING/2)*2.6,g=clamp((s.t-at)/6,0,1),a=i/FIRERING*6.283+1.571,y=Math.sin(a)*r*.8;if(g&&y<0===back)list.push([s.x+Math.cos(a)*r,s.y+y+4,8+rnd(i)*3,(22+rnd(i+7)*12+s.t*.16+shut*30)*g,i])}
  for(let k=0;k<8;k++){const q=s.t-s.M.fall-k*s.M.every+3;if(q<0||q>14)continue;const a=k*2.4,d=k%3*13,y=Math.sin(a)*d*.8;if(y<0===back)list.push([s.x+Math.cos(a)*d,s.y+y+6,11,64*Math.sin(Math.min(1,q/14)*3.14),k+40])}      // one burst from the floor with every hit
  list.sort((a,b)=>a[1]-b[1]);flames(list,P);
}
function burnAll(r,P){
  const p=r.t/30,list=[];if(!calm&&r.t<4){cx.globalAlpha=.55*(1-r.t/4);cx.fillStyle=P[3];cx.fillRect(Math.round(camX)-20,Math.round(camY)-20,W+40,H+40);cx.globalAlpha=1}
  for(const [n,far,tall] of[[16,120,74],[10,62,104]])for(let i=0;i<n;i++){const a=i/n*6.283+n,d=14+far*(1-(1-p)**2.4);list.push([r.x+Math.cos(a)*d,r.y+Math.sin(a)*d*.72+10,(15+rnd(i+n)*7)*(1-p*.6),(tall+rnd(i+n+3)*34)*Math.sin(Math.min(1,p*1.12+.22)*3.14),i+n])}
  list.push([r.x,r.y+12,26*(1-p),170*Math.sin(Math.min(1,p*1.1+.25)*3.14),3]);list.sort((a,b)=>a[1]-b[1]);flames(list.filter(f=>f[3]>2),P);
}
/* sparks that fly out of the middle and fall */
function pieces(r,P,n,z,edge=1){
  const p=1-r.t/30;for(let i=0;i<n;i++){const a=rnd(i+3)*6.283,v=1.4+rnd(i+33)*4,q=Math.max(1,Math.round((2+rnd(i+63)*z)*p)),d=v*r.t*(1-r.t/75),x=Math.round(r.x+Math.cos(a)*(16+d)),y=Math.round(r.y-8+Math.sin(a)*(12+d)*.8-Math.sin(r.t/30*3.14)*(8+rnd(i+93)*46));
    cx.globalAlpha=Math.min(1,p*2);if(edge){cx.fillStyle='#17111f';cx.fillRect(x-q-1,y-q-1,q*2+2,q*2+2)}cx.fillStyle=i%3?P[4]:'#fff';cx.fillRect(x-q,y-q,q*2,q);cx.fillStyle=P[5];cx.fillRect(x-q,y,q*2,q)}cx.globalAlpha=1;
}
/* Dragonfall: a circle on the ground and one in the sky, arrows between them, then the dragon arrow */
const SKY=98;
function ring(x,y,r,P,turn){                               // two rings and a turning star, drawn in dots
  for(const [q,c,z] of[[r,P[4],2],[r-6,P[5],1]])for(let i=0,n=q*1.6|0;i<n;i++){const a=i/n*6.283;cx.fillStyle=c;cx.fillRect(Math.round(x+Math.cos(a)*q),Math.round(y+Math.sin(a)*q*.62),2*z,z)}
  cx.fillStyle=P[4];for(let k=0;k<6;k++){const a=turn+k*1.0472,b=a+2.0944,q=r-6;for(let i=0;i<=22;i++){const p=i/22;cx.fillRect(Math.round(x+(Math.cos(a)*(1-p)+Math.cos(b)*p)*q),Math.round(y+(Math.sin(a)*(1-p)+Math.sin(b)*p)*q*.62),2,1)}}
}
function drawVolley(s,P,back){
  const r=s.M.radius*clamp(s.t/8,0,1),turn=calm?0:s.t*.03;if(back){ring(s.x,s.y,r,P,turn);return}
  ring(s.x,s.y-SKY,r*.8,P,-turn);
  for(let i=0;i*1.5+4<s.t&&i<60;i++){const t=s.t-4-i*1.5;if(t>10)continue;const a=rnd(i+11)*6.283,q=Math.sqrt(rnd(i+71))*s.M.radius*.85,x=Math.round(s.x+Math.cos(a)*q),y=s.y+Math.sin(a)*q*.62;
    if(t<6){const Y=Math.round(y-SKY*(1-t/6));cx.fillStyle=P[5];cx.globalAlpha=.6;cx.fillRect(x-1,Y-40,3,30);cx.globalAlpha=1;cx.fillStyle=P[4];cx.fillRect(x-1,Y-18,3,12);cx.fillStyle='#fff';cx.fillRect(x,Y-20,1,18);cx.fillRect(x-2,Y-7,5,3);cx.fillRect(x-1,Y-4,3,3)}
    else{const w=(t-5)*3|0;cx.fillStyle=t<8?'#fff':P[4];cx.fillRect(x-w,Math.round(y),w*2,1);cx.fillRect(x-(w>>1),Math.round(y)-2,w,1)}}
  const g=(s.t-s.life+14)/14;if(g>0){cx.globalAlpha=.35*g;cx.fillStyle=P[4];cx.fillRect(Math.round(s.x)-9,Math.round(s.y-260),18,260);cx.globalAlpha=1;effect('fx_dragon_'+s.by.h.id,s.t/3%3|0,0,s.x,s.y-16-(1-g)*220,1.6)}
}
function drawWeb(s,back){
  const P=SWATCH.power[s.by.h.look[6]],kit=s.by.h.kit;
  if(kit==='mage'){drawFire(s,P,back);if(!back)embers(P)}else if(kit==='archer')drawVolley(s,P,back);else if(!back)webLines(s.x,s.y,P,s.t,-1,Math.round(s.x)%97);
}
function drawBurst(r,P){
  const kit=F[r.i].h.kit;
  if(kit==='sword'){if(r.t<17)webLines(r.x,r.y,P,99,r.t,Math.round(r.x)%97);return}
  if(kit==='mage'){burnAll(r,P);pieces(r,P,34,1,0);return}
  const w=Math.round(30*(1-r.t/22));if(w>0){for(const [c,z,a] of[[P[5],w,.5],[P[4],w*.6,.8],['#fff',w*.3,1]]){cx.globalAlpha=a;cx.fillStyle=c;cx.fillRect(Math.round(r.x-z),Math.round(r.y-300),Math.round(z*2),300)}cx.globalAlpha=1}       // pillar of light
  cx.globalAlpha=clamp(1-r.t/24,0,1);ring(r.x,r.y,30+r.t*4,P,r.t*.05);cx.globalAlpha=1;pieces(r,P,26,2);
}
function drawWebs(){
  for(const s of shots)if(s.k==='web')drawWeb(s,false);
  for(const r of bursts){const P=SWATCH.power[F[r.i].h.look[6]];if(!calm&&r.t<6){cx.globalAlpha=.4*(1-r.t/6);disc(r.x,r.y-8,96,P[4],.45*(1-r.t/6),.8)}drawBurst(r,P)}
}

/* ---------- close-up and counters, fixed to the screen ---------- */
const CUTS=new Map(),cutOf=h=>{let c=CUTS.get(h.key);if(!c){if(CUTS.size>5)CUTS.clear();const p=paintParts('cut_'+h.kit+h.look[1],h.look);CUTS.set(h.key,c=[p,stark(p)])}return c};
function stark(p){                                         // only black and white, split at the average brightness
  const c=mk(p.width,p.height),x=c.getContext('2d');x.drawImage(p,0,0);const d=x.getImageData(0,0,c.width,c.height),a=d.data,lum=i=>a[i]*.3+a[i+1]*.6+a[i+2]*.1;let sum=0,n=0;
  for(let i=0;i<a.length;i+=4)if(a[i+3]){sum+=lum(i);n++}for(let i=0;i<a.length;i+=4)if(a[i+3])a[i]=a[i+1]=a[i+2]=lum(i)>sum/n?255:0;x.putImageData(d,0,0);return c;
}
function drawCut(){
  if(!cut||cut.t>RULES.cut)return;const f=F[cut.i],t=cut.t,L=RULES.cut,[pic,flat]=cutOf(f.h),P=SWATCH.power[f.h.look[6]],left=!cut.whole||cut.i===0;
  const s=cut.whole?W>560&&H>300?3:2:1,full=cut.whole?52*s:46,h=Math.round(full*(calm?1:clamp(Math.min(t/6,(L-t)/5),0,1))),mid=Math.round(cut.whole?H*.47:H*.34),top=mid-(h>>1);if(h<2)return;
  const flash=!calm&&cut.whole&&t>=L-12&&t<L-7;             // one black and white frame just before the strike
  if(flash){cx.fillStyle='#000';cx.fillRect(0,0,W,H)}
  cx.save();cx.beginPath();cx.moveTo(0,top+6);cx.lineTo(W,top-6);cx.lineTo(W,top+h-6);cx.lineTo(0,top+h+6);cx.closePath();cx.clip();
  if(!flash){
    cx.fillStyle=P[2];cx.fillRect(0,top-6,W,h+12);
    for(let i=0;i<34;i++){const w=30+rnd(i)*90,x=((rnd(i+50)*(W+200)+(calm?0:t*(5+rnd(i+20)*9)*(left?1:-1)))%(W+200)+W+200)%(W+200)-100;cx.fillStyle=i%4?P[6]:P[5];cx.globalAlpha=i%4?.75:.5;cx.fillRect(Math.round(x),Math.round(top-6+rnd(i+80)*(h+12)),w|0,i%3+1)}cx.globalAlpha=1;
  }
  const slide=calm?0:Math.round((1-clamp(t/9,0,1))**2*W*.6-t*.25),w=160*s,x=Math.round(W*.5-w/2)+(left?-slide:slide),y=Math.round(mid-44*s);
  cx.drawImage(flash?flat:pic,x,y,w,80*s);
  if(!flash&&!calm&&t>14&&t<34){                            // light runs along the blade and over the eyes
    const q=(t-14)/20,gx=-60+q*(W+120);cx.fillStyle='#fff';for(const [o,z,a] of[[0,10,.85],[16,4,.6]]){cx.globalAlpha=a;cx.beginPath();cx.moveTo(gx+o+26,top-8);cx.lineTo(gx+o+26+z,top-8);cx.lineTo(gx+o-26+z,top+h+8);cx.lineTo(gx+o-26,top+h+8);cx.fill()}cx.globalAlpha=1}
  cx.restore();
  if(!flash)for(const [c,o,z] of[['#17111f',-2,6],[P[4],0,2]]){cx.fillStyle=c;for(let i=0;i<W;i+=4){const d=Math.round(6-12*i/W);cx.fillRect(i,top+d+o-1,4,z);cx.fillRect(i,top+h+d+o-1,4,z)}}
}
function drawCombo(){
  if(mode==='done')return;
  for(let i=0;i<F.length;i++){
    if(!mine(i))continue;const side=twoP()?i:0,x=side?W-9:9,y=Math.round(H*(H>W?.3:.36)),k=combos[i],q=totals[i];
    if(k&&k.n>1&&k.t<RULES.combo){
      const v=String(Math.min(999,k.n)),s=!calm&&k.t<4?3:2,w=v.length*16+50,left=1-k.t/RULES.combo;cx.globalAlpha=clamp((RULES.combo-k.t)/14,0,1);
      cx.fillStyle='#8d1b34';for(let j=0;j<14;j++)cx.fillRect(side?x-w-9+j:x-9,y+7+j,w+9-j,1);cx.fillStyle='#e23350';cx.fillRect(side?x-Math.round(w*left):x,y+22,Math.round(w*left),2);
      const a=side?drawWord('HITS','c',x,y+9,1,1):drawWord(v,'n',x,y-(s-2)*5,s,0);side?drawWord(v,'n',x-a,y-(s-2)*5,s,1):drawWord('HITS','c',x+v.length*8*s+6,y+9,1,0);cx.globalAlpha=1}
    if(q?.show&&q.sum){const o=calm?0:Math.round((1-Math.min(1,q.show/8))**2*90)*(side?1:-1);cx.globalAlpha=clamp((110-q.show)/14,0,1);drawWord('TOTAL','c',x+o,y+29,1,side);drawWord(String(q.sum),'n',x+o,y+40,2,side);cx.globalAlpha=1}
  }
}
