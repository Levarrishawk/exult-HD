"""Build the articulated head and sample the original facial performance."""
from pathlib import Path
from math import sin, cos, exp
import numpy as np
import moderngl as gl
from PIL import Image


def track(keys, seconds):
    """Interpolate poses with short overlapping ease-ins at cue boundaries."""
    stamps,values=zip(*keys)
    frames=np.array([np.interp(seconds,stamps,a) for a in zip(*values)]).T
    return frames


def curve(events,t,energy,fps):
    # jaw angle, lip seal, roundness and lateral tension for each mouth cue.
    poses={
        9:(.04,.97,.0,.0), 10:(.38,.16,.0,.29),
        11:(.95,0.,.13,.10), 12:(.79,.03,.0,.27),
        13:(.26,.37,.10,.05), 14:(.09,.68,.0,.08),
        15:(.35,.31,.01,.26), 16:(.85,.0,.94,.0),
        17:(.47,.19,.71,.0), 18:(.09,.59,.29,.26),
        19:(.05,.66,.82,.0), 20:(.03,.93,.26,.0),
        21:(.05,.68,.63,.0), 22:(.03,.97,.12,.0),
    }
    sec=(np.arange(len(energy))+.5)/fps
    mouth=[(0.,poses[10]),(t['voice']-.12,poses[10])]
    # During the first two attempts the head is still pushing against the glass.
    start=t['rise']
    lids=[(0.,[0]),(start,[0]),(start+.08,[.46]),(start+.26,[.56]),(start+.37,[1])]
    brows=[(0.,[-.64]),(start,[-.64]),(start+.31,[0])]
    glance=[(0.,[0]),(start+.74,[0]),(start+.88,[1]),(start+1.28,[1]),(start+1.42,[0])]
    for ms,event,code,_ in events:
        if event!='phoneme': continue
        k=ms/1000
        if code in poses:
            mouth.append((k,poses[code]))
        elif code in (1,2,3):
            brows.append((k,[code-2]))
        elif code in (4,5,6):
            lids.append((k,[(6-code)/2]))
        if 1<=code<=7:
            glance.append((k,[float(code==7)]))
    mouth.extend([(t['voice_end'],poses[10]), (t['guardian4'],poses[10])])
    lids.extend([(t['guardian4']-.07,[1]),(t['guardian4']+.24,[0])])
    def sample(cues,duration):
        result=[]
        for k,value in cues:
            if result:
                previous=result[-1]
                result.append((max(previous[0],k-duration*.46),previous[1]))
            result.append((k+duration*.54,value))
        out=track(result,sec)
        for i in range(out.shape[1]):
            out[:,i]=np.convolve(np.pad(out[:,i],2,mode='edge'),[.10,.22,.36,.22,.10],'valid')
        return out
    jaw=sample(mouth,.084)
    eyes=np.hstack([sample(lids,.085),sample(brows,.20),sample(glance,.142)])
    # Keep consonant contacts even on loud recorded syllables. The last
    # phoneme rings out as a decaying echo, with the jaw settling to a grin.
    jaw[:,0]=jaw[:,0]*(.58+.61*energy)+.121*energy*(1-jaw[:,1])
    jaw[:,1]=np.maximum(jaw[:,1],.20*(1-energy))
    return jaw,eyes


def geometry():
    # Parametric patches share edges at the mouth corners. Each patch has its
    # own surface and texture coordinates so occlusion is handled by the GPU.
    vertices=[]
    indices=[]
    base=0
    def patch(part,nx,ny,x0,x1,y0,y1):
        nonlocal base
        x=np.linspace(x0,x1,nx,dtype='f4')
        v=np.linspace(0,1,ny,dtype='f4')[:,None]
        y=y0(x)*(1-v)+y1(x)*v
        q=np.empty((ny,nx,3),'f4')
        q[:,:,0]=x
        q[:,:,1]=y
        q[:,:,2]=part
        vertices.append(q.reshape((-1,3)))
        index=base+np.arange(nx*ny,dtype='u4').reshape(ny,nx)[:-1,:-1].ravel()
        indices.append((index[:,None]+np.array([0,nx,nx+1,0,nx+1,1],'u4')).ravel())
        base+=nx*ny
    def brow(x):
        return 410.+14*np.exp(-((x-560)/156)**2)+7*np.clip((abs(x-560)-350)/170,0,1)
    def upper(x):
        return 807+71*np.minimum(abs((x-561)/372),1)**1.86
    def lower(x):
        return 1000-122*np.minimum(abs((x-561)/372),1)**2.25
    patch(0,341,136,0,1131,lambda x:0,brow)
    patch(1,341,163,0,1131,brow,upper)
    patch(2,341,150,0,1131,lower,lambda x:1391)
    patch(3,261,48,239,880,lambda x:upper(x)-18,lambda x:899)
    patch(4,261,46,245,863,lambda x:901,lambda x:lower(x)+15)
    patch(5,170,54,163,959,lambda x:733,lambda x:1108)
    return np.concatenate(vertices),np.concatenate(indices)


