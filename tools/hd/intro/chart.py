"""Original illustrated chart for the desk. All positions are in chart units.
The coastline, relief, symbols and labels are authored here. No game bitmap
is used to draw the cloth. Run with the same Python as render.py.
"""
from math import cos, sin, pi, hypot
from pathlib import Path
import random
from PIL import Image, ImageDraw, ImageFont
from lettering import face

S = 3
size = 1060
rng = random.Random(715)
rand = rng.uniform
ink = '#312c22'
ocean = '#428f9e'
cream = '#fae2a1'
paper = Image.new('RGB',(size*S,size*S),ocean)
pen = ImageDraw.Draw(paper)

def px(x,y):
    return round((x+30)*S),round((y+30)*S)

def line(points, color=ink, width=1):
    pen.line([px(x,y) for x,y in points],fill=color,width=round(width*S),joint='curve')

def poly(points, color, edge=None):
    pen.polygon([px(x,y) for x,y in points],fill=color)
    if edge: line([*points,points[0]],edge,1.8)

def oval(x,y,r,c,h=None,outline=None):
    h=h or r
    pen.ellipse([px(x-r,y-h),px(x+r,y+h)],fill=c,outline=outline,width=round(1.3*S))

def label(x,y,name,height,color=ink,border=cream,stroke=1.6,fancy=False):
    if fancy:
        font=face(height)
    else:
        font=ImageFont.truetype('C:/Windows/Fonts/GARABD.TTF',round(height*S))
    pen.text(px(x,y),name,anchor='mm',font=font,fill=color,stroke_width=round(stroke*S),stroke_fill=border)

def rough(points,variation=.16):
    out=[]
    def connect(a,b):
        x,y=a
        u,v=b
        if hypot(x-u,y-v)<6:
            out.append(a)
            return
        scale=rand(-1,1)*variation
        m=((x+u)*.5+(y-v)*scale,(y+v)*.5+(u-x)*scale)
        connect(a,m)
        connect(m,b)
    for a,b in zip(points,points[1:]): connect(a,b)
    return out+[points[-1]]

# Wind lines and shoals, printed underneath the islands.
for a in range(32):
    line([(869,113),(869+1550*cos(a*pi/16),113+1550*sin(a*pi/16))],'#73afb0',.8)
for n in range(0,1000,100):
    line([(n,0),(n,1000)],'#356e77',.7)
    line([(0,n),(1000,n)],'#356e77',.7)
for i in range(1250):
    x,y=rand(0,1000),rand(0,1000)
    line([(x,y),(x+4,y-1.2),(x+8,y),(x+12,y-1.2)],rng.choice(['#78b8ba','#5fa8ac','#367283']),.72)

def land(points,fill='#afbc6d'):
    path=rough(points+[points[0]],.13)
    for w,c in [(18,'#69acac'),(12,'#347985'),(9,'#a3cdb2'),(5,'#f3d791')]:
        line(path,c,w)
    poly(path,fill,ink)

land([(206,116),(179,73),(204,29),(191,20),(165,49),(141,23),(115,61),(159,73),
      (148,130),(86,87),(42,61),(19,125),(76,159),(120,150),(158,257),
      (99,188),(48,186),(27,258),(76,319),(116,342),(77,392),(144,377),
      (114,426),(171,499),(133,567),(161,636),(187,606),(187,558),(210,542),
      (217,649),(247,742),(254,816),(288,848),(280,787),(308,769),(343,832),
      (328,789),(362,742),(352,666),(320,610),(377,582),(335,559),(307,531),
      (334,472),(401,444),(437,408),(480,431),(457,468),(540,446),(568,391),
      (515,368),(571,337),(636,246),(628,310),(693,381),(798,362),(838,252),
      (770,264),(801,184),(741,171),(708,206),(690,123),(628,162),(580,93),
      (526,45),(463,70),(424,144),(470,179),(524,154),(494,216),(460,255),
      (446,333),(419,268),(387,202),(391,103),(329,45),(297,94),(234,38),(224,103)])
