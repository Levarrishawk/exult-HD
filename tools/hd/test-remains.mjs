// SPDX-License-Identifier: GPL-2.0-or-later
// Run against a complete Black Gate pack after build.mjs.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {entries,read,image} from './pack-test-utils.mjs';
import {remainsFrames} from './remains.mjs';

const rows=[],prints=[];
let translucent=0;
for(const [id,frames] of remainsFrames)for(const n of frames){
    const key=id+'_'+n,row=entries.get(key);
    assert.match(row,/ 1 2 rgb (solid|spirit)$/,key);
    rows.push(row);
    if(row.endsWith('spirit'))translucent++;
    const png=read(key+'.png'),{w,h,pixel}=image(key);
    assert.equal(png[25],3,key);
    assert.equal(png.readUInt32BE(16),w,key);
    assert.equal(png.readUInt32BE(20),h,key);
    const i=png.indexOf('IDAT',33);
    const data=inflateSync(png.subarray(i+4,i+4+png.readUInt32BE(i-4)));
    assert.equal(data.length,(w+1)*h);
    const inks=new Set();
    for(let y=0;y<h;y++){
        const offset=(w+1)*y;
        assert.equal(data[offset],0,key);
        for(let x=0;x<w;x++){
            const k=data[offset+x+1],ink=pixel(x,y);
            assert(k<224||k===255,key+' unexpected cycle or transform');
            assert.equal(ink&255,k===255?0:255,key);
            if(k!==255)inks.add(ink);
        }
    }
    if(['414_8','414_29','762_15','892_9','892_28'].includes(key)){
        assert.equal(inks.size,1,key);
        assert.equal(pixel(10*8,16*8)&255,0,key+' filled marker');
    }else assert(inks.size>8,key+' missing detail');
    if(id===912){
        assert(row.endsWith('spirit'),key);
        // Test the actual 2x2 resolve, including reflected stamps. No
        // stain should erase the underlying floor at any display pixel.
        let sum=0;
        for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){
            const a=(u,v)=>pixel(u,v)&255;
            const count=(a(x,y)+a(x+1,y)+a(x,y+1)+a(x+1,y+1))/255;
            assert(count<=3,key+' opaque stain');
            sum+=count;
        }
        assert(sum>120,key);
        if(n>=24)prints.push({w,h,pixel});
    }
}
const flips=[0,2,5,7,1,3,4,6];
assert.equal(prints.length,8);
for(const [n,{w,h,pixel}]of prints.entries()){
    const f=flips[n];
    assert.deepEqual([w,h],(f&4)?[48,24]:[24,48]);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const [a,b]=(f&4)?[y,x]:[x,y];
        assert.equal(pixel(x,y),prints[0].pixel(f&2?23-a:a,f&1?47-b:b),'track '+n);
    }
}

// Multiple entries in bodies.txt share art with different shape IDs.
// Differences in their metadata must not change the painted surfaces.
for(const group of [
    ['414_1','414_14'],['414_8','414_29','762_15','892_9','892_28'],
    ['414_3','762_1','892_4'],['400_3','762_22'],['400_22','762_23'],
    ['400_20','762_24'],['400_16','762_25'],['778_4','778_6'],
    ['778_5','778_10'],['400_23','892_7','892_8'],['414_15','892_19'],
    ['414_2','892_29']
]){
    for(const key of group.slice(1))
        assert(read('color/'+group[0]+'.png').equals(read('color/'+key+'.png')),key);
}
assert.equal(translucent,144);
assert.equal(rows.length,175);
assert.equal(createHash('sha256').update(rows.join('\n')).digest('hex'),
    '7c2bb3d3240af355d4265d9f67671e1ab24233bdb27a2907e59e53dcc3b337cf');
console.log('Verified 175 remains and blood frames, source anchors, shared poses, opacity and eight trail directions.');
