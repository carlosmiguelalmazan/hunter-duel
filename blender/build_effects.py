"""Skill effects as sprite sheets: 96x96 per frame, so you can swap in PNG sheets from a VFX pack.
Needs: pip install numpy pillow
The hunters' own effects are drawn in four mint shades; the game repaints them in the power colour a player picks.
Run pack_art.py afterwards.
Run:  python build_effects.py                   draws everything
      python build_effects.py fx_puff fx_star   draws only the ones you name"""
import numpy as np, os, sys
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
def sheet(name,rows):
    if sys.argv[1:] and name not in sys.argv[1:]: return
    Image.fromarray(np.vstack([np.hstack(r) for r in rows])).save(os.path.join(OUT,name+'.png')); print(name,len(rows),'x',len(rows[0]))
wrap=lambda a:(a+np.pi)%(2*np.pi)-np.pi
def crescent(d,prog,r0,w,span,fade,rev=False):
    a=np.arctan2(X,(Y+0)/.78); r=np.hypot(X,Y/.78); rel=wrap(a-d*np.pi/4)*(-1 if rev else 1)    # 0 = down, turning right
    head=span*(prog*2-1); t=(rel+span)/(head+span+1e-6); inside=(rel>-span)&(rel<head)
    th=w*np.clip(t,0,1)**.8*np.clip((head-rel)*6,0,1); e=np.clip(1-np.abs(r-(r0-th*.35))/(th+.01),0,1)
    return np.where(inside,(e**.6)*(.35+.65*np.clip(t,0,1))*fade,0)
# rows 0-7: swing left to right, rows 8-15: the return swing
pal=MINT; sheet('fx_slash',[[paint(crescent(d%8,p,36,w,1.75,f,d>7),pal) for p,w,f in((.3,8,1),(.65,13,1),(1,14,1),(1,10,.8),(1,6,.6),(1,3,.45))] for d in range(16)])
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

# ---------- SHARED ----------
def spin(d):
    a=np.pi/4*d; u=np.array([np.sin(a),np.cos(a)*.78]); u/=np.hypot(*u); return X*u[0]+Y*u[1],X*-u[1]+Y*u[0]
def blink(i):
    p=i/6; w=15*(1-p)**1.4; v=np.where((np.abs(X)<w)&(np.abs(Y+6)<30),(1-np.abs(X)/(w+.1))*.9,0)
    for k in range(12):
        x=(rng4[k,0]-.5)*(24+30*p); y=26-rng4[k,1]*58-p*14; z=3.6*(1-p)+.6; v=np.maximum(v,np.where(np.abs(X-x)+np.abs(Y-y)<z,1,0))
    return paint(v,MINT)
rng4=np.random.default_rng(11).random((12,2)); sheet('fx_blink',[[blink(i) for i in range(7)]])

# ---------- STUN (every hunter) ----------
def shock(i):                   # burst of short lightning around a bright core
    p=i/6; r=np.hypot(X,Y); a=np.arctan2(Y,X); z=(np.abs((r/9+i*.4)%2-1)-.5)*.34; R=16+24*p**.6
    v=np.where((np.abs(np.sin((a+z)*3))<np.clip(6*(1-p*.5)/(r+1),0,1))&(r<R)&(r>R*(.15+p*.6)),1.05-p*.35,0); v=np.maximum(v,np.clip(1.25-r/(15*(1-p)+.1),0,1))
    return paint(np.maximum(v,np.clip(1-np.abs(r-R)/3.2,0,1)*(.8-p*.45)),GOLD)
sheet('fx_stun',[[shock(i) for i in range(7)]])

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

# ---------- DUNGEONS (each has its own random numbers, so adding one never changes another) ----------
SPORE=[C(c) for c in('#ffe6fb','#f792e2','#b04acb','#5c2488')]; FIRE=[C(c) for c in('#fff8d2','#ffd052','#ff7a2a','#b8321e')]; BONE=[C(c) for c in('#ffffff','#e9dfd2','#a897b4','#594a73')]; HEAL=[C(c) for c in('#ffffff','#d2ffba','#74e85e','#2a8f4c')]; SKY=[C(c) for c in('#ffffff','#a9dcff','#4f8cf0','#2b3f9c')]
def over(a,b): o=a.copy(); k=b[...,3]>0; o[k]=b[k]; return o
def soft(seed,n):               # smooth looping-friendly noise, 0..1
    g=np.random.default_rng(seed).random((n+1,n+1)); u=np.linspace(0,n-.001,N); i=u.astype(int); f=u-i; f=f*f*(3-2*f); a=g[i][:,i]*(1-f)+g[i][:,i+1]*f; b=g[i+1][:,i]*(1-f)+g[i+1][:,i+1]*f; return a*(1-f[:,None])+b*f[:,None]
PUFFY=soft(21,9)*.6+soft(22,18)*.4
def ball(x,y,r): return 1-np.hypot(X-x,Y-y)/(r+.01)
def dots(D,v=1): return np.max([np.where(np.maximum(np.abs(X-x),np.abs(Y-y))<z,v,0) for x,y,z in D]+[np.zeros((N,N))],0)
def ring(R,w,y=0,flat=.62): return np.clip(1-np.abs(np.hypot(X,(Y-y)/flat)-R)/w,0,1)
def star4(x,y,R,turn=0,k=.55):  # four-point star
    c,s=np.cos(turn),np.sin(turn); a,b=np.abs((X-x)*c+(Y-y)*s)/R,np.abs(-(X-x)*s+(Y-y)*c)/R; return np.clip(1.25-(a**k+b**k)*1.13,0,1.2)

