// SPDX-License-Identifier: GPL-2.0-or-later
// Validate the generated pack without requiring the GOG data at test time.
import assert from 'node:assert/strict';
import {inflateSync} from 'node:zlib';
import {image,components,entries,read} from './pack-test-utils.mjs';
import {wildlifeFrames} from './wildlife.mjs';

const walk=[0,1,2,7,8,9,13],extra=[0,1,2,3,4,5,6,13];
const poses={
    502:[...walk,14,15],510:[...walk,12],477:[...walk,12],
    537:extra,811:[0,1,2,3,9,10,12,13,15],521:[...walk,3,11],478:[...walk,3,11],
    523:[...walk,3],716:[...walk,3],493:[0,1,2,4,5,6,7,8,9],
    494:[0,1,2,9],517:[0,1,2],509:[0,1,2,5,13,14,15],
    492:walk,530:extra,865:extra,706:walk
};
const repeat={
    510:{12:7,28:23},477:{23:20},811:{2:1,9:1,18:17,25:17},
    521:{11:3,27:19},478:{11:3,27:19},716:{3:0,7:2,13:1,19:16,24:17,29:25},
    493:{8:4},494:{2:1,18:17},517:{16:0,17:1,18:2},509:{17:1},492:{25:17},706:{23:16}
};
let active=0,empty=0,aliases=0;
for(const [id,count] of wildlifeFrames) {
    const rendered=[];
    for(let n=0;n<count;n++) {
        const key=id+'_'+n,entry=entries.get(key);
        // Frank has a distinct extra position in the second half.
        const occupied=id===477 && n>=16?[16,17,18,20,23,24,25,29].includes(n):poses[id].includes(n%16);
        if(!occupied) {
            assert.equal(entry,undefined,key+' empty slot');
            empty++;
            continue;
        }
        assert(entry?.endsWith(' 1 2 rgb'),key);
        const file=read('color/'+key+'.png'),alias=repeat[id]?.[n]??n;
        if(alias!==n) aliases++;
        for(const other of rendered)
            assert.equal(file.equals(other.file),alias===other.alias,key+' vs '+other.n);
        rendered.push({file,n,alias});
        const pic=image(key),parts=components(pic);
        assert(parts[0]>=32,key+' lost subject');
        // The rapid wing strokes are separate on one bee pose. Two
        // spider poses have a loose tip smaller than a logical pixel.
        if(key==='494_25') assert(parts.length>=4,key+' wing trails');
        else assert((parts[1]??0)<=32,key+' detached fragment');
        if(id===865 && (n===1 || n===2)) {
            for(let y=64;y<72;y++)for(let x=0;x<8;x++)
                assert.equal(pic.pixel(n===1?pic.w-8+x:x,y)&255,0,key+' blue speck');
        }
        const png=read(key+'.png'),at=png.indexOf('IDAT',33);
        assert.equal(png.readUInt32BE(16),pic.w,key);
        assert.equal(png.readUInt32BE(20),pic.h,key);
        const raw=inflateSync(png.subarray(at+4,at+4+png.readUInt32BE(at-4)));
        for(let y=0;y<pic.h;y++)for(let x=0;x<pic.w;x++) {
            const c=raw[y*(pic.w+1)+x+1],alpha=pic.pixel(x,y)&255;
            if((c>=224 && c!==255) || alpha!==(c===255?0:255)) assert.fail(key+' alpha or reserved index');
        }
        active++;
    }
}
assert.equal(active,258);
assert.equal(empty,286);
console.log('Checked '+active+' wildlife frames, '+empty+' reserved slots and '+aliases+' repeated poses.');
