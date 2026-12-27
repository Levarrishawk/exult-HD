// SPDX-License-Identifier: GPL-2.0-or-later
// node tools/hd/audit-bg-grips.mjs PACK_DIRECTORY BLACK_GATE_GAME_DIRECTORY
// Compare the painted hand and held object using Actor::figure_weapon_pos.
// No player, saves or original assets are modified.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {entries,image} from './pack-test-utils.mjs';
import {decodeFrame,flex,fingerprint,gameIdentity} from './pack-io.mjs';

const game=process.argv[3];
assert(game,'Supply an HD pack and the Black Gate installation');
const read=name=>readFileSync(join(game,'STATIC',name));
assert(['FORGE','ULTIMA7'].includes(gameIdentity(read('INITGAME.DAT'))));
const wihh=read('WIHH.DAT'),shapes=read('SHAPES.VGA');

function hand(id,n) {
    const key=id+'_'+n,source=decodeFrame(flex(shapes,id),n);
    const [,,left,above,hash]=entries.get(key).split(' ');
    assert.deepEqual([+left,+above,hash],[source.left,source.above,fingerprint(source.data).toString(16)],key);
    const offset=wihh.readUInt16LE(id*2);
    assert(offset>=2048 && offset+64<=wihh.length,key);
    const dx=wihh[offset+n*2],dy=wihh[offset+n*2+1];
    assert(dx<=63 && dy<=63,key);
    const art=image(key);
    assert.deepEqual([art.w,art.h],[source.w*8,source.h*8],key);
    // The hand can lie just outside the weapon frame. The anchor is
    // measured relative to the hotspot, even on raised shooting poses.
    const cx=(left-dx)*8+4,cy=(above-dy)*8+4;
    return (u,v)=>{
        const x=cx+u,y=cy+v;
        return x>=0 && y>=0 && x<art.w && y<art.h && (art.pixel(x,y)&255);
    };
}

function touches(id,n,weapon) {
    const f=[4,7,22,25].includes(n)?4:[5,8,21,24].includes(n)?3:[6,9,20,23].includes(n)?2:1;
    const actor=hand(id,n),item=hand(weapon,f);
    // Test contact near the grip only. The blade or the far limb of
    // the bow crossing the actor's torso cannot satisfy this check.
    for(let y=-34;y<=34;y++)for(let x=-34;x<=34;x++){
        if(x*x+y*y>34*34 || !item(x,y))continue;
        if(weapon===707 && f===1 && x+y<0)continue; // Pommel side of the gap.
        for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)if(actor(x+i,y+j))return true;
    }
    return false;
}
const failures=[];
let count=0;
for(const id of [465,487,721,989,488]){
    for(let n=0;n<=25;n++){
        if((n&15)>=10 || !entries.has(id+'_'+n))continue;
        const weapons=[];
        if(id===721||id===989||id===488)weapons.push(707);
        if((n&15)>=4)weapons.push(597,598,606);
        else if(id===465)weapons.push(598);
        for(const weapon of weapons) {
            if(!touches(id,n,weapon))failures.push(id+'_'+n+' with '+weapon);
            ++count;
        }
    }
}
assert.equal(count,230);
assert.deepEqual(failures,[],'Detached weapon grips: '+failures.join(', '));
console.log('Verified 230 registered Black Sword, bow and crossbow grips with the original WIHH offsets.');
