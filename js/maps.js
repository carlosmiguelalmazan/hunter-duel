/* ===== MAPS: free-form floors above a gap. Shapes are plain data; one distance field drives both the walking and the painting =====
   useMap(id) makes a map current. Everything the simulation reads (edgeDist, wallDist, keepIn, canLand, ventState, orbitPos) gives the same answer on every device. */
let MAP=null;
const {MAPS,useMap,edgeDist,wallDist,keepIn,canLand,drawMapUnder,drawMapOver,drawPlanet,mapThumb,ventState,orbitPos}=(()=>{
const G=4,TAU=Math.PI*2,INK='#17111f',hyp=(a,b)=>Math.sqrt(a*a+b*b),lim=(v,a,b)=>v<a?a:v>b?b:v;
const sheet=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const hash=(a,b=0)=>{let h=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const LAT=new Float32Array(4096).map((_,i)=>hash(i,7));
function noise(x,y,p=64,r=p){                              // smooth noise 0..1 that repeats every p units across and r down
  const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);
  const a=(i%p+p)%p,b=((j%r+r)%r)*64,c=(a+1)%p,d=(b+64)%(r*64),t=LAT[b+a],q=LAT[d+a];return(t+(LAT[b+c]-t)*u)*(1-v)+(q+(LAT[d+c]-q)*u)*v;
}
const BAY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>(v+.5)/16);

/* ---------- colours: every material is a ramp from dark to light ---------- */
const col=(h,a=255)=>(a<<24|parseInt(h.slice(5,7),16)<<16|parseInt(h.slice(3,5),16)<<8|parseInt(h.slice(1,3),16))>>>0;
const HEX={
 plum:'#231536 #351f4a #492b5b #5d396a #764f7e #9a7397 #cba9bb',teal:'#10203a #17334a #1f485a #2b5e6b #437a80 #6ba29b #aed4bd',indigo:'#171640 #222255 #30326b #41467f #5a6397 #838fb9 #bdc8dc',rose:'#2e1533 #461d3f #612b49 #7e3e52 #9d5c5f #c58a78 #eec8a6',
 spot:'#33254c #4d3a60 #6b5674 #8b7588 #ad9a9f #d2c5b8 #f6eed8',bark:'#1b1128 #2d1c35 #412a42 #573b4d #704f59 #8f6d69 #b59683',moss:'#14262e #1c3937 #29503e #3f6c48 #638e53 #96ba66 #d2e394',
 steel:'#1a1123 #2a1d32 #3b2b40 #4f3c4e #67525d #887274 #b39f97',copper:'#2c1426 #4b2130 #6f3239 #984e40 #c0764a #e6aa62 #ffdf95',
 chrome:'#171a31 #272c47 #394059 #4e576e #6c778a #98a3ae #d3dcda',
 glass:'#11143a #1a1f50 #242d67 #31407f #465d9b #7390c2 #b9d6ec',brass:'#2c1a2e #4c2f38 #744c40 #a27349 #d0a355 #f2d27a #fff3bd',moon:'#211c40 #353056 #4b466f #646087 #827ea2 #aaa8c1 #dcdce6',bronze:'#1f1533 #332347 #4a3558 #644963 #856575 #b89470 #e8cb8c',verd:'#141a2e #1f2b3e #2c404c #3d5a5c #587c72 #8db39a #d3e2b6',
 wood:'#22152b #3a2636 #533a42 #6b4e4c #84685a #a48a70 #ccb58e',iron:'#1d1020 #301a2a #432833 #57373d #6f4b48 #926b5a #bf9973',ice:'#141d44 #202e5c #2f4576 #425e8f #6284ab #a0c4da #e4f5fb',snow:'#33457a #4b6697 #6b8ab5 #8dabcb #b2cbdf #d8e8f0 #ffffff',
 gill:'#150f2c #143a52 #1b6675 #2c9c98 #5cd0b4 #a5f2cf #ecffe8',gillp:'#150f2c #3f1f5a #7a2f7c #bd4f97 #ee84b0 #ffc0cf #fff0ee',fire:'#2a1023 #571a2b #96292c #d64f2a #f58a35 #ffc85c #fff6cf'};
const RI={},RAMP=Object.keys(HEX).map((k,i)=>{RI[k]=i;return Uint32Array.from(HEX[k].split(' '),h=>col(h))});
const tone=(r,v,x,y)=>{let i=Math.floor(v);if(v-i>.28+.44*BAY[(y&3)<<2|x&3])i++;return RAMP[r][i<0?0:i>6?6:i]};      // dither only near the step between two shades

/* ---------- shapes: f(x,y) > 0 inside, about 1 per pixel ---------- */
const box=(x,y,a,b)=>[x-a,y-b,x+a,y+b];
const E=(x,y,rx,ry,st,o)=>({x,y,rx,ry,st,b:box(x,y,rx,ry),f(X,Y){const a=(X-x)/rx,b=(Y-y)/ry,k=hyp(a,b);return k<.01?ry:(1-k)*k/hyp(a/rx,b/ry)},...o});             // ellipse
const B=(x,y,rx,ry,n,amp,ph,st,o)=>coarse({x,y,rx,ry,st,b:box(x,y,rx*(1+amp),ry*(1+amp)),f(X,Y){const a=(X-x)/rx,b=(Y-y)/ry,t=Math.atan2(b,a);return(1+amp*(Math.sin(t*n+ph)*.7+Math.sin(t*(n*2-3)+ph*2)*.3)-hyp(a,b))*ry},...o});  // wavy edge
const Z=(x,y,rx,ry,n,dep,ph,st,o)=>({x,y,rx,ry,n,dep,ph,st,b:box(x,y,rx,ry),f(X,Y){const a=(X-x)/rx,b=(Y-y)/ry,k=hyp(a,b),d=(1-k)*(k<.01?ry:k/hyp(a/rx,b/ry));if(d>dep*2)return d;const t=(Math.atan2(b,a)*n/TAU+ph+9)%1,w=TAU*rx/n,q=Math.min(t,1-t)*w-w*.21-d*.1;return d<dep?Math.min(d,-q+.01):Math.max(Math.min(d,dep+.01-q),d-dep)},...o});  // gear
const R=(x,y,hw,hh,r,st,o)=>({x,y,rx:hw,ry:hh,st,b:box(x,y,hw,hh),f(X,Y){const a=Math.abs(X-x)-hw+r,b=Math.abs(Y-y)-hh+r;return r-(a>0&&b>0?hyp(a,b):Math.max(a,b))},...o});       // rounded box
const N=(pts,st,o)=>{let q=[1e9,1e9,-1e9,-1e9];for(const [a,b] of pts)q=[Math.min(q[0],a),Math.min(q[1],b),Math.max(q[2],a),Math.max(q[3],b)];return coarse({x:(q[0]+q[2])/2,y:(q[1]+q[3])/2,rx:(q[2]-q[0])/2,ry:(q[3]-q[1])/2,pts,st,b:q,f(X,Y){   // polygon
  let d=1e9,s=-1;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const [ax,ay]=pts[i],[bx,by]=pts[j],ex=bx-ax,ey=by-ay,wx=X-ax,wy=Y-ay,t=lim((wx*ex+wy*ey)/(ex*ex+ey*ey),0,1),p=wx-ex*t,q=wy-ey*t;d=Math.min(d,p*p+q*q);if(ay>Y!==by>Y&&X<ex*wy/ey+ax)s=-s}return s*Math.sqrt(d)},...o})};
const coarse=s=>{const g=s.f,[a,b,c,d]=s.b,x0=Math.floor(a)-12,y0=Math.floor(b)-12,n=Math.ceil((c-a)/3)+10,m=Math.ceil((d-b)/3)+10;let T;return{...s,bake(){T=new Float32Array(n*m);for(let j=0;j<m;j++)for(let i=0;i<n;i++)T[j*n+i]=g(x0+i*3,y0+j*3)},   // slow shapes are sampled once, every 3 px
  f(X,Y){const u=(X-x0)/3,v=(Y-y0)/3,i=u|0,j=v|0;if(u<0||v<0||i>n-2||j>m-2)return -12;const p=u-i,q=v-j,k=j*n+i;return(T[k]*(1-p)+T[k+1]*p)*(1-q)+(T[k+n]*(1-p)+T[k+n+1]*p)*q}}};
const U=(x,y,rx,ry,bumps,st)=>{const far=t=>{let r=1;for(const [a,h,w] of bumps){let d=Math.abs(t-a);d=Math.min(d,TAU-d)/w;r+=h/(1+d*d*d*d)}return r},q=(X,Y)=>{const a=(X-x)/rx,b=(Y-y)/ry;return hyp(a,b)/far(Math.atan2(b,a))};return coarse({x,y,rx,ry,st,far,b:box(x,y,rx*1.36,ry*1.36),f:(X,Y)=>(1-q(X,Y))*ry})};   // stump: an ellipse with root flares [angle, height, width]
const M=(x,y,rx,ry,ox,oy,ix,iy,st,o)=>{const a=E(x,y,rx,ry),c=E(ox,oy,ix,iy);return{...a,st,f:(X,Y)=>Math.min(a.f(X,Y),-c.f(X,Y)),...o}};      // crescent: an ellipse minus another
function L(w,pts,st,o={}){                                 // thick smooth curve; also knows how far along and how far sideways a pixel is
  const P=[],n=pts.length,at=i=>o.loop?pts[(i+n)%n]:pts[lim(i,0,n-1)];
  for(let i=0;i<(o.loop?n:n-1);i++){const [a,b,c,d]=[at(i-1),at(i),at(i+1),at(i+2)],m=n<3?1:6;for(let q=0;q<m;q++){const t=q/m,h=k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t*t*t);P.push([h(0),h(1)])}}
  P.push(o.loop?P[0]:at(n-1));const r=w/2,xs=P.map(p=>p[0]),ys=P.map(p=>p[1]),b=[Math.min(...xs)-r,Math.min(...ys)-r,Math.max(...xs)+r,Math.max(...ys)+r];
  const s={x:(b[0]+b[2])/2,y:(b[1]+b[3])/2,rx:(b[2]-b[0])/2,ry:(b[3]-b[1])/2,w,pts,P,st,b,bake(){
    const x0=s.x0=Math.floor(b[0])-9,y0=s.y0=Math.floor(b[1])-9,bw=s.bw=Math.ceil(b[2])+10-x0,bh=s.bh=Math.ceil(b[3])+10-y0,D=s.D=new Float32Array(bw*bh).fill(1e6),S=s.S=new Float32Array(bw*bh),T=s.T=new Float32Array(bw*bh);let len=0;
    for(let i=1;i<P.length;i++){const [ax,ay]=P[i-1],ex=P[i][0]-ax,ey=P[i][1]-ay,l=hyp(ex,ey)||1,e=r+9;
      for(let y=Math.max(0,Math.min(ay,ay+ey)-e-y0|0);y<Math.min(bh,Math.max(ay,ay+ey)+e-y0);y++)for(let x=Math.max(0,Math.min(ax,ax+ex)-e-x0|0);x<Math.min(bw,Math.max(ax,ax+ex)+e-x0);x++){
        const wx=x+x0-ax,wy=y+y0-ay,t=lim((wx*ex+wy*ey)/(l*l),0,1),p=wx-ex*t,q=wy-ey*t,d=p*p+q*q,k=y*bw+x;if(d<D[k]){D[k]=d;S[k]=len+t*l;T[k]=(ex*wy-ey*wx)/l}}
      len+=l}s.len=len},
   f(X,Y){X=Math.round(X)-s.x0;Y=Math.round(Y)-s.y0;return X<0||Y<0||X>=s.bw||Y>=s.bh?-12:r-Math.sqrt(s.D[Y*s.bw+X])},...o};
  return s;
}
const ring=(x,y,rx,ry,w,st,tilt=0,o={})=>L(w,Array.from({length:14},(_,i)=>{const a=i/14*TAU,p=Math.cos(a)*(rx-w/2),q=Math.sin(a)*(ry-w/2);return[x+p*Math.cos(tilt)-q*Math.sin(tilt),y+p*Math.sin(tilt)+q*Math.cos(tilt)]}),st,{loop:true,...o});

