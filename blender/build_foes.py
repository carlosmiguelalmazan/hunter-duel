"""Builds the dungeon monsters (64x64) and bosses (128x128): 3D model, animation and pixel sprites.
Run:  python build_foes.py               (needs: pip install bpy pillow, Python 3.13)
      python build_foes.py spore queen   builds only the ones you name
Rows: walk 0-3, attack 4-6 (wind up, strike, follow through); bosses also have a second attack in rows 7-9 and "beaten" in row 10."""
from kit3d import *

def eyes(P,j,c,x,y,z,s=(.06,.03,.07)):
    for q in(-x,x): P('box',j,c,(q,y,z),s,glow=True)
def face(m,name,parent,loc,expr):                           # a hidden joint that turns with the view (t = turntable angle), so flat things never become a thin line
    o=m.joint(name,parent,loc); f=o.driver_add('rotation_euler',2).driver; v=f.variables.new(); v.name='t'; v.targets[0].id=m.turn; v.targets[0].data_path='rotation_euler[2]'; f.expression=expr
LOOK='t*-.35 if t<1.8 else 0'                             # heads glance a little towards the camera
sway=lambda i,a=1:a*math.sin(i*math.pi/2)

# ---------- GLOWCAP HOLLOW ----------
def spore():
    m=Model('spore',64); P=m.part; C='#c23a6a'; S='#ead9b8'; D='#b59a78'
    m.joint('body','turntable',(0,0,.3)); m.joint('cap','body',(0,0,.5)); m.joint('legR','turntable',(-.15,0,.26)); m.joint('legL','turntable',(.15,0,.26))
    P('ball','body',S,(0,0,.18),(.3,.28,.38)); P('ring','body',D,(0,0,.42),(.26,.25,.2)); eyes(P,'body','#2a1430',.11,-.26,.22,(.05,.03,.09)); P('box','body','#7a3048',(0,-.28,.05),(.08,.03,.03))
    P('ball','cap',C,(0,0,.12),(.58,.56,.34)); P('tube','cap','#8a2850',(0,0,-.02),(.54,.52,.06))
    for a,r,z in((20,.36,.28),(100,.4,.24),(190,.38,.26),(262,.36,.27),(320,.42,.2),(0,0,.45)): P('ball','cap','#ffe7c4',(r*math.cos(R(a)),r*math.sin(R(a)),z),(.11,.11,.06))
    for s in('legR','legL'): P('ball',s,D,(0,-.04,-.14),(.13,.17,.12))
    m.ready(); m.anim('walk',[{'legR':(sway(i,30),0,0),'legL':(-sway(i,30),0,0),'body.z':.1*abs(sway(i)),'body':(4,0,sway(i,6)),'cap':(0,sway(i,9),0)} for i in range(4)])
    m.anim('atk',[{'body':(18,0,0),'body.z':-.08,'cap':(16,0,0)},{'body':(-38,0,0),'body.y':-.22,'cap':(-26,0,0),'legR':(24,0,0),'legL':(24,0,0)},{'body':(-20,0,0),'body.y':-.12,'cap':(-10,0,0)}]); m.render()
def beetle():
    m=Model('beetle',64); P=m.part; C='#2f8f8a'; D='#1f4f5e'; H='#e8d6a0'
    m.joint('body','turntable',(0,0,.34)); m.joint('head','body',(0,-.46,.02))
    for k,(x,y) in {'legR':(-.34,-.24),'legL':(.34,-.24),'hindR':(-.36,.22),'hindL':(.36,.22)}.items(): m.joint(k,'body',(x,y,-.04)); P('tube',k,D,((-.1 if x<0 else .1),0,-.12),(.06,.06,.18),(0,40 if x<0 else -40,0))
    P('ball','body',C,(0,.06,.14),(.46,.54,.36)); P('box','body',D,(0,.08,.33),(.03,.5,.18)); P('ball','body',D,(0,-.02,-.02),(.42,.52,.14))
    for x,y in((-.24,.2),(.24,.2),(-.22,-.14),(.22,-.14)): P('ball','body','#8ff7c8',(x,y,.4),(.08,.1,.05),glow=True)
    P('ball','head',D,(0,-.08,.04),(.25,.2,.2)); P('cone','head',H,(0,-.42,.2),(.08,.08,.32),(58,0,0)); P('cone','head',H,(0,-.2,.32),(.06,.06,.14),(20,0,0)); eyes(P,'head','#ffd84a',.15,-.23,.08,(.05,.03,.05))
    m.ready(); m.anim('walk',[{'legR':(sway(i,34),0,0),'hindL':(sway(i,34),0,0),'legL':(-sway(i,34),0,0),'hindR':(-sway(i,34),0,0),'body.z':.04*abs(sway(i)),'body':(0,sway(i,3),0)} for i in range(4)])
    m.anim('atk',[{'body':(-10,0,0),'body.y':.16,'head':(-16,0,0),'legR':(30,0,0),'legL':(30,0,0)},{'body':(10,0,0),'body.y':-.12,'head':(16,0,0),'hindR':(-40,0,0),'hindL':(-40,0,0),'legR':(-30,0,0),'legL':(-30,0,0)},{'body':(4,0,0),'head':(24,0,0)}]); m.render()
