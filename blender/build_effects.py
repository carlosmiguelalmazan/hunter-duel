"""Skill effects as sprite sheets: 96x96 per frame, so you can swap in PNG sheets from a VFX pack.
Needs: pip install numpy pillow"""
import numpy as np, os
from PIL import Image
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','sprites'); N=96
Y,X=np.mgrid[0:N,0:N].astype(float); X-=47.5; Y-=47.5
C=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)]+[255],np.uint8)
MINT=[C(c) for c in('#ffffff','#c9fff0','#5fe3cb','#2a8f96')]; RED=[C(c) for c in('#fff6d8','#ffd070','#f0683c','#9c2740')]; LILA=[C(c) for c in('#f3e6ff','#c79bff','#7c4fd0','#3a2272')]; GOLD=[C(c) for c in('#ffffff','#fff0a8','#ffc53a','#c9732a')]
rng=np.random.default_rng(7); NOISE=rng.random((N,N)); BAY=np.tile(np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16,(24,24))
def paint(v,pal):               # v: 0..1 brightness -> 4 colours
    o=np.zeros((N,N,4),np.uint8); v=v+(BAY-.5)*.1
    for t,c in((.12,3),(.36,2),(.62,1),(.84,0)): o[v>t]=pal[c]
    return o
def sheet(name,rows): Image.fromarray(np.vstack([np.hstack(r) for r in rows])).save(os.path.join(OUT,name+'.png')); print(name,len(rows),'x',len(rows[0]))
wrap=lambda a:(a+np.pi)%(2*np.pi)-np.pi
def crescent(d,prog,r0,w,span,fade,rev=False):
    a=np.arctan2(X,(Y+0)/.78); r=np.hypot(X,Y/.78); rel=wrap(a-d*np.pi/4)*(-1 if rev else 1)    # 0 = down, turning right
    head=span*(prog*2-1); t=(rel+span)/(head+span+1e-6); inside=(rel>-span)&(rel<head)
    th=w*np.clip(t,0,1)**.8*np.clip((head-rel)*6,0,1); e=np.clip(1-np.abs(r-(r0-th*.35))/(th+.01),0,1)
    return np.where(inside,(e**.6)*(.35+.65*np.clip(t,0,1))*fade,0)
SETS={'ash':MINT,'vesper':LILA,'cinder':RED,'sol':GOLD}      # one colour set per hunter
# rows 0-7: swing left to right, rows 8-15: the return swing
for k,pal in SETS.items(): sheet('fx_slash_'+k,[[paint(crescent(d%8,p,36,w,1.75,f,d>7),pal) for p,w,f in((.3,8,1),(.65,13,1),(1,14,1),(1,10,.8),(1,6,.6),(1,3,.45))] for d in range(16)])
def wave(d,i,pal):
    a=np.pi/4*d; u=np.array([np.sin(a),np.cos(a)*.78]); u/=np.hypot(*u); f=X*u[0]+Y*u[1]; s=X*-u[1]+Y*u[0]
    arc=f-(12-(s/22)**2*18); th=9-np.abs(s)*.3+i%2; v=np.where((arc<0)&(arc>-th)&(np.abs(s)<26),1-(-arc)/th*.75,0)
    tail=np.where((f<4)&(f>-26-i*3)&(np.abs(s)<18)&(NOISE*1.0>.80)&(np.sin(s*1.3+i)>0),.45,0); return paint(np.maximum(v,tail),pal)
for k,pal in SETS.items(): sheet('fx_wave_'+k,[[wave(d,i,pal) for i in range(3)] for d in range(8)])
def nova(i,n,pal,spikes):
    p=(i+1)/n; r=np.hypot(X,Y/.62); a=np.arctan2(Y/.62,X); R=46*p**.6; w=11*(1-p)+2
    v=np.clip(1-np.abs(r-R)/w,0,1)*(1.15-p*.6)
    if i<n-2:
        ray=np.abs(np.sin(a*spikes/2+.4))<.10+.05*(1-p); v=np.maximum(v,np.where(ray&(r<R)&(r>R*.25),.8-p*.5,0))
    if i<3: v=np.maximum(v,np.clip(1.2-r/(16-i*3),0,1))
    return paint(np.where(NOISE<p*p*.75,0,v),pal)
for k,pal in SETS.items(): sheet('fx_nova_'+k,[[nova(i,8,pal,9) for i in range(8)]])
def hit(i):
    r=np.hypot(X,Y); a=np.arctan2(Y,X); R=[14,24,28,30,30][i]; star=R*np.abs(np.cos(a*2.5+.5))**6+R*.18; inner=[0,0,8,17,24][i]
    return paint(np.where((r<star)&(r>=inner),1.1-r/(R+2)*.8,0),GOLD)
sheet('fx_hit',[[hit(i) for i in range(5)]])
def level(i):
    p=i/9; w=26*np.sin(np.pi*min(1,p*1.15+.12)); v=np.where((np.abs(X)<w)&(Y<34),(1-np.abs(X)/(w+.1))*.75*np.clip((Y+50)/50,0,1),0); v=np.where((np.sin(X*2.1+7)>.2)&(NOISE>.12),v,v*.5)
    for k in range(9):
        x=(rng2[k,0]-.5)*60; y=34-((p*1.3+rng2[k,1])%1)*76; v=np.maximum(v,np.where((np.abs(X-x)<1.6)&(np.abs(Y-y)<4),.95*(1-p*.6),0))
    r=np.hypot(X,(Y-32)/.45); v=np.maximum(v,np.clip(1-np.abs(r-34*min(1,p*1.6+.15))/4,0,1)*(1-p)); return paint(v,GOLD)
rng2=np.random.default_rng(3).random((9,2)); sheet('fx_victory',[[level(i) for i in range(10)]])
def rise(i):
    p=i/7; v=np.zeros((N,N))
    for k in range(16):
        q=(p*1.1+rng3[k,2]*.35); x=(rng3[k,0]-.5)*34+np.sin(q*7+k)*5; y=30-q*58*rng3[k,1]-4; R=(5+7*rng3[k,1])*np.sin(np.pi*min(1,q)); v=np.maximum(v,np.clip(1.15-np.hypot(X-x,Y-y)/(R+.1),0,1)*.95 if R>.5 else 0)
    r=np.hypot(X,(Y-32)/.45); return paint(np.maximum(v,np.clip(1-np.abs(r-22)/3,0,1)*(1-p)),LILA)
rng3=np.random.default_rng(5).random((16,3)); sheet('fx_shadow',[[rise(i) for i in range(8)]])
def bolt(i):
    r=np.hypot(X,Y); a=np.arctan2(Y,X); return paint(np.clip(1.25-r/(9+1.6*np.sin(a*5+i*1.6)),0,1),LILA)
sheet('fx_bolt',[[bolt(i) for i in range(4)]])
