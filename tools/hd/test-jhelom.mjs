// SPDX-License-Identifier: GPL-2.0-or-later
import assert from 'node:assert/strict';
import {jhelom} from './jhelom.mjs';
import {entries,image,read} from './pack-test-utils.mjs';
import {checkSprite,features} from './civilian-test-utils.mjs';

const roster=[[119,462],[125,462],[126,463],[127,460],[121,462],
    [120,451],[124,455],[122,452],[123,454]];
assert.deepEqual([...jhelom],roster);
const records=new Map();
for(const row of read('npcs.txt').toString().trim().split(/\r?\n/).slice(2)){
    const [npc,id,n]=row.split(' ').map(Number);
    const key='npc'+npc+'_'+id+'_'+n;
    assert(!records.has(key),key+' duplicate');
    if(jhelom.has(npc))assert.equal(jhelom.get(npc),id,key);
    records.set(key,row.slice(row.indexOf(' ')+1));
}

// Syria is the first actor on 463. Compare her two standing frames
// directly to SHAPES.VGA and all others to the existing registrations.
const peers=new Map([[462,7],[460,10]]);
const first=new Map([['463_0','26 24 96caa610'],['463_16','25 24 ce25d861']]);
const variants=new Map();
const profiles=[new Set(),new Set()];
let poses=0,aligned=0,empty=0;
for(const [npc,id] of roster){
    const key='npc'+npc+'_'+id+'_';
    const heads=[0,16].map(n=>features(image(key+n),id,n));
    heads.forEach((pixels,i)=>profiles[i].add(pixels.join()));
    for(let n=0;n<32;n++){
        const p=n%16,slot=key+n;
        const blank=(p>=4&&p<=6&&![460,462,463].includes(id))||(p>=14&&id!==455);
        assert.equal(records.has(slot),!blank,slot+' occupancy');
        if(blank){empty++;continue}
        const src=id+'_'+n,peer=peers.get(id),ref=peer?'npc'+peer+'_'+src:src;
        const row=records.get(slot);
        if(id===463){
            assert.equal(row,entries.get(src),src+' registration');
            if(first.has(src))assert.equal(row.split(' ').slice(2,5).join(' '),first.get(src),slot);
        }else{
            assert.equal(row,peer?records.get(ref):entries.get(ref),slot+' registration');
            assert(!read('color/'+slot+'.png').equals(read('color/'+ref+'.png')),slot+' reused sprite');
        }
        // Without sampled opacity the original 253 transform pixels make
        // Exult drop the HD layer on Syria's back view and walking poses.
        assert(row.endsWith(id===463?' 1 2 rgb spirit':' 1 2 rgb'),slot+' mode');
        if(id===462){
            // De Snel, Vokes and Kliftin must be distinct on every frame.
            const prev=variants.get(n)??[];
            const data=read('color/'+slot+'.png');
            assert(!prev.some(p=>p.equals(data)),slot+' reused 462');
            prev.push(data);
            variants.set(n,prev);
        }
        const pic=image(slot);
        checkSprite(pic,slot);
        if(p<=10||p>=14){
            assert.deepEqual(features(pic,id,n),heads[+(n>=16)],slot+' moving head');
            aligned++;
        }
        poses++;
    }
}
assert.deepEqual([poses,aligned,empty],[232,178,56]);
assert.equal(profiles[1].size,9);
console.log('Jhelom passed. 232 personal frames, 178 aligned heads, 9 distinct faces and 56 unused slots.');
