// SPDX-License-Identifier: GPL-2.0-or-later
// node tools/hd/test-cartography.mjs PACK_DIRECTORY BG_DIRECTORY
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {decodeFrame,flex,fingerprint} from './pack-io.mjs';
import {read,image,entries} from './pack-test-utils.mjs';

const game=process.argv[3];
assert(game,'Supply the local Black Gate game directory');
const cloth=flex(readFileSync(join(game,'STATIC','SPRITES.VGA')),22);
const mini=readFileSync(new URL('../../data/bg/BGmap.shp',import.meta.url));
const scene=readFileSync(join(game,'STATIC','SHAPES.VGA'));
for(const [key,s,n] of [['sprite22_0',cloth,0],['chart0_0',mini,0],['chart0_1',mini,1]]){
    const {w,h,pixels,left,above,data}=decodeFrame(s,n),art=image(key);
    const chart=key.startsWith('chart');
    const row=chart?'chart 0 '+n:'22 0';
    assert(read(chart?'gumps.txt':'sprites.txt').toString().split(/\r?\n/).some(l=>
        l.startsWith([row,left,above,fingerprint(data).toString(16)].join(' '))),key);
    assert.deepEqual([art.w,art.h],[8*w,8*h]);
    let count=0,shifted=0;
    for(let t=0;t<pixels.length;t++){
        const k=pixels[t],x=t%w,y=Math.floor(t/w);
        // Exclude the frame, scrollwork and rose. Count sea coverage in
        // the 64 samples of each logical pixel outside those regions.
        if(x<5||x>=w-5||y<5||y>=h-5||!chart&&(x>=82&&x<158&&y>=98&&y<111||x>156&&y<45))continue;
        let water=0;
        for(let v=0;v<8;v++)for(let u=0;u<8;u++){
            const color=art.pixel(x*8+u,y*8+v);
            assert.equal(color&255,k===255?0:255);
            const r=color>>>24,g=(color>>>16)&255,b=(color>>>8)&255;
            if(b>r+28&&b>g+8)water++;
        }
        if(k===255)continue;
        const wet=k>=75&&k<=87;
        if(wet?water===0:water===64)assert.fail(key+' lost a shoreline cell at '+x+','+y);
        if(wet!==(water>32))shifted++;
        count++;
    }
    assert(shifted/count<(chart&&!n ? .006 : .002),key+' geography mismatch');
    console.log(key,count,'locations,',shifted,'changed majorities');
}
for(const [id,count] of [[178,1],[650,2],[765,12]]){
    const variants=new Set();
    for(let n=0;n<count;n++){
        const key=id+'_'+n,src=decodeFrame(flex(scene,id),n),art=image(key);
        const sum=fingerprint(src.data).toString(16);
        assert.equal(entries.get(key),[id,n,src.left,src.above,sum,'1 2 rgb solid'].join(' '));
        assert.deepEqual([art.w,art.h],[src.w*8,src.h*8]);
        const rgb=read('color/'+key+'.png');
        variants.add(fingerprint(rgb));
        if(id===765&&n%4)assert(rgb.equals(read('color/765_'+(n-n%4)+'.png')));
    }
    assert.equal(variants.size,id===765?3:count);
}
console.log('Cloth chart, two minimaps, pocket map, sextants and orrery poses passed.');

