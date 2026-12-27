// SPDX-License-Identifier: GPL-2.0-or-later
// Registration and material checks against the locally generated pack.
import assert from 'node:assert/strict';
import {inflateSync} from 'node:zlib';
import {ornamentFrames} from './ornaments.mjs';
import {read,image,entries,components} from './pack-test-utils.mjs';

for(const [id,count] of [...ornamentFrames,[697,4]]) for(let n=0;n<count;n++) {
    const key=id+'_'+n;
    const role=id===508 || id===512?'glass':'solid';
    assert.ok(entries.get(key).endsWith(' 1 2 rgb '+role),key);
    const pieces=components(image(key));
    // Two half-column returns show a capital and foot through the wall.
    const split=(id===913 || id===920) && n===1;
    assert.equal(pieces.length,split?2:1,key+' detached detail');
    assert(pieces.at(-1)>640,key+' lost detail');
}
for(const [key,other] of [['697_0','697_2'],['697_1','697_3'],['854_4','854_5']]) {
    const a=image(key),b=image(other);
    assert.equal(a.w,b.h);
    assert.equal(a.h,b.w);
    for(let y=0;y<a.h;y++)for(let x=0;x<a.w;x++)
        assert.equal(a.pixel(x,y),b.pixel(y,x),key+' paired projection');
}

// Count openings inside the pane, away from the lintel and outer edge.
for(const [id,frames] of [[438,[4,5,6,7]],[732,[4,5]],[508,[0,1,2]],[512,[0,1,2]]]) {
    const side=id===732||id===512,tall=id===508||id===512;
    for(const n of frames) {
        const key=id+'_'+n;
        assert(entries.get(key).endsWith(' rgb glass'),key);
        const {w,h,pixel}=image(key);
        let open=0,filled=0;
        for(let v=tall?104:20;v<(tall?Math.min(w,h)-8:102);v++)for(let u=12;u<193;u++){
            const c=side?pixel(v,u+v):pixel(u+v,v);
            if(c&255) filled++;
            else open++;
        }
        assert(open>1800 && filled>10500,key+' lost live panes or leadwork');
    }
}

// The basin follows the original five frames and all eight live palette
// slots. The outline and the stone outside the water must not wobble.
let first;
const states=new Set();
for(let n=0;n<5;n++) {
    const key='893_'+n;
    assert.match(entries.get(key),/^893 \d 44 44 [a-f0-9]+ 1 1 tint$/);
    const file=read(key+'.png');
    const w=file.readUInt32BE(16),h=file.readUInt32BE(20);
    assert.equal(w,180);
    assert.equal(h,180);
    const i=file.indexOf('IDAT',33),data=inflateSync(file.subarray(i+4,i+4+file.readUInt32BE(i-4)));
    assert.equal(data.length,h*(w+1));
    first??=data;
    const count=new Uint32Array(256);
    for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
        const p=y*(w+1)+x+1,c=data[p];
        count[c]++;
        assert(c<232||c===255);
        assert.equal(c===255,first[p]===255,key+' moving silhouette');
        if(Math.max(Math.abs(x-78),Math.abs(y-78))>67)
            assert.equal(c,first[p],key+' moving rim');
    }
    for(let k=224;k<232;k++) assert(count[k]>35,key+' missing cycle slot '+k);
    states.add(data.toString('base64'));
}
assert.equal(states.size,5);
console.log('Ornaments passed shape coverage, paired projections, window transparency and five fountain frames with live cycling');
