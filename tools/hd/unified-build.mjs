// SPDX-License-Identifier: GPL-2.0-or-later
// Build the actual working tree (including untracked HD sources) away from
// the standalone builds. Never reuse their object files or generated headers.
import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync, existsSync, mkdirSync, mkdtempSync} from 'node:fs';
import {dirname, join, resolve, delimiter} from 'node:path';
import {availableParallelism} from 'node:os';
import {buildLaunchers} from './unified-launchers.mjs';
import {indexedPng,colorPng} from './pack-io.mjs';

const root = resolve(import.meta.dirname, '../..');
const work = join(root, '.hd-work');
const msys = resolve(process.env.HD_MSYS ?? join(work, 'msys64'));
const env = {...process.env, MSYSTEM:'UCRT64', MSYSTEM_PREFIX:'/ucrt64',
    PATH:[join(msys,'ucrt64/bin'),join(msys,'usr/bin'),process.env.PATH].join(delimiter)};
mkdirSync(work, {recursive:true});
const dir = process.argv.includes('--clean') ? mkdtempSync(join(work, 'unified-clean-')) : join(work, 'unified-build');
mkdirSync(dir,{recursive:true});
buildLaunchers(root,dir,msys,env);
if (process.argv.includes('--launchers-only')) process.exit(0);
const files = execFileSync('git',['ls-files','-z','--cached','--others','--exclude-standard'],
    {cwd:root,encoding:'utf8'}).split('\0').filter(Boolean);
console.log('Building in',dir);
for (const file of files) {
    if (/^(docs|\.github|content|tools\/hd)\//.test(file)) continue;
    const from = join(root,file), to = join(dir,file);
    if (!existsSync(from)) continue;
    const bytes = readFileSync(from);
    if (existsSync(to) && readFileSync(to).equals(bytes)) continue;
    mkdirSync(dirname(to), {recursive:true});
    writeFileSync(to,bytes);
}
const run = (command,args) => execFileSync(command,args,{cwd:dir,env,stdio:'inherit',windowsHide:true});
// The cache compiler is a development tool. Ship only its per-game output.
run(join(msys,'ucrt64/bin/g++.exe'),['-std=c++17','-O3','-Wall','-Wextra','-DNOMINMAX','-I.',
    '-municode','-static',join(root,'tools/hd/unified-cache.cc'),'-lpng','-lz','-lzstd','-o','hd-cache.exe']);
// Round-trip a tiny synthetic pack through the real compiler and reader.
// This test deliberately damages its own copies of the input and cache.
run(join(msys,'ucrt64/bin/g++.exe'),['-std=c++17','-O2','-Wall','-Wextra','-DNOMINMAX','-I.','-Iimagewin',
    '-static',join(root,'tools/hd/test-unified-cache.cc'),'win32/hd_cache.cc','-lzstd','-o','test-cache.exe']);
const fixture=mkdtempSync(join(dir,'cache-test-'));
mkdirSync(join(fixture,'color'));
for (const type of ['frames','npcs','sprites','faces']) {
    const row=type==='frames'?'1 0 0 0 a':type==='faces'?'2 0 0 0 b 1 2 rgb':'';
    writeFileSync(join(fixture,type+'.txt'),'exult-bg-'+type+'\r\n# test\r\n'+row+'\r\n');
}
const palette=Buffer.alloc(768),indices=Buffer.alloc(24*8,255),rgba=Buffer.alloc(24*8*4);
for(let i=0;i<64;i++) {
    const src=Math.floor(i/8)*24+i%8;
    indices[src]=5;
    rgba[4*src]=i;
    rgba[4*src+3]=255;
}
writeFileSync(join(fixture,'1_0.png'),indexedPng(4,4,Buffer.from(Array.from({length:16},(_,i)=>i)),palette));
writeFileSync(join(fixture,'face2_0.png'),indexedPng(24,8,indices,palette));
writeFileSync(join(fixture,'color/face2_0.png'),colorPng(24,8,rgba));
const testEnv={...env};
delete testEnv.EXULT_HD_NO_CACHE;
for (const [exe,args] of [['hd-cache.exe',['bg','world.hdc']],['test-cache.exe',[]]])
    execFileSync(join(dir,exe),args,{cwd:fixture,env:testEnv,stdio:'inherit',windowsHide:true});
const make = (...args) => run(join(msys,'usr/bin/make.exe'),['-f','Makefile.mingw',
    'HD_REMASTER=1','OPT_LEVEL=-O2','WARNINGS=-Wall',...args]);
// expack creates multiple outputs per invocation. Finish the headers before
// starting compiles which include them indirectly on a clean parallel build.
make('data/exult.flx','data/exult_bg.flx','data/exult_si.flx');
make('-j'+Math.min(10,availableParallelism()),'Exult.exe');
run(join(msys,'ucrt64/bin/g++.exe'),['-std=c++17','-O2','-Wall','-Wextra','-DHAVE_PNG_H','-I.','-Iheaders','-Iimagewin',
    '-Ifiles','-Ishapes','-Iobjs','imagewin/tests/test_hd.cc','imagewin/ibuf8.cc','imagewin/imagebuf.cc','-lpng','-o','test_hd.exe']);
run(join(dir,'test_hd.exe'),[]);
console.log('Engine and native HD tests passed in',dir);