# Lake Lock, Vesper desert, Great Forest estuaries.
poly(rough([(426,293),(461,284),(495,310),(466,351),(419,370),(402,344),(426,293)]),ocean,ink)
poly(rough([(627,307),(693,276),(735,231),(766,264),(790,296),(760,333),(688,368),(627,307)]),'#dcb576')
for a in [[(96,157),(131,166),(162,215),(204,222),(221,247)],
          [(366,451),(317,440),(291,385),(232,374),(172,319)],
          [(371,447),(351,411),(380,378),(372,333)],
          [(316,533),(283,551),(240,526),(242,448)],
          [(591,288),(636,201),(658,163)],[(740,364),(717,318),(756,253)]]:
    path=rough(a)
    line(path,'#4a6355',4)
    line(path,'#76bfbe',2.4)

# Skara Brae, the Valorian Isles, Verity,
# the central sea and the southern chain.
for ring in [
    [(44,435),(89,485),(134,513),(100,549),(55,518)],
    [(31,781),(81,776),(102,819),(142,875),(94,925),(39,909),(17,857)],
    [(122,774),(164,762),(185,785),(185,849),(129,841),(148,818)],
    [(137,737),(168,713),(175,746)],
    [(83,720),(98,734),(59,765),(38,753)],
    [(350,506),(378,502),(361,530)],[(376,673),(400,709),(376,726)],
    [(354,819),(394,818),(405,862),(368,854)],
    [(411,876),(452,837),(532,862),(491,893),(464,924),(408,901)],
    [(551,864),(607,866),(584,910),(545,901)],
    [(624,863),(712,821),(763,853),(781,915),(733,927),(661,914)],
    [(564,784),(585,765),(620,784),(591,811)],
    [(808,799),(886,691),(886,765),(927,747),(945,671),(972,712),(967,827),
     (929,908),(871,945),(814,882),(900,893),(934,837),(904,812),(887,854),(837,853)],
    [(648,683),(723,577),(731,603),(706,668),(750,768),(699,723),(661,716)],
    [(419,666),(457,582),(532,546),(594,587),(577,632),(528,619),(553,686),(474,654)],
    [(592,643),(620,655),(581,692)],
    [(874,433),(918,467),(964,441),(965,544),(911,602),(865,556),(846,476)],
    [(930,604),(969,592),(968,633)],
    [(854,263),(872,241),(920,308),(905,355),(864,402),(836,361),(864,327)],
]:
    land(ring)
for x,y in [(786,392),(808,381),(780,232),(308,848),(332,863),(617,846),
            (880,632),(936,567),(169,676),(155,690),(199,660),(338,842),
            (708,802),(537,826),(631,632),(766,744),(593,728)]:
    oval(x,y,rand(4,9),'#d0b85d',rand(4,9),ink)

def wood(x,y,rx,ry,n):
    trees=[]
    for _ in range(n):
        a=rand(0,2*pi)
        r=rand(0,1)**.5
        trees.append((x+rx*r*cos(a),y+ry*r*sin(a)))
    for a,b in sorted(trees,key=lambda t:t[1]):
        w=rand(3,8)
        line([(a,b),(a,b+1.52*w)],ink,1.6)
        oval(a,b,w,rng.choice(['#4a7644','#5c844b','#718e4a']),w*1.11,'#35422e')
        oval(a-.29*w,b-.36*w,w*.42,'#a4b467')
for area in [(224,171,77,86,160),(288,174,54,53,95),(83,242,41,46,62),
             (326,216,45,55,65),(276,498,31,21,28),(313,593,36,24,44),
             (609,212,29,51,50),(656,194,25,49,50),(524,311,38,32,51),
             (905,508,34,39,31),(520,595,39,20,21),(691,680,19,33,16),
             (476,116,36,26,20),(320,113,17,22,24),(68,120,24,17,12)]:
    wood(*area)

def peaks(ridge):
    for x,y in sorted(rough(ridge,.09)[::3],key=lambda p:p[1]):
        w,h=rand(15,28),rand(23,45)
        poly([(x-w,y),(x,y-h),(x+w,y)],'#a38658',ink)
        poly([(x-w+2,y-1),(x,y-h+2),(x-2,y-h*.4),(x+3,y-1)],'#d6b77b')
        for k in range(3,10,2):
            a=k*.1
            line([(x+2+a*w*.65,y-h*(1-a)),(x+w*.82*a,y-2)],'#514333',1.1)
        poly([(x-w*.36,y-h*.64),(x,y-h+1),(x+w*.33,y-h*.65),(x,y-h*.73),(x-4,y-h*.59)],'#fae8be')
