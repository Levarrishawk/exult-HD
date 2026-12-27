// SPDX-License-Identifier: GPL-2.0-or-later
// Run against a complete Black Gate pack after build.mjs.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {entries,read,image} from './pack-test-utils.mjs';
import {orreryFrames,orbitPoint} from './orrery.mjs';

const sha=data=>createHash('sha256').update(data).digest('hex');
const rows=[],panels=[],rail=new Set();
const unique=new Map([[765,3],[766,4],[958,3],[284,17],[177,4],[503,22],[735,24]]);
for(const [id,count] of orreryFrames){
    const variants=new Set(),dials=new Set();
    for(let n=0;n<count;n++){
        const key=id+'_'+n,row=entries.get(key);
        const cycling=key==='988_4'||key==='307_1';
        const mode=id===177?'spirit':key==='988_8'||key==='307_1'?'lit':'solid';
        assert(row?.endsWith('1 2 rgb '+mode+(cycling?' cycle':'')),key);
        rows.push(row);
        variants.add(sha(read('color/'+key+'.png')));
        const {w,h,pixel}=image(key);
        const png=read(key+'.png'),start=png.indexOf('IDAT',33);
        assert.equal(png[25],3,key);
        assert.equal(png.readUInt32BE(16),w,key);
        assert.equal(png.readUInt32BE(20),h,key);
        const data=inflateSync(png.subarray(start+4,start+4+png.readUInt32BE(start-4)));
        assert.equal(data.length,(w+1)*h,key);
        const phases=new Set();
        let covered=0;
        for(let y=0;y<h;y++){
            const pos=y*(w+1);
            assert.equal(data[pos],0,key);
            for(let x=0;x<w;x++){
                const slot=data[pos+1+x],alpha=pixel(x,y)&255;
                assert.equal(alpha,slot===255?0:255,key);
                if(slot===255)continue;
                if(slot>=224)phases.add(slot);
                covered++;
            }
        }
        assert(covered>0,key);
        assert.deepEqual([...phases].sort(),cycling?[232,233,234,235,236,237,238,239]:[],key);
        if(id===755){
            const [left,above]=row.split(' ').slice(2,4).map(Number);
            const [x,y]=orbitPoint({left,above},n,0,0);
            panels.push({x,y,w:w/8,h:h/8});
        }
        if(id===252||id===695){
            // The hands and dial stay put while the pendulum swings.
            const face=[];
            for(let y=0;y<13*8;y++)for(let x=0;x<w;x++)face.push(pixel(x,y));
            dials.add(sha(face.join(',')));
        }
        if(id===743){
            const k=(50-5*n)*8;
            const rgb=pixel(k,k+4);
            assert((rgb>>>24)>190&&(rgb>>>8&255)<105,key+' missing striker');
        }
        if(id===764){
            // Running stances have different sprite extents. Compare
            // the common part of the track relative to the hotspot.
            const line=[];
            for(let x=w-45*8;x<w-8;x++)line.push(pixel(x,h-4));
            rail.add(sha(line.join(',')));
        }
    }
    assert.equal(variants.size,unique.get(id)??count,'distinct poses for '+id);
    if(dials.size)assert.equal(dials.size,1,'stationary dial '+id);
}
assert.equal(rail.size,1,'stationary Rat Race track');
for(const [n,p] of panels.entries()){
    if(n%3<2)assert.equal(p.x+p.w,panels[n+1].x,'horizontal joint '+n);
    if(n<6)assert.equal(p.y+p.h,panels[n+3].y,'vertical joint '+n);
}
assert.equal(rows.length,323);
// Includes the original frame checksums and bearings for both moons,
// overhanging arrow flights, and all the game and puzzle states.
assert.equal(sha(rows.join('\n')),'ed97841fded07584e151304ec74fba7de4c3eb45a5410a0877530770de83c78c');
console.log('Verified 323 instrument, puzzle and game frames across 31 shapes.');