def spore(i):                   # flying spore bomb: a wobbling ball that drops dust
    q=i*np.pi/2; w=1+.09*np.sin(q); x,y=X/w,Y*w; r=np.hypot(x,y); a=np.arctan2(y,x); v=np.where(r<8.6+.9*np.cos(a*7+q),.5-(x+y)*.035,0)
    v=np.where(r>7.2,np.minimum(v,.3),v)
    for sx,sy,z in((-3,-3.5,2.6),(3.5,-1,1.8),(-1,3.6,1.9),(5,4,1.3),(-5.5,2,1.3)): v=np.maximum(v,np.where(np.hypot(x-sx,y-sy)<z,.98 if z>2 else .75,0))
    d=[(12.5*np.cos(k*1.26+q*.4),11.5*np.sin(k*1.26+q*.4),.9+(k+i)%2*.6) for k in range(5)]; return paint(np.maximum(v,dots(d,.7)),SPORE)
sheet('fx_spore',[[spore(i) for i in range(4)]])
rng5=np.random.default_rng(31).random((14,3))
def puff(i):                    # spores burst, then a poison cloud swells and thins out
    p=(i+1)/8; g=1-(1-p)**2.2; v=np.zeros((N,N))
    for k,(a,b,c) in enumerate(rng5):
        A=k*2.4+a; R=(7+19*(k/13)**.6)*g; z=(7+7*b)*(.45+.75*g); e=ball(R*np.cos(A)*1.15,R*np.sin(A)*.8-2*g,z); v=np.maximum(v,np.where(e>0,.2+.75*np.maximum(e,0)**.7-(Y-R*np.sin(A)*.8)*.012,0))
    v=np.where(v>0,v*(1.12-.45*p)+(PUFFY-.5)*.45,0); v=np.where(PUFFY<max(0,p-.42)*1.12,0,v)
    if i<2: v=np.maximum(v,star4(0,0,[22,30][i],.3+i*.4,.7))
    o=paint(v,SPORE); o[...,3]=np.where(o[...,3]>0,int(245-90*max(0,p-.4)),0); d=[(np.cos(k*.9)*(8+38*g*(.55+.45*b)),np.sin(k*.9)*(6+27*g*(.55+.45*b)),1.7-p) for k,(a,b,c) in enumerate(rng5)]; return over(o,paint(dots(d,.95 if i<5 else .7) if i<7 else np.zeros((N,N)),SPORE))
sheet('fx_puff',[[puff(i) for i in range(8)]])
def ember(i):                   # fireball with licking flames on every side
    q=i*np.pi/2; v=np.zeros((N,N)); y=Y-2; r=np.hypot(X,y); v=np.where(r<7.6,1.16-(r/7.6)**1.5*.8,0)
    for x,h,w,ph in((-4,13,3.4,0),(-.6,17,4.6,1.9),(3,14,3.8,3.6),(5,9.5,2.4,5)):   # tongues
        H=h+3*np.sin(q+ph); k=(2-y)/H; s=np.abs(X-x-np.sin(k*3.5-q+ph)*1.7*np.clip(k,0,1)); ww=w*np.clip(1-k,0,1)**.7*np.clip(.35+k*3,0,1); v=np.maximum(v,np.where((k>0)&(k<1)&(s<ww),1-k*.72-s/(ww+.1)*.32,0))
    d=[(np.cos(k*1.57+.5+i*.35)*(10+(i+k)%4*1.6),np.sin(k*1.57+.5+i*.35)*(10+(i+k)%4*1.6)-1,1.4-(i+k)%4*.25) for k in range(4)]; return paint(np.maximum(v,dots(d,.55)),FIRE)
sheet('fx_ember',[[ember(i) for i in range(4)]])
rng6=np.random.default_rng(33).random((12,3))
def flame(i):                   # fire column; its foot stands on row 62
    B=14.5; H=[7,34,56,60,58,50,36,16][i]; W=[13,13,14,15,14,11,7.5,4][i]; h=B-Y; u=h/H; wob=np.sin(h*.16-i*1.5)*3.2*np.clip(u*1.6,0,1); lick=2.4*np.sin(h*.42+i*2.2)+1.6*np.sin(h*.71-i*1.7)
    w=(W*(1-np.clip(u,0,1)**1.7)**.8*(1-.22*np.sin(np.clip(u,0,1)*np.pi))+lick*np.clip(u*1.4,0,1)*np.clip((1-u)*3,0,1)); e=np.abs(X-wob)/(w+.01); v=np.where((h>-1)&(u<1)&(w>.6)&(e<1),1.1-e**1.3*.8-np.clip(u,0,1)*.42,0)
    for sx,sh,sw,ph in((-13,.5,5.5,1),(13,.42,5.5,2.4)):  # side tongues
        hh=H*sh*(1+.25*np.sin(i*2+ph)); k=h/hh; ww=sw*np.clip(1-k,0,1)**.8*(i<7); v=np.maximum(v,np.where((h>-1)&(k<1)&(np.abs(X-sx*(W/14)-np.sin(h*.2+i+ph)*2)<ww),.95-k*.55-np.abs(X-sx*(W/14)-np.sin(h*.2+i+ph)*2)/(ww+.1)*.3,0))
    v=np.where(PUFFY<max(0,i-4)*.17,0,v); base=ring(0,[17,25,27,26,25,21,16,10][i],B+1,.36)*[1.15,1,.9,.85,.8,.65,.5,.35][i]; v=np.maximum(v,np.where(Y>B-9,base,0))
    if 0<i: v=np.maximum(v,dots([((a-.5)*40+np.sin(i+k)*2,B-(8+((i/8+b)%1)*48),.7+c*1.1) for k,(a,b,c) in enumerate(rng6)],.75 if i<6 else .5))
    return paint(v,FIRE)