/* ---------- the maps ---------- */
const MAPS={},add=(id,name,theme,w,h,o)=>MAPS[id]={id,name,theme,w,h,holes:[],solid:[],props:[],pads:[],belts:[],vents:[],orbits:[],...o};
const gates=(...g)=>g.flatMap(([a,b,c,d,ax,ay,bx,by])=>[{x:a,y:b,tx:bx,ty:by},{x:c,y:d,tx:ax,ty:ay}]);          // two-way: [gate, other gate, landing beside the first, landing beside the other]
const belt=(x,y,w,h,dx,dy)=>({x,y,w,h,dx,dy}),onBelt=b=>R(b.x+b.w/2,b.y+b.h/2,b.w/2,b.h/2,3,'belt');
const cap=(x,y,rx,ry,c,o)=>E(x,y,rx,ry,'cap',{c,...o});

add('glow1','Three Caps','glow',670,470,{
 floor:[L(48,[[150,240],[215,150],[340,125]],'root'),L(48,[[360,130],[470,165],[520,290]],'root'),L(46,[[150,270],[215,375],[350,402],[500,340]],'root'),cap(152,252,124,90,'plum'),cap(352,128,112,76,'teal'),cap(520,308,126,92,'indigo'),cap(335,277,46,32,'rose')],
 props:[['glowcap',318,104,9],['sprout',398,146,7],['glowcap',478,274,9],['glowcap',556,342,9],['sprout',182,212,7]],
 start:[[74,252],[98,226],[98,280],[122,253]],spawn:[[352,84],[388,112],[300,136],[340,166],[486,318],[520,258],[560,292],[520,356],[350,402],[470,150]],exit:[610,308],
 pads:[{x:232,y:262,tx:318,ty:272},{x:354,y:284,tx:436,ty:308}]});
add('glow2','Winding Root','glow',690,470,{
 floor:[L(64,[[110,330],[245,392],[395,390],[470,318],[360,235],[225,190],[215,98],[340,66],[490,78],[575,215]],'root'),cap(116,330,102,76,'indigo'),cap(355,237,96,68,'rose'),cap(250,120,78,54,'plum'),cap(574,228,100,78,'teal')],
 props:[['glowcap',328,214,9],['sprout',398,258,7],['glowcap',548,196,9],['sprout',606,262,7],['sprout',222,104,7],['sprout',84,300,7]],
 start:[[60,332],[84,358],[88,328],[116,350]],spawn:[[300,250],[356,196],[400,226],[250,146],[282,106],[420,70],[534,240],[574,180],[396,392],[470,330]],exit:[646,228],
 pads:[{x:150,y:288,tx:222,ty:150},{x:426,y:236,tx:502,ty:234}]});
add('glow3','Fairy Ring','glow',680,520,{
 floor:[ring(340,255,262,196,48,'root'),cap(104,262,92,68,'plum'),cap(196,124,88,60,'teal'),cap(362,86,96,62,'indigo'),cap(520,140,88,62,'plum'),cap(580,284,90,68,'teal'),cap(448,404,100,66,'rose'),cap(244,410,96,64,'indigo'),cap(340,250,74,52,'rose')],
 props:[['glowcap',180,104,9],['sprout',232,146,7],['glowcap',350,64,9],['glowcap',540,122,9],['sprout',482,424,7],['glowcap',424,384,9],['sprout',216,430,7],['glowcap',268,388,9]],
 start:[[46,262],[70,238],[70,288],[98,264]],spawn:[[212,102],[340,104],[400,84],[504,154],[560,262],[600,310],[440,428],[256,436],[600,262],[388,416]],exit:[636,284],
 pads:[{x:166,y:262,tx:292,ty:252},{x:388,y:250,tx:510,ty:288},{x:340,y:286,tx:400,ty:404},{x:340,y:216,tx:358,ty:126}]});
add('glow4','Shelf Fungus','glow',580,560,{
 floor:[L(110,[[300,420],[290,120]],'root'),cap(282,96,132,58,'plum'),cap(150,186,124,58,'teal'),cap(424,258,128,62,'rose'),cap(150,338,124,62,'indigo'),cap(318,444,160,72,'plum')],
 solid:[E(294,254,44,34,'trunk')],
 props:[['glowcap',108,170,9],['sprout',170,212,7],['glowcap',462,238,9],['sprout',432,284,7],['glowcap',104,326,9],['sprout',396,470,7],['sprout',222,82,7]],
 start:[[280,466],[312,480],[346,466],[314,452]],spawn:[[130,360],[170,320],[86,344],[400,250],[490,262],[420,294],[140,164],[90,196],[196,176],[290,130]],exit:[282,72],
 pads:[{x:424,y:428,tx:462,ty:282},{x:70,y:318,tx:92,ty:216}]});
add('glowB','The Queen\u2019s Cap','glow',600,480,{
 floor:[B(300,228,238,174,7,.05,.6,'cap',{c:'rose',big:1})],
 props:[['glowcap',128,176,9],['glowcap',474,170,9],['sprout',168,316,7],['sprout',438,318,7]],
 start:[[102,236],[126,214],[126,260],[150,238]],spawn:[[300,110],[400,140],[430,240],[380,330],[300,350],[230,330],[250,150],[320,180]],boss:[330,220],exit:[504,232]});

add('forge1','Meshed Gears','forge',680,470,{
 floor:[R(318,206,60,24,6,'grate'),L(46,[[380,362],[470,358],[492,340],[494,250]],'grate'),Z(162,238,136,100,14,13,.3,'gear'),Z(500,192,138,102,14,13,.8,'gear'),Z(366,362,84,60,10,11,.2,'gear',{c:'verd'}),onBelt(belt(206,334,104,44))],
 props:[['boiler',118,196,9],['cog',198,284,7],['boiler',540,152,9],['boiler',462,232,9],['cog',390,384,7]],
 start:[[58,240],[82,216],[82,264],[106,240]],spawn:[[230,206],[318,206],[440,170],[500,136],[546,206],[500,246],[356,340],[366,392],[480,192],[420,362]],exit:[604,192],
 belts:[belt(206,334,104,44,.8,0)],vents:[{x:162,y:238,r:26,every:240,off:60,on:70},{x:500,y:192,r:26,every:240,off:180,on:70},{x:318,y:206,r:20,every:200,off:0,on:50}]});
{const b=[belt(150,58,380,46,.9,0),belt(150,346,380,46,-.9,0)];
add('forge2','Conveyor Loop','forge',680,470,{
 floor:[R(200,225,64,23,6,'grate'),R(480,225,64,23,6,'grate'),R(100,225,68,172,46,'plate'),R(580,225,68,172,46,'plate'),Z(340,225,112,80,12,12,.4,'gear',{c:'verd'}),...b.map(onBelt)],
 props:[['boiler',94,118,9],['cog',76,334,7],['boiler',586,332,9],['cog',606,116,7],['boiler',314,196,9],['cog',372,254,7]],
 start:[[60,226],[86,204],[86,250],[112,228]],spawn:[[240,80],[340,82],[440,80],[340,248],[290,226],[386,204],[430,368],[330,370],[240,368],[560,250]],exit:[616,226],
 belts:b,vents:[{x:204,y:225,r:20,every:210,off:0,on:50},{x:476,y:225,r:20,every:210,off:105,on:50},{x:580,y:225,r:22,every:260,off:80,on:60}]})}
add('forge3','The Lost Spanner','forge',670,530,{
 floor:[L(44,[[300,320],[430,372]],'grate'),L(44,[[340,250],[236,150]],'grate'),L(84,[[170,380],[480,150]],'bar',{c:'chrome'}),E(150,390,122,92,'gearless',{c:'chrome'}),E(510,142,126,94,'gearless',{c:'chrome'}),Z(450,380,98,72,11,12,.1,'gear',{c:'verd'}),Z(220,138,92,68,11,12,.5,'gear',{c:'verd'})],
 holes:[N([[116,390],[134,364],[168,364],[186,390],[168,416],[134,416]]),N([[496,122],[568,92],[590,16],[690,20],[690,122],[630,126],[560,170],[522,160]])],
 props:[['boiler',196,118,9],['cog',250,160,7],['boiler',480,356,9],['cog',424,402,7],['cog',446,100,7],['cog',338,268,7]],
 start:[[60,372],[60,404],[86,424],[84,354]],spawn:[[222,342],[280,300],[220,166],[240,116],[330,244],[400,210],[440,352],[470,400],[450,140],[500,204]],exit:[590,196],
 vents:[{x:306,y:279,r:24,every:240,off:0,on:60},{x:404,y:206,r:24,every:240,off:120,on:60},{x:450,y:380,r:22,every:220,off:60,on:60}]});
add('forge4','The Sleeping Face','forge',700,520,{
 floor:[R(350,140,80,23,6,'grate'),L(46,[[128,190],[104,290],[140,350]],'grate'),L(46,[[572,190],[596,290],[560,350]],'grate'),L(50,[[350,140],[350,265]],'plate'),L(72,[[128,332],[200,400],[350,428],[500,400],[572,332]],'plate'),Z(186,150,130,94,16,10,.25,'gear',{lid:1,c:'verd'}),Z(514,150,130,94,16,10,.25,'gear',{lid:1,c:'verd'}),E(350,268,66,46,'gearless'),onBelt(belt(262,398,176,46))],
 props:[['boiler',142,118,9],['boiler',558,118,9],['cog',226,194,7],['cog',474,194,7],['boiler',350,254,9]],
 start:[[92,150],[116,128],[116,174],[140,152]],spawn:[[352,142],[320,276],[380,276],[200,398],[350,440],[500,398],[482,130],[514,190],[548,160],[106,280]],exit:[610,150],
 belts:[belt(262,398,176,46,.9,0)],vents:[{x:236,y:140,r:22,every:240,off:0,on:60},{x:464,y:140,r:22,every:240,off:120,on:60},{x:176,y:384,r:22,every:220,off:40,on:55},{x:524,y:384,r:22,every:220,off:150,on:55}]});
add('forgeB','The Heart Gear','forge',620,490,{
 floor:[Z(310,232,246,182,18,15,.25,'gear',{big:1})],
 props:[['boiler',136,166,9],['boiler',484,166,9],['cog',164,312,7],['cog',456,312,7]],
 start:[[100,234],[124,212],[124,258],[148,236]],spawn:[[310,110],[410,140],[450,236],[400,320],[310,350],[230,330],[250,140],[330,180]],boss:[340,226],exit:[520,234],
 vents:[{x:310,y:128,r:26,every:300,off:0,on:70},{x:310,y:340,r:26,every:300,off:0,on:70},{x:214,y:232,r:26,every:300,off:150,on:70},{x:406,y:232,r:26,every:300,off:150,on:70}]});

