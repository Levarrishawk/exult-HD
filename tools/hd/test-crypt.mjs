// SPDX-License-Identifier: GPL-2.0-or-later
// Run against a complete Black Gate pack after build.mjs.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {entries,read,image,components} from './pack-test-utils.mjs';
import {cryptFrames} from './crypt.mjs';

const rows=[];
for(const [id,count] of cryptFrames){
    const variants=new Map();
    for(let n=0;n<count;n++){
        const key=id+'_'+n,row=entries.get(key);
        assert(row?.endsWith('1 2 rgb '+(id===667?'spirit':'solid')),key);
        rows.push(row);
        // Jar 681.3 and 681.6 are identical in SHAPES.VGA.
        const source=row.split(' ')[4];
        const digest=createHash('sha256').update(read('color/'+key+'.png')).digest('hex');
        if(variants.has(source))assert.equal(variants.get(source),digest,key);
        variants.set(source,digest);
        const {w,h,pixel}=image(key);
        const png=read(key+'.png'),start=png.indexOf('IDAT',33);
        assert.equal(png[25],3,key);
        assert.equal(png.readUInt32BE(16),w,key);
        assert.equal(png.readUInt32BE(20),h,key);
        const data=inflateSync(png.subarray(start+4,start+4+png.readUInt32BE(start-4)));
        assert.equal(data.length,(w+1)*h,key);
        let covered=0;
        for(let y=0;y<h;y++){
            const pos=y*(w+1);
            assert.equal(data[pos],0,key);
            for(let x=0;x<w;x++){
                const slot=data[pos+1+x],alpha=pixel(x,y)&255;
                assert.equal(alpha,slot===255?0:255,key);
                assert(slot===255||slot<224,key+' unexpected live palette index');
                if(alpha)covered++;
            }
        }
        assert(covered>400&&covered<w*h,key);
        if(id===667){
            // Sparse silk must leave the background visible, even in
            // stacked webs. Verify that the main span is continuous.
            const areas=components({w,h,pixel});
            assert(covered<w*h*.16&&areas[0]>covered*.98,key);
            for(const [x,y] of n?[[5,0],[28,0],[0,22],[17,26]]:[[0,0],[45,15],[16,45]]){
                let seen=false;
                for(let j=8*y;j<8*y+8;j++)for(let i=8*x;i<8*x+8;i++)seen||=!!(pixel(i,j)&255);
                assert(seen,key+' missing wall anchor');
            }
        }
        if([264,715,787].includes(id)||key==='484_0')assert.equal(components({w,h,pixel}).length,1,key);
        if(id===715&&n>=3)assert.equal(pixel(46,38)&255,0,'ankh opening');
        if(key==='484_0'){
            const holes=components({w,h,pixel:(x,y)=>!(pixel(x,y)&255)});
            assert(holes.filter(a=>a>700).length>=8,'filled grate');
        }
        if(id===756)assert.equal(components({w,h,pixel}).length,5,'caltrops');
    }
    assert.equal(new Set(variants.values()).size,variants.size,'duplicate poses for '+id);
}
// Protect source anchors, checksums and material flags.
assert.equal(rows.length,98);
assert.equal(createHash('sha256').update(rows.join('\n')).digest('hex'),
    'c2a70529d70aa4743e402112bb60987f6bd5a42438e89a4482f1264bc7f894c1');

for(const [id,x0,y0,w,h] of [[734,10,6,150,41],[685,168,150,70,6]]){
    const base=image(id+'_0');
    for(let n=1;n<cryptFrames.get(id);n++){
        const pose=image(id+'_'+n);
        for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++)
            assert.equal(pose.pixel(x,y),base.pixel(x,y),'stationary housing '+id+'.'+n);
    }
}
for(let n=0;n<4;n++){
    const a=image('685_'+n);
    const red=components({...a,pixel:(x,y)=>{
        const c=a.pixel(x,y);
        return (c>>>24)>130&&((c>>>16)&255)<90&&((c>>>8)&255)<100;
    }});
    assert.equal(red.filter(r=>r>900).length,2,'two red counterweights '+n);
}
console.log('Verified 98 dungeon and cemetery frames, transparency, anchors and moving fixtures.');
