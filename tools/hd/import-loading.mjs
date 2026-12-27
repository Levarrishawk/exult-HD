// SPDX-License-Identifier: GPL-2.0-or-later
// Make the optional Black Gate HD plasma field and progress controls.
// The colors come from Exult's live loading palette, including the fade.
import {sharp} from './import-plates.mjs';
import {join} from 'node:path';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';

const [dest]=process.argv.slice(2);
assert(dest,'Usage: node tools/hd/import-loading.mjs OUTPUT_DIRECTORY');
mkdirSync(dest,{recursive:true});
const layers=[];
const raw={width:1280,height:800,channels:3};
const field=Buffer.alloc(raw.width*raw.height*3);

// Build a continuous phase field for the palette cycle. The low octaves
// keep the large clouds moving together. The finer ones break up edges
// without making individual pixels flash independently.
let seed=1992;
const lattice=Float32Array.from({length:65536},()=>{
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/2147483648-1;
});
const sample=(x,y)=>lattice[(x&255)+((y&255)<<8)];
const smooth=t=>t*t*(3-2*t);
function noise(x,y){
    const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j);
    return (sample(i,j)*(1-u)+sample(i+1,j)*u)*(1-v)+(sample(i,j+1)*(1-u)+sample(i+1,j+1)*u)*v;
}
function wisps(x,y,count){
    let val=0,amp=.65;
    for(let i=0;i<count;i++){
        val+=noise(x,y)*amp;
        [x,y]=[1.61*x-1.27*y+11.1,1.27*x+1.61*y+3.7];
        amp*=.53;
    }
    return val;
}
for(let y=0;y<raw.height;y++)for(let x=0;x<raw.width;x++){
    const z=x/196,t=y/196;
    const u=z+.92*wisps(z+20,t,4),v=t+.92*wisps(z,t-17,4);
    const m=wisps(u*1.15,v*1.15,6);
    const cloud=wisps(3.2*u+1.2*m,3.2*v+.7*m,6);
    const mist=wisps(9*z+2*cloud,9*t+2*m,5);
    const edge=(x/640-1)**2+(y/400-1)**2;
    const p=(y*raw.width+x)*3;
    // Red stores the palette position, green stores the local brightness.
    // Blue is unused. The opaque field occupies the first 800 rows.
    field[p]=Math.round(118+94*m+49*cloud+12*mist)&255;
    field[p+1]=Math.min(255,Math.round((193+29*cloud+18*mist)*(1-.28*edge)));
}
layers.push({input:field,raw,left:0,top:0});

// The marks use a separate strip for every numeral. No text is painted
// into the background and the game draws just one copy of each glyph.
const defs='<defs>'+
    '<linearGradient id="gold" x2="0" y2="1"><stop stop-color="#fff3b1"/><stop offset=".21" stop-color="#f6b443"/><stop offset=".48" stop-color="#9e4b0d"/><stop offset=".55" stop-color="#ffe08a"/><stop offset=".83" stop-color="#c78527"/><stop offset="1" stop-color="#5a2408"/></linearGradient>'+
    '<linearGradient id="ink" x2="0" y2="1"><stop stop-color="#fff1b3"/><stop offset=".4" stop-color="#ffdc79"/><stop offset=".72" stop-color="#edac42"/><stop offset="1" stop-color="#ffe392"/></linearGradient>'+
    '<linearGradient id="amber" x2="0" y2="1"><stop stop-color="#a54503"/><stop offset=".12" stop-color="#ffd345"/><stop offset=".25" stop-color="#fff08a"/><stop offset=".45" stop-color="#ffba1f"/><stop offset=".79" stop-color="#ef6504"/><stop offset="1" stop-color="#843300"/></linearGradient>'+
    '<radialGradient id="port"><stop stop-color="#fffed7"/><stop offset=".09" stop-color="#ffef79"/><stop offset=".26" stop-color="#ffb80a" stop-opacity=".81"/><stop offset="1" stop-color="#ff8900" stop-opacity="0"/></radialGradient>'+
    '<radialGradient id="gem" cx=".35" cy=".25" r=".72"><stop stop-color="#fff1bb"/><stop offset=".22" stop-color="#ee4b16"/><stop offset=".57" stop-color="#9c0807"/><stop offset=".86" stop-color="#540100"/><stop offset="1" stop-color="#ee4508"/></radialGradient>'+
    '<radialGradient id="shade"><stop stop-color="#120109" stop-opacity=".97"/><stop offset=".64" stop-color="#130206" stop-opacity=".69"/><stop offset="1" stop-color="#120105" stop-opacity="0"/></radialGradient></defs>';
