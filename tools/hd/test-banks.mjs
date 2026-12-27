// SPDX-License-Identifier: GPL-2.0-or-later
// Run against a complete Black Gate pack after build.mjs.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {entries,image,read} from './pack-test-utils.mjs';
import {deltaIds} from './coast.mjs';
import {gardenFrames} from './garden.mjs';
import {meadowFrames} from './wilderness.mjs';

const rows=[];
const sha=data=>createHash('sha256').update(data).digest('hex');
function indexed(key){
    const png=read(key+'.png'),start=png.indexOf('IDAT',33);
    assert.equal(png[25],3,key);
    const w=png.readUInt32BE(16),h=png.readUInt32BE(20);
    const data=inflateSync(png.subarray(start+4,start+4+png.readUInt32BE(start-4)));
    assert.equal(data.length,(w+1)*h,key);
    const slots=Buffer.alloc(w*h);
    for(let y=0;y<h;y++){
        const pos=y*(w+1);
        assert.equal(data[pos],0,key);
        data.copy(slots,y*w,pos+1,pos+1+w);
    }
    return {slots,w,h};
}
function load(id,n,format){
    const key=id+'_'+n,row=entries.get(key);
    assert(row?.endsWith(format?' '+format:' 8'),key);
    rows.push(row);
    const {slots,w,h}=indexed(key);
    if(id<150||deltaIds.includes(id)){
        assert.equal(w,256,key);
        assert.equal(h,256,key);
        assert(!slots.includes(255)&&!slots.includes(93),key);
    }
    return {slots,w,h};
}

const river=indexed('8_8').slots;

// Compare the perimeter of every tile variant at each of its 64
// positions in the repeating meadow. Interior tufts vary by source.
let edges;
for(const id of [31,32,33,34,36,37,38,39,40,41,42,43,44,66]){
    for(let n=0;n<32;n++){
        if(meadowFrames.get(id)?.includes(n))continue;
        const {slots}=load(id,n);
        for(let i=0;i<slots.length;i++){
            const u=i&31,v=(i>>8)&31;
            if(edges&&(!u||!v||u===31||v===31))assert.equal(slots[i],edges[i],id+'.'+n);
        }
        edges=slots;
    }
}
assert.equal(rows.length,368);
for(let n=0;n<8;n++){
    const {slots}=load(8,n,'8 1 tint');
    const a=n*Math.PI/4,r=n%2?9:8;
    const x=Math.round(15.5+r*Math.sin(a)),y=Math.round(15.5-r*Math.cos(a));
    assert(slots[y*256+x]<=74,'water marker '+n);
}
for(let n=0;n<28;n++)load(83,n,'8 1 tint');
for(let n=0;n<32;n++)load(110,n,'8 1 tint');
assert(load(109,16,'8 1 tint').slots.every(p=>p>=73&&p<=86));
for(const id of deltaIds){
    const states=new Set();
    let turf;
    for(let n=0;n<11;n++){
        const {slots}=load(id,n,'1 1 tint');
        states.add(sha(slots));
        assert(slots.some(p=>p>=73&&p<=86));
        assert(slots.some(p=>p>=134&&p<=147));
        assert(slots.some(p=>p>=165&&p<=175));
        // Check the four channel orientations against the installed
        // open-water tile, including the very end of each foam crest.
        let joined=0;
        for(let i=0;i<256;i++){
            const x=id===256||id===419?0:id===516||id===610?255:i;
            const y=id===926||id===927?0:id===930||id===938?255:i;
            const c=slots[256*y+x];
            if(c>=134)continue;
            assert.equal(c,river[256*y+x],'river seam on '+id+'.'+n);
            joined++;
        }
        assert(joined>=70,'missing water edge on '+id);
        const green=slots.map(p=>p>=165?p:0);
        if(turf)assert(turf.equals(green),'shifting grass on '+id);
        turf=green;
    }
    assert.equal(states.size,11,'tide positions on '+id);
}
for(const [id,poses] of gardenFrames)for(const n of poses){
    const key=id+'_'+n;
    const {w,h,slots}=load(id,n,'1 2 rgb solid');
    const rgba=image(key);
    assert.equal(w,rgba.w);
    assert.equal(h,rgba.h);
    assert(slots.includes(255)&&slots.some(p=>p<224),key);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)
        assert.equal(rgba.pixel(x,y)&255,slots[y*w+x]===255?0:255,key);
    if(id===684){
        for(let k=8;k<w;k+=64){
            for(let i=8;i<w-8;i++){
                assert.notEqual(slots[k*w+i],255,'broken crossbar');
                assert.notEqual(slots[i*w+k],255,'broken upright');
            }
        }
        if(n<2)assert.equal(slots[36*w+36],255,'closed trellis');
    }
}
assert.equal(rows.length,542);
assert.equal(sha(rows.join('\n')),'c3069f463b89e406ee67d251cb56fcf3f4e0ce2df78e743f46f1684b8834b7fa');
console.log('Verified 542 outdoor frames, meadow edges, tides, bank repair and trellis rails.');
