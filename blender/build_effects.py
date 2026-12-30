"""Skill effects as sprite sheets: 96x96 per frame, so you can swap in PNG sheets from a VFX pack.
Needs: pip install numpy pillow
The hunters' own effects are drawn in four mint shades; the game repaints them in the power colour a player picks.
Run pack_art.py afterwards."""
import numpy as np, os
from PIL import Image
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','sprites'); N=96
Y,X=np.mgrid[0:N,0:N].astype(float); X-=47.5; Y-=47.5
C=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)]+[255],np.uint8)
MINT=[C(c) for c in('#ffffff','#c9fff0','#5fe3cb','#2a8f96')]; LILA=[C(c) for c in('#f3e6ff','#c79bff','#7c4fd0','#3a2272')]; GOLD=[C(c) for c in('#ffffff','#fff0a8','#ffc53a','#c9732a')]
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
# rows 0-7: swing left to right, rows 8-15: the return swing
pal=MINT; sheet('fx_slash',[[paint(crescent(d%8,p,36,w,1.75,f,d>7),pal) for p,w,f in((.3,8,1),(.65,13,1),(1,14,1),(1,10,.8),(1,6,.6),(1,3,.45))] for d in range(16)])
def wave(d,i,pal):
    a=np.pi/4*d; u=np.array([np.sin(a),np.cos(a)*.78]); u/=np.hypot(*u); f=X*u[0]+Y*u[1]; s=X*-u[1]+Y*u[0]
    arc=f-(12-(s/22)**2*18); th=9-np.abs(s)*.3+i%2; v=np.where((arc<0)&(arc>-th)&(np.abs(s)<26),1-(-arc)/th*.75,0)
    tail=np.where((f<4)&(f>-26-i*3)&(np.abs(s)<18)&(NOISE*1.0>.80)&(np.sin(s*1.3+i)>0),.45,0); return paint(np.maximum(v,tail),pal)
sheet('fx_wave',[[wave(d,i,pal) for i in range(3)] for d in range(8)])
def nova(i,n,pal,spikes):
    p=(i+1)/n; r=np.hypot(X,Y/.62); a=np.arctan2(Y/.62,X); R=46*p**.6; w=11*(1-p)+2
    v=np.clip(1-np.abs(r-R)/w,0,1)*(1.15-p*.6)
    if i<n-2:
        ray=np.abs(np.sin(a*spikes/2+.4))<.10+.05*(1-p); v=np.maximum(v,np.where(ray&(r<R)&(r>R*.25),.8-p*.5,0))
    if i<3: v=np.maximum(v,np.clip(1.2-r/(16-i*3),0,1))
    return paint(np.where(NOISE<p*p*.75,0,v),pal)
sheet('fx_nova',[[nova(i,8,pal,9) for i in range(8)]])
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

# ---------- MAGE ----------
ICE=MINT
def spin(d):
    a=np.pi/4*d; u=np.array([np.sin(a),np.cos(a)*.78]); u/=np.hypot(*u); return X*u[0]+Y*u[1],X*-u[1]+Y*u[0]
def shard(d,i):                 # pointed icicle with a cold trail
    f,s=spin(d); w=np.where(f>4,(20-f)*.42,(f+15)*.36); v=np.where((f>-15)&(f<20)&(np.abs(s)<w),1.05-np.abs(s)/(w+.1)*.75,0)
    tail=np.where((f<-8)&(f>-30-i*3)&(np.abs(s)<5)&(NOISE>.62)&(np.sin(f*.9+i*2)>0),.5,0); return paint(np.maximum(v,tail),ICE)
sheet('fx_ice',[[shard(d,i) for i in range(3)] for d in range(8)])
def flake(r,a,R,w,turn):        # six-armed snowflake as a brightness map
    b=np.abs((a+turn+np.pi/6)%(np.pi/3)-np.pi/6); x=r*np.cos(b); y=r*np.sin(b); v=np.where((y<w)&(x<R),1-y/w*.4,0)
    for q in(.45,.72): e=np.abs((x-R*q)*.5-(y)*.87); v=np.maximum(v,np.where((e<w*.8)&(y<R*.26)&(x>=R*q-1),.8,0))
    return v