add('star1','Moon and Lantern','star',680,480,{
 floor:[L(42,[[268,78],[380,62],[500,150]],'beam'),L(42,[[268,378],[390,396],[510,300]],'beam'),M(190,228,166,172,268,228,150,120,'moon'),E(262,228,80,58,'glass'),E(520,226,130,98,'glass')],
 props:[['obelisk',480,196,9],['globe',566,262,7],['obelisk',118,132,9],['globe',112,318,7]],
 start:[[46,228],[70,204],[70,252],[92,228]],spawn:[[186,98],[180,358],[588,262],[476,276],[382,64],[396,392],[470,250],[524,176],[560,210],[520,280]],exit:[612,226],
 pads:gates([94,276,226,228,72,268,250,238],[304,226,434,226,284,220,462,226]),orbits:[{x:520,y:226,rx:84,ry:60,speed:.016,phase:0,r:9}]});
add('star2','The Dipper','star',700,490,{
 floor:[L(42,[[100,130],[236,86]],'beam'),L(42,[[236,86],[360,176]],'beam'),L(42,[[360,176],[318,356]],'beam'),L(42,[[318,356],[560,382]],'beam'),L(42,[[560,382],[600,172]],'beam'),L(42,[[360,176],[600,172]],'beam'),E(100,130,82,60,'glass'),E(238,84,70,50,'moon'),E(362,178,80,58,'glass'),E(312,358,102,74,'moon'),E(566,380,106,76,'glass'),E(600,172,82,62,'moon')],
 props:[['obelisk',362,158,9],['globe',338,384,7],['obelisk',280,336,9],['obelisk',540,360,9],['globe',614,152,7],['globe',592,406,7]],
 start:[[46,132],[70,112],[70,152],[96,132]],spawn:[[238,92],[330,190],[392,196],[280,378],[320,330],[366,370],[540,400],[584,360],[580,190],[620,186]],exit:[640,384],
 pads:gates([112,164,246,352,84,170,262,376],[362,206,520,386,384,180,524,408]),orbits:[{x:480,y:276,rx:126,ry:92,speed:.012,phase:0,r:10}]});
add('star3','Ringed Planet','star',680,520,{
 floor:[ring(340,256,322,158,74,'ringway',-.3),E(340,256,142,112,'moon')],
 props:[['obelisk',290,216,9],['obelisk',392,300,9],['globe',384,212,7],['globe',296,306,7]],
 start:[[70,336],[92,312],[100,352],[74,364]],spawn:[[340,180],[340,250],[260,256],[420,256],[340,326],[172,198],[470,300],[420,110],[250,400],[540,140]],exit:[610,176],
 pads:gates([112,386,238,284,146,396,264,272],[568,126,442,228,534,116,416,240]),orbits:[{x:340,y:256,rx:285,ry:121,tilt:-.3,speed:.009,phase:1.6,r:11},{x:340,y:256,rx:285,ry:121,tilt:-.3,speed:.009,phase:4.74,r:11}]});
add('star4','Endless Loop','star',700,470,{
 floor:[ring(194,228,170,150,72,'ringway'),ring(506,228,170,150,72,'ringway'),E(350,228,92,72,'glass'),E(190,228,52,38,'moon'),E(510,228,52,38,'moon')],
 props:[['obelisk',350,192,9],['obelisk',350,268,9],['globe',194,218,7],['globe',506,218,7]],
 start:[[56,228],[52,200],[54,256],[78,238]],spawn:[[194,112],[194,346],[318,228],[384,228],[506,112],[506,346],[624,200],[596,300],[290,130],[430,330]],exit:[644,228],
 pads:gates([84,176,164,240,64,176,186,248],[388,250,480,240,366,240,506,248]),orbits:[{x:194,y:228,rx:134,ry:114,speed:.013,phase:0,r:10},{x:506,y:228,rx:134,ry:114,speed:-.013,phase:Math.PI,r:10}]});
add('starB','The Great Astrolabe','star',620,500,{
 floor:[N(Array.from({length:32},(_,i)=>{const a=(i-1)/32*TAU,k=[.84,1,.84,.8][i%4]*(i%8===1?1.02:.98);return[310+Math.cos(a)*262*k,238+Math.sin(a)*194*k]}),'rays'),E(310,238,204,150,'astro')],
 props:[['obelisk',160,156,9],['obelisk',460,156,9],['globe',160,322,7],['globe',460,322,7]],
 start:[[96,240],[120,218],[120,264],[146,242]],spawn:[[310,120],[400,150],[450,240],[400,330],[310,360],[230,330],[250,150],[320,190]],boss:[340,234],exit:[530,240],
 orbits:[{x:310,y:238,rx:120,ry:86,speed:.012,phase:0,r:10},{x:310,y:238,rx:176,ry:128,speed:-.008,phase:2,r:12}]});

/* duel arenas: same size, pillars and starting points as before */
const duel=(id,name,shapes)=>{const pil={stone:[[.3,.44],[.7,.44],[.3,.8],[.7,.8]],ember:[[.5,.6]],frost:[[.5,.4],[.5,.84]]}[id];
 add(id,name,id,384,292,{start:[[108,175],[276,175],[108,205],[276,205]],spawn:[[192,105],[150,238],[70,140],[314,140],[70,210],[314,210]],exit:[192,175],...shapes,props:[...pil.map(([a,b])=>['pillar',384*a,62+214*b,9]),...shapes.props]})};
duel('stone','Old Hollow',{floor:[U(192,170,162,100,[[.72,.33,.2],[2.4,.36,.2],[3.9,.33,.19],[5.52,.36,.2],[1.62,.07,.26],[3.1,.09,.2],[.02,.09,.16],[4.95,.09,.2],[4.42,.05,.14]],'stump')],
 props:[['crystal',52,84,7],['crystal',336,82,7],['crystal',52,256,7],['crystal',334,256,7]]});
duel('ember','Furnace',{floor:[R(192,169,176,108,34,'crucible')],holes:[R(12,170,40,24,16),R(372,170,40,24,16),R(192,56,46,16,12),R(98,286,30,20,12),R(286,286,30,20,12)],props:[['crystal',50,92,7],['crystal',334,92,7],['crystal',46,248,7],['crystal',338,248,7]]});
duel('frost','Frozen Hall',{floor:[N([[56,66],[118,60],[150,70],[214,62],[262,70],[322,58],[346,92],[368,118],[362,172],[372,214],[340,246],[330,272],[258,276],[214,264],[142,278],[92,268],[42,272],[34,238],[12,212],[24,160],[14,118],[44,98]],'floe')],props:[['crystal',62,84,7],['crystal',324,80,7],['crystal',50,254,7],['crystal',318,256,7]]});

/* ---------- distance field ---------- */
function measure(shapes,cut,m){                            // exact edge first, then distances spread outward from it
  const gw=Math.ceil(m.w/G)+1,gh=Math.ceil(m.h/G)+1,A=new Float32Array(gw*gh).fill(-12),far=1e5;
  const over=(s,g)=>{const [a,b,c,d]=s.b;for(let j=Math.max(0,(b-12)/G|0);j<=Math.min(gh-1,Math.ceil((d+12)/G));j++)for(let i=Math.max(0,(a-12)/G|0);i<=Math.min(gw-1,Math.ceil((c+12)/G));i++)A[j*gw+i]=g(A[j*gw+i],s.f(i*G,j*G))};
  for(const s of shapes)over(s,Math.max);for(const s of cut)over(s,(a,b)=>Math.min(a,-b));
  for(let i=0;i<gw;i++)A[i]=A[(gh-1)*gw+i]=-Math.abs(A[i])-.1;for(let j=0;j<gh;j++)A[j*gw]=A[j*gw+gw-1]=-Math.abs(A[j*gw])-.1;
  const F=new Float32Array(gw*gh).fill(far),fix=new Uint8Array(gw*gh);
  for(let j=0,k=0;j<gh;j++)for(let i=0;i<gw;i++,k++){const v=A[k],p=v>0;let h=far,q=far;const t=o=>A[o]>0!==p?G*Math.abs(v)/(Math.abs(v)+Math.abs(A[o])):far;
    if(i)h=t(k-1);if(i<gw-1)h=Math.min(h,t(k+1));if(j)q=t(k-gw);if(j<gh-1)q=Math.min(q,t(k+gw));
    if(h<far||q<far){fix[k]=1;F[k]=h>=far?q:q>=far?h:h*q/Math.max(1e-6,hyp(h,q))}}
  for(let s=0;s<8;s++){const x=s&1,y=s&2;for(let b=0;b<gh;b++){const j=y?gh-1-b:b;for(let a=0;a<gw;a++){const i=x?gw-1-a:a,k=j*gw+i;if(fix[k])continue;
    const h=Math.min(i?F[k-1]:far,i<gw-1?F[k+1]:far),v=Math.min(j?F[k-gw]:far,j<gh-1?F[k+gw]:far),d=Math.abs(h-v),n=d>=G?Math.min(h,v)+G:(h+v+Math.sqrt(2*G*G-d*d))/2;if(n<F[k])F[k]=n}}}
  for(let k=0;k<F.length;k++)F[k]=Math.round((A[k]>0?F[k]:-F[k])*64)/64;                         // rounded, so every browser holds the same numbers
  return{gw,gh,F};
}
function read(q,x,y){
  const X=lim(x/G,0,q.gw-1.001),Y=lim(y/G,0,q.gh-1.001),i=X|0,j=Y|0,u=X-i,v=Y-j,k=j*q.gw+i,F=q.F,d=(F[k]*(1-u)+F[k+1]*u)*(1-v)+(F[k+q.gw]*(1-u)+F[k+q.gw+1]*u)*v,o=Math.abs(x/G-X)+Math.abs(y/G-Y);return o>.01?d-o*G:d;
}
const edgeDist=(x,y)=>read(MAP.edge,x,y),wallDist=(x,y)=>MAP.wall?-read(MAP.wall,x,y):999;
function slide(a,r,d){                                     // climb the field until the body fits; a step that does not help is halved, so nothing shakes
  let v=d(a.x,a.y);
  for(let n=0;n<10&&v<r-.02;n++){const gx=d(a.x+2,a.y)-d(a.x-2,a.y),gy=d(a.x,a.y+2)-d(a.x,a.y-2),l=hyp(gx,gy);if(l<.05)break;
    let s=r-v;for(let q=0;q<5;q++,s/=2){const x=a.x+gx/l*s,y=a.y+gy/l*s,w=d(x,y);if(w>v+.005){a.x=x;a.y=y;v=w;break}if(q===4)n=99}}
  return v;
}
function offProps(a,r){for(const p of MAP.props){const dx=a.x-p.x,dy=(a.y-p.y)*1.4,d=hyp(dx,dy)||.01,m=r*.7+p.r;if(d<m){a.x+=dx/d*(m-d);a.y+=dy/d*(m-d)/1.4}}}
function keepIn(a,r,fly){                                  // walkers also go round the props, with the same feel as the duel
  const m=MAP;
  if(fly){a.x=lim(a.x,16,m.w-16);a.y=lim(a.y,16,m.h-16);if(m.wall&&wallDist(a.x,a.y)<r){slide(a,r,wallDist);a.x=lim(a.x,16,m.w-16);a.y=lim(a.y,16,m.h-16)}return}
  a.x=lim(a.x,1,m.w-1);a.y=lim(a.y,1,m.h-1);offProps(a,r);
  if(edgeDist(a.x,a.y)<r&&slide(a,r,edgeDist)<r*.6){        // stuck far out in a gap: look around in growing circles
    for(let q=6;q<700;q+=6)for(let i=0,n=Math.ceil(q*.8);i<n;i++){const b=i/n*TAU,x=a.x+Math.cos(b)*q,y=a.y+Math.sin(b)*q;if(x>0&&y>0&&x<m.w&&y<m.h&&edgeDist(x,y)>Math.min(r,18)){a.x=x;a.y=y;return}}}
}
function canLand(x,y,r){if(edgeDist(x,y)<r)return false;for(const p of MAP.props)if(hyp(x-p.x,(y-p.y)*1.4)<r*.7+p.r)return false;return true}
const ventState=(v,t)=>{const p=((t+v.off)%v.every+v.every)%v.every,e=v.every-v.on;return p>=e?2:p>=e-40?1:0};
const orbitPos=(o,t)=>{const a=o.phase+o.speed*t,p=Math.cos(a)*o.rx,q=Math.sin(a)*o.ry,c=Math.cos(o.tilt||0),s=Math.sin(o.tilt||0);return[Math.round((o.x+p*c-q*s)*64)/64,Math.round((o.y+p*s+q*c)*64)/64]};