for ridge in [
    [(49,137),(105,149),(131,172)],[(204,318),(264,321),(302,263),(335,331),(375,362)],
    [(272,324),(192,347),(161,395),(195,418),(240,388)],
    [(199,414),(188,484),(232,533),(239,615),(272,664)],
    [(342,88),(376,171),(345,204),(396,261)],[(466,106),(541,101),(581,165),(507,267),(501,350)],
    [(566,313),(594,262)],[(462,620),(510,589),(571,607)],
    [(872,285),(880,347)],[(844,832),(872,777),(916,827),(944,747)],
    [(656,892),(710,859),(747,884)],[(55,849),(109,897)]]:
    peaks(ridge)

def town(x,y,name,dx,dy,capital=False):
    oval(x,y+3,14,'#453a24',4)
    for i in [-1,0,1]:
        x0=x+9*i
        h=(23 if capital else 17)-abs(i)*6
        poly([(x0-4,y+2),(x0-4,y-h),(x0+4,y-h),(x0+4,y+2)],cream,ink)
        poly([(x0-6,y-h),(x0,y-h-8),(x0+6,y-h)],'#ac3125',ink)
        line([(x0,y-h+4),(x0,y-h+9)],ink,2.5)
    label(x+dx,y+dy,name,24 if capital else 21)
# Compare the position of each town to the median starting position of its
# residents in the local world. Allow room for the labels on small islands.
for town_data in [(170,161,'Yew',0,17),(546,165,'Minoc',0,20),(701,359,'Vesper',-4,18),
                  (305,428,'Britain',0,20,True),(511,417,'Cove',7,19),
                  (278,563,'Paws',-5,19),(336,721,'Trinsic',-11,17),
                  (97,518,'Skara Brae',3,17),(148,830,'Jhelom',-20,22),
                  (517,615,"Buccaneer’s Den",1,26),(723,716,'New Magincia',0,21),
                  (891,507,'Moonglow',-3,22),(690,907,'Terfin',0,22),
                  (474,893,'Serpent’s Hold',-9,23)]:
    town(*town_data)
label(538,492,'Britannia',64,cream,'#273632',3,True)
line([(418,529),(525,529),(538,535),(551,529),(659,529)],cream,2)
for j in [-1,1]:
    for k in range(3):
        oval(538+j*(127+k*8),529,3-k*.68,cream)
# Print an eight-point wind rose, a latitude scale and a double woven hem.
x,y=870,111
for radius,c in [(59,ink),(56,cream),(50,'#a86339'),(46,'#e2c581'),(41,'#327685')]:
    oval(x,y,radius,c)
for i in range(32):
    a=pi*i/16
    def point(r,t=0):
        return (x+r*cos(a+t),y+r*sin(a+t))
    line([point(44),point(53)],ink,1.2)
    if i%4==0:
        tip=point(67 if i%8==0 else 46)
        for side,c in [(-1,cream),(1,'#84382a')]:
            poly([(x,y),point(15,side*pi/4),tip],c,ink)
oval(x,y,7,'#fccd65',outline=ink)
for j,c in enumerate('NESW'):
    a=pi*(j-1)*.5
    label(x+82*cos(a),y+82*sin(a),c,23)
for k,c,w in [(-17,'#493626',26),(-17,'#d4af68',20),(-13,'#664521',2),(-3,'#eac675',4),(1,ink,2)]:
    line([(k,k),(1000-k,k),(1000-k,1000-k),(k,1000-k),(k,k)],c,w)
for i in range(32):
    a,b=1000*i/32,1000*(i+1)/32
    for y in (-16,1016):
        c='#583422' if i%2 else cream
        line([(a,y),(b,y)],c,8)
        line([(y,a),(y,b)],c,8)
for x in (-11,1011):
    for y in (-11,1011):
        oval(x,y,16,cream,outline=ink)
        oval(x,y,10,'#883829',outline=ink)
        oval(x,y,4,cream)
art = Path(__file__).resolve().parents[3]/'.hd-work'/'intro'/'art'
paper.save(art/'britannia.png')

