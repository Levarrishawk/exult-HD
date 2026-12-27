// SPDX-License-Identifier: GPL-2.0-or-later
// node tools/hd/build-exult-setup.mjs data/exult.flx data/exult-menu/setup
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {sharp} from './import-plates.mjs';
import {flex,decodeFrame,fingerprint,nearestPalette,indexedPng,colorPng} from './pack-io.mjs';

const [archive,dir]=process.argv.slice(2);
assert(archive&&dir,'Expected exult.flx and a setup directory');
const file=readFileSync(archive);
const palette=flex(file,3).filter((_,i)=>!(i%2)).map(v=>Math.round(255*v/63));
assert.equal(palette.length,768);
const nearest=nearestPalette(palette);
const rows=['exult-setup-4x-v1','# kind shape frame left above fnv1a'];
mkdirSync(join(dir,'color'),{recursive:true});
function emit(kind,id,n,src,rgba){
    const w=src.w*8,h=src.h*8,key=kind+id+'_'+n+'.png';
    assert.equal(rgba.length,w*h*4,key);
    const indices=Buffer.alloc(w*h);
    for(let p=0;p<indices.length;p++){
        const i=p*4;
        if(rgba[i+3]<128){
            indices[p]=255;
            rgba.fill(0,i,i+4);
        }else{
            indices[p]=nearest(rgba[i],rgba[i+1],rgba[i+2]);
            rgba[i+3]=255;
        }
    }
    writeFileSync(join(dir,key),indexedPng(w,h,indices,palette));
    writeFileSync(join(dir,'color',key),colorPng(w,h,rgba));
    const hash=src.hash??fingerprint(src.data);
    rows.push([kind,id,n,src.left,src.above,hash.toString(16)].join(' '));
}
const svg=(w,h,shapes,scale=8)=>Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w*scale}" height="${h*scale}" viewBox="0 0 ${w} ${h}">
<defs>
  <linearGradient id="gold" x2=".25" y2="1">
    <stop stop-color="#ffe9b0"/><stop offset=".25" stop-color="#c28338"/><stop offset=".43" stop-color="#764321"/>
    <stop offset=".57" stop-color="#f8c879"/><stop offset="1" stop-color="#895428"/>
  </linearGradient>
  <linearGradient id="blue" x2="0" y2="1">
    <stop stop-color="#4e79b3"/><stop offset=".5" stop-color="#1f3b6f"/><stop offset="1" stop-color="#0c1730"/>
  </linearGradient>
  <linearGradient id="red" x2=".25" y2="1">
    <stop stop-color="#ffcf96"/><stop offset=".4" stop-color="#ff6852"/><stop offset=".73" stop-color="#ce191a"/>
    <stop offset="1" stop-color="#760915"/>
  </linearGradient>