/* ---------- painting the floor ----------
   V = shade, C = ramp, I = which shape owns the pixel, ED = distance to the edge */
let V,C,I,ED,D,PW,PH;
const put=(k,v,c)=>{V[k]=v;C[k]=c};
function each(x,y,rx,ry,own,g){for(let j=Math.max(0,Math.ceil(y-ry));j<=Math.min(PH-1,y+ry);j++)for(let i=Math.max(0,Math.ceil(x-rx));i<=Math.min(PW-1,x+rx);i++){const k=j*PW+i;if(I[k]&&(!own||I[k]===own)){const q=hyp((i-x)/rx,(j-y)/ry);if(q<=1)g(k,q,i-x,j-y,i,j)}}}
function line(x0,y0,x1,y1,own,g){const n=Math.ceil(Math.max(Math.abs(x1-x0),Math.abs(y1-y0)))||1;for(let q=0;q<=n;q++){const x=Math.round(x0+(x1-x0)*q/n),y=Math.round(y0+(y1-y0)*q/n),k=y*PW+x;if(x>=0&&y>=0&&x<PW&&y<PH&&I[k]&&(!own||I[k]===own))g(k,q,x,y)}}
function crack(x,y,a,n,own,dv,sd){for(let i=0;i<n;i++){const l=5+hash(sd,i)*9,X=x+Math.cos(a)*l,Y=y+Math.sin(a)*l*.75;line(x,y,X,Y,own,k=>{V[k]+=dv;if(k>PW)V[k-PW]-=dv*.35});if(hash(sd,i+40)>.66&&n>2)crack(X,Y,a+(hash(sd,i+9)>.5?.9:-.9),n>>1,own,dv,sd+i+77);x=X;y=Y;a+=(hash(sd,i+20)-.5)*1.1}}
function rivet(x,y,own,c,r=2){each(x,y,r+.6,r*.8+.5,own,(k,q,dx,dy)=>put(k,dy>.4?1.2:dx<0&&dy<=0?5:3.6,c))}
const polar=(s,g)=>(x,y,k)=>{const a=(x-s.x)/s.rx,b=(y-s.y)/s.ry;g(x,y,k,hyp(a,b),a,b)};
/* base coat of every material */
const BASE={
 cap(s){const c=RI[s.c],n=Math.round(s.rx*.42);return polar(s,(x,y,k,q,a,b)=>{let v=3.15-q*q*q*.9-b*.42-a*.2+(noise(x*.045,y*.07)-.5)*.9;if(q>.7){const w=Math.atan2(b,a)*n/TAU*2;v-=(Math.abs((w%1+1)%1-.5)<.17?1:0)*(q-.66)*2.6}put(k,v,c)})},
 root(s){const c=RI.bark,m=RI.moss;return(x,y,k)=>{const q=(y-s.y0)*s.bw+x-s.x0,l=s.S[q],t=s.T[q],u=t/(s.w/2),g=noise(l*.045+9,t*.42+20),n=noise(x*.05+30,y*.07);let v=3-u*u*.9+(g-.5)*2.4;if(Math.abs(g-.5)<.045)v-=1;if(n>.6+.18*(1-Math.abs(u)))put(k,2.6+(g-.5)*1.6+(hash(x,y)>.93?1.4:0),m);else put(k,v,c)}},
 grate(s){const c=RI.steel,d=RI.copper;return(x,y,k,f)=>{if(f<6)put(k,f<2?4.4:f<5?3:1,d);else if(x%6<4&&y%5>1)put(k,-9,c);else put(k,(y%5<1?3.7:x%6>4?3:2.4),c)}},
 belt(s){const c=RI.steel;return(x,y,k,f)=>put(k,f<2?4.3:f<4?3:f<5?.4:1.3+(x&7?0:.5),f<5?RI.copper:c)},
 plate(s){const c=RI.steel;return(x,y,k,f)=>{const X=x+600,Y=y+600,j=Y/26|0,o=X+(j&1)*22,i=o/44|0,u=o%44,w=Y%26,n=hash(i,j);let v=2.75+(n-.5)*.9+(noise(x*.02+4,y*.3)-.5)*.9;if(u<1||w<1)v=1.1;else if(u<2||w<2)v+=.8;else if((u===4||u===41)&&(w===4||w===23))v=4.4;put(k,v,c)}},
 gear(s){const c=RI[s.c||'steel'],d=RI.copper,sp=s.n>>1;return polar(s,(x,y,k,q,a,b)=>{const e=1-s.dep/s.ry,t=Math.atan2(b,a)/TAU+1,W=1.4/s.ry;let v=2.7+(noise(q*26,t*3)-.5)*1-b*.25-a*.15,r=c;const near=z=>Math.abs(q-z)<W;
   if(q>e-.005){v=3.1-b*.4;if(q<e+2*W)v=1}else if(q>e-.07){r=d;v=3-b*.9-a*.5;if(q<e-.07+W*1.4)v=1.2}
   else if(near(.6)||near(.3))v=1;else if(near(.6+2*W)||near(.3+2*W))v+=1;
   else if(q>.3&&q<.6){const w=(t*sp+.25)%1,g=Math.min(w,1-w)*TAU*q*s.rx/sp;if(g<4)v+=.7;else if(g<5.4)v=1;else v-=.7}
   else if(q>.6){const w=(t*s.n)%1,g=Math.min(w,1-w)*TAU*q*s.rx/s.n;if(g<1)v=1.2}
   else if(q<.12){r=d;v=2.8-b*8-a*4}else if(q<.12+2*W)v=.8;put(k,v,r)})},
 gearless(s){const c=RI[s.c||'steel'];return polar(s,(x,y,k,q,a,b)=>{const W=1.4/s.ry;let v=2.85+(noise(x*.014+q*3,y*.35)-.5)*1.1-b*.3-a*.15;if(Math.abs(q-.88)<W)v=1.1;else if(Math.abs(q-.88-2*W)<W)v+=.9;put(k,v,c)})},
 bar(s){const c=RI[s.c],h=s.w/2;return(x,y,k)=>{const q=(y-s.y0)*s.bw+x-s.x0,l=s.S[q],t=s.T[q],u=Math.abs(t)/h;let v=2.85+(noise(l*.02,t*.35)-.5)*1.1;if(u>.56&&u<.61)v=t>0?4.2:1;else if(u<.56)v-=.6;put(k,v,c)}},
 glass(s){const c=RI.glass;return polar(s,(x,y,k,q,a,b)=>{const W=1.1/s.ry;let v=2.35+(noise(x*.028+3,y*.045)-.5)*1.9+(q<.98?0:0)-b*.25;const g=((x+y*1.4)%96+96)%96;if(g<9||g>14&&g<17)v+=.55;let r=c;if(Math.abs(q-.52)<W||Math.abs(q-.84)<W*.8){v=3.4;r=RI.brass}else if(q>.86&&q<.93){const t=(Math.atan2(b,a)/TAU+1)*72%1;if(t<.16)v+=1.4}put(k,v,r)})},
 moon(s){const c=RI.moon;return polar(s,(x,y,k,q,a,b)=>put(k,2.75+(noise(x*.035,y*.05)-.5)*1.5+(noise(x*.15+7,y*.2)-.5)*.7-b*.45-a*.3,c))},
 ringway(s){const c=RI.bronze,h=s.w/2,n=Math.round(s.len/46);return(x,y,k)=>{const q=(y-s.y0)*s.bw+x-s.x0,l=s.S[q]/s.len*n,t=s.T[q],u=(l%1)*46,A=Math.abs(t);let v=2.8+(hash(l|0,5)-.5)*.7+(noise(l*20,t*.1+9)-.5)*.6;if(u<1.4)v=1;else if(u<2.6)v+=.9;else if(Math.abs(A-h*.62)<.9)v=4;else if(A>h*.66&&A<h*.82&&u%5<1.2)v+=1.3;put(k,v,c)}},
 beam(s){const c=RI.glass,h=s.w/2;return(x,y,k)=>{const q=(y-s.y0)*s.bw+x-s.x0,l=s.S[q],t=s.T[q],u=l%28;let v=2.5+(noise(x*.05,y*.06)-.5)*1.4,r=c;if(u<3&&Math.abs(t)<h){r=RI.brass;v=u<1?1.6:3.3}else if(Math.abs(t)<1.2&&u>8&&u<23)v=5.4;put(k,v,r)}},
 rays(s){const c=RI.bronze;return polar(s,(x,y,k,q,a,b)=>{const t=(Math.atan2(b,a)/TAU+1)*8%1;put(k,(t<.5?3.5:2.3)-b*.2+(noise(x*.04,y*.06)-.5)*.6,c)})},
 astro(s){const g=RI.glass,z=RI.bronze,w=RI.brass;return polar(s,(x,y,k,q,a,b)=>{const W=1.1/s.ry,t=Math.atan2(b,a)/TAU+1;let v=2.4+(noise(x*.028+3,y*.045)-.5)*1.7,r=g;const near=e=>Math.abs(q-e)<W;
   if(near(.24)||near(.45)||near(.7)||near(.74)||near(.94)){r=w;v=3.6-b*.8}else if(q>.74&&q<.94){r=z;v=2.8-b*.3+(hash(t*24|0,3)-.5)*.6;const u=(t*24)%1;if(u<.03)v=1.1;else if(q>.87&&(t*120)%1<.2)v+=1.5}
   else if(q>.45&&q<.7){r=z;v=2.1-b*.2+(noise(x*.05,y*.06)-.5)*.7;if((t*16)%1<.035)v=3.2}else if(q<.24){const u=Math.abs((t*8)%1-.5)*2;if(q<.05+.17*u*u*((t*8|0)&1?.7:1)){r=w;v=((t*16|0)&1?4.2:2.9)}}
   put(k,v,r)})},
 stump(s){const c=RI.wood;return polar(s,(x,y,k,q,a,b)=>{if(q>.35)q/=1+(s.far(Math.atan2(b,a))-1)*Math.min(1,(q-.35)*1.8);const w=q*15+noise(x*.022,y*.03)*2.6+noise(x*.09+5,y*.12)*.5,u=w%1,n=hash(w|0,11);let v=2.95+(n-.5)*.8-q*.35+(noise(x*.2,y*.25)-.5)*.6;if(u<.2)v-=.95;else if(u<.34)v+=.35;put(k,v,c)})},
 crucible(s){const c=RI.iron;return(x,y,k,f)=>{const e=ED[k],j=e/22|0,u=e%22;let v=2.8+(hash(j,8)-.5)*.5+(noise(x*.03,y*.05)-.5)*1.1+(noise(x*.2,y*.25)-.5)*.5;if(j===1&&u<1.7)return put(k,3.2+noise(x*.06,y*.08)*1.6,RI.fire);if(e<88&&e>8){if(u<1.4||j===0&&u>20.6||j===1&&u<3)v=1;else if(u<2.6)v+=.9}put(k,v,c)}},
 floe(s){const c=RI.ice;return(x,y,k)=>{const n=noise(x*.018+2,y*.026),m=noise(x*.03+y*.02+40,y*.05-x*.02+9);let v=2.9+(n-.5)*1.6+((m*5|0)&1?.45:0);const g=((x*1+y*1.8)%130+130)%130;if(g<14||g>20&&g<24)v+=.4;put(k,v,c)}},
 trunk(s){const c=RI.wood,b=RI.bark;return polar(s,(x,y,k,q,a)=>{const top=hyp(a,(y-s.y+s.ry*.3)/(s.ry*.7));if(top<.98){const w=top*7+noise(x*.05,y*.07)*1.6;put(k,(top>.86?1.6:3.9)-(w%1<.24?1:0),top>.86?b:c)}else put(k,1.6+(noise(x*.3,y*.03+7)-.5)*3-a*.5,b)})}
};
/* details on top of the base coat; n = the shape's number */
const stars=(s,n,sd,k0)=>{const p=[];for(let i=0;i<Math.round(s.rx/8);i++){const a=hash(sd,i)*TAU,q=k0*Math.sqrt(.08+.9*hash(sd,i+50));p.push([s.x+Math.cos(a)*q*s.rx,s.y+Math.sin(a)*q*s.ry])}p.sort((a,b)=>a[0]-b[0]);
  for(let i=1;i<p.length;i++)if(hash(sd,i+90)>.22)line(...p[i-1],...p[i],n,(k,q)=>{if(q%3)V[k]+=1.7});for(const [x,y] of p){const X=Math.round(x),Y=Math.round(y);line(X-2,Y,X+2,Y,n,k=>put(k,5,RI.glass));line(X,Y-2,X,Y+2,n,k=>put(k,5,RI.glass));line(X,Y,X,Y,n,k=>put(k,6,RI.brass))}};
