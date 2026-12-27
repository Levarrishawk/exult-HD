// SPDX-License-Identifier: GPL-2.0-or-later
import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {decodeFrame, fingerprint, flex, gameIdentity, daylight, nearestPalette, render, indexedPng, colorPng} from './pack-io.mjs';
import {architectureBrush} from './architecture.mjs';
import {decodeCompanion} from './test-image-utils.mjs';

const read = (dir,file) => readFileSync(join(dir,file));
const lines = (dir,file) => read(dir,file).toString().trimEnd().split(/\r?\n/);
const archive = (dir,file) => read(join(dir,'STATIC'),file);
const dataRows = rows => rows.filter(s => s.trim() && !s.trimStart().startsWith('#'));
function rows(dir,file,version) {
    const [header,...rest] = lines(dir,file+'.txt');
    assert.equal(header,version+'-4x-v1',dir+'/'+file);
    return dataRows(rest).map(line=>line.trim().split(/\s+/));
}

// The December Trinsic snapshot predates the 8x-to-4x carved-surface
// correction. Only re-render the known quarter-size failure, in staging.
// Future paintings with correct coverage pass through untouched.
export function checkCarvings(game,pack,repair=false) {
    const shapes=archive(game,'SHAPES.VGA');
    const palette=daylight(archive(game,'PALETTES.FLX')), fallback=nearestPalette(palette);
    let total=0, restored=0;
    for(const [id,frames] of [[696,[1]],[1011,[1]],[897,[0,1]],[847,[3,4,5,7,8,10,11,13,14]],
                             [333,[0]],[964,[0,1,2,3,4]],[1002,[0,1]]]) for(const n of frames) {
        const name=id+'_'+n+'.png', source=decodeFrame(flex(shapes,id),n);
        const coverage=()=>{
            const image=decodeCompanion(read(pack,'color/'+name),name);
            let filled=0, visible=0;
            for(let y=0;y<source.h;++y)for(let x=0;x<source.w;++x) {
                if(source.pixels[y*source.w+x]===255)continue;
                ++visible;
                if(image.pixel(x*8+4,y*8+4)&255)++filled;
            }
            return filled/visible;
        };
        const ratio=coverage();
        if(repair && ratio>.20 && ratio<.31) {
            const brush=architectureBrush(source,n,fingerprint(source.data),id,palette);
            const {width,height,indexed,colors}=render(source,brush,1,2,false,fallback,false);
            writeFileSync(join(pack,name),indexedPng(width,height,indexed,palette));
            writeFileSync(join(pack,'color',name),colorPng(width,height,colors));
            ++restored;
        }
        assert((repair?coverage():ratio)>.90,'Carved surface coverage lost in '+name);
        ++total;
    }
    console.log(total,'BG carved furniture frames checked,',restored,'refreshed');
}

export function verifyPack({id,game,identity},pack,previous) {
    assert.equal(gameIdentity(archive(game,'INITGAME.DAT')),identity,game);
    if (id==='si') assert.equal(lines(pack,'identity.txt')[0],identity);
    const header='exult-'+id+'-';
    const indexed=new Set(readdirSync(pack)), color=new Set(readdirSync(join(pack,'color')));
    const seen=new Set();
    let rgb=0;
    for (const [file,type,source,prefix] of [
        ['frames','indexed','SHAPES',''],['npcs','npc','SHAPES','npc'],
        ['sprites','sprites','SPRITES','sprite'],['faces','faces','FACES','face']]) {
        const vga=archive(game,source+'.VGA');
        const entries=rows(pack,file,header+type);
        assert(entries.length, file);
        if (previous && existsSync(join(previous,file+'.txt'))) {
            const key=r=>r.slice(0,file==='npcs'?3:2).join('_');
            const fullColor=r=>r[file==='npcs'?8:7]==='rgb';
            const incoming=new Map(entries.map(r=>[key(r),fullColor(r)]));
            for (const old of rows(previous,file,header+type)) {
                assert(incoming.has(key(old)) && (!fullColor(old) || incoming.get(key(old))),
                    'Would drop installed coverage for '+file+' '+key(old));
            }
        }
        for (const row of entries) {
            const npc=file==='npcs' ? row.shift()+'_' : '';
            const [shape,n,x,y,hash,,,mode]=row;
            const key=prefix+npc+shape+'_'+n+'.png';
            assert(!seen.has(key) && indexed.has(key), 'Duplicate or missing '+key);
            seen.add(key);
            const bytes=id==='bg' && file==='faces' && shape==='5000'
                ? readFileSync(new URL('../../data/bg/mr_faces.shp',import.meta.url)) : flex(vga,+shape);
            const f=decodeFrame(bytes,+n,320);
            assert(f.left===+x && f.above===+y && fingerprint(f.data)===parseInt(hash,16),'Wrong source '+key);
            if (mode==='rgb') { assert(color.has(key),'Missing color/'+key); ++rgb; }
        }
    }
    rows(pack,'gumps',header+'gumps');
    if (id==='bg') {
        for (const file of ['controls','avatars','lights','menu','rolls']) rows(pack,file,header+file);
        for (const file of ['speech.txt','loading.png','gump-font.txt','spell-font.txt']) assert(indexed.has(file),file);
    }
    const [min,minRGB] = id==='bg' ? [18723,14347] : [21066,16152];
    assert(seen.size>=min && rgb>=minRGB,'Regression from verified '+id+' baseline');
    console.log(identity,seen.size,'verified frames,',rgb,'full-color');
}

