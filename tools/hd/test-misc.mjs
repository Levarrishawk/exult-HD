// SPDX-License-Identifier: GPL-2.0-or-later
// Run against the complete Black Gate pack after build.mjs.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {entries,read,image,components} from './pack-test-utils.mjs';
import {miscFrames,seatMarker} from './misc.mjs';

const rows=[];
const ramp=(start,count=8)=>Array.from({length:count},(_,j)=>start+j);
function slots(id,n){
    if(id===233)return ramp(240+4*n,4);
    if(id===249&&n===2)return ramp(224);
    if(id===338||id===848)return ramp(232);
    if(id===769&&n===1)return ramp(224,9);
    return [];
}
for(const [id,frames] of miscFrames)for(const n of frames){
    const key=id+'_'+n,row=entries.get(key);
    assert(row,key);
    rows.push(row);
    const p=read(key+'.png'),w=p.readUInt32BE(16),h=p.readUInt32BE(20);
    assert.equal(p[25],3,key);
    const start=p.indexOf('IDAT',33);
    const data=inflateSync(p.subarray(start+4,start+4+p.readUInt32BE(start-4)));
    assert.equal(data.length,h*(w+1),key);
    const marker=seatMarker(id,n),tinted=id===269;
    const art=marker||tinted?null:image(key);
    if(art){
        assert.deepEqual([art.w,art.h],[w,h],key);
        assert(w%8===0&&h%8===0,key);
    }
    const ramps=new Set();
    let covered=0;
    for(let y=0;y<h;y++){
        const line=(w+1)*y;
        assert.equal(data[line],0);
        for(let x=0;x<w;x++){
            const index=data[line+x+1];
            if(index!==255){
                covered++;
                if(index>=224)ramps.add(index);
                if(marker)assert.equal(index,23,key);
            }
            if(art)assert.equal(art.pixel(x,y)&255,index===255?0:255,key);
        }
    }
    assert(covered>0,key);
    assert.deepEqual([...ramps].sort(),slots(id,n),key);
    if(marker){
        assert.equal(covered,65*16);
        assert.equal(row.split(' ').length,5);
    }else if(tinted){
        assert(row.endsWith('1 1 tint'));
        assert.deepEqual([w,h],[144,144]);
    }else if(id===198||id===440){
        assert(row.endsWith('rgb spirit'));
        // Every output pixel in a light mask must leave the ground visible.
        const levels=new Set();
        for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){
            const a=(x,y)=>art.pixel(x,y)&255;
            levels.add((a(x,y)+a(x+1,y)+a(x,y+1)+a(x+1,y+1))/255);
        }
        assert.deepEqual([...levels].sort(),[0,1,2],key);
    }else if(id===1010||id===1021){
        assert(row.endsWith('rgb glass'));
        assert(covered<w*h/8,key+' obscured transform');
    }else if(id===329){
        assert.equal(components(art).length,1,key+' broken string');
    }else if(id===793||id===850){
        // Both end caps have a one-pixel notch at each of two corners.
        const holes=id===850&&(n===1||n===3)?2*64:0;
        assert.equal(covered,w*h-holes,key+' seam');
    }
}
assert.equal(miscFrames.size,38);
assert.equal(rows.length,247);
assert.equal(createHash('sha256').update(rows.join('\n')).digest('hex'),
    '45507fda8852e5ece02e56ab52c81b8f41d5c4c27bc994be62a40b79cd93c8e7');
console.log('Verified 247 object frames, marker ink, light coverage, palette cycles, glass and kite strings.');