const DECOR={
 cap(s,n,sd){const G2=s.big?[[.0,1,.13],[.36,6,.085],[.62,11,.075],[.86,17,.05]]:[[.12,1,.16],[.5,6,.12],[.82,11,.075]];for(const [q,c,z] of G2)for(let i=0;i<c;i++){const a=(i+hash(sd,i)*.55)/c*TAU+q*5,e=q+(hash(sd,i+30)-.5)*.1,x=s.x+Math.cos(a)*e*s.rx,y=s.y+Math.sin(a)*e*s.ry,r=s.rx*z*(.65+.6*hash(sd,i+60));if(r<2.5)continue;
   each(x,y,r,r*.7,n,(k,p,dx,dy)=>put(k,p>.86?(dy>0?2.1:4.4):p>.42&&p<.52&&r>9?3.4:3.9-(q>.7?.3:0),RI[s.c]))}
  if(s.big)for(let i=0;i<56;i++){const a=i/56*TAU;each(s.x+Math.cos(a)*s.rx*.5,s.y+Math.sin(a)*s.ry*.5,i%7?1.6:3.4,i%7?1.3:2.6,n,(k,p)=>put(k,p<.5?5:3.6,RI.gill))}},
 gear(s,n){const e=1-s.dep/s.ry;for(let i=0;i<s.n;i++){const a=(i+.5)/s.n*TAU;rivet(s.x+Math.cos(a)*s.rx*(e-.035),s.y+Math.sin(a)*s.ry*(e-.035),n,RI.copper,1.4)}const m=s.n>>1;for(let i=0;i<m;i++){const a=(i+.25)/m*TAU;rivet(s.x+Math.cos(a)*s.rx*.68,s.y+Math.sin(a)*s.ry*.68,n,RI.steel,2.4)}
   if(s.lid)for(let i=-40;i<=40;i++){const u=i/40,x=s.x+u*s.rx*.62,y=s.y+s.ry*(.34-.3*u*u);each(x,y,2.4,2.2,n,(k,q,dx,dy)=>put(k,dy<0?.5:0,RI.steel));if(i%16===0)line(x,y+2,x+u*7,y+10-Math.abs(u)*3,n,k=>put(k,.4,RI.steel))}},
 gearless(s,n){for(let i=0;i<12;i++){const a=(i+.5)/12*TAU;rivet(s.x+Math.cos(a)*s.rx*.94,s.y+Math.sin(a)*s.ry*.94,n,RI.copper,1.4)}},
 glass(s,n,sd){stars(s,n,sd,.8)},
 astro(s,n,sd){stars({...s,rx:s.rx,ry:s.ry},n,sd,.42)},
 moon(s,n,sd){for(let i=0;i<s.rx/6;i++){const a=hash(sd,i)*TAU,q=Math.sqrt(hash(sd,i+40))*.86,r=3+hash(sd,i+80)**2*s.rx*.13,x=s.x+Math.cos(a)*q*s.rx,y=s.y+Math.sin(a)*q*s.ry;each(x,y+1.5,r+1.5,r*.72+1,n,k=>V[k]+=.7);each(x,y,r,r*.72,n,(k,p,dx,dy)=>V[k]-=.7+(dy<-r*.2?.7:0)-(dy>r*.35?.5:0))}},
 beam(s,n){for(const [x,y] of s.pts)each(x,y,8,6,n,(k,q)=>put(k,q>.75?2:q<.35?5.5:4,RI.brass))},
 ringway(s,n){for(let i=0;i<s.P.length-1;i+=6){const [x,y]=s.P[i];each(x,y,7,5,n,(k,q)=>put(k,q>.72?1:q>.45?3.8:5,q>.45?RI.bronze:RI.glass))}},
 stump(s,n,sd){for(let i=0;i<9;i++){const a=(i+hash(sd,i)*.7)/9*TAU,q=i%3?.98:.5;let x=s.x+Math.cos(a)*q*s.rx,y=s.y+Math.sin(a)*q*s.ry;crack(x,y,a+Math.PI,3+(hash(sd,i+7)*4|0),n,-1.5,sd+i*13)}
   for(let i=0;i<16;i++){const a=hash(sd,i+100)*TAU,q=.72+hash(sd,i+130)*.3,r=5+hash(sd,i+160)*11;each(s.x+Math.cos(a)*q*s.rx,s.y+Math.sin(a)*q*s.ry,r,r*.6,0,(k,p,dx,dy,x,y)=>{if(p<.55+noise(x*.25,y*.3)*.6)put(k,2.3+noise(x*.3,y*.35)*1.6-p*.7+(hash(x,y)>.95?1.6:0),RI.moss)})}},
 crucible(s,n,sd){for(let i=0;i<7;i++)crack(60+hash(sd,i)*264,90+hash(sd,i+20)*160,hash(sd,i+40)*TAU,3,n,-1.3,sd+i*17);
   for(let i=0;i<22;i++){const x=40+hash(sd,i+60)*304,y=84+hash(sd,i+90)*176;line(x,y,x+2,y,n,k=>put(k,3.4+hash(sd,i)*1,RI.fire))}for(let i=0;i<20;i++){const a=i/20*TAU,X=s.x+Math.cos(a)*300,Y=s.y+Math.sin(a)*300;let x=X,y=Y;for(let q=0;q<90&&s.f(x,y)<11;q++){x+=(s.x-x)*.03;y+=(s.y-y)*.03}rivet(x,y,n,RI.copper,1.8)}},
 floe(s,n,sd){for(let i=0;i<10;i++){const a=i/10*TAU+hash(sd,i)*.5;crack(s.x+Math.cos(a)*s.rx*(.94-.3*(i%2)),s.y+Math.sin(a)*s.ry*(.94-.3*(i%2)),a+Math.PI,3+(hash(sd,i+8)*4|0),n,i%3?1.5:-1.3,sd+i*19)}}
};
/* the visible thickness under a front edge: d = pixels below it; 0 = nothing there */
const gapBow=(s,x)=>Math.sqrt(Math.max(0,1-((x-s.x)/s.rx)**2));
const SIDE={
 cap(s,x,y,d){const e=6+gapBow(s,x)*(s.big?22:Math.min(17,s.ry*.24));if(d>e)return 0;const g=s.c==='teal'||s.c==='indigo'?RI.gill:RI.gillp;if(d<3)return tone(RI[s.c],d<2?1.5:1,x,y);if(d<4||d>e-1.4)return RAMP[g][0];const u=(x-s.x)*(1-d/90),w=((u%5)+5)%5;return tone(g,(w<2?3.7:1.6)-(d/e)*(d/e)*2.1,x,y)},
 root(s,x,y,d){const h=hash(x>>1,3),e=9+h*5+(h>.9?hash(x>>1,9)*16:0);if(d>e)return 0;if(d>13&&x&1)return 0;return d<2?RAMP[RI.bark][1]:tone(RI.bark,2-d/6+(noise(x*.35,y*.08)-.5)*2.4,x,y)},
 metal(s,x,y,d){const e=17;if(d>e)return 0;if(d>e-1)return RAMP[RI.fire][1];if(d<3)return RAMP[RI.copper][d<2?2:4];if(x%14<2&&d>5&&d<9)return RAMP[RI.steel][d<7?5:1];if(d>11)return tone(RI.copper,1+(d-11)*.36,x,y);return tone(RI.steel,x%28===0?0:1.7,x,y)},
 brass(s,x,y,d){const e=5+gapBow(s,x)*(s.D?4:11);if(d>e)return 0;if(d<4)return RAMP[RI.brass][d<2?3:2-(x%9?0:1)];if(d>e-1.5)return RAMP[RI.glass][4];return tone(RI.glass,1.6-(d/e)*1.6+(((x*3+y)%40+40)%40<5?1.2:0),x,y)},
 stump(s,x,y,d){const h=hash(x>>2,5),e=15+h*6;if(d>e)return 0;return tone(RI.bark,2.3-d/9+(noise(x*.3,y*.06+4)-.5)*3,x,y)},
 pot(s,x,y,d){const e=15;if(d>e)return 0;if(d<3)return RAMP[RI.copper][d<2?2:4];if(x%16<2&&d>5&&d<9)return RAMP[RI.iron][d<7?5:1];return d>10?tone(RI.copper,1+(d-10)*.4,x,y):tone(RI.iron,1.6,x,y)},
 ice(s,x,y,d){const h=hash((x+hash(y>>4,1)*3)>>3,5),e=8+h*7;if(d>e)return 0;if(d>e-1.5)return RAMP[RI.snow][5];return tone(RI.ice,4.3-d*.2+((x>>3&1)?.5:0)-(x%8===0?1:0),x,y)}
};
const SIDEOF={cap:'cap',root:'root',stump:'stump',crucible:'pot',floe:'ice',grate:'metal',belt:'metal',plate:'metal',gear:'metal',gearless:'metal',bar:'metal'};
/* the lip along an edge, e = distance, front = the edge is below */
const RIM={
 glow(e,k,s,front,x,y){if(s.st!=='cap'){if(e<1.4)return put(k,0,RI.bark);if(e<3)V[k]+=front?-.6:.9;return}if(e<1.3)put(k,0,RI[s.c]);else if(e<3.2)put(k,front?5.6:4.6,RI[s.c]);else if(e<4.6)V[k]-=.6},
 forge(e,k,s,front){if(e<1.3)put(k,0,RI.steel);else if(e<2.7)put(k,front?4.6:4,RI.copper);else if(e<4)V[k]-=.8},
 star(e,k,s,front){if(e<1.2)put(k,0,RI.brass);else if(e<4.3)put(k,(front?4.6:3.4)-(e>3.2?1.5:0),RI.brass);else if(e<5.4)V[k]-=1},
 stone(e,k,s,front,x,y){if(e<1.3)return put(k,0,RI.bark);if(e<9&&C[k]!==RI.moss)put(k,(e>7.6?.9:2.6)+(noise(x*.3,y*.3)-.5)*2.2+(e<3&&!front?1:0),RI.bark)},
 ember(e,k,s,front){if(e<1.3)put(k,0,RI.iron);else if(e<3)put(k,front?4.7:4,RI.copper);else if(e<4.4)V[k]-=1},
 frost(e,k,s,front,x,y){if(e<1.2)put(k,1.6,RI.ice);else if(e<2.6)put(k,6,RI.snow);else if(e<4+noise(x*.09,y*.12)*11-3)put(k,4.1+(noise(x*.2,y*.25)-.5)*1.4,RI.snow)}
};
const GILLS=c=>c==='teal'||c==='indigo'?RI.gill:RI.gillp;
function paint(m){
  const {w,h,floor,holes,solid}=m,n=w*h,seed=m.id.split('').reduce((a,c)=>a*31+c.charCodeAt(0)|0,7);PW=w;PH=h;V=new Float32Array(n);C=new Uint8Array(n);I=new Uint8Array(n);ED=new Float32Array(n);
  const img=new ImageData(w,h);D=new Uint32Array(img.data.buffer);
  const q=m.edge,F=q.F;for(let y=0,k=0;y<h;y++){const j=y>>2,v=(y&3)/4,o=j*q.gw;for(let x=0;x<w;x+=4){const i=o+(x>>2),a=F[i]*(1-v)+F[i+q.gw]*v,b=F[i+1]*(1-v)+F[i+1+q.gw]*v;for(let t=0;t<4&&x+t<w;t++,k++)ED[k]=a+(b-a)*t/4}}
  floor.forEach((s,i)=>{const id=i+1,base=BASE[s.st](s),[a,b,c,d]=s.b,x1=Math.min(w-1,c+1),y1=Math.min(h-1,d+8);
    for(let y=Math.max(0,b|0);y<=y1;y++)for(let x=Math.max(0,a|0),k=y*w+x;x<=x1;x++,k++){if(ED[k]<-9)continue;const f=s.f(x,y);
      if(f>0){const lap=I[k]&&f<1.6;I[k]=id;base(x,y,k,f);if(lap)V[k]-=1.6;else if(f<3.2&&ED[k]>4.5)V[k]+=.5}else if(f>-6&&I[k]&&y>s.y)V[k]-=1.1}
    DECOR[s.st]?.(s,id,seed+i*101)});
  for(const s of holes){const [a,b,c,d]=s.b;for(let y=Math.max(0,b|0);y<=Math.min(h-1,d);y++)for(let x=Math.max(0,a|0);x<=Math.min(w-1,c);x++)if(s.f(x,y)>0)I[y*w+x]=0}
  for(const v of m.vents){each(v.x,v.y,v.r*.95,v.r*.68,0,(k,q,dx,dy)=>put(k,q>.84?(dy<0?3.6:4.4):q>.7?1:Math.round(dy)%4===0||Math.round(dy)%4===-4?2.6:-.3,q>.84?RI.copper:RI.steel))}
  for(const s of solid){const [a,b,c,d]=s.b,g=BASE[s.st](s);for(let y=b|0;y<=d+9;y++)for(let x=a|0;x<=c+3;x++){const k=y*w+x,f=s.f(x,y);if(f>0){I[k]=250;g(x,y,k,f);if(f<1.4)V[k]=0}else if(I[k]&&I[k]<250&&s.f(x-2,y-8)>0)V[k]-=1.1}}
  /* mushroom stems going down into the dark */
  if(m.theme==='glow')floor.forEach(s=>{if(s.st!=='cap')return;const r=s.rx*.13+5,y0=s.y+s.ry*.5|0;for(let y=y0;y<Math.min(h,s.y+s.ry+96);y++){const d=(y-s.y-s.ry)/96,z=r*(1+Math.max(0,d)*.7);for(let x=Math.ceil(s.x-z);x<=s.x+z;x++){const k=y*w+x;if(x<0||x>=w||I[k])continue;const u=(x-s.x)/z;if(d>.15&&(d-.15)*1.25>BAY[(y&3)<<2|x&3])continue;D[k]=tone(RI.bark,2.7-Math.abs(u+.25)*1.6-Math.max(0,d)*2.4+(noise(x*.4,y*.05)-.5)*1.4,x,y)}}});
  const rim=RIM[m.theme],ink=col(INK),side=floor.map(s=>SIDE[SIDEOF[s.st]||'brass']);
  for(let x=0;x<w;x++){let last=-99,own=0,open=false;
    for(let y=0,k=x;y<h;y++,k+=w){const id=I[k];
      if(id){last=y;own=id;open=id<250;continue}
      if(own&&open){const d=y-last,c=h-y<14&&(14-(h-y))/14>BAY[(y&3)<<2|x&3]?0:side[own-1](floor[own-1],x,y,d);if(c)D[k]=c;else{D[k]=d<34&&!D[k]?ink:D[k];open=false}}
      else if(ED[k]>-2.2&&!D[k])D[k]=ink}}
  for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k++){const id=I[k];if(!id)continue;if(id<250){const e=ED[k];if(e<16)rim(e,k,floor[id-1],y+3<h&&ED[k+w*3]<e,x,y)}const v=V[k];D[k]=v<-5?0xa01c0f18:tone(C[k],v<0?0:v,x,y)}
  const c=sheet(w,h);c.getContext('2d').putImageData(img,0,0);V=C=I=ED=D=null;return c;
}
/* the backdrop and the flames are drawn once now, so that no frame of the fight has to wait for them */
function warm(m){const c=sheet(8,8).getContext('2d');BACK[m.theme](c,0,0,8,8,0);for(const v of m.vents)for(let f=0;f<6;f++)flame(v.r,f);if(m.theme==='forge'||m.theme==='ember')for(let f=0;f<8;f++){wheel(92,66,16,f);wheel(58,42,11,f)}}
const BUILT={};
function build(id){
  const s=MAPS[id];if(!s)return null;if(BUILT[id])return BUILT[id];
  const m=BUILT[id]={...s,props:s.props.map(([k,x,y,r])=>({k,x:Math.round(x*100)/100,y:Math.round(y*100)/100,r}))};
  for(const q of[...s.floor,...s.holes,...s.solid])q.bake?.();
  m.edge=measure(s.floor,[...s.holes,...s.solid],s);m.wall=s.solid.length?measure(s.solid,[],s):null;m.bg=paint(m);for(const q of s.floor)q.D=q.S=q.T=null;warm(m);return m;
}
const useMap=id=>MAP=build(id)||MAP;

