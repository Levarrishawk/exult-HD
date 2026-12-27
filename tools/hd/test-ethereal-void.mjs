// SPDX-License-Identifier: GPL-2.0-or-later
import assert from 'node:assert/strict';
import {inflateSync} from 'node:zlib';
import {entries,read} from './pack-test-utils.mjs';
import {voidTiles} from './ethereal-void.mjs';

// Independent reference centers from BG SHAPES.VGA, in original cells.
const centers = [[[4,3]], [[2,2]], [[3,1],[1,6]], [[2,0],[5,4],[1,6]]];
assert(!entries.has('48_4') && !entries.has('12_0'));
for (const [n,stars] of centers.entries()) {
    const key = '48_'+n, side = 32*voidTiles;
    const row = entries.get(key).split(' ');
    assert.deepEqual(row.slice(0,4).map(Number),[48,n,8,8]);
    assert.deepEqual(row.slice(5),[String(voidTiles)]);
    const image = read(key+'.png'), p = image.indexOf('IDAT',33);
    assert.deepEqual([image.readUInt32BE(16),image.readUInt32BE(20),image[25]],[side,side,3]);
    const data = inflateSync(image.subarray(p+4,p+4+image.readUInt32BE(p-4)));
    assert.equal(data.length,(side+1)*side);
    for (let y=0; y<side; ++y) assert.equal(data[y*(side+1)],0);
    const variants = new Set();
    for (let j=0; j<voidTiles; ++j) for (let i=0; i<voidTiles; ++i) {
        const ink = (x,y)=>data[(32*j+y)*(side+1)+32*i+x+1];
        const pixels = Array.from({length:1024},(_,r)=>ink(r%32,r>>5));
        variants.add(pixels.join(','));
        assert(pixels.every(v=>v===0 || (v>=73 && v<=87)),key+' opaque blue ramp');
        assert(pixels.filter(v=>v>0).length < (n<2?480:72),key+' black space');
        for (const [cx,cy] of stars) {
            const x=4*cx+2,y=4*cy+2;
            const center=ink(x,y);
            assert(center>=73 && center<=82,key+' star center');
            assert.equal(center,ink(x-1,y-1));
            assert.equal(center,ink(x-1,y));
            assert.equal(center,ink(x,y-1));
            if (n<2) {
                assert(ink(x+5,y)>center && ink(x,y+5)>center,key+' rays');
                assert(ink(x+5,y+5)===0 || ink(x+5,y+5)>ink(x+5,y),key+' distinct cross');
            }
        }
    }
    assert(variants.size>=4,key+' spatial variation');
}
console.log('Ethereal Void passed all four frames and 64 sheet positions.');
