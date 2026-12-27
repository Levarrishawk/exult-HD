// SPDX-License-Identifier: GPL-2.0-or-later
// node tools/hd/build-menu.mjs GAME_DIRECTORY TITLE_PAINTING OUTPUT_DIRECTORY
// Use a separate target or build directly beside the existing gameplay pack.
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {decodeFrame,flex,fingerprint,gameIdentity,nearestPalette,indexedPng,colorPng} from './pack-io.mjs';

const sharp=createRequire(import.meta.url)('sharp');
const [game,painting,target]=process.argv.slice(2);
assert(game&&painting&&target,'Supply the game directory, title painting and output directory');
const read=name=>readFileSync(join(game,'STATIC',name));
assert.equal(gameIdentity(read('INITGAME.DAT')),'FORGE');
const menu=read('MAINSHP.FLX'),source=id=>flex(menu,id);
const palette=flex(read('INTROPAL.DAT'),6).filter((_,i)=>!(i%2)).map(v=>Math.round(v*255/63));
assert.equal(palette.length,768);
const nearest=nearestPalette(palette);
const rows=['exult-bg-menu-4x-v1','# kind shape frame left above fnv1a'];
mkdirSync(join(target,'color'),{recursive:true});
function emit(kind,id,n,src,rgba){
    const {w,h,left,above,data}=src,width=w*8,height=h*8,key=kind+id+'_'+n;
    assert.equal(rgba.length,width*height*4,key);
    const pixels=Buffer.alloc(width*height);
    for(let k=0;k<pixels.length;++k){
        const p=k*4;
        if(rgba[p+3]<128){
            pixels[k]=255;
            rgba.fill(0,p,p+4);
        }else{
            rgba[p+3]=255;
            pixels[k]=nearest(rgba[p],rgba[p+1],rgba[p+2]);
        }
    }
    writeFileSync(join(target,key+'.png'),indexedPng(width,height,pixels,palette));
    writeFileSync(join(target,'color',key+'.png'),colorPng(width,height,rgba));
    rows.push([kind,id,n,left,above,fingerprint(data).toString(16)].join(' '));
}

// The painting belongs to this particular English dual-title release.
// Do not bind English artwork to different patches or localized originals.
const title=decodeFrame(source(2),0,320);
assert.deepEqual([title.w,title.h,title.left,title.above,fingerprint(title.data)],[320,200,0,0,0xc5b30baf]);
const plate=await sharp(painting).resize(2560,852,{fit:'fill'}).flatten({background:'#000'})
    .extend({bottom:748,background:'#000'}).ensureAlpha().raw().toBuffer();
emit('menu',2,0,title,plate);

const text=new Map([
    [4,['VIEW INTRODUCTION','c0c0aad1','d8a84eee']],
    [5,['START NEW GAME','c3a1543d','df13539e']],
    [6,['VIEW CREDITS','ec39a68d','6b587b43']],
    [7,['RETURN TO MENU','3ac29912','c5837939']],
    [8,['JOURNEY ONWARD','cc01b2dd','5c0444a9']],
    [10,['SEX:','143d77da','36aacd39']],
    [11,[['MALE','FEMALE'],'b1f95e89','c247139c']],
    [12,['NAME:','1f3d36c0','40b5e1df']],
    [17,['VIEW QUOTES','a72594a7','1815c301']],
    [18,['VIEW ENDGAME','401c93a8','168aa10e']]
]);

