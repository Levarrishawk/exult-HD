"""Sanctum stage, court costumes, walk, kneel, scroll handoff and revelation."""
from mesh import *
from cues import t as cue
# material slots
OAK,BRASS,SILK,WOOL,STEEL,BOOT,HAIR,PAPER,GLOVE,WAX,HEM,CAPE,STONE=range(13)

def costume(g,i,guard):
    g.id=i
    g.lathe([(.77,.15,.13),(.81,.22,.16),(1.1,.169,.135),(1.38,.252,.17),
             (1.465,.274,.132),(1.50,.18,.11),(1.535,.111,.106)],SILK if not guard else WOOL,n=52,folds=14,depth=.028)
    g.lathe([(1.48,.115),(1.55,.099),(1.58,.094)],BOOT)
    g.lathe([(1.04,.183,.146),(1.14,.19,.155)],BOOT)
    for y in [1.04,1.14]:
        g.lathe([(y-.006,.19,.155),(y,.195,.159),(y+.006,.19,.155)],BRASS)
    if not guard:
        # Heavy folded train and gold-edged shoulder mantle.
        g.lathe([(.014,.415,.485),(.065,.372,.417),(.32,.315,.305),(.61,.265,.229),
                 (.84,.233,.188),(1.07,.17,.14)],SILK,n=120,folds=16,depth=.066)
        g.lathe([(.039,.402,.459),(.063,.386,.441)],HEM,n=120,folds=16,depth=.066)
        g.lathe([(1.29,.323,.204),(1.362,.333,.202),(1.46,.292,.184),
                 (1.513,.158,.138),(1.548,.121,.11)],CAPE,n=96,folds=19,depth=.039)
        for y in [1.3,1.322]:
            g.lathe([(y,.331,.21),(y+.008,.334,.211)],HEM,n=96,folds=19,depth=.039)
        for k in range(15):
            a=(k+1)*pi/16
            g.ball((.301*cos(a),1.412-.064*sin(a),.21*sin(a)),(.013,)*3,BRASS,n=8)
        g.ball((0,1.34,.228),(.048,.075,.018),BRASS)
        g.ball((0,1.344,.241),(.031,.047,.017),WAX)
    else:
        g.lathe([(.714,.266,.212),(.75,.264,.218),(.98,.212,.166),(1.054,.185,.151)],WOOL,n=52,folds=16,depth=.035)
        g.lathe([(.737,.268,.217),(.756,.267,.219)],HEM,n=52,folds=16,depth=.035)
        g.id=23
        g.tube((.185,1.09,.04),(.29,.23,.344),.037,BOOT)
        g.tube((.17,1.246,-.042),(.198,1.035,.045),.023,BRASS)
        g.tube((.175,1.164,.133),(.19,1.057,-.095),.019,BRASS)
        g.id=i
        # Cross belt.
        for s in [-1,1]:
            g.grid([[[.188-.415*u+v,1.11+.38*u,s*(.157+.029*sin(pi*u))] for v in [-.034,.034]]
                    for u in np.linspace(0,1,18)],BOOT,wrap=False)
    g.id=i+1
    if guard:
        g.lathe([(-.119,.108,.119),(-.065,.129,.146),(.016,.134,.147),(.102,.123,.13),(.162,.081,.095),(.18,.002,.002)],STEEL,n=40)
        for y in [-.067,.037]:
            g.lathe([(y,.14,.157),(y+.015,.14,.157)],BRASS,n=40)
        g.lathe([(-.144,.132,.141),(-.1,.133,.151),(-.061,.121,.132)],STEEL)
        g.ball((0,.17,.01),(.029,.038,.034),BRASS)
        for k in range(8):
            g.ball((.008*sin(k*3),.206+.046*sin(.57*k),.02+k*.017),(.024,.048,.05),WOOL,n=10)
        g.box((0,-.002,-.146),(.145,.028,.029),BOOT)
    else:
        g.ball((0,0,0),(.116,.146,.119),GLOVE)
        g.ball((0,.027,.012),(.137,.114,.135),HAIR,n=32)
        for k in range(23):
            a=k*2*pi/23
            g.ball((.098*cos(a),.041 if sin(a)<-.38 else -.015,.086*sin(a)+.024),
                   (.035,.097+.048*sin(a+1.3)**2,.045),HAIR,n=12)
        g.lathe([(.013,.14),(.036,.144),(.112,.139),(.124,.139)],BRASS,n=126,loft=.062)
        for a in np.arange(0,2*pi,.4):
            g.ball((.143*cos(a),.064,.143*sin(a)),(.015,.02,.015),WAX,n=10)
    for side in [-1,1]:
        j=i+(2 if side<0 else 4)
        g.id=j
        g.lathe([(0,.085),(.15,.105),(.5,.097),(.98,.076),(1,.058)],WOOL if guard else SILK,n=28,folds=9,depth=.057)
        g.ball((0,.1,0),(.119,.32,.113),STEEL if guard else SILK)
        if guard:g.lathe([(.28,.119),(.327,.112)],BRASS)
        g.id=j+1
        g.lathe([(0,.067),(.13,.085),(.46,.078),(.84,.05),(1,.046)],BOOT if guard else SILK)
        for h in [.15,.235,.8]:
            g.lathe([(h,.088-.027*h),(h+.036,.088-.027*h)],BRASS if guard else HEM)
        g.ball((0,1.,0),(.058,.198,.054),GLOVE)
        for k in range(4):
            g.ball((.023*k-.035,1.157,.006),(.014,.157-.012*abs(k-1),.028),GLOVE,n=10)
        g.ball((side*.048,1.013,-.029),(.02,.185,.025),GLOVE)
        if guard:
            g.id=i+(6 if side<0 else 8)
            g.lathe([(0,.094),(.42,.108),(.97,.076),(1,.063)],BOOT)
            g.id+=1
            g.lathe([(0,.079),(.13,.089),(.67,.059),(1,.058)],BOOT)
            g.lathe([(.06,.093),(.146,.093)],STEEL)
            g.id=i+(10 if side<0 else 11)
            g.ball((0,.074,-.054),(.084,.081,.167),BOOT)
            g.box((0,.022,-.049),(.137,.04,.263),BOOT)
