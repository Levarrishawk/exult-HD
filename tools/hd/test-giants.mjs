// SPDX-License-Identifier: GPL-2.0-or-later
import assert from 'node:assert/strict';
import {inflateSync} from 'node:zlib';
import {entries,components,image,read} from './pack-test-utils.mjs';
import {giantsFrames} from './giants.mjs';

const troll=[0,1,2,3,4,5,6,11,12,13];
const cyclops=[0,1,2,3,4,5,6,12,13];
const harpy=[0,1,2,3,7,8,9,10,11,12,13];
const poses={
    533:troll,861:[...troll,7,8,9],501:cyclops,380:cyclops,
    1015:[...troll,14],532:harpy,753:harpy
};
const repeats={2:1,3:1,18:17,19:17};
let drawn=0,empty=0,held=0,shared=0;
for(const [id,count] of giantsFrames) {
    const rendered=[];
    for(let n=0;n<count;n++) {
        const key=id+'_'+n,record=entries.get(key);
        if(!poses[id].includes(n%16)) {
            assert.equal(record,undefined,key+' unused pose');
            empty++;
            continue;
        }
        assert(record?.endsWith(' 1 2 rgb'),key+' mode');
        const file=read('color/'+key+'.png');
        const alias=poses[id]===harpy?(repeats[n]??n):id===861&&n===7?4:n;
        if(alias!==n) held++;
        for(const prev of rendered)
            assert.equal(prev.file.equals(file),prev.alias===alias,key+' vs '+prev.n);
        rendered.push({n,alias,file});

        // The two named actor shapes must not change the appearance of
        // a shared pose. The extra gestures are unique to the named trolls.
        const other=id===380?501:id===861&&troll.includes(n%16)?533:null;
        if(other) {
            assert(file.equals(read('color/'+other+'_'+n+'.png')),key+' variant');
            shared++;
        }
        if(id===753) assert(!file.equals(read('color/532_'+n+'.png')),key+' stone finish');
        const pic=image(key),png=read(key+'.png');
        assert.equal(components(pic).length,1,key+' disconnected silhouette');
        assert.equal(png.readUInt32BE(16),pic.w,key);
        assert.equal(png.readUInt32BE(20),pic.h,key);
        const at=png.indexOf('IDAT',33);
        const raw=inflateSync(png.subarray(at+4,at+4+png.readUInt32BE(at-4)));
        for(let y=0;y<pic.h;y++) for(let x=0;x<pic.w;x++) {
            const slot=raw[y*(pic.w+1)+1+x],alpha=pic.pixel(x,y)&255;
            if((slot>=224&&slot!==255)||alpha!==(slot===255?0:255))
                assert.fail(key+' reserved slot or mismatched transparency');
        }
        drawn++;
    }
}
assert.deepEqual([drawn,empty,held,shared],[148,76,9,38]);
console.log('Checked '+drawn+' giant frames, '+empty+' empty slots, '+held+' repeated poses and '+shared+' shared poses.');
