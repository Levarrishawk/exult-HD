// SPDX-License-Identifier: GPL-2.0-or-later
// Run against a complete Black Gate pack after build.mjs.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {entries,read,image,components} from './pack-test-utils.mjs';
import {transportFrames} from './transport.mjs';

const rows=[],tiles=[];
for(const [id,count] of transportFrames)for(let n=0;n<count;n++){
    const key=id+'_'+n,row=entries.get(key),shadow=key==='267_1';
    assert(row?.endsWith('1 2 rgb '+(shadow?'spirit':'solid')),key);
    rows.push(row);
    const art=image(key),{w,h,pixel}=art;
    const p=read(key+'.png'),pos=p.indexOf('IDAT',33);
    assert.equal(p[25],3,key);
    assert.equal(p.readUInt32BE(16),w,key);
    assert.equal(p.readUInt32BE(20),h,key);
    const data=inflateSync(p.subarray(pos+4,pos+4+p.readUInt32BE(pos-4)));
    assert.equal(data.length,(w+1)*h,key);
    for(let y=0;y<h;y++){
        const start=y*(w+1);
        assert.equal(data[start],0,key);
        for(let x=0;x<w;x++){
            const index=data[start+1+x];
            assert(index<224||index===255,key);
            assert.equal(pixel(x,y)&255,index===255?0:255,key);
        }
    }
    if(id===840){
        assert.equal(w,64);
        assert.equal(h,64);
        assert(!data.includes(255),'gap in carpet '+n);
        tiles.push(art);
    }else if(shadow){
        // The renderer averages 2x2 samples. The shadow must never
        // cover all four, even over the center of the hull.
        const levels=new Set();
        for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){
            const sum=[pixel(x,y),pixel(x+1,y),pixel(x,y+1),pixel(x+1,y+1)]
                .reduce((a,v)=>a+(v&255),0);
            levels.add(sum/255);
        }
        assert.deepEqual([...levels].sort(),[0,1,2,3]);
        assert.equal(pixel(40*8,31*8)&255,255);
    }else{
        assert.equal(components(art).length,1,key+' broken silhouette');
        if(id===267){
            for(let y=0;y<h/2;y++)for(let x=0;x<w;x++)
                assert.equal(pixel(x,y)&255,pixel(x,h-1-y)&255,'asymmetric craft');
        }
        // The wagon's thin openings look through to the scene.
        if(id===976)for(let u=23;u<=33;u++)
            assert.equal(pixel(8*u+4,14*8+4)&255,0,key);
        if(id===977)for(let v=24;v<34;v++)
            assert.equal(pixel(14*8+4,v*8+4)&255,0,key);
    }
}
// Shape_info::get_rotated_frame uses bit 5 for the transposed quarter
// turns. Compare untransposed samples before any lighting or scaling.
for(let n=0;n<28;n++)for(let y=0;y<64;y++)for(let x=0;x<64;x++){
    const color=tiles[n].pixel(x,y);
    assert.equal(tiles[n^1].pixel(x,63-y),color);
    assert.equal(tiles[n^2].pixel(63-x,63-y),color);
    assert.equal(tiles[n^3].pixel(63-x,y),color);
}
assert.equal(rows.length,37);
assert.equal(createHash('sha256').update(rows.join('\n')).digest('hex'),
    '1372d559e47c57763624cf98e15c6fad33a9f745e10b7b2c2f762edb9e52463b');
console.log('Verified 37 transport frames, carpet rotations, wagon apertures and craft shadow.');
