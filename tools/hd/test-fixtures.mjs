// SPDX-License-Identifier: GPL-2.0-or-later
// Check generated pairs including their original in-world offsets.
import assert from 'node:assert/strict';
import {inflateSync} from 'node:zlib';
import {read,entries,image,components} from './pack-test-utils.mjs';
import {fixtureFrames,hasFire} from './fixtures.mjs';

const revised=[[897,Array.from({length:12},(_,i)=>i+2)],...[435,481,535,944].map(id=>[id,[0,1]])];
let checked=0,animated=0;
for(const [id,frames] of [...fixtureFrames,...revised]) for(const n of frames) {
    const key=id+'_'+n, fire=hasFire(id,n), water=id===995 && n===1;
    const cycle=fire || water;
    const role=fire?'lit':'solid';
    assert(entries.get(key)?.endsWith(' 1 2 rgb '+role+(cycle?' cycle':'')),key);
    const pic=image(key), areas=components(pic);
    assert(areas[0]>80,key);
    // The flour is scattered. A lit sconce has two sparks above the wick.
    if(id===435) assert(areas.length===3 && areas[1]<24,key);
    else if(id!==658 || n!==0) assert.equal(areas.length,1,key);
    const p=read(key+'.png'), off=p.indexOf('IDAT',33);
    const bytes=inflateSync(p.subarray(off+4,off+4+p.readUInt32BE(off-4)));
    const slots=new Set();
    for(let y=0;y<pic.h;y++) for(let x=0;x<pic.w;x++) {
        const slot=bytes[y*(pic.w+1)+1+x];
        if(slot>=224 && slot!==255) {
            assert(cycle && slot>= (fire?232:224) && slot<(fire?240:232),key);
            slots.add(slot);
        }
    }
    if(cycle) {
        assert(slots.size>=4,key+' lacks palette motion');
        animated++;
    }
    checked++;
}

function anchored(key) {
    const {w,h,pixel}=image(key);
    const [,,left,above]=entries.get(key).split(' ').map(Number);
    return (x,y)=>{
        x+=left*8; y+=above*8;
        return x>=0 && x<w && y>=0 && y<h?pixel(x,y):0;
    };
}

// Assemble five consecutive sections, left to right or top to bottom.
// In the common seating plane every scanline must be continuous.
for(const stone of [false,true]) for(let k=0;k<4;k++) {
    const side=k%2, rear=k===1 || k===2;
    const start=anchored(stone?'292_'+(28+k):'897_'+(10+k));
    const run=anchored('292_'+((stone?24:8)+k));
    const end=anchored('897_'+((stone?6:2)+k));
    const top=rear?(stone?-64:-68):(stone?-36:-44);
    for(let y=top*2;y<(top+(rear?68:40))*2;y++) {
        let width=0, gap=false;
        for(let x=-160;x<265;x++) {
            const covered=[start,run,run,run,end].some((get,i)=>
                (side?get(y,x-64*i):get(x-64*i,y))&255);
            if(covered) {
                assert(!gap,'Gap at '+[stone,k,x,y]);
                width++;
            } else if(width) gap=true;
        }
        assert(width>=300,'Narrow join at '+[stone,k,y]);
    }
}

for(const n of [0,1]) {
    const on=anchored('435_'+n),off=anchored('481_'+n),spent=anchored('535_'+n);
    for(let y=-60;y<6;y++) for(let x=-60;x<6;x++) {
        // The fire warms the metal but cannot move its outline.
        assert.equal(on(x,y)&255,off(x,y)&255,'Sconce moved on ignition');
        assert.equal(spent(x,y),off(x,y),'Sconce moved when spent');
    }
    for(const [a,b] of [[872,664],[986,712]]) {
        if(a===986 && n) continue;
        const h=image(a+'_'+n),v=image(b+'_'+n);
        assert.equal(h.w,v.h);
        assert.equal(h.h,v.w);
        for(let y=0;y<h.h;y++) for(let x=0;x<h.w;x++)
            assert.equal(h.pixel(x,y),v.pixel(y,x),'Stove orientation');
    }
}
for(const id of [872,664,995]) {
    const cold=image(id+'_0');
    for(let n=1;n<(id===995?5:2);n++) {
        const hot=image(id+'_'+n);
        let changed=0;
        for(let y=0;y<cold.h;y++) for(let x=0;x<cold.w;x++) {
            const a=cold.pixel(x,y),b=hot.pixel(x,y);
            assert.equal(a&255,b&255,'Outline changed for '+id);
            changed+=a!==b;
        }
        assert(changed>900,'Missing state '+id+'_'+n);
    }
}
console.log('Checked '+checked+' fixtures, seating joins, sconce mounts, stove orientations, pot contents and '+animated+' live palette effects.');
