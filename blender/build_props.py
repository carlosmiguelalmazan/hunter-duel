"""Builds the dungeon scenery (64x64, one direction, feet on the same row as the arena pillar) and the portal gate (4 frames).
Run:  python build_props.py             (needs: pip install bpy pillow, Python 3.13)
      python build_props.py gate cog    builds only the ones you name"""
from kit3d import *
def new(name): m=Model(name,64); m.joint('body','turntable',(0,0,0)); return m,m.part
cs=lambda a,r=1:(r*math.cos(R(a)),r*math.sin(R(a)))

# ---------- GLOWCAP HOLLOW ----------
def shroom(P,x,y,h,r,cap,stem,spot,lean=0):
    P('tube','body',stem,(x+math.sin(R(lean))*h*.45,y,h*.45),(r*.3,r*.3,h*.5),(0,lean,0)); X=x+math.sin(R(lean))*h
    P('ball','body',cap,(X,y,h),(r,r*.95,r*.62),(0,lean,0)); P('ring','body',spot,(X,y,h-r*.06),(r*.93,r*.88,r*.3),(0,lean,0),glow=True)
    for a,k in((250,.62),(315,.66),(200,.7),(80,.4)): q=cs(a,r*k); P('ball','body',spot,(X+q[0],y+q[1],h+r*.62*math.sqrt(1-k*k)),(r*.17,r*.17,r*.09),glow=True)
def glowcap():
    m,P=new('glowcap'); V='#7a4fd0'; S='#cdbfe0'; T='#6ff5dc'
    P('rock','body','#4a4460',(0,0,.03),(.5,.44,.16)); P('ball','body',S,(0,0,.16),(.28,.26,.22))
    P('tube','body',S,(0,0,.75),(.17,.17,.7)); P('ring','body','#a08fc4',(0,0,1.02),(.2,.2,.4)); P('box','body',T,(-.02,-.17,.62),(.035,.03,.2),glow=True)
    P('ball','body',V,(0,.02,1.5),(.68,.64,.42)); P('ring','body',T,(0,.02,1.45),(.64,.6,.24),glow=True)
    for a,k,q in((255,.42,.13),(310,.47,.1),(200,.46,.1),(90,.35,.12),(20,.45,.09),(150,.5,.08)): c=cs(a,k); P('ball','body',T,(c[0],c[1]+.02,1.5+.42*math.sqrt(max(0,1-(k/.66)**2))),(q,q,q*.5),glow=True)
    shroom(P,.4,-.2,.5,.23,V,S,T,12); shroom(P,-.4,-.12,.34,.18,'#3f8f9a',S,T,-14); m.ready(); m.render(1)
def sprout():
    m,P=new('sprout'); S='#cdbfe0'; T='#6ff5dc'; V='#7a4fd0'; F='#3f9a5e'
    P('rock','body','#4a4460',(0,.02,0),(.52,.42,.12))
    for a in(10,40,140,172,205,335): c=cs(a,.4); P('cone','body',F,(c[0],c[1]*.7+.06,.2),(.09,.05,.32),(0,(62 if c[0]>0 else -62)*(1 if a not in(40,140) else .5),0)); 
    shroom(P,.02,.08,.72,.31,V,S,T,3); shroom(P,-.32,-.08,.42,.21,'#3f8f9a',S,T,-12); shroom(P,.34,-.1,.38,.2,V,S,T,14); shroom(P,.04,-.3,.2,.15,'#3f8f9a',S,T,0); m.ready(); m.render(1)

