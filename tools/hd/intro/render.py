"""Widescreen interpretation of the Black Gate opening. Run capture.py first."""
import csv
import math
from pathlib import Path
import subprocess
import sys
import wave

code = Path(__file__).resolve().parent
work = code.parents[2] / '.hd-work' / 'intro'
sys.path.insert(0, str(work/'packages'))
import imageio_ffmpeg
import moderngl as gl
import numpy as np
from PIL import Image, ImageDraw, ImageFont

art = work/'art'
cap = work/'capture'
britannia = '--britannia' in sys.argv
guardian = '--guardian' in sys.argv or britannia
out = work/'output'/('Britannia' if britannia else 'Guardian' if guardian else '')
out.mkdir(parents=True,exist_ok=True)
W,H,FPS = 1920,1080,60
RATE = 48000
events = [(int(r['ms']), r['event'], int(r['a']), int(r['b']))
          for r in csv.DictReader((cap/'events.csv').open())]
group = {'wing','monitor','phoneme','fade_in','fade_out'}
t = {key:ms/1000 for ms,key,_,_ in events if key not in group}
fades = [(ms/1000,ms/1000+n*.020,k=='fade_in') for ms,k,n,_ in events if k.startswith('fade_')]
flight = np.array([(ms/1000,x,y) for ms,k,x,y in events if k=='wing'])
screen = [op for ms,k,i,op in events if k=='monitor']
frames = round(t['end'] * FPS)
samples = int(round(t['end'] * RATE))
assert len(screen)==29 and len(flight)==285 and len(fades)==7
assert t['voice_end']-t['voice']>40 and t['title']>t['shot'] and t['end']>t['title_full']
assert all(b>=a for (a,*_), (b,*_) in zip(events,events[1:]))

def clamp(x):
    return max(0.,min(1.,x))

def ramp(a,b,x):
    z = clamp((x-a)/(b-a))
    return z*z*(3-2*z)

def timing():
    with (out/'Cue sheet.csv').open('w',newline='') as f:
        writer=csv.writer(f)
        writer.writerow(['cue','time','milliseconds','audio sample at 48 kHz','closest frame at 60 fps','frame offset (ms)'])
        for ms,k,a,b in events:
            if k in ('wing','phoneme','monitor'): continue
            fr=round(ms*FPS/1000)
            stamp=f'{ms//60000:02}:{ms//1000%60:02}.{ms%1000:03}'
            writer.writerow([k,stamp,ms,ms*48,fr,f'{fr*1000/FPS-ms:.3f}'])

def gs_score():
    """Conform the Roland/GS performance to the previous edit, without changing tempo."""
    bank=work/'capture-gs'
    with (bank/'events.csv').open() as f:
        gs=[(int(row['ms']),row['event'],int(row['a']),int(row['b'])) for row in csv.DictReader(f)]
    start=round(t['static']*1000)
    offset=next(ms for ms,k,_,_ in gs if k=='static')-start
    if not 0<=offset<450 or gs!=[(m+(offset if m>=start else 0),k,a,b) for m,k,a,b in events]:
        raise ValueError('The new MIDI playback changed more than the length of the forest cue')
    shift=offset*48
    score=np.fromfile(bank/'score.pcm','<i2').reshape(-1,2).astype('f4')/32768
    assert len(score)==samples+shift
    # Let the forest sustain naturally into the static. Crossfade only its
    # reverb tail during the effects-only gap before the next track starts.
    left=round((t['current']-.37)*RATE)
    right=round((t['current']-.08)*RATE)
    aligned=score[:samples].copy()
    aligned[left:right] += (score[left+shift:right+shift]-aligned[left:right])*np.linspace(0,1,right-left)[:,None]
    aligned[right:] = score[right+shift:]
    aligned[:round(t['grove']*RATE)] = 0
    # Match the level of each cue to the earlier mix. Keep the larger
    # dynamic range of the sampled instruments and make room for speech.
    for begin,end,gain in [('grove','current',3.75),('current','desk',3.45),
                           ('desk','title',4.38),('title','end',4.26)]:
        aligned[round(t[begin]*RATE):round(t[end]*RATE)] *= gain
    return aligned

