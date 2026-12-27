"""Reuse the user's fitted Guardian mesh with a new SI speech performance."""
from cues import *
import moderngl as gl
from mesh import *
from PIL import Image
import face
from math import exp

def head(ctx):
    intro=code.parent/'intro'
    p=ctx.program(vertex_shader=(intro/'head.vert').read_text(),fragment_shader=(intro/'head.frag').read_text())
    vv,ii=face.geometry()
    mesh=ctx.vertex_array(p,[(ctx.buffer(vv.tobytes()),'3f','vertex')],ctx.buffer(ii.tobytes()))
    tex=ctx.texture((1280,720),4,dtype='f2')
    tex.repeat_x=tex.repeat_y=False
    fb=ctx.framebuffer([tex],ctx.depth_renderbuffer(tex.size))
    fb.clear()
    portrait=Image.open(work.parent/'intro/art/guardian.png').convert('RGBA')
    art=ctx.texture(portrait.size,4,portrait.tobytes())
    art.build_mipmaps();art.repeat_x=art.repeat_y=False
    p['portrait'].value=6
    src=np.fromfile(cap/'voices.pcm','<i2').astype('f4').reshape(-1,2).mean(axis=1)/32768
    w=rate//fps
    blocks=np.pad(src,(0,frames*w-len(src))).reshape(-1,w)
    amp=np.sqrt(np.mean(blocks**2,axis=1))
    mouth=np.clip((np.log10(amp+1.e-6)+2.18)/1.45,0.,1.)**1.39
    # Suppress the background hiss in the recording. Fricatives narrow the jaw.
    spec=np.abs(np.fft.rfft(blocks*np.hanning(w),axis=1))
    sib=np.sum(spec[:,42:90],axis=1)/(np.sum(spec[:,3:96],axis=1)+.00001)
    mouth=np.convolve(mouth*np.clip(1.2-1.52*sib,.42,1.),[.076,.22,.388,.221,.095],mode='same')
    def draw(n):
        tex.use(3)
        if not 36.6<n/fps<58.81:return
        time=n/fps
        u=time-t['message']
        def accents(marks,d):return sum(exp(-((u-j)/d)**2) for j in marks)
        seal=min(1.,accents([.16,3.58,4.02,4.86,5.58,7.81,10.51,14.71,16.17],.064))
        openness=mouth[n]*(1.-.83*seal)*smooth(-.08,.16,u)*smooth(17.47,17.09,u)
        roundness=accents([4.48,4.98,7.33,8.53,8.91,10.94,11.75,14.13,15.67],.147)
        anger=accents([.52,3.21,6.21,7.47,11.08,13.22,15.87,16.84],.39)
        blink=accents([1.15,6.84,12.64,15.21],.071)
        fb.use();fb.clear(0,0,0,0,depth=1.)
        ctx.enable(gl.DEPTH_TEST)
        art.use(6)
        p['clock'].value=time
        p['placement'].value=(0.,0.,.898+.033*anger)
        p['pose'].value=(.151*sin(u*.64)+.048*sin(u*1.83),
                         .059*cos(u*.97)-.078*anger,.037*sin(u*.68)+.026*sin(u*1.41))
        p['lids'].value=(.97-.93*blink,-.63+.9*anger,.29+.13*sin(u*1.16),openness)
        p['mouth'].value=(.049+openness*.94,seal,roundness,.42+.43*anger)
        mesh.render()
        ctx.disable(gl.DEPTH_TEST)
    return draw

