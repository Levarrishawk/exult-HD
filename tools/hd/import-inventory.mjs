// SPDX-License-Identifier: GPL-2.0-or-later
// Convert the local inventory paintings into supersampled, registered plates.
// Only this import step uses Sharp. Never bake in the Avatar, inventory or values.
import {sharp,sheets,fit} from './import-plates.mjs';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {decodeFrame,flex,fingerprint} from './pack-io.mjs';

const [dir,dest]=process.argv.slice(2);
assert(dir&&dest,'Usage: node tools/hd/import-inventory.mjs MASTERS SAMPLES');
mkdirSync(dest,{recursive:true});
const save=(name,hash,data)=>writeFileSync(join(dest,name+'-'+hash+'.rgba'),data);
const sheet=sheets(dir);
const pack=await fit(await sheet('backpack',1491,1055),[[13,0],[1483,147]],[[6,0],[1045,104]]);
save('gump10_0','ce32b7f0',await pack.raw().toBuffer());
const chest=await fit(await sheet('chest',1622,970),[[21,0],[1601,117]],[[17,0],[950,70]]);
save('gump22_0','37fca2f9',await chest.raw().toBuffer());
const panel=await fit(await sheet('panel',1205,1306),[[15,0],[227,26],[1165,129],[1188,133]],[[8,0],[1297,144]]);
save('paper123_0','33cd70fa',await panel.raw().toBuffer());
const stats=await fit(await sheet('stats',1240,1269),[[28,0],[203,26],[1175,129],[1203,133]],
    [[17,0],[145,15],[412,44],[590,64],[764,84],[1023,113],[1249,136]]);
// The English words are part of frame 47. The original font still paints
// the changing values at x=123 and the name in the shallow top compartment.
const labels=['Strength','Dexterity','Intelligence','Combat','Magic','Hits','Mana','Exp','Level','Training'];
const lines=[17,26,35,46,55,67,76,86,95,104];
const text=labels.map((label,i)=>'<text x="256" y="'+(lines[i]*8+50)+'">'+label+':</text>').join('');
const svg='<svg width="1064" height="1088"><g font-family="Georgia" font-size="67" font-weight="bold" fill="#21120c">'+text+'</g></svg>';
save('gump47_0','5c8852cf',await stats.composite([{input:Buffer.from(svg)}]).raw().toBuffer());

const buttons=await sheet('buttons',1983,793);
const icons=[
    [2,21,21,'543e2777','e552a4ce'],[7,17,9,'96c8c3b7','c4a209a6'],
    [24,17,13,'6250274d','12ce69e8'],[25,17,13,'d49346a7','a3fd1773'],
    [46,25,23,'df849350','9b74fe10']
];
for(const [i,[id,w,h,up,down]] of icons.entries())for(let n=0;n<2;n++){
    const k=i*2+n,left=Math.floor((k%5)*396.6),top=k<5?0:397;
    const tile=await buttons.clone().extract({left,top,width:396,height:396}).png().toBuffer();
    const clean=await sharp(tile).trim({threshold:32}).png().toBuffer();
    const sample=await sharp(clean).resize(w*8,h*8,{fit:'fill'}).raw().toBuffer();
    save('button'+id+'_'+n,n?down:up,sample);
}

// Fit each letter into the original font cell. Lining numerals keep the
// live columns level. Retain a little room for descenders in proper names.
// The "original" Exult setting selects the bundled font. The GOG archive
// is only used for "disabled" and can have different encoded glyphs.
const font=flex(readFileSync(new URL('../../data/fonts_original.vga',import.meta.url)),2);
const rows=['exult-bg-gump-font-4x-v1'];
for(let ch=33;ch<127;ch++){
    const src=decodeFrame(font,ch);
    if(src.h!==8||src.w>9||src.left!==0||src.above!==6||src.pixels.some(k=>k!==0&&k!==255))continue;
    const figure=ch>=48&&ch<=57;
    const s='<svg width="144" height="96"><text x="16" y="68" font-family="'+(figure?'Cambria':'Georgia')+
        '" font-weight="bold" font-size="'+(figure?72:66)+'">&#'+ch+';</text></svg>';
    const layer=await sharp(Buffer.from(s)).ensureAlpha().extractChannel(3).raw().toBuffer();
    let x0=144,x1=-1;
    for(let k=0;k<layer.length;k++)if(layer[k]>=100){
        x0=Math.min(x0,k%144);
        x1=Math.max(x1,k%144);
    }
    assert(x0<=x1,String.fromCharCode(ch));
    const bits=Buffer.alloc(src.w*64);
    const width=Math.min(x1-x0+(figure?12:9),src.w*8-5),left=Math.floor((src.w*8-width)/2);
    for(let y=0;y<64;y++)for(let x=0;x<width;x++){
        const u=x0+Math.floor((x+.5)*(x1-x0+1)/width),v=y+(figure?15:18);
        if(layer[v*144+u]>=106)bits[y*src.w+((x+left)>>3)]|=128>>((x+left)%8);
    }
    assert(bits.some(Boolean));
    rows.push([ch,src.w,fingerprint(src.data).toString(16),bits.toString('hex')].join(' '));
}
writeFileSync(join(dest,'gump-font.txt'),rows.join('\n')+'\n');
