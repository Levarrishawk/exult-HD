"""Record only the local Serpent Isle intro audio using Exult's own mixer."""
import os,sys,subprocess,re
from cues import *

os.chdir(root)
for s in ['si-gamedat','si-saves','saves','gamedat']:(cap/s).mkdir(exist_ok=True)
bank=root/'.hd-work/intro/capture-gs/intro.cfg'
cfg=bank.read_text().replace('<extended_intro>yes','<extended_intro>no')
cfg=cfg.replace('<data_path>./data','<data_path>../../Serpent-Isle/data')
assert 'FluidSynth' in cfg and '<sample_rate>48000' in cfg
(cap/'offline.cfg').write_text(cfg)
build=work/'build'
engine=Path('gamemgr/sigame.cc').read_text()
a=engine.index('void SI_Game::play_intro() {')
b=engine.index('Shape_frame* SI_Game::get_menu_shape()',a)
h=r'''
extern void (*pump_intro)(sint16*, uint32);
extern FILE *score_output;
void SI_Game::play_intro() {
    Audio* audio=Audio::get_ptr();
    audio->stop_music();
    if (!pump_intro || !audio->get_midi()) std::_Exit(31);
    audio->get_midi()->set_timbre_lib(MyMidiPlayer::TIMBRE_LIB_INTRO);
    FILE* voice=fopen("voices.pcm","wb");
    score_output=fopen("score.pcm","wb");
    if (!voice || !score_output) std::_Exit(32);
    int position=0;
    auto until=[&](int stamp) {
        while (position<stamp) {
            const int n=std::min(10,stamp-position);
            sint16 data[960];
            pump_intro(data,n*192);
            if (fwrite(data,192,n,voice)!=size_t(n)) std::_Exit(33);
            position+=n;
        }
    };
    auto say=[&](int index) {
        const U7multiobject voc(INTRO_DAT,PATCH_INTRO,index);
        size_t length;
        auto bytes=voc.retrieve(length);
        if(index==15) audio->copy_and_play_sfx(bytes.get()+8,length-8,false);
        else audio->copy_and_play_speech(bytes.get()+8,length-8,false);
    };
'''
h+=f'    until({ms["keep"]}); audio->start_music(R_SINTRO,0,false);\n'
for label,n in zip(['keep','storm','liege','report','answer','back','message','fear'],[15,15,16,17,18,19,20,21]):
    h+=f'    until({ms[label]}); say({n});\n'
h+='    until(%d); std::fflush(nullptr); std::_Exit(0);\n}\n\n'%ms['end']
(build/'si.cc').write_text(engine[:a]+h+engine[b:])
# Use a private mixer object and the existing Windows build's engine objects.
mixer=Path('.hd-work/intro/build/mix.cc')
assert 'pump_intro' in mixer.read_text()
(build/'capture.mak').write_text('''include Makefile.mingw
DUB=.hd-work/si-intro/build
CPPFLAGS := $(subst -isystem $(CURDIR)/.hd-work/msys64/ucrt64/include , ,$(CPPFLAGS) )
CXXFLAGS := $(subst -isystem $(CURDIR)/.hd-work/msys64/ucrt64/include , ,$(CXXFLAGS) )
$(DUB)/si.o: $(DUB)/si.cc
\t$(CXX) $(CXXFLAGS) $(CPPFLAGS) -c -o $@ $<
$(DUB)/mix.o: .hd-work/intro/build/mix.cc
\t$(CXX) $(CXXFLAGS) $(CPPFLAGS) -c -o $@ $<
$(DUB)/Capture.exe: $(DUB)/si.o $(DUB)/mix.o
\t$(CXX) $(LDFLAGS) -o $@ $^ $(filter-out gamemgr/sigame.o audio/AudioMixer.o,$(OBJS)) $(LIBS)
''')
msys=Path('.hd-work/msys64').resolve()
env=dict(os.environ,MSYSTEM='UCRT64',MSYSTEM_PREFIX='/ucrt64',SDL_VIDEO_DRIVER='dummy',
         SDL_AUDIO_DRIVER='dummy',SDL_RENDER_DRIVER='software')
env['PATH']=os.pathsep.join(map(str,[msys/'ucrt64/bin',msys/'usr/bin',env['PATH']]))
if '--run' not in sys.argv:
    with (build/'compile.log').open('w') as log:
        subprocess.run([msys/'usr/bin/make.exe','-f',build/'capture.mak','-s','-j2',
                        'SDL_CFLAGS=','ZIP_CFLAGS=-DHAVE_ZIP_SUPPORT','MT32EMU_CFLAGS=',
                        'ES_INCLUDES=','USE_CONSOLE=1','.hd-work/si-intro/build/Capture.exe'],
                       stdout=log,stderr=subprocess.STDOUT,env=env,check=True)
if '--build' not in sys.argv:
    with (cap/'audio.log').open('w') as log:
        subprocess.run([str(build/'Capture.exe'),'-p','-c','offline.cfg','--ss'],
                       cwd=cap,env=env,stdout=log,stderr=subprocess.STDOUT,timeout=90,check=True)
    assert 'Loaded sound font' in (cap/'audio.log').read_text(errors='replace')
    assert all((cap/(name+'.pcm')).stat().st_size==ms['end']*192 for name in ('score','voices'))
    print('Captured original SI score and recordings.')

