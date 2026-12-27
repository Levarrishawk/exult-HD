// SPDX-License-Identifier: GPL-2.0-or-later
import assert from 'node:assert/strict';
import {inflateSync} from 'node:zlib';
import {entries,image,read} from './pack-test-utils.mjs';
import {skara,freedHorance} from './skara-brae.mjs';

const cast=new Map([[140,317],[141,519],[142,317],[143,299],[144,299],
    [145,299],[147,317],[247,317],[16525,519]]);
assert.deepEqual(skara,cast);
assert.equal(freedHorance,16525);
const rows=read('npcs.txt').toString().trim().split(/\r?\n/).slice(2)
    .filter(row=>cast.has(Number(row.split(' ')[0])));
const manifest=new Map(rows.map(row=>[row.split(' ').slice(0,3).join('_'),row]));
assert.equal(manifest.size,rows.length,'duplicate Skara Brae overrides');

function checkCoverage(key,pic,original,ghost){
    const {w,h,pixel}=pic;
    assert.deepEqual([w,h],[original.w,original.h],key);
    const png=read(key+'.png'),i=png.indexOf('IDAT',33);
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[w,h],key);
    const raw=inflateSync(png.subarray(i+4,i+4+png.readUInt32BE(i-4)));
    assert.equal(raw.length,(w+1)*h);
    for(let y=0;y<h;y++){
        assert.equal(raw[y*(w+1)],0);
        for(let x=0;x<w;x++){
            const slot=raw[y*(w+1)+x+1],alpha=pixel(x,y)&255;
            if((slot>=224 && slot!==255)||alpha!==(slot===255?0:255))
                assert.fail(key+' indexed coverage mismatch');
            if((original.pixel(x,y)&255)!==alpha)assert.fail(key+' altered silhouette');
            if(ghost&&(x&1)&&(y&1)&&alpha&&
                (pixel(x-1,y)&pixel(x,y-1)&pixel(x-1,y-1)&255))assert.fail(key+' opaque ghost pixel');
        }
    }
}

// Compare the face across all upright front poses. The reaching frames
// have wider source crops and move the origin by up to six game pixels.
function checkHorance(pic,n,npc,standing){
    const dx=8*({23:1,24:6,25:1}[n]??0);
    let red=0;
    for(let y=24;y<64;y++)for(let x=18;x<44;x++){
        const p=pic.pixel(x+dx,y);
        if(p!==standing.pixel(x,y))assert.fail(npc+' face shifted in pose '+n);
        if((p>>>24)>215&&(p>>>16&255)<78&&(p>>>8&255)<63&&(p&255))red++;
    }
    assert(npc===141?red>=3:red===0,npc+' eye in pose '+n);
}

let drawn=0,unused=0,spirits=0;
for(let n=0;n<32;n++){
    const seen=[];
    for(const [npc,shape] of cast){
        const base=shape+'_'+n,k=npc+'_'+base,key='npc'+k;
        if(![0,1,2,3,7,8,9,10,11,12,13].includes(n%16)){
            assert(!manifest.has(k),key);
            unused++;
            continue;
        }
        assert.equal(manifest.get(k),npc+' '+entries.get(base),key+' registration');
        const art=read('color/'+key+'.png');
        assert(!art.equals(read('color/'+base+'.png')),key+' still shared');
        assert(!seen.some(other=>art.equals(other)),key+' duplicate');
        seen.push(art);
        const pic=image(key);
        checkCoverage(key,pic,image(base),shape!==519);
        if(shape!==519)spirits++;
        else if(n>=16&&n<=26)checkHorance(pic,n,npc,image('npc'+npc+'_519_16'));
        drawn++;
    }
}
assert.deepEqual([drawn,unused,spirits,rows.length],[198,90,154,198]);

// Shape 155 has its own usecode and a single world frame. The four
// sparkling highlights must still take their colors from the live palette.
assert.equal(entries.get('155_0'),'155 0 41 28 d2a8fbf6 1 2 rgb solid cycle');
const boatman=image('155_0'),png=read('155_0.png'),at=png.indexOf('IDAT',33);
assert.deepEqual([boatman.w,boatman.h],[336,232]);
const slots=inflateSync(png.subarray(at+4,at+4+png.readUInt32BE(at-4)));
const sparkles=new Map([[224,[1,15]],[225,[5,7]],[231,[6,9]],[232,[11,1]]]);
const found=new Set();
for(let y=0;y<boatman.h;y++)for(let x=0;x<boatman.w;x++){
    const k=slots[y*(boatman.w+1)+x+1];
    if((boatman.pixel(x,y)&255)!==(k===255?0:255))assert.fail('Ferryman coverage mismatch');
    if(k>=224&&k<255){
        assert.deepEqual([x>>3,y>>3],sparkles.get(k));
        found.add(k);
    }
}
assert.deepEqual(found,new Set(sparkles.keys()));
console.log('Checked 154 ghost frames, 44 Horance frames, both appearances, 90 empty slots and the Ferryman’s four live highlights.');