def build():
    g=Mesh()
    g.box((0,.395,0),(2.66,.79,1.28),OAK)
    for y,w,h,mat in [(.057,2.94,.113,OAK),(.122,2.86,.028,BRASS),(.778,2.79,.038,BRASS),
                      (.823,3.1,.087,OAK),(.885,3.15,.041,BRASS),(.926,3.14,.056,OAK)]:
        g.box((0,y,0),(w,h,w*.53),mat)
    for s in [-1,1]:
        for j in range(2):
            g.box((s*(1.174+j*.079),.439,.654),(.031,.56,.037),BRASS)
        for y in [.177,.701]:
            g.box((0,y,.646),(2.34,.012,.018),BRASS)
        for k in range(1,6):
            x=s*.195*k
            g.box((x,.44,.658),(.06,.06,.022),BRASS,T(x,.44,0)@Z(.785)@T(-x,-.44,0))
        for j in range(24):
            a=j*pi/12
            g.ball((.153*cos(a),.442+.151*sin(a),.674),(.012,)*3,BRASS,n=8)
    g.ball((0,.44,.657),(.084,.084,.027),BRASS)
    g.ball((0,.44,.678),(.057,.057,.017),WAX)
    for i in range(2):
        g.box((0,.959,.416+.025*i),(2.55,.008,.007),BRASS)
    costume(g,1,False)
    costume(g,7,True)
    # Enchanted scroll and second, smaller map, both held by the emissary.
    for i in [19,20]:
        g.id=i
        g.tube((-.26,0,0),(.26,0,0),.051,PAPER,n=24)
        for side in [-1,1]:
            g.tube((.258*side,0,0),(.288*side,0,0),.069,BRASS,n=24)
            g.ball((.288*side,0,0),(.024,.043,.043),BRASS)
        if i==20:g.tube((-.025,0,0),(.025,0,0),.056,WAX)
    g.id=21
    g.lathe([(0,.01),(.01,.047),(.378,.047),(.388,.01)],PAPER,n=28)
    g.lathe([(.166,.05),(.2,.05)],WAX,n=24)
    g.id=22
    g.box((0,.0,.0),(.52,.007,1.),PAPER)
    return g