/* ---------- small pictures made in code: g(x,y) gives a colour, 0 = see-through ---------- */
const KEPT={},once=(k,g)=>KEPT[k]??=g();
function pic(w,h,g){const c=sheet(w,h),i=new ImageData(w,h),d=new Uint32Array(i.data.buffer);for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k++)d[k]=g(x,y);c.getContext('2d').putImageData(i,0,0);return c}
const ramp=s=>Uint32Array.from(s.split(' '),h=>col(h)),mix=(r,v,x,y)=>{const i=Math.floor(v)+(v%1>BAY[(y&3)<<2|x&3]?1:0);return r[i<0?0:i>=r.length?r.length-1:i]};
/* a picture that repeats without a seam; things is a list of painters that may run over the border */
function tile(w,h,ground,things=[]){
  const d=new Uint32Array(w*h),set=(x,y,c)=>{x=((x|0)%w+w)%w;y=((y|0)%h+h)%h;d[y*w+x]=c};if(ground)for(let y=0;y<h;y++)for(let x=0;x<w;x++)d[y*w+x]=ground(x,y);for(const g of things)g(set);return pic(w,h,(x,y)=>d[y*w+x]);
}
function mushroom(x,y,rx,r,lit){return set=>{const ry=rx*.62,e=rx*.4,z=rx*.2+1;                   // far away in the mist
  for(let j=0;j<rx*2.6;j++)for(let i=-Math.ceil(z);i<=z;i++)if(1-j/(rx*2.6)>BAY[(y+j&3)<<2|x+i&3])set(x+i,y+ry*.6+j,r[i<0?2:1]);
  for(let i=-Math.ceil(rx);i<=rx;i++){const c=Math.sqrt(Math.max(0,1-(i/rx)**2));for(let j=Math.floor(-ry*c);j<=ry*c+e*c;j++){const k=hyp(i/rx,j/ry);if(j>ry*c)set(x+i,y+j,j<ry*c+2?lit:(i+99)%3?r[1]:r[3]);else set(x+i,y+j,mix(r,k>.94?3.6:2.9-k*.9-j/ry*.5,x+i,y+j))}}
  for(let q=0;q<6;q++){const a=q*1.05+x,l=q?.6:.05,X=x+Math.cos(a)*l*rx,Y=y+Math.sin(a)*l*ry,w=rx*.12+.6;for(let j=-w;j<=w;j++)for(let i=-w;i<=w;i++)if(i*i+j*j*1.8<=w*w)set(X+i,Y+j,lit)}}}
const wheel=(rx,ry,n,f)=>once('wheel'+rx+f,()=>{const r=ramp('#160c1c #23121f #341a26 #4d2329 #7d3329'),w=rx*2+4,h=ry*2+14;return pic(w,h,(x,y)=>{const g=Y=>{const a=(x-rx-2)/rx,b=(Y-ry-2)/ry,q=hyp(a,b),t=((Math.atan2(b,a)/TAU+1)*n+f/8)%1,m=((Math.atan2(b,a)/TAU+1)*5+f/8*5/n)%1;return q>1||q>.84&&(t<.24||t>.76)?0:q<.68&&q>.26&&m>.13&&m<.87?0:q<.1?0:q>.72&&q<.76||q>.22&&q<.25?1:2+(b<-.2?.6:0)-(q>.84?.4:0)};const v=g(y);if(v)return g(y+2)?mix(r,v,x,y):r[4];for(let j=1;j<10;j++)if(g(y-j))return r[j>7?3:j<3?1:0];return 0})});

