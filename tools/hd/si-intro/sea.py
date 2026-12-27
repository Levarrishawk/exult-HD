"""Two spiral monuments, a rigged sailing ship, and three cameras on its course."""
from mesh import *
from cues import t as cue
TIMBER,GOLD,SNAKE,ROCK,CANVAS,ROPE,BANNER,ICE=13,14,15,16,17,18,19,20

def voyage():
    g=Mesh()
    for side in [-1,1]:
        base=T(12.8*side,0,0)
        g.lathe([(-1,4.9),(.37,4.85),(.74,4.12),(32.2,4.12),(32.46,3.96),(32.7,.003)],ROCK,base,80)
        g.lathe([(.4,4.97),(.86,4.96),(.97,4.71)],ROCK,base,88)
        for y in [.88,31.17,31.78]:
            g.lathe([(y,4.173),(y+.156,4.262),(y+.29,4.181)],ROCK,base,94)
        t=np.linspace(0.,1.,408)[:,None]
        a=side*(t*2*pi*3.76+1.7)
        b=np.linspace(.0,2*pi,65)[None,:]
        rad=1.94*(.7+.3*np.minimum(1,(1.-t)*54))
        h=-.46+32.*t+np.sin(b)*rad
        r=4.15+np.cos(b)*rad
        g.grid(np.stack((r*np.cos(a),h,r*np.sin(a)),axis=-1),SNAKE,base)
        g.lathe([(32.326,4.048),(32.48,4.064),(32.76,2.93),(32.88,.002)],ICE,base,72,10,.021)
    g.id=1
    # The hull is lofted between curved stations, its bow on the negative Z axis.
    s=np.linspace(-1,1,53)
    def beam(x):return 1.492*(.99-.25*x*x-.41*x**4+.26*x)
    def keel(x):return 1.29+.49*x*x+.113*x
    for side in [-1,1]:
        g.grid([[[side*beam(x)*u,keel(x)+y,x*5.17+(1.-u)*.5] for x in s]
                for y,u in [(-2.21,.02),(-1.56,.67),(-1.09,.92),(-.58,1.),(.0,1.)]],TIMBER,wrap=False)
        for y in [-.57,-.14,.26]:
            g.grid([[[side*beam(x)*1.016,keel(x)+y+d,x*5.17] for x in s] for d in [0,.082]],GOLD,wrap=False)
        for x in s[::4]:
            g.tube((beam(x)*side,keel(x),5.17*x),(beam(x)*side,keel(x)+.35,5.17*x),.04,TIMBER)
    g.grid([[[u*beam(x),keel(x),5.17*x] for x in s] for u in [-1,1]],TIMBER,wrap=False)
    g.box((0,1.,5.12),(1.76,1.695,.11),TIMBER)
    g.box((0,1.937,3.81),(1.96,.72,2.28),TIMBER)
    g.box((0,2.35,3.81),(2.04,.12,2.35),GOLD)
    for x in [-.71,-.24,.24,.71]:g.box((x,1.981,4.99),(.269,.25,.047),GOLD)
    g.tube((0,1.24,-3.),(0,3.,-7.1),.103,TIMBER)
    g.tube((0,1.,-.6),(0,11.8,-.6),.139,TIMBER)
    g.tube((0,1.,3.05),(0,8.5,3.05),.083,TIMBER)
    for h in [2.785,7.375,11.247]:
        g.tube((0,h,-.6),(0,h+.16,-.6),.165,GOLD)
    for z,y,wide,tall,rake in [(-.58,7.02,3.66,4.16,-.47),(-.58,10.68,2.35,3.23,-.46),
                              (3.05,7.98,1.89,3.75,-.7)]:
        g.tube((-wide,y,z-rake),(wide,y,z+rake),.081,TIMBER)
        a,b=np.meshgrid(np.linspace(-1,1,51),np.linspace(0,1,37))
        g.grid(np.stack((a*wide*(.88-.072*b),y-tall*b+.19*b*(1.-a*a),
                         z+rake*a-.29*b-1.04*np.sin(pi*b)*(1.-.29*a*a)),axis=-1),CANVAS,wrap=False)
        for side in [-1,1]:
            g.tube((0,y+1.,z),(wide*.96*side,y,z+rake*side),.016,ROPE)
            g.tube((wide*.96*side,y,z+rake*side),(side*1.12,1.74,2.55),.014,ROPE)
    for side in [-1,1]:
        for z in [-.71,-.24,.2,.67,1.14]:
            g.tube((1.44*side,1.45,z),(0.,8.5,-.6),.026,ROPE)
        for k in range(1,16):
            x=k/17.
            g.tube((side*1.44*(1-x),1.45+7.05*x,-.71+.11*x),
                   (side*1.44*(1-x),1.45+7.05*x,1.14-1.74*x),.012,ROPE)
    for y,z in [(11.6,-.6),(8.34,3.05)]:
        g.tube((0,2.97,-7.1),(0,y,z),.018,ROPE)
        g.grid([[[.14*sin(8*a),y-.54*j*(1.-a),z-2.46*a] for a in np.linspace(0,1,30)] for j in [0.,1.]],BANNER,wrap=False)
    g.tube((0,11.44,-.6),(0,8.17,3.05),.022,ROPE)
    g.tube((0,2.03,5.1),(0,8.17,3.05),.022,ROPE)
    return g

def travel(t):
    q=t-cue['sea']
    z=134.7-q*6.83
    lane=lambda a:14.*(sin(a*.040-.69)+sin(.69))-.192*a
    x=lane(z)
    yaw=atan2(lane(z-.1)-x,.1)
    ship=T(x,.091*sin(q*3.71),z)@R(yaw)@X(.025*cos(q*2.38))@Z(.052*cos(q*1.95))
    if t<cue['pillars']:
        k=q/(cue['pillars']-cue['sea'])
        eye=(x+25.-11.*k,7.6-2.23*k,z+28.9)
        look=(x-4.+13.*k,5.68+1.27*k,z-23.)
        lens=1.23
    elif t<cue['overhead']:
        k=(t-cue['pillars'])/(cue['overhead']-cue['pillars'])
        eye=(3.15-6.*k,18.6-9.*k,-22.+5.*k)
        look=(0,4.7,z-3.)
        lens=1.05
    else:
        k=(t-cue['overhead'])/(cue['title']-cue['overhead'])
        eye=(-14.+8.6*k,44.-8.*k,-14.+1.*k)
        look=(.47*x,0,15.-14.*k)
        lens=1.18
    return [I,ship],view(eye,look,lens),(x,z,yaw,0.)

