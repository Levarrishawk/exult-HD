// SPDX-License-Identifier: GPL-2.0-or-later
// Check the actual sheet selection used by the flat terrain renderer.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {inflateSync} from 'node:zlib';
import {roadTiles} from './terrain.mjs';
import {pavingFrames} from './paving.mjs';

const pack=process.argv[2]??'.hd-work/Trinsic/pack';
const read=f=>readFileSync(join(pack,f));
const rows=read('frames.txt').toString().trim().split(/\r?\n/).slice(2);
const tints=new Map(read('tints.txt').toString().trim().split(/\r?\n/).map(s=>{
    const [n,rgb]=s.split(' ');
    return [+n,parseInt(rgb,16)];
}));
const sheets=new Map(),width=32*roadTiles;
for(const [id,frames] of pavingFrames)for(const n of frames){
    const key=id+'_'+n;
    const records=rows.filter(s=>s.startsWith(id+' '+n+' '));
    assert.equal(records.length,1,key);
    assert(records[0].endsWith(' '+roadTiles+' 1 tint'));
    const b=read(key+'.png'),i=b.indexOf('IDAT'),p=b.indexOf('PLTE')+4;
    assert.equal(b.readUInt32BE(16),width);
    assert.equal(b.readUInt32BE(20),width);
    assert.equal(b[25],3);
    const data=inflateSync(b.subarray(i+4,i+4+b.readUInt32BE(i-4)));
    assert.equal(data.length,(width+1)*width);
    for(let y=0;y<width;y++)assert.equal(data[y*(width+1)],0);
    for(const c of new Set(data)){
        if(!c)continue;
        assert((c>=118&&c<=133)||(c>=148&&c<=175)||(c>=177&&c<=196)
            ||(c>=208&&c<=223),key+' unexpected ink '+c);
        if(tints.has(c))assert.equal(b.readUIntBE(p+c*3,3),tints.get(c));
    }
    const at=(x,y)=>data[(y%width)*(width+1)+1+x%width];
    assert(!data.some((v,j)=>j%(width+1)!==0&&!v));
    sheets.set(key,at);
}
assert.equal(sheets.size,17);
const grass=c=>c>=166&&c<=175;
const dark=c=>(c>=127&&c<=133)||(c>=148&&c<=159)||(c>=208&&c<=210)||grass(c);
for(let y=0;y<width;y+=32)for(let x=0;x<width;x+=32){
    const stone=n=>sheets.get('1_'+n);
    for(let i=0;i<32;i++){
        // Changing the plain slab variant cannot add a grid seam.
        for(const [a,b] of [[0,i],[i,0],[31,i],[i,31]])
            assert.equal(stone(0)(x+a,y+b),stone(1)(x+a,y+b));
        for(const n of [2,3,6])assert(dark(stone(n)(x+i,y+30)));
        for(const n of [4,5,6])assert(dark(stone(n)(x+30,y+i)));
        for(const n of [7,10])assert(dark(stone(n)(x+i,y+i)));
        for(const n of [8,9])assert(dark(stone(n)(x+i,y+31-i)));
    }
    // Each casting has seven open slots across its two halves. Check
    // every possible starting position, including the 15 -> 0 wrap.
    for(const start of [22,24]){
        const sample=(a,b)=>sheets.get('24_'+(start+(a>=32?1:0)))(
            x+(start===22?a:b),y+(start===22?b:a));
        for(let k=0;k<7;k++)for(let j=9;j<23;j++){
            assert(sample(11+k*7,j)>=132 && sample(11+k*7,j)<=133);
            const bar=sample(14+k*7,j);
            assert(bar!==132&&bar!==133);
        }
    }
    const upper=sheets.get('24_31'),lower=sheets.get('24_30');
    let crossings=0;
    for(let u=0;u<32;u++){
        if(grass(upper(x+u,y+31))&&grass(lower(x+u,y+32)))crossings++;
        assert(!grass(lower(x+u,y+60)));
    }
    assert(crossings>2,'Disconnected tuft at '+x+','+y);
}
console.log('Paving sheets, slab joints, drain slots and cracked curb joins passed');
