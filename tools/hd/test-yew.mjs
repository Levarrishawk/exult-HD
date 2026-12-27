// SPDX-License-Identifier: GPL-2.0-or-later
import assert from 'node:assert/strict';
import {projection} from './residents.mjs';
import {yew} from './yew.mjs';
import {entries,image,read} from './pack-test-utils.mjs';
import {checkSprite,features} from './civilian-test-utils.mjs';

// In the two standing views, measure across the actor's own shoulder
// axis so that right and left facings use the same proportions.
function checkStance(pic,id,n,key){
    const {x,y,c,s}=projection(id,n);
    function span(v){
        const widths=[];
        let inside=false;
        for(let u=-32;u<=32;u+=0.5){
            const i=Math.floor(2*(x+c*u+s*v)),j=Math.floor(2*(y+c*v-s*u));
            const on=i>=0&&i<pic.w&&j>=0&&j<pic.h&&(pic.pixel(i,j)&255);
            if(on&&!inside)widths.push(0);
            if(on)widths[widths.length-1]+=0.5;
            inside=on;
        }
        return widths;
    }
    const crown=span(0),shoulders=span(22),calves=span(84);
    assert.equal(crown.length,1,key+' broken crown');
    assert.equal(shoulders.length,1,key+' disconnected shoulders');
    assert(crown[0]<0.74*shoulders[0],key+' oversized head');
    assert.equal(calves.length,2,key+' leg separation');
    assert(calves.every(w=>w>6&&w<14),key+' calf width');
}

const roster=[
    [255,229],[241,228],[102,445],[108,454],[105,451],[106,265],[117,720],
    [112,265],[111,861],[114,448],[242,318],[245,318],[238,318],[104,460],
    [115,461],[116,265],[103,485],[109,318],[110,445],[6,479],[98,479],
    [100,479],[101,479]
];
assert.deepEqual([...yew],roster);
const records=new Map();
for(const row of read('npcs.txt').toString().trim().split(/\r?\n/).slice(2)){
    const [npc,id,n]=row.split(' ').map(Number);
    const key='npc'+npc+'_'+id+'_'+n;
    assert(!records.has(key),key+' duplicate');
    if(yew.has(npc))assert.equal(yew.get(npc),id,key);
    records.set(key,row.slice(row.indexOf(' ')+1));
}

// The Bee Cave pair and Thad retain their original poses. The front
// and rear anchors and source hashes come directly from SHAPES.VGA.
const peers=new Map([[445,17],[448,81],[318,16],[460,10],[461,94]]);
const first=new Map([
    ['229_0','26 24 82773c6b'],['229_16','25 24 f58a52b8'],
    ['228_0','28 24 b3237160'],['228_16','26 24 3f5c6a2d'],
    ['485_0','29 25 8d92ab20'],['485_16','26 24 6dbc3f78']
]);
const profiles=[new Set(),new Set()];
let poses=0,aligned=0,empty=0;
for(const [npc,id] of roster){
    const key='npc'+npc+'_'+id+'_';
    const creature=id===861||id===479;
    const heads=creature?[]:[0,16].map(n=>features(image(key+n),id,n));
    heads.forEach((pixels,i)=>profiles[i].add(pixels.join()));
    for(let n=0;n<32;n++){
        const p=n%16,slot=key+n;
        const blank=id===479?!(p<4||p>=10&&p<14):
            id===861?p===10||p>13:
            (p>=4&&p<=6&&![228,229,485,720,460,461].includes(id))||
            (p>=14&&![445,318,448].includes(id));
        assert.equal(records.has(slot),!blank,slot+' occupancy');
        if(blank){empty++;continue}
        const src=id+'_'+n,peer=peers.get(id),ref=peer?'npc'+peer+'_'+src:src;
        const row=records.get(slot);
        if([228,229,485].includes(id)){
            assert.equal(row,entries.get(src),src+' registration');
            if(first.has(src))assert.equal(row.split(' ').slice(2,5).join(' '),first.get(src),slot);
        }else{
            assert.equal(row,peer?records.get(ref):entries.get(ref),slot+' registration');
            assert(!read('color/'+slot+'.png').equals(read('color/'+ref+'.png')),slot+' reused sprite');
        }
        assert(row.endsWith(' 1 2 rgb'),slot+' mode');
        const pic=image(slot);
        if(creature){
            // These original frames touch the border. Compare the complete
            // silhouette directly to the shared troll or emp instead.
            const original=image(src);
            assert.deepEqual([pic.w,pic.h],[original.w,original.h]);
            for(let y=0;y<pic.h;y++)for(let x=0;x<pic.w;x++)
                if((pic.pixel(x,y)&255)!==(original.pixel(x,y)&255))assert.fail(slot+' silhouette');
            if(id===479)for(const other of [6,98,100,101]){
                if(other>=npc)continue;
                assert(!read('color/'+slot+'.png').equals(read('color/npc'+other+'_'+src+'.png')),slot+' same emp');
            }
        }else checkSprite(pic,slot);
        if((id===228||id===229)&&p===0)checkStance(pic,id,n,slot);
        if(!creature&&(p<=10||p>=14)){
            assert.deepEqual(features(pic,id,n),heads[+(n>=16)],slot+' moving head');
            aligned++;
        }
        poses++;
    }
}
assert.deepEqual([poses,aligned,empty],[550,352,186]);
assert.equal(profiles[1].size,18);
console.log('Yew and the Great Forest passed. 550 personal frames, 352 aligned heads, 90 creature poses and 186 unused slots.');
