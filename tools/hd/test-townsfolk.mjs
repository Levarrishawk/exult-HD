// SPDX-License-Identifier: GPL-2.0-or-later
import assert from 'node:assert/strict';
import {entries,image,read} from './pack-test-utils.mjs';
import {checkSprite,features} from './civilian-test-utils.mjs';
import {townBodies} from './townsfolk.mjs';
import {workers} from './workers.mjs';
import {court} from './court.mjs';
import {fellowship} from './fellowship.mjs';
import {britain} from './britain.mjs';
import {capital} from './capital.mjs';
import {outlying} from './outlying.mjs';
import {jhelom} from './jhelom.mjs';
import {islands} from './islands.mjs';
import {pawsHold} from './paws-hold.mjs';
import {terfinVesper} from './terfin-vesper.mjs';
import {den} from './buccaneers-den.mjs';
import {yew} from './yew.mjs';
import {coveMinoc} from './cove-minoc.mjs';

const bodies=[265,451,452,454,455,456,457,459,468,469];
assert.deepEqual([...townBodies],bodies);
const named=new Map([[8,454],[9,452],[12,451],[18,455],[19,454],[21,455],
    [22,452],[233,468],[234,469],[235,468],[236,452]]);
const personal=new Map();
for(const [npc,id] of [...britain,...capital,...coveMinoc,...yew,...jhelom,...islands,...pawsHold,...terfinVesper,...den,...outlying])if(townBodies.has(id))named.set(npc,id);
for(const row of read('npcs.txt').toString().trim().split(/\r?\n/).slice(2)){
    const [npc,id,n]=row.split(' ').map(Number);
    if(workers.has(npc)||court.has(npc)||fellowship.has(npc))continue;
    if(!named.has(npc)&&!townBodies.has(id))continue;
    assert.equal(named.get(npc),id,row);
    const key='npc'+npc+'_'+id+'_'+n;
    assert(!personal.has(key),row+' duplicate');
    personal.set(key,row.slice(row.indexOf(' ')+1));
}

// Each paired entry targets the same original frame and hotspot. Its
// replacement artwork must remain independently addressable and distinct.
let poses=0,registered=0,matched=0;
const heads=new Set();
for(const id of bodies){
    const refs=[0,16].map(n=>features(image(id+'_'+n),id,n));
    heads.add(refs[1].join());
    for(let n=0;n<32;n++){
        const key=id+'_'+n,p=n%16;
        const empty=(p>=4&&p<=6&&id!==457)||(p>=14&&id!==455);
        assert.equal(entries.has(key),!empty,key+' occupancy');
        if(empty)continue;
        const pic=image(key);
        assert(entries.get(key).endsWith(' 1 2 rgb'),key);
        checkSprite(pic,key);
        if(p<=10||p>=14){
            assert.deepEqual(features(pic,id,n),refs[+(n>=16)],key+' head moved');
            registered++;
        }
        const versions=[read('color/'+key+'.png')];
        for(const [npc,shape] of named){
            if(shape!==id)continue;
            const person='npc'+npc+'_'+key;
            assert.equal(personal.get(person),entries.get(key),person+' different source');
            const art=read('color/'+person+'.png');
            assert.deepEqual([art.readUInt32BE(16),art.readUInt32BE(20)],[pic.w,pic.h],person);
            assert(!versions.some(buf=>buf.equals(art)),person+' duplicate art');
            versions.push(art);
            matched++;
        }
        poses++;
    }
}
assert.equal(matched,personal.size);
assert.deepEqual([poses,registered,heads.size,matched],[230,170,10,2128]);
console.log('Townsfolk passed. 230 poses, 170 registered profiles, 10 heads, 2128 distinct personal overrides.');
