from PIL import Image, ImageDraw
import math, random, os
random.seed(12)
# Run from anywhere: the sheets land in assets/characters at the repository root.
ROOT=os.path.normpath(os.path.join(os.path.dirname(__file__),'..','..'))
OUT=os.path.join(ROOT,'assets','characters')
os.makedirs(OUT,exist_ok=True)
os.makedirs(os.path.join(ROOT,'assets','scenery'),exist_ok=True)

AVATARS=[
    ('explorador','#7846EC','#B69AFF','#00E3FC','classic'),
    ('gato','#F36E9A','#FFC1CF','#00E3FC','cat'),
    ('mago','#8D53EF','#BFA3FF','#00E3FC','wizard'),
    ('astronauta','#487EF2','#A0C5FF','#70F3FF','space'),
    ('hacker','#159C99','#74E9D5','#66FFCF','cyber'),
    ('engenheiro','#ED9452','#FFCC94','#55DAFF','engineer'),
    ('batedor','#59A46E','#A5DF9E','#8CF7FD','scout'),
    ('ninja','#49526C','#9B9FB9','#00EEFD','ninja'),
]
POSES=['idle','wave','salute','type','idea','chat','cheer','sparkles','alert','read','scan','sleep']
S=90

def hx(v): return tuple(int(v.lstrip('#')[i:i+2],16) for i in (0,2,4))

def draw_plus(d,x,y,c,sz=4):
    d.rectangle((x-sz,y-1,x+sz,y+1), fill=c)
    d.rectangle((x-1,y-sz,x+1,y+sz),fill=c)

def rr(d,box,r,fill,outline=None,w=1):
    d.rounded_rectangle(box,radius=r,fill=fill,outline=outline,width=w)

