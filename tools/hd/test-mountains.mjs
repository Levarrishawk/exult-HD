// SPDX-License-Identifier: GPL-2.0-or-later
// Check a built Black Gate pack without loading the game archives.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {entries,image,read} from './pack-test-utils.mjs';
import {mountainGroups,cliffs,stones} from './mountains.mjs';

const rows=[...entries.values()].filter(row=>{
    const id=Number(row.split(' ')[0]);
    return mountainGroups.has(id)||cliffs.has(id)||stones.has(id);
});
assert.equal(rows.length,154);
assert.equal(createHash('sha256').update(rows.sort().join('\n')).digest('hex'),
    'be69f5c7e00a941e4c5e22992f571ca1fc2410364358a25a563eca068e40db2a');

const panels=new Map();
for(const line of rows){
    const [id,n]=line.split(' ').map(Number),key=id+'_'+n;
    assert(line.endsWith(' 1 2 rgb solid'),key);
    const pic=image(key),{w,h,pixel}=pic;
    const png=read(key+'.png'),start=png.indexOf('IDAT',33);
    assert.deepEqual([png[25],png.readUInt32BE(16),png.readUInt32BE(20)],[3,w,h]);
    const data=inflateSync(png.subarray(start+4,start+4+png.readUInt32BE(start-4)));
    assert.equal(data.length,h*(w+1));
    let holes=0,white=0,blue=0,black=0,red=0,green=0;
    for(let y=0;y<h;y++){
        assert.equal(data[y*(w+1)],0);
        for(let x=0;x<w;x++){
            const v=pixel(x,y),p=data[y*(w+1)+1+x];
            if((v&255)!==(p===255?0:255)||(p!==255&&p>=224))assert.fail(key+' opacity or effect ink');
            if(p===255){holes++;continue}
            const r=v>>>24,g=(v>>>16)&255,b=(v>>>8)&255;
            if(r>224&&b>237)white++;
            if(b>r+40)blue++;
            if(r+g+b===0)black++;
            if(r>g+68&&r>b+54)red++;
            if(g>b+30&&g>r)green++;
        }
    }
    if(mountainGroups.has(id)){
        const missing=key==='969_1'?63:key==='324_2'?3:key==='983_6'?1:0;
        assert.deepEqual([w,h,holes],[512,key==='969_1'?520:512,missing*64],key);
        if(key==='180_0')assert(blue>w*h*0.6,'Snow lost its blue shadows');
        if(key==='182_10')assert(white>19000,'Missing highlights');
        panels.set(key,pic);
    }
    if(id===195&&n===8)assert(black>=81*64,'Lost black cutaway');
    if(id===395&&n===3)assert(green>2500,'Lost moss');
    if(key==='342_3')assert(red>6500,'Lost red veins');
    if(key==='203_10')assert(red>250);
    if(key==='203_11')assert.equal(red,0);
    if(stones.has(id))assert(holes>0&&holes<w*h,key);
}

// Measure RGB steps on both sides of all internal joins, then across
// every compatible pairing of the 16 original mountain configurations.
function step(a,b){
    return (Math.abs((a>>>24)-(b>>>24))+Math.abs((a>>>16&255)-(b>>>16&255))
        +Math.abs((a>>>8&255)-(b>>>8&255)))/3;
}
const groups=[];
for(const [id,masks] of mountainGroups)for(const [k,mask] of masks.entries()){
    const order=id===180&&k===1?[0,3,2,1]:[0,1,2,3];
    const pieces=order.map(n=>panels.get(id+'_'+(4*k+n)));
    const at=(x,y)=>pieces[(x>>9)*2+(y>>9)].pixel(x%512,y%512);
    groups.push({mask,at});
}
assert.equal(new Set(groups.map(g=>g.mask)).size,16);
let joins=0,worst=0;
function check(getA,getB){
    let total=0;
    for(let i=0;i<1024;i++)total+=step(getA(i),getB(i));
    worst=Math.max(worst,total/1024);
    joins++;
}
for(const a of groups){
    check(i=>a.at(511,i),i=>a.at(512,i));
    check(i=>a.at(i,511),i=>a.at(i,512));
    for(const b of groups){
        if(!!(a.mask&2)===!!(b.mask&8))check(i=>a.at(1023,i),i=>b.at(0,i));
        if(!!(a.mask&4)===!!(b.mask&1))check(i=>a.at(i,1023),i=>b.at(i,0));
    }
}
assert.equal(joins,288);
assert(worst<12,'Mountain seam, average step '+worst);
console.log('Checked 154 frames, original coverage, markings and',joins,'mountain joins. Largest mean step',worst.toFixed(2));
