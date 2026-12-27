// SPDX-License-Identifier: GPL-2.0-or-later
// Synthetic fixtures exercise the joins without shipping game artwork.
import assert from 'node:assert/strict';
import {coast,coastTints,surf,breaker,bubbles} from './coast.mjs';
import {marshPlant,plantFrames} from './wetlands.mjs';

const flat=c=>({pixels:Buffer.alloc(64,c)});
const blue=coast(flat(80),8,8,17);
const beach=coast(flat(138),10,0,23);
const seaBed=coast(flat(80),19,2,41);
const swash=surf([80,138].map(c=>({w:64,h:64,pixels:Buffer.alloc(4096,c)})));
const water=surf([{w:64,h:64,pixels:Buffer.alloc(4096,80)}])(0);
const sand=surf([{w:64,h:64,pixels:Buffer.alloc(4096,138)}])(0);
const samples=new Set();
for(let y=0;y<256;y++) for(let x=0;x<256;x++) {
    const c=blue(x,y,80);
    assert.equal(c,seaBed(x,y,80));
    assert.equal(c,blue(x+256,y+256,80));
    assert.equal(c,water(x,y,80));
    assert.equal(sand(x,y,138),beach(x,y,138));
    assert(coastTints.has(c));
    samples.add(c);
}
assert(samples.size>=6);
assert(swash(0)(11,9,80)<90 && swash(1)(11,9,138)>=134);
const spark=coast(flat(226),8,11,13);
assert.equal(spark(2,1,226),226);
assert(!coastTints.has(226));
const anchor=breaker({w:8,h:8,pixels:Buffer.alloc(64,81)});
assert.equal(anchor(19,3,81),255);
const wash=breaker({w:8,h:8,pixels:Buffer.alloc(64,73)});
assert.equal(wash(19,3,73),73);
const swamp=c=>bubbles({w:16,h:16,pixels:Buffer.alloc(256,c)})(17,28);
assert(swamp(163)<swamp(171));
for(const id of [321,323,611]) for(let n=0;n<plantFrames.get(id);n++) {
    if(id===321 && n===11) continue;
    const source={w:64,h:64};
    const sample=marshPlant(source,id,n,17),again=marshPlant(source,id,n,17);
    let count=0;
    for(let y=0;y<512;y+=4) for(let x=0;x<512;x+=4) {
        const ink=sample(x,y);
        assert.equal(ink,again(x,y));
        if(ink!==-1) count++;
    }
    assert(count>10 && count<8192);
}
console.log('Coastal joins, tint slots, animation masks and plant coverage passed');
