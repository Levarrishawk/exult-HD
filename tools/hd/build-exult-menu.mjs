// SPDX-License-Identifier: GPL-2.0-or-later
// node tools/hd/build-exult-menu.mjs data/exult.flx data/exult-menu
// The engine's own vector mark supplies both the inscription and the ankh.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {sharp} from './import-plates.mjs';
import {decodeFrame,flex,fingerprint,nearestPalette,indexedPng,colorPng} from './pack-io.mjs';

const [archive,target]=process.argv.slice(2);
const remaster=process.argv.includes('--remaster-logo');
assert(archive&&target,'Expected exult.flx and an output directory');
const file=readFileSync(archive);
const brand=readFileSync(new URL('../../docs/images/exult_logo_nice.svg',import.meta.url),'utf8');
const palette=flex(file,3).filter((_,i)=>!(i%2)).map(v=>Math.round(255*v/63));
assert.equal(palette.length,768);
const nearest=nearestPalette(palette);
const rows=['exult-launcher-4x-v1','# kind shape frame left above fnv1a'];
mkdirSync(join(target,'color'),{recursive:true});
function emit(kind,id,n,src,rgba){
    const width=src.w*8,height=src.h*8,key=kind+id+'_'+n;
    assert.equal(rgba.length,width*height*4,key);
    const indices=Buffer.alloc(width*height);
    for(let k=0;k<indices.length;++k){
        const i=4*k;
        if(rgba[i+3]<128){
            indices[k]=255;
            rgba.fill(0,i,i+4);
        }else{
            rgba[i+3]=255;
            indices[k]=nearest(rgba[i],rgba[i+1],rgba[i+2]);
        }
    }
    writeFileSync(join(target,key+'.png'),indexedPng(width,height,indices,palette));
    writeFileSync(join(target,'color',key+'.png'),colorPng(width,height,rgba));
    rows.push([kind,id,n,src.left,src.above,fingerprint(src.data).toString(16)].join(' '));
}
const svg=(w,h,body,k=8)=>Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+w*k+
    '" height="'+h*k+'" viewBox="0 0 '+w+' '+h+'">'+body+'</svg>');
const byte=x=>Math.max(0,Math.min(255,Math.round(x)));
const clamp=x=>Math.max(0,Math.min(1,x));
const raw=(pixels,width,height)=>sharp(pixels,{raw:{width,height,channels:4}});
const pixels=picture=>picture.ensureAlpha().raw().toBuffer();
const sq=x=>x*x;
let seed=731;
function random(){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/4294967296;
}

const width=2560,height=1600;
// Keep the outermost pixels black so the same plate fits the 320x200
// splash and the center of the larger, interactive 360x225 scene.
function night(){
    const bg=Buffer.alloc(width*height*4);
    for(let y=0;y<height;y++){
        for(let x=0;x<width;x++){
            const u=x/8-160,v=y/8-64,i=4*(y*width+x);
            const halo=Math.exp(-sq(u/26)-sq(v/26));
            const cloud=Math.exp(-sq(u/91)-sq((v-22)/52));
            const sweep=Math.sin(u*.075+Math.sin(v*.16))+Math.cos(u*.06-v*.095+Math.cos(u*.088+v*.06));
            const fleck=(random()+random()-1)*2;
            const air=cloud*(1+.07*sweep)*clamp((160-Math.abs(u))/28)*clamp(Math.min(y,height-y)/220);
            bg[i]=byte(air*(7+fleck+11*halo));
            bg[i+1]=byte(air*(19+fleck+31*halo));
            bg[i+2]=byte(air*(44+fleck+56*halo));
            bg[i+3]=255;
        }
    }
    return bg;
}