sheet('fx_flame',[[flame(i) for i in range(8)]])
def star(i):                    # twinkling falling star
    R=[13,11,13,11][i]; v=star4(0,0,R,0,.68)*1.25; v=np.maximum(v,star4(0,0,[7,10,7,10][i],np.pi/4,.8)*.95); d=[(np.cos(k*2.1+i*.6)*(11+(k+i)%3*1.5),np.sin(k*2.1+i*.6)*(11+(k+i)%3*1.5),1) for k in range(3)]; return paint(np.maximum(v,dots(d,.75)),GOLD)
sheet('fx_star',[[star(i) for i in range(4)]])
rng7=np.random.default_rng(35).random((14,3))
def starfall(i):                # the star hits the floor at the frame centre
    p=(i+1)/8; g=p**.6; e=np.zeros((N,N)); o=paint(np.where(PUFFY<max(0,p-.45)*1.1,0,ring(44*g,8*(1-p)+2.5)*(1.1-p*.6)),SKY); o=over(o,paint(ring(30*g,6*(1-p)+1.5)*(1.15-p*.8)*(i<7),GOLD))
    if i<4: e=np.maximum(star4(0,-4*(i>0),[30,40,30,18][i],0,.5)*[1.5,1.6,1.3,1][i],star4(0,-2,[20,24,16,9][i],np.pi/4,.6)*1.15)
    s=np.zeros((N,N))
    for k,(a,b,c) in enumerate(rng7):
        A=k*.449+a*.3; m=g*(.5+.5*b); dx,dy=np.cos(A)*40*m,np.sin(A)*22*m-np.sin(np.pi*min(1,p*(.85+.4*c)))*(6+30*((k*5)%14)/14); s=np.maximum(s,star4(dx,dy,(5.5-3.6*p)*(.7+.6*c),0,.7) if i<7 else dots([(dx,dy,.7)],.5))
    return over(over(o,paint(s,GOLD)),paint(e,GOLD))
sheet('fx_starfall',[[starfall(i) for i in range(8)]])
rng8=np.random.default_rng(37).random((16,3))
def smash(i):                   # ground slam: shockwave, cracks and flying stone, flat on the floor
    p=(i+1)/8; g=p**.55; r=np.hypot(X,Y/.62); a=np.arctan2(Y/.62,X); R=45.5*g-1.5; v=ring(R,9*(1-p)+2)*(1.15-p*.55); v=np.maximum(v,ring(R*.68,5*(1-p)+1.2)*(.75-p*.4))
    crack=np.abs(np.sin(a*3.5+.7*np.sin(r*.22)))<(.16*(1-r/50))*(1.25-p); v=np.maximum(v,np.where(crack&(r<min(R,36))&(r>3),.78-p*.5,0))
    if i<3: v=np.maximum(v,np.clip(1.25-r/(20-i*4),0,1))
    v=np.where(PUFFY<max(0,p-.5)*1.05,0,v); o=paint(v,BONE)
    for k,(b,c,d) in enumerate(rng8):
        A=k*2.4+b; m=6+38*g*(.35+.65*c); x,y=np.cos(A)*m,np.sin(A)*m*.62-np.sin(np.pi*min(1,p*(.95+.35*b)))*(4+22*d); z=(2.1+2.6*((k*7)%16)/16)*(1-.5*p)
        if 0<i<7 and abs(y)<43:
            c1,s1=np.cos(k+i*.5),np.sin(k+i*.5); u,w=np.abs((X-x)*c1+(Y-y)*s1),np.abs(-(X-x)*s1+(Y-y)*c1)/.75; q=np.maximum(u,w); o=over(o,paint(np.where(q<z,np.where(Y-y+(X-x)*.4<0,.75,.5),np.where(q<z+1.3,.2,0)),BONE))
    return o
sheet('fx_smash',[[smash(i) for i in range(8)]])
def heal(i):                    # plus signs rising around a body
    p=i/7; v=ring(9+13*min(1,p*1.6),4*(1-p)+1.2,14.5,.42)*(1-p*.75)*1.1; col=np.where((np.abs(X)<17)&(Y<14)&(Y>-24)&(np.sin(X*.9+2)>.35),.34*np.sin(np.pi*min(1,p+.12))*np.clip((Y+26)/24,0,1),0); v=np.maximum(v,col)
    o=paint(v,HEAL)
    for k,(x0,late,z0) in enumerate(((-15,.0,4),(4,.06,4),(17,.16,3),(-6,.24,3),(11,.32,4),(-19,.36,2),(-11,.46,4),(3,.5,2),(18,.56,3))):
        q=(p*1.45-late)/.9
        if 0<=q<1:
            x=round(x0+1.6*np.sin(q*5+k)); y=round(10-q*36); z=z0-(q>.78)-(q<.1); s=1 if z>2 else 0; dx,dy=np.abs(X-x-.5),np.abs(Y-y-.5)
            plus=lambda e:((dx<=z+e)&(dy<=s+e))|((dy<=z+e)&(dx<=s+e)); o=over(o,paint(np.where(plus(0),np.where(np.maximum(dx,dy)<=max(1,z-2),1,.72),np.where(((dx<=z+1)&(dy<=s))|((dy<=z+1)&(dx<=s))|((dx<=z)&(dy<=s+1))|((dy<=z)&(dx<=s+1)),.24,0)),HEAL))
    return o
