"""Exult Black Gate victory sequence. Time is in seconds from score cue 1."""
from pathlib import Path
import sys, math, csv
import numpy as np
from PIL import Image, ImageDraw, ImageFont

here=Path(__file__).resolve().parent
work=here.parents[2]/'.hd-work/ending'
art=work/'art'
out=work/'output'
out.mkdir(exist_ok=True,parents=True)
sys.path.insert(0,str(here.parent/'intro'))
import lettering

W,H,FPS=1920,1080,60
RATE=48000
end=116.4
frames=round(FPS*end)
chapters=[(0,'The Black Gate'),(16.8,'The Guardian'),(30.941,'The sundering'),
          (36.4,'Britannia'),(46.4,'The final threat'),(76.4,'Aftermath'),
          (88.4,'Justice'),(98.4,'Batlin'),(108.4,'The Serpent Isle'),(end,'')]
messages={}
for line in (here.parents[2]/'data/exultmsg.txt').read_text(encoding='latin1').splitlines():
    if line.startswith('0x5'):
        n,_,s=line.partition(':')
        messages[int(n,16)]=s.rstrip()
def block(a,b):
    return ' '.join(' '.join(messages[i] for i in range(a,b+1)).split())

# Only the line wrapping changes. Each sentence of the threat appears when spoken.
lines=[
(27.07,30.94,'sub',[messages[0x515]]),
(30.96,36.33,'sub',[block(0x516,0x516)]),
(36.4,41.4,'card',[messages[0x517]]),
(41.4,46.4,'card',[messages[0x518]]),
(46.4,51.18,'sub',[messages[0x519]]),
(51.22,52.97,'sub',['Think again!']),
(53.0,56.28,'sub',['You are unable to leave Britannia,']),
(56.31,59.93,'sub',['whereas I am free to enter other worlds!']),
(61.79,66.97,'sub',[block(0x51d,0x51e)]),
(76.4,88.4,'story',['In the months following the climactic battle at',
    'The Black Gate, Britannia is set upon the long road',
    'to recovery from its various plights.', '',
    'Upon your return to Britain, Lord British decreed',
    'that The Fellowship be outlawed and all of',
    'the branches were soon destroyed.']),
(88.4,98.4,'story',['The frustration you feel at having been stranded',
    'in Britannia is somewhat alleviated by the satisfaction',
    'that you solved the gruesome murders committed',
    'by The Fellowship and even avenged the death',
    "of Spark's father."]),
(98.4,108.4,'story',['And although you are, at the moment, helpless to do',
    "anything about The Guardian's final threat,",
    'another thought nags at you...', '',
    'what became of Batlin, the fiend who got away?']),
(108.4,116.4,'last',['That is another story...', 'one that will take you to a place called', 'The Serpent Isle...'])]
for i,(a,b) in enumerate([(0x521,0x52b),(0x52c,0x534),(0x535,0x53c),(0x53d,0x541)]):
    assert ' '.join(' '.join(lines[9+i][3]).split())==block(a,b)
assert ' '.join(s for _,_,_,part in lines[4:9] for s in part)==block(0x519,0x520)

def ease(a,b,t):
    s=max(0,min(1,(t-a)/(b-a)))
    return s*s*(3-2*s)

def curve(t,keys):
    for (a,u),(b,v) in zip(keys,keys[1:]):
        if t<=b:
            return u+(v-u)*ease(a,b,t)
    return keys[-1][1]

def camera(t):
    # A long, slow move from just right of the aisle. Camera-target coordinates
    # share the monolith's units (y down). The last warning uses a reverse dolly.
    if t<41:
        d=curve(t,[(0,1018),(17.6,735),(20.4,680),(22,735),(24.3,638),(26,716),
                  (27.6,536),(29.98,431),(30.3,443),(31.66,954),(36.4,1072)])
        x=curve(t,[(0,325),(10,190),(19,-40),(22,-91),(25,85),(28,22),(30.2,0),(32,-60),(36.4,-79)])
        y=curve(t,[(0,64),(16,44),(22,6),(25,74),(29,3),(31,24),(36.4,49)])
        ax=curve(t,[(0,-18),(16,0),(21,-19),(24,9),(27,-3),(29,0),(36,14)])
        ay=curve(t,[(0,17),(17,-6),(23,-28),(26,-28),(28,-95),(30,-108),(31.56,2),(36.4,26)])
        impact=sum(s*math.exp(-max(0,t-a)*5) for a,s in [(17.97,3),(23.07,4),(26.68,5),(31.28,21)] if t>a)
        ax+=impact*math.cos(t*69.0)
        ay+=impact*math.sin(t*82.0)
    else:
        u=(t-45.4)/31.
        d=747+415*u
        x=69-127*u
        y=131-101*u
        ax=18-32*u
        ay=37-67*u
    return (x,y,d),((ax-x)/d,(ay-y)/d)

def cards(index):
    _,_,kind,rows=lines[index]
    mask=Image.new('L',(W*3,H*3))
    draw=ImageDraw.Draw(mask)
    def text(s,y,size,style='GARA.TTF'):
        ft=lettering.face(size) if style=='V' else ImageFont.truetype('C:/Windows/Fonts/'+style,3*size)
        while ft.getlength(s)>W*2.52:
            size-=1
            ft=lettering.face(size) if style=='V' else ImageFont.truetype('C:/Windows/Fonts/'+style,3*size)
        draw.text((W*1.5,round(3*y)),s,font=ft,anchor='ms',fill=255)
    if kind=='sub': text(rows[0],977,55,'GARABD.TTF')
    if kind=='card': text(rows[0],567,91,'V')
    if kind=='story':
        y=564-sum(39 if v else 22 for v in rows[1:])
        for s in rows:
            if s: text(s,y,63)
            y+=78 if s else 44
    if kind=='last':
        text(rows[0],399,65)
        text(rows[1],483,62)
        text(rows[2],694,132,'V')
    return mask.resize((W,H),Image.Resampling.LANCZOS).tobytes()

def cue(t):
    for n,(a,b,k,_) in enumerate(lines):
        if a<=t<b:
            fade=.115 if k=='sub' else .89
            return n, ease(a,a+fade,t)*ease(b,b-fade,t),['sub','card','story','last'].index(k)
    return -1,0,0

def metadata():
    with (work/'chapters.txt').open('w') as f:
        f.write(';FFMETADATA1\n')
        for (a,title),(b,_) in zip(chapters,chapters[1:]):
            f.write(f'[CHAPTER]\nTIMEBASE=1/1000\nSTART={round(a*1000)}\nEND={round(b*1000)}\ntitle={title}\n')
    with (out/'Cues.csv').open('w',newline='') as f:
        w=csv.writer(f)
        w.writerow(['In (s)','Out (s)','Frame','Type','Text'])
        for a,b,k,rows in lines:
            w.writerow([a,b,round(FPS*a),k,' '.join(rows)])

