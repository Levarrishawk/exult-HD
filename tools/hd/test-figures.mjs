// SPDX-License-Identifier: GPL-2.0-or-later
// Exercise the actual brushes without an installed game or generated art.
import assert from 'node:assert/strict';
import {figure} from './figures.mjs';
import {limestone} from './gatehouse.mjs';

// Compare a central region of the face in local coordinates even when
// an arm or the head shifts relative to the sprite's top-left corner.
const palette=Buffer.alloc(768,120);
function portrait(id,n,dx=0,dy=0) {
    const sample = figure({w:20,h:16,pixels:Buffer.alloc(320,255)},id,n,palette);
    const marks = [];
    for (let y=22; y<70; ++y) for (let x=15; x<64; ++x) {
        if (Math.abs(x-y)>28 || x+y>104) continue;
        const c = sample(x+dx*2,y+dy*2);
        if (c!==-1) marks.push([x,y,c]);
    }
    return marks;
}
const faces = new Set();
for (const id of [721,989,465,319]) {
    const stand = portrait(id,16);
    assert(new Set(stand.map(([, ,color])=>color)).size>256);
    faces.add(JSON.stringify(stand));
    assert.deepEqual(portrait(id,0),[]);
    for (const n of [17,18,19,23,25,26]) assert.deepEqual(portrait(id,n),stand);
    assert.deepEqual(portrait(id,24,0,id===989 ? 0 : 4),stand);
    if (id===721 || id===989) {
        assert.deepEqual(portrait(id,21,0,8),stand);
        assert.deepEqual(portrait(id,30,32,20),stand);
        assert.deepEqual(portrait(id,31,id===989 ? 28 : 32),stand);
    }
}
assert.equal(faces.size,4);
assert.deepEqual(portrait(720,16),[]);

// A stepped diagonal should have fractional coverage at display resolution.
// Test actual 2x2 footprints, including the tips of one-pixel-wide strokes.
const mask = Buffer.alloc(12*12,255);
for (let i=1; i<10; ++i) mask.fill(124,12*i+1,12*i+i+1);
mask.fill(124,12*10+1,12*10+11);
const edge = figure({w:12,h:12,pixels:mask},720,0,palette);
let partial=0;
for (let y=0; y<96; y+=2) for (let x=0; x<96; x+=2) {
    const quad=[edge(x,y),edge(x+1,y),edge(x,y+1),edge(x+1,y+1)];
    if (quad.includes(-1) && quad.some(c=>c!==-1)) ++partial;
}
assert(partial>20);
assert.equal(edge(80,8),-1);
assert.notEqual(edge(28,60),-1);
const stroke = Buffer.alloc(64,255);
for (let y=1; y<7; ++y) stroke[y*8+4]=124;
assert.notEqual(figure({w:8,h:8,pixels:stroke},720,0,palette)(35,35),-1);

// Uniform metal and cloth cannot acquire artificial periodic ridges.
for (const ink of [124,140]) {
    const flat=figure({w:20,h:20,pixels:Buffer.alloc(400,ink)},720,0,palette);
    const colors=new Set();
    for(let i=24;i<136;i++) colors.add(flat(i,i));
    assert.equal(colors.size,1);
}

// The darkest limestone shade borders the first green. Relief and chips
// must neither cross that boundary nor leave light gaps between pieces.
const stone = limestone({w:8,h:8,pixels:Buffer.alloc(64,162)},0,172);
for (let y=0; y<32; ++y) for (let x=0; x<32; ++x) {
    const c = stone(x,y,162);
    assert(c>=148 && c<=162);
}
console.log('Full-color poses, uniform materials, subpixel edges, thin details and limestone passed.');
