// SPDX-License-Identifier: GPL-2.0-or-later
// Test-only executable. Reuse the isolated release objects, inserting SDL
// input, weather snapshots and captures into private copies of the sources.
import {execFileSync} from 'node:child_process';
import {copyFileSync,existsSync,mkdtempSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {join,resolve,delimiter} from 'node:path';
import assert from 'node:assert/strict';
import {launchers,verifyGui,verifyLaunchers} from './unified-launchers.mjs';
const work=resolve(import.meta.dirname,'../../.hd-work');
const folder=process.env.HD_STAGE??'Ultima-VII-HD';
const stage=join(work,folder);
const build=resolve(process.env.HD_BUILD??join(work,'unified-build'));
const msys=resolve(process.env.HD_MSYS??join(work,'msys64'));
const env={...process.env,MSYSTEM:'UCRT64',MSYSTEM_PREFIX:'/ucrt64',
    PATH:[join(msys,'ucrt64/bin'),join(msys,'usr/bin'),process.env.PATH].join(delimiter)};
const read=path=>readFileSync(path,'utf8');
function patch(file,name,edits) {
    let body=read(join(build,file)).replaceAll('\r\n','\n');
    for (const [from,to] of edits) {
        assert.equal(body.split(from).length,2,from);
        body=body.replace(from,()=>to);
    }
    writeFileSync(join(build,name+'.cc'),body);
}
if (!process.argv.includes('--run')) {
    patch('exult.cc','check-main',[
        ['#include "exult.h"','#include "exult.h"\n#include "gameclk.h"\n#include "hd_world_lights.h"\n#include "win32/intro_movie.h"\n#include "conversation.h"\n#include "spellbook.h"\n#include "Spellbook_gump.h"\n#include <fstream>'],
        ['int main(int argc, char* argv[]) {','#include "jawbone.h"\n#include "Jawbone_gump.h"\n#include "hd_speech.h"\n#include <windows.h>\nint test_weather = 0, test_passes = 0;\nstd::string test_frame;\nint main(int argc, char* argv[]) {\nif (!std::ifstream("disposable.test")) return 10;'],
        ['std::atexit(do_cleanup_output);',String.raw`std::atexit(do_cleanup_output);
        if (!SDL_getenv("EXULT_HD_LAUNCHER") || GetConsoleWindow() || GetConsoleCP()) return 20;
        std::ofstream("test.log",std::ios::app) << "native GUI without console" << std::endl;`],
        ['\t\tSetIcon();',String.raw`        SetIcon();
        auto* test_window = gwin->get_win()->get_screen_window();
        if (std::string(SDL_GetWindowTitle(test_window)) != "Ultima VII HD Remaster") std::_Exit(22);
        if (SDL_getenv("HD_TEST_BRAND")) {
            const auto props = SDL_GetWindowProperties(test_window);
            const auto hwnd = static_cast<HWND>(SDL_GetPointerProperty(props, SDL_PROP_WINDOW_WIN32_HWND_POINTER, nullptr));
            wchar_t title[128]{};
            if (!hwnd || !GetWindowTextW(hwnd, title, 128) || std::wstring(title) != L"Ultima VII HD Remaster") std::_Exit(23);
            std::ofstream log("test.log",std::ios::app);
            log << SDL_GetWindowTitle(test_window) << std::endl;
            for (int kind : {ICON_SMALL, ICON_BIG}) {
                const auto icon = reinterpret_cast<HICON>(SendMessageW(hwnd, WM_GETICON, kind, 0));
                ICONINFO info{};
                BITMAP bitmap{};
                if (!icon || !GetIconInfo(icon,&info) || !GetObjectW(info.hbmColor,sizeof(bitmap),&bitmap)) std::_Exit(24);
                DeleteObject(info.hbmColor);
                DeleteObject(info.hbmMask);
                if (bitmap.bmWidth != GetSystemMetrics(kind == ICON_SMALL ? SM_CXSMICON : SM_CXICON)) std::_Exit(25);
                log << (kind == ICON_SMALL ? "Caption" : "Task switcher") << " icon " << bitmap.bmWidth << "x" << bitmap.bmHeight << std::endl;
            }
            std::_Exit(0);
        }`],
        ['game->show_menu(arg_nomenu)','game->show_menu(!(SDL_getenv("HD_TEST_ALPHA") && GAME_SI))'],
        ['\t\tHandle_events();',read(join(import.meta.dirname,'unified-probe.inc'))]
    ]);
    // Record the requesting shape and relative call sites on invalid frame
    // reads. Resolve the offsets against the test binary, never the player.
    patch('shapes/vgafile.cc','check-vga',[
        ['#include "palette.h"','#include "palette.h"\n#include <fstream>\n#include <windows.h>'],
        ['return store_frame(std::move(frame), framenum);',String.raw`if (framenum < 0 || size_t(framenum) >= frames.size()) {
            std::ofstream out("shape-trace.txt",std::ios::app);
            out << shapenum << " frame " << framenum << " of " << frames.size() << std::hex;
            void* calls[16]{};
            const auto count=CaptureStackBackTrace(0,16,calls,nullptr);
            for (int i=0;i<count;++i)
                out << ' ' << reinterpret_cast<uintptr_t>(calls[i])-reinterpret_cast<uintptr_t>(GetModuleHandleW(nullptr));
            out << std::endl;
        }
        return store_frame(std::move(frame), framenum);`]
    ]);
    patch('menulist.cc','check-menu',[
        ['#include "menulist.h"','#include "menulist.h"\n#include <fstream>\nbool test_menu_frame=false;'],
        ['// redraw mouse if visible','if (test_menu_frame) return 1;\n        // redraw mouse if visible'],
        ['while (SDL_PollEvent(&event)) {',String.raw`static bool pressed = false;
        if (!pressed) {
            const bool second = std::ifstream("switch.test").good();
            if (!second) std::ofstream("switch.test") << "next";
            SDL_Surface* image = SDL_RenderReadPixels(renderer, nullptr);
            if (image) { SDL_SavePNG(image, "selector.png"); SDL_DestroySurface(image); }
            if (SDL_getenv("HD_TEST_DIRECT")) {
                std::ofstream("test.log",std::ios::app) << "selector ready" << std::endl;
                std::_Exit(0);
            }
            SDL_Event key{};
            key.type = SDL_EVENT_KEY_DOWN;
            if (second) { key.key.key = SDLK_DOWN; SDL_PushEvent(&key); }
            key.key.key = SDLK_RETURN; SDL_PushEvent(&key);
            pressed = true;
        }
        while (SDL_PollEvent(&event)) {`]
    ]);
    patch('win32/intro_movie.cc','check-media',[
        ['#include "intro_movie.h"','#include "win32/intro_movie.h"\n#include <fstream>'],
        ['++shown;',String.raw`if (++shown == 3) {
            std::ofstream("test.log",std::ios::app) << movie_label() << " decoded " << w << "x" << h << std::endl;
            if (SDL_getenv("HD_TEST_DIRECT")) {
                // Request the selector once per direct run. Fail on a repeated direct launch.
                const auto marker = std::string(movie_label()) + ".test";
                if (std::ifstream(marker)) std::_Exit(21);
                std::ofstream(marker) << "switch";
                std::_Exit(42);
            }
            return Movie_result::skipped;
        }`]
    ]);
    patch('gamerend.cc','check-weather',[
        ['const auto wind = effects->cloud_wind();','extern int test_weather;\n\tconst auto wind = test_weather ? Hd_cloud_wind{1, 1, 5, true} : effects->cloud_wind();'],
        ['effects->rain_drops());','test_weather ? 160 : effects->rain_drops());'],
        ['effects->has_fog());','test_weather || effects->has_fog());']
    ]);
    // Optionally A/B the two CPU shading loops on the same locked texture,
    // with identical weather, artwork, animations and thread scheduling policy.
    const compare = process.argv.indexOf('--compare-rows');
    const timing = [];
    if (compare !== -1) {
        const before = read(resolve(process.argv[compare+1]));
        const start = before.indexOf('const auto draw_row =');
        const end = before.indexOf('// Keep SDL calls on the render thread.',start);
        assert(start >= 0 && end > start);
        const original = before.slice(start,end).replace('const auto draw_row =','const auto previous_row =');
        const marker = '// Keep SDL calls on the render thread.';
        timing.push(['#include "imagewin.h"','#include "imagewin.h"\n#include <fstream>'],
            [marker,original + read(join(import.meta.dirname,'unified-rows.inc')) + '\n' + marker]);
    }
    const capture=String.raw`[](SDL_Window* window,const std::string& name) {
        auto* pixels=SDL_RenderReadPixels(SDL_GetRenderer(window),nullptr);
        if(!pixels || !SDL_SavePNG(pixels,(name+".png").c_str())) std::_Exit(31);
        SDL_DestroySurface(pixels);
    }`;
    patch('game.cc','check-game',[
        ['const int choice = menu->handle_events(gwin);',String.raw`static int visit=0;
        const bool survey=GAME_SI && SDL_getenv("HD_TEST_ALPHA");
        if(survey) {
            if(!menushapes.get_shape(2,0)->get_detail() || !menushapes.get_shape(25,1)->get_detail()) std::_Exit(32);
            extern bool test_menu_frame;
            test_menu_frame=true;
            menu->handle_events(gwin);
            test_menu_frame=false;
            gwin->show(true);
            (${capture})(gwin->get_win()->get_screen_window(),"si-title");
            if (++visit>2) std::_Exit(33);
        }
        const int choice = survey ? (visit==1 ? 3 : 1) : menu->handle_events(gwin);`]
    ]);
    patch('gamemgr/sigame.cc','check-si',[
        ['bool      editing     = true;', 'bool      editing     = true;\n    int test_avatar=0; if(SDL_getenv("HD_TEST_ALPHA")) {selected=1; SDL_strlcpy(npc_name,"Avatar",sizeof(npc_name));}'],
        ['gwin->get_win()->ShowFillGuardBand();\n\t\t\tredraw = false;',String.raw`gwin->get_win()->ShowFillGuardBand();
            if(SDL_getenv("HD_TEST_ALPHA")) {
                if(!portrait || !portrait->get_detail() || !font->get_glyph('A')->get_detail()) std::_Exit(34);
                (${capture})(window,"si-create-"+std::to_string(skindata->face_frame));
                SDL_Event k{}; k.type=SDL_EVENT_KEY_DOWN;
                k.key.key=++test_avatar<6?SDLK_RIGHT:SDLK_RETURN;
                SDL_PushEvent(&k);
                if(test_avatar==6) SDL_PushEvent(&k);
                if(test_avatar>6) std::_Exit(35);
            }
            redraw = false;`]
    ]);
    patch('txtscroll.cc','check-rolls',[
        ['int phase = 0;',String.raw`if (SDL_getenv("HD_TEST_ALPHA") && GAME_SI) {
            if (!art) std::_Exit(36);
            static int shown=0;
            if (++shown==10 || shown==60) (${capture})(window->get_screen_window(),"si-credits-"+std::to_string(shown));
            starty -= 7;
            continue;
        }
        int phase = 0;`]
    ]);
    patch('imagewin/imagewin.cc','check-output',[
        ...timing,
        ['screen_window = SDL_CreateWindow("", w, h, flags);',
         'screen_window = SDL_CreateWindow("", w, h, flags | (SDL_getenv("HD_TEST_BRAND") ? SDL_WINDOW_HIDDEN : 0));'],
        ['sky.ambient(lighting);','extern int test_passes;\n\ttest_passes = contact | (wet << 1) | (mist << 2) | (cloudy << 3);\n\tsky.ambient(lighting);'],
        ['&& Hd_loading::current->present(display_width, display_height, palette->colors)) {',String.raw`&& Hd_loading::current->present(display_width, display_height, palette->colors)) {
                static int shown=0;
                if (SDL_getenv("HD_TEST_ALPHA") && ++shown==16) (${capture})(screen_window,"loading");`]
    ]);
    writeFileSync(join(build,'check.mak'),['include Makefile.mingw',
        'Probe.exe: check-main.o check-menu.o check-media.o check-weather.o check-output.o check-game.o check-si.o check-rolls.o check-vga.o',
        '\t$(CXX) $(LDFLAGS) -o $@ $^ $(filter-out exult.o menulist.o win32/intro_movie.o gamerend.o imagewin/imagewin.o game.o gamemgr/sigame.o txtscroll.o shapes/vgafile.o,$(OBJS)) $(LIBS)',''].join('\n'));
    execFileSync(join(msys,'usr/bin/make.exe'),['-s','-j3','-f','check.mak','HD_REMASTER=1','OPT_LEVEL=-O2','WARNINGS=-Wall','Probe.exe'],
        {cwd:build,env,windowsHide:true,stdio:'inherit'});
} else {
    const cwd=mkdtempSync(join(work,'unified-scenes-'));
    console.log(cwd);
    verifyLaunchers(stage);
    verifyGui(join(build,'Probe.exe'));
    for (const file of readdirSync(stage).filter(f=>/\.dll$/i.test(f))) copyFileSync(join(stage,file),join(cwd,file));
    for (const {name} of launchers) copyFileSync(join(stage,name+'.exe'),join(cwd,name+'.exe'));
    copyFileSync(join(build,'Probe.exe'),join(cwd,'Exult.exe'));
    let serial=0;
    const xml=read(join(stage,'exult.cfg'))
        .replace(/<(data_path|hd_pack|hd_pack_si|intro_movie|endgame_movie)>\.\//g,'<$1>../'+folder+'/')
        .replace(/<(gamedat_path|savegame_path)>[^<]+/g,(_,tag)=>'<'+tag+'>./'+(tag==='gamedat_path'?'gamedat':'saves')+'-'+(++serial))
        .replace(/<audio>[^]*?<\/audio>/,'').replace('</config>',' <audio><enabled>yes</enabled><midi><enabled>no</enabled></midi><effects><enabled>yes</enabled><midi>no</midi></effects></audio>\n</config>\n')
        .replace(/<skip_splash>[^<]+/,'<skip_splash>no');
    assert.equal(serial,4,'Expected two disposable game and save path pairs');
    writeFileSync(join(cwd,'exult.cfg'),xml);
    writeFileSync(join(cwd,'disposable.test'),'isolated');
    const direct=process.argv.includes('--direct');
    const brand=process.argv.includes('--brand');
    assert(!(direct && brand));
    const commands=direct?['Play-Black-Gate.exe','Play-Serpent-Isle.exe','Ultima-VII-HD.exe']:['Ultima-VII-HD.exe'];
    const driver={...process.env,SDL_VIDEO_DRIVER:brand?'windows':'dummy',SDL_RENDER_DRIVER:'software',SDL_AUDIO_DRIVER:'dummy'};
    delete driver.EXULT_HD_LAUNCHER;
    delete driver.HD_TEST_DIRECT;
    delete driver.HD_TEST_BRAND;
    if (process.argv.includes('--alpha1')) driver.HD_TEST_ALPHA='1';
    if (direct) driver.HD_TEST_DIRECT='1';
    if (brand) driver.HD_TEST_BRAND='1';
    try {
        // A shortcut can have a different Start In directory from the executable.
        for (const file of commands) execFileSync(join(cwd,file),[],{cwd:work,windowsHide:true,env:driver});
    } finally {
        if (existsSync(join(cwd,'test.log'))) console.log(read(join(cwd,'test.log')));
    }
    const report=read(join(cwd,'test.log'));
    if (brand) {
        assert(report.includes('Ultima VII HD Remaster') && report.includes('Caption icon') && report.includes('Task switcher icon'));
        process.exit(0);
    }
    assert(existsSync(join(cwd,'selector.png')));
    assert.equal(report.match(/native GUI without console/g)?.length,direct?5:2);
    if (direct) assert.equal(report.match(/selector ready/g)?.length,3);
    if (!direct) {
        if(driver.HD_TEST_ALPHA) {
            const log=read(join(cwd,'stdout.txt'));
            for (const marker of ['20 menu frames','100 creation frames','4 plates, 96 glyphs','96 palette steps','21066/21066 frames'])
                assert(log.includes(marker),marker);
            for(const file of ['title','credits-10',...Array.from({length:6},(_,i)=>'create-'+i)])
                assert(existsSync(join(cwd,'si-'+file+'.png')),file);
        }
        for (const check of ['bg restored slot zero','confirmed switch','bg completed','si restored slot zero','si completed'])
            assert(report.includes(check),check);
        assert.deepEqual(readdirSync(join(cwd,'saves-2')).filter(f=>f.endsWith('.sav')),['exult00bg.sav']);
        assert.deepEqual(readdirSync(join(cwd,'saves-4')).filter(f=>f.endsWith('.sav')),['exult00si.sav']);
        for (const game of ['bg','si']) {
            assert(report.includes(game+' digital effect played'));
            assert(report.includes(game+' weather passes 15'),'Missing AO, rain, mist or clouds in '+game);
            for (const shot of ['combat','dialogue','inventory','spellbook','bookmark','zoom','pointer0','pointer1','storm'])
                assert(existsSync(join(cwd,game+'-'+shot+'.png')),shot);
            const cursor=n=>readFileSync(join(cwd,game+'-pointer'+n+'.png'));
            assert(!cursor(0).equals(cursor(1)),'Cursor did not move within one tile');
        }
        for (const [,game,scene] of report.matchAll(/(bg|si) scene (\w+)/g)) {
            const frame=mode=>readFileSync(join(cwd,game+'-'+scene+'-'+mode+'.png'));
            assert(!frame('hd').equals(frame('classic')),scene);
            if (game==='si' && scene==='flash') assert(frame('hd').equals(frame('previous')));
        }
        let gallery=read(join(import.meta.dirname,'unified-gallery.html'));
        const reference=process.argv.indexOf('--reference');
        if (reference!==-1) {
            const before=resolve(process.argv[reference+1]);
            for(const panel of ['inventory','spellbook','bookmark','dialogue'])
                copyFileSync(join(before,'si-'+panel+'.png'),join(cwd,'earlier-'+panel+'.png'));
            gallery=gallery.replace('/*OPTIONAL_REFERENCE*/false','true');
        }
        writeFileSync(join(cwd,'Compare.html'),gallery);
    }
    assert.equal(report.match(/BG movie decoded/g)?.length,direct?1:2);
    assert.equal(report.match(/SI movie decoded/g)?.length,1);
}
