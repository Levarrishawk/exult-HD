// SPDX-License-Identifier: GPL-2.0-or-later
// Run against a built Black Gate pack. No game files needed.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {entries,read,image} from './pack-test-utils.mjs';
import {caveFloors,caveGround,caveSpan} from './cave-floors.mjs';
import {cavernFrames,cavernWall} from './cave-walls.mjs';

const registration=[];
const size=32*caveSpan;
// The native ramps keep the engine's transparency tables in the same
// color family. In particular, a tinted wood slot would turn orange.
const gray=i=>i>=118&&i<=133;
const earth=i=>i>=137&&i<=147;
assert.equal(size,512);
// Neighboring 8x8 tiles have different values, but use the same
// material at the seam. The source variation fades to zero there.
for(const [a,b,valid] of [[120,129,gray],[141,146,earth]]){
    const brush=ink=>caveGround({pixels:Buffer.alloc(64,ink)});
    const first=brush(a),second=brush(b),patches=new Set();
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
        const ink=first(x,y);
        if(!valid(ink)||ink!==first(x+size,y+size))assert.fail('ground wrap');
        if(!(x%32&&y%32&&(31-x%32)&&(31-y%32)))assert.equal(ink,second(x,y),'tile edge');
        if(!(x%32||y%32))patches.add(Array.from({length:32},(_,i)=>first(x+i,y+i)).join());
    }
    assert.equal(patches.size,256);
}
let tiles=0,mixed=0;
for(const [id,frames] of caveFloors)for(const n of frames){
    const key=id+'_'+n,row=entries.get(key);
    assert(row?.endsWith(' 16'),key);
    registration.push(row);
    const png=read(key+'.png'),p=png.indexOf('IDAT',33);
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20),png[25]],[size,size,3]);
    const plane=inflateSync(png.subarray(p+4,p+4+png.readUInt32BE(p-4)));
    assert.equal(plane.length,(size+1)*size);
    const hist=new Uint32Array(256);
    for(let y=0;y<size;y++){
        const start=y*(size+1);
        assert.equal(plane[start],0);
        for(let x=1;x<=size;x++)hist[plane[start+x]]++;
    }
    let gravel=0,clay=0,colors=0;
    for(let i=0;i<256;i++)if(hist[i]){
        if(gray(i))gravel+=hist[i];
        else if(earth(i))clay+=hist[i];
        else assert.fail(key+' outside ground ramps');
        colors++;
    }
    if(id===63)assert.equal(clay,0,key);
    if(id===51&&n<16)assert.equal(gravel,0,key);
    if(gravel&&clay)mixed++;
    assert(colors>=11,key+' low contrast');
    tiles++;
}
assert.equal(tiles,303);
assert(mixed>100);

// Black sections occlude the edges of the playable floor, even at the
// mouths of caves. Check mask coverage independently of the rock shader.
const test=Buffer.alloc(8*8,124),palette=Buffer.alloc(768,128);
for(let i=0;i<8;i++){test[i*8]=255;test[i*8+1]=255;test[i*8+2]=0}
const paint=cavernWall({pixels:test,w:8,h:8,left:8,above:8},390,0,57,palette);
for(let j=0;j<64;j++)for(let i=0;i<64;i++){
    const t=test[(j>>3)*8+(i>>3)];
    const ink=paint(i,j,t);
    if(t===255)assert.equal(ink,-1);
    else if(t===0)assert.equal(ink,0);
    else assert(ink>0);
}
let walls=0;
for(const [id,frames] of cavernFrames)for(const n of frames){
    const key=id+'_'+n,row=entries.get(key);
    assert(row?.endsWith(' 1 2 rgb solid'),key);
    registration.push(row);
    const pic=image(key);
    const {w,h,pixel}=pic,colors=new Set();
    let dark=0,bright=0;
    for(let y=0;y<h;y+=3)for(let x=0;x<w;x+=3){
        const ink=pixel(x,y);
        if((ink&255)===0||ink===255)continue;
        if(colors.size<1000)colors.add(ink);
        if(ink>>>24>170)bright++;
        if(ink>>>24<100)dark++;
    }
    assert(colors.size>64,key+' flat material');
    if(id===404||id===939&&n===4)assert(bright>dark,'honeycomb');
    if(id===939&&n===1)assert(dark>bright,'earth');
    walls++;
}
assert.equal(walls,137);
// Only the original frame identities, checksums, anchors and draw modes.
assert.equal(createHash('sha256').update(registration.join('\n')).digest('hex'),
    'ecfde3e163ef8dfa612d3232b45d0357bf6a3e183f2f3ab6be54d335d95e5e8d');
console.log('Checked',tiles,'ground frames including',mixed,'transitions, 256 placements per frame and',walls,'cave and entrance frames.');
