// SPDX-License-Identifier: GPL-2.0-or-later
// node tools/hd/build-rolls.mjs GAME_DIRECTORY PAINTING_DIRECTORY PACK_DIRECTORY
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {decodeFrame,flex,fingerprint,gameIdentity,nearestPalette,indexedPng,colorPng} from './pack-io.mjs';

const sharp=createRequire(import.meta.url)('sharp');
const [game,masters,out]=process.argv.slice(2);
assert(game&&masters&&out,'Supply game, painting and pack directories');
const read=name=>readFileSync(join(game,'STATIC',name));
assert.equal(gameIdentity(read('INITGAME.DAT')),'FORGE');
const menu=read('MAINSHP.FLX'),logos=flex(menu,20);
const pal=flex(read('INTROPAL.DAT'),6).filter((_,i)=>!(i%2)).map(c=>Math.round(c*255/63));
const nearest=nearestPalette(pal);
const rows=['exult-bg-rolls-4x-v1','# plate frame left above fnv1a'];
mkdirSync(join(out,'color'),{recursive:true});
const rating=Buffer.from('<svg width="544" height="240" viewBox="0 0 272 120">'+
    '<rect width="272" height="120" fill="black"/>'+
    '<g fill="none" stroke="#415fab"><rect x="6" y="6" width="260" height="108" stroke-width="3"/>'+
    '<rect x="16" y="16" width="240" height="88" stroke-width="2"/></g>'+
    '<g text-anchor="middle" font-family="Trebuchet MS" font-weight="bold" fill="#84a7ed">'+
    '<text x="137" y="41" font-size="22" letter-spacing="3">VOLUNTARILY</text>'+
    '<text x="137" y="69" font-size="25" letter-spacing="2" fill="#b6ccfa">RATED MP-13</text>'+
    '<text x="137" y="95" font-size="19" letter-spacing="1">(MATURE PLAYERS)</text></g></svg>');
for(const [n,name,hash] of [[4,'origin',0x02a5ad12],[0,'rating',0x3e5cd43c],[1,'fx',0xf849f4c3],[3,'voodoo',0x588582d0]]){
    const {w,h,left,above,data}=decodeFrame(logos,n,320);
    assert.equal(fingerprint(data),hash,name);
    const width=w*8,height=h*8,key='roll20_'+n+'.png';
    const src=n===0?rating:join(masters,name+'.png');
    const rgb=await sharp(src).resize(width,height,{fit:'fill'}).flatten({background:'#000'}).ensureAlpha().raw().toBuffer();
    const pixels=Buffer.alloc(width*height);
    for(let k=0;k<pixels.length;k++){
        const p=k*4;
        // The roll is opaque black. Keep the background clean during fades.
        if(Math.max(rgb[p],rgb[p+1],rgb[p+2])<=4)rgb.fill(0,p,p+3);
        pixels[k]=nearest(rgb[p],rgb[p+1],rgb[p+2]);
    }
    writeFileSync(join(out,key),indexedPng(width,height,pixels,pal));
    writeFileSync(join(out,'color',key),colorPng(width,height,rgb));
    rows.push(['plate',n,left,above,hash.toString(16)].join(' '));
}

// A single proportional coverage mask. The scroller still reads both text
// objects from the game, including its native alignment and split lines.
const installed=flex(readFileSync(new URL('../../data/fonts_original.vga',import.meta.url)),16);
const original=flex(menu,9);
const cw=88,ch=72,width=16*cw,height=6*ch;
const atlas=Buffer.alloc(width*height);
rows.push('# glyph byte advance exult-fnv1a game-fnv1a');
const hash=(font,n)=>fingerprint(decodeFrame(font,n).data).toString(16);
for(let i=32;i<=127;i++){
    const x=(i-32)%16*cw,y=Math.floor((i-32)/16)*ch;
    const chCode=i===127?169:i;
    let advance=23;
    if(i!==32){
        const svg='<svg width="140" height="112"><text x="12" y="78" font-family="Trebuchet MS" font-weight="bold" '+
            'font-size="68" fill="white">&#'+chCode+';</text></svg>';
        const {data,info}=await sharp(Buffer.from(svg)).trim({threshold:1}).ensureAlpha().extractChannel(3).raw().toBuffer({resolveWithObject:true});
        const top=Math.max(0,Math.min(ch-info.height,-info.trimOffsetTop-24));
        assert(info.width<=cw-6 && top>=0 && info.height+top<=ch && info.channels===1,'glyph '+i);
        for(let v=0;v<info.height;v++)data.copy(atlas,(y+top+v)*width+x+3,v*info.width,(v+1)*info.width);
        advance=info.width+7;
    }
    rows.push(['glyph',i,advance,hash(installed,i===127?141:i),hash(original,i===127?2:i)].join(' '));
}
await sharp(atlas,{raw:{width,height,channels:1}}).toColourspace('b-w').png().toFile(join(out,'rolltype.png'));
writeFileSync(join(out,'rolls.txt'),rows.join('\n')+'\n');
console.log('Built four credit plates and 96 proportional characters for both scrolls.');

