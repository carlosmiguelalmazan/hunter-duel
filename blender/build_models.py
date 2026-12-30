"""Builds the 3D models, animations and pixel sprites.
Run:  python build_models.py      (needs: pip install bpy pillow, Python 3.13)
      python build_models.py sword0 archer2   builds only the models you name
The hunters (sword0-3, mage0-3, archer0-3) are saved as zone maps instead of colours: red = which part, green = shade.
The game paints them, so players can choose their own colours. Afterwards run pack_art.py to put them in js/art.js.
Output: blender/<name>.blend  and  sprites/<name>.png
Sprite sheets: 5 columns = directions (S, SE, E, NE, N); each row = one animation frame.
Note: this overwrites the .blend files, so save hand edits under another name."""
import bpy, math, os, json, sys
from PIL import Image, PngImagePlugin
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.join(HERE,'..','sprites'); TMP=os.path.join(bpy.app.tempdir or '/tmp','f.png')
PX=20            # pixels kada 1 unit sa Blender
PITCH=math.radians(38)
R=math.radians
OUTLINE=(22,14,30)
ONLY=[a for a in sys.argv[1:] if a.isalnum()]

def hexrgb(h): return tuple(int(h[i:i+2],16) for i in (1,3,5))
def lin(c): c/=255; return c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4