sheet('fx_heal',[[heal(i) for i in range(8)]])
rng10=np.random.default_rng(41).random((14,3))
def revive(i):                  # gold ring on the floor (row 62) and a beam from above
    p=i/9; B=14.5; w=[5,12,17,19,19,18,15,11,6,2][i]; b=np.where((np.abs(X)<w)&(Y<B),(1.02-(np.abs(X)/(w+.1))**1.6*.72)*np.clip((Y+46)/38,0,1)*(1 if i<7 else .8),0); b=np.where(np.sin(X*.85+i*.9)>-.35,b,b*.62); b=np.where((np.hypot(X,(Y-B)/.42)<w)&(Y>=B),.8,b)
    R=[10,20,26,30,32,34,36,38,40,42][i]; v=np.maximum(b,ring(R,4.5*(1-p)+1.6,B,.42)*(1.15-p*.6)); v=np.maximum(v,ring(R*.62,2.2,B,.42)*(.8-p*.5)); a=np.arctan2((Y-B)/.42,X); r=np.hypot(X,(Y-B)/.42); v=np.maximum(v,np.where((np.abs(np.sin(a*4+i*.35))<.13)&(r>R*.62)&(r<R),.75-p*.45,0))
    for k,(x,y,c) in enumerate(rng10): v=np.maximum(v,star4(((k*5)%14-6.5)*4.6+x*3,B-2-((p*1.2+y)%1)*50,(3+3*c)*(1-p*.5)*(0 if i==0 else 1)+.1,0,.7))
    return paint(v,GOLD)
sheet('fx_revive',[[revive(i) for i in range(10)]])
rng11=np.random.default_rng(43).random((12,3))
def warp(i):                    # body-high swirl that winds up, flashes and scatters
    p=i/6; x,y=X/.72,Y; r=np.hypot(x,y); a=np.arctan2(y,x); R=[21,23,23,20,14,8,4][i]; tw=a*1-r*.2+i*1.15; arm=np.cos(tw*2); v=np.where((r<R)&(arm>-.15+.1*i),.42+.4*arm+.2*(1-r/R),0)
    o=paint(v,SKY); gold=np.where((r<R)&(np.cos(tw*2-.75)>.86),.8,0); o=over(o,paint(gold,GOLD)); core=[6,8,11,15,18,13,7][i]; o=over(o,paint(star4(0,0,core*1.5,0,.6)*1.1,GOLD if i>2 else SKY)); o=over(o,paint(np.clip(1-np.abs(r-[24,26,27,27,28,29,30][i])/(2.4*(1-p)+.9),0,1)*(.95-p*.5),SKY))
    d=[star4(np.cos(k*.524+i*.5)*(8+16*p)*(.6+.6*c)*.9,np.sin(k*.524+i*.5)*(12+14*p)*(.6+.5*b),3.6-2*p,0,.7) for k,(q,b,c) in enumerate(rng11)]; return over(o,paint(np.max(d,0),GOLD))
sheet('fx_warp',[[warp(i) for i in range(7)]])

# ---------- MAGE (fire; last in the file because it needs the soft-noise helpers above) ----------
def lick(f,s,H,w,ph=0,bend=2.5,full=.75):   # one tongue of flame: f runs from its round foot to its tip, s across it
    k=f/H; u=np.clip(k,0,1); e=np.abs(s-np.sin(u*4.2-ph)*bend*u)/(w*(1-u)**full*np.clip(f/w/1.3,0,1)**.5+.01); return np.where((k>=0)&(k<1)&(e<1),1.04-u*.52-e**1.6*.82,0)
def most(*v): return np.max(np.broadcast_arrays(*v),0)
def burn(v,p): return v if p<=0 else np.where(PUFFY<p,0,np.minimum(v,.2+(PUFFY-p)*7))   # eats holes with a dark rim
def firebolt(d,i):
    f,s=spin(d); q=i*2*np.pi/3; r=np.hypot(f-8,s); v=np.where(r<9,1.14-(r/9)**2*.92,0); a=np.pi/4*d; b=18+i*5
    return paint(most(v,lick(13-f,s,41-i%2*3,8,q,4),lick(11-f,s-5,28+4*np.sin(q),4.6,q+2,3),lick(11-f,s+5,28-4*np.sin(q),4.6,q+4,3),dots([(-np.sin(a)*b+(i-1)*5,-np.cos(a)*b+(i-1)*4,1)],.5)),MINT)
sheet('fx_fire',[[firebolt(d,i) for i in range(3)] for d in range(8)])
def fireball(i):                # like ember(), with a swirling heart and more tongues
    q=i*np.pi/2; y=Y-4; r=np.hypot(X,y); a=np.arctan2(y,X); v=np.where(r<10.4,1.12-(r/10.4)**2*.92,0); T=most(*[lick(8-Y,X-x,h+3*np.sin(q+ph),w,q+ph,3) for x,h,w,ph in((-6.5,21,4.4,0),(-1,31,6.6,1.9),(6,24,4.8,4))])
    v=most(v,T); v=np.where((r<8.6)&(r>3.6)&(np.cos(a*2+r*.45-i*np.pi/2)>.55),np.minimum(v,.73),v)
    return paint(most(v,dots([((b-.5)*22,-10-((i/4+c)%1)*20,.6+a*.8) for a,b,c in rng6[:4]],.55)),MINT)