# ---------- SLEEPING FORGE ----------
def boiler():
    m,P=new('boiler'); I='#7a7488'; D='#443f56'; B='#b07a48'; F='#ff8a2e'; Y='#ffe07a'
    P('box','body',D,(0,0,.1),(.5,.46,.12)); P('tube','body',I,(-.06,0,.78),(.42,.42,.62)); P('ball','body',I,(-.06,0,1.4),(.42,.42,.26))
    for z in(.26,1.34):
        P('ring','body',B,(-.06,0,z),(.42,.42,.3))
        for a in(196,226,256,284,314,344): c=cs(a,.5); P('ball','body','#ffd9a0',(c[0]-.06,c[1],z),(.045,.045,.045))
    P('tube','body',B,(-.06,-.39,.72),(.31,.31,.05),(90,0,0)); P('tube','body',F,(-.06,-.42,.72),(.24,.24,.05),(90,0,0),glow=True); P('ball','body',Y,(-.06,-.47,.64),(.16,.03,.12),glow=True)
    P('box','body',D,(-.06,-.52,.72),(.025,.02,.24)); P('box','body',D,(-.06,-.52,.74),(.24,.02,.025))
    P('ball','body','#efe6d0',(-.06,-.41,1.14),(.12,.05,.11)); P('box','body','#c2342e',(-.03,-.47,1.16),(.015,.02,.06),(0,40,0))
    P('tube','body',B,(-.06,0,1.72),(.1,.1,.16)); P('ring','body',D,(-.06,0,1.86),(.11,.11,.3))
    P('tube','body',B,(.5,0,.68),(.11,.11,.62)); P('ball','body',B,(.5,0,1.3),(.13,.13,.13)); P('tube','body',B,(.36,0,1.3),(.1,.1,.14),(0,90,0)); P('ring','body',D,(.5,0,.36),(.12,.12,.35)); P('ring','body',D,(.5,0,1.02),(.12,.12,.35)); m.ready(); m.render(1)
def cog():
    m,P=new('cog'); B='#b07a48'; D='#6e4630'; I='#5f5a70'; o=m.joint('gear','body',(0,.1,.06)); o.rotation_euler=(R(-14),R(9),0)
    for i in range(19):
        a=i*10; c=cs(a,.56); P('box','gear',B,(c[0],0,c[1]),(.13,.13,.07),(0,-a,0))
    for i in range(7): a=8+i*27.3; c=cs(a,.76); P('box','gear',B,(c[0],0,c[1]),(.12,.12,.095),(0,-a,0),bevel=.1)
    for a in(30,90,150): c=cs(a,.3); P('box','gear',D,(c[0],.02,c[1]),(.22,.07,.055),(0,-a,0))
    P('tube','gear',B,(0,0,.02),(.2,.2,.17),(90,0,0)); P('tube','gear',D,(0,-.14,.02),(.1,.1,.08),(90,0,0))
    for a in(24,60,96,132,168): c=cs(a,.57); P('ball','gear','#ffd9a0',(c[0],-.14,c[1]),(.045,.03,.045))
    P('rock','body',I,(-.5,-.06,.02),(.32,.26,.17)); P('rock','body',I,(.52,-.04,.02),(.3,.26,.15)); P('rock','body','#4a4658',(0,-.16,-.02),(.52,.24,.13)); m.ready(); m.base['gear']=tuple(o.location); m.render(1)

# ---------- STARFALL OBSERVATORY ----------
def obelisk():
    m,P=new('obelisk'); C='#36408f'; D='#262c66'; G='#e8c05a'; W='#e4f6ff'
    P('box','body',D,(0,0,.1),(.5,.46,.12)); P('box','body',G,(0,0,.25),(.42,.39,.05)); P('box','body',C,(0,0,.98),(.33,.3,.72),bevel=.08); P('box','body',G,(0,0,1.68),(.37,.34,.05))
    for i in range(3): P('box','body',C,(0,0,1.78+i*.11),(.29-i*.09,.27-i*.08,.07),bevel=.1)
    P('ball','body',W,(0,0,2.12),(.1,.1,.12),glow=True)
    S=[(-.2,.5,.045),(.06,.66,.06),(.19,.92,.045),(-.08,1.1,.07),(.14,1.42,.05)]; y=-.32
    for x,z,q in S: P('box','body',W,(x,y-.01,z),(q,.02,q),(0,45,0),glow=True,bevel=.02)
    for (x,z,_),(u,v,_) in zip(S,S[1:]): P('box','body','#5f7ce0',((x+u)/2,y+.015,(z+v)/2),(math.hypot(u-x,v-z)/2,.012,.022),(0,-math.degrees(math.atan2(v-z,u-x)),0),glow=True,bevel=.02)
    for x in(-1,1): P('cone','body',G,(x*.44,-.36,.3),(.07,.07,.14))
    m.ready(); m.render(1)
