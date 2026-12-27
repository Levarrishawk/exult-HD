// SPDX-License-Identifier: GPL-2.0-or-later
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {image,components,read} from './pack-test-utils.mjs';
import {checkSprite,features} from './civilian-test-utils.mjs';
import {destard} from './destard.mjs';
import {fellowship} from './fellowship.mjs';

const cast=new Map([[128,463],[138,458],[244,460],[252,473],[253,462],[254,375]]);
assert.deepEqual(destard,cast);
assert.equal(fellowship.get(202),451,'Ian keeps his Fellowship appearance');
const rows=read('npcs.txt').toString().trim().split(/\r?\n/).slice(2);
const records=new Map(rows.map(r=>[r.split(' ').slice(0,3).join('_'),r.slice(r.indexOf(' ')+1)]));
assert.equal(records.size,rows.length);
assert.equal(rows.filter(r=>cast.has(Number(r.split(' ')[0]))).length,152);
const peers=new Map([[463,126],[458,135],[460,10],[473,184],[462,7]]);

function crown(pic,id,n){
    if(id!==473)return features(pic,id,n);
    // Kallibrus drops his head by one original pixel during his first step.
    const y=n===17?114:106,result=[];
    for(let j=-9;j<=9;j++)for(let i=-9;i<=9;i++){
        const ink=pic.pixel(110+i,y+j);
        assert.equal(ink&255,255,'Kallibrus face '+n);
        result.push(ink);
    }
    assert(new Set(result).size>40);
    return result;
}

function unicorn(key,n,pic){
    const {w,h,pixel}=pic;
    const png=read(key+'.png'),i=png.indexOf('IDAT',33);
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20),png[25]],[w,h,3]);
    const plane=inflateSync(png.subarray(i+4,i+4+png.readUInt32BE(i-4)));
    assert.equal(plane.length,(w+1)*h);
    const live=new Set();
    let blue=0;
    for(let y=0;y<h;y++){
        assert.equal(plane[y*(w+1)],0);
        for(let x=0;x<w;x++){
            const index=plane[y*(w+1)+x+1];
            if((pixel(x,y)&255)!==(index===255?0:255))assert.fail(key+' coverage');
            if(index>=224&&index!==255)live.add(index);
            if(index===228)blue++;
        }
    }
    assert.deepEqual(live,new Set(n>=23&&n<=25?[224,228]:[228]),key+' live palette');
    assert(blue>600,key+' missing horn');
    // Each of these original poses has a single isolated pixel. In
    // frame 7 this is the animated blue glint beside the raised hoof.
    const parts=components(pic);
    assert.equal(parts.length,[1,2,7,24].includes(n)?2:1,key+' stray mark');
    if(parts.length===2)assert(parts[1]<=64,key+' enlarged fleck');
    if(n===12||n===28)for(const dir of ['','color/']){
        const first='npc254_375_'+(n-9);
        assert(read(dir+key+'.png').equals(read(dir+first+'.png')),key+' repeated pose');
    }
}

let drawn=0,unused=0,aligned=0;
const faces=new Set(),registration=[];
for(const [npc,id] of cast){
    const prefix=npc+'_'+id+'_';
    const front=id===375?null:crown(image('npc'+prefix+16),id,16);
    const back=id===375||id===473?null:crown(image('npc'+prefix+0),id,0);
    if(front)faces.add(front.join());
    for(let n=0;n<32;n++){
        const p=n%16,key='npc'+prefix+n,row=records.get(prefix+n);
        if(p>13||(id===473&&p>=7&&p<=10)||(id===375&&(p>=4&&p<=6||p===10))){
            assert(!row,key+' unused slot');
            unused++;
            continue;
        }
        const pic=image(key);
        if(id===375){
            registration.push(row);
            assert(row.endsWith(' 1 2 rgb solid cycle'),key);
            unicorn(key,n,pic);
        }else{
            const other=peers.get(id)+'_'+id+'_'+n;
            assert.equal(row,records.get(other),key+' registration');
            assert(row.endsWith(id===463?' 1 2 rgb spirit':' 1 2 rgb'),key);
            assert(!read('color/'+key+'.png').equals(read('color/npc'+other+'.png')),key+' reused');
            checkSprite(pic,key);
            if(id===473?n>=16&&n<=22:p<11){
                assert.deepEqual(crown(pic,id,n),n<16?back:front,key+' head alignment');
                aligned++;
            }
        }
        drawn++;
    }
}
// Independently pin shape 375 to its original crop, pose order,
// fingerprint and rendering mode independently of the new colors.
assert.equal(createHash('sha256').update(registration.join('\n')).digest('hex'),
    'b71b6a6094fd3300af225fa5aed3e1ccac7cf01c783f4cfd6466521de7fbc515');
assert.deepEqual([drawn,unused,aligned,faces.size],[152,40,95,5]);
console.log('Checked 152 new frames, 40 empty slots, 95 head positions and 20 cycling horn poses.');
