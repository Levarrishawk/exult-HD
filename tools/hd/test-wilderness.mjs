// SPDX-License-Identifier: GPL-2.0-or-later
// Inspect a finished BG pack without needing the user's game archives.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {entries,image,read,components} from './pack-test-utils.mjs';
import {wildernessFrames,meadowFrames} from './wilderness.mjs';

function keys(groups){
    return [...groups].flatMap(([id,frames])=>frames.map(n=>id+'_'+n));
}
const plants=keys(wildernessFrames),meadows=keys(meadowFrames);
assert.deepEqual([plants.length,meadows.length],[118,82]);
const rows=[...plants,...meadows].map(k=>entries.get(k));
assert.equal(new Set(rows).size,200);
assert.equal(createHash('sha256').update(rows.sort().join('\n')).digest('hex'),
    'e80efe951abe15c265d762345c0d9e0b517e5e9a81d681bbf34a7015aca0141b');

function indexed(key,w,h){
    const png=read(key+'.png'),start=png.indexOf('IDAT',33);
    assert.deepEqual([png[25],png.readUInt32BE(16),png.readUInt32BE(20)],[3,w,h],key);
    const data=inflateSync(png.subarray(start+4,start+4+png.readUInt32BE(start-4)));
    assert.equal(data.length,h*(w+1));
    for(let y=0;y<h;y++)assert.equal(data[y*(w+1)],0,key);
    return (x,y)=>data[y*(w+1)+1+x];
}

for(const key of meadows){
    assert(entries.get(key).endsWith(' 8'),key);
    const index=indexed(key,256,256);
    let petals=0;
    for(let y=0;y<256;y++)for(let x=0;x<256;x++){
        const p=index(x,y);
        if(p>=18&&p<=30)petals++;
        else if(p<165||p>175)assert.fail(key+' unexpected meadow color '+p);
    }
    assert.equal(petals>0,key.startsWith('4_'),key);
}

for(const key of plants){
    assert(entries.get(key).endsWith(' 1 2 rgb solid'),key);
    const pic=image(key),{w,h,pixel}=pic,index=indexed(key,w,h);
    let ink=0,red=0,blue=0,yellow=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const v=pixel(x,y),p=index(x,y);
        if((v&255)!==(p===255?0:255)||(p!==255&&p>=224))assert.fail(key+' opacity or effect ink');
        if(p===255)continue;
        ink++;
        const r=v>>>24,g=v>>>16&255,b=v>>>8&255;
        if(r>g+72&&r>b+40)red++;
        if(b>r+52&&b>g+26)blue++;
        if(r>180&&g>130&&g>b+54)yellow++;
    }
    assert(ink>0,key);
    assert.equal(ink===w*h,key==='314_15',key);
    if(/^(453_[678]|619_[012]|669_[45])$/.test(key))
        assert(components(pic)[0]>ink*0.99,key+' disconnected leaves or trunk');
    if(key.startsWith('674_')||key.startsWith('826_'))
        assert.equal(blue>10000,key!=='674_2',key+' silverleaf crown');
    if(key==='453_4'||key==='669_1')assert(red>1000,key+' missing fruit or blossoms');
    if(key==='817_2')assert(yellow>1000,key+' missing yellow blossoms');
}

// Opening and closing use the same cels in reverse order. Noise in
// the leaf highlights must not change on the return trip.
const color=(id,n)=>read('color/'+id+'_'+n+'.png');
assert.equal(new Set(Array.from({length:7},(_,i)=>
    createHash('sha256').update(color(160,i)).digest('hex'))).size,7);
for(let n=1;n<=5;n++)assert(color(160,n).equals(color(160,12-n)));
for(let n=1;n<=5;n++){
    assert(color(671,n).equals(color(671,n+6)));
    if(n<5)assert(color(671,n).equals(color(671,n+12)));
}
console.log('Verified 118 vegetation sprites, 82 meadow tiles, plant connectivity and repeated cels.');
