"""Log BG intro cues and Exult's own output on one offline 48 kHz clock.

Run from a built Windows Exult tree. Only creates files under .hd-work/intro.
The C++ additions are applied to two disposable translation units.
"""
from pathlib import Path
import os
import argparse
import re
import shutil
import subprocess

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--soundfont',type=Path,help='Use FluidSynth with this local instrument bank.')
parser.add_argument('--run-only',action='store_true',help='Reuse the built capture executable.')
args = parser.parse_args()

work = Path('.hd-work/intro')
build = work/'build'
probe = work/'capture'/'Intro.exe'
cap = work/('capture-gs' if args.soundfont else 'capture')
for folder in [build, probe.parent, cap, cap/'gamedat', cap/'saves']:
    folder.mkdir(parents=True, exist_ok=True)


def edit(text, original, replacement):
    if text.count(original) != 1:
        raise ValueError(f'Expected a single occurrence of {original!r} in this revision.')
    return text.replace(original, replacement)


# Keep the SDL dummy stream paused. Instead of an asynchronous device callback
# the scene clock requests exactly 48 samples per millisecond from the mixer.
mixer = Path('audio/AudioMixer.cc').read_text(encoding='utf8')
mixer = edit(mixer, 'using namespace Pentagram;', r'''using namespace Pentagram;
void (*pump_intro)(sint16*, uint32) = nullptr;
FILE *score_output = nullptr;
''')
mixer = edit(mixer, 'device->unpause();', r'''
        if(sample_rate != 48000 || !stereo) std::_Exit(20);
        pump_intro = [](sint16* block, uint32 bytes) {
            get_instance()->MixAudio(block, bytes);
        };''')
mixer = edit(mixer, 'midi->produceSamples(stream, bytes);', r'''midi->produceSamples(stream, bytes);
        if(score_output) {
            if(fwrite(stream, 1, bytes, score_output) != bytes) std::_Exit(21);
            std::memset(stream, 0, bytes); // isolate effects + speech
        }''')
(build/'mix.cc').write_text(mixer, encoding='utf8')

