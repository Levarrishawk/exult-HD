// SPDX-License-Identifier: GPL-2.0-or-later
// Run after building a local Black Gate pack.
import assert from 'node:assert/strict';
import {inflateSync} from 'node:zlib';
import {image,read,components,entries} from './pack-test-utils.mjs';
import {tradeFrames} from './trade.mjs';

let total=0,glass=0,live=0;
const wheel=[934,941,942,951], implementsIds=[625,626,620,589];
for(const [id,ns] of tradeFrames) for(const n of ns) {
    const key=id+'_'+n, clear=id===518 && (n<10 || n>=20);
    const cycle=wheel.includes(id) || (id===933 && n===0) ||
        ((id===719 || id===741) && n%4!==0);
    const role=clear?'clear':cycle?'solid cycle':'solid';
    assert(entries.get(key)?.endsWith(' 1 2 rgb '+role),key+' material');
    const pic=image(key),parts=components(pic);
    assert(parts.length>0 && parts[0]>130,key+' missing detail');
    if(implementsIds.includes(id)) {
        // The lifted pose is split at the actor's hand.
        assert.equal(parts.length,n===1?2:1,key+' handle');
    } else if(wheel.includes(id)) {
        assert((parts[1] || 0)<100,key+' loose part larger than a splash');
    } else if(!clear && ![224,546,916].includes(id)) {
        assert.equal(parts.length,1,key+' detached part');
    }
    if(clear) {
        let holes=0;
        for(let y=0;y<pic.h;y++) for(let x=0;x<pic.w;x++)
            if(!(pic.pixel(x,y)&255)) holes++;
        assert(holes>0.52*pic.w*pic.h,key+' covered pane');
        glass++;
    }
    if(cycle) {
        const p=read(key+'.png'),k=p.indexOf('IDAT',33);
        const data=inflateSync(p.subarray(k+4,k+4+p.readUInt32BE(k-4)));
        const slots=new Set();
        for(const c of data) if(c>=224 && c!==255) {
            assert(c<232,key+' wrong palette range');
            slots.add(c);
        }
        assert(slots.size>=2,key+' missing live water');
        live++;
    }
    total++;
}
// The last two poses are loose particles outside the six forge poses.
for(const n of [6,7]){
    const key='998_'+n;
    assert(!tradeFrames.get(998).includes(n));
    assert.match(entries.get(key),/ 1 2 rgb solid$/);
    assert(components(image(key)).length>1,key);
}
// The dark ash shares shape 224 with mill dust but uses the camp brush.
assert.deepEqual(tradeFrames.get(224),[6,7]);

// Troughs fill from the far corner
// without moving the rim or changing the footprint.
for(const id of [719,741]) for(const base of id===719?[0]:[0,4]) {
    const empty=image(id+'_'+base);
    let previous=0;
    for(let n=1;n<=3;n++) {
        const filled=image(id+'_'+(base+n));
        let changed=0;
        for(let y=0;y<empty.h;y++) for(let x=0;x<empty.w;x++) {
            const a=empty.pixel(x,y),b=filled.pixel(x,y);
            assert.equal(a&255,b&255,'Trough outline');
            changed+=a!==b;
        }
        assert(changed>previous+1000,'Missing water level');
        previous=changed;
    }
}

// Check the painted surfaces, ignoring the source hashes. Frames 0
// and 8 are the same resting pose in the original loom.
for(const [id,area] of [[261,[10,6,20,159]],[651,[61,54,115,60]],[711,[3,134,126,156]]]) {
    const first=image(id+'_0'),[l,t,r,b]=area;
    for(const n of tradeFrames.get(id).slice(1)) {
        const next=image(id+'_'+n);
        for(let y=2*t;y<2*b;y++) for(let x=2*l;x<2*r;x++)
            assert.equal(first.pixel(x,y),next.pixel(x,y),id+' shifting support at '+x+','+y);
        const file=k=>read('color/'+id+'_'+k+'.png');
        assert.equal(file(0).equals(file(n)),id===261 && n===8,id+' phase '+n);
    }
}

// Project both mill pairs onto the same absolute grid. Compare the
// opposite phase order and the rows immediately around each join.
function anchored(id,n) {
    const key=id+'_'+n,{w,h,pixel}=image(key);
    const [,,left,above]=entries.get(key).split(' ').map(Number);
    return (x,y)=>{
        x+=8*left;y+=8*above;
        return x>=0 && x<w && y>=0 && y<h?pixel(x,y):0;
    };
}
for(let n=0;n<3;n++) {
    const a=anchored(942,n),b=anchored(941,n);
    const c=anchored(951,2-n),d=anchored(934,2-n);
    let seam=0,steps=0;
    for(let x=-456;x<40;x++) {
        const upper=a(x,7),lower=b(x,8-5*64);
        if((upper&255) && (lower&255)) seam++;
        if((upper&255)!==(lower&255)) steps++;
        for(let y=-480;y<320;y+=3) {
            const left=y<8?a(x,y):b(x,y-5*64);
            const right=y<8?c(x,y):d(x,y-5*64);
            assert.equal(left,right,'Water wheel registration '+[n,x,y]);
        }
    }
    assert(seam>=70 && steps<22,'Open wheel seam '+[n,seam,steps]);
}
console.log('Checked '+total+' trade frames, '+glass+' clear display cases and '+live+' live water or glint effects.');
