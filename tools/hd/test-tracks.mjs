// SPDX-License-Identifier: GPL-2.0-or-later
// Check the installed artwork as well as the analytic joins used by the builder.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {read,image,entries} from './pack-test-utils.mjs';
import {groundFrames,prismDistance,sandPath} from './tracks.mjs';
import {panelFrames} from './panels.mjs';
import {dirt,dirtFrames} from './dirt.mjs';

const rows=[];
const flat=new Map([['18_16',133],['18_27',0],['63_15',0]]);
const terrain=[[25,dirtFrames.get(25).slice(24)],...groundFrames];
for(const [id,frames] of terrain)for(const n of frames){
    const key=id+'_'+n;
    rows.push(entries.get(key));
    const png=read(key+'.png'),p=png.indexOf('IDAT',33);
    const size=flat.has(key)?32:256;
    assert.equal(png.readUInt32BE(16),size,key);
    assert.equal(png.readUInt32BE(20),size,key);
    assert.equal(png[25],3,key);
    const data=inflateSync(png.subarray(p+4,p+4+png.readUInt32BE(p-4)));
    assert.equal(data.length,size*(size+1));
    const inks=new Set();
    for(let y=0;y<size;y++){
        const start=y*(size+1);
        assert.equal(data[start],0);
        for(const c of data.subarray(start+1,start+1+size))inks.add(c);
    }
    if(flat.has(key))assert.deepEqual([...inks],[flat.get(key)],key);
    else assert(inks.size>=3 && Math.max(...inks)<224,key);
    if(id===18 && n<16)assert(inks.has(0)&&inks.has(157)&&inks.has(138),key);
}
assert.equal(rows.length,65);

function solid({pixel},x0,y0,x1,y1,key,alpha=255){
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)
        assert.equal(pixel(x,y)&255,alpha,key);
}
for(const [id,frames] of panelFrames)for(const n of frames){
    const key=id+'_'+n;
    rows.push(entries.get(key));
    const panel=image(key),{w,h,pixel}=panel;
    if(id===436){
        assert(entries.get(key).endsWith('rgb glass'));
        solid(panel,0,32,384,416,key);
        solid(panel,0,424,w,h,key,0);
    }
    if(id===189 || id===874){
        assert.deepEqual([w,h],[256,256],key);
        solid(panel,0,0,w,h,key);
        if(id===189){
            const c=pixel(128,128),r=c>>>24,b=(c>>>8)&255;
            assert(n===15?b>r+100:n===14?r>160:r<100,key);
        }
    }
    if([368,369,370,829].includes(id)){
        const width=id===368||id===829?256:64,height=id===369||id===829?256:64;
        solid(panel,0,0,width,height,key);
        assert.equal(pixel(w-1,0)&255,0,key);
        assert.equal(pixel(0,h-1)&255,0,key);
    }
}
// Anchors, source checksums and rendering flags in the original build order.
assert.equal(rows.length,153);
assert.equal(createHash('sha256').update(rows.join('\n')).digest('hex'),
    'e626786176bce6dd7fadcca3975a11520b3bd489ecac881d9d34b0b66250d9a6');

function checkEdges(sample,project,across,down){
    for(const [pairs,vertical] of [[across,false],[down,true]]){
        for(const [a,b] of pairs)for(let t=0;t<=32;t+=.5){
            const at=(n,s)=>project(vertical?sample(n,t,s):sample(n,s,t));
            assert(Math.abs(at(a,32)-at(b,0))<1e-6,'join '+a+' to '+b+' at '+t);
        }
    }
}
checkEdges(sandPath,Math.abs,[[4,17],[17,11],[14,20],[21,15],[10,16],[16,4]],
    [[6,22],[22,12],[23,13],[8,18],[9,19],[11,14],[10,15]]);
// Only the outer twelve pixels carry the bevel.
checkEdges(prismDistance,d=>Math.max(-1,Math.min(12,d)),
    [[17,20],[18,19],[17,26],[26,25],[25,20],[18,21],[21,19],[26,21],[21,25],
        [22,23],[23,23],[23,24]],
    [[17,18],[20,19],[18,26],[19,25],[26,21],[25,21],[17,22],[26,23],[21,23],
        [25,23],[20,24]]);

// At the worn end, return to the exact same bare dirt. At the other
// end, match the straight track across the whole width of the tile.
const sample=(id,n)=>dirt({pixels:Buffer.alloc(64,144)},id,n,71);
const plain=sample(23,0);
for(const n of [28,29,30,31]){
    const end=sample(25,n),straight=sample(25,n<30?6:4);
    for(const side of [0,31])for(let t=0;t<256;t++){
        const x=n<30?t:side,y=n<30?side:t;
        const ref=side===(n%2?31:0)?straight:plain;
        assert.equal(end(x,y),ref(x,y),'dirt end '+n);
    }
}
console.log('Passed 65 terrain and 88 object frames, bevels, wheel joins, masks and wagon shadow.');
