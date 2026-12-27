"""Original SI FLI cadences at the chapter boundaries, in milliseconds."""
from pathlib import Path

code=Path(__file__).resolve().parent
root=code.parents[2]
work=root/'.hd-work/si-intro'
cap=work/'capture'
out=work/'output'
for path in (cap,out,work/'build',work/'proof'):
    path.mkdir(exist_ok=True,parents=True)
# Read the speeds in the retail IFF, independent of the Exult extended FLCs.
import struct
source=Path('C:/Program Files/GOG Galaxy/Games/Ultima 7 - Serpent Isle/static/INTRO.DAT')
def timing():
    data=source.read_bytes()
    assert data[:4]==b'FORM'
    at=12
    speeds=[]
    for count in [1,3,81,61,40,61,61,61,1]:
        tag,size=struct.unpack_from('>4sI',data,at)
        magic,n,w,h,depth,flags,speed=struct.unpack_from('<7H',data,at+20)
        assert tag==b'FLIC' and n==count and magic==0xaf11
        speeds.append(10*speed)
        at+=8+size+size%2
    logo,castle,hall,roll,vision,near,mid,far,title=speeds
    keep=40*logo+3000
    room=keep+(20+50+10+75)*75+20*castle
    walk=room+20*hall
    liege=walk+37*hall
    report=walk+55*hall
    route=report+18*hall+2200
    answer=route+2900+500
    scroll=answer+6*hall+2000
    back=scroll+20*(roll+20)
    message=scroll+61*(roll+20)
    sea=message+340*vision
    fear=sea+20*near
    pillars=fear+61*(near+30)
    overhead=pillars+61*(mid+30)
    logo2=overhead+61*(far+30)
    end=logo2+41*title+3000
    return dict(start=0,keep=keep,storm=keep+75*75,room=room,walk=walk,liege=liege,
                report=report,route=route,answer=answer,scroll=scroll,back=back,
                message=message,sea=sea,fear=fear,pillars=pillars,overhead=overhead,title=logo2,end=end)
ms=timing()
t={k:m*.001 for k,m in ms.items()}
rate,fps=48000,60
frames=round(t['end']*fps)
if __name__=='__main__':print(ms,frames)

