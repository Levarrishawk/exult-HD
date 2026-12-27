// SPDX-License-Identifier: GPL-2.0-or-later
// Run against a complete Black Gate pack.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {entries,image,read} from './pack-test-utils.mjs';
import {overlaySprites,spellTiles} from './spells.mjs';
import {spellSprites,spriteSurface} from './magic.mjs';

function plane(key,w,h){
    const p=read(key+'.png'),i=p.indexOf('IDAT',33);
    assert.deepEqual([p.readUInt32BE(16),p.readUInt32BE(20),p[25]],[w,h,3],key);
    const data=inflateSync(p.subarray(i+4,i+4+p.readUInt32BE(i-4)));
    assert.equal(data.length,(w+1)*h);
    for(let y=0;y<h;y++)assert.equal(data[(w+1)*y],0);
    return (x,y)=>data[(w+1)*y+x+1];
}

const rows=[];
for(const id of spellTiles){
    const key=id+'_0',row=entries.get(key);
    assert.match(row,/ 0 8 8 [0-9a-f]+$/);
    rows.push(row);
    const pixel=plane(key,32,32),used=new Set();
    for(let y=0;y<32;y++)for(let x=0;x<32;x++)used.add(pixel(x,y));
    assert(used.size>=4&&Math.max(...used)<224,key+' opaque indexed symbol');
}
assert.equal(rows.length,19);

const sprites=read('sprites.txt').toString().trim().split(/\r?\n/).slice(2);
assert.equal(sprites.length,220);
const records=new Map(sprites.map(line=>[line.split(' ').slice(0,2).join('_'),line]));
assert.equal(records.size,sprites.length);
for(const [id,count] of overlaySprites){
    assert(!spellSprites.has(id));
    for(let n=0;n<count;n++){
        const key='sprite'+id+'_'+n,row=records.get(id+'_'+n);
        rows.push(row);
        const live=id===0&&n===0;
        assert.equal(row.split(' ').slice(5).join(' '),'1 2 rgb '+spriteSurface(id)+(live?' cycle':''),key);
        const {w,h,pixel}=image(key),ink=plane(key,w,h);
        let covered=0,cycles=0;
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){
            const k=ink(x,y),alpha=pixel(x,y)&255;
            if(alpha!==(k===255?0:255))assert.fail(key+' alpha mask');
            if(k===255)continue;
            covered++;
            if(k>=224){
                assert(live&&k===236,key+' unexpected transform or cycle');
                cycles++;
            }
        }
        assert.equal(cycles>0,live);
        assert(covered>0,key+' invisible');
        if(id===0&&(n>=13||n>=3&&n<=6))assert(covered<=64,key+' enlarged particle');
        if(id===2){
            // Cloud shadows never replace a whole 4x output pixel.
            for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){
                let hits=0;
                for(const p of [ink(x,y),ink(x+1,y),ink(x,y+1),ink(x+1,y+1)])if(p!==255)hits++;
                if(hits>1)assert.fail(key+' opaque cloud');
            }
        }
        if(id===10){
            assert.deepEqual([w,h],[2560,1600]);
            assert.equal(ink(192*8,100*8),255,key+' blocked aperture');
            assert.notEqual(ink(1,1),255);
        }
        if(id===22){
            assert.deepEqual([w,h],[1592,1600]);
            assert.equal(covered,w*h-64,key+' original hole');
        }
    }
}
// Source anchors, hashes and paint modes include the single-pixel
// animations and the two different archives with IDs 0 through 22.
assert.equal(rows.length,55);
assert.equal(createHash('sha256').update(rows.join('\n')).digest('hex'),
    '0cb56f2f121a3c8cab05544e11bde20ceceee73b93bbe6b7be35fa2d0605f23c');
console.log('Verified all 19 spell tiles, 36 overlays and 220 unique sprite entries.');