def puff():
    m=Model('puff',64); P=m.part; G='#4d9a5a'; V='#8a5fd0'; T='#e9b8ff'
    m.joint('body','turntable',(0,0,.1)); m.joint('head','body',(0,0,.52))
    for a in range(0,360,60): P('cone','body',G,(.36*math.cos(R(a)),.36*math.sin(R(a)),.06),(.12,.2,.3),(0,72,a))
    P('tube','body','#3a7a4a',(0,0,.26),(.12,.12,.3)); P('ball','head',V,(0,.04,.22),(.42,.4,.38)); P('ring','head',T,(0,-.3,.24),(.2,.2,.26),(80,0,0)); P('ball','head','#2a1440',(0,-.32,.24),(.17,.1,.17))
    for a in(30,90,150,210,330): P('ball','head',T,(.32*math.cos(R(a)),.05+.2*math.sin(R(a)),.44),(.07,.07,.05),glow=True)
    m.ready(); m.anim('walk',[{'head':(sway(i,5),sway(i,8),0),'head.z':.04*sway(i),'body':(0,sway(i,3),0)} for i in range(4)])
    m.anim('atk',[{'head':(20,0,0),'head.z':-.12},{'head':(-22,0,0),'head.z':.1,'head.y':-.12},{'head':(-10,0,0)}]); m.render()