/* ---------- what lies under the floor, each layer slower than the one above it ---------- */
function lay(cx,c,p,X,Y,W,H,ox=0,oy=0){const w=c.width,h=c.height;ox=Math.round(X*(1-p)+ox);oy=Math.round(Y*(1-p)+oy);for(let y=Y-(((Y-oy)%h)+h)%h;y<Y+H;y+=h)for(let x=X-(((X-ox)%w)+w)%w;x<X+W;x+=w)cx.drawImage(c,x,y)}
const lava=()=>{const r=ramp('#4d182b #7a2329 #a8382a #cf5a2e #ee8a3c #ffc060');return tile(256,256,(x,y)=>mix(r,noise(x/16,y/11.6364,16,22)*3+noise(x/8+5,y/5.8182,32,44)*2.2-.7,x,y))};
const crust=()=>{const r=ramp('#1c0d1e #281122 #381627 #4d1c2a'),P=[];for(let J=0;J<9;J++)for(let I=0;I<6;I++)P.push([.15+.7*hash(I,J+50),.15+.7*hash(I+31,J)]);return tile(256,256,(x,y)=>{const u=x/42.667+noise(x/16+9,y/16,16)*.7,v=y/28.444+noise(x/16,y/16+7,16)*.7;let a=9,b=9;const i=Math.floor(u),j=Math.floor(v);
  for(let q=-1;q<2;q++)for(let p=-1;p<2;p++){const I=((i+p)%6+6)%6,J=((j+q)%9+9)%9,c=P[J*6+I],d=hyp(i+p+c[0]-u,j+q+c[1]-v);if(d<a){b=a;a=d}else if(d<b)b=d}
  const e=b-a;return e<.045?0:e<.1&&BAY[(y&3)<<2|x&3]>(e-.03)*13?0:mix(r,e<.2?3:2.2-e*2.2+noise(x/8,y/8,32)*.9,x,y)})};
const BACK={
 glow(cx,X,Y,W,H,t){
  lay(cx,once('g0',()=>{const r=ramp('#090817 #0c0d22 #0f172f #12263d #17394a');return tile(256,256,(x,y)=>mix(r,noise(x/32,y/21.3334,8,12)*3.4-.4+noise(x/8+3,y/8,32)*.8,x,y))}),.2,X,Y,W,H,t*.03);
  lay(cx,once('g1',()=>{const r=ramp('#0b1024 #0f1a33 #142a40 #1b4350 #2a6a6a'),l=[];for(let i=0;i<9;i++)l.push(mushroom(20+i*53%320,30+hash(i,1)*200|0,9+hash(i,2)*13|0,r,col(i%3?'#2f8f8c':'#7a3f86')));return tile(320,240,null,l)}),.45,X,Y,W,H);
  lay(cx,once('g2',()=>{const r=ramp('#0d0a1e #16112b #211a3a #2f2850 #4a4378'),l=[];for(const [x,y,s] of[[70,60,34],[300,150,42],[150,250,28],[420,300,32]])l.push(mushroom(x,y,s,r,col('#3f7f96')));return tile(480,360,null,l)}),.7,X,Y,W,H);
 },
 forge(cx,X,Y,W,H,t){
  lay(cx,once('f0',lava),.5,X,Y,W,H,t*.12,t*.05);lay(cx,once('f1',crust),.5,X,Y,W,H,-t*.05,t*.02);
  for(let i=0;i<12;i++){const big=i&1,rx=big?92:58,ry=big?66:42,n=big?16:11,c=wheel(rx,ry,n,((t*(big?.05:.08)|0)*(i&2?1:-1)%8+8)%8),w=560,h=460,x=X+((((hash(i>>2,3)*90+(i%4)*145+(i>>2)*60-X*.74)%w)+w+140)%w)-140,y=Y+(((((i>>2)*155+hash(i,4)*60-Y*.74)%h)+h+100)%h)-100;if(x<X+W&&y<Y+H)cx.drawImage(c,Math.round(x),Math.round(y))}
 },
 star(cx,X,Y,W,H,t){
  lay(cx,once('s0',()=>{const r=ramp('#07071a #0b0b26 #121136 #1d1849 #2e2160 #472c74 #6b3d86');return tile(256,256,(x,y)=>{const n=noise(x/32,y/32,8),m=noise(x/16+4,y/16,16),h=hash(x,y);if(h>.9975)return col(h>.9992?'#fff3c8':'#8f9ad8');return mix(r,n*n*6.4+m*1.4-1,x,y)})}),.12,X,Y,W,H,t*.02);
  lay(cx,once('s1',()=>tile(300,260,null,Array.from({length:46},(_,i)=>set=>{const x=hash(i,1)*300|0,y=hash(i,2)*260|0,c=col(['#ffffff','#9fd0ff','#ffd98a','#c79bff'][i&3]);set(x,y,c);if(i%5===0)for(const [a,b] of[[1,0],[-1,0],[0,1],[0,-1]])set(x+a,y+b,col('#6a78c8'))}))),.3,X,Y,W,H);
  lay(cx,once('s2',()=>{const ball=(X,Y,r,k,g)=>set=>{const q=RAMP[RI[k]];for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){const d=hyp(x,y)/r;if(d<=1)set(X+x,Y+y,d>.93?q[0]:mix(q,2.2-(x+y)/r*1.1-d*.9+Math.sin(y*.7+x*.12)*.35,X+x,Y+y))}if(g)for(let a=0;a<260;a++){const b=a/260*TAU,x=Math.cos(b)*r*1.75,y=Math.sin(b)*r*.42-x*.22;if(y>-x*.22||Math.abs(x)>r*.97)for(const e of[1,1.13])set(X+x*e,Y+y*e,q[e>1?2:4])}};
   return tile(520,400,null,[ball(80,90,22,'plum',1),ball(360,60,11,'teal'),ball(300,270,30,'indigo'),ball(130,320,8,'copper'),ball(470,210,14,'rose',1)])}),.5,X,Y,W,H);
  for(let i=0;i<14;i++){const x=X+((hash(i,5)*(W+40)-X*.4)%(W+40)+W+40)%(W+40)-20,y=Y+((hash(i,6)*(H+40)-Y*.4)%(H+40)+H+40)%(H+40)-20,s=(t*.6+i*37)%90;if(s<34){cx.fillStyle=i&1?'#cfe6ff':'#ffe6a8';const X1=Math.round(x),Y1=Math.round(y),z=s>10&&s<24?2:1;cx.fillRect(X1-z,Y1,z*2+1,1);cx.fillRect(X1,Y1-z,1,z*2+1)}}
 },
 stone(cx,X,Y,W,H,t){
  lay(cx,once('w0',()=>{const r=ramp('#0b0f1c #101927 #162632 #1f3738 #2c4c3f #41654a');const l=[];for(let i=0;i<46;i++){const x=hash(i,1)*300|0,y=i*5.6|0,z=13+hash(i,3)*14;l.push(set=>{for(let b=-z*.8;b<=z*.8;b++)for(let a=-z;a<=z;a++){const q=hyp(a/z,b/z/.8)+(noise((a+x)*.3,(b+y)*.35)-.5)*.5;if(q<1)set(x+a,y+b,mix(r,q>.86?0:2.5-b/z*1.2-a/z*.5+(noise(a*.35+x,b*.4)-.5)*2-q*.7,x+a,y+b|0))}})}return tile(300,260,()=>r[0],l)}),.5,X,Y,W,H);
  lay(cx,once('w1',()=>tile(256,256,(x,y)=>noise(x/32,y/16,8,16)*.8+noise(x/16,y/8+3,16,32)*.35-.32>BAY[(y&3)<<2|x&3]?col('#2a2f4a',150):0)),.72,X,Y,W,H,t*.14);
 },
 ember(...a){BACK.forge(...a)},
 frost(cx,X,Y,W,H,t){
  lay(cx,once('i0',()=>{const r=ramp('#080d28 #0c1538 #11204b #173062 #1f4a78 #2a6b86');return tile(256,256,(x,y)=>mix(r,noise(x/32,y/16,8,16)*2.6+noise(x/8,y/4,32,64)*1.3-.3,x,y))}),.7,X,Y,W,H,t*.05);
  const w=once('i1',()=>tile(256,256,(x,y)=>{const n=noise(x/16,y/5.12,16,50)+noise(x/8+7,y/4,32,64)*.3;return Math.abs(n-.9)<.022?col('#3a7ea2',170):n>1.08&&n<1.1?col('#8fd0dc',190):0}));lay(cx,w,.85,X,Y,W,H,t*.11);
  for(let i=0;i<9;i++){const c=once('chip'+i%5,()=>{const z=9+i%5*5,s=N(Array.from({length:7},(_,q)=>{const a=q/7*TAU,k=.7+.3*hash(q,i);return[z+3+Math.cos(a)*z*k,z*.7+3+Math.sin(a)*z*.66*k]}),'floe');s.bake();return pic(z*2+6,z*1.4+14|0,(x,y)=>{const f=s.f(x,y);if(f>0)return f<1.8?RAMP[RI.snow][5]:tone(RI.ice,3.1+noise(x*.12,y*.2)*1.2,x,y);for(let j=1;j<6;j++)if(s.f(x,y-j)>0)return RAMP[RI.ice][j>4?5:2];return 0})}),
   [x,y]=[[4,34],[330,22],[372,60],[-22,150],[388,186],[2,262],[352,268],[-70,70],[430,110]][i];cx.drawImage(c,Math.round(x-c.width/2+Math.sin(t*.011+i)*2),Math.round(y-c.height/2+Math.sin(t*.02+i*2)*1.4))}
 }
};

/* ---------- moving parts ---------- */
const oval=(cx,x,y,rx,ry,n,g)=>{for(let i=0;i<n;i++){const a=i/n*TAU;if(!g||g(i))cx.fillRect(Math.round(x+Math.cos(a)*rx),Math.round(y+Math.sin(a)*ry),2,1)}};
const blot=(cx,x,y,rx,ry)=>{for(let j=-Math.floor(ry);j<=ry;j++){const w=Math.round(rx*Math.sqrt(Math.max(0,1-(j/ry)**2)));if(w)cx.fillRect(Math.round(x)-w,Math.round(y)+j,w*2,1)}};
const strip=(b,v)=>{const l=(v?b.h:b.w)-8,z=(v?b.w:b.h)-10,s=v?b.dy:b.dx,g=(a,c)=>{const q=Math.abs(c-(z-1)/2),u=((s>0?a:-a)+q*.55+400)%20;return u<4&&q<z/2-3?(u<1?RAMP[RI.copper][5]:RAMP[RI.copper][4]):u<5&&q<z/2-3?RAMP[RI.steel][0]:a%5===0?RAMP[RI.steel][0]:0};return once('belt'+[l,z,s>0,v],()=>v?pic(z,l+20,(x,y)=>g(y,x)):pic(l+20,z,(x,y)=>g(x,y)))};
const flame=(r,f)=>once('flame'+r+f,()=>{const w=r*2+8,T=Math.round(r*1.9),b=Math.round(r*.7),h=T+b+4,q=RAMP[RI.fire];return pic(w,h,(x,y)=>{const u=(x-w/2+.5)/r,e=1-u*u;if(e<=0)return 0;const foot=T+Math.sqrt(e)*b;if(y>foot)return 0;const top=T-(T*.95)*Math.pow(e,.8)*(.45+.62*noise(x*.2+f*3.1,f*1.7+5))+Math.sqrt(e)*0,v=(y-top)/(foot-top);if(v<0){const s=hash(x>>1,(y>>1)+f*31);return s>.985&&y>top-14?q[4]:0}
  const n=v*5.2+(noise(x*.22,y*.13+f*2.3)-.5)*2.6;return n<.6?q[2]:n<1.6?q[3]:n<2.9?q[4]:n<4?q[5]:q[6]})});
