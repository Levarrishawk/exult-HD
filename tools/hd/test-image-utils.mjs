// SPDX-License-Identifier: GPL-2.0-or-later
// Shared assertions for the builder's RGBA companions (one IDAT,
// no row filters) and four-way connectivity at supersampled size.
import assert from 'node:assert/strict';
import {inflateSync} from 'node:zlib';

export function decodeCompanion(p,key) {
    const w=p.readUInt32BE(16),h=p.readUInt32BE(20);
    const i=p.indexOf('IDAT',33),data=inflateSync(p.subarray(i+4,i+4+p.readUInt32BE(i-4)));
    assert.equal(data.length,h*(4*w+1));
    for(let y=0;y<h;y++) assert.equal(data[y*(4*w+1)],0,key);
    const pixel=(x,y)=>data.readUInt32BE((4*w+1)*y+4*x+1);
    return {w,h,pixel};
}
export function components({w,h,pixel}) {
    const mask=new Uint8Array(w*h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++) mask[y*w+x]=pixel(x,y)&255;
    const areas=[];
    const stack=[];
    for(let k=0;k<mask.length;k++) {
        if(!mask[k]) continue;
        stack.push(k);mask[k]=0;
        let area=0;
        while(stack.length) {
            const p=stack.pop(),x=p%w;
            area++;
            for(const q of [p-w,p+w,x>0?p-1:-1,x<w-1?p+1:-1]) {
                if(mask[q]) {mask[q]=0;stack.push(q);}
            }
        }
        areas.push(area);
    }
    return areas.sort((a,b)=>b-a);
}