def mix():
    music,sound=[np.fromfile(cap/(stem+'.pcm'),'<i2').astype('f4').reshape(-1,2)/32768
                 for stem in ('score','sound')]
    assert music.shape==sound.shape==(samples,2)
    if guardian:
        music=gs_score()
    a,b = [int(round(t[k]*RATE)) for k in ('voice','voice_end')]
    assert not np.any(sound[:int(RATE*t['static'])]) and not np.any(music[:int(t['grove']*RATE)])
    for name in ['grove','current','voice','desk','title']:
        i=round(RATE*t[name])
        assert abs(music[i:i+RATE*5]).max()>.01, name
    for name in ['static','guardian1','guardian2','guardian3','voice','guardian4','outnoise','monitorslap','moongate','shot']:
        i=round(RATE*t[name])
        assert abs(sound[i:i+RATE*2]).max()>.01, name
    # Voice energy is measured before combining stems, so silences stay still.
    env = np.zeros(frames+1)
    n=RATE//FPS
    rms=np.sqrt((sound[a:b,0][:((b-a)//n)*n].reshape(-1,n)**2).mean(axis=1))
    speech=np.clip((np.log10(rms+1e-5)+2.25)/1.55,0,1)
    i=round(a/n)
    for j,x in enumerate(speech):
        y=env[i+j-1]
        env[i+j]=y+(x-y)*(.49 if x>y else .12)
    env=np.convolve(env,[.08,.18,.48,.18,.08],mode='same')
    # Trim channel levels for intelligibility and prevent inter-sample overload.
    sound[:a] *= 2.25
    sound[b:] *= 2.25
    sound[a:b] *= 1.38
    if not guardian:
        music *= 1.5
    duck=RATE//2
    music[a-duck:a] *= np.linspace(1,.76,duck)[:,None]
    music[a:b] *= 0.76
    music[b:b+duck] *= np.linspace(.76,1,duck)[:,None]
    final = music + sound
    # Leave the end of the looping menu cue clean for standalone playback.
    final[-RATE:] *= np.linspace(1,0,RATE)[:,None]
    peaks = np.abs(final)>.76
    final[peaks] = np.sign(final[peaks])*(.76+.15*np.tanh((abs(final[peaks])-.76)/.15))
    print(f'{len(final)} samples, {100*peaks.mean():.4f}% peak reduction, {20*np.log10(abs(final).max()):.2f} dBFS')
    with wave.open(str(out/'Exult mix.wav'),'wb') as w:
        w.setparams((2,2,RATE,0,'NONE',''))
        w.writeframes(np.rint(final*32767).astype('<i2').tobytes())
    return env

# Narrative cards appear at the original script's cue points.
captions = [
 ('amiss','pan','Something is obviously amiss.'),
 ('memory','pan_end','It has been a long time since your last visit to Britannia.'),
 ('tilt','orb','The mystical Orb of the Moons beckons you.'),
 ('orb','stones','It has opened gateways to Britannia in the past.'),
 ('stones','branches','Behind your house is the circle of stones.'),
 ('question','path','Why is a moongate already there?'),
 ('path','shot','You have but one path to the answer.'),
]
if britannia:
    captions[2]=('tilt','orb','The mystical Orb beckons you...')
fonts = Path('C:/Windows/Fonts')

def lettering(parts, height, at, spacing, font='GARA.TTF', limit=1700):
    # Typeset at 3x to keep the fine strokes clean even on subpixel camera moves.
    letters=[]
    for word,rel in parts:
        face=ImageFont.truetype(str(fonts/font),round(height*rel*3))
        for c in word:
            letters.append((c,face,face.getlength(c)+spacing*3))
    width=sum(l[-1] for l in letters)-spacing*3
    x=(W*3-width)*.5
    if width>limit*3:
        return lettering(parts,height*.96,at,spacing*.96,font,limit)
    for c,f,w in letters:
        draw.text((round(x),round(3*at)),c,font=f,anchor='ls',fill=255)
        x+=w

def mask(which):
    global draw
    canvas=Image.new('L',(W*3,H*3))
    draw=ImageDraw.Draw(canvas)
    if guardian:
        from lettering import typeset
        typeset(draw,which,W)
    elif which=='credit':
        lettering([('L',1.15),('ORD ',1),('B',1.15),('RITISH',1)],106,539,11)
        lettering([('PRESENTS',1)],40,636,16)
    elif which in ('title','grove'):
        lettering([('U',1.185),('LTIMA',1),(' ',.64),('VII',1.10)],185,319 if which=='title' else 371,8)
        if which=='title':
            lettering([('THE BLACK GATE',1)],69,447,15)
    else:
        lettering([(which,1)],56,955,.55,'GARA.TTF',1600)
    return canvas.resize((W,H),Image.Resampling.LANCZOS)

def butterfly(sec):
    # Position interpolation follows the engine's path. Wing beats have pitch,
    # bank and a short settling sequence at the perch.
    if sec<t['flight'] or sec>=t['static']: return (-2.,-2.,0.,0.)
    p=sec-t['flight']
    x,y=[np.interp(sec,flight[:,0],v) for v in flight.T[1:]]
    vel=np.interp(sec+.09,flight[:,0],flight[:,2])-np.interp(sec-.09,flight[:,0],flight[:,2])
    bank=clamp((vel+18)/36)-.5
    beat=.5+.45*math.sin(2*math.pi*(p*5.22+.21*math.sin(p*5)))
    if britannia:
        # Smooth the plateaus introduced by the 320 x 200 coordinate grid.
        times=sec+np.arange(-3,4)*.013
        x,y=[np.mean(np.interp(times,flight[:,0],v)) for v in flight.T[1:]]
        perch=ramp(t['perch']-.21,t['perch'],sec)
        x+=(265.-x)*perch
        y+=(25.-y)*perch
        bank+=(-.12-bank)*perch
        beat+=(.93-beat)*perch
    if sec>=t['perch']:
        p=sec-t['perch']
        beat=np.interp(p,[0,.15,.55,.8,1.2,1.6,2.,2.4,2.8],[.93,.1,.9,.16,.94,.7,.42,.21,.18])
        bank=-.12
    return (x/320, y/200,beat,bank)

def set_texture(ctx, img, slot, mips=True):
    tex=ctx.texture(img.size,len(img.getbands()),img.tobytes(),alignment=1)
    tex.repeat_x=tex.repeat_y=False
    if mips:
        tex.build_mipmaps()
        tex.filter=(gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR)
    tex.use(slot)
    return tex

def camera(sec):
    if sec<t['grove']: return 0
    if sec<t['static']: return 1
    if sec<t['desk']: return 2
    if sec<t['stones']: return 3
    if sec<t['title']: return 4
    return 5

def state(sec):
    scene=camera(sec)
    fade=0
    for start,stop,up in fades:
        if start<=sec: fade=clamp((sec-start)/(stop-start)) if up else clamp((stop-sec)/(stop-start))
    if scene==2: fade=1
    label={0:'credit',1:'grove',3:'title',5:'closing' if guardian else 'title'}.get(scene)
    opacity=0.
    for start,stop,line in captions:
        if t[start]<=sec<t[stop]:
            label=line
            opacity=ramp(t[start],t[start]+.16,sec)*ramp(t[stop],t[stop]-.16,sec)
    # Trace the three monitor strikes and the game's intervening static frames.
    delay=sec-t['hit']
    index=math.floor((delay+.00001)/.06)
    bg=0
    if index>=0:
        for op in screen[:min(index+1,len(screen))]:
            if op==3: bg=0
            if op==4: bg=1
            if op==6: bg=2
            if op==5: bg=2 if screen[min(index,len(screen)-1)]==5 else 0
        if index<len(screen) and screen[index]==0: bg=1
    return scene,fade,label,opacity,bg

def renderer(energy):
    ctx=gl.create_standalone_context(require=330)
    print('Rendering with',ctx.info['GL_RENDERER'],flush=True)
    defines='\n'.join('#define T_'+k+' '+f'{v:.6f}' for k,v in t.items())
    if guardian:
        defines+='\n#define GUARDIAN'
    shaders = ['base','glass' if guardian else 'astral','world','film']
    if britannia:
        defines+='\n#define BRITANNIA'
        shaders.insert(2,'woodland')
    fragment='#version 330\n'+defines+'\n'+'\n'.join((code/(f+'.glsl')).read_text() for f in shaders)
    vertex='''#version 330
        out vec2 uv;
        void main(){
            uv=vec2((gl_VertexID<<1)&2, gl_VertexID&2);
            gl_Position=vec4(uv*2.-1.,0.,1.);
        }'''
    prog=ctx.program(vertex_shader=vertex,fragment_shader=fragment)
    vao=ctx.vertex_array(prog,[])
    fb=ctx.simple_framebuffer((W,H),components=4)
    fb.use()
    assets={}
    for i,name in enumerate(['grove','study','circle','citadel','oak','hand']):
        src={'grove':'meadow','study':'workstation'}.get(name,name) if britannia else name
        assets[name]=set_texture(ctx,Image.open(art/(src+'.png')),i)
        prog[name].value=i
    if britannia:
        for i,name in enumerate(('britannia','monarch','moonstone'),11):
            img=Image.open(art/(name+'.png'))
            if name!='britannia' and img.mode!='RGBA':
                raise ValueError(f'{name} needs an alpha channel')
            assets[name]=set_texture(ctx,img,i)
            prog[name].value=i
    rng=np.random.default_rng(1652)
    noise=ctx.texture((512,512),4,rng.integers(0,256,(512,512,4),dtype='u1').tobytes())
    noise.filter=(gl.LINEAR,gl.LINEAR)
    noise.use(6)
    prog['randoms'].value=6
    cards=['title','credit','grove']+(['closing'] if guardian else [])
    labels={s:set_texture(ctx,mask(s),7,False) for s in cards+[x[2] for x in captions]}
    prog['letters'].value=7
    prog['wordmark'].value=8
    labels['title'].use(8)
    if guardian:
        from face import make_face
        draw_head=make_face(ctx,art,events,t,energy,W,H,FPS)
        prog['relief'].value=9
    def frame(n):
        # A cut within the second half of a frame belongs to the next one.
        # Test the midpoint so the displayed frame PTS is the nearest to a cue.
        sec=(n+.5)/FPS
        scene,fade,label,alpha,bg=state(sec)
        if fade<=0: return bytes(W*H*4)
        if guardian and scene==2:
            prog['push'].value=draw_head(n,sec)
            fb.use()
        if label: labels[label].use(7)
        prog['scene'].value=scene
        prog['now'].value=sec
        prog['levels'].value=(fade,alpha,energy[n],bg)
        prog['wing'].value=butterfly(sec)
        if britannia and scene==1:
            delta=1/(4*FPS)
            opening=butterfly(max(t['flight'],sec-delta))
            closing=butterfly(min(t['static']-.0001,sec+delta))
            prog['shutter'].value=tuple(b-a for a,b in zip(opening,closing))
        vao.render(vertices=3)
        return fb.read(components=4,alignment=1)
    return frame

def video_encoder(review):
    enc=['-c:v','h264_nvenc','-preset','p6','-tune','hq','-rc','vbr','-cq','15','-b:v','18M',
         '-maxrate','54M','-bufsize','108M','-spatial-aq','1','-temporal-aq','1','-bf','3']
    if '--cpu' in sys.argv:
        enc=['-c:v','libx264','-crf','15','-preset','fast']
    if review:
        if '--cpu' in sys.argv:
            enc=['-c:v','libx264','-crf','20','-preset','fast','-maxrate','16M','-bufsize','24M']
        else:
            enc=['-c:v','h264_nvenc','-preset','p6','-tune','hq','-rc','vbr','-cq','22',
                 '-b:v','9M','-maxrate','16M','-bufsize','24M','-spatial-aq','1','-bf','3']
    return enc

def movie(frame):
    ff=imageio_ffmpeg.get_ffmpeg_exe()
    chapters=[('presents','Lord British Presents'),('grove','The forest'),('static','The transmission'),
              ('voice','The voice'),('desk','The study'),('stones','The stone circle'),
              ('title','The Black Gate'),('end','')]
    metadata=work/'build'/'chapters.txt'
    metadata.parent.mkdir(exist_ok=True)
    with metadata.open('w', encoding='ascii') as meta:
        meta.write(';FFMETADATA1\n')
        for (a,title),(b,_) in zip(chapters,chapters[1:]):
            meta.write(f'[CHAPTER]\nTIMEBASE=1/1000\nSTART={round(t[a]*1000)}\nEND={round(t[b]*1000)}\ntitle={title}\n')
    cmd=[ff,'-hide_banner','-loglevel','warning','-y','-f','rawvideo','-pixel_format','rgba',
         '-video_size',f'{W}x{H}','-framerate',str(FPS),'-i','pipe:0','-i',str(out/'Exult mix.wav'),
         '-i',str(metadata)]
    files=[]
    for review in ([False,True] if '--both' in sys.argv else ['--review' in sys.argv]):
        file=out/('The Black Gate - Review.mp4' if review else 'The Black Gate.mp4')
        files.append(file)
        cmd+=['-map','0:v','-map','1:a','-map_chapters','2',
              '-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
              '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
              *video_encoder(review),'-g','120',
              '-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1',
              '-c:a','aac','-b:a','320k','-movflags','+faststart',
              '-metadata','title=Ultima VII | The Black Gate'+(' | HD Remaster' if guardian else ''),'-metadata',
              'comment=The Guardian | Exult FluidSynth GeneralUser GS' if guardian else 'comment=Widescreen interpretation | Exult FM',
              str(file)]
    with subprocess.Popen(cmd,stdin=subprocess.PIPE) as proc:
        for n in range(frames):
            if n%300==0: print(n,'/',frames,flush=True)
            proc.stdin.write(frame(n))
        proc.stdin.close()
        if proc.wait(): raise RuntimeError('FFmpeg encoding failed')
    for file in files:
        print(file)

if __name__=='__main__':
    timing()
    energy=mix()
    if '--audio-only' in sys.argv:
        sys.exit(0)
    render=renderer(energy)
    if '--movie' in sys.argv:
        movie(render)
    else:
        stills=work/('britannia-review' if britannia else 'guardian-review' if guardian else 'review')
        stills.mkdir(exist_ok=True)
        for item in [a for a in sys.argv[1:] if not a.startswith('--')] or ['1.6','14','22','35','38.3','49.1','64','84','102.65','106','116','123','134','139','146']:
            n=round(float(item)*FPS)
            img=Image.frombytes('RGBA',(W,H),render(n)).convert('RGB')
            img.save(stills/(item+'.png'))