def queen():
    m=Model('queen',128); P=m.part; C='#8a45b8'; D='#4a2470'; S='#e6d6c0'; B='#a98f7c'; W='#8ff7c8'; K='#2a1236'; A='#84586c'; N='#ffe9c4'; T='#d8447e'
    m.turn.scale=(1.16,)*3; m.joint('body','turntable',(0,0,.5)); face(m,'neck','body',(0,-.1,1.62),LOOK); m.joint('head','neck',(0,-.1,0)); m.joint('cap','head',(0,.44,.62))
    for s,x in(('R',-1),('L',1)): m.joint('arm'+s,'body',(x*.6,-.1,1.42)); m.joint('fore'+s,'arm'+s,(x*.04,0,-.78))
    # gown of roots
    P('cone','body',S,(0,.04,.52),(.92,.86,1.05)); P('ring','body',B,(0,.03,.42),(.72,.67,.42)); P('ring','body',C,(0,.03,-.02),(.95,.88,.5)); P('ball','body',S,(0,0,1.22),(.56,.46,.42)); P('box','body',C,(0,-.6,.42),(.17,.07,.62),(-30,0,0)); P('ball','body',W,(0,-.5,1.12),(.12,.08,.14),glow=True)
    for a in range(0,360,40): P('cone','body',B,(1.0*math.cos(R(a+10)),.95*math.sin(R(a+10)),-.3),(.15,.15,.42),(0,118,a+10))
    # thorn collar behind the shoulders
    for a in(-20,12,44,136,168,200): P('cone','body',T,(.74*math.cos(R(a)),.2+.3*math.sin(R(a)),1.62),(.17,.09,.4),(0,(52 if math.cos(R(a))>0 else -52),0))
    # face
    P('ball','head',S,(0,0,.2),(.56,.48,.58)); P('cone','head',S,(0,-.2,-.3),(.26,.24,.22),(180,0,0))
    for x in(-1,1): P('ball','head',K,(x*.27,-.33,.26),(.27,.2,.2),(0,x*-24,0)); P('ball','head',W,(x*.29,-.46,.24),(.2,.13,.115),(0,x*-26,0),glow=True); P('box','head',S,(x*.25,-.48,.5),(.27,.08,.055),(0,x*-26,0))
    P('box','head',K,(0,-.5,-.1),(.13,.05,.05)); P('ball','head',T,(0,-.45,.56),(.09,.08,.13))
    # cap with a crown of glowing horns
    P('ball','cap',C,(0,0,.18),(1.3,1.26,.72)); P('tube','cap',D,(0,0,.02),(1.2,1.16,.1)); P('ring','cap',T,(0,0,.06),(1.17,1.13,.35))
    for a in range(0,360,30): P('box','cap',W,(.85*math.cos(R(a)),.82*math.sin(R(a)),-.09),(.24,.035,.03),(0,0,a),glow=True)
    for a,r,z,q in((215,.95,.66,.19),(325,.95,.66,.19),(270,1.0,.6,.21),(20,.95,.66,.18),(160,.95,.66,.18),(90,.9,.7,.2)): P('ball','cap','#f3c8ff',(r*math.cos(R(a)),r*math.sin(R(a)),z-.1),(q,q,q*.55))
    for a in range(0,360,60): P('cone','cap','#e8c56a',(.5*math.cos(R(a+30)),.5*math.sin(R(a+30)),1.0),(.13,.13,.3),(12*math.sin(R(a+30))*-1,12*math.cos(R(a+30)),0))
    P('ring','cap','#e8c56a',(0,0,.8),(.52,.5,.3)); P('cone','cap',W,(0,0,1.0),(.17,.17,.32),glow=True)
    for s,x in(('R',-1),('L',1)):
        P('ball','arm'+s,C,(0,0,0),(.25,.24,.22)); P('tube','arm'+s,A,(x*.02,0,-.38),(.14,.14,.42)); P('ball','fore'+s,T,(0,0,0),(.18,.18,.18)); P('cone','fore'+s,A,(0,0,-.4),(.25,.23,.44)); P('ball','fore'+s,A,(0,0,-.76),(.23,.21,.16))
        for q in(-.15,0,.15): P('cone','fore'+s,N,(q*1.2,-.03,-1.06),(.085,.085,.27),(180,q*-70,0))
    m.j.pop('neck'); m.ready(); U=-30                                      # cap leans back so the face shows
    def ps(aR,aL,fR,fL,**k): k={a.replace('_','.'):v for a,v in k.items()}; c=k.pop('cap',(0,0,0)); return {'armR':aR,'armL':aL,'foreR':fR,'foreL':fL,'cap':(U+c[0],c[1],c[2]),**k}
    m.anim('walk',[ps((-22+sway(i,10),30,0),(-22-sway(i,10),-30,0),(-52-sway(i,8),0,0),(-52+sway(i,8),0,0),body=(0,sway(i,3),0),body_z=.05*sway(i),head=(-sway(i,2),0,0),cap=(sway(i,3),-sway(i,3),0)) for i in range(4)])
    m.anim('atk',[ps((-50,118,0),(-50,-118,0),(-46,0,0),(-46,0,0),body=(-5,0,0),body_z=.03,head=(-4,0,0),cap=(2,0,0)),ps((-66,12,0),(-66,-12,0),(-20,0,0),(-20,0,0),body=(12,0,0),body_z=-.1,head=(-8,0,0),cap=(-6,0,0)),ps((-40,20,0),(-40,-20,0),(-30,0,0),(-30,0,0),body=(8,0,0),body_z=-.05,head=(-6,0,0),cap=(-2,0,0))])
    m.anim('atk2',[ps((-50,-10,0),(-50,10,0),(-80,-20,0),(-80,20,0),body_z=-.12,head=(6,0,0),cap=(4,0,0),cap_z=-.06),ps((-30,82,0),(-30,-82,0),(-24,0,0),(-24,0,0),body_z=.04,head=(-6,0,0),cap=(-2,0,0),cap_z=.03),ps((-30,64,0),(-30,-64,0),(-34,0,0),(-34,0,0),head=(-4,0,0),cap_z=.02)])
    m.anim('down',[ps((20,30,0),(-30,-46,0),(-20,0,0),(-60,0,0),body=(-10,14,0),body_z=-.35,head=(20,14,0),cap=(6,14,0))]); m.render()

