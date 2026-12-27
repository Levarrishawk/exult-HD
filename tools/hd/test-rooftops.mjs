// SPDX-License-Identifier: GPL-2.0-or-later
import assert from 'node:assert/strict';
import {entries,image} from './pack-test-utils.mjs';
import {roofFrames} from './rooftops.mjs';

let count=0,clear=0;
for(const [id,frames] of roofFrames)for(const n of frames){
    const key=id+'_'+n,pane=id===853||id===954;
    assert(entries.get(key)?.endsWith(' 1 2 rgb '+(pane?'clear':'roof')),key);
    count++;
    if(pane)clear++;
    if(id!==223&&!pane)continue;
    const {w,h,pixel}=image(key);
    let solid=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)solid+=Number((pixel(x,y)&255)!==0);
    const fraction=solid/(w*h);
    if(id===223)assert(fraction>0.60&&fraction<0.90,key+' missing roof damage');
    if(id===853)assert(fraction>0.32&&fraction<0.40,key+' post outline');
    if(id===954){
        assert(fraction>0.10&&fraction<0.52,key+' pane coverage');
        for(const x of [80,176])for(const y of [80,176])
            assert.equal(pixel(x,y)&255,0,key+' blocked glass');
        assert.equal(pixel(128,128)&255,255,key+' missing crossing');
    }
}
assert.equal(count,184);
assert.equal(clear,18);
for(const n of [3,5,6])assert(!entries.has('853_'+n));

// The two wagon pieces overlap by one original pixel. Their rows and
// grain must line up even if the renderer reverses the draw order.
const left=image('979_0'),right=image('979_1');
for(let y=12;y<left.h-16;y++)for(let x=0;x<8;x++){
    const p=left.pixel(left.w-8+x,y),q=right.pixel(x,y);
    assert(p&255,'Hole between wagon panels');
    assert.equal(p,q,'Wagon seam at '+x+','+y);
}
// The silhouette sampler has a two-pixel radius beyond the overlap.
// No vertical shadow should run down the first column outside it.
function average(x){
    let sum=0;
    for(let y=180;y<460;y++)sum+=right.pixel(x,y)>>>24;
    return sum/280;
}
assert(Math.abs(average(8)-average(12))<8,'Wagon edge shadow');

// Compare both halves of a sloping cap with their own shaded flanks.
// Work in roof space so different amounts of overhang stay registered.
function ridge(key,steep,offset){
    const {pixel}=image(key);
    const [left,above]=entries.get(key).split(' ').slice(2,4).map(Number);
    const sample=(u,v)=>{
        const x=steep?v:u,y=steep?u:v;
        const p=pixel(8*(left-31)+x*2,8*(above-31)+y*2);
        return (p>>>24)+((p>>>16)&255);
    };
    let contrast=0;
    for(let t=14;t<115;t++){
        const d=offset-t/2;
        contrast+=sample(t,d)-0.5*(sample(t,d+6)+sample(t,d-6));
    }
    assert(contrast>2600,'Misaligned cap on '+key);
}
for(const [a,b,steep] of [['908_2','908_3',false],['908_8','908_7',true],
    ['962_9','962_8',true],['171_1','171_0',false],['167_1','167_2',false]]){
    ridge(a,steep,128);
    ridge(b,steep,64);
}
console.log('Checked',count,'roof frames, glass, ruin openings, wagon overlap and ridge registration');
