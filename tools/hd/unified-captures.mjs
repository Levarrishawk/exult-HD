// SPDX-License-Identifier: GPL-2.0-or-later
// Check the default 1280x800 captures from unified-probe.mjs --run.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {join,resolve} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp');
assert(process.argv[2],'Supply a unified-scenes directory, optionally followed by the SI survey directory');
const dir=resolve(process.argv[2]);
const rgb=async (base,file)=>{
    const {data,info}=await sharp(join(base,file+'.png')).removeAlpha().raw().toBuffer({resolveWithObject:true});
    assert.deepEqual([info.width,info.height,info.channels],[1280,800,3],file);
    return data;
};
const match=(a,i,b,j)=>a[i]===b[j] && a[i+1]===b[j+1] && a[i+2]===b[j+2];
for(const game of ['bg','si']) {
    // Animation can change the world between grabs. Count only distinctive
    // shifted pixels near the hotspot that were different at rest.
    const a=await rgb(dir,game+'-pointer0'),b=await rgb(dir,game+'-pointer1');
    const hits=[];
    for(let dx=-4;dx<=4;dx++) {
        let count=0;
        for(let y=340;y<460;y++)for(let x=580;x<700;x++) {
            const i=(1280*y+x)*3, j=i+3*dx;
            if(!match(a,i,b,i)&&match(a,i,b,j)&&!match(a,i,b,j-3)&&!match(a,i,b,j+3)) ++count;
        }
        hits.push(count);
    }
    const correct=hits[5],other=Math.max(...hits.filter((_,i)=>i!==5));
    console.log(game,'cursor pixels matching +1:',correct,'strongest competing shift:',other);
    assert(correct>100 && correct>10*other,'Expected a one-display-pixel move in '+game);
    const shot=await rgb(dir,game==='bg'?'bg-street-classic':'si-northgate-classic');
    for(let y=80;y<720;y++)for(let x=80;x<1200;x++) {
        const i=(1280*y+x)*3, origin=(1280*(y-y%4)+x-x%4)*3;
        if(!match(shot,i,shot,origin))assert.fail(game+' Classic interpolation at '+x+','+y);
    }
    console.log(game,'44,800 uniform Classic pixel blocks after zoom reset');
}
if(process.argv[3]) {
    const survey=resolve(process.argv[3]);
    const views={northgate:'northgate',tavern:'tavern',ice:'icefix-final/icd-ice',furnace:'fu-final/fu-lava',seed:'sf-seed'};
    for(const [scene,original] of Object.entries(views)) {
        const a=await rgb(survey,original+'-classic'), b=await rgb(dir,'si-'+scene+'-classic');
        let changes=0;
        for(let i=0;i<a.length;i+=3) {
            if((i/3%1280>=40 || i>=31*1280*3) && !match(a,i,b,i))++changes;
        }
        console.log(scene,changes,'changed Classic pixels outside the survey cursor');
        assert.equal(changes,0,scene);
    }
}
