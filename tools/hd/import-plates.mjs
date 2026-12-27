// SPDX-License-Identifier: GPL-2.0-or-later
import {createRequire} from 'node:module';
import {join} from 'node:path';
import assert from 'node:assert/strict';

export const sharp=createRequire(import.meta.url)('sharp');
export const sheets=dir=>async function sheet(name,w,h){
    const src=sharp(join(dir,name+'.png'));
    const info=await src.metadata();
    assert.deepEqual([info.width,info.height,info.hasAlpha],[w,h,true],name);
    return src;
};

// Align painted edges to original logical coordinates. Piecewise scaling
// keeps rims and separators clear of item slots and live lettering.
export async function fit(src,x,y){
    const width=x.at(-1)[1]*8,height=y.at(-1)[1]*8,parts=[];
    for(let i=1;i<x.length;++i)for(let j=1;j<y.length;++j){
        const [left,u]=x[i-1],[top,v]=y[j-1];
        const input=await src.clone().extract({left,top,width:x[i][0]-left,height:y[j][0]-top})
            .resize((x[i][1]-u)*8,(y[j][1]-v)*8,{fit:'fill'}).png().toBuffer();
        parts.push({input,left:u*8,top:v*8});
    }
    return sharp(await sharp({create:{width,height,channels:4,background:'#00000000'}})
        .composite(parts).png().toBuffer());
}