// Use SI's own keys. Share a role only when both original frames have the
// same number, registration, encoding, pixels, transform interpretation
// and compatible paint. No BG assets or archives are needed at runtime.
export function sharedMaterials(bg,si,bgPack,siPack) {
    const output=['exult-si-lights-4x-v1','# shape frame fnv1a material'];
    const roles=new Map(rows(bgPack,'lights','exult-bg-lights').map(([id,n,hash,role])=>[id+'_'+n,{hash,role}]));
    const tfa=[bg,si].map(g=>archive(g.game,'TFA.DAT'));
    const totals={};
    for (const [name,type,file] of [['frames','indexed','SHAPES.VGA'],['sprites','sprites','SPRITES.VGA']]) {
        const sprites=name==='sprites';
        const [first,second]=[bg,si].map(g=>archive(g.game,file));
        const peers=new Map(rows(bgPack,name,'exult-bg-'+type).map(r=>[r[0]+'_'+r[1],r]));
        for (const row of rows(siPack,name,'exult-si-'+type)) {
            const [id,n,,,hash]=row, key=id+'_'+n;
            if (peers.get(key)?.join(' ')!==row.join(' ')) continue;
            if (!sprites && ((tfa[0][3*id+2]^tfa[1][3*id+2])&128)) continue;
            const a=decodeFrame(flex(first,+id),+n,320), b=decodeFrame(flex(second,+id),+n,320);
            if (a.w!==b.w || a.h!==b.h || !a.data.equals(b.data) || !a.pixels.equals(b.pixels)) continue;
            const material=roles.get(key);
            const role=sprites?'sprite':material?.hash===hash?material.role:'shared';
            output.push([id,n,hash,role].join(' '));
            totals[role]=(totals[role]??0)+1;
        }
    }
    console.log('SI source matches',totals);
    writeFileSync(join(siPack,'lights.txt'),output.join('\n')+'\n');
}

// Validate against the installed SI pack alone. A subsequent BG-only
// refresh must not change which materials an existing SI install accepts.
export function verifyMaterials(pack) {
    const world=rows(pack,'frames','exult-si-indexed');
    const sprites=rows(pack,'sprites','exult-si-sprites');
    const fingerprints=entries=>new Map(entries.map(r=>[r[0]+'_'+r[1],r[4]]));
    const archives=[fingerprints(world),fingerprints(sprites)];
    const seen=new Set();
    let lights=0, walls=0, effects=0;
    for (const [id,frame,hash,role] of rows(pack,'lights','exult-si-lights')) {
        const sprite=role==='sprite', key=id+'_'+frame;
        const record=(sprite?'sprite':'world')+key;
        assert(!seen.has(record),'Duplicate material '+record);
        seen.add(record);
        assert.equal(archives[Number(sprite)].get(key),hash,'Missing or stale '+record);
        if (sprite) ++effects;
        else if (role==='wall') ++walls;
        else if (role!=='shared') {
            assert(['lamp','candle','torch','hearth','sconce'].includes(role),role);
            ++lights;
        }
    }
    assert(lights && walls && effects,'Incomplete SI materials');
    console.log('SI verified materials:',seen.size-effects,'world,',effects,'sprites,',walls,'walls,',lights,'lights');
}
