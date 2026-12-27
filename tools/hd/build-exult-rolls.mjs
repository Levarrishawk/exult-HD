// SPDX-License-Identifier: GPL-2.0-or-later
// node tools/hd/build-exult-rolls.mjs data/exult.flx data/exult-menu/rolls
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {sharp} from './import-plates.mjs';
import {decodeFrame,flex,fingerprint,nearestPalette,indexedPng,colorPng} from './pack-io.mjs';

const [archive,dir]=process.argv.slice(2);
assert(archive&&dir,'Expected exult.flx and the rolls directory');
const file=readFileSync(archive);
const font=flex(flex(file,29),18);
const rows=['exult-rolls-4x-v1','# glyph code regular bold italic fnv1a'];
mkdirSync(join(dir,'color'),{recursive:true});

// One coverage atlas, with each face on a common baseline. Keep the
// scroller's 9-pixel line box, including descenders, at 8 samples per pixel.
const cw=88,ch=72,width=cw*16,height=18*ch;
const atlas=Buffer.alloc(width*height);
const styles=['font-size="65"','font-size="63" font-weight="bold"','font-size="64" font-style="italic"'];
const raster=(style,s)=>sharp(Buffer.from('<svg width="230" height="112"><text x="19" y="78" font-family="Georgia" '+
    style+' fill="white">'+s+'</text></svg>')).trim({threshold:1}).ensureAlpha().extractChannel(3)
    .raw().toBuffer({resolveWithObject:true});
// The advance includes both side bearings. Measure between two fixed marks
// so the long strokes of italic f and j can extend into adjacent cells.
const measures=await Promise.all(styles.map(style=>raster(style,'|..|')));
for(let n=32;n<=126;n++){
    const metrics=['glyph',n];
    for(const [i,style] of styles.entries()){
        let advance=21;
        if(n!==32){
            const code='&#'+n+';';
            const {data,info}=await raster(style,code);
            const marks=await raster(style,'|.'+code+'.|');
            const x=(n-32)%16*cw,y=(i*6+Math.floor((n-32)/16))*ch;
            const top=Math.max(0,Math.min(ch-info.height,-info.trimOffsetTop-24));
            advance=marks.info.width-measures[i].info.width+2;
            const left=Math.floor((cw-advance)/2)+1-info.trimOffsetLeft-19;
            assert(advance>=4 && advance<=cw && left>=0 && left+info.width<=cw && top+info.height<=ch &&
                info.channels===1,'glyph '+n+' face '+i+' left '+left+' width '+info.width+' advance '+advance);
            for(let v=0;v<info.height;v++)data.copy(atlas,(y+top+v)*width+x+left,v*info.width,(v+1)*info.width);
        }
        metrics.push(advance);
    }
    rows.push([...metrics,fingerprint(decodeFrame(font,n).data).toString(16)].join(' '));
}
await sharp(atlas,{raw:{width,height,channels:1}}).toColourspace('b-w').png().toFile(join(dir,'type.png'));
writeFileSync(join(dir,'rolls.txt'),rows.join('\n')+'\n');

// Keep the two staggered lines, broad slab letters and raised metal of
// the original 88 x 31 credit plaque, including the small trademark.
const badge=decodeFrame(flex(file,6),0,360);
assert.equal(fingerprint(badge.data),0x51091370);
const w=badge.w*8,h=badge.h*8;
const svg=(w,h,body)=>Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" '+
    'width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+body+'</svg>');
const plate=svg(w,h,`<defs>
    <linearGradient id="slate" x2=".23" y2="1">
      <stop stop-color="#878c94"/><stop offset=".44" stop-color="#434854"/><stop offset="1" stop-color="#262a34"/>
    </linearGradient>
    <linearGradient id="metal" x2=".15" y2="1">
      <stop stop-color="#fbffff"/><stop offset=".32" stop-color="#d7dfeb"/><stop offset=".55" stop-color="#fafafa"/>
      <stop offset=".59" stop-color="#98a4b9"/><stop offset=".95" stop-color="#dee1ea"/>
    </linearGradient>
    <g id="word" text-anchor="middle" font-size="136" font-family="Rockwell,Georgia" font-weight="bold" letter-spacing="6">
      <text x="353" y="118">SOURCE</text><text x="353" y="217">FORGE</text>
    </g></defs>
    <rect width="${w}" height="${h}" fill="black"/>
    <rect x="6" y="6" width="692" height="236" rx="12" fill="url(#slate)" stroke="#777c86" stroke-width="5"/>
    <rect x="11" y="11" width="682" height="226" rx="8" fill="none" stroke="#202530" stroke-width="3"/>
    <use xlink:href="#word" y="6" stroke-width="12" stroke="#10111e" fill="#171925" stroke-linejoin="round"/>
    <use xlink:href="#word" y="-2" stroke-width="3" stroke="#dde1eb" fill="#fff"/>
    <use xlink:href="#word" fill="url(#metal)"/>
    <text x="622" y="212" font-family="Arial" font-weight="bold" font-size="26" fill="#ddd">TM</text>`);
