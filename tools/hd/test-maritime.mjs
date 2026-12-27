// SPDX-License-Identifier: GPL-2.0-or-later
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {entries,image,read,components} from './pack-test-utils.mjs';
import {maritimeFrames} from './maritime.mjs';
import {waterfrontFrames} from './waterfront.mjs';

const rows=[],pieces=new Map();
for(const [id,frames] of [...maritimeFrames,[367,waterfrontFrames.get(367)],[370,[2]]])
    for(const n of frames){
        const key=id+'_'+n,line=entries.get(key);
        assert(line?.endsWith(' 1 2 rgb solid'),key);
        rows.push(line);
        const pic=image(key),{w,h,pixel}=pic;
        pieces.set(key,pic);
        const png=read(key+'.png'),k=png.indexOf('IDAT',33);
        assert.deepEqual([png[25],png.readUInt32BE(16),png.readUInt32BE(20)],[3,w,h],key);
        const data=inflateSync(png.subarray(k+4,k+4+png.readUInt32BE(k-4)));
        assert.equal(data.length,(w+1)*h);
        for(let y=0;y<h;y++){
            assert.equal(data[(w+1)*y],0);
            for(let x=0;x<w;x++){
                const i=data[(w+1)*y+x+1],alpha=pixel(x,y)&255;
                if((i>=224&&i!==255)||(i===255?0:255)!==alpha)assert.fail(key+' palette or opacity');
            }
        }
        assert.equal(components(pic).length,1,key+' disconnected parts');
        // The world grid advances exactly 8 game pixels per tile.
        // Check the whole top, including the last sample at every join.
        if([367,368,369,370,402,1014,1016].includes(id)){
            const cols=[369,370,1016].includes(id)?1:4;
            const rows=[368,370,1016].includes(id)?1:4;
            const [left,above]=line.split(' ').slice(2,4).map(Number);
            const ox=(left-3)*8-cols*64,oy=(above-3)*8-rows*64;
            assert(ox>=0&&oy>=0&&ox+cols*64<=w&&oy+rows*64<=h,key);
            for(let y=oy;y<oy+rows*64;y++)for(let x=ox;x<ox+cols*64;x++)
                if(!(pixel(x,y)&255))assert.fail(key+' hole on landing');
        }
    }

assert.equal(pieces.size,148);
assert.equal(createHash('sha256').update(rows.sort().join('\n')).digest('hex'),
    'cc1f1e26180df5bcf3e66b054e9dd25fb3c3a0b85a8be042379f3398cf403d99');
// Keep the staff cap fixed through the two different billowing cycles.
for(const id of [222,248])for(let n=0;n<12;n++){
    const key=id+'_'+n,{w,h,pixel}=pieces.get(key);
    const [,,left,above]=entries.get(key).split(' ').map(Number);
    for(let y=-8;y<=8;y++)for(let x=-8;x<=8;x++)
        assert(pixel(left*8-486+x,above*8-480+y)&255,key+' slipped off staff');
    for(let x=0;x<w;x++)assert(!((pixel(x,0)|pixel(x,h-1))&255),key+' vertical clip');
    for(let y=0;y<h;y++)assert(!((pixel(0,y)|pixel(w-1,y))&255),key+' horizontal clip');
}
// A moving drawbridge changes its anchor without changing the diagonal art.
for(const prefix of ['','color/']){
    const png=k=>read(prefix+k+'.png');
    assert(png('515_1').equals(png('870_1')));
    for(let n=8;n<24;n++)assert(png('703_0').equals(png('703_'+n)));
}
const flat=pieces.get('870_0');
for(let y=8;y<488;y++)for(let x=0;x<256;x++)
    if(!(flat.pixel(x,y)&255))assert.fail('Open drawbridge gap');

// A bridge has two ramps, two half arches and optional center sections.
// The offsets below are in tiles and lifts as stored on the BG map.
for(const id of [212,213,214,215])for(const middle of [[],[4,5],[4,5,5,5]]){
    const span=[0,2,...middle,3,1].map((n,i)=>{
        const key=id+'_'+n,pic=pieces.get(key);
        const [left,above]=entries.get(key).split(' ').slice(2,4).map(Number);
        const rise=[0,0,1,1,4,4][n]*32;
        const x=(id%2?0:i*256)-rise+512-8*(left+1);
        const y=(id%2?i*256:0)-rise+512-8*(above+1);
        return {x,y,...pic};
    });
    for(let j=1;j<span.length;j++){
        const a=span[j-1],b=span[j];
        let meet=0;
        for(let y=Math.max(a.y,b.y);y<Math.min(a.y+a.h,b.y+b.h);y++)
            for(let x=Math.max(a.x,b.x);x<Math.min(a.x+a.w,b.x+b.w);x++)
                if(a.pixel(x-a.x,y-a.y)&b.pixel(x-b.x,y-b.y)&255)meet++;
        assert(meet>64,id+' join '+j+' overlap '+meet);
    }
}
console.log('Checked 148 bridge and harbor frames, joins, landings, drawbridge states and flags.');