def stage(t):
    M=[I]*24
    u=t-cue['walk']
    walk=smooth(0.,.42,u)*smooth(4.48,4.,u)
    stride=min(1,max(0,(u-.16)/4.1))
    step=stride*8*pi
    kneel=bump(u,4.21,5.23,11.4,12.49)
    present=bump(u,4.52,5.68,13.01,14.64)
    recoil=smooth(35.61,36.71,t)
    cast=bump(t,34.16,35.06,35.3,35.98)
    offer=smooth(32.39,33.68,t)
    gx=1.83+5.62*(1-stride)+.32*recoil-.258*offer
    gz=1.004+2.2*(1-stride)+.65*recoil
    bob=.036*walk*abs(sin(step))
    x=-1.19-.24*recoil; z=1.094+.49*recoil
    for who in [1,7]:
        guard=who==7
        if guard:
            yaw=-1.19+.398*smooth(3.7,4.5,u)+.185*recoil
            body=T(gx,bob-.404*kneel,gz)@R(yaw)
            lean=.153*kneel+.164*bump(t,32.3,33.52,34,34.64)
        else:
            body=T(x,0,z)@R(.29+.52*smooth(22.83,24.28,t)-.23*recoil)
            lean=.046*cast
        M[who]=body@T(0,.88,0)@X(-lean)@T(0,-.88,0)
        nod=.02*cos(t*2.95)+(.095*kneel-.18*recoil if guard else .118*bump(t,31.64,31.86,31.9,32.11)-.2*recoil)
        M[who+1]=M[who]@T(0,1.662,-.031)@R((-.28 if guard else .41)*bump(t,22,24,33.47,34.14))@X(-nod)
        for s in [-1,1]:
            if guard:
                foot=body[:3,3]*0
                k=step+(pi if s<0 else 0)
                dz=.338*cos(k)*walk+(.39 if s>0 else -.22)*kneel
                foot=T(gx,0,gz)@R(yaw)@T(s*.117,.157*max(sin(k),0.)*walk,dz)
                hip=body@T(s*.113,.914,0)
                a=hip[:3,3]; b=foot[:3,3]+[0,.113,0]
                v=b-a; length=np.linalg.norm(v)
                mid=(a+b)*.5+normalize(np.cross([cos(yaw),0,sin(yaw)],v))*np.sqrt(max(.0,.425**2-(length*.5)**2))
                if s>0:mid=mid*(1.-kneel)+kneel*(body@T(.134,.51,-.38))[:3,3]
                j=13 if s<0 else 15
                M[j]=bone(a,mid); M[j+1]=bone(mid,b)
                M[17 if s<0 else 18]=foot
            shoulder=M[who]@T(.257*s,1.417,0)
            a=shoulder[:3,3]
            j=who+(2 if s<0 else 4)
            if guard:
                b=(M[who]@T(.251*s, .868+present*.414, -.21-.29*present+.24*s*cos(step)*walk))[:3,3]
                if s<0:
                    place=bump(t,32.75,33.68,33.83,34.59)
                    b=b*(1.-place)+np.array([1.02,1.089,.437])*place
            else:
                b=(M[who]@T(s*.311,.817,-.222))[:3,3]
                motion=cast if s>0 else 0.
                b=b*(1.-motion)+np.array([-.432,1.298,.547])*motion
            v=b-a
            perp=normalize(np.cross([cos(.36),0,sin(.36)],v))
            elbow=(a+b)*.5+(M[who][:3,:3]@np.array([s*.329,-.84,.271]))*np.sqrt(max(0.,.34**2-np.dot(v,v)*.25))
            M[j]=bone(a,elbow);M[j+1]=bone(elbow,b)
            if guard and s<0: hand=b
    M[23]=M[7]@T(.19,1.09,0)@X(-.73*kneel)@T(-.19,-1.09,0)
    amt=smooth(33.02,33.771,t)
    origin=(1-amt)*(hand+[-.09,.0,-.05])+amt*np.array([.803,1.024,.313])
    move=smooth(34.48,35.59,t)
    rise=smooth(35.05,36.31,t)
    p=origin*(1-move)+move*np.array([.09,1.038,.029])
    tilt=-.4+.32*move
    p[1]+=.33*rise
    M[19]=T(*p)@R(tilt)@X(-1.37*rise)@T(0,0,.33*rise)
    M[20]=T(*p)@R(tilt)@X(-1.37*rise)@T(0,0,-.33*rise)
    M[22]=T(*p)@R(tilt)@X(-1.37*rise)@S(1,1,max(.001,.66*rise))
    M[21]=T(*(origin+np.array([.33,-.008,-.19])))@R(-.78)@X(pi/2)
    if t<cue['scroll']:
        k=smooth(17.6,33.9,t)
        eye=(2.3-3.9*k,3.41-1.68*k,13.9-6.23*k)
        look=(.38+.45*sin(k*pi),3.0-1.43*k,0.)
    elif t<cue['message']:
        k=smooth(34.1,38.4,t)
        eye=(-.74+.5*k,2.07-.57*k,4.98-1.16*k)
        look=(.11,1.245+.76*k,.03)
    else:
        k=smooth(38.4,55,t)
        eye=(1.05-2.3*k,1.77-.4*k,7.22-2.74*k+.47*smooth(55.,58.9,t))
        look=(.0,2.36+.15*k,.0)
    return M,view(eye,look,1.19), (x,z,gx,gz)