def make_face(ctx,art,events,t,energy,width,height,fps):
    loc=Path(__file__).parent
    program=ctx.program(vertex_shader=(loc/'head.vert').read_text(),
                        fragment_shader=(loc/'head.frag').read_text())
    verts,tris=geometry()
    vbo=ctx.buffer(verts.tobytes())
    ibo=ctx.buffer(tris.tobytes())
    mesh=ctx.vertex_array(program,[(vbo,'3f','vertex')],ibo)
    surface=ctx.texture((width,height),4,dtype='f2')
    surface.filter=(gl.LINEAR,gl.LINEAR)
    surface.repeat_x=surface.repeat_y=False
    depth=ctx.depth_renderbuffer((width,height))
    layer=ctx.framebuffer([surface],depth)
    source=Image.open(art/'guardian.png')
    if source.size!=(1131,1391) or source.mode!='RGBA':
        raise ValueError('This rig uses the supplied Guardian portrait and its fitted 1131x1391 UVs')
    skin=ctx.texture(source.size,4,source.tobytes())
    skin.repeat_x=skin.repeat_y=False
    skin.build_mipmaps()
    skin.filter=(gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR)
    program['portrait'].value=10
    jaw,eyes=curve(events,t,energy,fps)
    def draw(n,sec):
        def ease(start,end):
            x=max(0,min(1,(sec-start)/(end-start)))
            return x*x*(3.-2.*x)
        def attempt(name,duration):
            a=t[name]
            return ease(a,a+duration*.5)*ease(a+duration,a+duration*.5)
        first=attempt('guardian1',1.36)
        second=attempt('guardian2',1.52)
        rise=ease(t['guardian3'],t['guardian3']+1.07)*ease(t['guardian4']+1.05,t['guardian4'])
        push=first*.46+second*.67+rise
        impact=sec-t['voice']
        foreground=ease(t['rise'],t['voice'])
        approach=ease(t['voice']+11,t['voice']+19)
        approach=approach*.055+.115*ease(t['voice']+30,t['voice']+41)
        approach*=ease(t['voice_end'],t['voice']+44)
        emphasis=sum(exp(-((impact-at)/span)**2)*amount for at,span,amount in
                     [(1.,.77,.038),(6.,.97,.035),(14.,2.,-.043),(21.,1.,.049),
                      (26.,1.9,-.053),(34.,1.75,.043),(38.3,1.,.067),(44.8,1.63,.138)])
        distance=.56+.277*push+foreground*(.023*sin(impact*.58)+approach+emphasis)
        offset=(-.159*first+.016*second+.013*sin(impact*.48)*rise,
                -.174*first-.124*second+.008*cos(impact*.78)*rise)
        gaze=eyes[n]
        acting=(.067*sin(impact*.52)+.037*sin(impact*1.18)-first*.21+.088*second,
                .033*cos(impact*.61)+.016*sin(impact*1.53)-.049*gaze[2]+.017*energy[n],
                .021*sin(impact*.39)+.015*cos(impact*.82))
        layer.use()
        layer.clear(0,0,0,0,depth=1)
        if push>0.001:
            ctx.enable(gl.DEPTH_TEST)
            skin.use(10)
            program['clock'].value=sec
            program['pose'].value=acting
            program['placement'].value=(*offset,distance)
            program['mouth'].value=tuple(jaw[n])
            program['lids'].value=(*gaze,energy[n])
            mesh.render()
            ctx.disable(gl.DEPTH_TEST)
        surface.use(9)
        return (push,first,second,rise)
    return draw

