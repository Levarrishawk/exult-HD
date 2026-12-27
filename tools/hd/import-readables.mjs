// SPDX-License-Identifier: GPL-2.0-or-later
// Align the five painted backgrounds with the original live text windows.
// The game still owns pagination, character advances and the read flag.
import {sharp,sheets,fit} from './import-plates.mjs';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {decodeFrame,flex,fingerprint} from './pack-io.mjs';

const [dir,dest,game]=process.argv.slice(2);
assert(dir&&dest&&game,'Expected MASTERS SAMPLES BG_DIRECTORY');
mkdirSync(dest,{recursive:true});
const sheet=sheets(dir);
const gumps=readFileSync(join(game,'STATIC','GUMPS.VGA'));
const fonts=readFileSync(new URL('../../data/fonts_original.vga',import.meta.url));

async function register(id,hash,width,height,x,y){
    const f=decodeFrame(flex(gumps,id),0,320);
    assert.equal(fingerprint(f.data).toString(16),hash,'Unexpected reading panel '+id);
    assert.deepEqual([f.left,f.above,f.w,f.h],[0,0,x.at(-1)[1],y.at(-1)[1]]);
    const src=await fit(await sheet(String(id),width,height),x,y);
    const rgba=await src.raw().toBuffer();
    assert.equal(rgba.length,4*f.w*f.h*64);
    writeFileSync(join(dest,'gump'+id+'_0-'+hash+'.rgba'),rgba);
}
// The book and plaque have large transparent left bearings. The scroll's
// lower roll must clear the entire 118-row paragraph starting at y=31.
await register(32,'80aa9729',1806,871,[[0,0],[127,28],[959,166],[1806,307]],[[0,0],[871,148]]);
await register(55,'7b4185f7',1428,1102,[[0,0],[119,20],[263,42],[1262,200],[1414,224]],
    [[0,0],[150,25],[940,151],[1102,173]]);
await register(49,'f41fe110',1752,898,[[0,0],[1752,189]],[[0,0],[898,97]]);
await register(51,'2db27e41',1779,884,[[0,0],[185,28],[1779,207]],[[0,0],[884,103]]);
await register(50,'794f564f',1550,1014,[[0,0],[1550,194]],[[0,0],[1014,127]]);

// Lower case selects Britannian runes. Punctuation also encodes TH, EE,
// NG, EA and ST. Trace the distinct staves of the sign fonts, including
// their non-Latin Q, X and Y. The vertical bar is a word separator.
const runes={
    '(':'M0 16V0M0 3L10 8L0 13', ')':'M0 0L10 10L0 16M10 0L0 10L10 16',
    '*':'M5 10L0 5L5 0L10 5Z M0 16L5 10L10 16', '+':'M0 0L2.5 3L5 0L7.5 3L10 0M5 0V16',
    ',':'M0 0V16L5 12L10 16V0L5 4Z',
    a:'M0 16V0L10 7M0 6L10 13', b:'M0 16V0L10 4L0 8L10 12Z',
    c:'M0 0V16M0 8L10 16', d:'M0 16V0L10 16V0Z', e:'M0 16V0L5 6L10 0V16',
    f:'M0 16V0M0 5H4L6 2V0M0 10H7L10 7V0', g:'M0 0L10 16M10 0L0 16',
    h:'M0 16V0L10 5L0 10', i:'M5 0V16', j:'M5 0V16M5 0L10 4L5 8L0 4Z',
    k:'M0 0V16M0 8H5L10 11V16', l:'M0 16V0L10 5', m:'M0 16V0L10 8V0L0 8M10 0V16',
    n:'M5 0V16M0 4L10 12', o:'M0 16V0L5 2L10 0M0 7L5 9L10 7',
    p:'M0 0V16M0 8H6L10 5V0M6 8L10 11V16', q:'M0 16V0M0 8H6L10 5V0',
    r:'M0 16V0L10 5L0 10L10 16', s:'M0 0V10L10 6V16', t:'M5 16V0M0 4L5 0L10 4',
    u:'M0 16V0L10 5V16', v:'M0 16L5 0L10 16', w:'M0 16V0L10 6M0 7L10 13M10 0V16',
    x:'M5 0V16M0 16L5 10L10 16', y:'M0 16V0L10 5V16M0 6L10 11M5 8V16',
    z:'M5 0V16M0 0L5 6L10 0'
};
function stave(ch,w,h){
    const thick=h>130?16:12;
    const path=runes[ch].replace(/([\d.]+)/g,(v,_,i,s)=>{
        const cmd=s[i-1];
        return (cmd==='M'||cmd==='L'||cmd==='H'?thick/2+(w-thick)*v/10:thick/2+(h-thick)*v/16).toFixed(2);
    });
    return '<path d="'+path+'" fill="none" stroke="black" stroke-width="'+thick+
        '" stroke-linejoin="round" stroke-linecap="round"/>';
}

