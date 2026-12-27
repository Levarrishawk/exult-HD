"""Check the encoded victory scene, including timing against the offline mix."""
from sequence import *
import json,re,subprocess,wave
sys.path.insert(0,str(work.parent/'intro/packages'))
import imageio_ffmpeg
ff=imageio_ffmpeg.get_ffmpeg_exe()
movie=out/'The Black Gate - Endgame.mp4'
cmd=[ff,'-hide_banner','-xerror','-i',str(movie)]
info=subprocess.run(cmd,stderr=subprocess.PIPE,encoding='utf8',errors='replace').stderr
assert f'{W}x{H}' in info and '60 fps' in info and '48000 Hz, stereo' in info,info
assert re.search(r'Video: h264.*yuv420p.*bt709',info)
for _,name in chapters[:-1]:
    assert name in info,name
samples=round(end*RATE)
audio=np.frombuffer(subprocess.check_output(cmd+['-v','error','-vn','-f','s16le','-']),'<i2').reshape(-1,2)
with wave.open(str(work/'ending.wav'),'rb') as wav:
    assert wav.getnframes()==samples and wav.getframerate()==RATE
    ref=np.frombuffer(wav.readframes(samples),'<i2').reshape(-1,2)
assert abs(len(audio)-samples)<=1024
checks={}
for t in [1.,17.91,23.07,27.161,30.941,31.34,46.4,51.21,62.,67.,74.,88.,110.1]:
    start=round(t*RATE)
    x=ref[start:start+RATE].mean(axis=1)
    y=audio[start-RATE//5:start+RATE+RATE//5].mean(axis=1)
    corr=np.fft.irfft(np.fft.rfft(y,131072)*np.fft.rfft(x,131072).conj(),131072)
    offset=int(np.argmax(corr[:len(y)-len(x)+1]))
    match=float(np.corrcoef(x,y[offset:offset+len(x)])[0,1])
    checks[t]={'offset_samples':offset-RATE//5,'correlation':round(match,6)}
    assert abs(offset-RATE//5)<=2 and match>.91,checks[t]
print('Audio alignment',checks)
packed=subprocess.check_output(cmd+['-v','error','-an','-vf','scale=96:54:flags=area,format=gray',
                                    '-fps_mode','passthrough','-f','rawvideo','-'])
video=np.frombuffer(packed,'u1').reshape(-1,54,96)
assert len(video)==frames
def still(t):
    return video[round(FPS*t)]
assert max(still(0).max(),video[-1].max())<6
for t in [2,6,11,15.5]:
    cam,aim=camera(t)
    x,y,d=cam
    u1,v1=(np.array([-138-x,-237-y])/d-aim)*1100*54/941+[48,27]
    u2,v2=(np.array([138-x,193-y])/d-aim)*1100*54/941+[48,27]
    j,k,l,m=[round(a) for a in [u1,v1,u2,v2]]
    shot=still(t)
    # Test all four dark corners and the lit wall beyond both long edges.
    slab=shot[k+1:m-1,j+1:l-1]
    print('Gate at',t,slab.shape,'maximum luma',slab.max(), 'interior mean',slab.mean())
    assert slab.max()<64 and slab.mean()<25 and m-k>l-j
    assert shot[k+2:m-2,j-3:j-1].mean()>slab.mean()+10
    assert shot[k+2:m-2,l+1:l+3].mean()>slab.mean()+10
assert still(31.4).mean()>still(27.5).mean()*1.3
for a,b,kind,rows in lines:
    frame=still((a+b)/2)
    region=frame[45:50] if kind=='sub' else frame[8:46]
    assert region.max()>56,(a,region.max())
for a,b in [(2,35.26),(46.65,75.)]:
    for j in range(round(a*FPS),round(b*FPS),30):
        assert np.abs(video[j].astype(float)-video[j+12]).mean()>.04,j
report=dict(size=[W,H],fps=FPS,frames=len(video),seconds=len(video)/FPS,chapters=len(chapters)-1,
            rate=RATE,source_samples=samples,decoded_samples=len(audio),bytes=movie.stat().st_size,
            sync=checks,checks=['Rectangular monolith','Shattering flash','Subtitles and epilogue','Fades and motion'])
(out/'Verification.json').write_text(json.dumps(report,indent=2)+'\n')
print('Verified',len(video),'frames and',len(audio),'stereo samples')

