"""Original layout, metallic material masks and timed English dialogue."""
from cues import *
import lettering
from PIL import Image,ImageDraw,ImageFont
import numpy as np
from mesh import smooth
W,H=1920,1080
subtitles=[
(6.46,10.25,["Lord British’s Castle"]),
(11.,16.68,["Eighteen months after the destruction of the Black Gate", "and the dismantling of The Fellowship"]),
(22.71,23.92,["My liege."]),
(24.34,28.10,["All we found among Batlin’s belongings","was this enchanted scroll..."]),
(28.11,31.57,["and a map showing the way to a place called","the Serpent Isle."]),
(31.59,33.97,["Indeed. Put it on the table."]),
(35.5,37.19,["Stand back!"]),
(38.45,39.84,["Batlin!"]),
(39.92,42.74,["In the unlikely event that the Avatar stops me"]),
(42.75,45.11,["from coming through the Black Gate,"]),
(45.31,48.52,["I command you to follow the unwitting female human"]),
(48.53,51.04,["Gwenno to the Serpent Isle."]),
(51.19,55.86,["There I shall outline my plan to destroy Britannia!"]),
(60.58,62.42,["’Tis my worst fear!"]),
(62.58,66.46,["I must send the Avatar through the pillars","to the Serpent Isle!"])]
def subtitle(now):
    if now<5:return -2,min(smooth(0,1,now),smooth(5,4,now))
    if now>=t['title']:return -3,min(smooth(t['title'],t['title']+1,now),smooth(t['end'],t['end']-1,now))
    for i,(a,b,s) in enumerate(subtitles):
        if a<=now<b:
            d=.38 if i<2 else .094
            return i,smooth(a,a+d,now)*smooth(b,b-d,now)
    return -1,0.
def make(i):
    layer=Image.new('L',(W*3,H*3))
    draw=ImageDraw.Draw(layer)
    def font(f,size):
        return ImageFont.truetype('C:/Windows/Fonts/'+f+'.TTF',round(3*size))
    if i==-2:
        # A shallow rising signature and an arcing underline.
        f=font('VLADIMIR',272)
        label='Lord British'
        o=(W*3-f.getlength(label))*.5
        for k,c in enumerate(label):
            x=o+f.getlength(label[:k])
            draw.text((round(x),round(3*468-(x-3*960)*.10)),c,font=f,fill=255,anchor='ls')
        for u in np.linspace(0,1,2700):
            x=298+1332*u
            y=625.-237.*u+63.*u*u-25.*np.sin(3.*u)
            r=1.+5.4*np.sin(np.pi*u)**.48
            draw.ellipse((3*(x-r),3*(y-r),3*(x+r),3*(y+r)),fill=255)
        draw.text((3*1090,3*773),'Presents',font=font('BOD_BLAR',185),anchor='ms',fill=255)
    elif i==-3:
        h=234
        f=lettering.face(350)
        base=507
        extent=f.getlength('Ultima')/3
        left=(W-extent-27-.92*2.137*h)/2
        draw.text((round(3*left),3*base),'Ultima',font=f,anchor='ls',fill=255)
        lettering.numeral(draw,left+extent+27,base,h)
        for j,c in enumerate('PARTTWO'):
            draw.text(((377+176*j+110*(j>=4))*3,735*3),c,font=font('GOTHICB',91),anchor='ms',fill=255)
    elif i>=0:
        rows=subtitles[i][2]
        for j,line in enumerate(rows):
            size=80 if i==0 else (59 if i==1 else 54)
            f=font('GARABD',size)
            while f.getlength(line)>W*2.57:
                size-=1
                f=font('GARABD',size)
            y=(895 if i==0 else 974)-(len(rows)-1-j)*70
            draw.text((W*1.5,y*3),line,font=f,fill=255,anchor='ms')
    return layer.resize((W,H),Image.Resampling.LANCZOS).tobytes()

