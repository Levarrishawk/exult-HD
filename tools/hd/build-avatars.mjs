// SPDX-License-Identifier: GPL-2.0-or-later
// node tools/hd/build-avatars.mjs SI_DIRECTORY SI_PACK BG_PACK OUTPUT_DIRECTORY [--check]
// Resolve the six clothed Avatar imports by SI archive number. Never bake a
// transient high BG shape number into the pack. All PNGs remain local.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {inflateSync} from 'node:zlib';
import {decodeFrame,flex,layout,fingerprint} from './pack-io.mjs';
import {decodeCompanion} from './test-image-utils.mjs';
const [game,si,bg,dest,flag]=process.argv.slice(2);
assert(game&&si&&bg&&dest&&(!flag||flag==='--check'),'Expected SI game, SI pack, BG pack and output directory');
const check=flag==='--check';
// The imported blond bodies use the two BG defaults at runtime. Their
// registrations still match SI, but Alpha 1 repainted 52 poses in BG.
const reviewed=new Map();
if(check && existsSync(join(bg,'alpha1.txt'))){
    const csv=join(import.meta.dirname,'../../.hd-work/bg-alpha1-review/verified.csv');
    for(const row of read(csv,'utf8').trim().split(/\r?\n/)){
        const [file,,changedAlpha,ix,rgb]=row.split(',');
        if(!/^(721|989)_\d+\.png$/.test(file))continue;
        assert.equal(changedAlpha,'0',file);
        reviewed.set(file,[ix,rgb]);
    }
    assert.equal(reviewed.size,52);
}
let revised=0;
const shapes=read(join(game,'STATIC','SHAPES.VGA'));
function manifest(root,game){
    const [header,,...lines]=read(join(root,'frames.txt'),'utf8').trim().split(/\r?\n/);
    assert.equal(header,'exult-'+game+'-indexed-4x-v1');
    return new Map(lines.map(line=>{const f=line.split(' ');return [f[0]+'_'+f[1],f.slice(2)];}));
}
const source=manifest(si,'si'),target=manifest(bg,'bg');
const rows=['exult-bg-avatars-4x-v1','# SI shape frame left above fnv1a'];
const output=new Map();
for(let id=1024;id<=1029;id++){
    const shape=flex(shapes,id),alias=id===1028?721:id===1029?989:null;
    assert.equal(layout(shape).count,32);
    for(let n=0;n<32;n++){
        const {w,h,left,above,pixels,data}=decodeFrame(shape,n);
        const hash=fingerprint(data).toString(16),key=id+'_'+n;
        assert(pixels.some(x=>x!==255)&&pixels.every(x=>x===255||x<224),key);
        const fields=[String(left),String(above),hash,'1','2','rgb'];
        assert.deepEqual(source.get(key),fields,key);
        const png=read(join(si,key+'.png')),color=read(join(si,'color',key+'.png'));
        const art=decodeCompanion(color,key);
        assert.deepEqual([art.w,art.h,png.readUInt32BE(16),png.readUInt32BE(20),png[25]],[w*8,h*8,w*8,h*8,3],key);
        const off=png.indexOf('IDAT',33);
        const ix=inflateSync(png.subarray(off+4,off+4+png.readUInt32BE(off-4)));
        assert.equal(ix.length,art.h*(art.w+1));
        let count=0;
        for(let y=0;y<art.h;y++){
            const row=(art.w+1)*y;
            assert.equal(ix[row],0);
            for(let x=0;x<art.w;x++){
                const alpha=art.pixel(x,y)&255;
                if(alpha!==(ix[row+1+x]===255?0:255))assert.fail('mask mismatch '+key);
                if(alpha)++count;
            }
        }
        assert(count>0,key);
        if(alias){
            const ref=alias+'_'+n;
            assert.deepEqual(target.get(ref),fields,ref);
            const body=read(join(bg,ref+'.png')),paint=read(join(bg,'color',ref+'.png'));
            const hashes=reviewed.get(ref+'.png');
            if(hashes){
                assert.deepEqual([body,paint].map(b=>createHash('sha256').update(b).digest('hex')),hashes,ref);
                const other=decodeCompanion(paint,ref);
                assert.deepEqual([other.w,other.h],[art.w,art.h],ref);
                for(let y=0;y<art.h;y++)for(let x=0;x<art.w;x++)
                    assert.equal(other.pixel(x,y)&255,art.pixel(x,y)&255,ref+' coverage');
                ++revised;
            }else{
                assert(body.equals(png),ref);
                assert(paint.equals(color),ref);
            }
        }else{
            output.set('avatar'+key+'.png',png);
            output.set('color/avatar'+key+'.png',color);
        }
        rows.push([id,n,left,above,hash].join(' '));
    }
}
output.set('avatars.txt',Buffer.from(rows.join('\n')+'\n'));
if(!check)mkdirSync(join(dest,'color'),{recursive:true});
for(const [name,data] of output){
    const path=join(dest,name);
    if(!check)writeFileSync(path,data);
    assert(read(path).equals(data),path);
}
assert.equal(revised,reviewed.size);
console.log((check?'Verified':'Built')+' 192 poses for six imported Avatars, including '+(64-revised)+' exact matches and '+revised+' reviewed BG poses.');

