// SPDX-License-Identifier: GPL-2.0-or-later
// Inspect both companion images. The fallback byte determines which
// samples are resolved through Exult's live palette.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {artifacts,artifactColors} from './artifacts.mjs';
import {components,entries,image,read} from './pack-test-utils.mjs';

const rows=[...entries.values()].filter(r=>artifacts.has(parseInt(r,10))||r.startsWith('839 '));
assert.equal(rows.length,223);
assert(!entries.has('577_6'),'Empty pedestal marker');
assert.equal(createHash('sha256').update(rows.sort().join('\n')).digest('hex'),
    'e502e1759dc85a9cacbf00b66d165d87f6f98d8ea98b802f2cdb40a4aa290e03');
for(const row of rows){
    const fields=row.split(' '),id=Number(fields[0]),n=Number(fields[1]);
    const key=id+'_'+n,art=image(key),{w,h,pixel}=art;
    const png=read(key+'.png'),k=png.indexOf('IDAT',33);
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20),png[25]],[w,h,3],key);
    const data=inflateSync(png.subarray(k+4,k+4+png.readUInt32BE(k-4)));
    assert.equal(data.length,(w+1)*h);
    const live=new Set(),sides=new Set();
    let count=0,covered=0,amber=0;
    for(let y=0;y<h;y++){
        assert.equal(data[y*(w+1)],0);
        for(let x=0;x<w;x++){
            const c=data[y*(w+1)+x+1],color=pixel(x,y);
            if((color&255)!==(c===255?0:255))assert.fail(key+' opacity');
            if(c===255)continue;
            covered++;
            if((color>>>24)>164&&((color>>>8)&255)<115)amber++;
            if(c<224)continue;
            live.add(c);
            if(c>=240)assert(artifactColors.has(id)||id===759||id===955,key+' transform');
            count++;
            if(x<12)sides.add('left');
            if(y<12)sides.add('top');
            if(x>=w-12)sides.add('right');
            if(y>=h-12)sides.add('bottom');
        }
    }
    assert(covered>32,key+' empty');
    const cycle=Math.max(...live)>=240?'cycle-all':count?'cycle':undefined;
    assert.equal(fields[9],cycle,key);
    if(id===839){
        assert.equal(components(art).length,1);
        assert(amber>150,key+' sand');
        assert.deepEqual([...live].sort(),n?[224,225,226,227,228,229,230,231]:[]);
        if(n){
            assert.equal(sides.size,4,'Incomplete enchanted outline');
            assert(count>1000&&count<covered*0.21,'Hourglass shimmer coverage');
        }
    }
    if(id===707){
        assert.deepEqual([...live],[228]);
        assert.equal(components(art).length,n===1?2:1,key+' hand gap');
        if(n===1)assert.equal(pixel(184,184)&255,0);
    }
    if(id===747)assert.equal(components(art).length,1,key+' broken ironwork');
    if(id===842&&n===6)assert(covered>w*h*0.09&&covered<w*h*0.42,'Silk threads');
}
for(const [id,count] of [[707,5],[877,8],[330,8],[981,3],[968,3],[754,6],[767,32]]){
    const distinct=new Set(Array.from({length:count},(_,n)=>read('color/'+id+'_'+n+'.png').toString('base64')));
    assert.equal(distinct.size,count,'Lost states for '+id);
}
console.log('Verified 223 artifact frames, including the eight-color hourglass rim, hand gap and original anchors.');
