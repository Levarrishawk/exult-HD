// SPDX-License-Identifier: GPL-2.0-or-later
import assert from 'node:assert/strict';
import {inflateSync} from 'node:zlib';
import {entries,components,image,read} from './pack-test-utils.mjs';
import {undeadFrames} from './undead.mjs';

const human=[0,1,2,3,7,8,9,10,11,12,13];
const poses={
    528:[0,1,2,3,4,5,6,10,11,12,13],337:[0,1,2,3,4,6],
    299:human,317:human,354:human,519:human,524:[0,1,2,7,8,9,13]
};
const repeat={528:{10:0,26:16,29:13},524:{1:0,2:0,13:0,17:16,18:16,29:16}};

// Count coverage after Exult resolves each group of four samples. A ghost
// must leave room for the floor, including in highlights and the eyes.
function checkGhost(pic,key) {
    let cells=0,total=0;
    for(let y=0;y<pic.h;y+=2) for(let x=0;x<pic.w;x+=2) {
        let covered=0;
        for(let j=0;j<2;j++) for(let i=0;i<2;i++) covered+=(pic.pixel(x+i,y+j)&255)/255;
        assert(covered<4,key+' opaque ghost pixel');
        if(covered) cells++;
        total+=covered;
    }
    const fraction=total/(4*cells);
    assert(cells>900 && fraction>0.4 && fraction<0.69,key+' ghost coverage');
}

let drawn=0,skipped=0,aliases=0,ghosts=0;
for(const [id,count] of undeadFrames) {
    const rendered=[];
    for(let n=0;n<count;n++) {
        const key=id+'_'+n,record=entries.get(key);
        if(!poses[id].includes(n%16)) {
            assert.equal(record,undefined,key+' empty slot');
            skipped++;
            continue;
        }
        const spirit=[299,317,337].includes(id);
        assert(record?.endsWith(spirit?' 1 2 rgb spirit':' 1 2 rgb'),key+' mode');
        const file=read('color/'+key+'.png'),alias=repeat[id]?.[n]??n;
        if(alias!==n) aliases++;
        for(const prev of rendered)
            assert.equal(file.equals(prev.file),alias===prev.alias,key+' vs '+prev.n);
        rendered.push({n,file,alias});
        const pic=image(key);
        if(spirit) {
            ghosts++;
            checkGhost(pic,key);
        } else {
            const parts=components(pic);
            if(id===528 && n%16>=11) assert(parts.length>=3,key+' scattered bones');
            else if(id===524) assert(parts.length===3 && parts[1]<560,key+' roots');
            else assert((parts[1]??0)<=32,key+' detached fragment');
        }
        const png=read(key+'.png'),at=png.indexOf('IDAT',33);
        assert.equal(png.readUInt32BE(16),pic.w,key);
        assert.equal(png.readUInt32BE(20),pic.h,key);
        const raw=inflateSync(png.subarray(at+4,at+4+png.readUInt32BE(at-4)));
        for(let y=0;y<pic.h;y++)for(let x=0;x<pic.w;x++) {
            const slot=raw[y*(pic.w+1)+1+x],alpha=pic.pixel(x,y)&255;
            if((slot>=224 && slot!==255)||alpha!==(slot===255?0:255))
                assert.fail(key+' reserved slot or mismatched transparency');
        }
        drawn++;
    }
}
assert.deepEqual([drawn,skipped,aliases,ghosts],[136,88,9,56]);
console.log('Checked '+drawn+' undead frames, '+skipped+' unused slots, '+aliases+' repeated poses and '+ghosts+' translucent spirits.');