const rgba=await sharp(plate).ensureAlpha().raw().toBuffer();
const palette=flex(file,3).filter((_,i)=>!(i%2)).map(v=>Math.round(255*v/63));
assert.equal(palette.length,768);
const nearest=nearestPalette(palette);
const ix=Buffer.alloc(w*h);
for(let i=0;i<ix.length;i++)ix[i]=nearest(rgba[4*i],rgba[4*i+1],rgba[4*i+2]);
writeFileSync(join(dir,'badge.png'),indexedPng(w,h,ix,palette));
writeFileSync(join(dir,'color/badge.png'),colorPng(w,h,rgba));

// A very dark star field at the edges of the black reading area. The
// filigree stays still, with the same silver ankh as the launcher.
const W=1440,H=900;
const mark=readFileSync(new URL('../../docs/images/exult_logo_nice.svg',import.meta.url),'utf8')
    .replace(/width="[^"]+" height="[^"]+"/,'width="1536" height="1099"');
const ankh=await sharp(await sharp(Buffer.from(mark)).extract({left:0,top:0,width:1536,height:535}).png().toBuffer())
    .trim({threshold:1}).resize({height:66}).tint('#c1d5f9').png().toBuffer({resolveWithObject:true});
let seed=327;
const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const smooth=t=>(t=Math.max(0,Math.min(1,t)),t*t*(3-2*t));
const sky=Buffer.alloc(W*H*4);
for(let y=0;y<H;y++){
    for(let x=0;x<W;x++){
        const dx=Math.min(x,W-1-x),dy=Math.min(y,H-1-y);
        const s=1-smooth(Math.min(dx/111,dy/89));
        const light=s*(.76+.22*Math.cos(x*.012+y*.035)+.12*rng()+.25*Math.sin(y*.009-x*.02));
        const i=(y*W+x)*4;
        sky[i]=light*10;
        sky[i+1]=light*23;
        sky[i+2]=light*54;
        sky[i+3]=255;
    }
}
let ornaments=`<defs>
  <linearGradient id="gold" x1="0" y1="0" x2=".12" y2="1">
    <stop stop-color="#9c6f3d"/><stop offset=".23" stop-color="#ffdf96"/><stop offset=".41" stop-color="#ad7344"/>
    <stop offset=".63" stop-color="#ffe4a1"/><stop offset="1" stop-color="#8a502b"/>
  </linearGradient>
  <linearGradient id="wire">
    <stop stop-color="#d9984f"/><stop offset=".22" stop-color="#ffe4a2"/><stop offset="1" stop-color="#88512b"/>
  </linearGradient>
  <radialGradient id="blue" cx=".35" cy=".27" r=".76">
    <stop stop-color="#eaf7ff"/><stop offset=".31" stop-color="#7babdb"/><stop offset=".64" stop-color="#245199"/>
    <stop offset="1" stop-color="#0e1a39"/>
  </radialGradient>
  <radialGradient id="aura">
    <stop stop-color="#4479ce" stop-opacity=".58"/><stop offset="1" stop-color="#172b6a" stop-opacity="0"/>
  </radialGradient>
  <path id="spark" d="M0 -14 2 -2 10 0 2 2 0 14 -2 2 -10 0 -2 -2Z"/>
  <g id="jewel"><path d="M-15 0 0 -10 15 0 0 10Z" fill="#151729" stroke="#9c6d38" stroke-width="2"/>
    <path d="M-10 0 0 -7 10 0 0 7Z" fill="url(#blue)" stroke="#fecc7f"/></g>
  <g id="wing">
    <path d="M42 -1 191 -3 220 -1 592 0 220 1 191 3 42 1Z" fill="url(#wire)"/>
    <path d="M33 -19 Q54 3 103 -10 T160 -9 Q153 -5 133 -6 Q104 -8 72 -2 Q49 1 33 -19Z
        M45 -8 C67 -23 95 -17 107 -13 C77 -14 79 -2 45 -8Z M120 -5 Q174 -16 192 -6 Q164 -7 120 -5Z" fill="url(#gold)"/>
    <path d="M38 -12 C53 13 87 14 119 0 Q157 -17 204 -9 M45 -6 Q72 30 110 16 Q123 10 118 5 Q113 2 111 9" fill="none" stroke="#d09c55" stroke-width="1.3"/>
    <path d="M53 3 Q98 14 108 5 Q106 17 83 12 Q71 11 53 3Z M123 4 L162 9 136 9Z M265 5 L547 5 284 7Z" fill="url(#gold)"/>
    <use xlink:href="#jewel" x="221"/>
    <use xlink:href="#spark" x="184" fill="#e6b775" transform="translate(74 0) scale(.6)"/>
    <circle cx="246" r="2.8" fill="#d79749"/>
  </g>
  <g id="corner" fill="none" stroke="url(#gold)">
    <path d="M25 -2 Q26 17 50 20 Q7 20 -2 67 Q-7 21 -33 8 Q-4 10 0 -18Z" fill="#0a172e" stroke-width="2"/>
    <path d="M-14 -9 C-33 30 32 45 63 22 M-25 83 Q-12 29 -15 23 C-19 -6 29 -8 23 53" stroke-width="1.2"/>
    <circle cx="0" cy="10" r="15" fill="#0a1837" stroke-width="2"/>
    <use xlink:href="#spark" y="10" fill="#ffdda2" stroke="none"/>
    <path d="M0 80 3 116 0 177 -3 116Z" fill="url(#gold)" stroke="none"/>
    <circle cy="192" r="3.5" fill="url(#blue)"/>
  </g></defs>`;
