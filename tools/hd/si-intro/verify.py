"""Decode both exports, measure audio alignment and check key visual cues."""
import json
import re
import sys
import subprocess
import wave
from concurrent.futures import ThreadPoolExecutor
from cues import *
sys.path[:0]=[str(work.parent/'intro/packages'),str(code.parent/'intro')]
from export import chapters, mixfile
from titles import subtitles
import numpy as np
import imageio_ffmpeg

ff=imageio_ffmpeg.get_ffmpeg_exe()
samples=frames*rate//fps
with wave.open(str(mixfile),'rb') as wav:
    assert wav.getnframes()==samples and wav.getframerate()==rate
    ref=np.frombuffer(wav.readframes(samples),'<i2').reshape(-1,2)

def verify(movie):
    cmd=[ff,'-hide_banner','-xerror','-i',str(movie)]
    info=subprocess.run(cmd,stderr=subprocess.PIPE,encoding='utf8',errors='replace').stderr
    assert '1920x1080' in info and '60 fps' in info and '48000 Hz, stereo' in info,info
    assert re.search(r'Video: h264.*yuv420p.*bt709',info)
    for _,name in chapters:
        assert name in info,name
    audio=np.frombuffer(subprocess.check_output(cmd+['-v','error','-vn','-f','s16le','-']),'<i2').reshape(-1,2)
    assert abs(len(audio)-samples)<=1024
    checks={}
    for stamp in [t['keep'],t['storm'],19.0,t['liege'],t['report'],t['route'],t['answer'],
                  t['back'],t['message'],42.0,52.0,t['fear'],65.,68.,77.]:
        start=round(stamp*rate)
        x=ref[start:start+rate].mean(axis=1)
        y=audio[start-rate//5:start+rate+rate//5].mean(axis=1)
        corr=np.fft.irfft(np.fft.rfft(y,131072)*np.fft.rfft(x,131072).conj(),131072)
        offset=int(np.argmax(corr[:len(y)-len(x)+1]))
        match=float(np.corrcoef(x,y[offset:offset+len(x)])[0,1])
        checks[round(stamp,3)]={'offset_samples':offset-rate//5,'correlation':round(match,6)}
        assert abs(offset-rate//5)<=2 and match>.91,(stamp,checks[round(stamp,3)])
    print(movie.name,'audio checked',flush=True)
    packed=subprocess.check_output(cmd+['-v','error','-an','-vf','scale=96:54:flags=area,format=rgb24',
                                        '-fps_mode','passthrough','-f','rawvideo','-'])
    video=np.frombuffer(packed,'u1').reshape(-1,54,96,3)
    assert len(video)==frames
    def still(secs):return video[round(fps*secs)].astype(float)
    assert max(still(0).max(),video[-1].max())<6
    for a,b,rows in subtitles:
        region=still((a+b)/2)[42:49,8:-8,:]
        assert region.mean(axis=2).max()>60,(a,region.max())
    for sec in [23,29,36,41,48,54,63,71,77]:
        motion=np.abs(still(sec)-still(sec+.25)).mean()
        assert motion>.07,(sec,motion)
    assert still(79.4).mean()>233
    assert still(79.55).mean()<4
    for sec in [40.,46.,55.]:
        r,g,b=still(sec)[10:38,38:58].mean(axis=(0,1))
        assert r>g*2 and r>b*2 and r>85,(sec,r,g,b)
    for sec in [62.,71.,76.,81.6]:
        r,g,b=still(sec).mean(axis=(0,1))
        assert b>r*1.15,(sec,r,g,b)
    assert still(81.6)[:8].max()<7
    report=dict(file=movie.name,size=[1920,1080],fps=fps,frames=len(video),seconds=len(video)/fps,
                chapters=len(chapters),rate=rate,mix_samples=samples,decoded_samples=len(audio),
                bytes=movie.stat().st_size,sync=checks,
                checks=['Captions','Shot motion','Guardian effect','Sea and ice','Flash','Title and fades'])
    print('Checked',movie.name,len(video),'frames and',len(audio),'stereo samples')
    return report

if __name__=='__main__':
    with ThreadPoolExecutor(2) as pool:
        files=[out/f'Serpent Isle - {key}.mp4' for key in ['Introduction','Review']]
        reports=list(pool.map(verify,files))
    (out/'Verification.json').write_text(json.dumps(reports,indent=2)+'\n')
    times=[2.4,5.38,13.6,23.6,27,34.9,36.6,44.5,53.7,62,67,72,76.6,78.8,81.6]
    pick='+'.join(f'eq(n,{round(stamp*fps)})' for stamp in times)
    sheet=f"select='{pick}',scale=512:288:flags=lanczos,tile=3x5:padding=3:color=black"
    subprocess.run([ff,'-loglevel','error','-y','-i',str(files[0]),'-vf',sheet,
                    '-frames:v','1','-q:v','2',str(out/'Preview.jpg')],check=True)
