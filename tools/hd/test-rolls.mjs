// SPDX-License-Identifier: GPL-2.0-or-later
// node tools/hd/test-rolls.mjs PACK_DIRECTORY GAME_DIRECTORY
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {decodeFrame,flex,fingerprint} from './pack-io.mjs';
import {decodeCompanion} from './test-image-utils.mjs';
const sharp=createRequire(import.meta.url)('sharp');
const [pack,game]=process.argv.slice(2);
const read=name=>readFileSync(join(pack,name));
const main=readFileSync(join(game,'STATIC','MAINSHP.FLX'));
const [header,...rows]=read('rolls.txt').toString().trim().split(/\r?\n/);
assert.equal(header,'exult-bg-rolls-4x-v1');
const fonts=['original','serif'].map(n=>flex(readFileSync(new URL('../../data/fonts_'+n+'.vga',import.meta.url)),16));
const needed=new Set(),used=new Map();
for(const id of [14,16]){
    const source=flex(main,id).toString('latin1');
    for(const m of source.matchAll(/\\P(\d)/g))needed.add(+m[1]);
    const text=source.replace(/\\(?:[CRL]|P\d)|#S|[\r\n|]/g,'').replace('#2 MCMXCII','\x7f MCMXCII');
    for(const c of text)used.set(c.charCodeAt(0),0);
}
const {data,info}=await sharp(read('rolltype.png')).greyscale().raw().toBuffer({resolveWithObject:true});
assert.deepEqual([info.width,info.height,info.channels],[1408,432,1]);
const ids=new Set();
for(const line of rows){
    if(line.startsWith('#'))continue;
    const [kind,id,a,b,c]=line.split(' '),n=+id;
    if(kind==='plate'){
        assert(needed.delete(n),'unexpected plate '+id);
        const f=decodeFrame(flex(main,20),n,320);
        assert.deepEqual([+a,+b,c],[f.left,f.above,fingerprint(f.data).toString(16)]);
        const file='roll20_'+n+'.png',index=read(file),rgba=decodeCompanion(read('color/'+file),file);
        assert.deepEqual([rgba.w,rgba.h],[8*f.w,8*f.h]);
        assert.deepEqual([index.readUInt32BE(16),index.readUInt32BE(20),index[25]],[rgba.w,rgba.h,3]);
        let lit=0;
        for(let y=0;y<rgba.h;y++)for(let x=0;x<rgba.w;x++){
            const p=rgba.pixel(x,y);
            if((p&255)!==255)assert.fail('unexpected transparency '+id);
            if(p>>>8)lit++;
        }
        assert(lit>rgba.w*rgba.h*0.04);
        continue;
    }
    assert.equal(kind,'glyph');
    assert(n>=32 && n<128 && !ids.has(n));
    ids.add(n);
    const hash=(src,byte)=>fingerprint(decodeFrame(src,byte).data).toString(16);
    for(const font of fonts)assert.equal(hash(font,n===127?141:n),b);
    assert.equal(hash(flex(main,9),n===127?2:n),c);
    assert(+a>3 && +a<=88);
    const start=(n-32)%16*88+Math.floor((n-32)/16)*72*info.width;
    let count=0;
    for(let y=0;y<72;y++)for(let x=0;x<88;x++){
        if(!data[start+y*info.width+x])continue;
        assert(x<+a,'ink past advance '+id);
        count++;
    }
    assert.equal(count===0,n===32,'blank glyph '+id);
    if(used.has(n))used.set(n,1);
}
assert.equal(ids.size,96);
assert.equal(needed.size,0);
assert([...used.values()].every(Boolean));
console.log('Verified four original plate registrations, both font sources and all '+used.size+' characters used in the credits and quotations.');