sheet('fx_ball',[[fireball(i) for i in range(4)]])
def lance(i):                   # falls to the lower left, its point at (-22,22)
    f=((X+22)-(Y-22))/2**.5; s=(X+Y)/2**.5; q=i*2*np.pi/3; h=np.clip(np.minimum(f*.46,(30-f)*.8),0,9)
    o=paint(most(*[lick(f-a,s-b,n+3*np.sin(q+ph),w,q+ph,4) for a,b,n,w,ph in((15,-8,34,5,0),(15,8,34,5,2.5),(27,-6,42,5,4),(27,6,44,5,1),(20,0,62,6.5,3))])*.8,MINT)
    o=over(o,paint(np.where((f>20)&(f<79)&(np.abs(s)<2.8),np.where(np.abs(s)<1.6,.98-f*.004,.25),0),MINT))
    return over(o,paint(np.where((f>0)&(f<30)&(np.abs(s)<h),np.where(np.abs(s)>h-1.7,.25,np.where(np.abs(s)<1.6,1,.75-(s>0)*.25)),0),MINT))
sheet('fx_lance',[[lance(i) for i in range(3)]])
def pillar(i):                  # its foot stands at Y=30
    H=[22,58,72,73,71,64,56,46][i]; up=[0,0,0,0,1,6,14,22][i]; W=[1,1.05,1.1,1.05,1,.85,.7,.55][i]; h=32-up-Y; q=i*1.5
    v=most(*[lick(h,X-x*W,H*g+(2*np.sin(q+ph) if i else 0),w*W,q+ph,b,n) for x,g,w,ph,b,n in((0,.98,14,0,5,.55),(-10,.84,8,2,4,.55),(10,.76,8,4,4,.55),(-18,.54,6.5,1,3,.6),(18,.46,6.5,3,3,.6),(-25,.24,4.5,5,2,.7),(26,.27,4.5,0,2,.7))])
    base=ring(0,[20,31,34,34,32,28,22,15][i],30,.36)*[1.3,1,.9,.85,.75,.6,.45,.35][i]; v=most(burn(v,[0,0,0,0,.2,.33,.44,.52][i]),np.where(Y>21,base,0))
    return paint(most(v,dots([((a-.5)*56+np.sin(i+k)*2,28-(10+((i/8+b)%1)*58),.8+c*1.1) for k,(a,b,c) in enumerate(rng6)],.72 if i<6 else .5) if i else 0),MINT)
sheet('fx_pillar',[[pillar(i) for i in range(8)]])
def cage(i):                    # the flying stun: three flames chase each other round a small core
    r=np.hypot(X,Y); a=np.arctan2(Y,X); third=2*np.pi/3; v=np.clip(1-np.abs(r-19)/2.4,0,1)*.5
    for g,o,w in((0,0,6.4),(.2,4,4)):   # each flame and the smaller tongue that peels off it
        t=((a-(i/4-g)*third)%third)/third; e=np.abs(r-19-(1-t)**1.6*(7+o))/(w*t**.7*np.clip((1-t)*7,0,1)**.5+.01); v=most(v,np.where(e<1,.32+.7*t-e**2*.62,0))
    return paint(most(v,np.where(r<7+i%2,1.1-(r/7.5)**2*.85,0)),MINT)
sheet('fx_cage',[[cage(i) for i in range(4)]])
def cell(i):                    # cage of fire over a held rival (feet at Y=20), open in the middle; frames 3-6 fall apart
    p=max(0,i-2)/4; q=i*2*np.pi/3; v=np.zeros((N,N))
    for y,R in((19,24),(-6,22)):   # the far side of each ring is left out where the body hides it
        R+=p*13; y-=p*6; v=most(v,np.where((Y>y)|(np.abs(X)>16),ring(R,4.6,y,.34)*.95,0))
        v=most(v,np.clip(1-np.abs(Y-y-np.sqrt(np.maximum(R*R-X*X,0))*.34)/3.2,0,1)*(np.abs(X)<R)*.98)
        for k in range(12):
            A=(k+i/3)*np.pi/6; x,z=np.cos(A)*R,np.sin(A)*R*.34
            if z>0 or abs(x)>17: v=most(v,lick(y+z+3-Y,X-x,(12+3*np.sin(q+k*2))*(1-p*.4),3.8,q+k,1.5))
    for k,(x,b,h) in enumerate(((-23,20,50),(-14,27,34),(14,27,34),(23,20,50))): v=most(v,lick(b-p*14-Y,X-x*(1+p*.55),h*(1-p*.4)+2*np.sin(q+k*2),3.7,q+k*1.6,2.5,.5))
    v=burn(v*(1-p*.4),[0,0,0,.26,.37,.46,.55][i]); o=paint(most(v,dots([((a-.5)*62,20-b*46-p*14,.7+c) for a,b,c in rng6],.5) if i>2 else v),MINT); o[...,3]=np.where(o[...,3]>0,int(255-120*p),0); return o
sheet('fx_cell',[[cell(i) for i in range(7)]])
def step(i):                    # dash: a body-high burst that thins into rising embers
    p=i/6; H=[46,62,60,54,45,35,26][i]; W=[1.15,1.15,1.1,1,.88,.74,.6][i]; h=25-p*20-Y; q=i*1.7
    v=burn(most(*[lick(h-z,X-x*(1+p*.5),H*g,w*W,q+ph,4,.65) for x,z,g,w,ph in((0,0,1,10,0),(-9,2,.76,7,2),(9,2,.82,7,4),(-17,6,.45,4.5,1),(17,6,.5,4.5,3))]),[0,0,0,.24,.35,.45,.54][i])
    return paint(most(v,dots([((a-.5)*(36+22*p),24-b*50-p*18,1+c*1.4-p*.4) for a,b,c in rng7],.72 if i<4 else .5) if i else v),MINT)
