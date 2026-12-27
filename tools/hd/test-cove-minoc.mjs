// SPDX-License-Identifier: GPL-2.0-or-later
import assert from 'node:assert/strict';
import {coveMinoc} from './cove-minoc.mjs';
import {entries,image,read} from './pack-test-utils.mjs';
import {checkSprite,features} from './civilian-test-utils.mjs';

const roster=[[74,445],[75,452],[76,462],[77,451],[78,454],[79,454],[80,457],
    [83,459],[96,457],[84,457],[85,455],[86,454],[88,455],[90,455],[93,455],
    [89,460],[82,265],[91,451],[92,957],[94,461],[95,462],[97,265],[99,475]];
assert.deepEqual([...coveMinoc],roster);
const records=new Map();
for(const row of read('npcs.txt').toString().trim().split(/\r?\n/).slice(2)){
    const [npc,id,n]=row.split(' ').map(Number);
    const key='npc'+npc+'_'+id+'_'+n;
    assert(!records.has(key),key+' duplicate');
    if(coveMinoc.has(npc))assert.equal(coveMinoc.get(npc),id,key);
    records.set(key,row.slice(row.indexOf(' ')+1));
}

// Compare with the other actors on these bodies, including Tseramed.
// For these three bodies, independently check their original
// front and back anchors and source hashes directly.
const peers=new Map([[445,17],[462,20],[460,10]]);
const first=new Map([
    ['957_0','28 25 3b7e6062'],['957_16','26 24 87a979b9'],
    ['461_0','33 26 d5dd793d'],['461_16','27 29 9d27245a'],
    ['475_0','28 24 1faafa19'],['475_16','26 25 df4cc3e7']
]);
const profiles=[new Set(),new Set()];
let poses=0,aligned=0,empty=0;
for(const [npc,id] of roster){
    const key='npc'+npc+'_'+id+'_';
    const heads=[0,16].map(n=>features(image(key+n),id,n));
    heads.forEach((pixels,i)=>profiles[i].add(pixels.join()));
    for(let n=0;n<32;n++){
        const p=n%16,slot=key+n;
        const blank=(p>=4&&p<=6&&![457,460,461,462,475].includes(id))||(p>=14&&![445,455].includes(id));
        assert.equal(records.has(slot),!blank,slot+' occupancy');
        if(blank){empty++;continue}
        const src=id+'_'+n,peer=peers.get(id),ref=peer?'npc'+peer+'_'+src:src;
        const row=records.get(slot);
        if([461,475,957].includes(id)){
            assert.equal(row,entries.get(src),src+' registration');
            if(first.has(src))assert.equal(row.split(' ').slice(2,5).join(' '),first.get(src),slot);
        }else{
            assert.equal(row,peer?records.get(ref):entries.get(ref),slot+' registration');
            assert(!read('color/'+slot+'.png').equals(read('color/'+ref+'.png')),slot+' reused sprite');
        }
        assert(row.endsWith(' 1 2 rgb'),slot+' mode');
        const pic=image(slot);
        checkSprite(pic,slot);
        if(p<=10||p>=14){
            assert.deepEqual(features(pic,id,n),heads[+(n>=16)],slot+' moving head');
            aligned++;
        }
        poses++;
    }
}
assert.deepEqual([poses,aligned,empty],[574,436,162]);
assert.equal(profiles[1].size,23);
console.log('Cove and Minoc passed. 574 personal frames, 436 aligned heads, 23 distinct faces and 162 unused slots.');
