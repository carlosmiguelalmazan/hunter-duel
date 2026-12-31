"""Shared by build_models.py and build_foes.py: 3D parts, joints, poses, and turning renders into pixel art."""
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

def finish():                                             # remembers frame numbers of what was built; safe when several scripts run at once
    if not META: return
    import fcntl
    with open(os.path.join(HERE,'.lock'),'w') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX); old=json.load(open(MF)) if os.path.exists(MF) else {}; json.dump({**old,**META},open(MF,'w'),indent=1)
    os.remove(os.path.join(HERE,'.lock'))