def draw_robot(variant,pose_index):
    name,accent,light,eyes,kind=variant
    pose=POSES[pose_index]
    im=Image.new('RGBA',(S,S),(0,0,0,0)); d=ImageDraw.Draw(im)
    ink='#22213E'; white='#FDFEFF'; panel='#E0E7FA'; face='#161A3B'
    # transparent subtle drop shadow
    d.ellipse((23,75,67,83),fill=(52,38,125,29))
    body_dy=-2 if pose in ('cheer','sparkles') else 3 if pose=='sleep' else 0
    # cape and backpack
    if kind in ('classic','wizard','ninja','scout'):
        d.polygon([(38,45+body_dy),(20,46+body_dy),(13,70+body_dy),(31,65+body_dy),(41,67+body_dy)], fill=accent)
        d.line([(38,45+body_dy),(20,46+body_dy),(13,70+body_dy)],fill=ink,width=2)
        d.polygon([(20,48+body_dy),(16,65+body_dy),(25,61+body_dy)],fill=light)
    if kind=='space': rr(d,(23,47+body_dy,67,65+body_dy),5,light,ink,2)
    if kind=='engineer': rr(d,(24,47+body_dy,63,67+body_dy),4,accent,ink,2)
    # feet (different sleep)
    if pose!='sleep':
        rr(d,(29,65+body_dy,41,75+body_dy),4,white,ink,2)
        rr(d,(49,65+body_dy,61,75+body_dy),4,white,ink,2)
        d.rectangle((32,70+body_dy,39,72+body_dy),fill=panel)
        d.rectangle((52,70+body_dy,59,72+body_dy),fill=panel)
    else:
        rr(d,(57,65,73,73),4,white,ink,2)
    # torso
    rr(d,(29,45+body_dy,61,68+body_dy),9,white,ink,2)
    rr(d,(32,47+body_dy,57,61+body_dy),7,panel)
    if kind=='engineer': d.rectangle((34,49+body_dy,56,58+body_dy),fill=accent)
    if kind=='cyber': rr(d,(35,50+body_dy,55,60+body_dy),2,'#24374F')
    d.polygon([(45,49+body_dy),(40,55+body_dy),(45,62+body_dy),(50,55+body_dy)],fill=accent)
    d.polygon([(45,51+body_dy),(42,55+body_dy),(45,59+body_dy),(48,55+body_dy)],fill=light)
    # arms, adjusted for pose, drawn behind head, in front of torso
    left=(24,54+body_dy); right=(65,54+body_dy)
    if pose in ('wave','cheer','sparkles','alert'):
        right=(71,28+body_dy)
    elif pose=='salute': right=(67,23+body_dy)
    elif pose=='idea': right=(70,27+body_dy)
    elif pose=='scan': right=(72,44+body_dy)
    elif pose=='sleep': right=(71,64+body_dy)
    if pose in ('cheer','sparkles'): left=(17,30+body_dy)
    elif pose=='read': left=(25,60+body_dy)
    elif pose=='type': left=(22,59+body_dy)
    elif pose=='sleep': left=(28,63+body_dy)
    d.line([(32,52+body_dy),left],fill=ink,width=9)
    d.line([(32,52+body_dy),left],fill=white,width=5)
    d.ellipse((left[0]-5,left[1]-5,left[0]+5,left[1]+5),fill=white,outline=ink,width=2)
    d.line([(58,52+body_dy),right],fill=ink,width=9)
    d.line([(58,52+body_dy),right],fill=white,width=5)
    d.ellipse((right[0]-5,right[1]-5,right[0]+5,right[1]+5),fill=white,outline=ink,width=2)
    # head, side ear cups
    if pose=='sleep':
        # drooping head
        d.ellipse((20,35,36,49),fill=panel,outline=ink,width=2)
        rr(d,(26,25,68,61),11,white,ink,3)
        rr(d,(33,34,61,53),6,face,ink,2)
        d.line((39,44,44,44),fill=eyes,width=2)
        d.line((50,44,55,44),fill=eyes,width=2)
    else:
        d.ellipse((17,29+body_dy,30,45+body_dy),fill=panel,outline=ink,width=2)
        d.ellipse((62,29+body_dy,74,45+body_dy),fill=panel,outline=ink,width=2)
        rr(d,(23,17+body_dy,69,52+body_dy),13,white,ink,3)
        rr(d,(29,24+body_dy,63,44+body_dy),7,face,ink,2)
        if pose=='chat':
            d.ellipse((36,30+body_dy,40,36+body_dy),fill=eyes)
            d.ellipse((52,30+body_dy,56,36+body_dy),fill=eyes)
            d.line((42,39+body_dy,51,39+body_dy),fill=eyes,width=1)
        elif pose=='alert':
            d.line((36,29+body_dy,39,37+body_dy),fill=eyes,width=2)
            d.line((53,29+body_dy,56,37+body_dy),fill=eyes,width=2)
        elif pose=='cheer':
            d.line([(35,32+body_dy),(40,36+body_dy),(43,32+body_dy)],fill=eyes,width=2)
            d.line([(49,32+body_dy),(53,36+body_dy),(57,32+body_dy)],fill=eyes,width=2)
        else:
            rr(d,(35,29+body_dy,40,38+body_dy),2,eyes)
            rr(d,(52,29+body_dy,57,38+body_dy),2,eyes)
        d.point((32,26+body_dy),fill='#FFFFFF')
        d.line((35,19+body_dy,57,19+body_dy),fill='#FFFFFF',width=2)
    # hats / accessories in variant
    if kind=='cat':
        d.polygon([(28,18+body_dy),(26,7+body_dy),(38,17+body_dy)],fill=white)
        d.line([(28,18+body_dy),(26,7+body_dy),(38,17+body_dy)],fill=ink,width=2)
        d.polygon([(55,17+body_dy),(66,6+body_dy),(65,22+body_dy)],fill=white)
        d.line([(55,17+body_dy),(66,6+body_dy),(65,22+body_dy)],fill=ink,width=2)
        d.polygon([(29,14+body_dy),(29,10+body_dy),(34,15+body_dy)],fill=accent)
        d.polygon([(58,15+body_dy),(63,10+body_dy),(62,18+body_dy)],fill=accent)
    elif kind=='wizard':
        d.polygon([(23,19+body_dy),(47,0+body_dy),(64,18+body_dy)],fill=accent)
        d.line([(23,19+body_dy),(47,0+body_dy),(64,18+body_dy)],fill=ink,width=2)
        rr(d,(20,16+body_dy,68,23+body_dy),3,accent,ink,2)
        draw_plus(d,49,11+body_dy,'#FFD766',2)
    elif kind=='space':
        d.rounded_rectangle((18,14+body_dy,74,55+body_dy),radius=14,outline=light,width=2)
        d.ellipse((68,15+body_dy,73,20+body_dy),fill='#FFFFFF')
    elif kind=='cyber':
        d.rounded_rectangle((25,21+body_dy,67,48+body_dy),radius=7,outline=accent,width=2)
        d.line((20,35+body_dy,29,35+body_dy),fill=accent,width=3)
        d.line((64,35+body_dy,74,35+body_dy),fill=accent,width=3)
    elif kind=='engineer':
        rr(d,(25,9+body_dy,67,22+body_dy),5,accent,ink,2)
        rr(d,(20,18+body_dy,72,23+body_dy),2,light,ink,2)
        d.rectangle((44,11+body_dy,49,18+body_dy),fill='#FEE49B')
    elif kind=='scout':
        rr(d,(23,11+body_dy,65,22+body_dy),4,accent,ink,2)
        d.polygon([(44,16+body_dy),(73,17+body_dy),(77,22+body_dy),(44,22+body_dy)],fill=accent)
        d.line((44,22+body_dy,77,22+body_dy),fill=ink,width=2)
    elif kind=='ninja':
        d.polygon([(24,22+body_dy),(31,17+body_dy),(64,18+body_dy),(69,22+body_dy)],fill=accent)
        d.line((23,23+body_dy,70,23+body_dy),fill=ink,width=3)
        d.polygon([(67,24+body_dy),(79,18+body_dy),(75,29+body_dy)],fill=accent)
    # action-specific overlays
    if pose=='type':
        rr(d,(44,55,78,70),3,'#374063',ink,2)
        rr(d,(47,57,75,65),1,eyes)
        d.line((40,72,81,72),fill=ink,width=3)
    elif pose=='idea':
        d.ellipse((65,2,81,19),fill='#FFD86E',outline='#F9A936',width=2)
        rr(d,(71,19,76,23),1,'#E7A43B')
        draw_plus(d,60,11,'#FFC960',3)
    elif pose=='chat':
        rr(d,(65,5,86,22),5,white,accent,2)
        d.polygon([(72,20),(71,29),(79,20)],fill=white)
        for xx in (71,76,81): d.ellipse((xx-1,12,xx+1,14),fill=accent)
    elif pose=='cheer':
        for x,y in ((9,21),(72,12),(74,64)): draw_plus(d,x,y,'#F8BF50',3)
    elif pose=='sparkles':
        for x,y in ((8,29),(75,11),(80,61),(27,6)): draw_plus(d,x,y,'#FFCC53',4)
        d.ellipse((13,8,18,13),fill=accent)
    elif pose=='alert':
        d.polygon([(71,8),(78,8),(75,21),(73,21)],fill='#F5726D')
        d.rectangle((73,23,76,27),fill='#F5726D')
    elif pose=='read':
        d.polygon([(41,55),(55,60),(55,73),(41,68)],fill='#647CF9')
        d.polygon([(55,60),(69,55),(69,68),(55,73)],fill=light)
        d.line((55,60,55,73),fill=ink,width=2)
    elif pose=='scan':
        d.line((70,29,83,18),fill='#57E3FA',width=2)
        d.arc((68,17,88,36),205,325,fill=accent,width=2)
        d.arc((71,20,86,33),205,325,fill=accent,width=2)
    elif pose=='sleep':
        for i,(x,y) in enumerate(((65,28),(72,18),(79,9))):
            d.line(((x,y),(x+5,y),(x,y+6),(x+5,y+6)),fill=accent,width=2)
    elif pose=='salute':
        draw_plus(d,72,14,'#FFD45A',3)
    return im.resize((S*3,S*3),Image.Resampling.NEAREST)

