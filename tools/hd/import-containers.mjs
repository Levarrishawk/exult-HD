// SPDX-License-Identifier: GPL-2.0-or-later
// Import the eight local Black Gate container masters. All coordinates in
// a pair are a master pixel boundary and its destination in logical pixels.
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {sharp,sheets,fit} from './import-plates.mjs';

const [dir,dest]=process.argv.slice(2);
assert(dir&&dest,'Usage: node tools/hd/import-containers.mjs MASTERS SAMPLES');
mkdirSync(dest,{recursive:true});
const sheet=sheets(dir);
const frames=[
    ['box',0,'5028ebfd',1643,957,[[10,0],[326,31],[1353,124],[1633,151]],
        [[8,0],[273,26],[686,62],[946,88]]],
    ['crate',1,'b5eb9f7f',1977,795,[[15,0],[392,33],[611,49],[1624,139],[1963,169]],
        [[9,0],[214,18],[592,50],[783,68]]],
    ['barrel',8,'43b207c8',1321,1191,[[9,0],[1313,131]],[[6,0],[848,84],[1177,118]]],
    ['bag',9,'23127e55',1586,992,[[13,0],[474,47],[1194,116],[1573,155]],
        [[13,0],[178,17],[622,66],[980,97]]],
    ['basket',11,'3d1ec6f6',1666,944,[[18,0],[492,41],[1443,122],[1653,141]],
        [[10,0],[365,30],[708,61],[930,80]]],
    ['hold',26,'790d4693',1450,1085,[[17,0],[292,28],[409,38],[1298,120],[1403,128],[1432,131]],
        [[9,0],[129,10],[986,91],[1075,98]]],
    ['drawer',27,'a53e42fa',1755,896,[[26,0],[360,28],[539,36],[1430,110],[1733,135]],
        [[11,0],[202,12],[622,49],[874,69]]],
    ['body',53,'fa9d2832',1444,1089,[[19,0],[311,31],[446,44],[1253,122],[1426,139]],
        [[15,0],[452,44],[886,87],[1070,105]]]
];
for(const [name,id,hash,w,h,x,y] of frames){
    const pane=await fit(await sheet(name,w,h),x,y);
    if(name==='box'){
        // The box painting leaves translucent shadow in the well. Back it
        // with the dark timber from the crate, confined to the recess.
        const floor=await (await sheet('crate',1977,795))
            .extract({left:625,top:230,width:976,height:342})
            .resize(86*8,36*8,{fit:'fill'}).removeAlpha().png().toBuffer();
        pane.composite([{input:floor,left:37*8,top:26*8,blend:'dest-over'}]);
    }
    const data=await pane.raw().toBuffer();
    assert.equal(data.length,x.at(-1)[1]*y.at(-1)[1]*256,name);
    writeFileSync(join(dest,'gump'+id+'_0-'+hash+'.rgba'),data);
}