clock = r'''
extern void (*pump_intro)(sint16*, uint32);
extern FILE *score_output;
namespace {
    unsigned int playhead = 0;
    FILE *timeline = nullptr, *voice_output = nullptr;
    void mark(const char *id, int value = 0, int second = 0) {
        fprintf(timeline, "%u,%s,%d,%d\n", playhead, id, value, second);
        fflush(timeline);
    }
    void advance(int ms) {
        if(!pump_intro || playhead > 300000 || ms < 0) std::_Exit(23);
        sint16 samples[960];
        while(ms > 0) {
            const int step = std::min(ms, 10);
            const size_t bytes = step*48*4;
            pump_intro(samples, bytes);
            if(fwrite(samples, 1, bytes, voice_output) != bytes) std::_Exit(24);
            ms -= step;
            playhead += step;
        }
    }
    int scene_wait(int ms, int = 0, int ncol = 0, int = 0) {
        // Preserve wait_delay's interval rounding, without OS clock jitter.
        const int interval = ncol == 0 ? 50 : 10;
        advance(ms > 2*interval ? ms/interval*interval : std::max(ms,1));
        return 0;
    }
    void begin_capture() {
        timeline = fopen("events.csv","w");
        voice_output = fopen("sound.pcm","wb");
        score_output = fopen("score.pcm","wb");
        if(!timeline || !voice_output || !score_output) std::_Exit(25);
        fprintf(timeline, "ms,event,a,b\n");
        Audio::get_ptr()->set_effects_enabled(true);
        mark("presents");
    }
    void end_capture() {
        mark("title_full");
        advance(6000);
        mark("end");
        std::fflush(nullptr);
        std::_Exit(0);
    }
}
'''
source = Path('gamemgr/bggame.cc').read_text(encoding='utf8')
start = source.index('#define WAITDELAY(')
end = source.index('void BG_Game::show_journey_failed')
s = source[start:end]
s = s.replace('SDL_GetTicks()', 'playhead').replace('wait_delay(', 'scene_wait(')
s = s.replace('win->ShowFillGuardBand();', '')  # offline, no screen presentation
s = edit(s, 'WAITDELAY(1500);    // - give', 'begin_capture();    // - give')
# Palette fades show both endpoints, one frame per 20 ms, with a final
# inclusive wait. Omit the initial 1.5 s of silence before the first card.
s = re.sub(r'pal->fade_(in|out)\((\w+)\);', r'mark("fade_\1", \2); advance((\2 + 1)*20+1);', s)
s = edit(s, 'advance((60 + 1)*20+1);','advance((60 + 1)*20+1); end_capture();')
for marker, statement in [
        ('grove', 'Audio::get_ptr()->start_music(bird_song_midi'),
        ('flight', 'frame        = 0;'),
        ('perch','// Finally, let it flutter'), ('static', 'Audio::get_ptr()->play_sound_effect(sfxfile, INTROSFX_MT32_FLX_INTRO_MT_STATIC1_WAV);'),
        ('current','Audio::get_ptr()->start_music(guardian_midi'),
        ('rise','// Actual appearance'), ('voice','const SpeechManager mngr(INTROSND'),
        ('voice_end','WAITDELAYCYCLE6(1000)'),
        ('desk','Audio::get_ptr()->start_music(home_song_midi'),
        ('hit','Hand_Handler hand(this'), ('amiss','// "Something is obviously amiss"'),
        ('pan','// scroll right'), ('tilt','// scroll down'),('orb','// "It has opened gateways'),
        ('stones','// "Behind your house'),('branches','// Bushes move'),('title','Audio::get_ptr()->start_music(menu_midi')]:
    s = edit(s, statement, f'mark("{marker}");\n\t\t{statement}')
s = re.sub(r'Audio::get_ptr\(\)->play_sound_effect\(sfxfile, INTROSFX_MT32_FLX_INTRO_MT_(\w+)_WAV\);',
           lambda m: 'mark("'+m[1].lower()+'"); '+m[0], s)
s = edit(s, 'DrawButterfly(x, y, frame, delay,', 'mark("wing", x, y); DrawButterfly(x, y, frame, delay,')
s = edit(s, 'lipsync.translate_code(next_code,', 'mark("phoneme", next_code, next_time); lipsync.translate_code(next_code,')
s = edit(s, 'if (i > 75 && i < 194) {', 'if(i==76) {mark("memory");} if(i==194) {mark("pan_end");} if (i > 75 && i < 194) {')
s = edit(s, 'if ((40 > i)', 'if(i==38) {mark("question");} if(i==-100) {mark("path");} if ((40 > i)')
s = edit(s, 'const HandlerScriptOps currOp   = HandlerScript[scriptPosition];',
         'const HandlerScriptOps currOp = HandlerScript[scriptPosition]; mark("monitor", scriptPosition, currOp);')
(build/'scene.cc').write_text(source[:start]+clock+s+source[end:], encoding='utf8')