class Model:
    def __init__(s,name,size):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        s.name,s.size=name,size; s.sc=bpy.context.scene; s.mats={}; s.glow=set(); s.j={}; s.anims={}; s.f=1; s.zones=None
        s.turn=s.joint('turntable',None,(0,0,0))
    def mat(s,h,glow=False):
        if h in s.mats: return s.mats[h]
        m=bpy.data.materials.new(h); m.use_nodes=True; n=m.node_tree; n.nodes.clear()
        o=n.nodes.new('ShaderNodeOutputMaterial'); b=n.nodes.new('ShaderNodeEmission' if glow else 'ShaderNodeBsdfDiffuse')
        b.inputs['Color'].default_value=(*[lin(c) for c in hexrgb(h)],1); n.links.new(b.outputs[0],o.inputs['Surface'])
        m.diffuse_color=b.inputs['Color'].default_value; s.mats[h]=m
        if glow: s.glow.add(h)
        return m
    def joint(s,name,parent,loc):
        o=bpy.data.objects.new(name,None); o.empty_display_size=.15; s.sc.collection.objects.link(o); o.location=loc
        o.parent=s.j[parent] if parent else None; s.j[name]=o; return o
    def part(s,kind,parent,color,loc,scale,rot=(0,0,0),glow=False,bevel=.18):
        M=bpy.ops.mesh
        if kind=='ball': M.primitive_uv_sphere_add(segments=20,ring_count=12,radius=1)
        elif kind=='box': M.primitive_cube_add(size=2)
        elif kind=='cone': M.primitive_cone_add(vertices=14,radius1=1,depth=2)
        elif kind=='tube': M.primitive_cylinder_add(vertices=14,radius=1,depth=2)
        elif kind=='rock': M.primitive_ico_sphere_add(subdivisions=1,radius=1)
        elif kind=='ring': M.primitive_torus_add(major_radius=1,minor_radius=.22,major_segments=24,minor_segments=8)
        o=bpy.context.object; o.scale=scale; o.rotation_euler=[R(a) for a in rot]
        bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
        if kind=='box':
            b=o.modifiers.new('bevel','BEVEL'); b.width=min(scale)*bevel*2; b.segments=2
        if kind in('ball','tube','cone','ring'):
            for p in o.data.polygons: p.use_smooth=True
        o.location=loc; o.parent=s.j[parent]; o.data.materials.append(s.mat(color,glow)); o.name=f'{parent}_{kind}'; return o
    def anim(s,name,poses):
        """poses: list of {joint:(rx,ry,rz)} in degrees; 'joint.z' raises it, 'joint.y' moves it back/forward."""
        rest={k:tuple(o.location) for k,o in s.j.items()}
        s.anims[name]=[s.f,len(poses)]; s.sc.timeline_markers.new(name,frame=s.f)
        for p in poses:
            for k,o in s.j.items():
                if k=='turntable': continue
                o.rotation_euler=[R(a) for a in p.get(k,p.get('scarf',p.get('cape',(0,0,0))) if k=='tail' else (0,0,0))]
                l=s.base[k]; o.location=(l[0],l[1]+p.get(k+'.y',0),l[2]+p.get(k+'.z',0))
                o.keyframe_insert('rotation_euler',frame=s.f); o.keyframe_insert('location',frame=s.f)
            s.f+=1
    def ready(s): s.base={k:tuple(o.location) for k,o in s.j.items()}
    def render(s,dirs=5):
        if ONLY and s.name not in ONLY: return
        sc=s.sc; aim=.8*s.size/64
        cam=bpy.data.cameras.new('cam'); co=bpy.data.objects.new('cam',cam); sc.collection.objects.link(co); cam.type='ORTHO'; cam.ortho_scale=s.size/PX
        d=20; co.location=(0,-d*math.cos(PITCH),aim+d*math.sin(PITCH)); co.rotation_euler=(math.pi/2-PITCH,0,0); sc.camera=co
        for e,rot in ((3.1,(38,-32,0)),(1.0,(60,50,0))):
            l=bpy.data.lights.new('sun','SUN'); l.energy=e; l.angle=.05; lo=bpy.data.objects.new('sun',l); lo.rotation_euler=[R(a) for a in rot]; sc.collection.objects.link(lo)
        w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value=(.55,.6,.8,1); bg.inputs[1].default_value=.5
        sc.render.engine='CYCLES'; sc.cycles.samples=24; sc.cycles.use_denoising=False; sc.cycles.max_bounces=2
        sc.render.film_transparent=True; sc.render.resolution_x=sc.render.resolution_y=s.size; sc.view_settings.view_transform='Standard'
        sc.render.image_settings.color_mode='RGBA'; sc.render.filepath=TMP; sc.frame_end=max(1,s.f-1)
        if s.zones is not None: s.zonemap(dirs); return
        ramps=[]
        for h in s.mats:
            c=hexrgb(h)
            for k in ((1,) if h in s.glow else (.42,.68,1,1.25)):
                # shadows lean violet, highlights lean warm white
                sh=tuple(min(255,int(v*k+(0 if k>=1 else (1-k)*t)+(0 if k<=1 else 18))) for v,t in zip(c,(34,18,58)))
                ramps.append((sh,h))
        n=s.f-1 or 1; sheet=Image.new('RGBA',(s.size*dirs,s.size*n)); cache={}
        for f in range(1,n+1):
            sc.frame_set(f)
            for d in range(dirs):
                s.turn.rotation_euler=(0,0,R(45*d)); bpy.ops.render.render(write_still=True)
                im=Image.open(TMP).convert('RGBA'); o=Image.new('RGBA',im.size); a=im.load(); q=o.load()
                for y in range(s.size):
                    for x in range(s.size):
                        r,g,b,al=a[x,y]
                        if al<118: continue
                        k=(r>>2,g>>2,b>>2)
                        if k not in cache: cache[k]=min(ramps,key=lambda c:(c[0][0]-r)**2*.9+(c[0][1]-g)**2*1.2+(c[0][2]-b)**2)[0]
                        q[x,y]=(*cache[k],255)
                solid=[(x,y) for y in range(s.size) for x in range(s.size) if q[x,y][3]==255]; S=set(solid)
                for x,y in solid:
                    for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
                        X,Y=x+dx,y+dy
                        if 0<=X<s.size and 0<=Y<s.size and (X,Y) not in S: q[X,Y]=(*OUTLINE,255)
                sheet.paste(o,(d*s.size,(f-1)*s.size))
        s.turn.rotation_euler=(0,0,0); sheet.save(os.path.join(OUT,s.name+'.png'))
        s.save(sheet)
    def save(s,sheet):
        aim=.8*s.size/64
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,s.name+'.blend'),compress=True)
        for b in (os.path.join(HERE,s.name+'.blend1'),):
            if os.path.exists(b): os.remove(b)
        META[s.name]={'size':s.size,'foot':round(s.size/2+aim*math.cos(PITCH)*PX),'anims':{k:[v[0]-1,v[1]] for k,v in s.anims.items()}}
        print('ok',s.name,sheet.size)
    def zonemap(s,dirs):
        '''two passes: grey clay for the shading, flat numbers for which part each pixel belongs to'''
        sc=s.sc; ids=list(s.zones)+[h for h in s.mats if h not in s.zones]; n=s.f-1; links={}
        for h,m in s.mats.items():
            t=m.node_tree; o=[x for x in t.nodes if x.type=='OUTPUT_MATERIAL'][0]; own=o.inputs['Surface'].links[0].from_socket
            clay=t.nodes.new('ShaderNodeBsdfDiffuse'); clay.inputs['Color'].default_value=(*[lin(153)]*3,1); flat=t.nodes.new('ShaderNodeEmission'); flat.inputs['Color'].default_value=(lin(ids.index(h)*16+15),0,0,1); links[h]=(t,o,own,clay,flat)
        def frames(which,mult):
            for t,o,own,clay,flat in links.values(): t.links.new((clay if which=='clay' else flat).outputs[0],o.inputs['Surface'])
            sc.cycles.samples=20 if which=='clay' else 1; sc.cycles.pixel_filter_type='BOX' if which=='flat' else 'BLACKMAN_HARRIS'; sc.cycles.filter_width=1.5 if which=='clay' else .01; sc.render.resolution_percentage=100*mult; out=[]
            for f in range(1,n+1):
                sc.frame_set(f)
                for d in range(dirs): s.turn.rotation_euler=(0,0,R(45*d)); bpy.ops.render.render(write_still=True); out.append(Image.open(TMP).convert('RGBA').copy())
            return out
        A=frames('clay',1); B=frames('flat',3); z=s.size; sheet=Image.new('RGBA',(z*dirs,z*n))
        for i,(a,b) in enumerate(zip(A,B)):
            a,b=a.load(),b.load(); o=Image.new('RGBA',(z,z)); q=o.load(); S=set()
            for y in range(z):
                for x in range(z):
                    if a[x,y][3]<118: continue
                    v={}
                    for j in range(3):
                        for k in range(3):
                            c=b[x*3+k,y*3+j]
                            if c[3]>127: v[(c[0]+1)//16-1 if (c[0]+1)%16<8 else (c[0]+1)//16]=v.get((c[0]+1)//16-1 if (c[0]+1)%16<8 else (c[0]+1)//16,0)+(1.6 if ids[max(0,min(len(ids)-1,(c[0]+1)//16-1 if (c[0]+1)%16<8 else (c[0]+1)//16))] in s.glow else 1)
                    if not v: continue
                    k=max(v,key=v.get); l=a[x,y][1]/153; sh=2 if ids[k] in s.glow else 0 if l<.55 else 1 if l<.84 else 2 if l<1.1 else 3
                    q[x,y]=(k*16,sh*64,0,255); S.add((x,y))
            for x,y in S:
                for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
                    X,Y=x+dx,y+dy
                    if 0<=X<z and 0<=Y<z and (X,Y) not in S: q[X,Y]=(240,0,0,255)
            sheet.paste(o,(i%dirs*z,i//dirs*z))
        s.turn.rotation_euler=(0,0,0); info=PngImagePlugin.PngInfo(); info.add_text('zones',json.dumps(ids)); sheet.save(os.path.join(OUT,s.name+'.png'),optimize=True,pnginfo=info)
        for t,o,own,clay,flat in links.values(): t.links.new(own,o.inputs['Surface']); t.nodes.remove(clay); t.nodes.remove(flat)
        sc.render.resolution_percentage=100; s.save(sheet); del META[s.name]
MF=os.path.join(OUT,'meta.json'); META={}

def walk(n,leg=34,arm=26,bob=.06,extra=None):
    out=[]
    for i in range(n):
        a=math.sin(i/n*2*math.pi); p={'legR':(leg*a,0,0),'legL':(-leg*a,0,0),'armR':(-arm*a,-8,0),'armL':(arm*a,8,0),'body.z':bob*abs(math.cos(i/n*2*math.pi)),'body':(6,0,5*a)}
        for k,v in (extra or {}).items(): p[k]=v(a,i) if callable(v) else v
        out.append(p)
    return out

# ---------- HUNTERS ----------
H,SKIN,WEAR,TRIM,ACC,GL='#e9e2d6','#e3a982','#39405c','#5b6488','#d8324a','#8ff7e0'      # colours in the .blend files; the game repaints these six zones
ZONES=(H,SKIN,WEAR,TRIM,ACC,GL); DARK='#241a33'; GOLD='#c9a45a'
def want(name): return not ONLY or name in ONLY
def head(m,look):
    """hair or headgear; long pieces hang from the 'tail' joint so they swing"""
    P=m.part; P('ball','head',SKIN,(0,-.02,.24),(.33,.31,.32))
    for x in(-.13,.13): P('box','head',DARK,(x,-.32,.2),(.05,.03,.085))
    def cone(x,y,z,rx,ry,r=.13,l=.17,c=H,j='head'): P('cone',j,c,(x,y,z),(r,r,l),(rx,ry,0))
    def bangs():
        for x,ry in((-.21,-26),(.01,6),(.22,28)): P('cone','head',H,(x,-.26,.45),(.13,.1,.14),(160,ry,0))
    def cap(): P('ball','head',H,(0,.07,.32),(.385,.35,.33))
    if look=='spiky':
        P('ball','head',H,(0,.06,.33),(.38,.35,.32))
        for q in((-.2,-.24,.46,60,-25),(.02,-.29,.48,62,8),(.22,-.22,.46,60,28),(-.33,.05,.3,170,-20),(.33,.05,.3,170,20),(0,.3,.62,-35,0),(-.18,.25,.55,-50,-30),(.2,.22,.58,-45,30),(0,.36,.25,-150,0)): cone(*q)
    elif look=='long':
        cap(); bangs()
        for x in(-.34,.34): P('cone','head',H,(x,-.02,.02),(.1,.15,.3),(180,0,0))
        P('ball','tail',H,(0,.06,-.16),(.33,.15,.36)); P('cone','tail',H,(0,.08,-.5),(.27,.12,.28),(180,0,0))
    elif look=='ponytail':
        cap(); bangs(); P('ring','tail',ACC,(0,.1,.2),(.1,.1,.18),(60,0,0)); P('ball','tail',H,(0,.22,.13),(.15,.17,.17)); P('cone','tail',H,(0,.27,-.2),(.15,.13,.38),(190,0,0))
        for x in(-.35,.35): P('cone','head',H,(x,-.08,.12),(.07,.09,.17),(180,0,0))
    elif look=='twin':
        cap(); bangs(); 
        for x in(-1,1): P('ring','head',ACC,(x*.38,.1,.42),(.1,.1,.16),(0,62*x,0)); P('ball','head',H,(x*.47,.1,.32),(.14,.15,.18)); P('cone','head',H,(x*.52,.12,-.02),(.14,.14,.38),(180,-8*x,0))
    elif look=='hood':
        P('ball','head',ACC,(0,.09,.29),(.42,.38,.4)); P('cone','head',ACC,(0,.36,.55),(.2,.2,.24),(-52,0,0)); P('ball','head',DARK,(0,-.05,.25),(.34,.3,.31)); P('ball','head',SKIN,(0,-.09,.21),(.3,.27,.27)); P('ring','body',ACC,(0,.02,.6),(.29,.27,.4))
        for x,ry in((-.15,-20),(.12,18)): P('cone','head',H,(x,-.32,.4),(.13,.08,.12),(165,ry,0))
    elif look=='circlet':
        cap(); bangs(); P('tube','head',GOLD,(0,.0,.4),(.385,.36,.035),(-8,0,0)); P('box','head',GL,(0,-.38,.46),(.05,.03,.06),(0,45,0),glow=True)
        for x in(-.35,.35): P('cone','head',H,(x,.02,.14),(.09,.15,.2),(180,0,0))
        cone(0,.34,.16,190,0,.24,.24)
    elif look=='witch':
        P('ball','head',H,(0,.13,.32),(.39,.33,.33)); P('cone','tail',H,(0,.02,-.22),(.28,.12,.46),(188,0,0)); bangs()
        for x in(-.34,.34): P('cone','head',H,(x,.15,.1),(.09,.13,.2),(180,0,0))
        P('tube','hat',ACC,(0,0,.06),(.5,.44,.04),(-20,0,0)); P('ring','hat','#eef6ff',(0,.03,.13),(.31,.29,.32),(-20,0,0)); P('cone','hat',ACC,(0,.12,.3),(.33,.31,.27),(-24,0,0)); P('cone','hat',ACC,(.03,.3,.5),(.15,.15,.24),(-70,10,0)); P('ball','hat',GL,(.07,.52,.55),(.08,.08,.08),glow=True); P('box','hat',GOLD,(0,-.27,.27),(.07,.03,.07),(-20,45,0))
    elif look=='feather':
        cap(); bangs(); cone(0,.34,.12,190,0,.24,.22)
        for x in(-.35,.35): P('cone','head',H,(x,-.02,.12),(.08,.12,.18),(180,0,0))
        P('ball','hat',ACC,(0,.02,.1),(.37,.38,.17),(-10,0,0)); P('cone','hat',ACC,(0,-.36,.05),(.26,.05,.3),(80,0,0)); P('cone','hat','#eef6ff',(.33,.2,.3),(.09,.04,.34),(-50,18,0)); P('ring','hat',GOLD,(0,.02,.05),(.35,.36,.18),(-10,0,0))
def base(name):
    m=Model(name,64); m.zones=ZONES; return m
def tails(m): m.joint('tail','head',(0,.3,.34)); m.joint('hat','head',(0,.13,.47))
def sword(name,look):
    if not want(name): return
    m=base(name); COAT,RED=WEAR,ACC
    m.joint('body','turntable',(0,0,.62)); m.joint('head','body',(0,0,.62)); m.joint('armR','body',(-.34,0,.48)); m.joint('armL','body',(.34,0,.48)); tails(m)
    m.joint('legR','turntable',(-.15,0,.62)); m.joint('legL','turntable',(.15,0,.62)); m.joint('sword','armR',(0,-.02,-.46)); m.joint('scarf','body',(0,.2,.56)); m.joint('coat','body',(0,.06,.02))
    P=m.part; head(m,look)
    P('box','body',COAT,(0,0,.26),(.29,.2,.32)); P('box','body',GOLD,(0,-.02,.02),(.3,.21,.05)); P('box','body',TRIM,(0,-.17,.32),(.07,.05,.25))
    for x in(-.17,.17): P('box','coat',COAT,(x,.1,-.22),(.15,.06,.27),(10,0,0))
    if look!='hood': P('ring','body',RED,(0,-.01,.58),(.25,.24,.4))
    P('box','scarf',RED,(.08,.14,-.12),(.09,.05,.2),(35,0,8)); P('box','scarf',RED,(-.06,.3,-.24),(.08,.045,.22),(55,0,-8))
    for s in('armR','armL'): P('tube',s,COAT,(0,0,-.18),(.115,.115,.2)); P('ball',s,TRIM,(0,0,0),(.15,.15,.14)); P('ball',s,DARK,(0,0,-.44),(.11,.11,.11))
    for s in('legR','legL'): P('tube',s,'#2b2a3d',(0,0,-.24),(.12,.12,.25)); P('box',s,'#7a4a3a',(0,-.05,-.53),(.12,.18,.09))
    P('box','sword',GOLD,(0,0,-.1),(.16,.05,.04)); P('box','sword','#dfe8f2',(0,0,-.58),(.075,.03,.46)); P('box','sword',GL,(0,-.035,-.56),(.03,.02,.42),glow=True); P('cone','sword','#dfe8f2',(0,0,-1.1),(.08,.035,.09),(180,0,0))
    m.ready(); rest={'sword':(-62,0,-12)}
    m.anim('idle',[{**rest,'armR':(8,-10,0),'armL':(6,10,0),'scarf':(0,0,0)},{**rest,'armR':(4,-12,0),'armL':(2,12,0),'body.z':-.035,'scarf':(12,0,0)}])
    m.anim('run',walk(6,42,30,.09,{'body':lambda a,i:(-14,0,8*a),'sword':(-20,0,0),'armR':lambda a,i:(38+14*a,-18,0),'scarf':lambda a,i:(30+12*a,0,8*a),'coat':(26,0,0),'head':(8,0,0)}))
    m.anim('atk',[{'armR':(-70,0,-115),'sword':(-10,0,0),'body':(0,0,-32),'armL':(-30,20,0),'legR':(20,0,0),'legL':(-22,0,0)},
     {'armR':(-86,0,-55),'body':(-6,0,-14),'armL':(20,24,0),'legR':(24,0,0),'legL':(-28,0,0),'scarf':(25,0,20)},
     {'armR':(-88,0,25),'body':(-14,0,20),'body.y':-.08,'armL':(40,24,0),'legR':(32,0,0),'legL':(-34,0,0),'scarf':(40,0,-20)},
     {'armR':(-80,0,85),'body':(-12,0,38),'body.y':-.08,'armL':(46,24,0),'legR':(30,0,0),'legL':(-32,0,0),'scarf':(35,0,-30)},
     {'armR':(-50,0,60),'sword':(-20,0,0),'body':(-4,0,20),'armL':(20,14,0),'legR':(14,0,0),'legL':(-14,0,0)}])
    m.anim('cast',[{'armR':(-150,0,0),'sword':(-20,0,0),'armL':(-60,20,0),'body':(6,0,0),'body.z':-.08,'legR':(-14,-8,0),'legL':(-14,8,0)},
     {'armR':(-178,0,0),'sword':(0,0,0),'armL':(-150,24,0),'body':(8,0,0),'body.z':.08,'scarf':(60,0,0),'coat':(40,0,0),'head':(14,0,0)},
     {'armR':(-60,0,0),'sword':(30,0,0),'armL':(-40,40,0),'body':(-22,0,0),'body.z':-.14,'legR':(-26,-10,0),'legL':(26,10,0),'scarf':(70,0,0),'coat':(50,0,0)}])
    m.anim('dash',[{'body':(-38,0,0),'armR':(70,-14,0),'armL':(70,14,0),'legR':(50,0,0),'legL':(-40,0,0),'scarf':(70,0,0),'coat':(50,0,0),'head':(26,0,0),'body.z':-.12}])
    m.anim('down',[{'body':(70,0,20),'body.z':-.42,'armR':(-60,-60,0),'armL':(-50,60,0),'legR':(-84,-14,0),'legL':(-84,14,0),'head':(-10,0,30),'sword':(0,60,0)}])
    m.anim('atk2',[{'armR':(-70,0,95),'sword':(-10,0,0),'body':(-4,0,34),'armL':(30,20,0),'legL':(24,0,0),'legR':(-22,0,0)},
     {'armR':(-86,0,55),'body':(-6,0,16),'armL':(10,24,0),'legL':(26,0,0),'legR':(-28,0,0),'scarf':(25,0,-20)},
     {'armR':(-88,0,-25),'body':(-14,0,-18),'body.y':-.08,'armL':(-30,24,0),'legL':(32,0,0),'legR':(-34,0,0),'scarf':(40,0,20)},
     {'armR':(-80,0,-90),'body':(-12,0,-34),'body.y':-.08,'armL':(-40,24,0),'legL':(30,0,0),'legR':(-32,0,0),'scarf':(35,0,30)},
     {'armR':(-50,0,-60),'sword':(-20,0,0),'body':(-4,0,-18),'armL':(-10,14,0),'legL':(14,0,0),'legR':(-14,0,0)}])
    m.anim('hurt',[{'body':(26,0,-10),'body.z':-.05,'head':(22,0,12),'armR':(-50,-50,0),'armL':(-60,55,0),'sword':(-40,0,0),'legR':(-26,0,0),'legL':(14,0,0),'scarf':(-20,0,0),'coat':(-24,0,0)}])
    m.anim('win',[{**rest,'armR':(-172,-10,0),'sword':(0,0,0),'armL':(-14,34,0),'body':(4,0,0),'head':(10,0,0),'scarf':(20,0,0)},{**rest,'armR':(-176,-6,0),'sword':(0,0,0),'armL':(-10,38,0),'body':(6,0,0),'body.z':.05,'head':(12,0,0),'scarf':(45,0,10),'coat':(16,0,0)}])
    m.render()
for i,l in enumerate(('spiky','long','ponytail','hood')): sword(f'sword{i}',l)

# Same animation rows as the sword hunters, so the game can treat all three alike.
def mage(name,look):
    if not want(name): return
    m=base(name); P=m.part; ROBE,HAT,ICE,PALE=WEAR,ACC,GL,'#eef6ff'
    m.joint('body','turntable',(0,0,.62)); m.joint('head','body',(0,0,.6)); m.joint('armR','body',(-.31,0,.46)); m.joint('armL','body',(.31,0,.46)); tails(m)
    m.joint('legR','turntable',(-.13,0,.5)); m.joint('legL','turntable',(.13,0,.5)); m.joint('staff','armR',(0,-.03,-.42)); m.joint('cape','body',(0,.17,.5)); m.joint('skirt','body',(0,0,.06)); head(m,look)
    P('box','body',ROBE,(0,0,.27),(.26,.19,.29)); P('box','body',HAT,(0,-.17,.3),(.05,.05,.25)); P('box','body',GOLD,(0,-.01,.05),(.28,.21,.045))
    P('cone','skirt',ROBE,(0,0,-.1),(.43,.39,.42)); P('ring','skirt',PALE,(0,0,-.44),(.38,.34,.28)); P('box','skirt',HAT,(0,-.27,-.2),(.05,.03,.25),(-26,0,0))
    P('box','cape',HAT,(0,.08,-.32),(.25,.04,.36),(12,0,0)); P('ring','body',HAT,(0,0,.55),(.24,.22,.45)); P('ball','body',ICE,(0,-.24,.52),(.06,.05,.06),glow=True)
    for a,x in(('armR',0),('armL',0)): P('cone',a,ROBE,(0,0,-.17),(.15,.15,.26)); P('ring',a,PALE,(0,0,-.35),(.12,.12,.28)); P('ball',a,SKIN,(0,0,-.43),(.085,.085,.085))
    for l in('legR','legL'): P('tube',l,'#2b2a3d',(0,0,-.2),(.09,.09,.2)); P('box',l,HAT,(0,-.05,-.42),(.1,.16,.08))
    P('tube','staff','#7b5236',(0,0,.16),(.04,.04,.78)); P('ring','staff',GOLD,(0,0,.98),(.15,.15,.2),(90,0,0)); P('cone','staff',ICE,(0,0,1.12),(.11,.11,.2),glow=True); P('cone','staff',ICE,(0,0,.86),(.11,.11,.09),(180,0,0),glow=True)
    m.ready()
    def st(arm,lean,side=-10,z=0): return {'armR':(arm,side,z),'staff':(-arm+lean,0,0)}      # lean: staff tip forward (+) or back (-)
    m.anim('idle',[{**st(-30,10,-26),'armL':(-12,12,0)},{**st(-26,12,-28),'armL':(-16,14,0),'body.z':-.03,'cape':(8,0,0),'hat':(3,0,0)}])
    def run(i,n=6): a=math.sin(i/n*2*math.pi); return {**st(-44+8*a,30,-24),'legR':(44*a,0,0),'legL':(-44*a,0,0),'armL':(34*a,14,0),'body':(-14,0,6*a),'body.z':.08*abs(math.cos(i/n*2*math.pi)),'skirt':(12+8*a,0,0),'cape':(38+12*a,0,6*a),'head':(8,0,0),'hat':(-6+4*a,0,0)}
    m.anim('run',[run(i) for i in range(6)])
    m.anim('atk',[{**st(-60,-34,-20),'body':(6,0,-20),'armL':(-40,20,0),'legL':(-16,0,0)},{**st(-92,48),'body':(-8,0,4),'armL':(20,24,0),'legR':(22,0,0),'legL':(-20,0,0),'cape':(24,0,0)},
     {**st(-94,64),'body':(-13,0,12),'body.y':-.07,'armL':(34,26,0),'legR':(28,0,0),'legL':(-26,0,0),'cape':(40,0,0),'hat':(8,0,0)},{**st(-90,56),'body':(-10,0,10),'body.y':-.05,'armL':(28,24,0),'legR':(24,0,0),'legL':(-22,0,0),'cape':(30,0,0)},{**st(-60,24),'body':(-4,0,4),'armL':(8,16,0),'legR':(10,0,0),'legL':(-10,0,0)}])
    m.anim('cast',[{**st(-70,-6),'armL':(-70,10,0),'body':(8,0,0),'body.z':-.08,'legR':(-14,-6,0),'legL':(-14,6,0)},{**st(-160,0,-4),'armL':(-140,26,0),'body':(8,0,0),'body.z':.16,'cape':(56,0,0),'skirt':(8,0,0),'head':(14,0,0),'hat':(8,0,0),'legR':(14,0,0),'legL':(22,0,0)},{**st(-78,34),'armL':(-84,8,0),'body':(-16,0,0),'body.z':.04,'cape':(64,0,0),'skirt':(-8,0,0),'legR':(20,0,0),'legL':(-18,0,0),'hat':(-8,0,0)}])
    m.anim('dash',[{**st(-70,50),'body':(-30,0,16),'armL':(60,16,0),'legR':(46,0,0),'legL':(-36,0,0),'cape':(66,0,0),'skirt':(26,0,0),'head':(20,0,0),'body.z':-.06}])
    m.anim('down',[{'body':(70,0,20),'body.z':-.42,'armR':(-60,-60,0),'staff':(40,80,0),'armL':(-50,60,0),'legR':(-84,-14,0),'legL':(-84,14,0),'head':(-10,0,30),'hat':(-24,0,14)}])
    m.anim('atk2',[{**st(-60,-34,10,26),'body':(6,0,22),'armL':(-20,24,0),'legR':(-16,0,0)},{**st(-92,48,0,14),'body':(-8,0,-4),'armL':(-60,16,0),'legL':(22,0,0),'legR':(-20,0,0),'cape':(24,0,0)},
     {**st(-94,64),'body':(-13,0,-14),'body.y':-.07,'armL':(-74,12,0),'legL':(28,0,0),'legR':(-26,0,0),'cape':(40,0,0),'hat':(8,0,0)},{**st(-90,56),'body':(-10,0,-10),'body.y':-.05,'armL':(-60,14,0),'legL':(24,0,0),'legR':(-22,0,0),'cape':(30,0,0)},{**st(-60,24),'body':(-4,0,-4),'armL':(-24,14,0),'legL':(10,0,0),'legR':(-10,0,0)}])
    m.anim('hurt',[{**st(-40,-40,-40),'body':(26,0,-10),'body.z':-.05,'head':(20,0,12),'hat':(16,0,0),'armL':(-60,55,0),'legR':(-26,0,0),'legL':(14,0,0),'cape':(-14,0,0)}])
    m.anim('win',[{**st(-168,0,-8),'armL':(-14,34,0),'body':(4,0,0),'head':(10,0,0),'cape':(14,0,0)},{**st(-172,0,-4),'armL':(-150,30,0),'body':(6,0,0),'body.z':.06,'head':(12,0,0),'cape':(34,0,0),'hat':(6,0,0),'legL':(24,0,0)}])
    m.render()
for i,l in enumerate(('witch','twin','hood','circlet')): mage(f'mage{i}',l)

def archer(name,look):
    if not want(name): return
    m=base(name); P=m.part; WOOD='#7b4a2c'
    m.joint('body','turntable',(0,0,.62)); m.joint('head','body',(0,0,.62)); m.joint('armR','body',(-.32,0,.48)); m.joint('armL','body',(.32,0,.48)); tails(m)
    m.joint('legR','turntable',(-.15,0,.62)); m.joint('legL','turntable',(.15,0,.62)); m.joint('bow','armL',(0,-.04,-.46)); m.joint('arrow','bow',(0,0,-30)); m.joint('cape','body',(0,.2,.52)); m.joint('coat','body',(0,0,.02)); head(m,look)
    P('box','body',WEAR,(0,0,.27),(.27,.19,.31)); P('box','body',WOOD,(0,-.01,.03),(.285,.2,.05)); P('box','body',WOOD,(0,-.02,.3),(.06,.19,.36),(0,38,0)); P('box','body',GOLD,(0,-.2,.04),(.06,.03,.05))
    P('cone','coat',WEAR,(0,0,-.1),(.37,.31,.24)); P('ring','coat',TRIM,(0,0,-.3),(.33,.28,.2))
    P('box','cape',ACC,(0,.05,-.24),(.24,.035,.3),(10,0,0))
    if look!='hood': P('ring','body',ACC,(0,-.01,.58),(.25,.23,.38))
    P('tube','body',WOOD,(-.12,.29,.42),(.1,.1,.29),(0,-28,0))
    for x,y in((-.3,.27),(-.25,.33),(-.34,.33)): P('cone','body',ACC,(x,y,.8),(.05,.05,.1),(0,-28,0))
    for s in('armR','armL'): P('tube',s,WEAR,(0,0,-.15),(.105,.105,.17)); P('ball',s,TRIM,(0,0,0),(.14,.14,.13)); P('tube',s,WOOD,(0,0,-.33),(.1,.1,.08)); P('ball',s,SKIN,(0,0,-.45),(.09,.09,.09))
    for s in('legR','legL'): P('tube',s,'#4b4136',(0,0,-.2),(.12,.12,.22)); P('tube',s,WOOD,(0,0,-.4),(.125,.125,.12)); P('box',s,WOOD,(0,-.05,-.54),(.115,.18,.08))
    for i in range(-4,5):
        t=R(i*17); P('box','bow',GL if abs(i)==4 else GOLD if i==0 else WOOD,(0,-.1+.62*(1-math.cos(t)),.62*math.sin(t)),(.045,.05,.105),(-i*17,0,0),glow=abs(i)==4)
    P('box','bow','#eef6ff',(0,.29,0),(.014,.014,.56))
    P('tube','arrow','#eef6ff',(0,0,0),(.025,.025,.42),(90,0,0)); P('cone','arrow',GL,(0,-.5,0),(.08,.08,.13),(90,0,0),glow=True); P('box','arrow',ACC,(0,.36,0),(.05,.07,.02))
    m.ready()
    def bw(arm,lean=0,side=10,z=0): return {'armL':(arm,side,z),'bow':(-arm+lean,0,0)}
    m.anim('idle',[{**bw(-34,16,26),'armR':(-8,-12,0)},{**bw(-30,18,28),'armR':(-12,-14,0),'body.z':-.03,'cape':(8,0,0)}])
    m.anim('run',walk(6,42,30,.09,{'body':lambda a,i:(-14,0,8*a),'armL':lambda a,i:(-36-10*a,22,0),'bow':lambda a,i:(80+10*a,0,0),'armR':lambda a,i:(-26*a,-14,0),'cape':lambda a,i:(40+12*a,0,8*a),'coat':(10,0,0),'head':(8,0,0),'hat':(-6,0,0)}))
    def shot(z): return [{**bw(-80,0,4,-20+z),'armR':(-84,-6,36),'body':(2,0,-24+z),'arrow.z':30,'legR':(-14,0,0),'legL':(16,0,0)},{**bw(-90,0,0,-14+z),'armR':(-60,-60,70),'body':(-4,0,-34+z),'arrow.z':30,'legR':(-22,0,0),'legL':(24,0,0),'cape':(14,0,0)},
        {**bw(-92,-6,0,-14+z),'armR':(-30,-86,40),'body':(4,0,-38+z),'legR':(-24,0,0),'legL':(22,0,0),'cape':(34,0,0),'hat':(-6,0,0)},{**bw(-90,-3,0,-14+z),'armR':(-20,-70,20),'body':(0,0,-30+z),'legR':(-20,0,0),'legL':(20,0,0),'cape':(24,0,0)},{**bw(-60,8,14),'armR':(-10,-24,0),'body':(-2,0,-12),'legR':(-8,0,0),'legL':(10,0,0)}]
    m.anim('atk',shot(0))
    m.anim('cast',[{**bw(-70,0,10),'armR':(-70,-10,30),'body':(6,0,-14),'body.z':-.12,'legR':(-26,-8,0),'legL':(26,8,0),'arrow.z':30},{**bw(-128,-30,4,-10),'armR':(-96,-56,60),'body':(16,0,-30),'body.z':-.1,'legR':(-30,-8,0),'legL':(30,8,0),'arrow.z':30,'cape':(30,0,0),'head':(-6,0,20)},{**bw(-96,-6,0,-12),'armR':(-20,-90,30),'body':(10,0,-34),'body.z':-.06,'legR':(-30,-8,0),'legL':(28,8,0),'cape':(56,0,0),'hat':(-8,0,0)}])
    m.anim('dash',[{'body':(-34,0,0),'armR':(66,-20,0),'armL':(60,24,0),'bow':(30,0,0),'legR':(52,0,0),'legL':(-44,0,0),'cape':(68,0,0),'coat':(30,0,0),'head':(24,0,0),'body.z':-.1}])
    m.anim('down',[{'body':(70,0,20),'body.z':-.42,'armR':(-60,-60,0),'armL':(-50,60,0),'bow':(60,70,0),'legR':(-84,-14,0),'legL':(-84,14,0),'head':(-10,0,30)}])
    m.anim('atk2',shot(10))
    m.anim('hurt',[{'body':(26,0,-10),'body.z':-.05,'head':(20,0,12),'armR':(-50,-50,0),**bw(-60,-30,55),'legR':(-26,0,0),'legL':(14,0,0),'cape':(-16,0,0),'hat':(14,0,0)}])
    m.anim('win',[{**bw(-166,6,8),'armR':(-14,-34,0),'body':(4,0,0),'head':(10,0,0),'cape':(14,0,0)},{**bw(-172,4,6),'armR':(-10,-38,0),'body':(6,0,0),'body.z':.05,'head':(12,0,0),'cape':(34,0,0)}])
    m.render()
for i,l in enumerate(('feather','ponytail','hood','long')): archer(f'archer{i}',l)

# ---------- GOBLIN ----------
m=Model('goblin',64); G='#7cae4a'; P=m.part
m.joint('body','turntable',(0,0,.42)); m.joint('head','body',(0,-.04,.46)); m.joint('armR','body',(-.33,0,.36)); m.joint('armL','body',(.33,0,.36)); m.joint('legR','turntable',(-.16,0,.42)); m.joint('legL','turntable',(.16,0,.42)); m.joint('club','armR',(0,0,-.38))
P('ball','body',G,(0,0,.2),(.31,.27,.31)); P('box','body','#7d4f34',(0,0,.02),(.31,.28,.14)); P('box','body','#a8794a',(.02,-.02,.25),(.1,.29,.3),(0,28,0))
P('ball','head',G,(0,0,.18),(.36,.32,.28)); P('cone','head',G,(-.47,.03,.24),(.11,.07,.26),(0,-78,0)); P('cone','head',G,(.47,.03,.24),(.11,.07,.26),(0,78,0)); P('cone','head','#5f8c3a',(0,-.36,.13),(.07,.07,.14),(100,0,0))
for x in(-.15,.15): P('box','head','#ffd84a',(x,-.3,.22),(.065,.03,.05),glow=True)
P('box','head','#f4ecd2',(-.1,-.31,.02),(.03,.03,.06)); P('box','head','#f4ecd2',(.1,-.31,.02),(.03,.03,.06))
for s in('armR','armL'): P('tube',s,G,(0,0,-.17),(.09,.09,.19)); P('ball',s,'#5f8c3a',(0,0,-.37),(.11,.11,.1))
for s in('legR','legL'): P('tube',s,G,(0,0,-.2),(.1,.1,.18)); P('box',s,'#5f8c3a',(0,-.07,-.36),(.12,.19,.06))
P('cone','club','#8a5a38',(0,0,-.34),(.17,.17,.42)); P('ball','club','#8a5a38',(0,0,-.7),(.18,.18,.15))
for a in range(0,360,90): P('cone','club','#d8d2c4',(.19*math.cos(R(a)),.19*math.sin(R(a)),-.62),(.05,.05,.08),(0,90,a))
m.ready(); r={'club':(-125,0,0)}
m.anim('walk',walk(4,36,20,.07,{**r,'head':lambda a,i:(0,6*a,0)}))
m.anim('atk',[{'armR':(-170,0,0),'club':(-30,0,0),'body':(14,0,0),'armL':(-30,20,0),'legL':(-20,0,0)},{'armR':(-95,0,0),'club':(-20,0,0),'body':(-14,0,0),'legR':(22,0,0),'legL':(-26,0,0)},{'armR':(-40,0,0),'club':(-15,0,0),'body':(-28,0,0),'body.y':-.1,'legR':(28,0,0),'legL':(-30,0,0)}])
m.render()

# ---------- WOLF ----------
m=Model('wolf',64); W='#6d6480'; D='#463d5c'; P=m.part
m.joint('body','turntable',(0,0,.55)); m.joint('head','body',(0,-.62,.2)); m.joint('tail','body',(0,.62,.12))
for n,x,y in(('legR',-.2,-.42),('legL',.2,-.42),('hindR',-.2,.44),('hindL',.2,.44)): m.joint(n,'body',(x,y,-.05))
P('ball','body',W,(0,.05,.08),(.28,.62,.28)); P('ball','body',D,(0,-.32,.16),(.34,.36,.35))
for y in(-.55,-.32,-.08,.16,.38): P('cone','body',D,(0,y,.46-.05*abs(y)),(.1,.12,.18),(-38,0,0))
P('ball','head',W,(0,-.08,.08),(.24,.27,.22)); P('box','head',W,(0,-.36,.0),(.12,.2,.09)); P('box','head','#241a33',(0,-.56,.05),(.05,.03,.04)); P('box','head','#f4ecd2',(0,-.4,-.1),(.1,.13,.025))
for x in(-.15,.15): P('cone','head',D,(x,.02,.34),(.09,.06,.16)); P('box','head','#ff5a4a',(x*.8,-.3,.14),(.05,.05,.04),glow=True)
P('cone','tail',D,(0,.26,.05),(.14,.14,.34),(-78,0,0))
for s in('legR','legL','hindR','hindL'): P('tube',s,W,(0,0,-.2),(.09,.1,.22)); P('box',s,D,(0,-.05,-.43),(.1,.14,.06))
m.ready(); L=[]
for i in range(4):
    a=math.sin(i*math.pi/2+.6); L.append({'legR':(38*a,0,0),'legL':(38*a-14,0,0),'hindR':(-38*a,0,0),'hindL':(-38*a+14,0,0),'body':(6*a,0,0),'body.z':.06*abs(a),'tail':(10*a,0,14*a),'head':(-5*a,0,0)})
m.anim('walk',L)
m.anim('atk',[{'body':(-12,0,0),'body.z':-.14,'body.y':.14,'legR':(-30,0,0),'legL':(-30,0,0),'hindR':(-30,0,0),'hindL':(-30,0,0),'head':(14,0,0)},{'body':(16,0,0),'body.z':.22,'legR':(-70,0,0),'legL':(-70,0,0),'hindR':(50,0,0),'hindL':(50,0,0),'head':(-10,0,0),'tail':(-20,0,0)},{'body':(-8,0,0),'body.y':-.1,'legR':(-36,0,0),'legL':(-36,0,0),'hindR':(30,0,0),'hindL':(30,0,0),'head':(-26,0,0)}])
m.render()

# ---------- MAGE ----------
m=Model('mage',64); Q='#8a3358'; P=m.part
m.joint('body','turntable',(0,0,.1)); m.joint('head','body',(0,0,.98)); m.joint('armR','body',(-.27,-.04,.84)); m.joint('armL','body',(.27,-.04,.84)); m.joint('staff','armR',(0,-.05,-.4))
P('cone','body',Q,(0,0,.5),(.46,.42,.56)); P('ring','body','#d9a441',(0,0,.1),(.43,.39,.3)); P('box','body','#d9a441',(0,-.27,.45),(.07,.04,.36),(-22,0,0))
P('ball','head',Q,(0,.04,.17),(.33,.33,.32)); P('cone','head',Q,(0,.14,.52),(.24,.24,.26),(-22,0,0)); P('ball','head','#1a1026',(0,-.17,.13),(.23,.17,.22))
for x in(-.09,.09): P('box','head','#ff9a4a',(x,-.35,.15),(.045,.03,.045),glow=True)
for s in('armR','armL'): P('cone',s,Q,(0,0,-.2),(.16,.16,.24)); P('ball',s,'#d8cfbd',(0,0,-.42),(.08,.08,.08))
P('tube','staff','#6a4630',(0,0,.1),(.04,.04,.72)); P('ring','staff','#d9a441',(0,0,.92),(.15,.15,.2),(90,0,0)); P('ball','staff','#ff9a4a',(0,0,.92),(.12,.12,.12),glow=True)
m.ready()
m.anim('walk',[{'body.z':.05+.05*math.sin(i*math.pi/2),'armR':(-28,-8,0),'staff':(28,0,0),'armL':(-10+8*math.sin(i*math.pi/2),10,0),'body':(-4,0,4*math.sin(i*math.pi/2))} for i in range(4)])
m.anim('atk',[{'body.z':.1,'armR':(-120,0,0),'staff':(100,0,0),'armL':(-70,20,0),'body':(8,0,0)},{'body.z':.16,'armR':(-160,0,0),'staff':(150,0,0),'armL':(-120,30,0),'body':(12,0,0)},{'body.z':.04,'armR':(-80,0,0),'staff':(40,0,0),'armL':(-90,10,0),'body':(-16,0,0)}])
m.render()

# ---------- ARENA PROPS ----------
m=Model('pillar',64); P=m.part; m.joint('body','turntable',(0,0,0)); A='#8d8597'; B='#6a6278'
P('box','body',B,(0,0,.14),(.5,.5,.16)); P('tube','body',A,(0,0,.95),(.34,.34,.75)); P('box','body',B,(0,0,1.75),(.46,.46,.14)); P('ring','body',B,(0,0,.42),(.34,.34,.35)); P('ring','body',B,(0,0,1.48),(.34,.34,.35)); P('box','body','#8ff7e0',(0,-.34,.95),(.05,.03,.26),glow=True)
m.ready(); m.render(1)
m=Model('crystal',64); P=m.part; m.joint('body','turntable',(0,0,0))
for x,y,z,s,rx,ry in((0,0,.5,.55,0,4),(-.3,-.05,.3,.36,0,-28),(.3,-.08,.28,.34,8,30),(.08,-.3,.2,.24,30,8)):
    P('cone','body','#4fd6bd',(x,y,z),(s*.34,s*.34,s),(rx,ry,0)); P('box','body','#d6fff4',(x-.04,y-s*.26,z-.05),(.025,.03,s*.42),(rx-16,ry,0),glow=True)
P('rock','body','#6a6278',(0,0,.02),(.5,.42,.14)); m.ready(); m.render(1)
OLD=json.load(open(MF)) if ONLY and os.path.exists(MF) else {}
if META: json.dump({**OLD,**META},open(MF,'w'),indent=1)
