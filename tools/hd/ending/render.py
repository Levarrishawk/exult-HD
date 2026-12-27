"""Render HD victory movie or a list of timed frames, without writing a frame cache."""
from pathlib import Path
import sys
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parents[2]/'.hd-work/intro/packages'))
from sequence import *
from fracture import pieces
from face import geometry
from math import sin, cos, exp
import moderngl as gl
import imageio_ffmpeg, subprocess


quad='''#version 330
out vec2 uv;
void main(){
    uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    gl_Position=vec4(uv*2.-1.,0.,1.);
}
'''

def renderer():
    ctx=gl.create_standalone_context()
    print(ctx.info['GL_RENDERER'],flush=True)
    ctx.blend_func=gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA
    def read(name):return (here/name).read_text()
    def plane(name):
        p=ctx.program(vertex_shader=quad,fragment_shader=read(name+'.frag'))
        return p,ctx.vertex_array(p,[])
    hall,room=plane('hall')
    comp,figure=plane('guardian')
    post,finish=plane('finish')
    stone=ctx.program(vertex_shader=read('shard.vert'),fragment_shader=read('shard.frag'))
    cells=pieces()
    print(len(cells)//3,'monolith triangles')
    gate=ctx.vertex_array(stone,[(ctx.buffer(cells.tobytes()),'3f 1f 1f 3f 3f 3f 3f',
                           'pos','edge','face','normal','center','velocity','spin')])
    main=ctx.texture((W,H),4,dtype='f2')
    main.repeat_x=main.repeat_y=False
    buf=ctx.framebuffer([main],ctx.depth_renderbuffer((W,H)))
    fb=ctx.simple_framebuffer((W,H),components=4)
    mask=ctx.texture((W,H),1)
    rng=np.random.default_rng(319)
    noise=ctx.texture((256,256),1,rng.integers(0,256,(256,256),dtype='u1').tobytes())
    def bitmap(path,alpha=True):
        img=Image.open(path).convert('RGBA' if alpha else 'RGB')
        tex=ctx.texture(img.size,4 if alpha else 3,img.tobytes())
        tex.repeat_x=tex.repeat_y=False
        tex.build_mipmaps()
        tex.filter=gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR
        return tex
    textures=[bitmap(art/'hall.png',False),bitmap(art/'parts.png'),noise,main,mask,
              bitmap(work.parent/'intro/art/guardian.png')]
    face=ctx.program(vertex_shader=read('../intro/head.vert'),fragment_shader=read('../intro/head.frag'))
    vv,ii=geometry()
    mesh=ctx.vertex_array(face,[(ctx.buffer(vv.tobytes()),'3f','vertex')],ctx.buffer(ii.tobytes()))
    portrait=ctx.texture((1280,720),4,dtype='f2')
    portrait.repeat_x=portrait.repeat_y=False
    textures.append(portrait)
    head=ctx.framebuffer([portrait],ctx.depth_renderbuffer((1280,720)))
    for prog in (hall,stone,comp,post,face):
        for j,name in enumerate(['hall','parts','randmap','scene','letters','portrait','face']):
            if name in prog:prog[name].value=j
    prev=-1
    def draw(n):
        nonlocal prev
        t=n/FPS
        cam,aim=camera(t)
        for j,tex in enumerate(textures):tex.use(j)
        for prog in (hall,stone,comp,post):
            prog['cam'].value=cam
            prog['aim'].value=aim
            prog['t'].value=t
        if (t<36.4 or 45.4<t<76.4):
            buf.use()
            buf.clear(0,0,0,1,depth=1)
            room.render(vertices=3)
            if t>31.31:
                ctx.enable(gl.BLEND)
                stone['shadow'].value=1
                gate.render()
                ctx.disable(gl.BLEND)
            ctx.enable(gl.DEPTH_TEST)
            stone['shadow'].value=0
            gate.render()
            ctx.disable(gl.DEPTH_TEST)
            if 16.76<t<31.13:
                def beat(a,b,c,d): return ease(a,b,t)*ease(d,c,t)
                def key(a,b):return exp(-((t-a)/b)**2)
                first=beat(17.69,19.11,20.33,21.12)
                second=beat(22.38,23.38,24.51,25.49)
                last=beat(26.11,26.84,30.19,30.86)
                intensity=.85*first+.9*second+last
                hit=key(17.99,.24)+key(23.04,.21)+key(26.68,.21)
                phase=t-27.161
                thrust=key(28.32,.18)+1.2*key(30.05,.38)
                turn=-.24*first+.225*second+.053*sin(t*3.)-.065*thrust
                size=113.+intensity*23.+6.*thrust
                dx=-10*first+22*second+6*sin(2.48*t)
                dy=-61.-intensity*49.+7*sin(3.15*t)+8*thrust
                left=beat(16.8,17.98,20.6,21.66)+beat(22.38,23.11,24.23,25.21)+beat(26.14,26.7,30.29,30.91)
                right=beat(18.5,19.27,20.56,21.28)+beat(21.79,22.77,24.79,25.61)+beat(25.94,26.55,30.49,30.98)
                reach=beat(22.7,23.76,24.11,24.85)
                sweep=ease(23.32,24.92,t)
                comp['leftHand'].value=(-64.-64.*left+53.*beat(16.7,17.87,20.75,21.72)+reach*(128.*sweep-24.)+18.*(1.-last)*sin(t*2.1),
                     41.-124.*left-31.*first+reach*152.+13.*cos(t*3.4),-30.+left*77+125*reach+hit*15.,left)
                comp['rightHand'].value=(78.+55.*right+12.*sin(t*2.2)-69.*first,
                     43.-29.*right-92.*second+22.*sin(t*3.3)-52.*last,-22.+69.*right+48*second,right)
                comp['actor'].value=(dx,dy,size,intensity)
                comp['pressure'].value=.54*intensity+.4*hit+.20*thrust
                # Shape the sustained vowels and close for the labial in "must".
                jaw=curve(phase,[(0,.08),(.09,.53),(.32,.49),(.49,.11),(.64,.3),(.76,.17),(.91,.51),
                       (1.01,.14),(1.19,.64),(1.29,.16),(1.4,.29),(1.58,.75),(1.77,.13),
                       (2.02,.32),(2.13,.02),(2.23,.02),(2.45,.64),(2.68,.11),(2.85,.23),
                       (3.07,.97),(3.34,.96),(3.58,.57),(3.75,.07)])
                if phase<0:jaw=.09+.17*hit+.11*second
                roundness=key(.22+27.161,.19)+key(27.8,.09)+key(28.55,.11)+key(29.18,.13)
                head.use()
                head.clear(0,0,0,0,depth=1)
                ctx.enable(gl.DEPTH_TEST)
                face['clock'].value=t
                face['placement'].value=(0,0,.95)
                face['pose'].value=(turn,.048*cos(3*t)+.083*thrust-.059*hit,.047*sin(t*2.)-.055*thrust)
                face['mouth'].value=(jaw,key(29.34,.077),roundness,.33+thrust*.46)
                face['lids'].value=(.93-.52*key(28.96,.095),-.21+.56*thrust,.07,.2+jaw*.8)
                mesh.render()
                ctx.disable(gl.DEPTH_TEST)
                buf.use()
                ctx.enable(gl.BLEND)
                figure.render(vertices=3)
                ctx.disable(gl.BLEND)
        fb.use()
        i,alpha,kind=cue(t)
        if i>=0 and prev!=i:
            mask.write(cards(i))
            prev=i
        post['style'].value=kind
        post['opacity'].value=alpha
        finish.render(vertices=3)
    # Resolve four shutter samples during the fast, close debris pass.
    acc=ctx.simple_framebuffer((W,H),components=4,dtype='f2')
    resolve=ctx.program(vertex_shader=quad,fragment_shader="""#version 330
    in vec2 uv;
    uniform sampler2D image;
    uniform float scale;
    out vec4 pixel;
    void main(){pixel=texture(image,uv)*scale;}""")
    resolve['image'].value=7
    combine=ctx.vertex_array(resolve,[])
    scratch=ctx.texture((W,H),4)
    src=ctx.framebuffer([scratch])
    def frame(n):
        if 31.22<n/FPS<33.35:
            acc.use()
            acc.clear()
            resolve['scale'].value=.25
            for delta in (-.224,-.074,.074,.224):
                draw(n+delta)
                ctx.copy_framebuffer(src,fb)
                scratch.use(7)
                acc.use()
                ctx.blend_func=gl.ONE,gl.ONE
                ctx.enable(gl.BLEND)
                combine.render(vertices=3)
                ctx.disable(gl.BLEND)
                ctx.blend_func=gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA
            return acc.read(components=4)
        draw(n)
        return fb.read(components=4)
    return frame

def film(frame):
    from sound import mix
    metadata()
    mix()
    file=out/'The Black Gate - Endgame.mp4'
    cmd=[imageio_ffmpeg.get_ffmpeg_exe(),'-hide_banner','-loglevel','error','-y',
          '-f','rawvideo','-pixel_format','rgba','-video_size','1920x1080','-framerate','60','-i','pipe:0',
          '-i',str(work/'ending.wav'),'-i',str(work/'chapters.txt'),'-map','0:v','-map','1:a','-map_chapters','2',
          '-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
          '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
          '-c:v','h264_nvenc','-preset','p6','-tune','hq','-rc','vbr','-cq','16','-b:v','16M',
          '-maxrate','38M','-bufsize','64M','-spatial-aq','1','-temporal-aq','1','-bf','3','-g','120',
          '-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1',
          '-c:a','aac','-b:a','320k','-movflags','+faststart',
          '-metadata','title=Ultima VII | The Black Gate | Endgame',str(file)]
    with subprocess.Popen(cmd,stdin=subprocess.PIPE) as proc:
        for n in range(frames):
            if n%240==0: print(n,'/',frames,flush=True)
            proc.stdin.write(frame(n))
        proc.stdin.close()
        if proc.wait(): raise RuntimeError('Encoding failed')
    print(file)
if __name__=='__main__':
    if '--sound' in sys.argv:
        from sound import mix
        mix()
    else:
        frame=renderer()
        if '--movie' in sys.argv: film(frame)
        else:
            (work/'proof').mkdir(exist_ok=True)
            for at in sys.argv[1:]:
                im=Image.frombytes('RGBA',(W,H),frame(round(FPS*float(at)))).convert('RGB')
                im.save(work/'proof'/(at+'.jpg'),quality=95)


