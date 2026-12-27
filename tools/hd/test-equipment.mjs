// SPDX-License-Identifier: GPL-2.0-or-later
import assert from 'node:assert/strict';
import {inflateSync} from 'node:zlib';
import {equipmentFrames} from './equipment.mjs';
import {components,entries,image,read} from './pack-test-utils.mjs';

const held=new Map([[597,[22,22,2]],[598,[15,16,2]],[606,[28,25,2]],
    [599,[18,18,1]],[594,[8,8,1]],[602,[26,26,2]],[885,[27,27,2]]]);
let total=0,cycling=0,extended=0;
for(const [id,frames] of equipmentFrames) {
    if(frames.includes(23)) {
        for(const n of [5,6,7])assert(!entries.has(id+'_'+n),id+' reserved pose');
    }
    for(const n of frames) {
        const key=id+'_'+n,row=entries.get(key);
        assert(row,key+' missing');
        const [,,left,above,,tiles,scale,format,material,animation]=row.split(' ');
        assert.deepEqual([tiles,scale,format],['1','2','rgb'],key);
        assert.equal(material,id===604?'glass':[701,553,551,782].includes(id)?'lit':'solid',key);
        const art=image(key),{w,h,pixel}=art;
        assert.equal((w|h)&7,0,key);
        const indexed=read(key+'.png'),at=indexed.indexOf('IDAT',33);
        assert.deepEqual([indexed.readUInt32BE(16),indexed.readUInt32BE(20),indexed[25]],[w,h,3],key);
        const slots=inflateSync(indexed.subarray(at+4,at+4+indexed.readUInt32BE(at-4)));
        assert.equal(slots.length,(w+1)*h,key);
        let high=0,covered=0,partial=0;
        for(let y=0;y<h;y++){
            assert.equal(slots[y*(w+1)],0);
            for(let x=0;x<w;x++) {
                const c=slots[y*(w+1)+1+x],alpha=pixel(x,y)&255;
                if(alpha!==(c===255?0:255))assert.fail(key+' alpha mismatch');
                if(c!==255) {high=Math.max(c,high);covered++;}
                if(!(x%2||y%2)) {
                    const a=alpha+(pixel(x+1,y)&255)+(pixel(x,y+1)&255)+(pixel(x+1,y+1)&255);
                    if(a>0&&a<1020)partial++;
                }
            }
        }
        assert(covered>128&&covered<w*h&&partial>4,key+' contour');
        assert.equal(animation,high>=240?'cycle-all':high>=224?'cycle':undefined,key);
        if(high>=224)cycling++;
        if(high>=240)extended++;
        if(id===604)assert(high<224,key+' transform in color artwork');
        if(n===1&&held.has(id)) {
            // The original hand sits in the break between the two pieces.
            const areas=components(art);
            assert.deepEqual([+left,+above,areas.length],held.get(id),key+' held alignment');
            assert(areas.every(a=>a>500),key+' detached speck');
            if(id===597||id===606)assert.equal(areas[0],areas[1],key+' unequal halves');
        }
        total++;
    }
}
assert.deepEqual([equipmentFrames.size,total,cycling,extended],[104,517,170,71]);
console.log('Equipment passed. 517 poses, 170 animated palette masks and seven held silhouettes.');
