"""Victorian Std lettering with a hand-drawn, straight-sided Roman VII."""
from functools import lru_cache
from pathlib import Path
from PIL import ImageFont
import numpy as np

@lru_cache(maxsize=12)
def face(size):
    for folder in [Path.home()/'AppData/Local/Microsoft/Windows/Fonts',Path('C:/Windows/Fonts')]:
        for file in folder.glob('*Victorian*'):
            if file.suffix.lower() in ['.otf','.ttf']:
                font=ImageFont.truetype(str(file),round(3*size))
                if font.getname()[0]=='Victorian Std':
                    return font
    raise FileNotFoundError('Install Victorian Std Regular to render the Guardian edition')


def numeral(draw,x,base,height):
    # The glyphs use a shared cap and foot. Broad straight strokes keep
    # the V legible at the size of the CRT within the desk shot.
    def paint(*parts):
        poly=[]
        for piece in parts:
            if len(piece)==2:
                poly.append(piece)
            else:
                a=np.array(poly[-1])
                b,c,d=np.reshape(piece,(3,2))
                for t in np.linspace(.025,1,40):
                    u=1-t
                    poly.append(tuple(u**3*a+3*u*u*t*b+3*u*t*t*c+t**3*d))
        draw.polygon([(round(3*(x+.92*a*height)),round(3*(base+(b-1)*height))) for a,b in poly],fill=255)
    # V, with a broad descending stem and narrower return.
    paint((.265,.082),(.565,.106),(.832,.871),(.872,.957),(.593,.928))
    paint((.735,.877),(.954,.13),(1.127,.142),(.872,.973),(.698,.942))
    # Two pillars with flared terminals.
    for a in (1.133,1.508):
        paint((a-.046,.155),(a+.301,.148),(a+.253,.213,a+.246,.243,a+.246,.318),
              (a+.246,.794),(a+.246,.866,a+.278,.903,a+.302,.935),
              (a-.041,.933),(a+.009,.885,a+.017,.851,a+.017,.789),
              (a+.017,.304),(a+.017,.226,a-.001,.211,a-.046,.155))
    # Shallow opposing swashes echo the ascenders on the word beside it.
    paint((0,.209),(.032,.001,.238,-.048,.54,-.010),
          (.795,.024,.959,.056,1.239,.056),
          (1.523,.056,1.91,.088,2.137,-.04),
          (2.067,.182,1.927,.214,1.736,.207),(1.133,.191),
          (.711,.18,.281,-.021,0,.209))
    paint((.0,1.077),(.072,.863,.302,.793,.599,.829),
          (.759,.849,.865,.878,.972,.893),(1.05,1.02),
          (.626,.966,.298,.891,0.,1.077))
    paint((.917,.880),(1.354,.918,1.83,.997,2.132,.781),
          (2.028,1.085,1.714,1.118,1.019,1.018),(.917,.880))


def typeset(draw,which,width):
    def line(label,size,baseline,tracking,limit=1650):
        while True:
            font=face(size)
            lengths=[font.getlength(c)/3+tracking for c in label]
            extent=sum(lengths)-tracking
            if extent<=limit: break
            size-=1
        x=(width-extent)*.5
        for c,advance in zip(label,lengths):
            draw.text((round(3*x),3*baseline),c,font=font,anchor='ls',fill=255)
            x+=advance
    if which=='credit':
        line('Lord British',162,523,4.4)
        line('Presents',71,649,6)
    elif which in ('title','grove','closing'):
        font=face(303)
        text='Ultima'
        h=201
        gap=23
        extent=font.getlength(text)/3
        left=(width-extent-gap-.92*2.137*h)/2
        base={'title':313,'grove':362,'closing':523}[which]
        draw.text((round(3*left),3*base),text,font=font,anchor='ls',fill=255)
        numeral(draw,left+extent+gap,base,h)
        if which=='title':
            line('The Black Gate',95,466,4.1)
        elif which=='closing':
            line('The Black Gate',107,672,4.1)
            line('HD Remaster',66,768,5.8)
    else:
        line(which,77,953,1.)