// The original uses a cool blue ramp for idle options. Retain the exact
// footprint, with a silver top edge and brighter face on the selected line.
// The black surrounding each label clears the previous state on a repaint.
async function type(value,w,h,mode,baseline=7){
    const width=w*8,height=h*8,character=mode==='name',lit=mode==='active';
    const rgba=Buffer.alloc(width*height*4);
    const safe=[...value].map(ch=>'&#'+ch.codePointAt(0)+';').join('');
    const svg='<svg width="1550" height="140"><text x="14" y="99" font-family="Trebuchet MS" font-size="99" font-weight="bold" letter-spacing="'+
        (character?0:5)+'" fill="white">'+safe+'</text></svg>';
    const mask=await sharp(Buffer.from(svg)).trim({threshold:1}).png().toBuffer();
    let top=3,bottom=5;
    if(character){
        // Fit small letters, descenders, punctuation and the live insertion
        // mark to the baseline of each of Exult's two menu font archives.
        const lo=/[acegimnopqrsuvwxyz]/.test(value),desc=/[gjpqy,;]/.test(value);
        const ascender=value==='_'?-4:value==='.'?10:value===','?11:lo?39:54;
        const low=value==='_'?10:desc?13:/['"`^]/.test(value)?-31:/[-~]/.test(value)?-19:0;
        top=Math.max(1,baseline*8-ascender);
        bottom=Math.max(1,height-(baseline*8+low));
        if(value==='-'||value==='~')top=Math.max(1,baseline*8-29);
        if(value===':')top=Math.max(1,baseline*8-40);
        if(top+bottom>height-3){top=1;bottom=1;}
    }
    const pad=character?1:2,tw=width-2*pad,th=height-top-bottom;
    const a=await sharp(mask).resize(tw,th,{fit:'fill'}).ensureAlpha().extractChannel(3).raw().toBuffer();
    const sample=(x,y)=>x>=0&&x<tw&&y>=0&&y<th?a[y*tw+x]/255:0;
    const ramp=lit?[[242,250,255],[189,218,255],[128,174,255],[176,210,255]]:
        character?[[190,218,255],[136,180,255],[100,147,236],[134,177,250]]:
        [[122,158,239],[88,124,213],[55,86,169],[82,118,205]];
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
        const u=x-pad,v=y-top,k=(y*width+x)*4,t=Math.max(0,Math.min(2.999,3*v/th)),j=Math.floor(t);
        const cov=sample(u,v),edge=sample(u+1,v+2)-sample(u-1,v-2);
        const lip=sample(u-1,v-2)*(1-cov);
        for(let c=0;c<3;c++){
            const tone=ramp[j][c]*(1-t+j)+ramp[j+1][c]*(t-j);
            rgba[k+c]=Math.round(Math.max(0,Math.min(255,(tone+edge*(lit?42:30))*cov+lip*[16,35,90][c])));
        }
        rgba[k+3]=255;
    }
    return rgba;
}
for(const [id,[value,...hashes]] of text){
    for(let n=0;n<=1;n++){
        const src=decodeFrame(source(id),n);
        assert.equal(fingerprint(src.data).toString(16),hashes[n],'Unexpected menu label '+id+' frame '+n);
        const mode=id===11?'name':n?'active':'idle';
        emit('menu',id,n,src,await type(id===11?value[n]:value,src.w,src.h,mode));
    }
}
const arrow=decodeFrame(source(19),0);
assert.deepEqual([arrow.w,arrow.h,arrow.left,arrow.above,fingerprint(arrow.data)],[14,14,1,1,0x7a9a2191]);
const svg=`<svg width="112" height="112" viewBox="0 0 14 14">
<defs><linearGradient id="blue" x2=".6" y2="1"><stop stop-color="#d4ebff"/><stop offset=".45" stop-color="#6899ff"/><stop offset=".78" stop-color="#253e91"/><stop offset="1" stop-color="#bde2ff"/></linearGradient></defs>
<path d="M1.04 1.04L11.97 6.3 9.53 7.38 12.55 10.52 10.26 12.84 7.26 9.45 6.26 12.31Z" fill="url(#blue)" stroke="#020714" stroke-width=".87" stroke-linejoin="round"/>
<path d="M1.9 2L9 7 7.28 8.84 6.25 10.81Z" fill="#3053a5"/>
<path d="M1.65 1.79L10.6 6.37 9 7.1 11.88 10.48M1.9 2.3L6.18 10.98" fill="none" stroke="#dbf1ff" stroke-width=".39" stroke-linejoin="round"/>
<path d="M2.32 2.49L10.68 11.7" stroke="#91c6ff" stroke-width=".33"/>
</svg>`;
emit('arrow',19,0,arrow,await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer());

const original=flex(readFileSync(new URL('../../data/fonts_original.vga',import.meta.url)),16);
for(const [kind,font] of [['letter',original],['glyph',source(9)]]){
    for(let n=33;n<=126;n++){
        const src=decodeFrame(font,n);
        if(src.pixels.every(c=>c===255))continue;
        emit(kind,0,n,src,await type(String.fromCharCode(n),src.w,src.h,'name',src.above));
    }
}
writeFileSync(join(target,'menu.txt'),rows.join('\n')+'\n');
console.log('Built',rows.length-2,'menu entries in',target);