# ---------- SLEEPING FORGE ----------
def imp():
    m=Model('imp',64); P=m.part; C='#c24a2c'; D='#7a2a28'; F='#ffb03a'
    m.joint('body','turntable',(0,0,.5)); m.joint('head','body',(0,-.02,.38)); m.joint('armR','body',(-.24,0,.28)); m.joint('armL','body',(.24,0,.28)); m.joint('legR','turntable',(-.12,0,.42)); m.joint('legL','turntable',(.12,0,.42)); m.joint('tail','body',(0,.2,.02))
    P('ball','body',C,(0,0,.14),(.23,.2,.28)); P('ball','body',F,(0,-.13,.12),(.14,.1,.17),glow=True); P('ball','head',C,(0,0,.18),(.32,.28,.26))
    for x in(-1,1): P('cone','head','#3a2430',(x*.24,.02,.44),(.08,.08,.2),(0,x*24,0)); P('cone','head',C,(x*.38,.02,.18),(.08,.05,.16),(0,x*80,0))
    P('cone','head',F,(0,.08,.5),(.12,.12,.22),glow=True); eyes(P,'head','#fff2a8',.13,-.26,.2); P('box','head','#3a1020',(0,-.28,.05),(.13,.03,.035))
    P('cone','tail',D,(0,.24,.1),(.05,.05,.3),(-60,0,0)); P('cone','tail',F,(0,.46,.3),(.1,.1,.12),(-30,0,0),glow=True)
    for s in('armR','armL'): P('tube',s,C,(0,0,-.13),(.06,.06,.15)); P('ball',s,D,(0,0,-.29),(.09,.09,.09))
    for s in('legR','legL'): P('tube',s,D,(0,0,-.17),(.07,.07,.17)); P('box',s,'#3a2430',(0,-.05,-.36),(.09,.14,.05))
    m.ready(); m.anim('walk',walk(4,40,30,.08,{'tail':lambda a,i:(0,0,20*a)}))
    m.anim('atk',[{'armR':(-170,0,0),'armL':(-20,24,0),'body':(14,0,14)},{'armR':(-70,0,0),'armL':(20,20,0),'body':(-22,0,-14),'legR':(24,0,0)},{'armR':(-30,0,0),'body':(-14,0,-8)}]); m.render()
def kettle():
    m=Model('kettle',64); P=m.part; I='#6d6a7c'; D='#3d3a4e'; F='#ff7a2e'
    m.joint('body','turntable',(0,0,.46)); m.joint('lid','body',(0,0,.42)); m.joint('legR','turntable',(-.2,0,.3)); m.joint('legL','turntable',(.2,0,.3))
    P('ball','body',I,(0,0,.14),(.46,.44,.4)); P('ring','body',D,(0,0,.14),(.44,.42,.24)); P('tube','lid',D,(0,0,.03),(.3,.3,.06)); P('ball','lid',I,(0,0,.1),(.2,.2,.1)); P('tube','lid','#b89a5a',(0,0,.24),(.045,.045,.12)); P('ball','lid',F,(0,0,.4),(.1,.1,.12),glow=True)
    P('box','body',F,(0,-.42,.06),(.2,.05,.07),glow=True)
    for x in(-.12,0,.12): P('box','body',D,(x,-.46,.06),(.02,.03,.09))
    eyes(P,'body','#ffe08a',.15,-.38,.26,(.07,.04,.05))
    for x in(-1,1): P('cone','body',D,(x*.5,-.02,.24),(.09,.09,.18),(0,x*60,0))
    for s in('legR','legL'): P('tube',s,D,(0,0,-.12),(.08,.08,.14)); P('box',s,I,(0,-.06,-.25),(.12,.17,.05))
    m.ready(); m.anim('walk',[{'legR':(sway(i,36),0,0),'legL':(-sway(i,36),0,0),'body':(0,sway(i,8),0),'body.z':.06*abs(sway(i)),'lid.z':.05*abs(sway(i))} for i in range(4)])
    m.anim('atk',[{'body.z':-.08,'lid.z':.1},{'body.z':.1,'lid.z':.26,'body':(0,8,0)},{'body.z':.1,'lid.z':.3,'body':(0,-8,0)}]); m.render()
