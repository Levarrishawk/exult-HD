// SPDX-License-Identifier: GPL-2.0-or-later
// Check generated terrain independently of the game installation.
import assert from 'node:assert/strict';
import {cobbles, grass, grassTiles, roadTiles, verge} from './terrain.mjs';
import {dirt, dirtFrames, rut} from './dirt.mjs';

const blank = c => ({pixels:Buffer.alloc(64,c)});
const size = 32;
const grassSample = grass(blank(170), 0, 71);
const block = (sample, tx, ty) => Buffer.from(Array.from({length:1024},
    (_,i) => sample(tx*size+i%size,ty*size+Math.floor(i/size))));
const countPatterns = (sample, tiles) => {
    const seen = new Set();
    for (let y=0; y<tiles; ++y) for (let x=0; x<tiles; ++x) {
        seen.add(block(sample,x,y).toString('base64'));
    }
    return seen.size;
};

const road = cobbles(blank(127),0);
assert.equal(countPatterns(road,roadTiles),roadTiles**2);
assert.equal(countPatterns(grassSample,grassTiles),grassTiles**2);
// Open patches intentionally share the underlying meadow. Compare the full
// sheets so two bare patches at one position cannot invalidate the test.
const repeat = grass(blank(170),0,71), other = grass(blank(170),0,72);
let changed = 0;
for (let y=0; y<grassTiles; ++y) for (let x=0; x<grassTiles; ++x) {
    const original = block(grassSample,x,y);
    assert.deepEqual(original,block(repeat,x,y));
    if (!original.equals(block(other,x,y))) ++changed;
}
assert(changed > grassTiles**2/2);

// The original 8x8 outside tiles have a one-pixel dark diagonal and
// grass strictly on one side. Verify all four orientations, including the
// stable entrance at 9+20 and 18+11. Test the rendered index as well.
const grassSide = [
    (x,y) => x<y, (x,y) => x+y<31, (x,y) => x+y>31, (x,y) => x>y
];
for (const [i, onGrass] of grassSide.entries()) {
    const outer = 8+i, inner = 21-i;
    const sample = cobbles(blank(124),outer);
    const left = i<2 ? outer : inner;
    const right = i<2 ? inner : outer;
    for (let y=0; y<size; ++y) {
        for (let x=0; x<size; ++x) {
            assert.equal(sample(x,y)>=164,onGrass(x,y), 'Wrong grass side on frame '+outer);
            assert.equal(verge(inner,x,y).across,verge(outer,x,y).across+size);
        }
        const a = verge(left,31,y), b = verge(right,32,y);
        assert.equal(Math.abs(a.across-b.across),1);
        assert.equal(Math.abs(a.along-b.along),0.5);
    }
}
console.log('All four curb orientations, paired joints and terrain variation passed.');

// Follow the two wheel paths in both directions, including the shallow
// offsets and the four tight turns. Check the complete shared cross-section.
const joins = [
    [4,5,16],[5,4,16],[16,4,16],[5,17,16],[17,11,24],[10,16,24],
    [14,20,8],[21,15,8],[20,4,16],[5,21,16],[12,9,16],[8,13,16],
    [8,0,16],[1,9,16],[2,13,16],[12,3,16]
];
const vertical = [
    [6,7,16],[7,6,16],[6,22,16],[7,23,16],[18,6,16],[19,7,16],
    [22,12,24],[23,13,8],[8,18,24],[9,19,8],[10,15,16],[11,14,16],
    [10,0,16],[11,1,16],[2,15,16],[3,14,16]
];
for (const [pairs,down] of [[joins,false],[vertical,true]]) {
    const at = (n,t,edge) => down ? rut(n,t,edge) : rut(n,edge,t);
    for (const [a,b,mid] of pairs) {
        assert(Math.abs(at(a,mid,32))<1e-6, 'rut centre '+a+' to '+b);
        for (let t=0; t<=32; t++) {
            const delta = Math.abs(Math.abs(at(a,t,32))-Math.abs(at(b,t,0)));
            assert(delta < 1e-6, 'rut join '+a+' to '+b);
        }
    }
}

const mud=dirt(blank(144),149,0,61);
const bare=dirt(blank(144),23,0,61);
assert.equal(countPatterns(mud,grassTiles),grassTiles**2);
const wheelTrack=dirt(blank(144),25,6,61);
let darker=0;
for (let y=0; y<32*grassTiles; ++y) {
    if (wheelTrack(16,y)>bare(16,y)) ++darker;
    assert.equal(wheelTrack(0,y),bare(0,y));
}
assert(darker>32*grassTiles*0.8);
const patch=blank(144);
for (let y=0; y<8; ++y) patch.pixels.fill(170,y*8,y*8+4);
const bank=dirt(patch,138,4,61), same=dirt(patch,138,4,61);
for (let y=0; y<grassTiles; ++y) {
    assert.deepEqual(block(bank,0,y),block(same,0,y));
    assert.deepEqual(block(bank,0,y),block(bank,grassTiles,y));
    for (let j=0; j<32; ++j) {
        assert(bank(0,32*y+j)>=165);
        assert(bank(31,32*y+j)<165);
    }
}
for (const [id,frames] of dirtFrames) {
    assert.equal(new Set(frames).size,frames.length);
    for (const n of frames) assert(n>=0 && n<32,id+' frame '+n);
}
console.log('Grass borders, mud variation and all 24 wheel track pieces passed.');
