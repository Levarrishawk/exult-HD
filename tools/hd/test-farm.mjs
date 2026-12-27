// SPDX-License-Identifier: GPL-2.0-or-later
// Run against a complete locally built Black Gate pack.
import assert from 'node:assert/strict';
import {inflateSync} from 'node:zlib';
import {read,entries,image,components} from './pack-test-utils.mjs';
import {farmFrames} from './farm.mjs';

const horse=[0,1,2,3,7,8,9,11,12,13,14,15];
const cow=[0,1,2,3,7,8,9,13,14,15];
const active={
    727:horse,476:horse,495:[0,1,2,3,7,8,9,13],496:[0,1,2,7,8,9,13],
    500:cow,970:[0,1,2,13,14,15],498:cow
};
// These frames repeat artwork intentionally. Different source poses
// must remain distinct, including closed mouths and wing positions.
const repeat={
    727:{12:3,28:19},476:{12:3,14:11,28:19,30:27},
    796:{2:1,8:0,9:1,10:1,11:3,13:6},
    500:{14:0,15:3,30:16,31:19},498:{7:3,9:3},423:{21:10}
};
let empty=0,total=0;
for(const [id,count] of farmFrames) {
    const images=[];
    for(let n=0;n<count;n++) {
        const key=id+'_'+n,entry=entries.get(key);
        const used=id===796?n<16:!active[id] || active[id].includes(n%16);
        if(!used) {
            assert.equal(entry,undefined,key+' reserved frame');
            empty++;
            continue;
        }
        const fields=entry?.split(' ');
        assert.equal(fields?.slice(5).join(' '),id===423 || id===210?'1 2 rgb solid':'1 2 rgb',key);
        const pic=image(key),{w,h,pixel}=pic,parts=components(pic);
        assert(parts[0]>210,key+' missing subject');
        // A few specks of soil and the cropped draft tail are separate
        // in the supplied scenes. No other animal should shed a fragment.
        const allowance=id===423?32:key==='796_12'?128:0;
        assert((parts[1]??0)<=allowance,key+' detached part');
        const png=read(key+'.png'),off=png.indexOf('IDAT',33);
        assert.equal(w,png.readUInt32BE(16),key);
        assert.equal(h,png.readUInt32BE(20),key);
        const data=inflateSync(png.subarray(off+4,off+4+png.readUInt32BE(off-4)));
        for(let y=0;y<h;y++)for(let x=0;x<w;x++) {
            const index=data[(w+1)*y+x+1],alpha=pixel(x,y)&255;
            if(index!==255 && index>=224 || alpha!==(index===255?0:255))
                assert.fail(key+' incorrect alpha or live palette slot');
            if(id===210 && n && (x<16 || y<16 || x>=112 || y>=112))
                assert.equal(pixel(x,y),images[0].pic.pixel(x,y),'coop frame moved');
        }
        const file=read('color/'+key+'.png'),alias=repeat[id]?.[n]??n;
        for(const old of images)
            assert.equal(file.equals(old.file),alias===old.alias,key+' compared with '+old.n);
        images.push({pic,file,n,alias});
        total++;
    }
}
assert.equal(total,178);
assert.equal(empty,110);
console.log('Checked 178 farm frames, 110 empty slots, silhouettes, paired images, repeated poses and fixed coop rims.');
