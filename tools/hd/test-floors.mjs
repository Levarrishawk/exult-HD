// SPDX-License-Identifier: GPL-2.0-or-later
// Run after build.mjs. Use synthetic tiles to exercise joins and read the
// actual PNG samples to catch collisions in the shared world tint table.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {inflateSync} from 'node:zlib';
import {floorFrames,floorBrush,floorTiles,floorTints,raisedFloors} from './floors.mjs';
import {coastTints} from './coast.mjs';
import {pavingFrames} from './paving.mjs';
import {miscFrames} from './misc.mjs';

const pack=process.argv[2] ?? '.hd-work/Trinsic/pack';
const read=f=>readFileSync(join(pack,f));
const lines=f=>read(f).toString().trimEnd().split(/\r?\n/);
const entries=new Map(lines('frames.txt').slice(2).map(s=>{
    const [id,n,...fields]=s.split(' ');
    return [id+'_'+n,fields];
}));
const tables=lines('tints.txt').map(row=>row.split(' '));
const ramps=new Map(tables.map(([i,c])=>[+i,parseInt(c,16)]));
assert.equal(ramps.size,tables.length);
for(const [i,c] of [...floorTints,...coastTints]) {
    assert.equal(ramps.get(i),c);
    assert(i<224 && c>0 && !(floorTints.has(i) && coastTints.has(i)));
}
for(const id of [17,21]) {
    const flat=c=>({w:8,h:8,pixels:Buffer.alloc(64,c)});
    const a=floorBrush(flat(id===17?142:153),id,0,456);
    const b=floorBrush(flat(id===17?146:159),id,31,789);
    const size=floorTiles(id)*32;
    const variants=new Set();
    for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
        const v=a(x,y);
        assert.equal(v,a(x+size,y+size));
        if([0,31].includes(x%32) || [0,31].includes(y%32)) assert.equal(v,b(x,y));
        if(!(x%32 || y%32)) variants.add(Array.from({length:32},(_,k)=>a(x+k,y+k)).join());
    }
    assert(variants.size>220,'Insufficient variation between floor tiles');
}

// The builder emits a single unfiltered IDAT with one byte per index or
// four bytes per RGBA sample.
function image(file,channels) {
    const png=read(file), w=png.readUInt32BE(16), h=png.readUInt32BE(20);
    const p=png.indexOf('IDAT'), row=1+w*channels;
    assert.equal(png[25],channels===1?3:6);
    const data=inflateSync(png.subarray(p+4,p+4+png.readUInt32BE(p-4)));
    assert.equal(data.length,row*h);
    for(let y=0;y<h;y++) assert.equal(data[y*row],0);
    return {w,h,data,row};
}

let tinted=0,raised=0;
const textilesAndFloors=new Map(floorFrames);
textilesAndFloors.set(269,[...floorFrames.get(269),...miscFrames.get(269)]);
for(const [id,frames] of textilesAndFloors) for(const n of frames) {
    const key=id+'_'+n;
    assert.equal(entries.get(key)?.slice(3).join(' '),floorTiles(id)+' 1 tint',key);
    const {w,h,data,row}=image(key+'.png',1);
    if(id<150) assert(w===h && w===32*floorTiles(id));
    if(id===18 && n>=4 && n<=7) {
        // In the clay gradient a joint is darker than a paver face.
        // Average over the sheet to allow for wear and chipped edges.
        for(const v of [7,23]) {
            let difference=0;
            for(let y=v;y<h;y+=32) for(let x=0;x<w;x+=32) {
                difference+=data[y*row+x+17]-data[y*row+x+1];
            }
            const staggered=v===7 && (n===4 || n===7);
            assert((staggered ? -difference : difference)>2*(w*h/1024),key+' mortar at row '+v);
        }
    }
    const colors=new Set();
    for(let y=0;y<h;y++) for(const c of data.subarray(y*row+1,(y+1)*row)) colors.add(c);
    assert(colors.size>3,key);
    for(const c of colors) assert(floorTints.has(c) || (c===255 && id>=150),key+' unexpected ink '+c);
    ++tinted;
}
for(const [key,fields] of entries) {
    if(fields[5]!=='tint') continue;
    const [id,n]=key.split('_').map(Number);
    // The stone rim of the island cross uses the floor's grey ramp.
    const rim=id===18 && n>=12 && n<=15;
    // Britain's sidewalks deliberately share the slate and marble ramps.
    if(textilesAndFloors.get(id)?.includes(n)||pavingFrames.get(id)?.includes(n)) continue;
    for(const c of new Set(image(key+'.png',1).data))
        assert(!floorTints.has(c)||(rim && c>=154 && c<=161),key+' affected by new ramp '+c);
}
for(const [id,frames] of raisedFloors) for(const n of frames) {
    const key=id+'_'+n, fields=entries.get(key);
    assert.equal(fields?.slice(3).join(' '),'1 2 rgb solid',key);
    const {w,h,data,row}=image('color/'+key+'.png',4);
    const width=id===369||id===370?64:256, height=id===368||id===370?64:256;
    const x0=(+fields[0]+1)*8-width-32, y0=(+fields[1]+1)*8-height-32;
    assert(x0>=0 && y0>=0 && x0+width<=w && y0+height<=h,key);
    for(let y=y0;y<y0+height;y++) for(let x=x0;x<x0+width;x++)
        assert.equal(data[y*row+4*x+4],255,key+' hole in raised floor');
    ++raised;
}
console.log('Floor joins, variation, tint isolation and coverage passed for',tinted,'indexed and',raised,'raised frames');