sheet('fx_step',[[step(i) for i in range(7)]])
def scorch(i):                  # burning patch, flat on the floor
    p=i/7; r=np.hypot(X,Y/.62); a=np.arctan2(Y/.62,X); R=[18,29,33,33,33,32,31,29][i]; edge=R+1.1*np.sin(a*5+2)+.9*np.sin(a*9); gone=[0,0,0,0,.25,.38,.47,.55][i]
    heat=.26+np.clip(1-r/edge,0,1)*.55*(1-p)+(PUFFY-.5)*.5*(1-p); o=paint(burn(np.where(r<edge,np.maximum(heat,.2),0),gone),MINT); o[...,3]=np.where(o[...,3]>0,int(200-70*p),0)
    crack=np.abs(np.sin(a*2.5+.8*np.sin(r*.25)))*r<2.2-r*.03; v=np.where(crack&(r<edge-2)&(PUFFY>gone),[1,1,.95,.8,.7,.62,.5,.4][i]-r*.006,0)
    if i<3: v=most(v,ring(R,[7,5.5,4][i])*[1.3,1.1,.85][i],1.3-r/[20,14,7][i])
    z=[0,.6,1,1,.88,.68,.45,0][i]
    if z:
        for k in range(12): A=k*np.pi/6+.2; m=27 if k%2 else 24; v=most(v,lick(np.sin(A)*m*.62+3-Y,X-np.cos(A)*m,([13,20][k%2]+4*np.sin(i*2+k*2.3))*z,5.6*z**.6,i*1.7+k,2.5))
    return over(o,paint(most(v,dots([((b-.5)*56,(c-.5)*26-(4+22*((i/8+d)%1)),.7+d*.8) for b,c,d in rng6],.68-p*.2) if i else v),MINT))
sheet('fx_scorch',[[scorch(i) for i in range(8)]])

# ---------- ASSASSIN (daggers and shadow smoke; x,y may also be the f,s of spin) ----------
def taper(x,y,a,b,w,w2=0,top=1.05):   # stroke from a to b that narrows from w to w2: bright heart, dark rim
    dx,dy=b[0]-a[0],b[1]-a[1]; t=np.clip(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy+.01),0,1); r=np.hypot(x-a[0]-t*dx,y-a[1]-t*dy)/(w+(w2-w)*t+.01); return np.where(r<1,top-r**1.5*.8,0)
def fade(o,k): o[...,3]=o[...,3]*k; return o
def dagger(o,x,y,a,L):          # small dagger with its guard at x,y, pointing along angle a
    c,s=np.cos(a),np.sin(a); f,w=(X-x)*c+(Y-y)*s,np.abs(-(X-x)*s+(Y-y)*c); h=min(2.9,L*.24)*np.clip((L-f)/L*1.7,0,1)
    body=lambda e:((f>=0)&(f<L+e)&(w<h+e))|((np.abs(f)<1.3+e)&(w<L*.32+e))|((f<0)&(f>-L*.42-e)&(w<1.1+e)); v=np.where(f>1.3,np.where(-(X-x)*s+(Y-y)*c<.3,1,.75),.5)
    return over(o,paint(np.where(body(0),v,np.where(body(1.1),.24,0)),MINT))
def wave(d,i):                  # two crossed blades, bowed forwards, with speed lines behind
    f,s=spin(d); o=paint(most(*[taper(f,s,(b-4,x),(b-15-(k*5+i*7)%12,x),1.7,.3,.72) for k,(x,b) in enumerate(((-19,-4),(-11,2),(-4,-3),(4,0),(12,1),(19,-5)))]),MINT)
    for q in(1,-1): e=7+q*s*.6-(s/26)**2*12-f; w=(6.4+i%2*.8)*np.clip(1-(s/27)**2,0,1)**.8; o=over(o,paint(np.where((e>0)&(e<w),1.12-e/(w+.01)*.95,np.where((e>-1.1)&(e<=0)&(w>1),.24,0)),MINT))
    return o
sheet('fx_wave',[[wave(d,i) for i in range(3)] for d in range(8)])
def whirl(i):                   # six daggers on two rings race round the caster, then fly apart
    R=[16,28,37,41,41,41,40,41][i]; p=max(0,i-4)/3; r=np.hypot(X,Y/.7); a=np.arctan2(Y/.7,X); v=np.zeros((N,N)); D=[]
    for k in range(6):
        A=k*np.pi/3+i*np.pi*2/9; m=R*(1-.24*(k%2)*(1-p)); t=((A-a)%(2*np.pi))/(1.25-p*.5); e=np.abs(r-m*(1-t*[.3,.22,.12,.05,0,0,0,0][i]))/(4.2*(1-p*.5)*np.clip(1-t,0,1)**.8+.01); v=most(v,np.where((t<1)&(e<1),(.8-p*.3)*(1-t*.55)-e**2*.3,0)); D.append((np.cos(A)*m,np.sin(A)*m*.7,np.arctan2(np.cos(A)*.7,-np.sin(A))-p*.9))
    o=fade(paint(burn(v,p*.6),MINT),1-p*.4)
    for x,y,b in D: o=dagger(o,x,y,b,[8,12,14,14,14,12,10,7][i])
    return over(o,paint(dots([(x*.8+np.sin(k*5+n*9)*5,y*.8+np.cos(k*7+n*4)*5,1.5-p*.7) for k,(x,y,b) in enumerate(D) for n in range(2)],.66),MINT)) if p else o
