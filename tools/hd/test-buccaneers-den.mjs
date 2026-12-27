// SPDX-License-Identifier: GPL-2.0-or-later
import assert from 'node:assert/strict';
import {den} from './buccaneers-den.mjs';
import {entries,image,read} from './pack-test-utils.mjs';
import {checkSprite,features} from './civilian-test-utils.mjs';

const roster=[
    [226,458],[227,458],[228,458],[229,455],[231,454],[222,451],[221,459],[223,459],
    [224,457],[230,458],[232,458],[225,720],[220,462],[240,319],[154,861]
];
assert.deepEqual([...den],roster);
const rows=new Map();
for(const line of read('npcs.txt').toString().trim().split(/\r?\n/).slice(2)){
    const [npc,id,n]=line.split(' ').map(Number),key='npc'+npc+'_'+id+'_'+n;
    assert(!rows.has(key),key+' duplicate');
    if(den.has(npc)){
        assert.equal(den.get(npc),id,key);
        assert(n>=0&&n<32,key);
    }
    rows.set(key,line.slice(line.indexOf(' ')+1));
}
// The pirate and fighter bodies have only personal overrides. Compare
// against Battles and Sentri on those shapes.
const peers=new Map([[458,135],[462,7]]);
const heads=new Set(),variants=new Map();
let count=0,empty=0,aligned=0;
for(const [npc,id] of roster){
    const root='npc'+npc+'_'+id+'_';
    const profiles=id===861?[]:[0,16].map(n=>features(image(root+n),id,n));
    if(profiles.length)heads.add(profiles[1].join());
    for(let n=0;n<32;n++){
        const key=root+n,src=id+'_'+n,p=n%16;
        const ref=peers.has(id)?'npc'+peers.get(id)+'_'+src:src;
        const original=peers.has(id)?rows.get(ref):entries.get(src);
        assert.equal(rows.get(key),original,key+' registration');
        if(!original){empty++;continue}
        const data=read('color/'+key+'.png');
        const previous=variants.get(src)??[read('color/'+ref+'.png')];
        assert(!previous.some(file=>data.equals(file)),key+' reused art');
        previous.push(data);
        variants.set(src,previous);
        const pic=image(key);
        if(id===861){
            // Grod shares a tightly cropped silhouette with Gharl. Compare
            // every edge pixel instead of requiring an empty outer border.
            const troll=image(src);
            assert.deepEqual([pic.w,pic.h],[troll.w,troll.h],key);
            assert(!data.equals(read('color/npc111_'+src+'.png')),key+' reused Gharl');
            for(let y=0;y<pic.h;y++)for(let x=0;x<pic.w;x++)
                if((pic.pixel(x,y)&255)!==(troll.pixel(x,y)&255))assert.fail(key+' silhouette');
        }else{
            checkSprite(pic,key);
            if(p<=10||p>=14){
                assert.deepEqual(features(pic,id,n),profiles[+(n>=16)],key+' shifting face');
                aligned++;
            }
        }
        count++;
    }
}
assert.deepEqual([count,empty,aligned,heads.size],[386,94,276,14]);
// Measure the visible near arm at the same cross sections in the
// 4x display plane, with two samples per displayed pixel.
function armWidth(n,x,y,u,v){
    const pic=image('npc221_459_'+n);
    let span=0;
    for(let k=-12;k<=12;k++){
        const c=pic.pixel(Math.round(2*x+k*u),Math.round(2*y+k*v));
        const red=c>>>24,green=c>>>16&255,blue=c>>>8&255;
        if(red>60&&red>blue*1.13&&red>green*1.04&&green>blue*0.96)span++;
    }
    return span/2;
}
const upper=armWidth(16,49,33,0.77,-0.64),wrist=armWidth(16,54,56,1,0.2);
assert(upper>=6&&upper<=9&&wrist>=3.5&&wrist<=5.5&&upper>wrist+1);
assert(armWidth(0,51,30,0.57,-0.82)<=9);
assert(armWidth(17,65,26,-0.34,0.94)<=7);
console.log("Buccaneer's Den passed. 386 poses, 94 empty slots, 276 head placements and 26 troll silhouettes.");
