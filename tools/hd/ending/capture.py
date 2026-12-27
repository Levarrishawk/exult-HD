"""Play the user's installed ENDGAME.DAT and ENDSCORE.XMI through Exult's offline mixer."""
from pathlib import Path
import os, shutil, subprocess, sys

root = Path(__file__).resolve().parents[3]
os.chdir(root)
stage = Path('.hd-work/Trinsic')
work = Path('.hd-work/ending')
cap = work/'capture'
for p in ('data','gamedat','saves','si-gamedat','si-saves'):
    (cap/p).mkdir(parents=True,exist_ok=True)
for f in (stage/'data').glob('*.flx'):
    shutil.copy2(f,cap/'data'/f.name)
cfg = Path('.hd-work/intro/capture-gs/intro.cfg').read_text()
assert 'FluidSynth' in cfg and '<sample_rate>48000' in cfg and '<intro_movie>' not in cfg
(cap/'ending.cfg').write_text(cfg)

# Use the same paused AudioMixer translation unit and GS bank as the intro.
# Exercise the normal ENDSCORE_XMI conversion and game speech decoders.
code = Path('gamemgr/bggame.cc').read_text()
start = code.index('void BG_Game::end_game(')
code = code[:start]+r'''
extern void (*pump_intro)(sint16*, uint32);
extern FILE *score_output;
static void render_ending() {
    auto* audio = Audio::get_ptr();
    audio->stop_music();
    auto* midi = audio->get_midi();
    if (!pump_intro || !midi) std::_Exit(31);
    midi->set_timbre_lib(MyMidiPlayer::TIMBRE_LIB_ENDGAME);
    FILE* voice = fopen("voice.pcm","wb");
    score_output = fopen("score.pcm","wb");
    if (!voice || !score_output) std::_Exit(32);
    int position = 0;
    const auto until = [&](int end) {
        while (position < end) {
            sint16 samples[960];
            const int step = std::min(10,end-position);
            pump_intro(samples,step*192);
            if (fwrite(samples,192,step,voice) != size_t(step)) std::_Exit(33);
            position += step;
        }
    };
    ExVoiceBuffer a(ENDGAME,PATCH_ENDGAME,7);
    ExVoiceBuffer b(ENDGAME,PATCH_ENDGAME,8);
    ExVoiceBuffer c(ENDGAME,PATCH_ENDGAME,9);
    audio->start_music(ENDSCORE_XMI,1,false);
    until(27161);
    a.play_it();
    until(30941);
    audio->start_music(ENDSCORE_XMI,2,false);
    b.play_it();
    until(46400);
    c.play_it();
    until(116400);
    std::fflush(nullptr);
    std::_Exit(0);
}
''' + code[start:]
code=code.replace('void BG_Game::play_intro() {','static void render_ending();\nvoid BG_Game::play_intro() {\n render_ending();',1)
(cap/'scene.cc').write_text(code,encoding='utf8')
(cap/'capture.mak').write_text('''include .hd-work/menu/build.mak
CAP=.hd-work/ending/capture
$(CAP)/Ending.exe: $(CAP)/scene.o .hd-work/intro/build/mix.o menulist.o $(M)/imagewin.o $(M)/font.o $(M)/mouse.o $(M)/iwin8.o $(M)/game.o $(filter-out audio/AudioMixer.o,$(MENUCORE))
\t$(CXX) $(LDFLAGS) -o $@ $^ $(LIBS)
$(CAP)/scene.o: $(CAP)/scene.cc
\t$(CXX) $(CXXFLAGS) $(CPPFLAGS) -c -o $@ $<
''')
msys=Path('.hd-work/msys64').resolve()
env=dict(os.environ,MSYSTEM='UCRT64',MSYSTEM_PREFIX='/ucrt64',SDL_VIDEO_DRIVER='dummy',
         SDL_AUDIO_DRIVER='dummy',SDL_RENDER_DRIVER='software')
env['PATH']=os.pathsep.join(map(str,[msys/'ucrt64/bin',msys/'usr/bin',env['PATH']]))
if '--run' not in sys.argv:
    with (cap/'build.log').open('w') as log:
        subprocess.run([msys/'usr/bin/make.exe','-f',cap/'capture.mak','-s','-j4',
                        'SDL_CFLAGS=','ZIP_CFLAGS=-DHAVE_ZIP_SUPPORT','MT32EMU_CFLAGS=',
                        'ES_INCLUDES=','USE_CONSOLE=1',(cap/'Ending.exe').as_posix()],
                       stdout=log,stderr=subprocess.STDOUT,env=env,check=True)
if '--build' not in sys.argv:
    with (cap/'audio.log').open('w') as log:
        subprocess.run([str((cap/'Ending.exe').resolve()),'-p','-c','ending.cfg','--fov'],
                       cwd=cap,env=env,stdout=log,stderr=subprocess.STDOUT,timeout=120,check=True)
    assert 'Loaded sound font' in (cap/'audio.log').read_text(errors='replace')
    for name in ('score','voice'):
        assert (cap/(name+'.pcm')).stat().st_size==116400*192
    print('Captured the ending in stereo at 48 kHz')

