"""Conform the two Exult stems and add non-musical hall, stone and surf effects."""
from sequence import *
from fracture import pieces
import wave

def mix():
    n=round(RATE*end)
    voice,music=[np.fromfile(work/'capture'/(name+'.pcm'),'<i2').astype('f4').reshape(-1,2)/32768
                 for name in ['voice','score']]
    assert voice.shape==music.shape==(n,2)
    def at(sec):return round(RATE*sec)
    def gain(a,points):
        q=np.array(points)
        a*=np.interp(np.arange(n)/RATE,q[:,0],q[:,1]).astype('f4')[:,None]
    for sec in [27.161,30.941,46.4,67]:
        assert abs(voice[at(sec):at(sec+2)]).max()>.11
    for sec in [1,16,31,50,70,89]:
        assert abs(music[at(sec):at(sec+3)]).max()>.003
    gain(music,[(0,5.1),(13,4.25),(24,3.8),(26.96,2.34),(32,2.45),(34,5.1),
                (45,4.7),(46.3,3.43),(70,3.8),(75.2,6.4),(91,6.4),(94,0)])
    gain(voice,[(0,1.),(40,1.),(45,1.29),(75,1.24),(76,0)])
    effects=np.zeros_like(voice)
    rng=np.random.default_rng(712)
    def noise(length,lo,hi):
        # Band-limit a stochastic pressure field. One block per event.
        m=round(RATE*length)
        f=np.fft.rfftfreq(m,1/RATE)
        band=1./(1+(f/hi)**6)/(1+(lo/(f+.1))**6)
        x=np.fft.irfft(band*np.fft.rfft(rng.standard_normal(m)),n=m)
        return (x/x.std()).astype('f4')
    def put(start,sample,pan,level):
        p=at(start)
        s=sample[:n-p]*level
        effects[p:p+len(s),0]+=s*(.5-.5*pan)**.5
        effects[p:p+len(s),1]+=s*(.5+.5*pan)**.5
    def burst(t,duration,lo,hi,amp,pan=0,attack=.003):
        x=np.arange(at(duration))/RATE
        samp=noise(duration,lo,hi)*np.exp(-5*x/duration)*np.minimum(1,x/attack)
        put(t,samp,pan,amp)
    # Wide air in the vault, then a wash of distant surf under the last card.
    for j in range(16):
        for side in (-.83,.83):
            dt=np.arange(at(14))/RATE
            air=noise(14,31,135)+noise(14,165,760)*.18
            put(7*j,air*np.sin(np.pi*dt/14)**2,side,.009)
    for t in [97,103.4,108.2,112]:
        x=np.arange(at(7))/RATE
        for side in [-.7,.7]:
            sea=noise(7,65,410)+noise(7,520,3900)*.38
            put(t+side*.23,sea*np.sin(x*np.pi/7)**3,side,.012)
    for t,pan,w in [(17.99,-.37,.72),(19.25,.24,.56),(23.04,-.31,.82),(24.48,.16,.64),(26.68,.17,1.)]:
        burst(t,1.54,35,106,.12*w,pan)
        burst(t,.24,156,1460,.059*w,pan)
        burst(t-.12,.48,1600,5600,.018*w,pan,.132)
    burst(30.43,.8,750,3700,.038,-.1,.14)
    burst(31.27,3.8,30,108,.22,.05)
    burst(31.286,1.8,125,700,.114,-.25)
    burst(31.32,1.6,750,5500,.052,.3)
    # Each first collision uses the rigid body's launch speed and pan.
    groups=np.unique(pieces()[:,8:],axis=0)
    for x,y,r,vx,vy,vz,sx,sy,sz in groups.tolist():
        h=1.8+.15*r+abs(sz)*.73
        delay=math.hypot(x-7,y+34)*.00061+.007*abs(sz)
        impact=(math.sqrt(max(0,vy*vy+1482*(193.-h-y)))-vy)/741
        pos=31.27+delay+impact
        pan=min(.92,max(-.92,(x+vx*impact)/420))
        scale=min(1.65,r/22)
        burst(pos,.178,123/scale,3300,.014*scale,pan,.001)
        if r>16:
            burst(pos+.516*(vy+741*impact)/741,.135,325,4050,.009,pan)
    for delay,a in [(.073,.18),(.109,.13),(.197,.089),(.324,.06),(.447,.046)]:
        s=at(delay)
        effects[s:]+=effects[:-s,::-1]*a
    gain(effects,[(0,0),(2,.68),(15,.75),(17,1),(26,1),(27,.65),(31,.86),(35,.61),
                  (45,.88),(46.4,.53),(74,.56),(79,.82),(100,1),(113,1),(116.33,0)])
    audio=voice+music+effects
    hit=abs(audio)>.70
    audio[hit]=np.sign(audio[hit])*(.70+.195*np.tanh((abs(audio[hit])-.70)/.195))
    print('peak',20*np.log10(abs(audio).max()),'dBFS, limited samples',round(100*hit.mean(),4),'%',flush=True)
    with wave.open(str(work/'ending.wav'),'wb') as f:
        f.setparams((2,2,RATE,0,'NONE',''))
        f.writeframes(np.rint(audio*32767).astype('<i2').tobytes())

