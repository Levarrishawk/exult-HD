// SPDX-License-Identifier: GPL-2.0-or-later
import assert from 'node:assert/strict';
import {checkSprite,features} from './civilian-test-utils.mjs';
import {entries,image,read} from './pack-test-utils.mjs';
import {projection,residents} from './residents.mjs';
import {workers} from './workers.mjs';
import {court} from './court.mjs';
import {fellowship} from './fellowship.mjs';
import {britain} from './britain.mjs';
import {jhelom} from './jhelom.mjs';
import {islands} from './islands.mjs';
import {pawsHold} from './paws-hold.mjs';
import {terfinVesper} from './terfin-vesper.mjs';
import {den} from './buccaneers-den.mjs';
import {skara} from './skara-brae.mjs';
import {capital} from './capital.mjs';
import {outlying} from './outlying.mjs';
import {destard} from './destard.mjs';
import {yew} from './yew.mjs';
import {coveMinoc} from './cove-minoc.mjs';

// Check the NPC assignment independently of the renderer. Six distinct
// body shapes are shared within this group or with the four companions.
const roster=[[11,319],[12,451],[13,720],[14,720],[16,318],[17,445],[18,455],
    [19,454],[20,462],[21,455],[22,452],[236,452],[233,468],[234,469],[235,468]];
assert.deepEqual([...residents],roster);
const [version,,...rows]=read('npcs.txt').toString().trim().split(/\r?\n/);
assert.equal(version,'exult-bg-npc-4x-v1');
const records=new Map();
for(const line of rows) {
    const [npc,id,n]=line.split(' ').map(Number);
    if((npc>=7&&npc<=10)||workers.has(npc)||court.has(npc)||fellowship.has(npc)
        ||britain.has(npc)||capital.has(npc)||coveMinoc.has(npc)||yew.has(npc)||jhelom.has(npc)||islands.has(npc)||pawsHold.has(npc)
        ||terfinVesper.has(npc)||den.has(npc)||skara.has(npc)||outlying.has(npc)||destard.has(npc))continue;
    assert.equal(residents.get(npc),id,line);
    const key='npc'+npc+'_'+id+'_'+n;
    assert(!records.has(key),key+' duplicate');
    assert(line.endsWith(' 1 2 rgb'),line);
    records.set(key,line);
}

// Chantu's robe must leave room on both sides of the neck. Measure in
// the actor's coordinates so this also covers the reflected walk cycle.
function checkShoulders(pic,n,key) {
    const {x,y,s,c}=projection(445,n);
    for(const u of [-19,-17,17,19]) {
        if(n===1&&u>0)continue; // His hand swings up beside the ear.
        const covered=v=>pic.pixel(Math.round(2*(x+c*u+s*(v-26))-0.5),
            Math.round(2*(y-s*u+c*(v-26))-0.5))&255;
        for(let v=37;v<=43;v++)assert.equal(covered(v),0,key+' raised shoulder');
        assert.equal(covered(51),255,key+' missing sleeve');
    }
}

const faces=new Set();
let poses=0,registered=0;
for(const [npc,id] of roster) {
    const prefix='npc'+npc+'_'+id+'_';
    const refs=[0,16].map(n=>features(image(prefix+n),id,n));
    faces.add(refs[1].join());
    for(let n=0;n<32;n++) {
        const key=prefix+n,p=n%16;
        const empty=(p>=4&&p<=6&&id!==720&&id!==462)
            ||(p>=14&&![318,445,455].includes(id));
        assert.equal(records.has(key),!empty,key+' occupancy');
        if([318,445,462].includes(id))assert.equal(records.get(key),empty?undefined:
            npc+' '+entries.get(id+'_'+n),key+' registration');
        if(empty)continue;
        const pic=image(key);
        checkSprite(pic,key);
        if(npc===17&&p<=2)checkShoulders(pic,n,key);
        if(p<=10||p>=14) {
            assert.deepEqual(features(pic,id,n),refs[+(n>=16)],key+' head moved');
            registered++;
        }
        poses++;
    }
}
assert.equal(records.size,poses);
assert.deepEqual([poses,registered,faces.size],[364,274,15]);
console.log('Trinsic residents passed. 364 connected poses, 274 registered profiles, 15 distinct faces.');