function drawVent(cx,v,t){
  const s=ventState(v,t),x=v.x,y=v.y,r=v.r;
  if(s<2){const p=((t+v.off)%v.every+v.every)%v.every,a=s?1-(v.every-v.on-p)/40:0;cx.fillStyle=s&&(p>>2&1)?'#ffc85c':s?'#f58a35':'#96292c';for(let j=-Math.round(r*.44);j<=r*.44;j++)if(j%4===2||j%4===-2){const w=Math.round(r*.62*Math.sqrt(Math.max(0,1-(j/(r*.48))**2)));cx.fillRect(x-w,y+j,w*2,s?2:1)}
    if(s){cx.globalAlpha=.16+.2*a;cx.fillStyle='#ff7a30';blot(cx,x,y,r*a,r*.72*a);cx.globalAlpha=1;cx.fillStyle='#ffd070';oval(cx,x,y,r+1,r*.74,44,i=>(i+(t>>2))%4<3)}return}
  cx.globalAlpha=.3;cx.fillStyle='#ff7a30';blot(cx,x,y+1,r+5,r*.72+4);cx.globalAlpha=1;const c=flame(r,(t>>2)%6);cx.drawImage(c,Math.round(x-c.width/2),Math.round(y+r*.7+4-c.height+1));
}
const bouncer=f=>once('pad'+f,()=>{const rx=[13,14,12][f],ry=[9,8,9.5][f],up=[7,4,9][f],r=RAMP[RI.gillp],k=ramp('#fff5e0 #f1cfd0');return pic(32,30,(x,y)=>{const X=x-15.5,top=14-up/2;const d=hyp(X/rx,(y-top)/ry),e=hyp(X/rx,(y-top-up)/ry);if(d>1&&e>1&&!(Math.abs(X)<rx&&y>top&&y<top+up))return 0;if(d>1)return hyp((X)/(rx-1.2),(y-top-up)/(ry-1.2))>1&&y>top+up?col(INK):(x&1)?r[1]:r[3];if(d>.88)return y>top?r[5]:r[1];
  for(const [a,b,s] of[[-5,-2,3],[4,-4,2.3],[4,3,2.7],[-3,4.5,1.6]])if(hyp(X-a,(y-top-b)*1.3)<s)return k[y-top-b>s*.4?1:0];return tone(RI.gillp,3.5-d*.7-(y-top)/ry*.6,x,y)})});
const swirl=(k,f)=>once('gate'+k+f,()=>{const q=RAMP[RI[k]];return pic(38,28,(x,y)=>{const a=(x-18.5)/17,b=(y-13.5)/12,d=hyp(a,b);if(d>1)return 0;if(d>.93)return RAMP[RI.brass][1];if(d>.8)return RAMP[RI.brass][b<0?4:5];if(d>.73)return RAMP[RI.glass][0];const v=2.3+Math.sin(Math.atan2(b,a)*2+d*9-f/8*TAU)*1.7-(d-.4)*1.6+(d<.2?1.6:0);return mix(q,v,x,y)})});
function drawPad(cx,m,p,i,t,calm){
  if(m.theme==='star'){const k=['gill','gillp','fire'][(i>>1)%3];cx.drawImage(swirl(k,calm?0:(t>>2)%8),Math.round(p.x)-19,Math.round(p.y)-14);cx.fillStyle=['#a5f2cf','#ffc0cf','#ffc85c'][(i>>1)%3];if(!calm)for(let q=0;q<5;q++){const u=(t*.011+q*.2+i*.07)%1,a=q*2.5+i;cx.fillRect(Math.round(p.x+Math.cos(a)*11),Math.round(p.y+Math.sin(a)*7-u*20),1,u<.6?2:1)}return}
  const f=calm?0:[0,0,0,0,1,2,0,0][(t+i*23>>3)&7];cx.fillStyle='#0d0914';cx.globalAlpha=.4;blot(cx,p.x+1,p.y+4,16,9);cx.globalAlpha=1;cx.drawImage(bouncer(f),Math.round(p.x)-16,Math.round(p.y)-17);
  cx.fillStyle='#ffd8c8';const l=hyp(p.tx-p.x,p.ty-p.y)*.36+12;for(let q=0;q<5;q++){const u=((calm?0:t*.009)+q*.2)%1;cx.globalAlpha=.65*Math.sin(u*Math.PI);cx.fillRect(Math.round(p.x+(p.tx-p.x)*u),Math.round(p.y-6+(p.ty-p.y+6)*u-Math.sin(u*Math.PI)*l),2,2)}
  cx.globalAlpha=.55;const z=calm?1:1-(t*.009%1)*.35;oval(cx,p.tx,p.ty,12*z,8.4*z,24,q=>q%4<2);cx.globalAlpha=1;
}
const globe=(r,k)=>once('ball'+r+k,()=>{const n=['copper','teal','rose','plum'][k%4],q=RAMP[RI[n]],R=r+2,w=R*4+2;return pic(w,R*2+4,(x,y)=>{const X=x-w/2+.5,Y=y-R-1.5,d=hyp(X,Y)/R,u=X/(R*1.85),v=(Y+X*.18)/(R*.5),g=hyp(u,v);if(g>.74&&g<1&&(v>0||d>1))return RAMP[RI.brass][g>.95||g<.79?1:g>.88?5:4];if(d>1)return 0;return d>.9?q[0]:mix(q,4.2-(X+Y)/R*1.3-d*1.3+Math.sin(Y*1.1+X*.2)*.5,x,y)})});
/* a planet can be drawn again between the characters so it hides the ones behind it */
function drawPlanet(cx,o,t,k=0){const [x,y]=orbitPos(o,t),c=globe(o.r,k);cx.globalAlpha=.42;cx.fillStyle='#0d0914';blot(cx,x,y,o.r+1,o.r*.55);cx.globalAlpha=1;cx.drawImage(c,Math.round(x-c.width/2),Math.round(y-c.height+3))}
/* tick is the simulation tick, so vents, belts and planets match what they do to the players */
function drawMapUnder(cx,m,tick,X,Y,W,H,calm){
  const t=calm?0:tick;(BACK[m.theme]||BACK.stone)(cx,X,Y,W,H,t);cx.drawImage(m.bg,0,0);
  for(const b of m.belts){const v=!b.dx,s=strip(b,v),d=v?b.dy:b.dx,q=((tick*d)%20+20)%20|0;if(v)cx.drawImage(s,0,20-q,s.width,b.h-8,b.x+5,b.y+4,s.width,b.h-8);else cx.drawImage(s,20-q,0,b.w-8,s.height,b.x+4,b.y+5,b.w-8,s.height)}
  for(const v of m.vents)drawVent(cx,v,tick);
  m.orbits.forEach((o,i)=>{const n=Math.round((o.rx+o.ry)*.42),a=((o.phase+o.speed*tick)/TAU%1+1)%1*n;for(let q=0;q<n;q++){const p=o.speed>0?(a-q+n)%n:(q-a+n)%n,[x,y]=orbitPos({...o,phase:q/n*TAU},0);cx.fillStyle=p<9?'#fff3bd':'#d0a355';cx.globalAlpha=p<9?.95-p*.06:.5;cx.fillRect(Math.round(x)-(p<5?1:0),Math.round(y),p<5?3:2,p<5?2:1)}cx.globalAlpha=1;drawPlanet(cx,o,tick,i)});
  m.pads.forEach((p,i)=>drawPad(cx,m,p,i,t,calm));
}
/* light drifting above everybody: small and sparse */
const AIR={glow:[24,['#8ff2d0','#e79bd0','#d8f59a'],-.16,.05],forge:[22,['#ff9a3c','#ffd070','#d64f2a'],-.42,.1],star:[24,['#ffffff','#9fd0ff','#ffe2a0'],.07,.12],stone:[14,['#d8e87a','#9fd46a','#f2f0b0'],-.05,.09],ember:[20,['#ff9a3c','#ffd070','#d64f2a'],-.38,.1],frost:[30,['#ffffff','#cfeaf6','#a4c8de'],.32,-.16]};
function drawMapOver(cx,m,tick,X,Y,W,H,calm){
  const [n,c,vy,vx]=AIR[m.theme]||AIR.stone,t=calm?0:tick,w=W+30,h=H+30;
  for(let i=0;i<n;i++){const s=.6+hash(i,2)*.8,x=((hash(i,3)*997+t*vx*s-X*.18+Math.sin(t*.017*s+i)*9)%w+w)%w-15,y=((hash(i,4)*991+t*vy*s-Y*.18)%h+h)%h-15,b=calm?.6:.5+.5*Math.sin(t*.045*s+i*2);if(b<.12)continue;cx.fillStyle=c[i%3];cx.globalAlpha=.2+b*.55;const z=i%6===0?2:1;cx.fillRect(Math.round(X+x),Math.round(Y+y),z,z);if(z===2&&m.theme!=='frost'){cx.globalAlpha*=.3;cx.fillRect(Math.round(X+x)-1,Math.round(Y+y)-1,4,4)}}
  cx.globalAlpha=1;
}

/* ---------- menu picture: the whole island, shrunk ---------- */
function mapThumb(id,canvas){
  const m=build(id);if(!m)return;const a=[1e9,1e9,-1e9,-1e9];for(let j=0;j<m.edge.gh;j++)for(let i=0;i<m.edge.gw;i++)if(m.edge.F[j*m.edge.gw+i]>0){a[0]=Math.min(a[0],i*G);a[1]=Math.min(a[1],j*G);a[2]=Math.max(a[2],i*G);a[3]=Math.max(a[3],j*G)}
  const w=canvas.width,h=canvas.height,k=Math.min(w/(a[2]-a[0]+24),h/(a[3]-a[1]+44)),W=Math.ceil(w/k),H=Math.ceil(h/k),X=Math.round((a[0]+a[2]-W)/2),Y=Math.round((a[1]+a[3]+16-H)/2);
  let c=sheet(W,H),x=c.getContext('2d');x.translate(-X,-Y);drawMapUnder(x,m,150,X,Y,W,H,true);
  if(typeof IMG!=='undefined')for(const p of[...m.props].sort((a,b)=>a.y-b.y))if(IMG[p.k])x.drawImage(IMG[p.k],Math.round(p.x)-32,Math.round(p.y)-45);
  while(c.width>w*2){const q=sheet(c.width>>1,c.height>>1),z=q.getContext('2d');z.imageSmoothingEnabled=true;z.drawImage(c,0,0,q.width,q.height);c=q}
  const g=canvas.getContext('2d');g.save();g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.clearRect(0,0,w,h);g.drawImage(c,0,0,w,h);g.restore();
}
return{MAPS,useMap,edgeDist,wallDist,keepIn,canLand,ventState,orbitPos,drawMapUnder,drawMapOver,drawPlanet,mapThumb};
})();
