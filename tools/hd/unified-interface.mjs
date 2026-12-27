// SPDX-License-Identifier: GPL-2.0-or-later
// The SI interface is assembled in a private staging area. Original SI
// gumps.txt remains the authority for the Jawbone, teeth and checkmark.
import assert from 'node:assert/strict';
import {copyFileSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {flex,layout,decodeFrame,fingerprint,daylight,indexedPng,colorPng} from './pack-io.mjs';
import {dialoguePortrait} from './dialogue-portraits.mjs';

const fonts=['gump-font','spell-font','read-font-1','read-font-3','read-font-4','read-font-6'];
const read=(pack,name)=>readFileSync(join(pack,name+'.txt'),'utf8').trim().split(/\r?\n/);
const header=name=>'exult-si-'+name+'-4x-v1';
const signature=f=>fingerprint(Buffer.concat([f.data,Buffer.from([f.w,f.h,f.above])]));
const resources=new Set(['exui','browser','badge','journal']);
const key=(kind,id,n)=>kind+id+'_'+n+'.png';
function sources(game,flx) {
    const data=file=>readFileSync(join(game,'STATIC',file));
    const gumps=data('GUMPS.VGA'), paper=data('PAPERDOL.VGA'), pointers=data('POINTERS.SHP');
    const bar=readFileSync(new URL('../../data/shortcutbar.vga',import.meta.url));
    const engine=readFileSync(flx);
    function shape(kind,id) {
        if(kind==='pointer')return pointers;
        if(kind==='shortcut')return flex(bar,id);
        if(resources.has(kind))return flex(engine,id);
        return flex(kind==='doll'||kind==='paper'?paper:gumps,id);
    }
    const builtin=flex(engine,29), local=data('FONTS.VGA');
    const letter=(file,id,n)=>signature(decodeFrame(flex(file,id),n));
    return {shape,paper,palette:daylight(data('PALETTES.FLX')),
        glyph:(id,n)=>[letter(builtin,id,n),letter(local,id,n)]};
}

// Named shapes from BG_Game/SI_Game and the two spellbook layouts.
// Never transplant the BG party illustrations, maps or title screens.
function target(kind,id) {
    if(resources.has(kind)||['pointer','shortcut','paper','doll'].includes(kind))return id;
    if(kind==='button'&&id===2)return;
    if(id<=17)return id;
    if(id===22)return 18;
    if(id>=24&&id<=53)return id-5;
    if(id===55||id===56)return id-6;
    if(id>=69&&id<=71)return id-18;
}

export function buildInterface(game,bg,pack,flx) {
    const {shape,paper,palette,glyph}=sources(game,flx);
    const speech=read(bg,'speech');
    assert.equal(speech[0],'exult-bg-speech-4x-v1');
    speech[0]=header('speech');
    for(let i=3;i<speech.length-1;++i) {
        const row=speech[i].split(' ');
        const [original,local]=glyph(+row[0],+row[1]);
        assert.equal(+row[2],original,'Unexpected built-in speech glyph');
        row[3]=String(local);
        speech[i]=row.join(' ');
    }
    writeFileSync(join(pack,'speech.txt'),speech.join('\n')+'\n');
    for(const name of fonts) {
        const rows=read(bg,name);
        assert.equal(rows[0],'exult-bg-'+name+'-4x-v1');
        rows[0]=header(name);
        writeFileSync(join(pack,name+'.txt'),rows.join('\n')+'\n');
    }

    const records=[header('controls'),'# kind SI-shape frame left above fnv1a'];
    const registered=new Set();
    let shared=0, native=0;
    function emit(kind,id,n,source) {
        const file=key(kind,id,n);
        if(registered.has(file))return;
        const frame=decodeFrame(shape(kind,id),n,354);
        const hash=fingerprint(frame.data).toString(16);
        if(frame.pixels.every(c=>c===255))return;
        if(source && source[5]===hash && +source[3]===frame.left && +source[4]===frame.above) {
            const from=key(kind,source[1],n);
            for(const dir of ['','color'])copyFileSync(join(bg,dir,from),join(pack,dir,file));
            ++shared;
        } else {
            // Retain the SI labels, spell order, cursor anchor, silhouettes
            // and live palette slots. Both planes originate from SI here.
            const {width,height,indexed,colors}=dialoguePortrait(frame,palette);
            writeFileSync(join(pack,file),indexedPng(width,height,indexed,palette));
            writeFileSync(join(pack,'color',file),colorPng(width,height,colors));
            ++native;
        }
        registered.add(file);
        records.push([kind,id,n,frame.left,frame.above,hash].join(' '));
    }
    for(const name of ['controls','gumps']) {
        const [version,...rows]=read(bg,name);
        assert.equal(version,'exult-bg-'+name+'-4x-v1');
        for(const line of rows.filter(s=>s && !s.startsWith('#'))) {
            const source=line.split(/\s+/);
            const [kind,from,n]=source;
            if(kind==='chart')continue;
            const id=target(kind,+from);
            if(id==null)continue;
            // BG overlays imported paperdolls with a second archive.
            // Some of the extra elements have no SI slot at all.
            if(kind==='doll' && (id>=paper.readUInt32LE(84)||!paper.readUInt32LE(132+8*id)||
                +n>=layout(flex(paper,id)).count))continue;
            emit(kind,id,+n,source);
        }
    }
    for(let id=0;id<paper.readUInt32LE(84);++id) {
        if(id===123||!paper.readUInt32LE(132+8*id))continue;
        const {count}=layout(flex(paper,id));
        for(let n=0;n<Math.min(count,32);++n)emit('doll',id,n);
    }
    writeFileSync(join(pack,'controls.txt'),records.join('\n')+'\n');
    console.log('SI interface',shared,'matching frames and',native,'SI-specific frames');
}

export function verifyInterface(game,pack,flx) {
    const {shape,glyph}=sources(game,flx);
    const speech=read(pack,'speech');
    assert.equal(speech[0],header('speech'));
    assert.equal(speech.at(-1),'end');
    const letters=new Set();
    for(const line of speech.slice(3,-1)) {
        const [id,n,builtin,local]=line.split(' ',4).map(Number);
        assert.deepEqual([builtin,local],glyph(id,n));
        letters.add(id+'_'+n);
    }
    assert.equal(letters.size,158);
    for (const font of fonts)assert.equal(read(pack,font)[0],header(font));
    const [version,...rows]=read(pack,'controls');
    assert.equal(version,header('controls'));
    const seen=new Set(), counts={};
    for(const row of rows.filter(s=>s&&!s.startsWith('#'))) {
        const [kind,i,f,x,y,hash]=row.split(' '), id=+i,n=+f;
        const raw=decodeFrame(shape(kind,id),n,354);
        const file=key(kind,id,n);
        assert(!seen.has(file)&&raw.left===+x&&raw.above===+y&&fingerprint(raw.data)===parseInt(hash,16),file);
        for(const dir of ['','color']) {
            const path=join(pack,dir,file);
            assert(existsSync(path),file);
            const bytes=readFileSync(path);
            assert(bytes.readUInt32BE(16)===raw.w*8 && bytes.readUInt32BE(20)===raw.h*8,file);
        }
        seen.add(file);
        counts[kind]=(counts[kind]??0)+1;
    }
    assert.equal(counts.pointer,49);
    assert(!seen.has('pointer0_48.png'));
    for (const file of ['pointer0_49','gump38_0','gump37_1','gump42_0','gump27_0','gump49_0','paper123_0','journal16_0'])
        assert(seen.has(file+'.png'),file);
    console.log('SI speech glyphs',letters.size,'interface frames',seen.size,counts);
}