def orb(i):
    r=np.hypot(X,Y); a=np.arctan2(Y,X); v=np.where(r<17,np.clip(.72-np.abs(r-13)/9*.4,.2,1),0); v=np.maximum(v,flake(r,a,12,2.4,i*np.pi/18))
    return paint(np.maximum(v,np.where((np.abs(r-22)<1.6)&(np.sin(a*4+i*1.2)>.55),.6,0)),ICE)
sheet('fx_orb',[[orb(i) for i in range(6)]])
def comet(i):                   # falls to the lower left
    x,y=X+16,Y-16; r=np.hypot(x,y); a=np.arctan2(y,x); f=(x-y)/2**.5; s=(x+y)/2**.5
    v=np.where(r<13+1.5*np.sin(a*5+i),1.1-r/22,0); w=12*(1-f/58); t=np.where((f>0)&(f<58)&(np.abs(s)<w),(1-f/62)*(.95-np.abs(s)/(w+.1)*.55),0); t=np.where((np.sin(f*.55-i*2.1+s*.4)>.72)&(f>14),0,t)
    return paint(np.maximum(v,t),ICE)
sheet('fx_comet',[[comet(i) for i in range(3)]])
def spikes(i):                  # ice bursting out of the ground
    g=[.45,.9,1,1,.92,.75,.5,.25][i]; v=np.zeros((N,N))
    for k,(x,h,w,l) in enumerate(((-26,20,5,-.35),(26,20,5,.35),(-14,32,6,-.18),(15,30,6,.2),(0,42,8,0),(-6,18,6,-.1),(8,17,6,.12))):
        q=(30+(k>4)*5-Y)/(h*g); c=X-x-l*(30-Y); e=np.where((q>0)&(q<1)&(np.abs(c)<w*(1-q)),np.where(c<0,.95,.55)-.1*q,0); v=np.where(e>0,e,v)
    r=np.hypot(X,(Y-30)/.4); v=np.maximum(v,np.clip(1-np.abs(r-12-i*5)/5,0,1)*(1-i/7)*.8); return paint(np.where(NOISE<max(0,i-4)*.22,0,v),ICE)
sheet('fx_spikes',[[spikes(i) for i in range(8)]])
def blink(i):
    p=i/6; w=15*(1-p)**1.4; v=np.where((np.abs(X)<w)&(np.abs(Y+6)<30),(1-np.abs(X)/(w+.1))*.9,0)
    for k in range(12):
        x=(rng4[k,0]-.5)*(24+30*p); y=26-rng4[k,1]*58-p*14; z=3.6*(1-p)+.6; v=np.maximum(v,np.where(np.abs(X-x)+np.abs(Y-y)<z,1,0))
    return paint(v,ICE)
rng4=np.random.default_rng(11).random((12,2)); sheet('fx_blink',[[blink(i) for i in range(7)]])
def crystal(i):                 # snowflake on the floor when the blizzard starts
    p=(i+1)/9; r=np.hypot(X,Y/.7); a=np.arctan2(Y/.7,X); v=flake(r,a,46*min(1,p*1.7)**.6,3.4,p*.5); return paint(np.where(NOISE<max(0,p-.55)*2,0,v),ICE)
sheet('fx_flake',[[crystal(i) for i in range(9)]])

# ---------- STUN (every hunter) ----------
def shock(i):                   # burst of short lightning around a bright core
    p=i/6; r=np.hypot(X,Y); a=np.arctan2(Y,X); z=(np.abs((r/9+i*.4)%2-1)-.5)*.34; R=16+24*p**.6
    v=np.where((np.abs(np.sin((a+z)*3))<np.clip(6*(1-p*.5)/(r+1),0,1))&(r<R)&(r>R*(.15+p*.6)),1.05-p*.35,0); v=np.maximum(v,np.clip(1.25-r/(15*(1-p)+.1),0,1))
    return paint(np.maximum(v,np.clip(1-np.abs(r-R)/3.2,0,1)*(.8-p*.45)),GOLD)
