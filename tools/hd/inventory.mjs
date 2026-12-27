// SPDX-License-Identifier: GPL-2.0-or-later
// Inventory panels and paperdoll parts use a separate lazy manifest.
// Items in containers and live text are drawn independently.
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {flex,decodeFrame,fingerprint,nearestPalette,indexedPng,colorPng} from './pack-io.mjs';
import {dialoguePortrait} from './dialogue-portraits.mjs';

const art=new URL('../../.hd-work/inventory/art/',import.meta.url);
const containers=new URL('../../.hd-work/containers/art/',import.meta.url);
const dolls=new URL('../../.hd-work/paperdoll/art/',import.meta.url);
const armor=new URL('../../.hd-work/armor/art/',import.meta.url);
const armory=new URL('../../.hd-work/armory/art/',import.meta.url);
const accessories=new URL('../../.hd-work/accessories/art/',import.meta.url);
const companions=new URL('../../.hd-work/party-dolls/art/',import.meta.url);
const classic=new URL('../../.hd-work/classic-dolls/art/',import.meta.url);
const spellbook=new URL('../../.hd-work/spellbook/art/',import.meta.url);
const reading=new URL('../../.hd-work/readables/art/',import.meta.url);
const maps=new URL('../../.hd-work/cartography/art/',import.meta.url);
const controls=new URL('../../.hd-work/controls/art/',import.meta.url);
const journal=new URL('../../.hd-work/journal-hd/art/',import.meta.url);

// The Black Gate palette cycles the highlights in these objects. Limit
// the live ink to the painted facets, flame and embroidered stars. Copying
// whole source pixels here would replace the detail with square patches.
function highlights({indexed,colors,width},id,n){
    if(![63,120,122,148,170,198,203].includes(id))return;
    for(let k=0;k<indexed.length;k++){
        if(indexed[k]===255)continue;
        const p=k*4,r=colors[p],g=colors[p+1],b=colors[p+2];
        const y=Math.floor(k/width);
        if(id===63&&y<16*8&&r>242&&g>104&&b<105){
            indexed[k]=g>226?233:g>184?234:g>130?235:236;
        }else if(id===170&&r>140&&g>145&&b>195){
            indexed[k]=r>210?224:226;
        }else if(id===203&&(n===0||n===1)&&y>=9*8&&b>193&&g>115&&b>r+14){
            indexed[k]=g>200?225:g>150?226:227;
        }else if(id===120&&r>210&&g<116&&b<60){
            indexed[k]=g>70?236:237;
        }else if(id===122&&g>162&&r<116&&b<136){
            indexed[k]=g>201?240:241;
        }else if(id===198&&b>198&&g>156){
            indexed[k]=r>201?224:225;
        }else if(id===148){
            if(r>190&&b>175&&g<125)indexed[k]=246;
            else if(g>187&&r<140&&b<135)indexed[k]=241;
            else if(b>189&&r<85)indexed[k]=228;
            else if(r>211&&g>160&&b<96)indexed[k]=234;
        }
    }
}

function painting(key,hash,src,nearest,dir){
    const file=new URL(key+'-'+hash+'.rgba',dir);
    if(!existsSync(file))return null;
    const width=src.w*8,height=src.h*8,colors=readFileSync(file);
    assert.equal(colors.length,width*height*4,key);
    const indexed=Buffer.alloc(width*height,255);
    for(let k=0;k<indexed.length;++k){
        const p=k*4;
        if(colors[p+3]<128)colors.fill(0,p,p+4);
        else{
            indexed[k]=nearest(colors[p],colors[p+1],colors[p+2]);
            colors[p+3]=255;
        }
    }
    return {width,height,indexed,colors};
}