async function patch(left,top,w,h,art){
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w*2+'" height="'+h*2+'" viewBox="0 0 '+w+' '+h+'">'+defs+art+'</svg>';
    const input=await sharp(Buffer.from(svg)).resize(w,h).png().toBuffer();
    layers.push({input,left,top});
}
function type(x,y,txt,size=50){
    return '<g font-family="Palatino Linotype, Georgia, serif" font-weight="bold" font-size="'+size+'" text-anchor="middle">'+
        '<text x="'+x+'" y="'+(y+2)+'" fill="#250600" stroke="#190500" stroke-width="3">'+txt+'</text>'+
        '<text x="'+x+'" y="'+y+'" fill="url(#ink)" stroke="#ffcd6b" stroke-width=".38">'+txt+'</text></g>';
}
const jewel='<path d="M-26 0L-11 -9L0 -24L11 -9L26 0L11 9L0 24L-11 9Z" fill="url(#gold)" stroke="#381302" stroke-width="2"/>'+
    '<circle r="15" fill="#5f2000" stroke="url(#gold)" stroke-width="3"/><circle r="11" fill="url(#gem)" stroke="#eda63d" stroke-width="2"/>';
const cap='<path d="M121 125C79 131 66 103 86 97C98 94 97 110 89 107C82 104 93 99 88 103M121 141C79 135 66 163 86 169C98 172 97 156 89 159C82 162 93 167 88 163" fill="none" stroke="url(#gold)" stroke-width="4"/>'+
    '<path d="M21 133Q67 128 87 117L100 133L87 149Q67 138 21 133" fill="url(#gold)" stroke="#6c3405"/>'+
    '<path d="M44 133L79 129V137Z" fill="#441602"/><g transform="translate(99 133)">'+jewel+'</g>';
const trim='<g transform="translate(-40)"><path d="M96 62L299 60L299 64Z" fill="#cd8331"/><path d="M256 62L272 55L299 62L272 69Z" fill="url(#gold)"/>'+
    '<path d="M298 62L307 54L315 62L307 70Z" fill="#f3bf55"/></g>';
function pair(part,width=1200){
    return part+'<g transform="translate('+width+' 0) scale(-1 1)">'+part+'</g>';
}
const shade='<ellipse cx="600" cy="105" rx="599" ry="104" fill="url(#shade)"/>';
const rim='<path d="M101 108H1099L1124 133L1099 158H101L76 133Z" fill="#160304" stroke="#170600" stroke-width="6"/>'+
    '<path d="M101 108H1099L1124 133L1099 158H101L76 133Z" fill="url(#gold)" stroke="#f1b259" stroke-width="1.4"/>'+
    '<rect x="108" y="113" rx="5" width="984" height="40" fill="#3a1303" stroke="#5a1e00" stroke-width="2"/>'+
    '<rect x="121" y="118" width="958" height="30" fill="#140507" stroke="#ecb25e" stroke-width="2"/>'+
    '<path d="M124 145H1076M124 121H1076" stroke="#644019" stroke-width="1"/>';
await patch(0,800,1200,220,shade+pair(trim)+type(512,76,'Loading HD artwork',44)+rim+pair(cap));
for(let n=0;n<=10;n++)await patch(n*44,1030,44,76,type(22,56,n===10?'%':String(n),n===10?42:48));
await patch(0,1120,952,24,'<rect width="952" height="24" fill="url(#amber)"/>');
await patch(1000,1100,80,64,'<ellipse cx="40" cy="32" rx="40" ry="32" fill="url(#port)"/><path d="M39 9L42 31L39 55L36 31Z" fill="#ffefac"/>');

await sharp({create:{width:1280,height:1200,channels:4,background:'#00000000'}}).composite(layers)
    .png({compressionLevel:8}).toFile(join(dest,'loading.png'));
