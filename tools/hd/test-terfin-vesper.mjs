// SPDX-License-Identifier: GPL-2.0-or-later
import assert from 'node:assert/strict';
import {terfinVesper} from './terfin-vesper.mjs';
import {entries,image,read} from './pack-test-utils.mjs';
import {checkSprite,features} from './civilian-test-utils.mjs';
import {projection} from './residents.mjs';

const roster=[
    [180,473],[181,274],[182,473],[183,473],[186,475],[187,475],[188,475],[189,274],[190,475],
    [203,455],[204,463],[205,462],[206,455],[207,455],[208,265],[209,451],[210,454],
    [211,475],[212,452],[213,471],[214,475],[215,473],[216,473],[217,475],[218,475],[219,473]
];
assert.deepEqual([...terfinVesper],roster);
const rows=new Map();
for(const row of read('npcs.txt').toString().trim().split(/\r?\n/).slice(2)){
    const [npc,id,n]=row.split(' ').map(Number),key='npc'+npc+'_'+id+'_'+n;
    assert(!rows.has(key),key+' duplicate');
    if(terfinVesper.has(npc)){
        assert.equal(terfinVesper.get(npc),id,key);
        assert(n>=0&&n<32,key);
    }
    rows.set(key,row.slice(row.indexOf(' ')+1));
}
// Registration must match the original anchors, hash, sampling and
// transform mode on every shared or previously individualized body.
const peers=new Map([[473,184],[274,197],[475,99],[463,126],[462,7],[471,171]]);
const profiles=new Set(),variants=new Map();
function crown(pic,id,n){
    if(![274,473,471].includes(id))return features(pic,id,n);
    const {x,y}=id===471?projection(id,n):id===274?{x:56.5,y:n===18?55.5:51.5}:{x:55,y:n===17?57:53};
    const values=[];
    for(let j=-9;j<10;j++)for(let i=-9;i<10;i++){
        if(i*i+j*j>80)continue;
        const c=pic.pixel(x*2+i,y*2+j);
        assert.equal(c&255,255,id+'_'+n+' gap in crown');
        values.push(c);
    }
    assert(new Set(values).size>23,id+'_'+n+' flat face');
    return values;
}
let total=0,empty=0,aligned=0;
for(const [npc,id] of roster){
    const root='npc'+npc+'_'+id+'_',winged=id===473||id===274;
    const front=crown(image(root+16),id,16);
    const rear=winged?null:crown(image(root+0),id,0);
    profiles.add(front.join());
    for(let n=0;n<32;n++){
        const key=root+n,src=id+'_'+n,p=n%16;
        const peer=peers.has(id)?'npc'+peers.get(id)+'_'+src:src;
        const original=peers.has(id)?rows.get(peer):entries.get(peer);
        assert.equal(rows.get(key),original,key+' registration');
        if(!original){empty++;continue}
        const pic=image(key);
        checkSprite(pic,key);
        const data=read('color/'+key+'.png');
        const previous=variants.get(src)??[read('color/'+peer+'.png')];
        assert(!previous.some(b=>data.equals(b)),key+' reused frame');
        previous.push(data);
        variants.set(src,previous);
        if(winged?n>=16&&n<=22:p<11||p>13){
            assert.deepEqual(crown(pic,id,n),n<16?rear:front,key+' misaligned face');
            aligned++;
        }
        total++;
    }
}
assert.deepEqual([total,empty,profiles.size,aligned],[628,204,26,416]);
console.log('Terfin and Vesper passed. 628 personal frames, 204 unused slots and 26 distinct faces.');
