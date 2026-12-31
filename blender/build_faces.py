"""Close-up faces for the full-power skills: 160x80 colour maps that the game repaints in the look a player picks.
Red says which part, green how bright, the same as the hunters (see paintParts in js/looks.js).
Run pack_art.py afterwards.  Needs: pip install pillow"""
import os, json
from PIL import Image, ImageDraw
from PIL.PngImagePlugin import PngInfo
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','sprites'); W,H=160,80
PARTS=['hair','skin','outfit','trim','accent','power','#ffffff','#e0b54f','#9a5f38','p5','p6']      # p5, p6 = the darker shades of the power colour      # after the six a player can change: fixed colours
HAIR,SKIN,OUTFIT,TRIM,ACCENT,POWER,WHITE,GOLD,WOOD,HOT,DEEP=range(11); INK=15
col=lambda part,shade=0:(part<<4,shade<<6,0,255)                      # shade: 0 dark .. 3 light

def smooth(p,n=8):                                                   # closed curve through the points
    o=[]
    for i in range(len(p)):
        a,b,c,d=p[i-1],p[i],p[(i+1)%len(p)],p[(i+2)%len(p)]
        for k in range(n):
            t=k/n; o.append(tuple(.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t**3) for j in(0,1)))
    return o
class Face:
    def __init__(s): s.im=Image.new('RGBA',(W,H)); s.d=ImageDraw.Draw(s.im)
    def poly(s,p,part,shade=0): s.d.polygon(p,fill=col(part,shade))
    def blob(s,p,part,shade=0): s.d.polygon(smooth(p),fill=col(part,shade))
    def line(s,p,part,shade=0,w=1): s.d.line(p,fill=col(part,shade),width=w)
    def lock(s,p,light=True):                                        # one pointed strand: root left, root right, tip
        (ax,ay),(bx,by),(tx,ty)=p; mx=(ax+bx)/2
        s.poly([(ax-1,ay),(bx+1,by),(tx+1,ty+2),(tx-1,ty+1)],INK); s.poly(p,HAIR,2); s.poly([(mx+(bx-ax)*.12,ay),(bx,by),(tx,ty)],HAIR,1)
        if light: s.poly([(ax+(bx-ax)*.16,ay+3),(ax+(bx-ax)*.36,ay+3),(ax+(tx-ax)*.62+1,ay+(ty-ay)*.58)],HAIR,3)

def eye(f,x,y,m,soft):                                                    # m = 1 for the eye on the right, -1 for the left
    q=lambda *p:[(x+a*m,y+b) for a,b in p]
    f.poly(q((-12,3),(-7,-4),(4,-7),(14,-6),(12,1),(7,5),(-4,6)),WHITE,1); f.poly(q((-11,1),(-7,-4),(4,-7),(14,-6),(13,-2),(-3,-1)),WHITE,0)
    f.poly(q((-4,-6),(5,-7),(6,-1),(4,5),(-2,6),(-5,1)),POWER,0); f.poly(q((-3,-3),(5,-4),(5,0),(3,5),(-2,5),(-4,1)),POWER,1); f.poly(q((-2,2),(4,1),(3,5),(-1,5)),POWER,3)
    f.poly(q((-1,-4),(2,-4),(2,2),(-1,2)),INK); f.d.rectangle([x-4,y-4,x-2,y-2],fill=col(WHITE,2)); f.d.point((x+3,y+2),fill=col(WHITE,2))
    f.poly(q((-14,4),(-8,-5),(4,-9),(17,-10),(14,-5),(4,-6),(-7,-3)),INK); f.line(q((-7,6),(0,7),(7,6)),SKIN,0)
    if soft: f.poly(q((13,-9),(20,-12),(16,-5)),INK); f.line(q((-9,-12),(2,-15),(12,-14)),HAIR,0); return              # longer lashes, thin brow
    f.poly(q((-15,-6),(-13,-11),(4,-15),(17,-16),(5,-12),(-11,-7)),HAIR,0)                                        # brow, low towards the nose

