"""Render cinematic frames offscreen, in linear time order for the two H.264 exports."""
import sys,os,subprocess
from cues import *
sys.path[:0]=[str(work.parent/'intro/packages'),str(code.parent/'intro')]
from mesh import *
from PIL import Image
import moderngl as gl
import imageio_ffmpeg
import sea,sanctum,enchantment,titles
W,H=1920,1080
quad="""#version 330
out vec2 uv;
void main(){
    uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    gl_Position=vec4(uv*2.-1.,0.,1.);
}"""
def shader(f):
    return (code/f).read_text(encoding='utf-8-sig')
def apply(prog,**kw):
    for name,value in kw.items():
        if name not in prog:continue
        if isinstance(value,np.ndarray) and value.ndim>=2:
            prog[name].write(value.swapaxes(-1,-2).astype('f4').tobytes())
        else:prog[name].value=tuple(value) if isinstance(value,np.ndarray) else value
def bitmap(ctx,f,alpha=False):
    i=Image.open(f).convert('RGBA' if alpha else 'RGB')
    tex=ctx.texture(i.size,len(i.getbands()),i.tobytes())
    tex.repeat_x=tex.repeat_y=False
    tex.build_mipmaps()
    tex.filter=gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR
    return tex
def renderer():
    ctx=gl.create_standalone_context()
    print(ctx.info['GL_RENDERER'],flush=True)
    rnd=np.random.default_rng(12345)
    grain=ctx.texture((256,256),1,rnd.integers(0,256,(256,256),dtype='u1').tobytes())
    photos=[bitmap(ctx,work/'art'/(name+'.png')) for name in ['keep','sanctum','floe']]
    p=ctx.program(vertex_shader=shader('world.vert'),fragment_shader=shader('world.frag'))
    models=[g.upload(ctx,p) for g in [sanctum.build(),sea.voyage()]]
    def panel(name):
        prog=ctx.program(vertex_shader=quad,fragment_shader=shader(name+'.frag'))
        return prog,ctx.vertex_array(prog,[])
    bg,back=panel('background')
    post,finish=panel('finish')
    samples=4
    ms=ctx.simple_framebuffer((W,H),components=4,samples=samples,dtype='f2')
    image=ctx.texture((W,H),4,dtype='f2')
    image.repeat_x=image.repeat_y=False
    scene=ctx.framebuffer([image])
    result=ctx.simple_framebuffer((W,H),components=4)
    for pr in [p,bg,post]:apply(pr,grain=0,plate=1,picture=2,skin=3,mask=4)
    visage=enchantment.head(ctx)
    letters=ctx.texture((W,H),1)
    letters.repeat_x=letters.repeat_y=False
    last=-1
    def frame(n):
        nonlocal last
        now=n/fps
        visage(n)
        kind,opacity=titles.subtitle(now)
        if kind!=last and kind!=-1:
            letters.write(titles.make(kind))
            last=kind
        letters.use(4)
        shot=0 if now<t['keep'] else 1 if now<t['room'] else 2 if now<t['sea'] else 3 if now<t['title'] else 4
        grain.use(0)
        photos[min(2,max(shot-1,0))].use(1)
        field=dict(clock=now,kind=kind,opacity=opacity,shot=shot,spell=0.,source=(.5,.5),size=.0)
        if shot in (2,3):
            M,(axes,eye,lens),loc=(sanctum.stage if shot==2 else sea.travel)(now)
            M=M+[I]*(24-len(M))
            charge=bump(now,35.04,36.4,57.54,58.77)
            spell=charge*(.8+.13*sin(now*5.04)+.056*sin(now*21.91))
            def uv(world):
                x,y,z=axes@(world-eye)
                return (.5+.5625*lens*x/z,.5-lens*y/z)
            field.update(axes=axes,eye=eye,lens=lens,loc=loc,spell=spell)
            if shot==2:
                field.update(source=uv([0.,1.237,0.]),size=lens/eye[2],summit=uv([0,2.67,0.]))
            else:field.update(source=uv([0.,1.,.0]),size=.0)
            ms.use()
            ms.clear(0,0,0,1,depth=1)
            apply(bg,**field)
            back.render(vertices=3)
            ctx.enable(gl.DEPTH_TEST)
            apply(p,joint=np.array(M),**field)
            models[shot-2].render()
            ctx.disable(gl.DEPTH_TEST)
            ctx.copy_framebuffer(scene,ms)
        result.use()
        image.use(2)
        apply(post,**field)
        finish.render(vertices=3)
        return result.read(components=4)
    return frame

if __name__=='__main__':
    draw=renderer()
    if '--movie' in sys.argv:
        from export import movie
        movie(draw)
    else:
        for secs in sys.argv[1:]:
            n=round(float(secs)*fps)
            img=Image.frombytes('RGBA',(W,H),draw(n)).convert('RGB')
            img.save(work/'proof'/(secs+'.jpg'),quality=97,subsampling=0)