sheet('fx_whirl',[[whirl(i) for i in range(8)]])
rng12=np.random.default_rng(51).random((10,3))
def pierce(d,i):                # stab: one long spike, a flash at its point, then shards
    f,s=spin(d); a,b=[(0,24),(0,38),(2,41),(16,41),(29,41),(40,41)][i]; h=[4,5,4.6,3.2,1.8,0][i]*np.clip((f-a)/8,0,1)**.7*np.clip((b-f)/(b-a)*1.2,0,1)**.8; e=np.abs(s)/(h+.01)
    v=np.where((e<1)&(h>.3),1.12-e**1.8*.95,0)
    if i<4: v=most(v,*[taper(f,s,(b*.62-n*8,q*(6+n*3.5)),(a-1+n*2,q*(6+n*3.5)),1.7,.3,.72-n*.12) for q in(1,-1) for n in range(2) if b*.62-n*8>a+4])
    if i>2: g=(i-2)/3; v=most(v,*[taper(f,s,(40-c*16-g*4,q*(3+9*g)*(.5+b)),(40-c*16-g*4+7*(1.2-g),q*(3+9*g)*(.5+b)*1.45),2.6-g,.3,1.05-g*.35) for k,(b,c,_) in enumerate(rng12[:8]) for q in[k%2*2-1]])
    if 0<i<4: z=[0,14,20,13][i]; v=most(v,1.45-(np.abs((f-[0,34,36,37][i])/z*(1.9 if i==2 else 1.2))**.55+np.abs(s/z)**.55)*1.4)
    return paint(v,MINT)
sheet('fx_pierce',[[pierce(d,i) for i in range(6)] for d in range(8)])
rng13=np.random.default_rng(53).random((11,3))
def smoke(i):                   # low curling smoke at the feet that tears into wisps
    g=[.55,.85,1,1.1,1.2,1.3][i]; p=max(0,i-1)/4; o=np.zeros((N,N,4),np.uint8)
    for k,(a,b,c) in enumerate(rng13):
        u=(k*4%11)/5-1; z=(5+3.4*a)*[.8,1,1,.92,.8,.62][i]; q=1 if k%2 else -1; x,y=u*15*g,22-z-(1-u*u)*(k%3)*5.5*g-p*8*(.3+c); r=np.hypot(X-x,Y-y); A=np.arctan2(Y-y,(X-x)*q); e=r/z
        v=np.where(e<1,.66-(Y-y+(X-x)*.4)/z*.2,0); v=np.where((np.cos(A-r*.75+i*.8+k)>.55)&(e>.2)&(e<1),.3,v); v=np.where(e>.8,np.minimum(v,.22),v); v=np.where(np.hypot(X-x+q*z*.5,Y-y-z*.3)<z*p*.95,0,v)
        o=over(o,paint(v,MINT))
    return fade(o,1-p*.35)
sheet('fx_smoke',[[smoke(i) for i in range(6)]])

# ---------- ARCHER (wind, feathers, lightning) ----------
def quill(f,s,L,z=1,rim=1.1):   # arrow of half length L: head, shaft, two swept feathers
    w=np.abs(s); body=lambda e:((f>-L+2-e)&(f<L-6)&(w<1.2*z+e))|((f>L-11*z-e)&(f<L+e)&(w<(L-f)*.46+e))|((f>-L-e)&(f<-L+11*z+e)&(np.abs(w-(-L+11*z-f)*.38-.8)<1.6*z+e)&(w<5*z+e))
    return paint(np.where(body(0),np.where(f>L-11*z,np.where(s<.5,1,.75),np.where(w<1.2*z,.97,.74)),np.where(body(rim),.24,0)),MINT)
def gale(d,i):                  # strong arrow: a ribbon of wind winds round the shaft
    f,s=spin(d); q=f*.21-i*2*np.pi/3; g=np.clip((f+33)/14,0,1)*np.clip((15-f)/8,0,1); e=np.abs(s-np.sin(q)*(11-5*np.clip((f+33)/48,0,1)))/(4*g+.01); v=np.where((g>.12)&(e<1),.95-e**2*.65,0); front=np.cos(q)>0
    o=over(over(paint(np.where(front,0,v*.6),MINT),quill(f,s,22,1.1)),paint(np.where(front,v,0),MINT))
    e=28-s*s*.09-f; return over(o,paint(np.where((e>0)&(e<3.4)&(np.abs(s)<10),1.02-e*.12-np.abs(s)*.05,0),MINT))
sheet('fx_gale',[[gale(d,i) for i in range(3)] for d in range(8)])
def wing(d,i):                  # slim arrow with two small wings of light
    f,s=spin(d); w=np.abs(s); z=[0,1.5,-1.5][i]; o=np.zeros((N,N,4),np.uint8)
    for a,b,h,t in(((-3,5),(-18,11+z),2.6,.6),((0,5),(-13,16+z),3,.8),((3,4),(-6,19+z),3.3,1.05)): o=over(o,paint(taper(f,w,a,b,h,.7,t),MINT))
    return over(o,quill(f,s,17,.75))