LOCKS={'spiky':[((36,-4),(50,4),(28,26)),((110,4),(124,-4),(134,24)),((38,0),(54,6),(41,46)),((106,6),(122,0),(120,44)),((50,0),(68,4),(53,30)),((92,4),(110,0),(108,28)),((62,-2),(82,2),(70,36)),((80,0),(98,0),(88,31)),((72,-3),(90,-3),(81,42))],
 'long':[((36,-2),(54,4),(43,66)),((106,4),(124,-2),(118,66)),((48,0),(70,2),(52,34)),((90,2),(112,0),(109,34)),((62,-2),(84,2),(66,33)),((78,-2),(100,2),(95,33))],
 'side':[((38,-2),(52,4),(43,42)),((108,4),(122,-2),(117,42)),((92,-2),(114,2),(110,30)),((76,-3),(102,0),(99,33)),((60,-3),(90,0),(86,36)),((48,-1),(66,3),(56,27))],
 'even':[((36,-2),(52,4),(42,58)),((108,4),(124,-2),(119,58)),((46,-2),(66,3),(54,31)),((94,3),(114,-2),(107,31)),((60,-3),(80,2),(67,34)),((80,2),(100,-3),(94,34)),((71,-3),(90,-3),(81,31))],
 'few':[((56,-2),(74,2),(58,30)),((70,-3),(90,0),(77,36)),((86,0),(104,-2),(100,29))]}
def behind(f,k):                                                     # what is behind the face
    if k=='hood': f.blob([(28,86),(26,40),(38,6),(60,-14),(100,-14),(122,6),(134,40),(132,86)],INK); f.blob([(31,86),(29,40),(41,8),(62,-12),(98,-12),(119,8),(131,40),(129,86)],ACCENT,1); f.blob([(40,86),(37,42),(47,12),(66,-6),(94,-6),(113,12),(123,42),(120,86)],INK)
    elif k=='long': f.blob([(30,90),(33,30),(48,-6),(112,-6),(127,30),(130,90)],INK); f.blob([(33,90),(36,30),(50,-6),(110,-6),(124,30),(127,90)],HAIR,1); [f.line([(x,30),(x-(80-x)*.08,80)],HAIR,0) for x in(39,44,117,121)]
    elif k=='tail': f.blob([(112,2),(136,-4),(150,22),(147,62),(156,86),(134,70),(130,36),(118,22)],INK); f.blob([(114,3),(135,-1),(147,23),(144,60),(149,78),(136,66),(133,34),(120,20)],HAIR,1); f.line([(133,6),(141,28),(139,56)],HAIR,2,2)
    elif k=='twin':
        for m in(-1,1):
            q=lambda p:[(80+x*m,y) for x,y in p]
            f.blob(q([(36,4),(56,-6),(72,14),(74,46),(64,90),(48,74),(50,40),(42,20)]),INK); f.blob(q([(38,5),(56,-3),(69,15),(71,46),(62,82),(51,70),(53,40),(45,18)]),HAIR,1); f.line(q([(57,4),(64,24),(63,56)]),HAIR,2,2); f.poly(q([(38,2),(46,-2),(51,12),(43,16)]),INK); f.poly(q([(40,3),(45,0),(49,11),(44,14)]),ACCENT,2)
