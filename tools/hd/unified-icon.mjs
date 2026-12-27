// SPDX-License-Identifier: GPL-2.0-or-later
// Vector counterpart to the launcher's blue celestial dial. All sizes are
// drawn individually so the small Windows caption icon has a clear silhouette.
import {mkdirSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {sharp} from './import-plates.mjs';

const root=resolve(import.meta.dirname,'../..');
const previews=join(root,'.hd-work','unified-icon');
mkdirSync(previews,{recursive:true});
const sizes=[16,20,24,32,40,48,64,96,128,256];
function crest(size) {
    const tiny=size<=24, large=size>=64;
    const rotate=(count,art)=>Array.from({length:count},(_,i)=>
        '<g transform="rotate('+360*i/count+' 128 128)">'+art(i)+'</g>').join('');
    const dial=rotate(8,i=>{
        const point=i%2?10:2;
        return '<path d="M112 24L128 '+point+' 144 24 128 40Z" fill="url(#gold)" stroke="#381905" stroke-width="2"/>'+
            '<path d="M116 24L128 '+(point+3)+'V38Z" fill="#fff0a6"/>'+
            '<path d="M140 24L128 '+(point+3)+'V38Z" fill="#ac590b"/>'+
            '<path d="M116 24H140L128 38Z" fill="#663109"/>'+
            (large?'<path d="M121 24L128 15 135 24 128 35Z" fill="url(#gem)" stroke="#fff4b4"/>'+
            '<path d="M124 24L128 17 132 24Z" fill="#d2fdff"/>':'');
    });
    const marks=rotate(64,i=>i%8===0?'':'<path d="M128 28V'+(i%4?32:37)+'" stroke="#ffdfa2" stroke-width="'+(i%4?1.2:2.5)+'"/>');
    const ankh='M108 116C96 104 86 85 86 73C86 48 105 34 128 34C151 34 170 48 170 73C170 87 159 105 148 116'+
        'Q175 115 199 110L195 142Q168 138 141 138Q141 176 149 207L128 219L107 207Q115 176 115 138'+
        'Q88 138 61 142L57 110Q81 115 108 116Z M128 107C139 96 147 84 147 72C147 60 139 54 128 54'+
        'C117 54 109 60 109 72C109 84 117 96 128 107Z';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="1024" height="1024">'+
    '<defs>'+
    '<linearGradient id="gold" x1="0" y1="0" x2=".65" y2="1">'+
    '<stop stop-color="#a5590e"/><stop offset=".19" stop-color="#fff6ac"/><stop offset=".36" stop-color="#ffd36b"/>'+
    '<stop offset=".54" stop-color="#995011"/><stop offset=".74" stop-color="#ffe796"/><stop offset="1" stop-color="#984509"/></linearGradient>'+
    '<linearGradient id="silver" x2=".8" y2="1">'+
    '<stop stop-color="#a5d4ff"/><stop offset=".25" stop-color="white"/><stop offset=".43" stop-color="#96b3e1"/>'+
    '<stop offset=".55" stop-color="white"/><stop offset=".72" stop-color="#bfdaff"/><stop offset="1" stop-color="#f9ffff"/></linearGradient>'+
    '<radialGradient id="blue" cx=".38" cy=".27" r=".74"><stop stop-color="#318af1"/><stop offset=".48" stop-color="#103e97"/>'+
    '<stop offset=".86" stop-color="#071948"/><stop offset="1" stop-color="#020b20"/></radialGradient>'+
    '<linearGradient id="gem" x2="0" y2="1"><stop stop-color="#8cfaff"/><stop offset=".45" stop-color="#0686de"/>'+
    '<stop offset=".65" stop-color="#113484"/><stop offset="1" stop-color="#4ecfff"/></linearGradient>'+
    '<path id="ankh" fill-rule="evenodd" d="'+ankh+'"/></defs>'+
    '<g transform="translate(128 128) scale('+(tiny?1.095:1)+') translate(-128 -128)">'+
    '<circle cx="128" cy="128" r="112" fill="url(#gold)" stroke="#3c1c0b" stroke-width="4"/>'+
    '<circle cx="128" cy="128" r="'+(tiny?98:103)+'" fill="url(#blue)" stroke="#592901" stroke-width="2"/>'+
    (large?'<circle cx="128" cy="128" r="108" fill="none" stroke="#fff1a4" stroke-width="1.3"/>'+
        '<circle cx="128" cy="128" r="92" fill="none" stroke="#ddb16c" opacity=".8"/>'+marks+
        rotate(8,()=>'<path d="M128 127L88 49Q128 74 168 49Z" fill="#68c5ff" opacity=".085"/>'+
            '<path d="M108 51Q128 64 148 51" fill="none" stroke="#92cfff" opacity=".34"/>'):'')+
    (!tiny?dial:'')+'</g>'+
    '<g transform="translate(128 128) scale('+(tiny?1.09:.91)+') translate(-128 -128)" stroke-linejoin="round">'+
    '<use href="#ankh" fill="#021036" stroke="#02091e" transform="translate(0 4)" stroke-width="7"/>'+
    '<use href="#ankh" stroke="#4b6596" stroke-width="4" fill="url(#silver)"/>'+
    '<use href="#ankh" fill="'+(tiny?'#f5fcff':'url(#silver)')+'" stroke="#effdff" stroke-width="2"/>'+
    (!tiny?'<path d="M59 112L74 124L69 133L63 140Z M197 112L183 124L194 140Z M128 128L140 139Q141 177 148 206L128 217Z" fill="#2e5089" opacity=".67"/>'+
        '<path d="M60 112Q92 119 112 117L128 125L73 125Z M144 117L196 112L183 124L128 125Z M115 139L128 129L128 201L109 206Z" fill="white" opacity=".7"/>'+
        '<path d="M62 141L73 126L128 126L115 136Z M194 141L182 126L128 126L141 136Z M109 206L128 200L147 206L128 217Z" fill="#6b8dc3"/>'+
        '<path d="M88 76C87 50 107 35 128 35C152 35 169 50 169 75C158 32 99 32 88 76Z" fill="#fff"/>'+
        '<path d="M90 86Q88 96 109 116L121 118Q102 103 90 86Z M164 86Q159 103 147 116L135 118Q151 106 164 86Z" fill="#5672a4"/>'+
        '<path d="M128 108L144 126L128 144L112 126Z" fill="url(#gold)" stroke="#67340d" stroke-width="2"/>'+
        '<path d="M128 114L138 126L128 138L118 126Z" fill="url(#gem)" stroke="#fff2a0"/>'+
        '<path d="M128 116L121 126H128Z" fill="white"/>':'')+'</g></svg>';
}

// A bottom-up BGRA DIB with a 1-bit AND mask for the smaller Win32 sizes.
function dib(n,rgba) {
    const stride=4*Math.ceil(n/32), mask=40+n*n*4;
    const bytes=Buffer.alloc(mask+stride*n);
    bytes.writeUInt32LE(40); bytes.writeUInt32LE(n,4); bytes.writeUInt32LE(n*2,8);
    bytes.writeUInt16LE(1,12); bytes.writeUInt16LE(32,14);
    bytes.writeUInt32LE(n*n*4,20);
    for(let y=0;y<n;++y)for(let x=0;x<n;++x) {
        const i=4*((n-1-y)*n+x),j=40+4*(y*n+x);
        bytes[j]=rgba[i+2]; bytes[j+1]=rgba[i+1]; bytes[j+2]=rgba[i]; bytes[j+3]=rgba[i+3];
        if(!rgba[i+3])bytes[mask+y*stride+(x>>3)]|=128>>(x%8);
    }
    return bytes;
}
const header=Buffer.alloc(6+16*sizes.length),frames=[];
header.writeUInt16LE(1,2);header.writeUInt16LE(sizes.length,4);
let offset=header.length;
for(const [i,size] of sizes.entries()) {
    const pic=sharp(Buffer.from(crest(size))).resize(size,size).ensureAlpha();
    const png=await pic.clone().png().toBuffer();
    writeFileSync(join(previews,'crest-'+size+'.png'),png);
    const image=size>=96?png:dib(size,await pic.raw().toBuffer());
    const e=6+16*i;
    header[e]=header[e+1]=size%256;
    header.writeUInt16LE(1,e+4);header.writeUInt16LE(32,e+6);
    header.writeUInt32LE(image.length,e+8);header.writeUInt32LE(offset,e+12);
    frames.push(image);offset+=image.length;
}
writeFileSync(join(root,'win32/ultima-vii-hd.ico'),Buffer.concat([header,...frames]));
console.log('Ultima VII HD icon sizes',sizes.join(', '));
