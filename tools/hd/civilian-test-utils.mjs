// SPDX-License-Identifier: GPL-2.0-or-later
import assert from 'node:assert/strict';
import {inflateSync} from 'node:zlib';
import {components,read} from './pack-test-utils.mjs';
import {projection} from './residents.mjs';

// Head samples should move together with the original crown, even when
// an extended arm changes the source bounding rectangle.
export function features(pic,id,n) {
    const {x,y}=projection(id,n),samples=[];
    for(let j=-13;j<=11;j++)for(let i=-13;i<=11;i++) {
        if(Math.abs(i-j)>17||i+j>13||i+j<-21)continue;
        const ink=pic.pixel(x*2+i,y*2+j);
        assert.equal(ink&255,255,id+'_'+n+' gap in crown');
        samples.push(ink);
    }
    assert(new Set(samples).size>75,id+'_'+n+' flat crown');
    return samples;
}

export function checkSprite(pic,key,parts=1) {
    const {w,h,pixel}=pic;
    assert.equal(components(pic).length,parts,key+' detached detail');
    const indexed=read(key+'.png'),k=indexed.indexOf('IDAT',33);
    assert.deepEqual([indexed.readUInt32BE(16),indexed.readUInt32BE(20),indexed[25]],[w,h,3]);
    const pixels=inflateSync(indexed.subarray(k+4,k+4+indexed.readUInt32BE(k-4)));
    assert.equal(pixels.length,h*(w+1));
    for(let y=0;y<h;y++) {
        assert.equal(pixels[y*(w+1)],0);
        for(let x=0;x<w;x++){
            const t=pixels[y*(w+1)+1+x],alpha=pixel(x,y)&255;
            if(t>=224&&t!==255)assert.fail(key+' live palette slot');
            if(alpha!==(t===255?0:255))assert.fail(key+' coverage mismatch');
            if(alpha&&(x===0||y===0||x===w-1||y===h-1))assert.fail(key+' touches border');
        }
    }
}
