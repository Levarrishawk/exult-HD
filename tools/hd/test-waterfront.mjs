// SPDX-License-Identifier: GPL-2.0-or-later
// Check actual pack files, including the shared sail joins after packing.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {inflateSync} from 'node:zlib';
import {waterfrontFrames} from './waterfront.mjs';

const pack=process.argv[2] ?? '.hd-work/Trinsic/pack';
const records=readFileSync(join(pack,'frames.txt'),'utf8').trim().split(/\r?\n/).slice(2);
const entries=new Map(records.map(row=>[row.split(' ').slice(0,2).join('_'),row]));
for(const [id,frames] of waterfrontFrames) for(const n of frames){
    const suffix=id===665&&n>=8&&n<=11?' cycle':id===665&&n>=16&&n<=19?' cycle-all':'';
    const key=id+'_'+n;
    assert(entries.get(key)?.endsWith(' 1 2 rgb solid'+suffix),key);
}

// The pack builder writes one unfiltered IDAT per RGBA companion.
function image(id,n) {
    const bytes=readFileSync(join(pack,'color',id+'_'+n+'.png'));
    const w=bytes.readUInt32BE(16),h=bytes.readUInt32BE(20);
    const i=bytes.indexOf('IDAT'),raw=inflateSync(bytes.subarray(i+4,i+4+bytes.readUInt32BE(i-4)));
    assert.equal(raw.length,(w*4+1)*h);
    return {w,h,get:(x,y)=>raw.readUInt32BE((w*4+1)*y+4*x+1)};
}
function checkSail(a,b,dx,dy) {
    const left=image(251,a),right=image(251,b);
    let overlap=0,coverage=0;
    for(let j=0;j<right.h;j++) for(let i=0;i<right.w;i++) {
        const x=i+dx*2,y=j+dy*2;
        const mark=right.get(i,j);
        if(mark&255) coverage++;
        if(x>=left.w || y<0 || y>=left.h) continue;
        const other=left.get(x,y);
        assert.equal(mark,other,'Canvas mismatch between '+a+' and '+b+' at '+x+','+y);
        if(mark&255) overlap++;
    }
    assert(coverage>2048 && overlap>240);
}
checkSail(0,3,116,48);
checkSail(1,2,132,-4);
checkSail(5,6,140,36);
// The short furled foresail abuts the second panel without overlap.
const a=image(251,4),b=image(251,7);
assert.equal(a.w,116*2);
let joinCount=0;
for(let j=96;j<a.h;j++) if((a.get(a.w-1,j)&255) && (b.get(0,j-96)&255)) joinCount++;
assert(joinCount>=28);

for(const [id,width] of [[367,128],[1014,128],[370,32],[1016,32]]) {
    for(const n of waterfrontFrames.get(id)) {
        const {get}=image(id,n);
        const fields=entries.get(id+'_'+n).split(' ');
        const x=(Number(fields[2])+1)*8-2*(width+16);
        const y=(Number(fields[3])+1)*8-2*(width+16);
        for(let j=0;j<width*2;j++) for(let i=0;i<width*2;i++)
            assert.equal(get(x+i,y+j)&255,255,'Hole on top of pier or quay');
    }
}
const eye=image(886,0);
assert.equal(eye.get(20,20)&255,0);
assert.equal(eye.get(30,30)&255,255);

// Repeated orientations of the same deck or carving must not change
// the plank pattern or move the wood grain as the barge turns.
for(const [id,groups] of [
    [700,[[0,3],[1,2],[4,7],[5,6],[8,9,10,11]]],
    [665,[[0,3],[1,2],[4,7],[5,6],[8,11],[20,23],[21,22],[24,27],[25,26]]]
]) {
    const pose=n=>readFileSync(join(pack,'color',id+'_'+n+'.png'));
    for(const [first,...rest] of groups) {
        const ref=pose(first);
        for(const n of rest) assert(ref.equals(pose(n)),'Pose mismatch on '+id+'_'+n);
    }
}

// Check the indexed companions as well as the RGB art. Animated color
// is read from the original palette slot, including 246 on the crown.
const crown=y=>[[17,14,224],[6,16,237],[1,22,224],[19,22,246],[15,27,236],
    [2,29,236],[8,30,246],[20,y,232],[4,32,224],[14,33,232]];
const serpent=[[40,4,234]],pair=[[11,39,233],[20,39,233]];
for(const [n,expected] of [
    [8,serpent],[9,pair],[10,pair],[11,serpent],
    [16,[[1,4,224],[17,4,246],[2,8,228],[14,8,228]]],
    [17,crown(30)],[18,crown(31)],
    [19,[[5,0,224],[1,5,224],[17,5,246],[2,9,228],[14,9,228]]]
]) {
    const bytes=readFileSync(join(pack,'665_'+n+'.png'));
    const w=bytes.readUInt32BE(16),h=bytes.readUInt32BE(20),i=bytes.indexOf('IDAT');
    const raw=inflateSync(bytes.subarray(i+4,i+4+bytes.readUInt32BE(i-4)));
    assert.equal(raw.length,(w+1)*h);
    const centers=[];
    for(let y=4;y<h;y+=8) for(let x=4;x<w;x+=8) {
        const slot=raw[y*(w+1)+1+x];
        if(slot>=224&&slot!==255)centers.push([x>>3,y>>3,slot]);
    }
    assert.deepEqual(centers,expected,'Palette cycle mismatch on figurehead '+n);
}
console.log('Waterfront records, sails, pier and quay coverage, anchor eye, poses and inlays passed');
