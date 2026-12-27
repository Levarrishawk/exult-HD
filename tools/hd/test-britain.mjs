// SPDX-License-Identifier: GPL-2.0-or-later
import assert from 'node:assert/strict';
import {britain} from './britain.mjs';
import {projection} from './residents.mjs';
import {entries,image,read} from './pack-test-utils.mjs';
import {checkSprite,features} from './civilian-test-utils.mjs';

const roster=[[27,468],[28,468],[29,468],[30,469],[44,265],
    [39,468],[40,469],[37,454],[47,452],[46,265],
    [35,445],[36,462],[38,455],[42,456],[237,318]];
assert.deepEqual([...britain],roster);
const records=new Map();
for(const row of read('npcs.txt').toString().trim().split(/\r?\n/).slice(2)){
    const [npc,id,n]=row.split(' ').map(Number);
    const key='npc'+npc+'_'+id+'_'+n;
    assert(!records.has(key),key+' duplicate');
    if(britain.has(npc))assert.equal(britain.get(npc),id,key);
    records.set(key,row.slice(row.indexOf(' ')+1));
}

// The healer, trainer and apothecary share bodies with Trinsic residents
// whose poses already have verified source hashes and offsets.
const peers=new Map([[445,17],[462,20],[318,16]]);
const profiles=[new Set(),new Set()];
let poses=0,aligned=0,empty=0;
for(const [npc,id] of roster){
    const key='npc'+npc+'_'+id+'_';
    const heads=[0,16].map(n=>features(image(key+n),id,n));
    heads.forEach((pixels,i)=>profiles[i].add(pixels.join()));
    for(let n=0;n<32;n++){
        const p=n%16,slot=key+n;
        const blank=(p>=4&&p<=6&&id!==462)||(p>=14&&![445,318,455].includes(id));
        assert.equal(records.has(slot),!blank,slot+' occupancy');
        if(blank){empty++;continue}
        const src=id+'_'+n,peer=peers.get(id),ref=peer?'npc'+peer+'_'+src:src;
        const row=records.get(slot);
        assert.equal(row,peer?records.get(ref):entries.get(ref),slot+' registration');
        assert(row.endsWith(' 1 2 rgb'),slot+' mode');
        assert(!read('color/'+slot+'.png').equals(read('color/'+ref+'.png')),slot+' reused sprite');
        const pic=image(slot);
        checkSprite(pic,slot);
        if(p===1||p===2){
            // No remnants of the previous shoulder beside the ear.
            const {x,y,c,s}=projection(id,n);
            for(const u of [-21,21])for(let v=27;v<=38;v++){
                const i=Math.floor(2*(x+c*u+s*(v-26)));
                const j=Math.floor(2*(y-s*u+c*(v-26)));
                assert.equal(pic.pixel(i,j)&255,0,slot+' shoulder rises into hair');
            }
        }
        if(p<=10||p>=14){
            assert.deepEqual(features(pic,id,n),heads[+(n>=16)],slot+' moving head');
            aligned++;
        }
        poses++;
    }
}
assert.deepEqual([poses,aligned,empty],[348,258,132]);
assert.equal(profiles[1].size,15);
console.log('Britain passed. 348 personal frames, 258 aligned heads, 15 distinct faces and 132 unused slots.');