# Use the same object set as the local HD build, without modifying the
# regular executable. Existing HD overrides can be replaced by regular objs.
extras = {'gamewin.o':'.hd-work/magic/gamewin.o', 'imagewin/ibuf8.o':'.hd-work/guardian/ibuf8.o'}
extras = {k:v for k,v in extras.items() if Path(v).is_file() and Path(v).stat().st_mtime >= Path(k).with_suffix('.cc').stat().st_mtime}
makefile = '''include Makefile.mingw
B := .hd-work/intro/build
$(B)/%.o: $(B)/%.cc
\t$(CXX) $(CXXFLAGS) $(CPPFLAGS) -UUSE_GAME_MOVIES -c -o $@ $<
ENGINE_OBJECTS := '''+' '.join(extras.values())+''' $(filter-out gamemgr/bggame.o audio/AudioMixer.o '''+' '.join(extras)+''',$(OBJS))
.hd-work/intro/capture/Intro.exe: $(B)/mix.o $(B)/scene.o
\t$(CXX) $(LDFLAGS) -o $@ $^ $(ENGINE_OBJECTS) $(LIBS)
'''
(build/'probe.mak').write_text(makefile)
profile = Path('.hd-work/Trinsic')
cfg = (profile/'trinsic.cfg').read_text(encoding='utf8')
cfg = re.sub(r'\s*<hd_pack>.*?</hd_pack>', '', cfg)
cfg = re.sub(r'\s*<intro_movie>.*?</intro_movie>', '', cfg)
cfg = re.sub(r'\s*<endgame_movie>.*?</endgame_movie>', '', cfg)
for tag, value in dict(skip_splash='no', driver='FMOpl', sample_rate=48000, scale=2, volume_FMOpl=70, sfx_volume=75, speech_volume=85).items():
    cfg = re.sub(fr'<{tag}>.*?</{tag}>', f'<{tag}>{value}</{tag}>', cfg)
cfg = re.sub(r'(<audio>.*?</audio>)',lambda m:m[0].replace('<enabled>no</enabled>', '<enabled>yes</enabled>'),cfg,flags=re.S)
cfg = re.sub(r'<display>.*?</display>', '<display><width>640</width><height>400</height></display>',cfg,count=1,flags=re.S)
if args.soundfont:
    bank = args.soundfont.resolve(strict=True)
    with bank.open('rb') as sf:
        if sf.read(12)[8:] != b'sfbk':
            raise ValueError('A local SoundFont bank is required')
    cfg = edit(cfg, '<driver>FMOpl</driver>', f'''<driver>FluidSynth</driver>
      <fluidsynth_soundfont>{bank.as_posix()}</fluidsynth_soundfont>
      <volume_FluidSynth>90</volume_FluidSynth>
      <convert_FluidSynth>gs</convert_FluidSynth>''')
(cap/'intro.cfg').write_text(cfg, encoding='utf8')
shutil.copytree(profile/'data',cap/'data',dirs_exist_ok=True,
                ignore=shutil.ignore_patterns('bg-intro.mp4', 'bg-intro-*.tmp',
                                              'bg-endgame.mp4', 'bg-endgame-*.tmp'))
env = os.environ.copy()
msys = Path('.hd-work/msys64').resolve()
env.update(MSYSTEM='UCRT64', MSYSTEM_PREFIX='/ucrt64', SDL_VIDEO_DRIVER='dummy',
           SDL_AUDIO_DRIVER='dummy', SDL_RENDER_DRIVER='software')
env['PATH'] = os.pathsep.join(map(str,[msys/'ucrt64/bin',msys/'usr/bin',env['PATH']]))
if not args.run_only:
    with (build/'make.log').open('w') as log:
        subprocess.run([msys/'usr/bin/make.exe', '-f', build/'probe.mak', '-j4','-s',
                        'SDL_CFLAGS=', 'ZIP_CFLAGS=-DHAVE_ZIP_SUPPORT', 'MT32EMU_CFLAGS=',
                        'ES_INCLUDES=', 'USE_CONSOLE=1',
                        probe.as_posix()], env=env, stdout=log, stderr=subprocess.STDOUT, check=True)
with (cap/'run.log').open('w') as log:
    subprocess.run([str(probe.resolve()),'-p','-c','intro.cfg','--fov'],
                   cwd=cap,env=env,stdout=log,stderr=subprocess.STDOUT,timeout=300,check=True)
if args.soundfont and 'Loaded sound font' not in (cap/'run.log').read_text(errors='replace'):
    raise RuntimeError('FluidSynth did not load the requested bank. See capture-gs/run.log')
print('Capture complete', (cap/'events.csv').read_text().splitlines()[-1])

