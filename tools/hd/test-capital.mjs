// SPDX-License-Identifier: GPL-2.0-or-later
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {capital} from './capital.mjs';
import {youngPose} from './nursery.mjs';
import {entries,read,image} from './pack-test-utils.mjs';
import {checkSprite,features} from './civilian-test-utils.mjs';

const cast=new Map([[31,864],[32,864],[33,864],[45,265],[49,462],[50,265],[51,452],
    [54,472],[55,455],[56,452],[57,455],[59,455],[62,449],[69,319]]);
assert.deepEqual(capital,cast);
const rows=read('npcs.txt').toString().trim().split(/\r?\n/).slice(2);
const records=new Map(rows.map(line=>[line.split(' ').slice(0,3).join('_'),line.slice(line.indexOf(' ')+1)]));
assert.equal(records.size,rows.length);
assert.equal(rows.filter(row=>cast.has(Number(row.split(' ')[0]))).length,326);
const peers=new Map([[462,20],[449,174],[319,11]]);
// Shapes 864 and 472 have no previous HD peers. The digests cover the
// slot order, crop offsets and original game frame fingerprints only.
const hashes=new Map([
    [864,'1c460ea92e8ba18f1b044226f593406d21d1931e9c7f97b3834ea56d7d56754f'],
    [472,'db5366a1e811c216fc48b82954942b1ab6f67dac3993acbc12c512eee192c175']
]);

function crown(pic,npc,id,n){
    if(!hashes.has(id))return features(pic,id,n);
    const {x,y}=youngPose(npc,n),out=[];
    for(let j=-10;j<=10;j++)for(let i=-10;i<=10;i++){
        const p=pic.pixel(2*x+i,2*y+j);
        assert.equal(p&255,255,npc+' pose '+n+' gap in face');
        out.push(p);
    }
    assert(new Set(out).size>64,npc+' flat face');
    return out;
}
const faces=new Set();
let drawn=0,empty=0,aligned=0,repeated=0;
for(const [npc,id] of cast){
    const prefix=npc+'_'+id+'_',registration=[],repeats=new Map();
    const heads=[0,16].map(n=>crown(image('npc'+prefix+n),npc,id,n));
    faces.add(heads[1].join());
    for(let n=0;n<32;n++){
        const p=n%16,k=prefix+n,key='npc'+k,record=records.get(k);
        if((p>=4&&p<=6&&id!==462)||(p>=14&&id!==455)){
            assert(!record,key+' unused');
            empty++;
            continue;
        }
        assert(record?.endsWith(id===449?' 1 2 rgb spirit':' 1 2 rgb'),key+' mode');
        if(!hashes.has(id)){
            const src=id+'_'+n,ref=peers.has(id)?peers.get(id)+'_'+src:src;
            assert.equal(record,peers.has(id)?records.get(ref):entries.get(ref),key+' registration');
            assert(!read('color/'+key+'.png').equals(read('color/'+(peers.has(id)?'npc':'')+ref+'.png')),key+' reused');
        }
        registration.push(record);
        const pic=image(key);
        checkSprite(pic,key);
        if(p<=10||p>=14||(id===864&&p!==13)){
            assert.deepEqual(crown(pic,npc,id,n),heads[+(n>=16)],key+' moving head');
            aligned++;
        }
        if(id===864){
            const fingerprint=record.split(' ')[4],first=repeats.get(fingerprint);
            if(first){
                assert(read('color/'+key+'.png').equals(read('color/'+first+'.png')),key+' changed repeated pose');
                repeated++;
            }else repeats.set(fingerprint,key);
        }
        drawn++;
    }
    if(hashes.has(id))
        assert.equal(createHash('sha256').update(registration.join('\n')).digest('hex'),hashes.get(id));
}
assert.deepEqual([faces.size,drawn,empty,aligned,repeated],[14,326,122,254,36]);
console.log('Checked 14 distinct faces, 326 frames, 122 empty slots, 254 upright heads and 36 repeated nursery poses.');
