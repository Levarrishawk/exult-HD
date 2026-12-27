// SPDX-License-Identifier: GPL-2.0-or-later
// Run against a complete Black Gate pack after build.mjs.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {entries,read,image,components} from './pack-test-utils.mjs';
import {alternateFrames} from './alternates.mjs';

const rows=[];
assert.equal(alternateFrames.size,18);
for(const [id,frames] of alternateFrames)for(const n of frames){
    const key=id+'_'+n,row=entries.get(key);
    assert.match(row,/ 1 2 rgb solid$/,key);
    rows.push(row);
    const png=read(key+'.png'),{w,h,pixel}=image(key);
    assert.equal(png[25],3,key);
    assert.equal(png.readUInt32BE(16),w,key);
    assert.equal(png.readUInt32BE(20),h,key);
    const i=png.indexOf('IDAT',33);
    const data=inflateSync(png.subarray(i+4,i+4+png.readUInt32BE(i-4)));
    assert.equal(data.length,(w+1)*h);
    const inks=new Set();
    for(let y=0;y<h;y++){
        const offset=(w+1)*y;
        assert.equal(data[offset],0,key);
        for(let x=0;x<w;x++){
            const k=data[offset+x+1],ink=pixel(x,y);
            assert(k<224||k===255,key+' unexpected cycle or transform');
            assert.equal(ink&255,k===255?0:255,key);
            if(k!==255)inks.add(ink);
        }
    }
    assert(inks.size>100,key+' missing detail');
    assert.equal(components({w,h,pixel}).length,1,key+' detached detail');
    if(id===806)assert(read('color/'+key+'.png').equals(read('color/946_'+n+'.png')),key);
    if(id===394&&n>=30){
        assert.deepEqual([w,h],[240,576]);
        for(let y=0;y<32*8;y++)for(let x=0;x<w;x++)assert.equal(pixel(x,y)&255,0,key);
        // The second helmet sits two source rows higher. A shared
        // cutoff at row 38 would shave off the top of the dome.
        assert.equal(pixel(5*8,(n===30?39:37)*8)&255,255,key+' helmet');
    }
}
// Guard against collapsing distinct poses or applying a single dye to
// every uniform. The two red/purple guard banks above really do match.
for(const [a,b] of [['394_16','806_16'],['394_30','394_31'],['447_14','447_16'],
    ['226_16','226_17'],['480_16','480_23'],['227_16','617_16'],['617_16','952_16']])
    assert(!read('color/'+a+'.png').equals(read('color/'+b+'.png')),a+' and '+b);
for(const n of [16,17,18,19,23,24,25,26]){
    const {pixel}=image('952_'+n);
    const x=n===23||n===24?8:0,y=n===23?5:0;
    for(const dx of [3,5]){
        const ink=pixel((x+dx)*8+4,(y+6)*8+4);
        assert((ink>>>24)>200&&((ink>>>16)&255)<215,'Ferryman eye '+n);
    }
}
assert.equal(rows.length,423);
// Includes source checksums and registration offsets for every pose.
assert.equal(createHash('sha256').update(rows.join('\n')).digest('hex'),
    'cb665a66729f91f54e8a54240edab847a3c5c11944906ca291011bdd29686a71');
console.log('Verified 423 alternate actors and creatures, source registration, coverage, guard poses and Ferryman eyes.');
