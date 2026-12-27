// SPDX-License-Identifier: GPL-2.0-or-later
// Pass the installed pack directory. No original game data needed.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {entries,read,image} from './pack-test-utils.mjs';
import {dungeonProps,propSurface} from './dungeon-props.mjs';

const manifest=Array.from({length:5},(_,i)=>entries.get('893_'+i));
const flames=new Set(),spray=new Set();
let count=0;
for(const [id,frames] of dungeonProps){
    const poses=new Set();
    for(let n=0;n<frames;n++){
        const key=id+'_'+n,row=entries.get(key);
        assert(row,key);
        manifest.push(row);
        const {w,h,pixel}=image(key);
        const png=read(key+'.png'),p=png.indexOf('IDAT',33);
        const ink=inflateSync(png.subarray(p+4,p+4+png.readUInt32BE(p-4)));
        assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20),png[25]],[w,h,3]);
        assert.equal(ink.length,h*(w+1));
        assert.equal(row.split(' ')[8],propSurface(id,n),key);
        let covered=0,moving=0,bright=0;
        const colors=new Set();
        for(let y=0;y<h;y++){
            assert.equal(ink[y*(w+1)],0);
            for(let x=0;x<w;x++){
                const c=ink[y*(w+1)+x+1],rgba=pixel(x,y);
                if((rgba&255)!==(c===255?0:255))assert.fail(key+' opacity');
                if(c===255)continue;
                covered++;
                if(colors.size<256)colors.add(rgba);
                if((rgba>>>24)>197&&((rgba>>>16)&255)>116)bright++;
                if(c<224)continue;
                if(id===825&&c>=232&&c<=239)flames.add(c);
                else if((id===184||id===780||id===794)&&c<=231)spray.add(c);
                else assert.fail(key+' reserved index '+c);
                moving++;
            }
        }
        assert.equal(row.endsWith(' cycle'),moving>0,key);
        assert(covered>0&&colors.size>4,key);
        if(id===825){
            if(n===0)assert.equal(bright,0);
            if(n===5)assert(moving>100&&moving<0.4*covered&&bright>0.3*covered,'live flame');
        }
        if(id===184||id===780)assert(covered<w*h*0.84,key+' square water backing');
        // The middle of an ash heap is almost opaque in the game.
        if([204,207,209,224].includes(id))assert(covered<w*h*(n===5?0.96:0.7),key+' solid dust');
        poses.add(createHash('sha256').update(read('color/'+key+'.png')).digest('hex'));
        count++;
    }
    if([410,411,780,825,895,184].includes(id))assert.equal(poses.size,frames,id+' poses');
}
assert.equal(count,149);
assert.equal(flames.size,8);
assert.equal(spray.size,8);
assert.equal(propSurface(224,6),undefined);
// Source fingerprints, frame numbers, drawing modes and anchor coordinates.
assert.equal(createHash('sha256').update(manifest.join('\n')).digest('hex'),
    '1f450a20e9111cc462026e1e0fa471f5d1bb3d811181f104ba7cb39e499cf0ec');
console.log('Checked',count,'dungeon prop frames, five pool registrations and both eight-color cycles.');