// An engraved celestial dial around the ankh. All coordinates below are
// in the original logical frame. Leave the live headings and footer clear.
function dial(){
    let art=`<defs>
      <linearGradient id="bronze" x2="0" y2="1">
        <stop stop-color="#815332"/><stop offset=".32" stop-color="#c28f4d"/>
        <stop offset=".5" stop-color="#fff1ac"/><stop offset=".64" stop-color="#ae7841"/>
        <stop offset="1" stop-color="#734328"/>
      </linearGradient>
      <linearGradient id="wire"><stop stop-color="#704222" stop-opacity="0"/>
        <stop offset=".3" stop-color="#cc8d45"/><stop offset=".55" stop-color="#ffdc91"/>
        <stop offset="1" stop-color="#975625"/>
      </linearGradient>
      <radialGradient id="spark"><stop stop-color="#fffffa"/><stop offset=".23" stop-color="#ddedff"/>
        <stop offset="1" stop-color="#76bcff" stop-opacity="0"/></radialGradient>
      <path id="star" d="M0 -4 L.49 -.58 3 0 .49 .58 0 4 -.49 .58 -3 0 -.49 -.58Z"/>
    </defs>`;
    for(let i=0;i<720;i++){
        const x=random()*308+6,y=random()*148+27,s=random()**5;
        const a=(.12+random()*.7)*clamp((151-Math.abs(x-160))/35)*clamp((72-Math.abs(y-100))/18);
        if(a<.03)continue;
        const tint=i%7?'#b8d9ff':'#ffdc9f';
        art+='<circle cx="'+x+'" cy="'+y+'" r="'+(.06+.23*s)+'" opacity="'+a+'" fill="'+tint+'"/>';
        if(s>.84&&i%2===0)art+='<use href="#star" transform="translate('+x+' '+y+') scale(.43)" fill="url(#spark)" opacity="'+a+'"/>';
    }
    art+='<g transform="translate(160 64)" fill="none">';
    for(const [r,w,opacity] of [[26,.12,.45],[28.1,.22,.62],[29.1,.1,.8],[32,.25,.8],[32.6,.11,.55]]){
        art+='<circle r="'+r+'" stroke="#cda873" stroke-width="'+w+'" opacity="'+opacity+'"/>';
    }
    for(let j=0;j<120;j++){
        const r=j%15===0?25:j%5===0?29.2:30.6;
        art+='<path transform="rotate('+j*3+')" d="M0 -31.72V-'+r+'" stroke="#e9c98e" opacity="'+
            (j%5?.47:.8)+'" stroke-width="'+(j%5?.12:.23)+'"/>';
    }
    for(let j=0;j<8;j++){
        art+=`<g transform="rotate(${j*45})">
          <path d="M-1.9 -31.9 0 -35.9 1.9 -31.9 0 -25Z" fill="#0c1b36" stroke="#bd925c" stroke-width=".25"/>
          <path d="M0 -34.8 1.3 -31.9 0 -27 -1.3 -31.9Z" fill="#b27a40"/>
          <path d="M0 -34.8 0 -27 -1.3 -31.9Z" fill="#ffe2a3"/>
          <path d="M-7 -22 Q0 -27 7 -22" stroke="#edd6a3" stroke-width=".12" opacity=".7"/>
        </g>`;
    }
    // Mirrored scrolls taper out into the star field.
    const wing=`<path d="M34 0L117 .01" stroke="url(#wire)" transform="translate(151 0) scale(-1 1)" stroke-width=".38"/>
      <path d="M33.2 -1.4 Q39 -1 44 -5.7 C49 -10.5 56 -8 54 -4.4 C52.9 -2.5 49.6 -4.1 51.3 -5.4
               C50.6 -3.9 53.4 -3.7 53.4 -5.5 C53.4 -8.4 48.2 -8.2 45.6 -5 Q40 -.5 33.2 -1.4Z
               M40 -1 Q45 -1 48 -3 Q51 -1 61 -1.5 Q56 -1 49 -1 Q45 -1.1 40 -1Z
               M35.4 -2 Q42 -4 43 -9 Q39 -8 38.7 -5.2 Q38 -3.5 35.4 -2Z
               M57 -2 Q70 -2 72 -4.4 Q76 -.7 95 -1.6 Q67 -.25 57 -2Z" fill="url(#bronze)"/>
      <path d="M36.1 -1.6 Q49 -3.5 54 -11 Q61 -3 78 -5.4" stroke="#d2a561" stroke-width=".2"/>
      <path d="M54 -13.6 55.3 -11 54 -8.4 52.7 -11Z M70 -4.5 72 -6 74 -4.5 72 -3Z" fill="#e7bc76"/>
      <path d="M61 -1.1 67 -3 61 -2.1 56 -1.2" fill="#f0ce85"/>`;
    for(const sign of [1,-1]){
        art+='<g transform="scale('+sign+' 1)">'+wing+'<g transform="scale(1 -1)">'+wing+'</g>'+
        '<path d="M83 0 89 -2.4 95 0 89 2.4Z" stroke="#c19562" stroke-width=".27" fill="#17284b"/>'+
        '<path d="M85 0 89 -1.1 93 0 89 1.1Z" fill="url(#bronze)"/>'+
        '<use href="#star" x="89" fill="#fff4cf"/></g>';
    }
    art+='</g>';
    // The lower rule separates the inscription from the command row.
    for(const sign of [1,-1]){
        art+=`<g transform="translate(160 173) scale(${sign} 1)" fill="url(#bronze)">
            <path d="M0 0L137 .01" transform="translate(137 0) scale(-1 1)" stroke="url(#wire)" stroke-width=".32"/>
            <path d="M0 -3.7 4 0 0 3.7Z M5 -1.9 10 0 5 1.9 6 0Z M14 0 21 -1.3 48 0 21 1.3Z"/>
            <path d="M0 -2.4 2.7 0 0 2.4Z" fill="#2a548c"/>
            <path d="M2 -3 C7 -3 8 -.5 15 -2 S24 -1.5 29 -1.6" stroke="#dab479" stroke-width=".2" fill="none"/>
            <circle cx="51" r=".54" fill="#e2b876"/>
        </g>`;
    }
    return svg(320,200,art);
}