sheet('fx_wing',[[wing(d,i) for i in range(3)] for d in range(8)])
def jolt(d,i):                  # stun arrow: lightning jumps along the shaft
    f,s=spin(d); g=np.random.default_rng(55+i).random((2,5,2)); v=np.zeros((N,N)); r=np.hypot(f-14,s)
    for h in(0,1):
        P=[(10-k*8-h*2+g[h,k,0]*3,(1 if (k+h)%2 else -1)*(8+4.5*g[h,k,1])) for k in range(5)][:4+h*(i%2)]; P=[P[0]]+[c for a,b in zip(P,P[1:]) for c in(((a[0]+b[0])/2-2.5,(a[1]+b[1])/2),((a[0]+b[0])/2+2.5,(a[1]+b[1])/2),b)]
        if h: P=P[2:]
        v=most(v,*[taper(f,s,a,b,1.7,1.4,1.05) for a,b in zip(P,P[1:])],taper(f,s,P[-1],(P[-1][0]-6,P[-1][1]*1.35),1.7,.3,.9),taper(f,s,P[0],(P[0][0]+6,P[0][1]*1.4),1.7,.3,.9))
    o=over(fade(paint(np.where(r<8.5+i%2,.3,0),MINT),.45),paint(v,MINT)); o=over(o,quill(f,s,20)); return over(o,paint(1.4-(np.abs((f-14)/[13,10,15][i])**.6+np.abs(s/[15,12,17][i])**.6)*1.4,MINT))
sheet('fx_shock',[[jolt(d,i) for i in range(3)] for d in range(8)])
def horn(a,c,b,w,g=1):          # curved thorn from a to b, bent towards c, grown to share g
    return most(*[ball(*[(1-t)**2*a[n]+2*t*(1-t)*c[n]+t*t*b[n] for n in(0,1)],w*(1-t/g)**.55+.5)*1.25 for t in np.linspace(0,g,30)])
rng14=np.random.default_rng(57).random((14,3))
def snare(i):                   # the trap springs: flash on the floor, toothed jaws shoot up and lock over the middle
    g=[0,.45,.85,1,1,1,1,1][i]; shut=[0,0,.25,.7,1,1,1,1][i]; p=max(0,i-5)/2; v=ring(22+[0,2,2,1,0,0,0,0][i],[6,5,4,3.4,3,3,2.6,2][i],14,.6)*[1.4,1.2,1,.8,.7,.6,.5,.35][i]; o=paint(v,MINT)
    if i<2: o=over(o,paint(star4(0,14,[30,20][i],0,.6)*1.2,MINT))
    if g:
        for q in(1,-1):
            m=1-shut; A,B,D=(21,16),(34+m*3,-6),(m*24-1,-23+p*6); at=lambda t:[(1-t)**2*A[n]+2*t*(1-t)*B[n]+t*t*D[n] for n in(0,1)]; v=horn((q*A[0],A[1]),(q*B[0],B[1]),(q*D[0],D[1]),5.4,g)
            for t,L in((.16,10),(.4,11),(.64,9)):
                if t<g: x,y=at(t); v=most(v,taper(X*q,Y,(x,y),(x-L,y-3+t*12),3.4*min(1,g*1.2),.4,1.15))
            o=over(o,paint(burn(v,[0,0,0,0,0,0,.4,.55][i]),MINT))
    if i==4: o=over(o,paint(star4(0,-21,14,0,.6)*1.2,MINT))
    if i>5: o=over(o,paint(dots([((a-.5)*46,-14+b*30+p*8,1+c*1.2) for a,b,c in rng14],.6),MINT))
    return o
sheet('fx_snare',[[snare(i) for i in range(8)]])
def feather(o,x,y,a,L):         # little feather, quill end at x,y
    c,s=np.cos(a),np.sin(a); f,w=((X-x)*c+(Y-y)*s)/L,(-(X-x)*s+(Y-y)*c)/L; b=.24*np.sin(np.pi*np.clip(f,0,1)**.7)*(1-.45*((f>.42)&(f<.52)))+.02; e=np.abs(w-f*f*.2)/b; return over(o,paint(np.where((f>-.3)&(f<1)&(np.abs(w-f*f*.2)<np.maximum(b,.06)),np.where(e<.3,1,np.where(e>.72,.28,.72)),0),MINT))
rng15=np.random.default_rng(59).random(6)
def gust(i):                    # take-off: wind swirls flat on the floor (Y=14) and throws feathers up
    p=i/5; R=[11,19,25,28,30,31][i]; r=np.hypot(X,(Y-14)/.5); a=np.arctan2((Y-14)/.5,X); v=np.zeros((N,N))
    for k in range(3):
        for m,w in((1,5.6),(.62,3.8)): t=((k*2.094+i*.75+m*2-a)%(2*np.pi))/2.5; e=np.abs(r-R*m*(1+.22*t))/(w*(1-p*.55)*np.clip(1-t,0,1)**.7*np.clip(t*9,0,1)**.5+.01); v=most(v,np.where((t<1)&(e<1),(1.05-p*.45)*(1-t*.5)-e**2*.4,0))
    o=fade(paint(burn(v,[0,0,0,.2,.36,.48][i]),MINT),1-p*.35)
    if i:
        for k,c in enumerate(rng15): x=(k-2.5)*(4+9*p**.7); o=feather(o,x,12-np.sin(np.pi*min(.75,p*.8))*(24+20*(k*3%5)/4),-1.57+(k-2.5)*.22+p*(.9 if k%2 else -.9),(14+3*c)*(1-p*.25))
    return o
sheet('fx_gust',[[gust(i) for i in range(6)]])
