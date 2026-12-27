// SPDX-License-Identifier: GPL-2.0-or-later
// The original 27 personal-only bodies. Count real slots, including
// repeated frames, but exclude the transparent animation placeholders.
import assert from 'node:assert/strict';
import {entries,read,image,components} from './pack-test-utils.mjs';
import {sharedBodies} from './shared-actors.mjs';

const counts=new Map([
    [228,28],[229,28],[274,20],[304,32],[318,26],[375,20],[382,20],
    [445,26],[446,26],[448,26],[449,22],[450,24],[458,28],[460,28],
    [461,28],[462,28],[463,28],[464,28],[466,22],[467,26],[471,22],
    [472,22],[473,20],[475,28],[485,28],[864,22],[957,22]
]);
assert.deepEqual(sharedBodies,new Set(counts.keys()));
const exclusive=new Set([228,229,375,382,466,467,472]);
const actors=new Set(),poses=new Map();
let personal=0;
for(const row of read('npcs.txt').toString().trim().split(/\r?\n/).slice(2)){
    const [npc,id,n]=row.split(' ').map(Number);
    if(!counts.has(id))continue;
    const k=id+'_'+n;
    // Compare source fingerprint, offsets, sampling and lighting mode.
    assert.equal(entries.get(k),row.slice(row.indexOf(' ')+1),row);
    const same=read('color/'+k+'.png').equals(read('color/npc'+npc+'_'+k+'.png'));
    assert.equal(same,exclusive.has(id),row+' personal identity');
    actors.add(npc);
    poses.set(k,id);
    ++personal;
}
assert.equal(actors.size,104);
assert.equal(personal,2676);
assert.equal(poses.size,678);
for(const k of entries.keys()){
    const [id,n]=k.split('_').map(Number);
    if(!counts.has(id))continue;
    assert.equal(poses.get(k),id,k+' unregistered pose');
    counts.set(id,counts.get(id)-1);
    const indexed=read(k+'.png'),pic=image(k);
    assert.equal(indexed.readUInt32BE(16),pic.w,k);
    assert.equal(indexed.readUInt32BE(20),pic.h,k);
    const [body,other=0]=components(pic);
    assert(body>300,k+' blank');
    // Preserve Kissme's effects and the jester's airborne juggling ball.
    if(id!==382&&!(id===467&&[14,15,30].includes(n)))
        assert(other<100,k+' detached limb or prop');
}
for(const [id,left] of counts)assert.equal(left,0,'pose count for '+id);
assert(poses.has('274_28'),'scripted warrior pose');
console.log(poses.size,'shared poses on',counts.size,'bodies,',personal,'personal entries for',actors.size,'actors');
