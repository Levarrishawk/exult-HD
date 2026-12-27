// SPDX-License-Identifier: GPL-2.0-or-later
// node tools/hd/unified.mjs stage | alpha1 | promote-alpha1 <folder> | engine | exe | launchers | app | menu | cache [bg|si] | bg | si | movies | validate | test | rollback
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {copyFileSync,existsSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,renameSync,statSync,writeFileSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {verifyPack,sharedMaterials,verifyMaterials,checkCarvings} from './unified-pack.mjs';
import {runSuites} from './unified-tests.mjs';
import {buildInterface,verifyInterface} from './unified-interface.mjs';
import {alpha1} from './unified-alpha1.mjs';
import {launchers,verifyGui,verifyLaunchers} from './unified-launchers.mjs';

const [command,source]=process.argv.slice(2);
const root=resolve(import.meta.dirname,'../..');
const work=join(root,'.hd-work'),stage=join(work,process.env.HD_STAGE??'Ultima-VII-HD');
const build=resolve(process.env.HD_BUILD??join(work,'unified-build'));
const bin=join(resolve(process.env.HD_MSYS??join(work,'msys64')),'ucrt64/bin');
const bg={id:'bg',slug:'black-gate',profile:'Trinsic',key:'forgeofvirtue',identity:'FORGE'};
const si={id:'si',slug:'serpent-isle',profile:'Serpent-Isle',key:'silverseed',identity:'SILVER SEED'};
const games=[bg,si];
const soundPacks=[
    ['sqsfxbg.flx',117,'0b920e4b48b932a54615fed0db5fdd772c114a33b86e3e71d7f0bebd9f0b446b'],
    ['sqsfxsi.flx',137,'0dcdc109ee5e0c4345a285409af79ad9c8045e19ad8febb8b4e3dfc98c14ce72']
];
const text=file=>readFileSync(file,'utf8');
const tag=(xml,name)=>{
    const value=xml.match(new RegExp('<'+name+'>([^]*?)</'+name+'>'))?.[1].trim();
    assert(value,'Missing '+name);
    return value.replaceAll('&amp;','&');
};
const cfg=join(stage,'exult.cfg');
const settings=existsSync(cfg)?text(cfg):null;
for (const game of games) {
    game.base=join(work,game.profile);
    game.original=join(game.base,'pack');
    game.path='packs/'+game.slug;
    game.installed=join(stage,game.path);
    const xml=settings??text(join(game.base,game.profile.toLowerCase()+'.cfg'));
    game.game=resolve(stage,tag(tag(xml,game.key),'path'));
}
const nativeNames=launchers.map(({name})=>name+'.exe');
const oldScripts=launchers.map(({name})=>name+'.cmd');
const movies=[[bg,'bg-intro'],[bg,'bg-endgame'],[si,'si-intro']];
const moviePath=(g,name)=>'cinematics/'+g.slug+'/'+name+'.mp4';
const gameXML=g=>[
    '   <'+g.key+'>',
    '    <title>'+(g===bg?'THE BLACK GATE\nFORGE OF VIRTUE':'SERPENT ISLE\nTHE SILVER SEED')+'</title>',
    '    <path>'+g.game.replaceAll('\\','/').replaceAll('&','&amp;')+'</path>',
    '    <gamedat_path>./gamedat/'+g.slug+'</gamedat_path>',
    '    <savegame_path>./saves/'+g.slug+'</savegame_path>',
    '    <hd_environment>yes</hd_environment>',
    '    <intro_movie>./'+moviePath(g,g.id+'-intro')+'</intro_movie>',
    ...(g===bg?['    <endgame_movie>./'+moviePath(bg,'bg-endgame')+'</endgame_movie>']:[]),
    '    <waves>sqsfx'+g.id+'.flx</waves>',
    '   </'+g.key+'>'].join('\n');
const config=['<config>',' <disk>','  <data_path>./data</data_path>','  <game>',...games.map(gameXML),
    '  </game>',' </disk>',' <video>','  <hd_pack>./packs/black-gate</hd_pack>',
    '  <hd_pack_si>./packs/serpent-isle</hd_pack_si>','  <hd_pack_limit_mib>8192</hd_pack_limit_mib>',
    '  <display><width>1280</width><height>800</height></display>',
    '  <game><width>320</width><height>200</height></game>',
    '  <scale>4</scale>','  <scale_method>point</scale_method>','  <fill_scaler>point</fill_scaler>',
    '  <fill_mode>Fit</fill_mode>','  <fullscreen>no</fullscreen>','  <share_video_settings>yes</share_video_settings>',
    ' </video>',' <gameplay>','  <skip_splash>no</skip_splash>','  <bg_paperdolls>yes</bg_paperdolls>',
    '  <fastmouse>no</fastmouse>','  <smooth_scrolling>100</smooth_scrolling>',
    '  <scroll_with_mouse>yes</scroll_with_mouse>','  <fonts>original</fonts>',
    ' </gameplay>','</config>',''].join('\n');

function copy(from,to) {
    mkdirSync(dirname(to),{recursive:true});
    copyFileSync(from,to);
}
function tree(from,to) {
    mkdirSync(to,{recursive:true});
    for (const entry of readdirSync(from,{withFileTypes:true})) {
        if (entry.name==='world.hdc') continue;
        const a=join(from,entry.name),b=join(to,entry.name);
        assert(!entry.isSymbolicLink(),'Unexpected link '+a);
        if (entry.isDirectory()) tree(a,b);
        else copyFileSync(a,b);
    }
}
function runtime(exe) {
    const files=new Map();
    function visit(file) {
        const key=file.split(/[\\/]/).at(-1);
        if (files.has(key.toLowerCase())) return;
        files.set(key.toLowerCase(),{file,key});
        const headers=execFileSync(join(bin,'objdump.exe'),['-p',file],{encoding:'utf8',windowsHide:true,maxBuffer:8*1024*1024});
        assert(headers.includes('pei-x86-64') && headers.includes('PE32+'),file);
        for (const [,dep] of headers.matchAll(/DLL Name:\s+([\w+.-]+\.dll)/ig)) {
            if (existsSync(join(bin,dep))) visit(join(bin,dep));
        }
    }
    visit(exe);
    console.log(files.size,'x64 runtime binaries');
    return files.values();
}
function sounds(dir,prepare=false) {
    for (const [file,count,sha] of soundPacks) {
        const dest=join(dir,file);
        if (prepare) {
            const src=[join(work,'unified-sfx',file),...games.map(g=>join(g.base,'data',file)),join(stage,'data',file)].find(existsSync);
            assert(src,'Missing '+file+' (run tools/hd/unified-sfx.ps1 for Serpent Isle)');
            copy(src,dest);
        }
        const data=readFileSync(dest);
        assert.equal(createHash('sha256').update(data).digest('hex'),sha,file);
        assert.equal(data.readUInt32LE(84),count);
        for (let i=0;i<count;i++) {
            const offset=data.readUInt32LE(128+i*8), size=data.readUInt32LE(132+i*8);
            assert(size>=44 && offset+size<=data.length && data.toString('ascii',offset,offset+4)==='RIFF'
                && data.toString('ascii',offset+8,offset+12)==='WAVE',file+' effect '+i);
        }
        console.log(file,count,'Roland MT-32 sound effects verified');
    }
}
const menuPath='data/exult-menu';
const logoFiles=['logo2_0.png','logo2_1.png','color/logo2_0.png','color/logo2_1.png'];
function logoDigest(dir) {
    const hash=createHash('sha256');
    for (const file of logoFiles) {
        const data=readFileSync(join(dir,file));
        assert.equal(data.readUInt32BE(16),2560,file);
        assert.equal(data.readUInt32BE(20),1600,file);
        assert.equal(data[25],file.startsWith('color/')?6:3,file);
        hash.update(data);
    }
    return hash.digest('hex');
}
function verifyMenu(dir) {
    const rows=text(join(dir,'launcher.txt')).split(/\r?\n/);
    assert(rows.includes('logo 2 0 0 0 52fbe928') && rows.includes('logo 2 1 0 0 12982408'),'Selector registration');
    assert.equal(text(join(dir,'remaster.sha256')).trim(),logoDigest(dir),'Remaster selector changed');
}
function stageMenu(next,redraw) {
    const current=join(stage,menuPath),dest=join(next,menuPath);
    tree(redraw?current:join(bg.base,menuPath),dest);
    const flx=join(redraw?stage:next,'data/exult.flx');
    // Preserve verified unified title plates across engine-only refreshes
    // even when the typography tools are unavailable on the target machine.
    if (!redraw && existsSync(join(current,'remaster.sha256')) &&
        readFileSync(flx).equals(readFileSync(join(stage,'data/exult.flx')))) {
        verifyMenu(current);
        for(const file of [...logoFiles,'remaster.sha256'])copy(join(current,file),join(dest,file));
    } else {
        execFileSync(process.execPath,[join(import.meta.dirname,'build-exult-menu.mjs'),flx,dest,'--remaster-logo'],
            {cwd:root,windowsHide:true,stdio:'inherit'});
        writeFileSync(join(dest,'remaster.sha256'),logoDigest(dest)+'\n');
    }
    verifyMenu(dest);
}
function buildCache(game,pack,destination) {
    mkdirSync(dirname(destination),{recursive:true});
    execFileSync(join(build,'hd-cache.exe'),[game.id,destination],{cwd:pack,windowsHide:true,stdio:'inherit'});
    assert(statSync(destination).size>8,'Empty cache for '+game.id);
}
function validate() {
    const xml=text(cfg);
    assert.equal(tag(xml,'hd_pack_limit_mib'),'8192');
    assert.equal(tag(xml,'scale'),'4');
    assert.equal(tag(xml,'data_path'),'./data');
    for (const g of games) {
        const section=tag(xml,g.key);
        assert.equal(tag(xml,g===bg?'hd_pack':'hd_pack_si'),'./'+g.path);
        assert.equal(tag(section,'savegame_path'),'./saves/'+g.slug);
        assert.equal(tag(section,'gamedat_path'),'./gamedat/'+g.slug);
        assert.equal(tag(section,'waves').toLowerCase(),'sqsfx'+g.id+'.flx',g.key+' sound bank');
        verifyPack(g,g.installed);
        if(existsSync(join(g.installed,'alpha1.txt')))alpha1(work,g.id,g.installed,true);
        const cache=join(g.installed,'world.hdc');
        console.log(g.id,existsSync(cache)?Math.round(statSync(cache).size/1048576)+' MiB artwork cache':'PNG loading');
    }
    checkCarvings(bg.game,bg.installed);
    verifyMaterials(si.installed);
    verifyInterface(si.game,si.installed,join(stage,'data/exult.flx'));
    sounds(join(stage,'data'));
    for (const [g,name] of movies) {
        assert.equal(tag(tag(xml,g.key),name.endsWith('intro')?'intro_movie':'endgame_movie'),'./'+moviePath(g,name));
        assert.equal(statSync(join(stage,moviePath(g,name))).size,statSync(join(g.base,'data',name+'.mp4')).size);
    }
    for (const {key} of runtime(join(stage,'Exult.exe'))) assert(existsSync(join(stage,key)),key);
    for (const file of ['exult.flx','exult_bg.flx','exult_si.flx','midisfx.flx','exult-menu/launcher.txt'])
        assert(existsSync(join(stage,'data',file)),file);
    verifyGui(join(stage,'Exult.exe'));
    verifyLaunchers(stage);
    verifyMenu(join(stage,menuPath));
    for (const file of oldScripts) assert(!existsSync(join(stage,file)),'Obsolete launcher '+file);
    console.log('Verified',stage);
}

// Replace only named, staged components. Keep every previous version outside
// the distribution. Neither settings nor player data are rollback targets.
const history=join(work,'unified-history');
function install(from,paths) {
    mkdirSync(history,{recursive:true});
    const backup=mkdtempSync(join(history,Date.now()+'-'));
    const done=[];
    try {
        for (const path of paths) {
            assert(nativeNames.includes(path) || path===menuPath || /^(Exult\.exe|[\w+.-]+\.dll|data|packs\/(black-gate|serpent-isle)(\/world\.hdc)?|cinematics)$/i.test(path),path);
            const live=join(stage,path),old=join(backup,path),next=join(from,path);
            assert(existsSync(next),next);
            mkdirSync(dirname(live),{recursive:true});
            mkdirSync(dirname(old),{recursive:true});
            if (existsSync(live)) renameSync(live,old);
            done.push({live,old,next,path});
            renameSync(next,live);
        }
        // Archive the former entry points only after every GUI launcher is
        // installed. Restore them on failure, never on a later engine refresh.
        if (nativeNames.every(file=>paths.includes(file))) {
            for (const path of oldScripts) {
                const live=join(stage,path),old=join(backup,path);
                if (!existsSync(live)) continue;
                assert(statSync(live).isFile(),path);
                renameSync(live,old);
                done.push({live,old,path});
            }
        }
        const saved=done.filter(d=>d.next && existsSync(d.old)).map(d=>d.path);
        if (saved.length || done.some(d=>!d.next)) writeFileSync(join(backup,'files.json'),JSON.stringify(saved));
        console.log('Installed',paths.join(', '));
    } catch (error) {
        for (const {live,old,next} of done.reverse()) {
            if (next && existsSync(live)) renameSync(live,next);
            if (existsSync(old)) renameSync(old,live);
        }
        throw error;
    }
}
function update() {
    const all=command==='stage';
    if (!all) assert(settings,'Run stage first');
    const next=mkdtempSync(join(work,'unified-next-'));
    const paths=[];
    if (command==='exe' || command==='app') {
        for (const {key,file} of runtime(join(build,'Exult.exe'))) {
            if (key==='Exult.exe') continue;
            assert(readFileSync(file).equals(readFileSync(join(stage,key))),'Use engine to refresh '+key);
        }
        for (const name of ['exult.flx','exult_bg.flx','exult_si.flx','midisfx.flx'])
            assert(readFileSync(join(build,'data',name)).equals(readFileSync(join(stage,'data',name))),
                'Use engine to refresh '+name);
        copy(join(build,'Exult.exe'),join(next,'Exult.exe'));
        paths.push('Exult.exe');
    }
    if (all || command==='engine' || command==='sfx') {
        const data=join(next,'data');
        if (existsSync(join(stage,'data'))) tree(join(stage,'data'),data);
        sounds(data,true);
        paths.push('data');
    }
    if (all || command==='engine') {
        for (const {key,file} of runtime(join(build,'Exult.exe'))) {
            copy(file,join(next,key));
            paths.push(key);
        }
        for (const name of ['exult.flx','exult_bg.flx','exult_si.flx','midisfx.flx'])
            copy(join(build,'data',name),join(next,'data',name));
        for (const name of ['jmsfx.flx','jmsisfx.flx']) {
            const from=games.map(g=>join(g.base,'data',name)).find(p=>existsSync(p));
            if (from) copy(from,join(next,'data',name));
        }
        stageMenu(next,false);
    }
    if (command==='menu') {
        stageMenu(next,true);
        paths.push(menuPath);
    }
    if (all || command==='movies') {
        for (const [g,name] of movies) {
            const file=join(g.base,'data',name+'.mp4');
            assert(statSync(file).size>0,file);
            copy(file,join(next,moviePath(g,name)));
        }
        paths.push('cinematics');
    }
    if (command==='cache') {
        assert(!source || games.some(g=>g.id===source),'Expected cache [bg|si]');
        for (const g of games) {
            if (source && g.id!==source) continue;
            const path=g.path+'/world.hdc';
            buildCache(g,g.installed,join(next,path));
            paths.push(path);
        }
    }
    for (const g of games) {
        if (!all && command!==g.id) continue;
        const pack=join(next,g.path);
        tree(!all && source?resolve(source):g.original,pack);
        verifyPack(g,pack,g.installed);
        const suppliedAlpha=!!source && !all && existsSync(join(pack,'alpha1.txt'));
        if(suppliedAlpha)alpha1(work,g.id,pack,true);
        if (g===bg) checkCarvings(bg.game,pack,true);
        if (g===si) {
            const peers=all?join(next,bg.path):bg.installed;
            const flx=join(all?next:stage,'data/exult.flx');
            sharedMaterials(bg,si,peers,pack);
            verifyMaterials(pack);
            // A complete supplied Alpha 1 pack already has hand-painted
            // spellbook and panel replacements over the shared interface.
            if(!suppliedAlpha)buildInterface(si.game,peers,pack,flx);
            verifyInterface(si.game,pack,flx);
        }
        if(!source || all)alpha1(work,g.id,pack);
        buildCache(g,pack,join(pack,'world.hdc'));
        paths.push(g.path);
    }
    if (paths.includes('Exult.exe')) {
        const bytes=verifyGui(join(next,'Exult.exe'));
        assert(bytes.includes(Buffer.from('Ultima VII HD Remaster\0')),'Missing unified window title');
    }
    if (all || command==='launchers' || command==='app') {
        for (const file of nativeNames) {
            copy(join(build,file),join(next,file));
            paths.push(file);
        }
        verifyLaunchers(next);
        for (const game of games) for (const name of ['saves','gamedat'])
            mkdirSync(join(stage,name,game.slug),{recursive:true});
    }
    install(next,paths);
    if (!settings) writeFileSync(cfg,config,{flag:'wx'});
    if (all) validate();
}
function generate(game) {
    const out=mkdtempSync(join(work,'unified-'+game.id+'-'));
    const run=(name,...args)=>execFileSync(process.execPath,[join(import.meta.dirname,name+'.mjs'),...args],
        {stdio:'inherit',windowsHide:true,cwd:root});
    if (game===bg) {
        // The title and rolls have independent painted masters.
        tree(bg.original,out);
        run('build',bg.game,out);
        run('build-avatars',si.game,si.original,out,out);
    } else run('build-si',si.game,bg.game,bg.original,out);
    verifyPack(game,out);
    console.log('Ready to install:',out);
}
function prepareAlpha() {
    if(source)assert(/^alpha1-stage-[A-Za-z0-9]{6}$/.test(source));
    const temp=source?join(work,source):mkdtempSync(join(work,'alpha1-stage-'));
    assert(!existsSync(join(temp,'exult.cfg')),'Use a new test build');
    console.log('Alpha staging:',temp);
    for(const dir of ['data','cinematics'])tree(join(stage,dir),join(temp,dir));
    for(const {key,file} of runtime(join(build,'Exult.exe')))copy(file,join(temp,key));
    for(const name of nativeNames)copy(join(build,name),join(temp,name));
    for(const file of ['exult.flx','exult_bg.flx','exult_si.flx','midisfx.flx'])
        assert(readFileSync(join(build,'data',file)).equals(readFileSync(join(temp,'data',file))),file);
    for(const game of games) {
        const pack=join(temp,game.path);
        if(!existsSync(join(temp,game.id+'.base-ready'))){
            tree(game.installed,pack);
            writeFileSync(join(temp,game.id+'.base-ready'),'');
        }
        if(game===si) {
            const peers=join(temp,bg.path),flx=join(temp,'data/exult.flx');
            sharedMaterials(bg,si,peers,pack);
            buildInterface(si.game,peers,pack,flx);
        }
        alpha1(work,game.id,pack);
        verifyPack(game,pack,game.installed);
        if(game===si)verifyInterface(si.game,pack,join(temp,'data/exult.flx'));
        buildCache(game,pack,join(pack,'world.hdc'));
    }
    writeFileSync(join(temp,'exult.cfg'),config,{flag:'wx'});
    console.log('Ready to test',temp);
}
function promoteAlpha() {
    assert(/^alpha1-stage-[a-zA-Z0-9]{6}$/.test(source) && !process.env.HD_STAGE);
    const temp=join(work,source);
    execFileSync(process.execPath,[process.argv[1],'validate'],{env:{...process.env,HD_STAGE:source},stdio:'inherit'});
    for (const g of games) {
        alpha1(work,g.id,join(temp,g.path),true);
        assert(statSync(join(temp,g.path,'world.hdc')).size>8);
    }
    for(const {key} of runtime(join(temp,'Exult.exe'))) if(key!=='Exult.exe')
        assert(readFileSync(join(temp,key)).equals(readFileSync(join(stage,key))),key);
    install(temp,['Exult.exe',...nativeNames,...games.map(g=>g.path)]);
}
switch (command) {
case 'alpha1': prepareAlpha(); break;
case 'promote-alpha1': promoteAlpha(); break;
case 'defaults': process.stdout.write(config.replace(/<path>[^<]*<\/path>/,'<path>@BLACK_GATE@</path>').replace(/<path>(?!@)[^<]*<\/path>/,'<path>@SERPENT_ISLE@</path>'));break;
case 'stage': case 'engine': case 'exe': case 'movies': case 'launchers': case 'app': case 'menu': case 'cache': case 'bg': case 'si': case 'sfx': update(); break;
case 'generate-bg': generate(bg); break;
case 'generate-si': generate(si); break;
case 'validate': validate(); break;
case 'test': validate(); runSuites(bg,si,bg.installed,si.installed); break;
case 'rollback': {
    const previous=readdirSync(history).sort().reverse().map(name=>join(history,name))
        .find(dir=>existsSync(join(dir,'files.json')));
    assert(previous,'No previous installation');
    const paths=JSON.parse(text(join(previous,'files.json')));
    assert(paths.length,'First native launcher install has no prior native version');
    install(previous,paths);
    break;
}
default: throw Error('Expected stage, engine, exe, launchers, app, menu, cache [bg|si], bg [pack], si [pack], movies, sfx, generate-bg, generate-si, validate, test or rollback');
}