for variant in AVATARS:
    sheet=Image.new('RGBA',(S*3*len(POSES),S*3),(0,0,0,0))
    for i in range(len(POSES)):
        sheet.paste(draw_robot(variant,i),(i*S*3,0))
    sheet.save(os.path.join(OUT,variant[0]+'.png'),optimize=True)
print('Saved',len(AVATARS),'sprite sheets,',len(POSES),'poses each')

# pixel landscape background for hero
W,H=700,142
img=Image.new('RGBA',(W,H));d=ImageDraw.Draw(img)
for y in range(H):
    t=y/H
    d.line((0,y,W,y), fill=(int(183+43*t),int(205+31*t),255,255))
# ethereal sun
for r,alpha in [(37,25),(27,39),(17,72)]:
    d.ellipse((540-r,28-r,540+r,28+r),fill=(255,255,247,alpha))
# distant mountain polygons
d.polygon([(0,110),(80,52),(132,93),(194,44),(288,117),(355,64),(442,110),(520,62),(605,119),(700,65),(700,142),(0,142)],fill='#B8C7F6')
d.polygon([(0,128),(70,88),(140,120),(213,69),(302,125),(392,90),(482,120),(550,82),(650,123),(700,105),(700,142),(0,142)],fill='#9EB4EC')
d.polygon([(0,140),(86,115),(180,141),(282,110),(395,140),(505,111),(619,137),(700,114),(700,142)],fill='#8FA9E8')
# clouds
for x,y,s in [(40,25,1),(149,19,.8),(360,31,1),(617,25,1),(659,65,.7),(291,12,.7)]:
    t=int(9*s)
    for dx,dy,sw,sh in [(0,8,54,9),(10,2,27,14),(19,0,15,12),(32,5,17,11)]:
        d.rectangle((x+int(dx*s),y+int(dy*s),x+int((dx+sw)*s),y+int((dy+sh)*s)),fill='#F5F9FF')
