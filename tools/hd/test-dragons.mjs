// SPDX-License-Identifier: GPL-2.0-or-later
import assert from 'node:assert/strict';
import {inflateSync} from 'node:zlib';
import {entries,components,image,read} from './pack-test-utils.mjs';
import {dragonsFrames} from './dragons.mjs';

const poses={
    504:[0,1,2,3,7,8,9,13],505:[0,1,2,3,8,9,13],
    381:[0,1,2,7,8,9,13],525:[0,1,2,3,11,12,13],
    536:[0,1,2,3,4,5,6,11,12,13]
};
const holds={505:{2:1,3:0,18:17,19:16},381:{7:0},536:{28:12,29:13},857:{8:0}};
const removed={
    '505_8':[46,45],'505_13':[28,6],'505_29':[11,54],
    '536_27':[48,30],'536_28':[37,52],'536_29':[23,22]
};

function transpose(pic,n) {
    const ref=image('536_'+(n-16));
    assert.deepEqual([pic.w,pic.h],[ref.h,ref.w]);
    for(let y=0;y<pic.h;y++) for(let x=0;x<pic.w;x++)
        if(pic.pixel(x,y)!==ref.pixel(y,x)) assert.fail('Tentacle reflection '+n);
}

// The hottest point is ahead of the center of the moving flame.
// This catches rotating the strands without turning the core.
function checkFire(pic,n) {
    let cx=0,cy=0,count=0;
    for(let y=0;y<pic.h;y++) for(let x=0;x<pic.w;x++) {
        const rgba=pic.pixel(x,y);
        if((rgba&255)&&((rgba>>8)&255)>135) {cx+=x;cy+=y;count++;}
    }
    assert(count>150,'Missing flame core '+n);
    const a=(n===0?0:n-8)*Math.PI/8;
    const along=Math.sin(a)*(cx/count-pic.w/2)-Math.cos(a)*(cy/count-pic.h/2);
    assert(along>12,'Reversed flame '+n);
}

let drawn=0,empty=0,repeats=0,reflected=0;
for(const [id,count] of dragonsFrames) {
    const rendered=[];
    for(let n=0;n<count;n++) {
        const key=id+'_'+n,record=entries.get(key);
        const visible=id===857?n===0||n>=8:poses[id].includes(n%16);
        if(!visible) {
            assert.equal(record,undefined,key+' unused slot');
            empty++;
            continue;
        }
        assert(record?.endsWith(' 1 2 rgb'),key+' mode');
        const file=read('color/'+key+'.png'),alias=holds[id]?.[n]??n;
        if(alias!==n) repeats++;
        for(const prev of rendered)
            assert.equal(prev.file.equals(file),prev.alias===alias,key+' vs '+prev.n);
        rendered.push({n,alias,file});
        const pic=image(key),png=read(key+'.png');
        if(removed[key]) {
            const [x,y]=removed[key];
            assert.equal(pic.pixel(8*x+4,8*y+4)&255,0,key+' stray mark');
        }
        if(id===536&&n>=16&&n<=22) {transpose(pic,n);reflected++;}
        if(id===857) checkFire(pic,n);
        const parts=components(pic);
        if(id===525||id===536) assert(parts.length>1&&parts[1]<1600,key+' spray');
        else if(id===857) assert(parts[1]&&parts[1]<150,key+' trailing sparks');
        else assert((parts[1]??0)<=1,key+' disconnected limb');
        assert.equal(png.readUInt32BE(16),pic.w,key);
        assert.equal(png.readUInt32BE(20),pic.h,key);
        const at=png.indexOf('IDAT',33);
        const raw=inflateSync(png.subarray(at+4,at+4+png.readUInt32BE(at-4)));
        for(let y=0;y<pic.h;y++) for(let x=0;x<pic.w;x++) {
            const slot=raw[y*(pic.w+1)+1+x],alpha=pic.pixel(x,y)&255;
            if((slot>=224&&slot!==255)||alpha!==(slot===255?0:255))
                assert.fail(key+' reserved slot or mismatched transparency');
        }
        drawn++;
    }
}
assert.deepEqual([drawn,empty,repeats,reflected],[95,89,8,7]);
console.log('Checked '+drawn+' dragon and sea frames, '+empty+' empty slots, '+repeats+
    ' repeated images, '+reflected+' mirrored tentacles and all 16 flame directions.');
