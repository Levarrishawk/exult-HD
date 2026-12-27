// SPDX-License-Identifier: GPL-2.0-or-later
// node tools/hd/test-controls.mjs PACK_DIRECTORY GAME_DIRECTORY
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {inflateSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {decodeFrame,flex,layout,fingerprint} from './pack-io.mjs';
import {image,read} from './pack-test-utils.mjs';

const root=process.argv[3];
assert(root,'Supply the local Black Gate game directory');
const archive=name=>readFileSync(join(root,'STATIC',name));
const pointers=archive('POINTERS.SHP'),gumps=archive('GUMPS.VGA');
const bar=readFileSync(new URL('../../data/shortcutbar.vga',import.meta.url));
const other=new Map([[7,'savegump'],[8,'sav_downdown'],[9,'sav_down'],[10,'sav_up'],[11,'sav_upup'],
    [12,'sav_slider'],[13,'sav_selected'],[14,'hp_bar'],[24,'scroll_left'],[25,'scroll_right'],
    [27,'checkmark_background'],[28,'fs_badges']]);
const [header,,...rows]=read('controls.txt').toString().trim().split(/\r?\n/);
assert.equal(header,'exult-bg-controls-4x-v1');
const seen=new Set(),expected=new Set();
function include(kind,id,s){
    for(let i=0;i<layout(s).count;i++)expected.add(kind+id+'_'+i);
}
include('pointer',0,pointers);
assert(decodeFrame(pointers,48).pixels.every(k=>k===255));
expected.delete('pointer0_48');
for(const id of [3,4,5,6,14,15,16,17,18,19,20,21,29,30,31,48,52,56,69,70,71])
    include([3,14,69].includes(id)?'panel':'ctrl',id,flex(gumps,id));
for(const [id,name] of other){
    const src=readFileSync(new URL('../../data/'+name+'.shp',import.meta.url));
    other.set(id,src);
    include(id===7?'browser':id===14||id===28?'badge':'exui',id,src);
}
for(const id of [0,1,3,4,5,6,7,8,9,10])include('shortcut',id,flex(bar,id));
for(const row of rows){
    const [kind,i,f,l,t,hash]=row.split(' '),id=+i,n=+f,key=kind+i+'_'+n;
    assert(expected.has(key)&&!seen.has(key),key);
    seen.add(key);
    const src=kind==='pointer'?pointers:kind==='shortcut'?flex(bar,id):
        kind==='panel'||kind==='ctrl'?flex(gumps,id):other.get(id);
    const {w,h,left,above,data}=decodeFrame(src,n,354),art=image(key);
    assert.deepEqual([+l,+t,hash],[left,above,fingerprint(data).toString(16)],key);
    assert.deepEqual([art.w,art.h],[8*w,8*h],key);
    const png=read(key+'.png'),offset=png.indexOf('IDAT',33);
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20),png[25]],[art.w,art.h,3]);
    const ix=inflateSync(png.subarray(offset+4,offset+4+png.readUInt32BE(offset-4)));
    assert.equal(ix.length,(art.w+1)*art.h);
    let coverage=0,red=0,green=0,forward=0;
    const theta=(n%8)*Math.PI/4;
    for(let y=0;y<art.h;y++){
        const row0=(art.w+1)*y;
        assert.equal(ix[row0],0);
        for(let x=0;x<art.w;x++){
            const p=art.pixel(x,y),alpha=p&255;
            if(alpha!==(ix[row0+1+x]===255?0:255))assert.fail(key+' opacity at '+x+','+y);
            if(!alpha)continue;
            coverage++;
            if(kind!=='pointer')continue;
            const r=p>>>24,g=p>>>16&255;
            red+=r>g+55;
            green+=g>r+55;
            forward+=(x-left*8-3.5)*Math.sin(theta)-(y-above*8-3.5)*Math.cos(theta);
        }
    }
    assert(coverage>0,key);
    if(kind!=='pointer')continue;
    const center=art.pixel(left*8+4,above*8+4);
    if(n===2){
        for(let x=35;x<53;x++)for(let y=35;y<53;y++)assert.equal(art.pixel(x,y)&255,0,'open crosshair');
        assert(green>300);
    }
    if(n===0||n===1||n>=8&&n<48)assert.equal(center&255,255,key+' hotspot');
    if(n>=8&&n<48){
        assert(forward < -coverage*8,key+' arrow orientation');
        assert(n<32?green>red*3:red>green*3,key+' movement or combat color');
    }
}
assert.deepEqual(seen,expected);
assert.equal(seen.size,130);
for(const [kind,id] of [['ctrl',4],['ctrl',5],['ctrl',6],['ctrl',16],['ctrl',17],['ctrl',29],['ctrl',30],
    ['ctrl',31],['ctrl',56],['ctrl',70],['ctrl',71],['shortcut',5],['exui',8],['exui',9],['exui',10],['exui',11]]){
    assert(!read('color/'+kind+id+'_0.png').equals(read('color/'+kind+id+'_1.png')),kind+id+' states');
}
console.log('Controls passed. 49 game pointers, 81 interface frames, all archive origins, transparency, arrow directions and the open reticle.');
