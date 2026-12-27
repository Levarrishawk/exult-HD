// SPDX-License-Identifier: GPL-2.0-or-later
import assert from 'node:assert/strict';
import {storyBodies,fellowship} from './fellowship.mjs';
import {entries,read,image} from './pack-test-utils.mjs';
import {features,checkSprite} from './civilian-test-utils.mjs';
import {projection} from './residents.mjs';

assert.deepEqual([...storyBodies],[[482,26],[403,26],[881,275],[882,276],[506,273],[805,274]]);
assert.deepEqual([...fellowship],[[81,448],[250,318],[251,318],[167,455],[185,473],
    [202,451],[156,452],[63,452],[184,473],[246,318]]);
const personal=new Map();
for(const row of read('npcs.txt').toString().trim().split(/\r?\n/).slice(2)){
    const [npc,id,n]=row.split(' ').map(Number);
    if(!fellowship.has(npc))continue;
    assert.equal(fellowship.get(npc),id,row);
    const key='npc'+npc+'_'+id+'_'+n;
    assert(!personal.has(key),key);
    personal.set(key,row.slice(row.indexOf(' ')+1));
}
let shared=0,named=0,empty=0,aligned=0;
const heads=new Set();
function checkGoatee(pic,id,n,key){
    // Sample in the head's coordinate system, with two pixels per unit.
    const {x,y,c,s}=projection(id,n);
    function brightness(u,v){
        const i=2*u,j=2*(v-26);
        const rgba=pic.pixel(2*x+Math.floor(c*i+s*j),2*y+Math.floor(c*j-s*i));
        assert.equal(rgba&255,255,key+' hole in face or collar');
        return ((rgba>>>24)+2*(rgba>>>16&255)+(rgba>>>8&255))/4;
    }
    const root=brightness(-8,44),tip=brightness(-9.4,47.5);
    assert(root+45<Math.min(brightness(-9,36.5),brightness(-1,40.5)),key+' beard on lip or jaw');
    assert(tip+90<Math.min(brightness(-13,47),brightness(-4,47)),key+' missing beard point on collar');
}
function test(id,prefix,records){
    const winged=id===473;
    const refs=winged?null:[0,16].map(n=>features(image(prefix+n),id,n));
    if(refs&&id!==403)heads.add(refs[1].join());
    for(let n=0;n<32;n++){
        const p=n%16,key=prefix+n;
        const blank=winged?(p>=7&&p<=10)||p>=14:
            (p>=4&&p<=6&&id!==506&&id!==805)||(p>=14&&![318,448,455].includes(id));
        assert.equal(records.has(key),!blank,key+' occupancy');
        if(blank){empty++;continue}
        const pic=image(key);
        checkSprite(pic,key);
        assert(records.get(key).endsWith(' 1 2 rgb'),key+' draw mode');
        if(refs&&(p<=10||p>=14)){
            assert.deepEqual(features(pic,id,n),refs[+(n>=16)],key+' face shifted');
            if((id===482||id===403)&&n>=16)checkGoatee(pic,id,n,key);
            aligned++;
        }
        if(id===403){
            // Identical original pixels and anchors. Only the shape ID differs.
            assert.equal(records.get(key).slice(3),records.get('482_'+n).slice(3));
            for(const ext of ['','color/'])
                assert(read(ext+key+'.png').equals(read(ext+'482_'+n+'.png')),key+' alternate Batlin');
        }
        if(records===personal){
            const other=id+'_'+n;
            if(entries.has(other)){
                assert.equal(records.get(key),entries.get(other),key+' different anchor');
                assert(!read('color/'+key+'.png').equals(read('color/'+other+'.png')),key+' shared artwork');
            }
            if(winged)assert(!read('color/'+key+'.png').equals(
                read('color/npc'+(prefix.startsWith('npc185_')?184:185)+'_473_'+n+'.png')),key+' twin');
            named++;
        }else shared++;
    }
}
for(const id of storyBodies.keys())test(id,id+'_',entries);
for(const [npc,id] of fellowship)test(id,'npc'+npc+'_'+id+'_',personal);
assert.deepEqual([shared,named,personal.size,empty,aligned,heads.size],[144,236,236,132,256,13]);
console.log('Fellowship passed. 144 shared and 236 personal frames, 132 empty slots, 256 aligned profiles and 22 matching alternate Batlin poses.');
