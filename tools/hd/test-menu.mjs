// SPDX-License-Identifier: GPL-2.0-or-later
// node tools/hd/test-menu.mjs PACK_DIRECTORY GAME_DIRECTORY
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {inflateSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {decodeFrame,flex,fingerprint} from './pack-io.mjs';
import {decodeCompanion} from './test-image-utils.mjs';

const [pack,game]=process.argv.slice(2);
const read=f=>readFileSync(join(pack,f));
const main=readFileSync(join(game,'STATIC','MAINSHP.FLX'));
const fonts=flex(readFileSync(new URL('../../data/fonts_original.vga',import.meta.url)),16);
const [header,,...rows]=read('menu.txt').toString().trim().split(/\r?\n/);
assert.equal(header,'exult-bg-menu-4x-v1');
const expected=new Set(['menu2_0','arrow19_0']);
for(const id of [4,5,6,7,8,10,11,12,17,18]){
    for(let n=0;n<2;++n)expected.add('menu'+id+'_'+n);
}
for(const kind of ['letter','glyph']){
    for(let n=33;n<=126;n++)expected.add(kind+'0_'+n);
}
const brightness=new Map();
for(const row of rows){
    const [kind,i,f,l,t,hash]=row.split(' '),key=kind+i+'_'+f;
    assert(expected.delete(key),key);
    const source=kind==='letter'?fonts:flex(main,kind==='glyph'?9:+i);
    const {w,h,left,above,data}=decodeFrame(source,+f,320);
    assert.deepEqual([+l,+t,hash],[left,above,fingerprint(data).toString(16)],key);
    const art=decodeCompanion(read('color/'+key+'.png'),key);
    const png=read(key+'.png'),offset=png.indexOf('IDAT',33);
    assert.deepEqual([art.w,art.h,png.readUInt32BE(16),png.readUInt32BE(20),png[25]],[8*w,8*h,8*w,8*h,3],key);
    const ix=inflateSync(png.subarray(offset+4,offset+4+png.readUInt32BE(offset-4)));
    assert.equal(ix.length,(art.w+1)*art.h);
    let ink=0,total=0;
    for(let y=0;y<art.h;y++){
        const start=(art.w+1)*y;
        assert.equal(ix[start],0);
        for(let x=0;x<art.w;x++){
            const p=art.pixel(x,y),alpha=p&255;
            if(alpha!==(ix[start+1+x]===255?0:255))assert.fail(key+' opacity at '+x+','+y);
            if(kind!=='arrow'&&!alpha)assert.fail('incomplete black backing '+key);
            if((p>>>8)===0)continue;
            if(i==='2' && y>=120*8)assert.fail('title encroaches on controls');
            ink++;
            total+=(p>>>24)+(p>>>16&255)+(p>>>8&255);
        }
    }
    assert(ink>0,key);
    brightness.set(key,total);
    if(kind==='arrow'){
        assert.equal(art.pixel(left*8+4,above*8+4)&255,255);
        assert.equal(art.pixel(0,0)&255,0);
    }
}
assert.equal(expected.size,0);
for(const id of [4,5,6,7,8,10,12,17,18]){
    assert(brightness.get('menu'+id+'_1')>1.25*brightness.get('menu'+id+'_0'),'highlight '+id);
}
console.log('Verified the title, menu labels and highlights, pointer hotspot and both name fonts across '+rows.length+' frame pairs.');
