// SPDX-License-Identifier: GPL-2.0-or-later
// Check the packed artwork, including registration at the real lift anchors.
import assert from 'node:assert/strict';
import {read,entries,image,components} from './pack-test-utils.mjs';
import {tabletopFrames} from './tabletop.mjs';

for(const [id,ns] of tabletopFrames) for(const n of ns) {
    const key=id+'_'+n;
    if(id===839&&n===1)assert.match(entries.get(key),/ 1 2 rgb solid cycle$/);
    else assert.match(entries.get(key),/ 1 2 rgb (solid|lit)$/);
    const pieces=components(image(key));
    assert.equal(pieces.length,1,key+' has detached pieces');
    assert(pieces[0]>60,key+' missing detail');
    assert.equal(entries.get(key).endsWith(' lit'),id===338,key+' lighting mode');
}

for(const [id,n] of [[797,4],[388,6],[388,7]]) assert(!entries.has(id+'_'+n));
function anchor(key) {
    const {w,h,pixel}=image(key);
    const [,,left,above]=entries.get(key).split(' ').map(Number);
    return (x,y)=>{
        x+=8*left; y+=8*above;
        return x<0 || y<0 || x>=w || y>=h ? 0 : pixel(x,y);
    };
}
// A lit shape can have a larger canvas. Compare in world coordinates,
// not relative to the top-left corner of its PNG.
for(const n of tabletopFrames.get(336)) {
    const off=anchor('336_'+n),on=anchor('338_'+n);
    let shared=0,missing=0,warm=0;
    for(let y=-264;y<24;y++) for(let x=-264;x<24;x++) {
        const a=off(x,y),b=on(x,y);
        if(a&255) {
            if(b&255) shared++;
            else missing++;
        }
        if((b>>>24)>240 && ((b>>>16)&255)>133 && b!==a) warm++;
    }
    assert(shared>150 && !missing,'Candle moved '+n);
    assert(warm>=32,'Missing flame '+n);
}
// Most drink pairs share the exact same original art. The gold cup
// changes contents without changing its outline.
for(const id of [628,824]) for(let n=0;n<tabletopFrames.get(id).length;n+=2) {
    const a=image(id+'_'+n),b=image(id+'_'+(n+1));
    assert.equal(a.w,b.w);
    assert.equal(a.h,b.h);
    let changed=0;
    for(let y=0;y<a.h;y++)for(let x=0;x<a.w;x++) {
        const p=a.pixel(x,y),q=b.pixel(x,y);
        assert.equal(p&255,q&255);
        if(p!==q) changed++;
    }
    if(id===628 && n===14) assert(changed>80);
    else assert.equal(changed,0);
}
for(const [id,frames] of [[642,30],[377,32],[340,9],[616,16]]) {
    const variants=new Set();
    for(let n=0;n<frames;n++) variants.add(read('color/'+id+'_'+n+'.png').toString('base64'));
    assert.equal(variants.size,frames,'Lost variations in shape '+id);
}
console.log('Tabletop coverage, distinct variants, candle registration, flames and drink states passed');
