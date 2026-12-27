// SPDX-License-Identifier: GPL-2.0-or-later
import assert from 'node:assert/strict';
import {workers} from './workers.mjs';
import {checkSprite,features} from './civilian-test-utils.mjs';
import {entries,image,read} from './pack-test-utils.mjs';

const roster=[[87,304],[192,304],[196,304],[52,455],[53,454],[60,265],[61,265],
    [177,452],[155,265],[157,265],[158,265],[239,319],[243,265],[58,455],[146,317]];
assert.deepEqual([...workers],roster);
const [version,,...rows]=read('npcs.txt').toString().trim().split(/\r?\n/);
assert.equal(version,'exult-bg-npc-4x-v1');
const records=new Map();
for(const row of rows){
    const [npc,id,n]=row.split(' ').map(Number);
    if(!workers.has(npc))continue;
    const key='npc'+npc+'_'+id+'_'+n;
    assert.equal(workers.get(npc),id,key);
    assert(!records.has(key),key+' duplicate');
    records.set(key,row.slice(row.indexOf(' ')+1));
}

// A ghost is not a connected opaque silhouette. Match the original
// transparent pattern at every sample, including the face and hands.
function checkFisherman(key,ref,pic){
    const shared=image(ref);
    assert.deepEqual([pic.w,pic.h],[shared.w,shared.h],key);
    let changed=0;
    for(let y=0;y<pic.h;y++)for(let x=0;x<pic.w;x++){
        const a=pic.pixel(x,y),b=shared.pixel(x,y);
        if((a&255)!==(b&255))assert.fail(key+' spirit coverage changed');
        if(a!==b)changed++;
    }
    assert(changed>1000,key+' missing personal art');
}

const profiles=new Set();
let poses=0,registered=0,ghosts=0;
for(const [npc,id] of roster){
    const prefix='npc'+npc+'_'+id+'_';
    const refs=id===317?null:[0,16].map(n=>features(image(prefix+n),id,n));
    if(refs)profiles.add(refs[1].join());
    for(let n=0;n<32;n++){
        const key=prefix+n,p=n%16,ref=id+'_'+n;
        const empty=(p>=4&&p<=6&&id!==304)||(p>=14&&id!==304&&id!==455);
        assert.equal(records.has(key),!empty,key+' occupancy');
        if(empty)continue;
        const pic=image(key),record=records.get(key);
        assert(record.endsWith(id===317?' 1 2 rgb spirit':' 1 2 rgb'),key);
        assert.equal(record,entries.get(ref),key+' source or registration');
        assert(!read('color/'+key+'.png').equals(read('color/'+ref+'.png')),key+' generic');
        if(id===317){
            checkFisherman(key,ref,pic);
            ghosts++;
        }else{
            checkSprite(pic,key);
            if(p<=10||p>=14){
                assert.deepEqual(features(pic,id,n),refs[+(n>=16)],key+' head moved');
                registered++;
            }
        }
        poses++;
    }
}
assert.equal(records.size,poses);
assert.deepEqual([poses,registered,profiles.size,ghosts],[368,262,14,22]);
console.log('Workers passed. 346 connected poses, 262 registered profiles and 22 unchanged spirit masks.');
