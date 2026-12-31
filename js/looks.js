/* ===== LOOKS: painting the characters, and the Edit look window =====
   A look is [character, style, hair, skin, outfit, accent, power]; the numbers point into KITS and SWATCH. */
const $=i=>document.getElementById(i);
const PARTS=['hair','skin','outfit','accent','power'],LOOKMAX=[KITS.length,4,...PARTS.map(p=>SWATCH[p].length)];
const cleanLook=l=>LOOKMAX.map((m,i)=>{const v=Array.isArray(l)?+l[i]:0;return Number.isInteger(v)&&v>=0&&v<m?v:0});
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),pack32=(r,g,b)=>(255<<24|b<<16|g<<8|r)>>>0;
/* same four shades as blender/build_models.py: shadows lean violet, highlights lean warm */
const shade=(h,n)=>{const k=[.42,.68,1,1.25][n];return pack32(...rgb(h).map((v,i)=>Math.min(255,v*k+(k<1?(1-k)*[34,18,58][i]:0)+(k>1?18:0)|0)))};
const trimOf=h=>{const c=rgb(h),light=c[0]*.3+c[1]*.6+c[2]*.1>150;return '#'+c.map(v=>Math.round(light?v*.74:v+(255-v)*.2).toString(16).padStart(2,'0')).join('')};
const RAW={},CAST=[];
function loadArt(){return Promise.all(Object.keys(ART).map(n=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>{RAW[n]={img:i,z:ART[n].z};ok()};i.onerror=()=>no(n);i.src='data:image/png;base64,'+ART[n].d})))}
function pixels(n,x=0,y=0,w=RAW[n].img.width,h=RAW[n].img.height){const c=document.createElement('canvas');c.width=w;c.height=h;const q=c.getContext('2d',{willReadFrequently:true});q.drawImage(RAW[n].img,-x,-y);return [c,q,q.getImageData(0,0,w,h)]}
const paintBody=(l,...box)=>paintParts(KITS[l[0]].id+l[1],l,...box);
function paintParts(n,l,...box){                           // red says which part, green says how bright
  const [,,hair,skin,outfit,accent,power]=l,[c,q,d]=pixels(n,...box),o=SWATCH.outfit[outfit][1],pal=[],a=new Uint32Array(d.data.buffer);
  [SWATCH.hair[hair][1],SWATCH.skin[skin][1],o,trimOf(o),SWATCH.accent[accent][1],SWATCH.power[power][4],...RAW[n].z.map(h=>h[0]==='p'?SWATCH.power[power][+h[1]]:h)].forEach((h,i)=>{for(let j=0;j<4;j++)pal[i*4+j]=shade(h,j)});for(let j=0;j<4;j++)pal[60+j]=pack32(22,14,30);
  for(let i=0;i<a.length;i++)if(a[i]>>>24)a[i]=pal[(a[i]>>4&15)*4+(a[i]>>14&3)];
  q.putImageData(d,0,0);return c;
}
const MASTER=['#ffffff','#c9fff0','#5fe3cb','#2a8f96'].map(rgb);
function paintPower(n,power){
  const [c,q,d]=pixels('fx_'+n),a=new Uint32Array(d.data.buffer),to=SWATCH.power[power].slice(3).map(rgb),seen=new Map();
  for(let i=0;i<a.length;i++){const v=a[i];if(!(v>>>24))continue;let t=seen.get(v);if(t===undefined){const p=[v&255,v>>8&255,v>>16&255];let b=0,e=1e9;MASTER.forEach((m,j)=>{const z=m.reduce((s,x,y)=>s+(x-p[y])**2,0);if(z<e){e=z;b=j}});t=(v&0xff000000|to[b][2]<<16|to[b][1]<<8|to[b][0])>>>0;seen.set(v,t)}a[i]=t}
  q.putImageData(d,0,0);return c;
}
/* makes the hunters of a match or a party: pictures under h0, h1, h2 and h3 */
function cast(looks){
  looks=looks.map(cleanLook);CAST.length=Math.min(CAST.length,looks.length);
  looks.forEach((l,i)=>{while(looks.some((q,j)=>j<i&&q[6]===l[6]))l[6]=(l[6]+3)%SWATCH.power.length});      // never two of the same power colour
  looks.forEach((l,i)=>{
    const id='h'+i,key=l.join();if(CAST[i]?.key===key)return;const K=KITS[l[0]],P=SWATCH.power[l[6]];CAST[i]={...K,id,kit:K.id,key,look:l,color:P[1],bg:P[2]};
    IMG[id]=paintBody(l);SHEETS[id]=HUNTER_SHEET;TINT[id+'_w']=tint(IMG[id],'#ffffff',.85);TINT[id+'_g']=tint(IMG[id],P[1],.75);TINT[id+'_c']=tint(IMG[id],'#8fdcff',.42);TINT[id+'_h']=tint(IMG[id],'#ff8a3c',.42);
    for(const n in POWERFX){delete FX['fx_'+n+'_'+id]}for(const n of K.fx){const f='fx_'+n+'_'+id;FX[f]=POWERFX[n];IMG[f]=paintPower(n,l[6])}
    if(K.id==='sword')for(const k in SHADOWS)TINT[k+'_'+id]=tint(IMG[k],P[2],.78);
  });
}
const face=(c,l)=>{const x=c.getContext('2d');x.clearRect(0,0,26,26);if(loaded)x.drawImage(paintBody(l,19,l[0]&&!l[1]?5:8,26,26),0,0)};
const HERO=[{},{}],hero=i=>{const l=lookOf(i),k=l.join();if(HERO[i].k!==k)HERO[i]={k,c:paintBody(l)};return HERO[i].c};      // full sheets for the menu