sheet('fx_stun',[[shock(i) for i in range(7)]])
def freeze(i):                  # the mage's version: a spinning snowflake that flies
    r=np.hypot(X,Y); a=np.arctan2(Y,X); return paint(np.maximum(flake(r,a,20,3,i*np.pi/12),np.where((np.abs(r-24)<1.5)&(np.sin(a*3-i*1.6)>.3),.6,0)),ICE)
sheet('fx_freeze',[[freeze(i) for i in range(4)]])
def block(i):                   # ice around a frozen rival; last frames shatter
    v=np.zeros((N,N)); p=max(0,i-1)/4
    for k,(x,y,w,h) in enumerate(((0,-2,15,30),(-12,10,9,19),(12,9,9,20),(-4,20,12,11),(8,20,11,11))):
        c=X-x*(1+p*1.6); e=np.abs(c)/w+np.maximum(0,np.abs(Y-y+p*p*-10)-h*.55)/(h*.5); u=np.where(e<1,np.where(e>.82,.95,.42 if k%2 else .34),0); u=np.where((e<.8)&(np.abs(c+Y*.35+4)<1.6),.85,u); v=np.maximum(v,u)
    o=paint(np.where(NOISE<p*1.1,0,v),ICE); o[...,3]=np.where(o[...,3]>0,np.where(v>.7,235,120),0); return o
sheet('fx_block',[[block(i) for i in range(5)]])

# ---------- ARCHER ----------
def arrow(d,i):
    f,s=spin(d); v=np.where((np.abs(s)<1.3)&(f>-17)&(f<14),.66,0); v=np.maximum(v,np.where((f>=11)&(f<21)&(np.abs(s)<(21-f)*.42),1,0))
    v=np.maximum(v,np.where((f>-21)&(f<-10)&(np.abs(np.abs(s)-(-9-f)*.35-.6)<1.5),.45,0)); return paint(np.maximum(v,np.where((f<-19)&(f>-34-i*4)&(np.abs(s)<2.5)&(NOISE>.7),.3,0)),MINT)
sheet('fx_arrow',[[arrow(d,i) for i in range(2)] for d in range(8)])
def dragon(d,i):                # huge burning arrow with two twisting tails
    f,s=spin(d); v=np.where((f>4)&(f<34)&(np.abs(s)<(34-f)*.5),1.1-np.abs(s)/((34-f)*.5+.1)*.6,0)
    for q in(1,-1): c=np.sin(f*.17+i*2.1)*q*9*np.clip((14-f)/26,0,1); w=np.clip((f+44)/9,0,5.5); v=np.maximum(v,np.where((f<14)&(f>-44)&(np.abs(s-c)<w),.95-np.abs(s-c)/(w+.1)*.55-np.clip(-f/90,0,.4),0))
    v=np.maximum(v,np.where((f>-6)&(f<16)&(np.abs(np.abs(s)-(16-f)*.75)<2.4),.7,0)); return paint(np.maximum(v,np.where((f<0)&(np.abs(s)<15)&(f>-46)&(NOISE>.93),.6,0)),MINT)
sheet('fx_dragon',[[dragon(d,i) for i in range(3)] for d in range(8)])
def trap(i):                    # jaws on the floor: closed while it arms, then glowing
    r=np.hypot(X,Y/.6); a=np.arctan2(Y/.6,X); R=9 if i==0 else 17; v=np.clip(1-np.abs(r-R)/2.6,0,1)*.62; t=np.abs((a*10/(2*np.pi))%1-.5)*2
    v=np.maximum(v,np.where((r<R)&(r>R-7*(1-t)),.8,0)); return paint(np.maximum(v,np.clip(.35+.3*(i%2)-r/22,0,1)*(1.4 if i else 0)),MINT)
sheet('fx_trap',[[trap(i) for i in range(3)]])