def hound():
    m=Model('hound',64); W='#5a5668'; D='#34303f'; F='#ff9a3a'; P=m.part
    m.joint('body','turntable',(0,0,.55)); m.joint('head','body',(0,-.6,.2)); m.joint('tail','body',(0,.58,.14))
    for n,x,y in(('legR',-.22,-.4),('legL',.22,-.4),('hindR',-.22,.42),('hindL',.22,.42)): m.joint(n,'body',(x,y,-.05)); P('box',n,W,(0,0,-.16),(.09,.1,.18)); P('box',n,D,(0,-.05,-.42),(.11,.15,.07))
    P('ball','body',F,(0,.05,.08),(.25,.5,.24),glow=True)
    for y in(-.42,-.14,.14,.42): P('ring','body',W,(0,y,.08),(.27,.27,.42),(90,0,0))
    P('box','body',D,(0,.02,.36),(.12,.56,.07)); P('box','head',W,(0,-.08,.1),(.24,.24,.2)); P('box','head',D,(0,-.38,.04),(.15,.17,.1)); P('box','head',F,(0,-.4,-.09),(.12,.14,.03),glow=True); eyes(P,'head','#fff2a8',.14,-.33,.18,(.06,.03,.04))
    for x in(-.17,.17): P('cone','head',D,(x,.06,.38),(.08,.08,.18))
    P('box','tail',D,(0,.2,.1),(.05,.24,.05),(30,0,0)); P('ball','tail',F,(0,.42,.24),(.09,.09,.09),glow=True)
    m.ready(); L=[]
    for i in range(4):
        a=math.sin(i*math.pi/2+.6); L.append({'legR':(38*a,0,0),'legL':(38*a-14,0,0),'hindR':(-38*a,0,0),'hindL':(-38*a+14,0,0),'body':(6*a,0,0),'body.z':.06*abs(a),'tail':(10*a,0,14*a),'head':(-5*a,0,0)})
    m.anim('walk',L); m.anim('atk',[{'body':(-12,0,0),'body.z':-.14,'body.y':.14,'legR':(-30,0,0),'legL':(-30,0,0),'hindR':(-30,0,0),'hindL':(-30,0,0),'head':(14,0,0)},{'body':(16,0,0),'body.z':.22,'legR':(-70,0,0),'legL':(-70,0,0),'hindR':(50,0,0),'hindL':(50,0,0),'head':(-10,0,0)},{'body':(-8,0,0),'body.y':-.1,'legR':(-36,0,0),'legL':(-36,0,0),'head':(-26,0,0)}]); m.render()
def kiln():
    m=Model('kiln',128); m.turn.scale=(1.1,)*3; P=m.part; I='#5f5a70'; D='#38334a'; B='#8a6a4a'; F='#ff8a2e'; Y='#ffd86a'
    m.joint('body','turntable',(0,0,1.0)); m.joint('head','body',(0,-.25,1.35)); m.joint('armR','body',(-1.05,-.05,.95)); m.joint('armL','body',(1.05,-.05,.95)); m.joint('fistR','armR',(-.12,-.05,-.8)); m.joint('fistL','armL',(.12,-.05,-.8)); m.joint('legR','turntable',(-.45,0,.8)); m.joint('legL','turntable',(.45,0,.8))
    P('box','body',I,(0,0,.55),(.95,.7,.72)); P('box','body',D,(0,0,1.15),(1.08,.78,.16)); P('box','body',D,(0,0,-.1),(.75,.6,.18)); P('box','body','#1c1524',(0,-.7,.5),(.5,.06,.4)); P('box','body',F,(0,-.74,.38),(.42,.05,.24),glow=True); P('box','body',Y,(0,-.77,.28),(.26,.05,.1),glow=True)
    for x in(-.3,0,.3): P('box','body',D,(x,-.82,.5),(.04,.04,.42))
    for x,h in((-.5,.55),(.5,.4)): P('tube','body',B,(x,.35,1.3+h),(.2,.2,h)); P('ring','body',D,(x,.35,1.3+h*2),(.22,.22,.3)); P('ball','body',F,(x,.35,1.34+h*2),(.15,.15,.12),glow=True)
    P('box','head',I,(0,0,.2),(.42,.36,.28)); P('box','head',D,(0,-.05,.45),(.48,.42,.08)); eyes(P,'head',Y,.18,-.36,.2,(.11,.05,.06)); P('box','head',D,(0,-.32,-.02),(.3,.12,.1))
    for s,x in(('R',-1),('L',1)):
        P('ball','arm'+s,D,(0,0,.02),(.4,.4,.38)); P('tube','arm'+s,B,(x*.06,0,-.4),(.2,.2,.4)); P('box','fist'+s,I,(0,-.06,-.32),(.42,.42,.4)); P('box','fist'+s,F,(0,-.47,-.3),(.26,.04,.05),glow=True); P('box','fist'+s,D,(0,-.06,.04),(.46,.46,.09))
        P('box','leg'+s,D,(0,0,-.3),(.26,.28,.32)); P('box','leg'+s,I,(0,-.1,-.65),(.36,.46,.16))
    m.ready(); m.anim('walk',[{'legR':(sway(i,24),0,0),'legL':(-sway(i,24),0,0),'body':(2,sway(i,4),0),'body.z':.07*abs(sway(i)),'armR':(-sway(i,18),6,0),'armL':(sway(i,18),-6,0)} for i in range(4)])
    m.anim('atk',[{'armR':(-175,0,0),'armL':(-175,0,0),'body':(12,0,0),'body.z':.08},{'armR':(-62,0,0),'armL':(-62,0,0),'body':(-26,0,0),'body.z':-.16,'legR':(10,0,0),'legL':(10,0,0)},{'armR':(-50,0,0),'armL':(-50,0,0),'body':(-18,0,0),'body.z':-.1}])
    m.anim('atk2',[{'body':(10,0,0),'body.y':.3,'armR':(30,20,0),'armL':(30,-20,0),'head':(-14,0,0)},{'body':(-24,0,0),'body.y':-.25,'armR':(-80,-10,0),'armL':(-80,10,0),'legR':(34,0,0),'legL':(-34,0,0)},{'body':(-24,0,0),'body.y':-.25,'armR':(-80,-10,0),'armL':(-80,10,0),'legR':(-34,0,0),'legL':(34,0,0)}])
    m.anim('down',[{'body':(-20,8,0),'body.z':-.5,'head':(-26,10,0),'armR':(-30,14,0),'armL':(-24,-14,0),'legR':(40,0,0),'legL':(46,0,0)}]); m.render()

