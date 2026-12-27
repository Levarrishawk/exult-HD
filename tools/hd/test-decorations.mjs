// SPDX-License-Identifier: GPL-2.0-or-later
import assert from 'node:assert/strict';
import {entries,image,components,read} from './pack-test-utils.mjs';
import {decorationFrames} from './decorations.mjs';

const frames=new Map();
for(const [id,count] of decorationFrames) {
    const variants=new Set();
    for(let n=0;n<count;n++) {
        const key=id+'_'+n;
        assert.match(entries.get(key),/ 1 2 rgb solid$/);
        const art=image(key),pieces=components(art);
        assert.equal(pieces.length,1,key+' has detached detail');
        assert(pieces[0]>1200,key+' missing artwork');
        frames.set(key,art);
        variants.add(read('color/'+key+'.png').toString('base64'));
    }
    assert.equal(variants.size,count,'Lost variants in '+id);
}
assert.equal(frames.size,63);
// The fiery mirror sequence is separate from the three room mirrors.
for(let n=3;n<10;n++)assert.match(entries.get('848_'+n),/ 1 2 rgb solid cycle$/);

// Pairs of equal-sized canvases should give the same result on both walls.
for(const [id,opposite] of [[657,678],[282,821],[848,268]]) {
    for(let n=0;n<decorationFrames.get(id);n++){
        const a=frames.get(id+'_'+n),b=frames.get(opposite+'_'+n);
        assert.equal(a.w,b.h);
        assert.equal(a.h,b.w);
        for(let y=0;y<a.h;y++) for(let x=0;x<a.w;x++)
            assert.equal(a.pixel(x,y),b.pixel(y,x),'Orientation '+id+'_'+n);
    }
}

// In the unprojected cloth plane the passage is clear from the
// bottom of the gathered swag down to the hem.
for(let n=0;n<12;n+=2) {
    const key='657_'+n,other='657_'+(n+1);
    const anchor=k=>entries.get(k).split(' ').slice(2,4);
    assert.deepEqual(anchor(key),anchor(other));
    const opened=frames.get(key),closed=frames.get(other);
    for(let y=104;y<168;y++) for(let u=82;u<148;u++) {
        assert.equal(opened.pixel(u+y,y)&255,0,key+' blocked opening');
        assert.equal(closed.pixel(u+y,y)&255,255,other+' gap in drapes');
    }
}
for(const id of [268,848]) {
    const a=frames.get(id+'_0');
    for(const n of [1,2]) {
        const b=frames.get(id+'_'+n);
        let changed=0;
        for(let y=0;y<a.h;y++)for(let x=0;x<a.w;x++) {
            const p=a.pixel(x,y),q=b.pixel(x,y);
            assert.equal(p&255,q&255,'Mirror silhouette moved');
            if(p!==q) changed++;
        }
        assert(changed>4000,'Missing glass state');
    }
}
// Sample the two original holes in the torn blue tapestry.
for(const id of [849,293]) {
    const {pixel}=frames.get(id+'_7');
    for(const [x,y] of [[20,10],[22,12],[13,2]]) {
        const a=x*8+4,b=y*8+4;
        assert.equal((id===849?pixel(a,b):pixel(b,a))&255,0,'Covered tear in '+id);
    }
}
console.log('Decorations passed coverage, variants, paired projections, curtain openings, glass states and torn cloth');
