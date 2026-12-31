"""Puts the pictures the game repaints (hunters and their effects) into js/art.js.
Browsers only let a page repaint a picture it carries inside itself, also when it is opened from a folder.
Run after build_models.py, build_effects.py or build_faces.py.  Needs: pip install pillow"""
import os, io, json, base64
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__)); S=os.path.join(HERE,'..','sprites'); art={}
FX=('slash','wave','whirl','pierce','smoke','nova','fire','ball','cage','cell','lance','pillar','scorch','step','blink','arrow','gale','wing','shock','gust','dragon','trap','snare')
for n in [p+k+str(i) for p in('','cut_') for k in('sword','mage','archer') for i in range(4)]+['fx_'+f for f in FX]:
    im=Image.open(os.path.join(S,n+'.png')); zones=json.loads(im.info.get('zones','[]')); im=im.convert('RGBA'); px=im.tobytes(); cols={}; idx=bytearray()
    for i in range(0,len(px),4): c=px[i:i+4] if px[i+3] else b'\0\0\0\0'; idx.append(cols.setdefault(c,len(cols)))      # at most 256 colours, so a small indexed PNG
    p=Image.frombytes('P',im.size,bytes(idx)); p.putpalette(b''.join(c[:3] for c in cols)); b=io.BytesIO(); p.save(b,'PNG',optimize=True,transparency=bytes(c[3] for c in cols))
    art[n]={'d':base64.b64encode(b.getvalue()).decode()}
    if zones: art[n]['z']=zones[6:]            # fixed colours that come after the six a player can change
open(os.path.join(HERE,'..','js','art.js'),'w').write('/* made by blender/pack_art.py from sprites/ */\nconst ART='+json.dumps(art,separators=(',',':'))+';\n')
print('js/art.js',os.path.getsize(os.path.join(HERE,'..','js','art.js'))//1024,'KB')