# ---------- STARFALL OBSERVATORY ----------
def wisp():
    m=Model('wisp',64); P=m.part; C='#3f4fa8'; W='#f2ecff'; G='#ffe08a'
    m.joint('body','turntable',(0,0,.8)); m.joint('ring','body',(0,0,0)); m.joint('eye','body',(0,0,0))
    P('ball','body',C,(0,0,0),(.38,.38,.38)); P('ball','eye',W,(0,-.2,.02),(.26,.22,.26)); P('ball','eye','#7a3fd0',(0,-.36,.02),(.13,.09,.15)); P('box','eye','#140c26',(0,-.44,.02),(.03,.03,.09)); P('ring','ring',G,(0,0,0),(.62,.62,.2),(16,12,0))
    for a in(40,160,280): P('ball','ring',G,(.68*math.cos(R(a)),.68*math.sin(R(a)),-.12*math.sin(R(a))),(.08,.08,.08),glow=True)
    m.ready(); m.anim('walk',[{'body.z':.1*sway(i),'ring':(sway(i,8),0,90*i/4)} for i in range(4)]); m.anim('atk',[{'eye.y':.08,'ring':(30,0,0),'body':(10,0,0)},{'eye.y':-.12,'ring':(-20,0,60),'body':(-14,0,0)},{'ring':(-8,0,90)}]); m.render()
def knight():
    m=Model('knight',64); P=m.part; S='#8f9ccc'; D='#46508a'; G='#e8c56a'; E='#8fdcff'
    m.joint('body','turntable',(0,0,.62)); m.joint('head','body',(0,-.02,.5)); m.joint('armR','body',(-.36,0,.38)); m.joint('armL','body',(.36,0,.38)); m.joint('sword','armR',(0,-.05,-.36)); m.joint('legR','turntable',(-.16,0,.55)); m.joint('legL','turntable',(.16,0,.55))
    P('box','body',S,(0,0,.24),(.32,.24,.28)); P('box','body',D,(0,0,-.04),(.28,.22,.1)); P('box','body',G,(0,-.25,.26),(.06,.03,.2)); P('ball','head',S,(0,0,.2),(.27,.27,.29)); P('box','head','#140c26',(0,-.24,.18),(.2,.05,.07)); eyes(P,'head',E,.09,-.29,.18,(.05,.03,.04)); P('cone','head',G,(0,.06,.56),(.07,.16,.2)); 
    for s,x in(('armR',-1),('armL',1)): P('ball',s,D,(x*.04,0,0),(.19,.19,.17)); P('tube',s,S,(0,0,-.2),(.09,.09,.18))
    P('box','armL',D,(.1,-.14,-.22),(.07,.26,.34)); P('box','armL',G,(.17,-.14,-.22),(.02,.08,.12))
    P('box','sword',G,(0,0,-.06),(.18,.06,.04)); P('box','sword',E,(0,0,-.62),(.075,.03,.5),glow=True)
    for s in('legR','legL'): P('box',s,D,(0,0,-.2),(.12,.13,.2)); P('box',s,S,(0,-.05,-.45),(.14,.19,.09))
    m.ready(); r={'sword':(-60,0,0)}; m.anim('walk',walk(4,30,14,.05,r))
    m.anim('atk',[{'armR':(-170,0,0),'sword':(-20,0,0),'body':(12,0,16),'legL':(-18,0,0)},{'armR':(-80,0,0),'sword':(0,0,0),'body':(-18,0,-14),'legR':(24,0,0),'legL':(-24,0,0)},{'armR':(-36,0,0),'sword':(-10,0,0),'body':(-26,0,-18),'legR':(26,0,0),'legL':(-26,0,0)}]); m.render()