def face(back,locks,soft=False,top=''):
    f=Face(); behind(f,back); hood=back=='hood'
    f.poly([(64,62),(96,62),(98,82),(62,82)],SKIN,0)
    jaw=[(47,2),(46,36),(50,52),(60,65),(76,75),(84,75),(100,65),(110,52),(114,36),(113,2)] if soft else [(47,2),(46,36),(51,53),(62,67),(75,76),(85,76),(98,67),(109,53),(114,36),(113,2)]
    f.poly([(x+(-1 if x<80 else 1),y+1) for x,y in jaw],INK); f.poly(jaw,SKIN,2); f.poly([(113,2),(114,36),(109,53),(98,67),(85,76),(82,75),(94,63),(103,48),(104,2)],SKIN,1)
    f.poly([(47,2),(113,2),(113,28),(97,27),(88,33),(80,38),(72,33),(62,27),(47,29)],SKIN,1)                          # shade under the hair
    f.poly([(53,51),(60,50),(66,53),(59,55)],SKIN,3)
    eye(f,63,42,-1,soft); eye(f,98,42,1,soft)
    if soft: f.line([(79,56),(82,56)],SKIN,0); f.line([(75,66),(80,67),(86,64)],SKIN,0)
    else: f.poly([(80,45),(83,56),(78,57)],SKIN,1); f.line([(78,57),(82,57)],SKIN,0); f.line([(73,67),(80,66),(88,64)],SKIN,0); f.line([(76,70),(83,69)],SKIN,1)
    if not hood: f.blob([(34,-8),(126,-8),(122,10),(104,13),(80,10),(56,13),(38,10)],HAIR,1)
    for p in LOCKS[locks]: f.lock(p)
    if hood: f.poly([(40,-4),(120,-4),(114,14),(104,6),(80,2),(56,6),(46,14)],INK); f.poly([(40,-4),(120,-4),(114,10),(104,3),(80,-1),(56,3),(46,10)],ACCENT,2)
    if top=='witch': f.poly([(2,32),(30,21),(80,16),(130,21),(158,32),(128,8),(122,-4),(38,-4),(32,8)],INK); f.poly([(8,29),(32,19),(80,14),(128,19),(152,29),(126,9),(120,-4),(40,-4),(34,9)],ACCENT,2); f.poly([(80,14),(128,19),(152,29),(126,9),(120,-4),(84,-4)],ACCENT,1); f.line([(34,9),(80,4),(126,9)],WHITE,1,3); f.line([(10,29),(32,20),(80,15),(128,20),(150,29)],ACCENT,3)
    if top=='circlet': f.line([(43,17),(62,21),(80,24),(98,21),(117,17)],INK,0,5); f.line([(43,17),(62,21),(80,24),(98,21),(117,17)],GOLD,2,2); f.poly([(80,14),(87,23),(80,33),(73,23)],INK); f.poly([(80,16),(85,23),(80,31),(75,23)],POWER,2); f.poly([(80,16),(82,23),(80,28),(76,23)],POWER,3)
    if top=='feather':
        f.poly([(26,28),(42,-4),(120,-4),(134,23),(108,19),(80,20),(50,25)],INK); f.poly([(30,25),(45,-4),(117,-4),(129,20),(108,16),(80,17),(50,22)],ACCENT,2); f.poly([(80,17),(108,16),(129,20),(117,-4),(84,-4)],ACCENT,1); f.line([(33,20),(50,17),(80,12),(108,11),(126,15)],GOLD,1,2)
        f.poly([(108,14),(124,8),(154,22),(159,40),(140,34)],INK); f.poly([(111,13),(125,10),(152,23),(156,37),(141,31)],WHITE,2); f.line([(112,13),(154,34)],WHITE,0)
    f.blob([(22,88),(34,70),(58,70),(80,79),(102,70),(126,70),(138,88)],INK); f.blob([(25,90),(36,72),(57,72),(80,81),(103,72),(124,72),(135,90)],ACCENT,2); f.poly([(104,73),(124,73),(133,84),(98,84),(92,79)],ACCENT,1); f.line([(38,74),(56,74),(70,79)],ACCENT,3)
    return f