for(let i=0;i<1600;i++){
    const x=rng()*W,y=rng()*H;
    if(Math.min(x,W-x)>90&&Math.min(y,H-y)>72)continue;
    const r=rng();
    ornaments+='<circle cx="'+x+'" cy="'+y+'" r="'+(.4+r*r*1.2)+'" fill="#c3ddff" opacity="'+(.23+.61*rng())+'"/>';
    if(r>.96)ornaments+='<use xlink:href="#spark" transform="translate('+x+' '+y+') scale(.57)" fill="#f4eadc"/>';
}
for(const y of [50,850]){
    ornaments+='<g transform="translate(720 '+y+') scale(1 '+(y===50?1:-1)+')">'+
        '<ellipse rx="135" ry="48" fill="url(#aura)"/>';
    for(const k of [1,-1])ornaments+='<g transform="scale('+k+' 1)"><use xlink:href="#wing"/><use xlink:href="#corner" x="666"/></g>';
    if(y===50){
        ornaments+='<circle r="39" fill="#0a1126" stroke="url(#gold)" stroke-width="2.4"/><circle r="35.5" fill="url(#aura)" stroke="#c89453"/>';
        for(let j=0;j<48;j++)ornaments+='<path d="M0 -40 v-'+(j%6?2:5)+'" stroke="#edba72" transform="rotate('+j*7.5+')"/>';
    }else{
        ornaments+='<path d="M-45 0 -22 -4 0 -17 22 -4 45 0 22 4 0 17 -22 4Z" fill="url(#gold)"/>'+
            '<path d="M-26 0 0 -14 26 0 0 14Z" fill="#070f24"/><use xlink:href="#jewel"/>';
    }
    ornaments+='</g>';
}
for(const x of [54,W-54])ornaments+='<g transform="translate('+x+' 450)">'+
    '<path d="M0 -196 V196" stroke="#765332" stroke-width="1"/><use xlink:href="#jewel" transform="rotate(90)"/>'+
    '<path d="M0 23 l4 7 -4 14 -4 -14Z M0 -23 l4 -7 -4 -14 -4 14Z" fill="url(#gold)"/></g>';

// Quill nib and barbs follow a curved rachis in the upper medallion.
const feather=`<g transform="translate(720 50) rotate(35)">
    <path d="M0 15 Q-19 -1 -5 -21 L-4 -12 Q-2 -26 7 -32 C18 -10 12 -7 7 -3 L13 -6 Q11 3 3 6 L10 4 Q8 12 0 15Z"
        fill="#b3c8ec" stroke="#edf5ff" stroke-width=".8"/>
    <path d="M7 -31 Q18 -10 8 -4 L13 -6 Q10 2 3 6 L10 4 Q9 9 0 15 Q-4 -5 7 -31Z" fill="url(#blue)"/>
    <path d="M-4 32 Q-5 -4 7 -32 Q-2 -6 -2 31Z" fill="#f9df93"/>
    <path d="M-1 -4 L-5 -13 M0 -8 L-3 -18 M1 -12 L8 -23 M0 -7 L11 -17 M-2 3 L7 -5 M-2 6 L6 0 M-2 8 L-9 -1"
        fill="none" stroke="#f0f3ff" stroke-width="1.1"/>
    </g>`;
for(const key of ['credits','quotes']){
    const layers=[{input:svg(W,H,ornaments+(key==='quotes'?feather:''))}];
    if(key==='credits')layers.push({input:ankh.data,left:Math.round((W-ankh.info.width)/2),top:17});
    const art=await sharp(sky,{raw:{width:W,height:H,channels:4}}).composite(layers).raw().toBuffer();
    for(let y=0;y<H;y++){
        for(let x=0;x<W;x++){
            // Let the live type scroll into shadow underneath the fixed rules.
            const d=Math.min(y,H-y-1);
            if(d<96||Math.min(x,W-1-x)<115)continue;
            const p=(y*W+x)*4;
            art.fill(0,p,p+3);
            art[p+3]=Math.round(255*(1-smooth((d-96)/54)));
        }
    }
    writeFileSync(join(dir,key+'.png'),colorPng(W,H,art));
}
console.log('Built the Exult credits and quotes frames, 285 glyphs and the SourceForge badge.');