def moth():
    m=Model('moth',64); P=m.part; C='#cfc4ea'; W='#7a86d8'; D='#4a4488'; G='#ffe9a0'
    m.joint('body','turntable',(0,0,.85)); m.joint('wingR','body',(-.12,.02,.1)); m.joint('wingL','body',(.12,.02,.1))
    P('ball','body',C,(0,.1,0),(.17,.34,.17)); P('ball','body','#efe8ff',(0,-.14,.1),(.21,.18,.2)); eyes(P,'body','#ff5a9a',.11,-.3,.12,(.06,.03,.07))
    for x in(-1,1): P('cone','body',G,(x*.12,-.24,.36),(.03,.03,.18),(30,x*24,0))
    for s,x in(('wingR',-1),('wingL',1)): P('ball',s,W,(x*.42,-.06,.02),(.42,.3,.045)); P('ball',s,D,(x*.34,.32,0),(.3,.24,.04)); P('ball',s,G,(x*.5,-.08,.05),(.13,.1,.04),glow=True)
    m.ready(); m.anim('walk',[{'wingR':(0,[34,0,-34,0][i],0),'wingL':(0,[-34,0,34,0][i],0),'body.z':[-.05,.03,.08,.02][i],'body':(-8,0,0)} for i in range(4)])
    m.anim('atk',[{'wingR':(0,50,0),'wingL':(0,-50,0),'body.z':.2,'body':(24,0,0)},{'wingR':(0,20,-40),'wingL':(0,-20,40),'body.z':-.2,'body':(-20,0,0)},{'wingR':(0,-20,-30),'wingL':(0,20,30),'body.z':-.2,'body':(-6,0,0)}]); m.render()
