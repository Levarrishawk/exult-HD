// SPDX-License-Identifier: GPL-2.0-or-later
import {readdirSync} from 'node:fs';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';

export function runSuites(bg,si,bgPack,siPack) {
    const failures=[];
    let count=0;
    function test(name,...args) {
        console.log('Testing',name);
        const r=spawnSync(process.execPath,[join(import.meta.dirname,name+'.mjs'),...args],{stdio:'inherit',windowsHide:true});
        if (r.status!==0) failures.push(name);
        ++count;
    }
    for (const file of readdirSync(import.meta.dirname).sort()) {
        if (!/^test-.*\.mjs$/.test(file) || file==='test-image-utils.mjs') continue;
        const name=file.slice(0,-4);
        if (name==='test-si') test(name,si.game,siPack);
        else if (name==='test-dialogue-portraits') test(name,bgPack,'--painted');
        else if (['test-controls','test-cartography','test-rolls','test-menu'].includes(name)) test(name,bgPack,bg.game);
        else test(name,bgPack);
    }
    test('build-avatars',si.game,siPack,bgPack,bgPack,'--check');
    console.log(count-failures.length,'of',count,'checks passed');
    if (failures.length) throw Error('Failed: '+failures.join(', '));
}