def fist(f,x,y,part):
    q=lambda p:[(x+a,y+b) for a,b in p]
    f.blob(q([(0,6),(12,0),(24,0),(29,8),(24,18),(8,22),(-2,17)]),INK); f.blob(q([(2,8),(12,2),(23,2),(27,8),(22,16),(9,20),(0,16)]),part,1); [f.line(q([(k,2),(k+3,15)]),part,0) for k in(9,16)]; f.line(q([(4,6),(22,3)]),part,3)

def sword(style):
    f=face(*[('','spiky'),('long','long'),('tail','side'),('hood','few')][style])
    f.poly([(20,71),(64,60),(128,46),(141,46),(131,52),(68,67),(24,79)],INK); f.poly([(62,62),(128,48),(137,47),(129,51),(67,65)],WHITE,1); f.poly([(62,62),(128,48),(137,47),(100,55),(64,63)],POWER,2)      # a dagger held across the face
    f.poly([(57,59),(62,58),(67,70),(61,71)],TRIM,3); f.poly([(22,73),(58,62),(60,67),(25,78)],TRIM,0); fist(f,26,60,OUTFIT); return f.im
def mage(style):
    f=face(*[('long','even',True,'witch'),('twin','even',True),('hood','few',True),('long','side',True,'circlet')][style])
    def tongue(x,y,w,h,lean,part,shade): f.blob([(x-w*.55,y),(x-w,y-h*.28),(x-w*.62,y-h*.55),(x-w*.1+lean*.5,y-h*.72),(x+lean,y-h),(x+w*.42+lean*.3,y-h*.6),(x+w,y-h*.3),(x+w*.55,y)],part,shade)
    for x,w,h,lean in((121,7,24,-5),(147,7,27,6),(134,14,54,3)): tongue(x,77,w+1.5,h+3,lean,INK,0); tongue(x,77,w,h,lean,DEEP,2)      # fire in an open hand
    for part,k in((HOT,.8),(POWER,.56),(WHITE,.3)):
        for x,w,h,lean in((121,7,24,-5),(147,7,27,6),(134,14,54,3)): tongue(x,77,w*k,h*k,lean*k,part,2)
    f.blob([(112,82),(118,74),(134,71),(148,74),(154,82),(134,92)],INK); f.blob([(115,83),(120,76),(134,73),(146,76),(151,83),(134,92)],SKIN,2); f.line([(122,78),(130,76)],SKIN,3)
    for x,y,z in((108,50,1),(152,30,2),(118,34,2),(20,30,2),(30,56,1),(12,50,1),(140,18,1),(26,42,1)): f.poly([(x,y-z-1),(x+z+1,y),(x,y+z+1),(x-z-1,y)],HOT,2); f.d.point((x,y),fill=col(POWER,3))      # embers
    return f.im
def archer(style):
    f=face(*[('','side',False,'feather'),('tail','side'),('hood','few'),('long','long')][style])
    f.line([(125,-2),(112,50),(121,82)],INK,0,3); f.line([(125,-2),(112,50),(121,82)],WHITE,2)                              # the string, pulled back to the cheek
    f.poly([(18,58),(112,47),(112,53),(18,64)],INK); f.poly([(18,60),(112,49),(112,51),(18,62)],WHITE,1)
    f.poly([(0,63),(22,51),(20,60),(25,69)],INK); f.poly([(3,62),(20,53),(18,61),(22,67)],POWER,2); f.poly([(3,62),(18,61),(22,67)],POWER,3)
    f.poly([(30,-6),(37,-6),(24,34),(22,60),(28,84),(21,84),(15,60),(18,32)],INK); f.poly([(32,-6),(35,-6),(22,34),(20,60),(25,84),(23,84),(17,60),(20,32)],WOOD,2)      # the bow, close to us
    fist(f,108,43,SKIN); return f.im

for n,draw in(('sword',sword),('mage',mage),('archer',archer)):
    for i in range(4): info=PngInfo(); info.add_text('zones',json.dumps(PARTS)); draw(i).save(os.path.join(OUT,f'cut_{n}{i}.png'),pnginfo=info)
print('faces done')