def eclipse():
    import mathutils
    m=Model('eclipse',128); m.turn.scale=(1.1,)*3; P=m.part; C='#4a44a6'; G='#ffd05a'; W='#f4ecff'; E='#ff6fb8'; H='#b4a4ea'; M='#e4dcff'
    m.joint('body','turntable',(0,0,.2)); face(m,'neck','body',(0,0,2.3),LOOK); m.joint('head','neck',(0,-.1,0)); m.joint('armR','body',(-.66,-.08,1.95)); m.joint('armL','body',(.66,-.08,1.95)); m.joint('blade','armR',(0,-.06,-1.0))
    face(m,'hface','body',(0,.42,2.45),'t*-.6 if t<1.8 else (3.1416-t)*.6'); m.joint('halo','hface',(0,0,0)); face(m,'moon','blade',(0,0,0),'0 if frame>5.5 and frame<7.5 else (-t if t<1.2 else 3.1416-t)')
    P('cone','body',C,(0,0,1.0),(1.12,1.02,1.15)); P('ring','body',G,(0,0,-.06),(1.04,.95,.34)); P('ball','body',C,(0,0,1.78),(.7,.5,.42)); P('box','body',W,(0,-.52,1.0),(.17,.05,.86),(-25,0,0)); P('box','body',G,(0,-.56,1.02),(.07,.05,.8),(-25,0,0)); P('ring','body',G,(0,-.02,2.05),(.46,.4,.42))
    for a,z,r in((205,.35,.93),(228,.8,.75),(312,.55,.84),(338,.95,.66),(180,.75,.76),(290,.12,1.0),(250,.1,1.0)): P('ball','body',M,(r*math.cos(R(a)),r*.91*math.sin(R(a)),z),(.055,.055,.055),glow=True)
    P('ball','head',C,(0,.04,.3),(.5,.5,.52)); P('ball','head','#120c24',(0,-.24,.36),(.38,.3,.38)); P('ring','head',G,(0,-.24,.36),(.42,.44,.22),(66,0,0))
    for x in(-1,1): P('box','head',M,(x*.17,-.51,.5),(.12,.05,.07),(0,x*-20,0),glow=True)
    P('ball','head',E,(0,-.38,.86),(.1,.08,.12),glow=True)
    for x,h in((0,.3),(-.26,.22),(.26,.22)): P('cone','head',G,(x,-.06,.86+h*.5-abs(x)*.3),(.1,.1,h),(0,x*70,0))
    P('ring','halo',G,(0,0,.34),(1.0,1.0,.36),(90,0,0)); P('ring','halo',E,(0,.02,.34),(.8,.8,.12),(90,0,0),glow=True)
    for a in range(0,360,45): P('cone','halo',G if a%90 else M,(1.27*math.cos(R(a)),0,.34+1.27*math.sin(R(a))),(.12,.09,.16 if a%90 else .2),(0,90-a,0),glow=a%90==0)
    for s,x in(('armR',-1),('armL',1)): P('ball',s,G,(x*.02,0,.04),(.3,.28,.18)); P('cone',s,C,(x*.02,0,-.46),(.36,.32,.54)); P('ring',s,G,(x*.02,0,-.94),(.3,.27,.3)); P('ball',s,W,(0,-.03,-1.02),(.16,.16,.16))
    # crescent-moon scythe
    P('tube','blade',H,(0,0,.12),(.065,.065,1.42)); P('ball','blade',G,(0,0,-1.3),(.11,.11,.13)); P('ball','blade',G,(0,0,1.52),(.15,.15,.17))
    for k in range(57):
        a=R(38+k*3.4); w=.19*math.sin(math.pi*min(1,.16+k/56*.84))**.75+.012; r=.68
        for c,q,s,y in((H,r,.05,.045),(M,r-w-.03,w,.05),(E,r-2*w-.05,.04,.06)): P('box','moon',c,(-.51+q*math.cos(a),0,1.06+q*math.sin(a)),(s,y,.04),(0,-math.degrees(a),0),glow=c!=H,bevel=.05)
    P('cone','moon',H,(.2,0,1.46),(.12,.07,.2),(0,75,0))
    m.j.pop('hface'); m.j.pop('neck'); m.j.pop('moon'); m.ready()
    def hold(arm,want,**k):                               # want = how the scythe stands, whatever the arm does
        a=[mathutils.Euler([R(v) for v in e]).to_matrix() for e in(arm,want)]; b=(a[0].transposed()@a[1]).to_euler(); return {'armR':arm,'blade':tuple(math.degrees(v) for v in b),**{q.replace('_','.'):v for q,v in k.items()}}
    m.anim('walk',[hold((-34+sway(i,3),28,0),(0,-6+sway(i,2),0),body_z=.06+.06*sway(i),halo=(0,22.5*i/2,0),armL=(-34-sway(i,5),-26,0)) for i in range(4)])
    m.anim('atk',[hold((-14,120,0),(0,20,0),body_z=.0,armL=(-50,-30,0),body=(-6,0,14),head=(0,0,-10)),hold((-20,20,0),(78,0,32),body_z=-.04,armL=(10,-60,0),body=(8,0,-6),head=(-6,0,6)),hold((-26,0,10),(84,0,60),body_z=-.04,armL=(30,-50,0),body=(6,0,-14),head=(-6,0,10))])
    m.anim('atk2',[hold((-40,26,0),(0,-6,0),armL=(-40,-40,0),halo=(0,10,0),body_z=-.02),hold((-18,120,0),(0,-2,0),body_z=.02,armL=(-26,-126,0),halo=(0,25,0),head=(-8,0,0)),hold((-18,114,0),(0,-3,0),body_z=.0,armL=(-26,-116,0),halo=(0,40,0),head=(-8,0,0))])
    m.anim('down',[hold((-14,10,0),(0,-34,0),body_z=-.22,body=(-6,8,0),head=(24,10,0),halo=(-14,14,0),armL=(10,-20,0))]); m.render()

FOES=(spore,beetle,puff,imp,kettle,hound,wisp,knight,moth,queen,kiln,eclipse)
if __name__=='__main__':
    for f in FOES:
        if not ONLY or f.__name__ in ONLY: f()
    finish()