// Light the original outlines with a narrow polished lip, a wider bevel
// and the dark blue cast shadow already drawn in Exult's vector original.
async function painting(){
    const mark=brand.replace(/width="[^"]+" height="[^"]+"/,'width="1536" height="1099"');
    const ink=sharp(Buffer.from(mark));
    const strip=async(top,height)=>sharp(await ink.clone().extract({left:0,top,width:1536,height}).png().toBuffer());
    const cross=await (await strip(0,535)).trim({threshold:1})
        .resize({height:390}).png().toBuffer();
    const size=await sharp(cross).metadata();
    const word=await (await strip(545,554)).trim({threshold:1})
        .resize({width:1456}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    const {width:w,height:h}=word.info;
    const finish=async layers=>{
        const sil=await sharp(cross).tint('#b4c8e4').png().toBuffer();
        return pixels(raw(night(),width,height).composite([
            {input:dial(),left:0,top:0},
            {input:sil,left:Math.round((width-size.width)/2),top:317},
            ...layers
        ]));
    };
    if(remaster){
        // The original bevel consumes three random samples per pixel before
        // night() and dial(). Preserve every star and fleck around the new mark.
        for(let i=0;i<w*h*3;++i)random();
        const {wordmark}=await import('./unified-wordmark.mjs');
        return finish(await wordmark());
    }
    const alpha=Buffer.alloc(w*h);
    for(let i=0;i<alpha.length;i++){
        const a=i*4;
        alpha[i]=byte(word.data[a+3]*clamp((word.data[a+2]-40)/97));
    }
    const field=sigma=>sharp(alpha,{raw:{width:w,height:h,channels:1}}).blur(sigma).greyscale().raw().toBuffer();
    const [edge,facet,wide]=await Promise.all([field(2),field(8),field(24)]);
    const value=(f,x,y)=>x<0||y<0||x>=w||y>=h?0:f[y*w+x]/255;
    const light=(f,x,y,t)=>value(f,x+t,y+t)-value(f,x-t,y-t);
    for(let y=0;y<h;y++){
        for(let x=0;x<w;x++){
            const i=y*w+x,p=4*i,a=alpha[i]/255,t=y/h;
            const noise=(random()+random()+random()-1.5);
            const gleam=light(edge,x,y,3),slope=light(facet,x,y,10),roll=light(wide,x,y,20);
            const rim=clamp((1-edge[i]/255)*3);
            const shine=22*Math.sin(.016*x+.011*y)+14*Math.sin(.026*x-.014*y);
            const shineTop=68*Math.exp(-sq((t-.17)/.22))+34*Math.exp(-sq((t-.86)/.15));
            const lit=gleam*39+Math.abs(gleam)*37+rim*62+slope*75+roll*18+noise*4;
            const face=shineTop+shine;
            const shadow=4+.25*shineTop+wide[i]*.09;
            word.data[p]=byte(a*(14+face*.68+lit)+(1-a)*shadow*.36);
            word.data[p+1]=byte(a*(44+face+lit)+(1-a)*shadow*.79);
            word.data[p+2]=byte(a*(117+face*1.36+lit)+(1-a)*(22+shadow*1.55));
        }
    }
    const wordPng=await raw(word.data,w,h).png().toBuffer();
    const left=(width-w)/2,top=834;
    const shade=await sharp(wordPng).blur(19).linear([0,0,0,.89],[0,0,2,0]).png().toBuffer();
    return finish([
        {input:shade,left,top:top+14},{input:wordPng,left,top}
    ]);
}
const main=await painting();
for(const [n,hash] of [[0,0x52fbe928],[1,0x12982408]]){
    const src=decodeFrame(flex(file,2),n,320);
    assert.equal(fingerprint(src.data),hash);
    // Lists with multiple rows and the mod picker need a quiet watermark.
    const out=n===0?main:main.map((c,i)=>i%4===3?255:byte(c*.21));
    emit('logo',2,n,src,out);
}
if(remaster){
    // Only the two registered logo frames change in the unified selector.
    console.log('Rendered the remaster splash and dimmed selector in',target);
    process.exit(0);
}

// Match the live font's line box, including the smaller punctuation and
// descenders. Both selection states use exactly the same coverage.
const masks=new Map();
async function letter(id,n,src){
    const w=8*src.w,h=8*src.h;
    const key=[n,w,h].join('/');
    if(!masks.has(key)){
        const label=svg(210,200,'<text x="18" y="148" font-family="Georgia" font-size="136" font-weight="bold" fill="white">&#'+n+';</text>',1);
        const cut=await sharp(label).trim({threshold:3}).png().toBuffer();
        const ys=[];
        src.pixels.forEach((v,i)=>{if(v!==255)ys.push(Math.floor(i/src.w));});
        const y0=Math.min(...ys)*8+2,y1=(Math.max(...ys)+1)*8-2;
        const l=w>24?1:0;
        const mask=await sharp(cut).resize(w-2*l,y1-y0,{fit:'fill'}).extend({
            left:l,right:l,top:y0,bottom:h-y1,background:'#00000000'
        }).extractChannel('alpha').raw().toBuffer();
        assert.equal(mask.length,w*h);
        masks.set(key,mask);
    }
    const mask=masks.get(key),out=Buffer.alloc(w*h*4);
    const metal=id%2?[[255,249,196],[255,196,79],[244,155,53],[255,226,145]]:
        id===18?[[214,235,255],[151,183,230],[124,157,210],[181,211,246]]:
            [[193,249,255],[96,197,233],[69,152,210],[170,229,250]];
    const cov=(x,y)=>x<0||y<0||x>=w||y>=h?0:mask[y*w+x]/255;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const i=y*w+x,k=Math.min(2.999,y/21),band=Math.floor(k),t=k-band;
        const light=52*(cov(x+2,y+3)-cov(x-2,y-3));
        if(mask[i]<128){
            if(cov(x-1,y-3)>.5)out[i*4+3]=255;
            continue;
        }
        for(let c=0;c<3;c++)out[4*i+c]=byte(metal[band][c]*(1-t)+metal[band+1][c]*t+light);
        out[4*i+3]=255;
    }
    return out;
}
const steel=`<defs>
  <linearGradient id="metal" x2=".25" y2="1">
    <stop stop-color="#ffffff"/><stop offset=".31" stop-color="#bed7f7"/><stop offset=".54" stop-color="#557bb0"/>
    <stop offset=".7" stop-color="#233763"/><stop offset="1" stop-color="#b4d5f8"/>
  </linearGradient>
  <linearGradient id="enamel" x2="1" y2="1">
    <stop stop-color="#bddfff"/><stop offset=".37" stop-color="#4674cb"/><stop offset=".78" stop-color="#142761"/>
    <stop offset="1" stop-color="#4398ef"/>
  </linearGradient></defs>`;
