// SPDX-License-Identifier: GPL-2.0-or-later
// Run against a built pack. No GOG files or running game required.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {entries,read,image} from './pack-test-utils.mjs';
import {magicShapes,spellSprites,magicSurface,spriteSurface,liveAmmo} from './magic.mjs';

const effects=read('sprites.txt').toString().trimEnd().split(/\r?\n/);
assert.equal(effects[0],'exult-bg-sprites-4x-v1');
const world=[...entries.values()].filter(line=>magicShapes.has(parseInt(line,10)));
// Weather, map and viewing overlays have their own coverage checks.
const sprites=effects.slice(2).filter(row=>spellSprites.has(parseInt(row,10)));
assert.deepEqual([world.length,sprites.length],[670,184]);
const keys=new Set(),colors=new Set(),fullWidth=new Set();
for(const [isSprite,rows] of [[false,world],[true,sprites]]){
    const present=new Set();
    for(const row of rows){
        const [id,n]=row.split(' ').map(Number);
        const key=(isSprite?'sprite':'')+id+'_'+n;
        assert(!keys.has(key),key);
        keys.add(key);
        present.add(id);
        const fields=row.split(' ');
        assert.equal(fields.slice(5,8).join(' '),'1 2 rgb',key);
        assert.equal(fields[8],isSprite?spriteSurface(id):magicSurface(id),key);
        const {w,h,pixel}=image(key);
        const p=read(key+'.png'),k=p.indexOf('IDAT',33);
        assert.deepEqual([p.readUInt32BE(16),p.readUInt32BE(20),p[25]],[w,h,3]);
        const data=inflateSync(p.subarray(k+4,k+4+p.readUInt32BE(k-4)));
        assert.equal(data.length,(w+1)*h);
        let opaque=0,live=0,high=0,core=0;
        for(let y=0;y<h;y++){
            const j=y*(w+1);
            assert.equal(data[j],0);
            for(let x=0;x<w;x++){
                const c=data[j+1+x],rgba=pixel(x,y);
                if((rgba&255)!==(c===255?0:255))assert.fail(key+' alpha');
                if(c===255)continue;
                opaque++;
                if((rgba>>>24)>220&&((rgba>>>16)&255)>200)core++;
                if(c<224)continue;
                if(c>=240){
                    if(isSprite||!liveAmmo.has(id))assert.fail(key+' transform used as color');
                    high++;
                }
                live++;
                colors.add(c);
            }
        }
        assert(opaque>0,key);
        assert.equal(fields[9],high?'cycle-all':live?'cycle':undefined,key);
        const coverage=opaque/(w*h);
        if(isSprite&&id===17){
            assert.equal(w,320*8);
            assert(coverage<0.09&&core>3000,key+' lightning shape');
            fullWidth.add(n);
        }
        // The terrain must show through energy fields, Glimmer and the
        // moving spell rings. Check the PNGs independent of the brushes.
        if(!isSprite&&id===768&&n>=8)assert(coverage<0.28,key+' field panes');
        if(!isSprite&&id===566)assert(coverage<0.21,key+' halo');
        if(isSprite&&id===7&&n>=7&&n<=14)assert(coverage<0.09,key+' rings');
        if(!isSprite&&[157,776,777,779].includes(id)&&n>=4)
            assert(coverage>0.53&&coverage<0.74,key+' portal footprint');
    }
    assert.deepEqual(present,isSprite?spellSprites:magicShapes);
}
assert.equal(fullWidth.size,4);
for(const c of [224,225,226,227,228,229,230,231,240,244,246,249,251])assert(colors.has(c),'missing cycle slot '+c);
// Lock original frame numbers, file identity, anchors, hashes and paint
// modes. Directional weapons include unused holes before their 16 poses.
assert.equal(createHash('sha256').update([...world,...sprites].join('\n')).digest('hex'),
    'c291dbdfdfd17eaa089eeb0a9243a6304a50db2138e2322a962b11ec16f41bb5');
console.log('Verified',world.length,'world frames and',sprites.length,'effect sprites, including all four lightning forks.');
