// SPDX-License-Identifier: GPL-2.0-or-later
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {read,image,entries} from './pack-test-utils.mjs';
import {sections,isSeal,partner} from './sections.mjs';

function indices(key){
    const png=read(key+'.png'),w=png.readUInt32BE(16),h=png.readUInt32BE(20);
    const p=png.indexOf('IDAT',33);
    const data=inflateSync(png.subarray(p+4,p+4+png.readUInt32BE(p-4)));
    assert.equal(data.length,h*(w+1));
    return {w,h,pixel:(x,y)=>data[y*(w+1)+x+1]};
}

const registration=[];
const originalMasks=createHash('sha256');
let masks=0,glass=0,seals=0;
for(const [id,rows] of sections)for(const [n,type] of rows){
    const key=id+'_'+n;
    const row=entries.get(key);
    assert(row,key);
    registration.push(row);
    const index=indices(key);
    const {w,h}=index;
    if(type==='mask'){
        assert.equal(row.split(' ').length,5,key);
        let covered=0;
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){
            const p=index.pixel(x,y);
            assert.equal(p,index.pixel(x&~3,y&~3),key);
            if(p!==255)covered++;
        }
        assert(covered>0&&covered<w*h,key);
        const source=Buffer.alloc(w*h/16);
        for(let y=0;y<h;y+=4)for(let x=0;x<w;x+=4)
            source[(y*w)/16+x/4]=index.pixel(x,y);
        originalMasks.update(source);
        masks++;
        continue;
    }
    const rgba=image(key);
    assert.equal(w,rgba.w,key);
    assert.equal(h,rgba.h,key);
    const isGlass=type==='glass';
    if(isGlass)glass++;
    const seal=isSeal(id,n);
    if(seal)seals++;
    const colors=new Set(),slots=new Set();
    let clear=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const c=rgba.pixel(x,y),p=index.pixel(x,y);
        if(p===255){assert.equal(c&255,0,key);clear++;continue;}
        assert.equal(c&255,255,key);
        if(p>=224)slots.add(p);
        if(colors.size<300)colors.add(c);
    }
    assert(colors.size>=50,key+' flat');
    assert(clear>0,key);
    assert.deepEqual([...slots].sort(),seal?[240,241,242,243]:[],key);
    if(isGlass)assert(clear>w*h*.39,key+' blocked pane');
}
assert.equal(sections.size,84);
assert.deepEqual([registration.length,masks,glass,seals],[430,43,8,8]);
assert.equal(originalMasks.digest('hex'),'807b983f9e332d7936ae23f8c0df8db4a2f3c46fa8b1c8b4109ea4ba8b780492');
// Includes the source checksums, lift offsets, sampled ink and surface modes.
assert.equal(createHash('sha256').update(registration.join('\n')).digest('hex'),
    '5a3f6311e3622e36fab47450a05c32423511cab62270df72513fd4e62dbdfc7f');

for(const id of [432,433,225,246])for(const n of id>=432?[0,4,8]:[0]){
    const [base,...states]=[0,1,2,3].map(f=>image(id+'_'+(n+f)));
    for(const state of states){
        let changes=0;
        for(let y=0;y<base.h;y++)for(let x=0;x<base.w;x++){
            const a=base.pixel(x,y),b=state.pixel(x,y);
            if(a===b)continue;
            assert.equal(a&255,b&255,'Moving door outline '+id);
            const u=(id===433?y-x:x-y)/2,v=(id===433?x:y)/2;
            const cx=id===225?-10:id===246?82:n===8?97:90;
            const cy=id===225?118:id===246?114:62;
            assert(Math.abs(u-cx)<20&&Math.abs(v-cy)<18,'Moving door leaf '+id);
            changes++;
        }
        assert(changes>35,'Missing hardware state '+id);
    }
}
for(const id of [270,376])for(let n=0;n<20;n++)if(partner(id,n)){
    const key=id+'_'+n;
    const live=entries.get(key).endsWith('cycle-all');
    assert.equal(live,n%4===3,key);
    if(live){
        const {w,h,pixel}=indices(key);
        const slots=new Set();
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){
            const k=pixel(x,y);
            if(k>=224&&k<255)slots.add(k);
        }
        assert.deepEqual([...slots].sort(),[240,241,242,243],key);
    }
}
// Project both stair halves onto common coordinates in eighths of a
// source pixel. Every sample through the central fold must be opaque.
for(let id=426;id<=430;id++)for(const n of [2,4]){
    const halves=[0,1].map(i=>{
        const key=id+'_'+(n+i);
        const left=Number(entries.get(key).split(' ')[2]);
        return {...image(key),start:(24*i-left+4*(id-426))*8};
    });
    for(let y=0;y<96;y++)for(let x=-42;x<17;x++){
        const u=x+Math.max(0,y-68);
        assert(halves.some(h=>u>=h.start&&u<h.start+h.w&&(h.pixel(u-h.start,y)&255)),
            'Open stair joint '+id+' / '+n+' at '+x+', '+y);
    }
}
console.log('Checked 430 building frames, 28 partner leaves, cutaways, glazing, seals and stair joints.');
