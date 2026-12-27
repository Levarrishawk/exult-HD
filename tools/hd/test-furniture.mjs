// SPDX-License-Identifier: GPL-2.0-or-later
// Test the installed images, including projected faces outside each top.
import assert from 'node:assert/strict';
import {entries,image,components} from './pack-test-utils.mjs';
import {furnitureFrames} from './furniture.mjs';

for(const [id,count] of furnitureFrames) for(let n=0;n<count;n++) {
    const key=id+'_'+n;
    assert.match(entries.get(key),/ 1 2 rgb solid$/);
    const pieces=components(image(key));
    assert.equal(pieces.length,1,key+' has detached furniture parts');
}

// Each orientation must put the mattress, cover, pillows and feet in the
// same place after Exult transposes the frame. Stone carvings differ.
for(let n=0;n<=16;n++) {
    if(n===1) continue;
    const a=image('1011_'+n),b=image('696_'+n);
    assert.equal(a.w,b.h);
    assert.equal(a.h,b.w);
    for(let y=0;y<a.h;y++)for(let x=0;x<a.w;x++)
        assert.equal(a.pixel(x,y),b.pixel(y,x),'Bed orientation '+n);
    if(n>=3) {
        const y0=n%2 ? 9 : 156;
        for(let y=y0;y<a.h-42;y++)for(let x=36;x<a.w-39;x++)
            assert.equal(a.pixel(x,y)&255,255,'Gap in bed cover '+n);
    }
}
const desk=image('407_0'),other=image('407_1');
for(let y=0;y<190;y++) for(let x=0;x<300;x++)
    assert.equal(desk.pixel(x,y),other.pixel(x,y),'Writing surface moved');

// Trinsic uses an end cap, four identical middle pieces and a foot.
// Every slice at depth z shifts both axes by z samples. The side face
// crosses the tile boundary, so holes are visible even if the top is solid.
const sections=[6,9,9,9,9,12].map(n=>image('847_'+n));
for(const [j,section] of sections.entries()) {
    for(let y=0;y<128;y++) {
        for(let x=3;x<128;x++) {
            if(y<3 && !j) continue;
            assert.equal(section.pixel(x,y)&255,255,'Hole in counter top');
        }
        for(let z=0;z<64;z++) {
            const x=128+z,v=y+z;
            assert.equal(section.pixel(x,v)&255,255,'Hole in counter return');
            if(v>=128 && j+1<sections.length)
                assert.equal(sections[j+1].pixel(x,v-128)&255,0,'Counter overlap');
        }
    }
}
console.log('Furniture coverage, connected supports, bed orientations, desk alignment and counter joins passed');
