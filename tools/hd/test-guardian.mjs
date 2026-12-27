// SPDX-License-Identifier: GPL-2.0-or-later
// Exercise the actual installed PNGs without requiring game data.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {entries,image,read} from './pack-test-utils.mjs';
import {guardianSurface,isGenerator} from './guardian.mjs';

const rows=[...entries.values()].filter(line=>{
    const [id,n]=line.split(' ').map(Number);
    return id===577||id===168||guardianSurface(id,n);
});
assert.equal(rows.length,134);
assert.equal(createHash('sha256').update(rows.sort().join('\n')).digest('hex'),
    '7f5458061ba84c036fe67fc4ead86f430f9cee09ee88f301761c1ccd9301f3b0');
const counts=new Map(),slots=new Set();
for(const line of rows){
    const [id,n]=line.split(' ').map(Number),key=id+'_'+n;
    const {w,h,pixel}=image(key),file=read(key+'.png'),start=file.indexOf('IDAT',33);
    assert.deepEqual([file[25],file.readUInt32BE(16),file.readUInt32BE(20)],[3,w,h],key);
    const ink=inflateSync(file.subarray(start+4,start+4+file.readUInt32BE(start-4)));
    assert.equal(ink.length,(w+1)*h);
    let opaque=0,white=0,blue=0,highest=0;
    for(let y=0;y<h;y++){
        assert.equal(ink[y*(w+1)],0);
        for(let x=0;x<w;x++){
            const v=pixel(x,y),a=ink[y*(w+1)+1+x];
            if((v&255)!==(a===255?0:255))assert.fail(key+' opacity');
            if(a===255)continue;
            if(a>=224)slots.add(a);
            highest=Math.max(highest,a);
            opaque++;
            if((v>>>24)>214)white++;
            if(((v>>>8)&255)>(v>>>24)+37)blue++;
        }
    }
    if(highest>=240)assert(isGenerator(id),key+' effect ink');
    assert.equal(line.split(' ')[9],highest>=240?'cycle-all':highest>=224?'cycle':undefined,key);
    assert(opaque>0,key);
    if(id===198){
        const intensity=(x,y)=>(pixel(x,y)>>>8)&255;
        const core=intensity(w/2,4);
        assert(core>75&&core<150,'Keep the floor visible through the blue light');
        assert(intensity(w/2,h-1)<5&&intensity(0,4)<5,'Feather the reflection');
    }
    if(id===305)assert((pixel(w/2,h/2)>>>24)<20,'Gate opening too bright');
    counts.set(key,{white,blue,opaque});
}
for(const slot of [224,225,226,227,228,229,230,231,244,245,246,247])
    assert(slots.has(slot),'Missing live color '+slot);

for(const base of [234,238,242]){
    const states=new Set(),brightness=[];
    for(let n=0;n<8;n++){
        let white=0,blue=0;
        const signature=createHash('sha256');
        for(let k=0;k<4;k++){
            const key=(base+k)+'_'+n,frame=counts.get(key);
            assert(frame,key);
            signature.update(read('color/'+key+'.png'));
            white+=frame.white;blue+=frame.blue;
        }
        states.add(signature.digest('hex'));
        brightness.push(white);
        if(n===0)assert(blue>9000,'Missing portal');
        if(n===7)assert(blue<2000,'Portal still visible');
    }
    assert.equal(states.size,8,'Duplicate assembly in '+base);
    assert.equal(brightness.indexOf(Math.max(...brightness)),base===238?4:5);
}

// Every pair of neighbouring 44-pixel slabs overlaps by four pixels.
// Compare all four subpixel samples at every point shared by both slabs.
const floor=Array.from({length:9},(_,i)=>image('412_'+i));
for(let n=0;n<9;n++)for(const step of [1,3]){
    if(step===1?n%3===2:n>5)continue;
    const dx=step===1?320:0,dy=step===1?0:320;
    let overlap=0;
    for(let y=dy;y<352;y++)for(let x=dx;x<352;x++){
        const a=floor[n].pixel(x,y),b=floor[n+step].pixel(x-dx,y-dy);
        if((a&255)&&(b&255)){
            assert.equal(a,b,'Dais seam '+n+'/'+(n+step));
            overlap++;
        }
    }
    assert(overlap>8000);
}
for(let n=0;n<3;n++){
    const a=counts.get('577_'+n),b=counts.get('577_'+(n+3));
    assert.equal(a.opaque,b.opaque);
    assert(a.white>b.white);
}
console.log('Verified 134 frames, 24 generator states, live highlights and all 12 dais joins.');