/* ---------- Edit look ---------- */
let editing=-1,tab='looks',before=null;
const TABS=()=>[['looks','Ready-made'],['style',KITS[O.kit[editing]].id==='sword'?'Hair style':'Head'],['hair','Hair'],['skin','Skin'],['outfit','Outfit'],['accent',KITS[O.kit[editing]].accent],['power','Powers']];
function editLook(i){if(!loaded)return;editing=i;$('edit').hidden=false;drawEdit();$('eDone').focus({preventScroll:true})}
function closeEdit(){if(editing<0)return;const i=editing;editing=-1;$('edit').hidden=true;store();menu();$('c'+i).querySelector('.look')?.focus({preventScroll:true})}
function setLook(l){O.looks[editing][O.kit[editing]]=cleanLook([O.kit[editing],...l]).slice(1);store();drawEdit()}
function drawEdit(){
  const l=lookOf(editing),K=KITS[l[0]],at=tab==='style'?1:PARTS.indexOf(tab)+2;$('eName').textContent=K.name;
  $('eTabs').innerHTML=TABS().map(([k,n])=>`<button data-t="${k}" aria-pressed="${k===tab}">${n}</button>`).join('');
  const box=$('eGrid'),pic=tab==='looks'||tab==='style';box.className=pic?'pics':'';box.replaceChildren(...(tab==='looks'?K.looks.map(q=>[q[0],q.slice(1)]):tab==='style'?K.styles.map((n,j)=>[n,Object.assign([...l].slice(1),{0:j})]):SWATCH[tab].map((q,j)=>[q[0],Object.assign([...l].slice(1),{[at-1]:j}),q[tab==='power'?5:1]])).map(([name,look,colour])=>{
    const b=document.createElement('button');b.setAttribute('aria-pressed',look.join()===l.slice(1).join());b.setAttribute('aria-label',name);b.title=name;
    if(pic){const c=mk(26,26);face(c,[l[0],...look]);b.append(c,name)}else{b.style.setProperty('--sw',colour);b.className='sw'}
    b.onclick=()=>{wake();SFX.pick();const n=[...box.children].indexOf(b);setLook(look);box.children[n]?.focus({preventScroll:true})};return b}));
}
function drawPreview(){                                    // turns slowly, so the back shows too
  const c=$('ePic').getContext('2d'),A=HUNTER_SHEET,d=calm?1:(tick/34|0)%8,f=d>4,row=A.run[0]+(calm?0:(tick/6|0)%6);c.clearRect(0,0,64,58);c.save();if(f){c.translate(64,0);c.scale(-1,1)}c.drawImage(hero(editing),(f?8-d:d)*64,row*64,64,58,0,6,64,58);c.restore();
}
$('eTabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;tab=b.dataset.t;wake();SFX.pick();drawEdit();$('eTabs').querySelector('[aria-pressed=true]').focus({preventScroll:true})};
$('eRandom').onclick=()=>{wake();SFX.pick();setLook(LOOKMAX.slice(1).map(m=>Math.floor(Math.random()*m)))};
$('eDone').onclick=()=>{SFX.pick();closeEdit()};
addEventListener('keydown',e=>{if(e.code==='Escape'&&editing>=0)closeEdit()});