const arrow=svg(14,14,steel+`
  <path d="M.4 .4 12.9 9.4 7.1 9.5 3.6 13.3Z" fill="#020514" stroke="#020514" stroke-width=".85"/>
  <path d="M.54 .53 12.45 8.94 6.5 8.95 3.5 12.7Z" fill="url(#enamel)" stroke="#dfebff" stroke-width=".62"/>
  <path d="M.54 .53 6.5 8.95 3.5 12.7Z" fill="url(#metal)"/>
  <path d="M2.4 2.5 6.5 8.95 10.7 8.7 6.85 8Z" fill="#102349"/>`);
function horn(on){
    return svg(18,18,steel+`
      <g stroke-linejoin="round">
      <path d="M1.1 6.8H4.4L9.2 2.8Q10 2.3 10 3.4V14.5Q10 15.6 9.2 15L4.4 11.2H1Q.6 11 .6 9T1.1 6.8Z"
        fill="url(#metal)" stroke="#c4dbf8" stroke-width=".4"/>
      <path d="M4.3 6.8V11.15M8.9 4.4V13.7" stroke="#1c3051" stroke-width=".5"/>
      <path d="M5 7.1 8.6 4.4 8.6 6.4 5 8Z" fill="#e8f6ff"/>
      ${on?`<path d="M11.75 6 Q14 9 11.75 12M14 3.7 Q18.4 9 14 14.3" fill="none"
         stroke="#8ecbff" stroke-linecap="round" stroke-width="1.14"/>`:
        `<path d="M11.6 6.3 16.6 11.7M11.6 11.7 16.6 6.3" stroke="#731a19" stroke-linecap="round" stroke-width="2.15"/>
         <path d="M11.6 6 16.6 11.4M11.6 11.4 16.6 6" stroke="#ff7564" stroke-linecap="round" stroke-width="1.35"/>`}
      </g>`);
}

for(const [kind,id,n,hash,art] of [['arrow',5,0,0xaad18960,arrow],['sound',15,0,0x178a5b48,horn(false)],['sound',15,1,0x380096db,horn(true)]]){
    const src=decodeFrame(flex(file,id),n);
    assert.equal(fingerprint(src.data),hash);
    emit(kind,id,n,src,await pixels(sharp(art)));
}
for(const id of [18,19,20,21]){
    const font=flex(flex(file,29),id);
    for(let n=33;n<=126;n++){
        const src=decodeFrame(font,n);
        emit('glyph',id,n,src,await letter(id,n,src));
    }
}
writeFileSync(join(target,'launcher.txt'),rows.join('\n')+'\n');
console.log(rows.length-2,'launcher frames in',target);
