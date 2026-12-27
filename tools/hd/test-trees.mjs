// SPDX-License-Identifier: GPL-2.0-or-later
// Check the built Black Gate files, including the fallback used by Exult
// when a full-color companion is missing or an effect remaps a sample.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {inflateSync} from 'node:zlib';

const pack = process.argv[2] ?? '.hd-work/Trinsic/pack';
const read = name => readFileSync(join(pack,name));
const manifest = read('frames.txt').toString().split(/\r?\n/);
const w=67*8, h=66*8;

// build.mjs writes 8-bit, unfiltered rows in a single IDAT.
function rows(name,channels) {
    const file=read(name);
    assert.equal(file.readUInt32BE(16),w);
    assert.equal(file.readUInt32BE(20),h);
    assert.equal(file[24],8);
    assert.equal(file[25],channels===1 ? 3 : 6);
    let pos=8;
    while(pos<file.length) {
        const size=file.readUInt32BE(pos);
        if(file.toString('ascii',pos+4,pos+8)==='IDAT') {
            const data=inflateSync(file.subarray(pos+8,pos+8+size));
            const stride=w*channels+1;
            assert.equal(data.length,stride*h);
            for(let y=0;y<h;y++) assert.equal(data[y*stride],0);
            return (x,y)=>data.subarray(y*stride+1+x*channels,y*stride+1+(x+1)*channels);
        }
        pos+=12+size;
    }
    assert.fail('Missing image data for '+name);
}

for(const n of [0,1]) {
    const id='453_'+n+'.png';
    const record=manifest.find(line=>line.startsWith('453 '+n+' '));
    assert.ok(record);
    assert.match(record,/^453 [01] 63 63 [a-f0-9]+ 1 2 rgb$/);
    const color=rows('color/'+id,4),index=rows(id,1);
    let gaps=0,ink=0;
    const bark=new Set();
    for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
        const [c]=index(x,y);
        const [r,g,b,a]=color(x,y);
        assert.equal(a,c===255 ? 0 : 255);
        if(!a) {
            if(x>120 && x<352 && y>120 && y<310) gaps++;
            continue;
        }
        // Index 15 is white in Black Gate. All autumn highlights are warm.
        if(c===15 || Math.min(r,g,b)>205) assert.fail('White fleck in '+id+' at '+x+', '+y);
        if(y>=420 && x>=400 && x<=484 && y<=470) bark.add((r<<16)|(g<<8)|b);
        ink++;
    }
    assert.ok(ink>0.4*w*h && ink<0.65*w*h,'Unexpected tree coverage');
    assert.ok(gaps>0,'Missing openings through the leaves');
    assert.ok(bark.size>100,'Missing bark shading');
    assert.equal(color(480,480)[3],255,'Disconnected trunk base');
    assert.equal(color(412,412)[3],255,'Missing fork');
    assert.equal(color(334,470)[3],0,'Expected grass beside the trunk');
    console.log(id+' passed with '+ink+' covered samples and no white flecks');
}
