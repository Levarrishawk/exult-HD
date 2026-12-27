// SPDX-License-Identifier: GPL-2.0-or-later
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

export const launchers = [
    {name:'Ultima-VII-HD', define:null, option:''},
    {name:'Play-Black-Gate', define:'HD_FOV', option:' --fov'},
    {name:'Play-Serpent-Isle', define:'HD_SS', option:' --ss'}
];

const crest=readFileSync(new URL('../../win32/ultima-vii-hd.ico',import.meta.url));
const sizes=[16,20,24,32,40,48,64,96,128,256];
assert.equal(crest.readUInt16LE(4),sizes.length);
export function verifyGui(file) {
    const bytes=readFileSync(file), pe=bytes.readUInt32LE(0x3c);
    assert.equal(bytes.readUInt32LE(pe),0x4550,file);
    assert.equal(bytes.readUInt16LE(pe+4),0x8664,'Expected x64 in '+file);
    assert.equal(bytes.readUInt16LE(pe+24),0x20b,'Expected PE32+ in '+file);
    assert.equal(bytes.readUInt16LE(pe+24+68),2,'Expected Windows GUI subsystem in '+file);
    assert(bytes.includes(Buffer.from('Ultima VII HD Remaster\0','utf16le')),'Missing remaster product name in '+file);
    for (const [i,size] of sizes.entries()) {
        const entry=6+16*i, start=crest.readUInt32LE(entry+12), length=crest.readUInt32LE(entry+8);
        assert.equal(crest[entry]||256,size);
        assert(length && start+length<=crest.length && bytes.includes(crest.subarray(start,start+length)),
            'Missing '+size+'px remaster icon in '+file);
    }
    return bytes;
}

export function verifyLaunchers(dir) {
    for (const {name,option} of launchers) {
        const bytes=verifyGui(join(dir,name+'.exe'));
        const wide=value=>bytes.includes(Buffer.from(value+'\0','utf16le'));
        assert(wide(name+'.exe') && wide('EXULT_HD_LAUNCHER'),name+' launcher identity');
        assert(wide('".\\Exult.exe" -p -c exult.cfg'+option),name+' initial selection');
    }
}

export function buildLaunchers(root,dir,msys,env) {
    const run=(exe,args)=>execFileSync(join(msys,'ucrt64/bin',exe),args,
        {cwd:root,env,windowsHide:true,stdio:'inherit'});
    for (const {name,define} of launchers) {
        const flags=define?['-D'+define]:[];
        const object=join(dir,name+'.res.o');
        run('windres.exe',[...flags,'-i','tools/hd/unified-launcher.rc','-O','coff','-o',object]);
        run('gcc.exe',['-std=c11','-Os','-Wall','-Wextra','-municode','-mwindows','-static','-s',
            ...flags,'tools/hd/unified-launcher.c',object,'-o',join(dir,name+'.exe')]);
    }
    verifyLaunchers(dir);
    console.log('Built three native x64 GUI launchers in',dir);
}