# floating islands

def island(x,y,width):
    # y = ground top
    d.polygon([(x,y),(x+width,y),(x+width-5,y+11),(x+width//2+6,y+28),(x+width//2,y+39),(x+width//2-8,y+27),(x+3,y+11)],fill='#805D58')
    d.polygon([(x+width//2-8,y+27),(x+width//2,y+39),(x+width//2+6,y+28)],fill='#A87A64')
    d.rectangle((x,y,x+width,y+7),fill='#69C666')
    d.rectangle((x,y-3,x+width,y+1),fill='#86DA74')
    for xx in range(x+3,x+width,11): d.rectangle((xx,y+3,xx+5,y+7),fill='#438F63')

island(578,89,86)
island(493,115,48)
island(667,108,43)
# little tree
for tx,ty in [(620,83),(515,110)]:
    d.rectangle((tx-3,ty-3,tx+3,ty+9),fill='#7F6157')
    d.rectangle((tx-12,ty-12,tx+12,ty),fill='#3C9E73')
    d.rectangle((tx-8,ty-18,tx+9,ty-6),fill='#61BD7B')
    d.rectangle((tx-2,ty-21,tx+7,ty-12),fill='#8ED978')
# crystal
cx,cy=600,67
d.polygon([(cx,cy-34),(cx+10,cy-18),(cx+10,cy+5),(cx,cy+13),(cx-10,cy+4),(cx-9,cy-19)],fill='#9155E7')
d.polygon([(cx,cy-34),(cx,cy+13),(cx-9,cy+4),(cx-9,cy-19)],fill='#D5AEFD')
d.polygon([(cx,cy-34),(cx+10,cy-18),(cx+10,cy+5),(cx,cy+13)],fill='#8B56F3')
d.line((cx,cy-32,cx,cy+10),fill='#F9EEFF',width=2)
# waterfall
for xx in range(598,622,5):
    d.line((xx,99,xx-7,138),fill='#8BDFFF',width=3)
for x,y in [(568,40),(668,47),(525,22),(348,27)]:
    d.line((x-3,y,x+3,y),fill='#FFFFFF',width=2);d.line((x,y-3,x,y+3),fill='#FFFFFF',width=2)
img.resize((1400,284),Image.Resampling.NEAREST).save(os.path.join(ROOT,'assets','scenery','quest-landscape.png'),optimize=True)
print('Saved landscape')