export function buildInventory(target,palette,archive){
    const rows=['exult-bg-gumps-4x-v1','# kind shape frame left above fnv1a'];
    const nearest=nearestPalette(palette);
    function emit(kind,id,n,{dir=art,smooth=false,registered,manifest=rows}={}){
        // The paperdoll background belongs to the optional imported archive.
        // Check its fingerprint against the active shape in the renderer,
        // without requiring an SI installation to build the BG pack.
        const src=registered??(kind==='paper'?{w:133,h:144,left:0,above:0}:decodeFrame(flex(archive,id),n,dir===reading?320:256));
        const hash=registered?.hash??(kind==='paper'?'33cd70fa':fingerprint(src.data).toString(16));
        const key=kind+id+'_'+n;
        const frame=smooth?dialoguePortrait(src,palette):painting(key,hash,src,nearest,dir);
        if(!frame)return;
        if(dir===accessories)highlights(frame,id,n);
        const {width,height,indexed,colors}=frame;
        writeFileSync(join(target,key+'.png'),indexedPng(width,height,indexed,palette));
        writeFileSync(join(target,'color',key+'.png'),colorPng(width,height,colors));
        manifest.push([kind,id,n,src.left,src.above,hash].join(' '));
    }
    for(const id of [10,22,47])emit('gump',id,0);
    emit('paper',123,0);
    for(const id of [0,1,8,9,11,26,27,53])emit('gump',id,0,{dir:containers});
    if(existsSync(new URL('spell-font.txt',spellbook))){
        for(let id=33;id<=45;id++){
            const count=id<=40?9:id===41?4:id===42?5:1;
            for(let n=0;n<count;n++)emit('gump',id,n,{dir:spellbook});
        }
        writeFileSync(join(target,'spell-font.txt'),readFileSync(new URL('spell-font.txt',spellbook)));
    }
    if(existsSync(new URL('read-font-4.txt',reading))){
        for(const id of [32,49,50,51,55])emit('gump',id,0,{dir:reading});
        for(const id of [1,3,4,6]){
            const name='read-font-'+id+'.txt';
            writeFileSync(join(target,name),readFileSync(new URL(name,reading)));
        }
    }
    if(existsSync(maps)){
        // BGmap.shp is shape 0 in the game extension, not GUMPS.VGA.
        const chart=readFileSync(new URL('../../data/bg/BGmap.shp',import.meta.url));
        for(let n=0;n<2;n++){
            const src=decodeFrame(chart,n);
            emit('chart',0,n,{dir:maps,registered:{...src,hash:fingerprint(src.data).toString(16)}});
        }
    }
    const seen=new Set();
    for(const dir of [dolls,armor,armory,accessories,companions]){
        const parts=new URL('frames.json',dir);
        if(!existsSync(parts))continue;
        for(const src of JSON.parse(readFileSync(parts))){
            assert([src.id,src.n,src.w,src.h,src.left,src.above].every(Number.isSafeInteger));
            assert.match(src.hash,/^[0-9a-f]{1,8}$/);
            const key=src.id+'_'+src.n;
            assert(!seen.has(key),'Duplicate paperdoll layer '+key);
            seen.add(key);
            emit('doll',src.id,src.n,{dir,registered:src});
        }
    }
    if(rows.length>2){
        const atlas=new URL('gump-font.txt',art);
        if(existsSync(atlas))writeFileSync(join(target,'gump-font.txt'),readFileSync(atlas));
        for(const id of [2,7,24,25,46])for(let n=0;n<2;++n)emit('button',id,n);
        // Retain the exact combat symbols and status effects, including
        // special palette slots in the original status icons.
        for(const [id,count] of [[12,10],[28,7]])
            for(let n=0;n<count;++n)emit('button',id,n,{smooth:true});
    }
    // The original Actor_gump uses a complete party illustration from
    // GUMPS.VGA, independent of the optional paperdoll archive.
    for(const id of [57,58,59,60,61,62,63,65,66,67,68])emit('gump',id,0,{dir:classic});
    // Exult's notebook is a separate shape from the game's readable book.
    const spread=new URL('journal.json',journal);
    if(existsSync(spread)){
        const src=JSON.parse(readFileSync(spread));
        assert.deepEqual([src.id,src.n,src.w,src.h,src.left,src.above],[16,0,310,150,-1,-1]);
        assert.match(src.hash,/^[0-9a-f]{1,8}$/);
        emit('journal',src.id,src.n,{dir:journal,registered:src});
    }
    writeFileSync(join(target,'gumps.txt'),rows.join('\n')+'\n');
    const ui=new URL('frames.json',controls);
    if(existsSync(ui)){
        const manifest=['exult-bg-controls-4x-v1','# kind shape frame left above fnv1a'];
        const seenControls=new Set();
        for(const src of JSON.parse(readFileSync(ui))){
            assert(['pointer','ctrl','panel','exui','browser','badge','shortcut'].includes(src.kind));
            assert([src.id,src.n,src.w,src.h,src.left,src.above].every(Number.isSafeInteger));
            assert.match(src.hash,/^[0-9a-f]{1,8}$/);
            const key=src.kind+src.id+'_'+src.n;
            assert(!seenControls.has(key),'Duplicate control '+key);
            seenControls.add(key);
            emit(src.kind,src.id,src.n,{dir:controls,registered:src,manifest});
            assert.equal(manifest.length,seenControls.size+2,'Missing control '+key);
        }
        writeFileSync(join(target,'controls.txt'),manifest.join('\n')+'\n');
        console.log('Built '+(manifest.length-2)+' controls and game pointers in '+target);
    }
    console.log('Built '+(rows.length-2)+' on-demand inventory frames in '+target);
}