def globe():
    m,P=new('globe'); G='#e8b85a'; D='#8a5f34'; C='#3f5fc0'; W='#d6f0ff'
    P('tube','body','#4a4460',(0,0,.05),(.42,.38,.08)); P('tube','body',D,(0,0,.16),(.24,.22,.07)); P('tube','body',G,(0,0,.27),(.07,.07,.1))
    for a in(0,90,180,270): c=cs(a+45,.3); P('ball','body',G,(c[0],c[1],.14),(.07,.07,.06))
    def hoop(c,r,w,rot,x=0):                              # thin brass ring
        o=m.joint(f'h{r}{rot}','body',(0,0,.9)); o.rotation_euler=[R(a) for a in rot]
        for i in range(24): a=i*15; q=cs(a,r); P('box',o.name,c,(q[0],0,q[1]),(w,w*1.5,r*.15),(0,-a,0),bevel=.2)
    P('ball','body',C,(0,0,.9),(.25,.25,.25)); P('ball','body',W,(-.08,-.2,.99),(.05,.04,.05),glow=True); P('ball','body','#5fc99a',(.09,-.2,.9),(.1,.06,.09))
    hoop(G,.58,.055,(0,0,0)); hoop(G,.5,.045,(62,28,0)); hoop(D,.5,.04,(-58,0,30)); P('ball','body',G,(0,0,1.52),(.08,.08,.08)); P('tube','body',D,(0,0,.38),(.09,.09,.1))
    for x,z in((-.5,.7),(.5,1.14)): P('ball','body',W,(x,-.08,z),(.06,.06,.06),glow=True)
    m.ready(); m.render(1)

# ---------- THE GATE ----------
def gate():
    m,P=new('gate'); A='#6a6080'; D='#443c5a'; W='#ffffff'; L='#c9fff0'; M='#5fe3cb'; K='#2a8f96'; Z=1.24; n=24
    for i in range(n):
        a=90+i*360/n; x,z=1.02*math.cos(R(a)),1.22*math.sin(R(a)); t=math.degrees(math.atan2(1.22*math.cos(R(a)),-1.02*math.sin(R(a)))); big=i%2==0
        P('box','body',A if big else D,(x,0,Z+z),(.15,.16 if big else .13,.135 if big else .1),(0,-t,0),bevel=.12)
        if big and 0<i<n and z>-1.1: P('box','body',M,(x,-.17,Z+z),(.03 if i%4 else .07,.02,.075 if i%4 else .03),(0,-t,0),glow=True,bevel=.02)
    P('box','body',A,(0,-.04,Z+1.22),(.2,.2,.13)); P('box','body',L,(0,-.25,Z+1.22),(.07,.02,.07),(0,45,0),glow=True,bevel=.02)
    P('box','body',D,(0,-.12,.02),(1.0,.36,.05)); P('box','body',A,(0,-.04,.08),(.8,.24,.05))
    for x in(-1,1): P('box','body',A,(x*.98,-.08,.2),(.17,.22,.2)); P('box','body',M,(x*.98,-.31,.22),(.03,.02,.09),glow=True,bevel=.02)
    e=bpy.data.objects.new('oval',None); m.sc.collection.objects.link(e); e.parent=m.j['body']; e.location=(0,.04,Z); e.scale=(.93,1,1.14); m.j['oval']=e; m.joint('swirl','oval',(0,0,0)); m.j.pop('oval')
    P('tube','swirl','#174f63',(0,.06,0),(1,1,.02),(90,0,0),glow=True)
    for k in range(4):                                    # four arms, a quarter turn = the loop
        for i in range(26):
            r=.1+i*.034; a=R(k*90+r*190)
            for c,da,s,y in((K,-.30,.13,.03),(M,0,.115,.0),(L,.16,.06,-.03)): P('ball','swirl',c,(r*math.cos(a+da),y,r*math.sin(a+da)),(s*(.55+r*.6),.015,s*(.55+r*.6)),glow=True)
    P('ball','swirl',L,(0,-.05,0),(.24,.03,.24),glow=True); P('ball','swirl',W,(0,-.08,0),(.16,.03,.16),glow=True)
    for k in range(4): a=R(k*90+40); P('ball','swirl',W,(.62*math.cos(a),-.06,.62*math.sin(a)),(.045,.03,.045),glow=True)
    m.ready(); m.anim('idle',[{'swirl':(0,22.5*i,0)} for i in range(4)]); m.render(1)

PROPS=(glowcap,sprout,boiler,cog,obelisk,globe,gate)
if __name__=='__main__':
    for f in PROPS:
        if not ONLY or f.__name__ in ONLY: f()
    finish()