// Set type inside each original advance. Preserve the built-in font's
// capital height, x-height and descender space independently.
function bounds(page,ch,w,h){
    if(!page){
        const tall=h===176, pad=tall?13:10;
        const height=tall?143:96, top=tall?6:5;
        if(ch==='|'||ch==='.'||ch===':'){
            const dot=tall?19:14;
            return [Math.floor((w-dot)/2),ch==='|'?height/2|0:ch===':'?top+height/3|0:top+height-dot,
                dot,ch===':'?Math.floor(height*2/3):dot];
        }
        if(ch==='-')return [pad,Math.floor(height/2),w-2*pad,tall?14:10];
        return [pad,top,w-2*pad,height];
    }
    const [top,bottom]=({
        "'":[1,12],'"':[1,12],'.':[25,32],',':[25,40],':':[10,32],';':[10,40],
        '-':[19,23],'+':[11,30],'=':[12,26],'_':[34,38],'~':[10,17],
        '^':[0,12],'*':[1,16],'\u0060':[1,9],'(':[0,39],')':[0,39],
        '[':[0,39],']':[0,39],'{':[0,39],'}':[0,39],'|':[0,40],Q:[1,38]
    })[ch]??[/[acegmnopqrsuvwxyz]/.test(ch)?10:1,/[gjpqy]/.test(ch)?41:32];
    let margin=w>=32?3:2;
    if("!.,:;'|i".includes(ch))margin=4;
    const y=Math.round(top*1.13);
    return [margin,y,w-2*margin,Math.round(bottom*1.13)-y];
}

for(const id of [1,3,6,4]){
    const rows=['exult-bg-read-font-'+id+'-4x-v1'];
    let archive=flex(fonts,id);
    if(archive.toString('ascii',0,4)==='font')archive=archive.subarray(8);
    const page=id===4;
    for(let c=33;c<=126;c++){
        const f=decodeFrame(archive,c),ch=String.fromCharCode(c);
        if(!f.pixels.some(v=>v!==255)||(!page&&ch==='/'))continue;
        assert.deepEqual([f.left,f.above,f.h],page?[0,4,6]:id===1?[0,19,22]:[0,13,14]);
        const [x,y,w,h]=bounds(page,ch,f.w*8,f.h*8);
        assert(w>0&&h>0&&x>=0&&y>=0&&x+w<=f.w*8&&y+h<=f.h*8,ch);
        let alpha;
        if(!page&&runes[ch]){
            const svg='<svg width="'+w+'" height="'+h+'">'+stave(ch,w,h)+'</svg>';
            alpha=await sharp(Buffer.from(svg)).extractChannel(3).raw().toBuffer();
        }else{
            const face=page?'Cambria':id===1?'Trebuchet MS':'Cambria';
            const svg='<svg width="340" height="320"><text x="24" y="235" font-family="'+face+
                '" font-size="216" font-weight="'+(page?'normal':'bold')+'">&#'+(ch==='|'&&!page?46:c)+';</text></svg>';
            const glyph=await sharp(Buffer.from(svg)).trim({threshold:4}).png().toBuffer();
            alpha=await sharp(glyph).resize(w,h,{fit:'fill'}).extractChannel(3).raw().toBuffer();
        }
        const bits=Buffer.alloc(f.w*f.h*8);
        for(let j=0;j<h;j++)for(let i=0;i<w;i++){
            if(alpha[j*w+i]>=100)bits[(y+j)*f.w+((x+i)>>3)]|=128>>((x+i)%8);
        }
        assert(bits.some(Boolean),ch);
        rows.push([c,f.w,fingerprint(f.data).toString(16),bits.toString('hex')].join(' '));
    }
    writeFileSync(join(dest,'read-font-'+id+'.txt'),rows.join('\n')+'\n');
    console.log('Font',id,rows.length-1,'glyphs');
}

