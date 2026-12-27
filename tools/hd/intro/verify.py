"""Decode the deliverable and check frame count, cuts, audio sync and drift."""
import json
import re
import subprocess
import sys
import wave
from render import out, guardian, britannia, RATE, W, H, FPS, np, imageio_ffmpeg, frames, samples, t, fades

ff = imageio_ffmpeg.get_ffmpeg_exe()
review = '--review' in sys.argv
movie = out/('The Black Gate - Review.mp4' if review else 'The Black Gate.mp4')
film = str(movie)
cmd = [ff,'-hide_banner','-xerror','-i',film]
info = subprocess.run(cmd, stderr=subprocess.PIPE, encoding='utf8', errors='replace').stderr
print(info)
assert f'{W}x{H}' in info and f'{FPS} fps' in info and f'{RATE} Hz, stereo' in info
assert re.search(r'Video: h264.*yuv420p.*bt709',info)
decoded = subprocess.check_output(cmd+['-v','error','-vn','-f','s16le','-'])
audio = np.frombuffer(decoded,'<i2').reshape(-1,2)
with wave.open(str(out/'Exult mix.wav'),'rb') as wav:
    assert wav.getnframes()==samples and wav.getframerate()==RATE
    ref=np.frombuffer(wav.readframes(samples),'<i2').reshape(-1,2)
assert abs(len(audio)-samples)<=1024
# Test stereo sum in 1 s windows. The search covers +/- 200 ms,
# including AAC priming. Check for a constant offset and accumulated drift.
offsets={}
for name in ('flight','static','guardian1','voice','guardian4','outstatic','monitorslap','pan','moongate','shot','title'):
    start=round(t[name]*RATE)
    x=ref[start:start+RATE].mean(axis=1)
    y=audio[start-RATE//5:start+RATE+RATE//5].mean(axis=1)
    corr=np.fft.irfft(np.fft.rfft(y,131072)*np.fft.rfft(x,131072).conj(),131072)
    loc=int(np.argmax(corr[:len(y)-len(x)+1]))
    offset=loc-RATE//5
    measured=y[loc:loc+len(x)]
    similarity=float(np.corrcoef(x, measured)[0,1])
    print(f'{name:16} {offset:+6} samples   r={similarity:.5f}', flush=True)
    offsets[name]={'samples':offset, 'correlation':round(similarity,6)}
    assert abs(offset)<=2 and similarity>.91
# Decode every frame and test the transitions in the encoded image stream.
raw=subprocess.check_output(cmd+['-v','error','-an','-vf','scale=96:54:flags=area,format=gray','-fps_mode','passthrough','-f','rawvideo','-'])
video=np.frombuffer(raw,np.uint8).reshape(-1,54,96)
assert len(video)==frames
def at(event):
    return round(t[event]*FPS)
mean=video.mean(axis=(1,2))
print('Frames',len(video),'time',len(video)/FPS,flush=True)
assert mean[at('grove')+2:round(fades[2][0]*FPS)-1].max() < 1.5
assert mean[at('flight')]>20
assert mean[at('outnoise')+1:at('desk')].max()<2
if guardian:
    def rgb_at(seconds):
        data=subprocess.check_output([ff,'-v','error','-ss',str(seconds),'-i',film,
                                      '-frames:v','1','-pix_fmt','rgb24','-f','rawvideo','-'])
        return np.frombuffer(data,np.uint8).reshape(H,W,3)
    if britannia:
        # A clear view under the canopy, a visible butterfly, the chart and
        # a small, pale stone. Check the encoded picture in the final crops.
        meadow=rgb_at(15).astype('i2')
        r,g,b=meadow[628:747,790:1350].mean(axis=(0,1))
        assert b>r+60 and b>g+15
        r,g,b=meadow[836:913,680:1270].mean(axis=(0,1))
        assert g>b+48 and g>r+10
        for when,region in [(20.45,np.s_[530:965,580:1160]),(30,np.s_[:250,1390:1810])]:
            delta=np.abs(rgb_at(when)[region]-meadow[region]).mean(axis=2)
            assert np.count_nonzero(delta>55)>2800
        r,g,b=rgb_at(117.6)[80:840,470:1450].astype('i2').transpose(2,0,1)
        assert ((b-r>22)&(g-r>20)).mean()>.32 and ((g-b>35)&(r>70)).mean()>.22
        r,g,b=rgb_at(125)[430:785,935:1510].astype('i2').transpose(2,0,1)
        stone=(b-r>10)&(b>90)
        width=np.diff(np.percentile(np.where(stone)[1],[2,98]))[0]
        assert 205<width<340 and 25000<stone.sum()<56000
        assert r[stone].mean()>99 and b[stone].mean()>g[stone].mean()
        print('Verified pasture, butterfly flight and landing, chart and pale Orb')
    # After the branches part, the bright rim must run along both straight
    # sides and across both ends, including the corners of the opening.
    gate=rgb_at(t['shot']-.2)
    for x in (814,1106):
        assert (gate[220:776,x-6:x+6,1].max(axis=1)>105).mean()>.94
    for y in (216,780):
        assert (gate[y-6:y+6,818:1102,1].max(axis=0)>105).mean()>.94
    r,g,b=gate[230:764,830:1090].mean(axis=(0,1))
    assert r>g+110 and r>b+110
    print('Verified four straight edges and a red moongate')
    # Only the blue three-line heading should emerge from the fade.
    closing=video[at('title'):]
    full=video[at('title_full'):]
    margins=np.ones(closing.shape[1:],dtype=bool)
    margins[14:40,18:79]=False
    assert closing[:,margins].max()<=4
    for y0,y1 in [(16,26),(30,34),(36,39)]:
        assert full[:,y0:y1].max(axis=(1,2)).min()>75
    # Check the colour of each line in the full-size decoded title.
    rgb=rgb_at(t['title_full']+1)
    for y0,y1 in [(308,545),(586,689),(710,780)]:
        band=rgb[y0:y1]
        ink=band[band[:,:,2]>135]
        assert len(ink)>2500
        r,g,b=ink.mean(axis=0)
        assert r<g<b and b-r>65
    print('Verified three blue title lines on black')
else:
    assert mean[at('title_full'):].min()>25
assert mean[at('shot')+47]>130
for event in ['static','outstatic','outnoise']:
    i=at(event)
    before,after=video[i-1].astype(float),video[i].astype(float)
    jump=np.abs(before-after).mean()
    print(event,i,round(jump,3))
    assert jump>15
result={'size':[W,H], 'fps':FPS, 'frame_count':frames, 'audio_rate':RATE,
        'source_samples_per_channel':samples,'decoded_samples_per_channel':len(audio),
        'movie_size_bytes':movie.stat().st_size, 'sync':offsets}
if guardian:
    result['visual_checks']=['Rectangular red moongate','Three blue title lines on black']
if britannia:
    result['visual_checks']+=['Sky and pasture','Butterfly in flight and at rest','Cloth chart','Orb colour and scale']
(out/('Review verification.json' if review else 'Verification.json')).write_text(json.dumps(result, indent=2)+'\n')
print('Passed')

