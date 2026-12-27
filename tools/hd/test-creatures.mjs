// SPDX-License-Identifier: GPL-2.0-or-later
import assert from 'node:assert/strict';
import {inflateSync} from 'node:zlib';
import {components,entries,image,read} from './pack-test-utils.mjs';
import {creatureFrames} from './creatures.mjs';

const walk=[0,1,2,3,7,8,9,13], fly=[...walk,11,12], emp=[0,1,2,3,10,11,12,13];
const poses={
    513:walk,784:emp,479:emp,661:fly,491:[0,1,2,3,9,13],
    499:[0,2,3,7,8,9,11,12],534:[0,1,2,3,9],514:fly,511:walk
};
const aliases={
    661:{2:1,3:1,8:0,18:17,19:17,23:17,24:16},491:{3:0,19:16},
    499:{2:0,12:0,16:0,18:0,19:3,23:7,24:8,25:9,27:11,28:0},
    534:{3:0,16:0,17:1,18:2,19:0,25:9},511:{7:2,23:18}
};
let frames=0,empty=0,repeats=0;
const edges=[[],[],[],[]];
for(const [id,count] of creatureFrames) {
    const rendered=[];
    for(let n=0;n<count;n++) {
        const key=id+'_'+n,record=entries.get(key);
        const present=id===288?n===0||n>=8:id===529||poses[id].includes(n%16);
        if(!present) {
            assert.equal(record,undefined,key+' reserved slot');
            empty++;
            continue;
        }
        const overlay=id===534||id===491;
        assert(record?.endsWith(overlay?' 1 2 rgb glass':' 1 2 rgb'),key+' mode');
        const raw=read('color/'+key+'.png'),pose=aliases[id]?.[n]??n;
        if(n!==pose) repeats++;
        for(const prev of rendered)
            assert.equal(raw.equals(prev.raw),prev.pose===pose,key+' vs '+prev.n);
        rendered.push({raw,pose,n});
        if(id===479) assert(raw.equals(read('color/784_'+n+'.png')),key+' emp variant');

        const pic=image(key),parts=components(pic);
        assert(parts[0]>128,key+' lost subject');
        // The slug has flecks in the translucent trail. The resting corpser
        // has one separate clod of dirt. All other bodies stay connected.
        if(id===491) assert((parts[1]??0)<=128 && parts.length<=4,key+' trail');
        else if(id===499 && pose===0) assert(parts.length===2 && parts[1]<64,key+' soil');
        else assert.equal(parts.length,1,key+' detached detail');
        const file=read(key+'.png'),at=file.indexOf('IDAT',33);
        assert.equal(file.readUInt32BE(16),pic.w,key);
        assert.equal(file.readUInt32BE(20),pic.h,key);
        const data=inflateSync(file.subarray(at+4,at+4+file.readUInt32BE(at-4)));
        for(let y=0;y<pic.h;y++)for(let x=0;x<pic.w;x++) {
            const slot=data[y*(pic.w+1)+1+x],alpha=pic.pixel(x,y)&255;
            if((slot>=224 && slot!==255)||alpha!==(slot===255?0:255))
                assert.fail(key+' reserved index or alpha mismatch');
        }
        if(id===534) {
            assert.equal(pic.pixel(pic.w/2,4)&255,0,key+' covered halo');
            assert.equal(pic.pixel(pic.w/2,pic.h/2)&255,255,key+' missing core');
        }
        if(id===529) {
            const [, ,left,above]=record.split(' ').map(Number);
            const get=(x,y)=>{
                x-=(15-left)*8;y-=(15-above)*8;
                return x<0||y<0||x>=pic.w||y>=pic.h?0:pic.pixel(x,y);
            };
            const scan=[t=>get(t,0),t=>get(127,t),t=>get(t,127),t=>get(0,t)];
            for(let d=0;d<4;d++) if(n&(2<<d)) {
                const pixels=Array.from({length:128},(_,t)=>scan[d](t));
                assert(pixels.filter(c=>c&255).length>85,key+' narrow join');
                edges[d].push({key,pixels});
            }
        }
        frames++;
    }
}
let joins=0;
for(let i=0;i<2;i++) for(const a of edges[i]) for(const b of edges[i+2]) {
    assert.deepEqual(a.pixels,b.pixels,a.key+' seam with '+b.key);
    joins++;
}
assert.deepEqual([frames,empty,repeats,joins],[191,153,27,512]);
console.log('Checked '+frames+' creature frames, '+empty+' empty slots, '+repeats+' repeated poses and '+joins+' slime joins.');
