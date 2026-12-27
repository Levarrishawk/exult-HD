"""Mix unretimed SI audio and stream the same frames to both MP4 encoders."""
import csv
import subprocess
import wave
import imageio_ffmpeg
import numpy as np
from cues import cap, out, work, ms, fps, frames, rate

chapters = [
    ('start','Lord British Presents'), ('keep','The Storm'),
    ('room','The Report'), ('scroll','The Enchanted Scroll'),
    ('message','The Guardian'), ('sea','The Voyage'),
    ('pillars','The Pillars'), ('overhead','The Crossing'),
    ('title','Ultima VII - Part Two')]
mixfile=work/'Serpent Isle mix.wav'

def mix():
    n=ms['end']*(rate//1000)
    clock=np.arange(n)/rate
    def channel(name, points):
        pcm=np.fromfile(cap/(name+'.pcm'),dtype='<i2').reshape((n,2))
        gain=np.interp(clock,*zip(*points))
        return pcm*gain[:,None]/32768.
    # Both thunderclaps share the speech bus in Exult.
    dialogue=channel('voices',[(0,.25),(16,.25),(19,1.25),(23.92,1.25),
        (24.24,1.1),(34.75,1.1),(35.3,1.23),(37.45,1.23),(38.27,1.13),
        (58,1.13),(60,1.09)])
    score=channel('score',[(0,4.25),(16.9,4.25),(19,3.45),(21.7,3.45),
        (22.6,2.65),(36.7,2.65),(38.15,2.4),(55.4,2.4),(57.8,3.4),
        (59.6,3.4),(60.45,2.46),(66,2.46),(67.75,4.),(79.6,4.),(81.,0.)])
    audio=dialogue+score
    hot=np.abs(audio)>.73
    audio[hot]=np.sign(audio[hot])*(.73+.163*np.tanh((np.abs(audio[hot])-.73)/.163))
    print('Mix peak %.2f dBFS, %.4f%% limited'%(20*np.log10(np.max(np.abs(audio))),100*hot.mean()))
    with wave.open(str(mixfile),'wb') as f:
        f.setparams((2,2,rate,0,'NONE','NONE'))
        f.writeframes(np.rint(audio*32767).astype('<i2').tobytes())
        f.writeframes(bytes(4*(frames*rate//fps-n)))

def metadata():
    with (out/'Cues.csv').open('w',encoding='utf-8',newline='') as f:
        writer=csv.writer(f)
        writer.writerow(['Cue','Milliseconds','Nearest frame (60 fps)','Sample (48 kHz)'])
        for name,x in ms.items():
            writer.writerow([name,x,round(x*fps/1000),x*rate//1000])
    with (work/'chapters.txt').open('w',encoding='utf-8') as f:
        f.write(';FFMETADATA1\n')
        for (a,name),(b,_) in zip(chapters,chapters[1:]+[('end','')]):
            f.write(f'[CHAPTER]\nTIMEBASE=1/1000\nSTART={ms[a]}\nEND={ms[b]}\ntitle={name}\n')

def movie(draw):
    mix()
    metadata()
    cmd=[imageio_ffmpeg.get_ffmpeg_exe(),'-hide_banner','-loglevel','error','-y',
        '-f','rawvideo','-pixel_format','rgba','-video_size','1920x1080',
        '-framerate',str(fps),'-i','pipe:0','-i',str(mixfile),'-i',str(work/'chapters.txt')]
    for name,q,target,peak,buff,audio in [
            ('Introduction','15','18M','54M','108M','320k'),
            ('Review','24','7M','12M','24M','192k')]:
        cmd+=['-map','0:v','-map','1:a','-map_chapters','2',
            '-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
            '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
            '-c:v','h264_nvenc','-preset','p6','-tune','hq','-rc','vbr','-cq',q,'-b:v',target,
            '-maxrate',peak,'-bufsize',buff,'-spatial-aq','1','-temporal-aq','1','-bf','3','-g','120',
            '-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1',
            '-c:a','aac','-b:a',audio,'-movflags','+faststart',
            '-metadata','title=Ultima VII Part Two | Serpent Isle | Introduction',
            str(out/f'Serpent Isle - {name}.mp4')]
    with subprocess.Popen(cmd,stdin=subprocess.PIPE) as proc:
        for n in range(frames):
            if n%240==0: print(n,'/',frames,flush=True)
            proc.stdin.write(draw(n))
        proc.stdin.close()
        if proc.wait(): raise RuntimeError('Encoding failed')
    print('Finished', frames, 'frames in',out)