</defs>${shapes}</svg>`);
const pixels=src=>sharp(src).ensureAlpha().raw().toBuffer();
const byte=v=>Math.max(0,Math.min(255,Math.round(v)));

// Keep the live type's own baseline, variable advances and descenders.
async function letter(src,ch){
    const {pixels,w,h}=src,width=w*8,height=h*8;
    const ys=[];
    pixels.forEach((c,j)=>{if(c!==255)ys.push(Math.floor(j/w));});
    if(!ys.length)return Buffer.alloc(width*height*4);
    const label=svg(226,200,'<text x="21" y="148" font-family="Georgia" font-size="136" font-weight="bold" fill="white">&#'+ch+';</text>',1);
    const trimmed=await sharp(label).trim({threshold:3}).png().toBuffer();
    const t=8*Math.min(...ys)+1,b=(Math.max(...ys)+1)*8-1;
    const l=2,r=w<=3?3:6;
    const mask=await sharp(trimmed).resize(width-l-r,b-t,{fit:'fill'}).extend({
        left:l,right:r,top:t,bottom:height-b,background:'#00000000'
    }).extractChannel('alpha').raw().toBuffer();
    const rgba=Buffer.alloc(width*height*4);
    const cov=(x,y)=>x<0||y<0||x>=width||y>=height?0:mask[y*width+x]/255;
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
        const p=y*width+x;
        if(mask[p]<128){
            if(cov(x-1,y-3)>.5)rgba[p*4+3]=255;
            continue;
        }
        const light=24*(cov(x+1,y+2)-cov(x-1,y-2)),v=y/height;
        rgba[p*4]=byte(255-8*v+light);
        rgba[p*4+1]=byte(244-25*v+light);
        rgba[p*4+2]=byte(207-47*v+light);
        rgba[p*4+3]=255;
    }
    return rgba;
}
for(const id of [2,4]){
    const font=flex(flex(file,29),id);
    for(let n=33;n<=126;++n){
        const src=decodeFrame(font,n);
        emit('glyph',id,n,src,await letter(src,n));
    }
}

// The original prompts in both games use the same frames. The numbers in
// the setup manifest describe their roles, independent of the game archive.
const controls=[
    [21,21,20,20,0x543e2777,0xe552a4ce],
    [131,52,0,0,0xe77137f0],
    [20,10,19,9,0xb7ff0425,0x6ebeda69],
    [18,10,17,9,0x67d62780,0x4314cf88]
];
const setting=(w,h,fill,down)=>`<rect width="${w}" height="${h}" fill="#04080f" rx=".8"/>
    <rect x=".6" y=".6" width="${w-1.2}" height="${h-1.2}" rx=".45" stroke="url(#gold)" stroke-width=".65" fill="${down?'#5c3722':fill}"/>`;
for(const [id,[w,h,left,above,...hashes]] of controls.entries()){
    for(const [n,hash] of hashes.entries()){
        let art;
        if(id===0){
            art=`<g transform="translate(${n*.6} ${n*.8})">
              <path d="M1 9 7.5 12 19.5 1 8.6 19Z" stroke="#0a0809" stroke-width="1.2" fill="${n?'#962b23':'url(#red)'}"/>
              <path d="M1 9 7.5 12 19.5 1 7.8 14Z" fill="#ffb182"/>
              <path d="M7.8 14 8.6 19 19.5 1Z" fill="#9b111f" opacity=".6"/>
            </g>`;
        }else if(id===1){
            art=setting(w,h,'#101d37',false)+`<rect x="1.9" y="1.9" width="127.2" height="48.2" fill="none" stroke="#ac844f" stroke-width=".25"/>`;
        }else{
            art=setting(w,h,id===2?'#185043':'#702833',n)+
                `<text x="${w/2+n*.3}" y="${7.4+n*.3}" font-family="Georgia" font-weight="bold" fill="#ffedbb" text-anchor="middle" font-size="6.7">${id===2?'YES':'NO'}</text>`;
        }
        emit('control',id,n,{w,h,left,above,hash},await pixels(svg(w,h,art)));
    }
}
for(const id of [8,9,10,11,12,24,25,27]){
    for(let n=0;n<(id===27?1:2);n++){
        const src=decodeFrame(flex(file,id),n);
        const {w,h}=src;
        let body;
        if(id===27){
            // This tab is drawn twice. Its last three columns also project
            // past the right edge, so leave them entirely transparent.
            body=`<path d="M27 8 H12 V27 H27" fill="#121f38" stroke="url(#gold)" stroke-width="1"/>
            <g transform="translate(13.3 17.5)">
             <circle r="13.1" fill="#040811"/>
             <circle r="12.4" stroke="url(#gold)" stroke-width="1.3" fill="#111825"/>
             <circle r="11.2" stroke="#f0c177" stroke-width=".24" fill="url(#blue)"/>
             <circle r="10.25" stroke="#8faed2" stroke-width=".2" fill="none" stroke-dasharray=".3 1.1"/>
            </g>`;
        }else if(id<12){
            const double=id===8||id===11;
            const triangle=y=>'<path transform="translate(0 '+y+')" d="M-3 1.6 0 -2 3 1.6Z"/>';
            body=setting(w,h,'url(#blue)',n)+
                `<g transform="translate(${5.5+n*.3} ${6+n*.3}) scale(1 ${id<10?-1:1})" fill="#ffe6ae">
                    ${double?triangle(-1.9)+triangle(1.9):triangle(0)}</g>`;
        }else if(id===12){
            body=`<path d="M.2 3.5 3.5 .2 6.8 3.5 3.5 6.8Z" fill="url(#red)" stroke="#ffd496" stroke-width=".35"/>
                <path d="M.4 3.5 3.5 .6 3.5 3.5Z" fill="#fff4df"/>`;
        }else{
            body=setting(w,h,'url(#blue)',n)+`<path transform="translate(${n*.4} ${n*.4})" fill="#ffe7a5" d="${id===24?'M7.7 2.3 3 5.5 7.7 8.7Z':'M4 2.3 8.7 5.5 4 8.7Z'}"/>`;
        }
        emit('ui',id,n,src,await pixels(svg(w,h,body)));
    }
}

// A fixed celestial chart sits below the movable dialogs. Only the
// ornamental layer is painted here. No settings or titles are baked in.
let seed=713;
function rand(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
}
function chart(){
    let stars='';
    for(let i=0;i<2150;i++){
        const x=rand()*320,y=rand()*200,r=.035+rand()**6*.21;
        const tint=i%6?'#c7ddff':'#fad18b';
        stars+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+tint+'" opacity="'+(.11+rand()*.63)+'"/>';
        if(r>.205&&i%5===0)stars+='<use href="#spark" transform="translate('+x+' '+y+') scale(.64)" opacity=".75"/>';
    }
    let dial='';
    for(let i=0;i<180;i++){
        const len=i%15===0?7:i%5===0?3.4:1.3;
        dial+='<path transform="rotate('+i*2+')" d="M0 -79.7v'+len+'" stroke-width="'+(len>2?.2:.12)+'"/>';
    }
    for(let j=0;j<12;j++){
        dial+=`<g transform="rotate(${j*30})"><path d="M0 -86 2 -79.7 0 -73 -2 -79.7Z" fill="#202943"/>
             <path d="M0 -85.7 1.9 -79.7 0 -73.3Z" fill="#e1ac61"/>
             <path d="M0 -69V-48M-15 -67Q0 -72 15 -67" stroke-width=".1"/></g>`;
    }
    return svg(320,200,`<defs>
        <radialGradient id="night"><stop stop-color="#0e2145"/><stop offset=".52" stop-color="#0a1b36"/>
        <stop offset=".8" stop-color="#030914"/><stop offset="1" stop-color="#010205"/></radialGradient>
        <radialGradient id="glow"><stop stop-color="#2e60be"/><stop offset="1" stop-color="#336bc7" stop-opacity="0"/></radialGradient>
        <linearGradient id="rule"><stop stop-color="#805334" stop-opacity="0"/><stop offset=".85" stop-color="#d2a662"/>
            <stop offset="1" stop-color="#ffd580"/></linearGradient>
        <path id="spark" d="M0 -3 .38 -.36 2 0 .38 .36 0 3 -.38 .36 -2 0 -.38 -.36Z" fill="#f2f5ff"/>
    </defs>
    <rect width="320" height="200" fill="url(#night)"/>
    <circle cx="160" cy="42" r="43" fill="url(#glow)" opacity=".43"/>
    ${stars}
    <g transform="translate(160 100)" stroke="#c69e61" stroke-width=".2" opacity=".42" fill="none">
        <circle r="80"/><circle r="81" stroke-width=".1"/><circle r="75.5" stroke-width=".13"/>
        <circle r="71.5"/><circle r="71" stroke-width=".1"/><circle r="64" stroke-dasharray=".22 1.2"/>
        <ellipse rx="123" ry="52" transform="rotate(-22)" stroke="#617fac" stroke-width=".12"/>
        <ellipse rx="123" ry="52" transform="rotate(22)" stroke="#617fac" stroke-width=".12"/>
        ${dial}
    </g>
    ${[1,-1].map(sign=>`<g transform="translate(160 100) scale(${sign} 1)">
        <path d="M-147 0L-77 .01" stroke="url(#rule)" stroke-width=".25"/>
        <path d="M-80 -4 -116 0 -80 4 -87 0Z" stroke="#b18751" stroke-width=".21" fill="#10244a"/>
        <path d="M-80 -4 -116 0 -87 0Z" fill="url(#gold)"/>
        <path d="M-108 0Q-97 0 -92 -6C-87 -13 -81 -9 -83 -7Q-85 -5 -86 -8" fill="none" stroke="#d7a86b" stroke-width=".32"/>
        <path d="M-108 0Q-97 0 -92 6C-87 13 -81 9 -83 7Q-85 5 -86 8" fill="none" stroke="#d7a86b" stroke-width=".32"/>
        <path d="M-124 0l4 -1.9 4 1.9 -4 1.9Z" fill="url(#gold)"/>
        <use href="#spark" x="-120"/>
        <path d="M-88 84L-4 84.01" stroke="url(#rule)" stroke-width=".28"/>
        <path d="M-27 84 -9 82.8 -4 84 -9 85.2Z M-4 84 0 81V87Z" fill="url(#gold)"/>
    </g>`).join('')}`);
}
const logo=readFileSync(new URL('../../docs/images/exult_logo_nice.svg',import.meta.url),'utf8')
    .replace(/width="[^"]+" height="[^"]+"/,'width="1536" height="1099"');
const cut=await sharp(Buffer.from(logo)).extract({left:0,top:0,width:1536,height:535}).png().toBuffer();
const {data:cross,info}=await sharp(cut).trim({threshold:1}).resize({height:222}).tint('#b4c8e4').png().toBuffer({resolveWithObject:true});
const crest=await sharp({create:{width:240,height:280,channels:4,background:'#00000000'}})
    .composite([{input:cross,top:29,left:120-Math.floor(info.width/2)}]).raw().toBuffer();
emit('crest',27,0,decodeFrame(flex(file,27),0),crest);
const sky=await pixels(chart());
emit('sky',2,0,decodeFrame(flex(file,2),0,320),sky);
assert.equal(rows.length,214);
writeFileSync(join(dir,'setup.txt'),rows.join('\n')+'\n');
console.log('Built',rows.length-2,'Setup frames.');
