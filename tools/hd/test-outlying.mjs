// SPDX-License-Identifier: GPL-2.0-or-later
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {outlying} from './outlying.mjs';
import {entries,image,read,components} from './pack-test-utils.mjs';
import {checkSprite,features} from './civilian-test-utils.mjs';

const cast=new Map([[15,459],[48,454],[191,451],[107,380],[151,382]]);
assert.deepEqual(outlying,cast);
const rows=read('npcs.txt').toString().trim().split(/\r?\n/).slice(2)
    .filter(row=>cast.has(Number(row.split(' ')[0])));
const records=new Map(rows.map(row=>[row.split(' ').slice(0,3).join('_'),row.slice(row.indexOf(' ')+1)]));
assert.equal(records.size,rows.length);
const sparks=new Map([[8,7],[9,5],[23,6],[24,6],[25,2]]);

function creature(pic,key,n,peer){
    const {w,h,pixel}=pic,slots=new Set();
    const png=read(key+'.png'),i=png.indexOf('IDAT',33);
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20),png[25]],[w,h,3]);
    const plane=inflateSync(png.subarray(i+4,i+4+png.readUInt32BE(i-4)));
    assert.equal(plane.length,(w+1)*h);
    if(peer)assert.deepEqual([w,h],[peer.w,peer.h],key);
    for(let y=0;y<h;y++){
        assert.equal(plane[y*(w+1)],0);
        for(let x=0;x<w;x++){
            const t=plane[y*(w+1)+1+x],a=pixel(x,y)&255;
            if(a!==(t===255?0:255))assert.fail(key+' coverage mismatch');
            if(peer&&a!==(peer.pixel(x,y)&255))assert.fail(key+' changed silhouette');
            if(t>=224&&t!==255)slots.add(t);
        }
    }
    const aura=!peer&&n%16===9;
    assert.deepEqual(slots,new Set(aura?[228,231]:[]),key+' cycling aura');
    assert.equal(components(pic).length,1+(peer?0:(sparks.get(n)??0)),key+' detached details');
    if(peer&&n>=16&&n<=22){
        // The source crops shift horizontally as Iskander reaches.
        const cx=80+8*[0,1,-1,-1,2,6,-1][n-16];
        let iris=0;
        for(let x=cx-10;x<=cx+10;x++)for(let y=128;y<=148;y++){
            const p=pixel(x,y),g=p>>>16&255;
            if((p>>>24)>g+30&&(p>>>8&255)>g+35&&(p&255))iris++;
        }
        assert(iris>10,key+' missing violet iris');
    }
}

let count=0,unused=0,aligned=0;
const heads=new Set(),fairy=[];
for(const [npc,id] of cast){
    const prefix=npc+'_'+id+'_';
    const poses=id===380?[0,1,2,3,4,5,6,12,13]:
        id===382?[0,1,2,3,7,8,9,11,12,13]:[0,1,2,3,7,8,9,10,11,12,13];
    for(let n=0;n<32;n++){
        const row=records.get(prefix+n),key='npc'+prefix+n,base=id+'_'+n,p=n%16;
        if(!poses.includes(p)){
            assert(!row,key+' unused');
            unused++;
            continue;
        }
        assert(row?.endsWith(id===382&&p===9?' 1 2 rgb solid cycle':' 1 2 rgb'),key+' mode');
        const pic=image(key);
        if(id===382){
            fairy.push(row);
            creature(pic,key,n);
            if(p===12)for(const dir of ['','color/'])
                assert(read(dir+key+'.png').equals(read(dir+'npc'+prefix+(n-1)+'.png')),key+' repeated pose');
        }else{
            assert.equal(row,entries.get(base),key+' registration');
            assert(!read('color/'+key+'.png').equals(read('color/'+base+'.png')),key+' unchanged');
            if(id===380)creature(pic,key,n,image(base));
            else{
                checkSprite(pic,key);
                if(p<=10){
                    const sample=features(pic,id,n);
                    assert.deepEqual(sample,features(image('npc'+prefix+(n-p)),id,n-p),key+' moving face');
                    if(n===16)heads.add(sample.join());
                    aligned++;
                }
            }
        }
        count++;
    }
}
// Independently pin shape 382 to its original frame order,
// registration and mode independently of the painted samples.
assert.equal(createHash('sha256').update(fairy.join('\n')).digest('hex'),
    '7f87ddca56426b8276fc9dc13d7bb57166ed612ea1d7da52d61bc6fe769b71ce');
assert.deepEqual([count,rows.length,unused,aligned,heads.size],[104,104,56,48,3]);
console.log('Checked 104 island poses, 48 upright faces, 18 cyclops silhouettes, five sparkle poses and two auras.');
