// SPDX-License-Identifier: GPL-2.0-or-later
// Generate a standalone Serpent Isle pack using local game installations
// and a completed Black Gate pack. All output keys belong to SI.
import assert from 'node:assert/strict';
import {copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {flex, gameIdentity, daylight, layout, decodeFrame, fingerprint, indexedPng,
    colorPng, nearestPalette, render} from './pack-io.mjs';
import {figure} from './figures.mjs';
import {grassTiles,roadTiles} from './terrain.mjs';
import {coastTints,waveIds} from './coast.mjs';
import {dialoguePortrait} from './dialogue-portraits.mjs';
import {serpentPortraitFrame} from './serpent-portraits.mjs';
import {earthShrineShape} from './great-earth-serpent.mjs';
import {dragonShape} from './white-dragon.mjs';
import {castleChart,castleFigure,castleResidents,castleShape,repaintCastle} from './shaminos-castle.mjs';
import {furnaceFigure,furnaceResidents,furnaceShape,repaintFurnace} from './furnace.mjs';
import {forestFigure,forestResidents,forestShape,repaintForest} from './great-northern-forest.mjs';
import {repaintWesternForest,westernForestShape} from './western-forest.mjs';
import {cliffLayout,cliffSurface} from './ice-cliffs.mjs';
import {ruinShape,waterfall} from './waterfalls-and-ruins.mjs';
import {storyActor,storyResidents,storyShape,storySprite} from './serpent-actors.mjs';
import {swimmingTurtle,turtleRise} from './sea-turtle.mjs';
import {serpentShot,serpentEffect,weatherParticle} from './serpent-effects.mjs';
import {environmentalShape,silverTree} from './serpent-environment.mjs';
import {questArtifact,questChart,repaintBook} from './quest-artifacts.mjs';
import {iceFieldShape,iceCaveShape,repaintIceCaves} from './ice-dragon-caves.mjs';
import {iceTints,isIce,serpentTerrain} from './serpent-terrain.mjs';
import {architectureBrush} from './architecture.mjs';
import {floorTints} from './floors.mjs';
import {monitorPeer,monitorShape} from './monitor.mjs';
import {interiorPeer,interiorShape,repaintFurniture} from './monitor-interiors.mjs';
import {monitorFigure,monitorResidents} from './monitor-residents.mjs';
import {trimSpecks} from './residents.mjs';
import {trialPeer,trialShape} from './knights-test.mjs';
import {trialCreature} from './trial-creatures.mjs';
import {fawnPeer,fawnShape} from './fawn.mjs';
import {fawnFigure,fawnResidents} from './fawn-residents.mjs';
import {moonshadePeer,moonshadeShape} from './moonshade.mjs';
import {moonshadeInterior,repaintMoonshade} from './moonshade-interiors.mjs';
import {moonshadeFigure,moonshadeResidents} from './moonshade-residents.mjs';
import {freedomPeer,freedomShape} from './freedom.mjs';
import {freedomFigure,freedomResidents} from './freedom-residents.mjs';
import {dreamPeer,dreamShape} from './dream-realm.mjs';
import {dreamFigure,dreamResidents} from './dream-residents.mjs';
import {monkPeer,monkShape} from './monk-isle.mjs';
import {monkFigure,monkResidents} from './monk-residents.mjs';
import {bullShape} from './sleeping-bull.mjs';
import {bullFigure,bullResidents} from './bull-residents.mjs';
import {goblinPeer,goblinShape} from './goblin-camp.mjs';
import {goblinFigure,goblinResidents} from './goblin-residents.mjs';
import {gwaniPeer,gwaniShape} from './gwani.mjs';
import {gwaniFigure,gwaniResidents} from './gwani-residents.mjs';
import {skullPeer,skullShape,skullSprite} from './skullcrusher.mjs';
import {skullFigure,skullResidents} from './skullcrusher-residents.mjs';
import {spinePeer,spineShape} from './spinebreaker.mjs';
import {spineFigure,spineResidents} from './spinebreaker-residents.mjs';
import {cryptPeer,cryptShape} from './isle-of-crypts.mjs';
import {mazeShape} from './maze.mjs';
import {lairPeer,lairShape} from './aram-dol.mjs';
import {domainPeer,domainShape} from './fiends-domain.mjs';
import {outpostShape,outpostSprite} from './abandoned-outpost.mjs';
import {fangShape} from './serpents-fang.mjs';
import {mageFigure,mageResidents,mageShape,jawboneLayer} from './mad-mage.mjs';
import {highwayShape} from './serpent-highway.mjs';
import {balanceShape} from './temple-of-balance.mjs';
import {emotionShape} from './temple-of-emotion.mjs';
import {logicShape} from './temple-of-logic.mjs';
import {disciplineShape} from './temple-of-discipline.mjs';
import {ethicalityShape} from './temple-of-ethicality.mjs';
import {enthusiasmShape} from './temple-of-enthusiasm.mjs';
import {toleranceFigure,toleranceResidents,toleranceShape} from './temple-of-tolerance.mjs';

const [game,blackGate,pack,target] = process.argv.slice(2);
assert(game && blackGate && pack && target,
    'Usage: node tools/hd/build-si.mjs SERPENT_ISLE BLACK_GATE BG_PACK OUTPUT_DIRECTORY');
const read = file => readFileSync(join(game,'STATIC',file));
const bg = file => readFileSync(join(blackGate,'STATIC',file));
const identity = gameIdentity(read('INITGAME.DAT'));
assert(['SERPENT ISLE','SILVER SEED'].includes(identity), 'Expected Serpent Isle or Silver Seed');
assert(['ULTIMA7','FORGE'].includes(gameIdentity(bg('INITGAME.DAT'))), 'Expected The Black Gate or Forge of Virtue');
const palette = daylight(read('PALETTES.FLX'));
assert(palette.equals(daylight(bg('PALETTES.FLX'))), 'The two daylight palettes differ');
const fallback = nearestPalette(palette);
const tinted = Buffer.from(palette);
for (const [index,color] of [...coastTints,...floorTints]) tinted.writeUIntBE(color,index*3,3);
const tfa = read('TFA.DAT'), bgTfa = bg('TFA.DAT');
const key = (id,n) => id+'_'+n;
const header = type => 'exult-si-'+type+'-4x-v1';
const out = file => join(target,file);
const lines = file => readFileSync(file,'utf8').trim().split(/\r?\n/);
if (existsSync(out('frames.txt')))
    assert.equal(lines(out('frames.txt'))[0],header('indexed'),'Refusing to replace a different game pack');

function manifest(file,type) {
    const [version,...rows] = lines(join(pack,file));
    assert.equal(version,'exult-bg-'+type+'-4x-v1',file);
    const entries = new Map();
    for (const line of rows) {
        if (!line.trim() || line.trimStart().startsWith('#')) continue;
        const [id,n,left,above,hash,...options] = line.trim().split(/\s+/);
        const k = key(+id,+n);
        assert(!entries.has(k),file+' duplicate '+k);
        entries.set(k,{left:+left,above:+above,hash:parseInt(hash,16),options});
    }
    return entries;
}

// Keep the source data for the second check against the original BG
// archive. A matching number or a matching manifest hash alone is unsafe.
function inventory(bytes, width=256) {
    const frames = new Map();
    for (let id=0; id<bytes.readUInt32LE(84); ++id) {
        if (!bytes.readUInt32LE(132+8*id)) continue;
        const shape = flex(bytes,id), {count,flat} = layout(shape);
        for (let n=0; n<count; ++n) {
            const src = decodeFrame(shape,n,width);
            if (!flat && src.pixels.every(c=>c===255)) continue;
            frames.set(key(id,n),{...src,id,n,flat,hash:fingerprint(src.data)});
        }
    }
    return frames;
}

// Only reviewed changes of shape number. The blond Avatar skins duplicate
// the default shapes. SI moves Batlin and retains his original animation.
const remap = new Map([[1028,721],[1029,989],[318,482],[248,665]]);
// The horse, crosspieces, smaller carvings and serpent heads changed
// order. Leave SI's unique prows to the carving brush below.
const prowFrames = new Map([[4,5],[5,4],[6,7],[7,6],[12,20],[13,21],[20,8],[21,10],[24,12],[25,13]]);
// The cave bend and the slotted stone wall duplicate these BG frames.
const ruinPeers = new Map([['774_17',[393,2]],['845_1',[845,0]]]);
function reusable(src, original, entries, sprite) {
    if (sprite && weatherParticle(src.id,src.n)) return null;
    if (!sprite && (repaintFurniture(src.id,src.n)||repaintMoonshade(src.id,src.n)||
        repaintCastle(src.id,src.n)||repaintFurnace(src.id,src.n)||repaintForest(src.id,src.n)||
        repaintWesternForest(src.id,src.n)||repaintIceCaves(src.id,src.n)||repaintBook(src.id,src.n))) return null;
    const peer = sprite ? null : monitorPeer(src.id,src.n) ?? interiorPeer(src.id,src.n) ??
        trialPeer(src.id,src.n) ?? fawnPeer(src.id,src.n) ?? moonshadePeer(src.id,src.n) ??
        freedomPeer(src.id,src.n) ?? dreamPeer(src.id,src.n) ?? monkPeer(src.id,src.n) ??
        goblinPeer(src.id,src.n) ?? gwaniPeer(src.id,src.n) ?? skullPeer(src.id,src.n) ??
        spinePeer(src.id,src.n) ?? cryptPeer(src.id,src.n) ?? lairPeer(src.id,src.n) ??
        domainPeer(src.id,src.n) ?? ruinPeers.get(key(src.id,src.n));
    const id = sprite ? src.id : peer?.[0] ?? remap.get(src.id) ?? src.id;
    const n = !sprite && src.id===248 ? prowFrames.get(src.n) ?? src.n : peer?.[1] ?? src.n;
    const k = key(id,n), row = entries.get(k);
    if (!row) return null;
    const from = original.get(k);
    assert(from && row.hash===from.hash && row.left===from.left && row.above===from.above,
        'Black Gate pack does not match its source archive at '+k);
    if (from.flat!==src.flat || from.w!==src.w || from.h!==src.h ||
        from.left!==src.left || from.above!==src.above) return null;
    if (!from.pixels.equals(src.pixels)) {
        // The wave brush omits the 8x8 registration block underneath
        // the foam. SI uses index 80 where BG used 81 in this block.
        if (sprite || !waveIds.includes(id) ||
            !from.pixels.every((c,i)=>src.pixels[i]===(c===81?80:c))) return null;
    }
    // In translucent shapes, high indices are commands instead of colors.
    if (!sprite && ((bgTfa[3*id+2]^tfa[3*src.id+2])&128)) return null;
    return {k,options:row.options};
}

const world = inventory(read('SHAPES.VGA'));
const sprites = inventory(read('SPRITES.VGA'),320);
const faces = inventory(read('FACES.VGA'),320);
const shared = manifest('frames.txt','indexed'), effects = manifest('sprites.txt','sprites');
const gaps = ['archive\tshape\tframe\twidth\theight\tterrain_uses\tfirst_x\tfirst_y\tcategory'];
const rows = type => [header(type),'# shape frame left above fnv1a tiles samples mode surface animation'];
const frames = rows('indexed'), spriteRows = rows('sprites'), faceRows = rows('faces');
const npcRows = [header('npc'),'# npc shape frame left above fnv1a tiles samples mode'];
const record = (src,options) =>
    [src.id,src.n,src.left,src.above,src.hash.toString(16),...options].join(' ');

function save(name,art,colors=palette) {
    const {width,height,indexed} = art;
    writeFileSync(out(name),indexedPng(width,height,indexed,colors));
    if (art.colors) writeFileSync(out('color/'+name),colorPng(width,height,art.colors));
}

// Expand the original map so the next pass can be prioritized by visible
// terrain use. IFIX, IREG, scripted objects and actor poses are separate.
const chunks=read('U7CHUNKS'), map=read('U7MAP');
assert.equal(map.length,144*512);
const cliffs=cliffLayout();
const byTile = new Map([...world.values()].filter(f=>f.id<1024).map(f=>[f.id+1024*f.n,f]));
for (let m=0; m<map.length/2; ++m) {
    const start=map.readUInt16LE(2*m)*512, s=m>>8;
    const x=(s%12)*256+(m&15)*16, y=(s/12|0)*256+((m>>4)&15)*16;
    for (let i=0; i<256; ++i) {
        const f=byTile.get(chunks.readUInt16LE(start+2*i)&32767);
        if (!f) continue;
        if (!f.uses) { f.x=x+(i&15); f.y=y+(i>>4); f.uses=0; }
        if (!f.flat) cliffs.place(f,x+(i&15),y+(i>>4));
        ++f.uses;
    }
}
mkdirSync(out('color'),{recursive:true});
const tints=new Map(lines(join(pack,'tints.txt')).filter(Boolean).map(line=>{
    const [slot,hex]=line.split(/\s+/);
    return [+slot,parseInt(hex,16)];
}));
const winterPalette=Buffer.from(tinted);
for (const [slot,rgb] of iceTints) {
    tints.set(slot,rgb);
    winterPalette.writeUIntBE(rgb,3*slot,3);
}
writeFileSync(out('tints.txt'),Array.from(tints,([slot,rgb])=>
    slot+' '+rgb.toString(16).padStart(6,'0')+'\n').join(''));
// Snow and exposed stone share a sheet at the cave entrances. Recover
// the nearest daylight tone for the uncovered portion of tinted tiles.
const nearestTint=nearestPalette(winterPalette);
const rockInk=Array.from({length:224},(_,i)=>nearestTint(...palette.subarray(3*i,3*i+3)));

// SI's four additional clothed skins use the same shoulder and pose
// anchors. Keep the variants separate in the head cache, including backs.
const variants = [
    {key:'chestnut',hairRamp:102,hair:[0x1e100e,0x432319,0x916043],shadow:0x391910,mid:0x854226,lit:0xc68256},
    {key:'ebony',hairRamp:0,hair:[0x0c0a10,0x221b21,0x544452],shadow:0x502819,mid:0xa36139,lit:0xe2a668}
];

const worldFrame=(shape,frame)=>world.get(key(shape,frame));
cliffs.addSummits(read,worldFrame);
const falls=waterfall(worldFrame,palette);
const tree=silverTree(worldFrame,palette);
const turtle=swimmingTurtle(worldFrame,palette);
// The mage's reaching pose contains a transform pixel. Exult's actor
// painter needs sampled opacity to retain the HD pose through that path.
const actorSurface=({id,n})=>id===401&&n===9?'spirit':undefined;
function newShape(src) {
    const {id,n,hash}=src;
    if (id>=1024 && id<=1029)
        return {sample:figure(src,id%2 ? 989 : 721,n,palette,undefined,variants[(id-1024)>>1])};
    const border=cliffs.border(src);
    if (border) return {sample:cliffSurface(src,border),surface:id===197||id===931?'ground':'glacier'};
    const cave=iceCaveShape(src,palette);
    if (cave) return cave;
    if (isIce(src)) return iceFieldShape(src,palette);
    if (id===248)
        return {sample:architectureBrush(src,n,hash,665,palette),surface:'solid',highColors:n===16 || n===17};
    const actor=storyActor(src) ?? monitorFigure(src,palette) ?? fawnFigure(src,palette) ??
        moonshadeFigure(src,palette) ?? trialCreature(src,palette) ?? freedomFigure(src,palette) ??
        dreamFigure(src,palette) ?? monkFigure(src,palette) ?? bullFigure(src,palette) ??
        goblinFigure(src,palette) ?? gwaniFigure(src,palette) ?? skullFigure(src,palette);
    if (actor) return {sample:actor,actor:true,surface:actorSurface(src)};
    return serpentShot(src,palette) ?? environmentalShape(src,palette) ?? tree(src) ??
        storyShape(src,palette) ?? turtle(src) ?? questArtifact(src,palette) ??
        falls(src) ?? ruinShape(src,palette) ??
        westernForestShape(src,palette) ?? forestShape(src,palette) ??
        furnaceShape(src,palette) ?? castleShape(src,palette) ??
        dragonShape(src,palette) ?? earthShrineShape(src,palette) ??
        toleranceShape(src,palette) ?? enthusiasmShape(src,palette) ??
        ethicalityShape(src,palette) ?? disciplineShape(src,palette) ??
        logicShape(src,palette,worldFrame) ?? emotionShape(src,palette) ??
        balanceShape(src,palette,worldFrame) ?? highwayShape(src,palette) ??
        mageShape(src,palette) ?? fangShape(src,palette) ??
        moonshadeInterior(src,palette) ?? monitorShape(src,palette) ??
        interiorShape(src,palette) ?? fawnShape(src,palette) ??
        trialShape(src,palette,worldFrame) ?? moonshadeShape(src,palette,worldFrame) ??
        freedomShape(src,palette) ?? dreamShape(src,palette) ?? monkShape(src,palette) ??
        bullShape(src,palette) ?? goblinShape(src,palette) ?? gwaniShape(src,palette) ??
        skullShape(src,palette) ?? spineShape(src,palette) ?? cryptShape(src,palette) ??
        mazeShape(src,palette) ?? lairShape(src,palette) ?? domainShape(src,palette) ??
        outpostShape(src,palette);
}

function build(archive, sources, original, entries, output) {
    const sprite=archive==='SPRITES', prefix=sprite?'sprite':'';
    let reused=0, added=0, terrain=0, enhanced=0;
    for (const [k,src] of sources) {
        const {id,n,hash}=src, name=prefix+k+'.png';
        const match=reusable(src,original,entries,sprite);
        terrain+=src.uses ?? 0;
        if (match) {
            for (const sub of match.options.includes('rgb') ? ['','color/'] : [''])
                copyFileSync(join(pack,sub+prefix+match.k+'.png'),out(sub+name));
            output.push(record(src,match.options));
            ++reused;
        } else if (src.flat && !sprite) {
            const tile=falls(src) ?? serpentTerrain(src,id,n,hash);
            if (!tile) continue;
            const tiles=tile.tiles ?? (id===24 ? roadTiles : grassTiles);
            const art=render(src,tile.sample,tiles,1,tile.tint,undefined,tile.highColors);
            assert(!art.indexed.includes(255),k+' transparent terrain');
            if (tile.ice && tile.mixedIce) {
                for (let p=0;p<art.indexed.length;p++) {
                    const c=art.indexed[p];
                    if (!iceTints.has(c)) art.indexed[p]=rockInk[c];
                }
            }
            save(name,art,tile.ice?winterPalette:tile.tint?tinted:palette);
            output.push(record(src,tile.tint?[tiles,1,'tint']:[tiles]));
            ++added;
        } else {
            const shape=sprite?skullSprite(src,palette) ?? outpostSprite(src,palette) ??
                castleChart(src,palette) ?? questChart(src,palette) ??
                turtleRise(src,palette) ?? storySprite(src,palette) ?? serpentEffect(src,palette):newShape(src);
            if (!shape) continue;
            const samples=shape.tint?1:2;
            const art=render(src,shape.sample,1,samples,shape.tint,fallback,shape.highColors);
            if (shape.actor) trimSpecks(art.width,art.height,art.indexed,art.colors);
            save(name,art,shape.tint?tinted:palette);
            const options=[1,samples,shape.tint?'tint':'rgb'];
            // hd_pack.h reads the surface before the animation. A bare
            // cycle token in the surface column silently loses animation.
            if (shape.surface||art.cycle) options.push(shape.surface??'ground');
            if (art.cycle) options.push(art.allColors?'cycle-all':'cycle');
            output.push(record(src,options));
            ++added;
        }
        src.built=true;
        enhanced+=src.uses ?? 0;
    }
    const missing=[...sources.values()].filter(f=>!f.built);
    for (const f of missing) f.fill=f.flat && f.pixels.every(c=>c===f.pixels[0]);
    missing.sort((a,b)=>Number(a.fill)-Number(b.fill) || (b.uses??0)-(a.uses??0));
    for (const f of missing) {
        const category=f.fill?'solid fill '+f.pixels[0]:sprite?'effect':f.flat?'tile':'shape';
        gaps.push([archive,f.id,f.n,f.w,f.h,f.uses??0,f.x??'',f.y??'',category].join('\t'));
    }
    console.log(archive+': '+reused+' reused, '+added+' new, '+missing.length+' classic');
    if (terrain) console.log('Matched terrain placements: '+enhanced+' / '+terrain);
}
build('SHAPES',world,inventory(bg('SHAPES.VGA')),shared,frames);
build('SPRITES',sprites,inventory(bg('SPRITES.VGA'),320),effects,spriteRows);
// Personal art is keyed by both NPC and body. Leave empty poses and
// reflected poses to the engine, just as for the shared world frames.
const rosters=[monitorResidents,fawnResidents,moonshadeResidents,freedomResidents,dreamResidents,
    monkResidents,bullResidents,goblinResidents,gwaniResidents,skullResidents,spineResidents,mageResidents,
    toleranceResidents,castleResidents,furnaceResidents,forestResidents,storyResidents];
// Yelinda has two body shapes under the same NPC number.
const residents=rosters.flatMap(roster=>[...roster]);
assert.equal(new Set(residents.map(pair=>pair.join('_'))).size,residents.length);
for (const [npc,id] of residents) {
    for (let n=0;n<32;n++) {
        const k=key(id,n),src=world.get(k);
        if (!src) continue;
        assert(src.built,'Missing shared pose '+k);
        const sample=storyActor(src,npc) ?? monitorFigure(src,palette,npc) ?? fawnFigure(src,palette,npc) ??
            moonshadeFigure(src,palette,npc) ?? freedomFigure(src,palette,npc) ??
            dreamFigure(src,palette,npc) ?? monkFigure(src,palette,npc) ?? bullFigure(src,palette,npc) ??
            goblinFigure(src,palette,npc) ?? gwaniFigure(src,palette,npc) ?? skullFigure(src,palette,npc) ??
            spineFigure(src,palette,npc) ?? mageFigure(src,palette,npc) ?? toleranceFigure(src,palette,npc) ??
            castleFigure(src,palette,npc) ?? furnaceFigure(src,palette,npc) ?? forestFigure(src,palette,npc);
        const art=render(src,sample,1,2,false,fallback);
        trimSpecks(art.width,art.height,art.indexed,art.colors);
        save('npc'+npc+'_'+k+'.png',art);
        const options=[1,2,'rgb'];
        if(actorSurface(src))options.push(actorSurface(src));
        npcRows.push(npc+' '+record(src,options));
    }
}
console.log('NPCs: '+(npcRows.length-2)+' poses for '+residents.length+' SI appearances');
// The open jawbone is assembled from GUMPS.VGA. Its teeth have fixed
// offsets and a different frame order from the world tooth-count poses.
const windows=read('GUMPS.VGA'),gumpRows=[header('gumps'),'# kind shape frame left above fnv1a'];
// The checkmark is a separate button with a pressed state. Reuse a
// painting only when both games and the local BG manifest agree.
const check=flex(windows,2),originalCheck=flex(bg('GUMPS.VGA'),2);
const buttons=existsSync(join(pack,'gumps.txt'))?lines(join(pack,'gumps.txt')):[];
for(let n=0;n<2;n++) {
    const src={...decodeFrame(check,n),id:2,n},hash=fingerprint(src.data).toString(16);
    const row=['button',2,n,src.left,src.above,hash].join(' '),name='button2_'+n+'.png';
    if(check.equals(originalCheck)&&buttons[0]==='exult-bg-gumps-4x-v1'&&buttons.includes(row)
        &&['','color/'].every(dir=>existsSync(join(pack,dir+name)))) {
        for(const dir of ['','color/'])copyFileSync(join(pack,dir+name),out(dir+name));
    } else save(name,render(src,jawboneLayer(src,palette),1,2,false,fallback));
    gumpRows.push(row);
}
for(const [id,count] of [[56,1],[57,18]]) {
    const shape=flex(windows,id);
    assert.equal(layout(shape).count,count);
    for(let n=0;n<count;n++) {
        const src={...decodeFrame(shape,n),id,n};
        const art=render(src,jawboneLayer(src,palette),1,2,false,fallback);
        save('gump'+key(id,n)+'.png',art);
        gumpRows.push(['gump',id,n,src.left,src.above,fingerprint(src.data).toString(16)].join(' '));
    }
}
console.log('GUMPS: '+(gumpRows.length-2)+' on-demand layers');
for (const [k,src] of faces) {
    // The spectral Earth Serpent uses only live translucency slots.
    const serpent=serpentPortraitFrame(src,palette,fallback);
    if(serpent) {
        save('face'+k+'.png',serpent);
        faceRows.push(record(src,[1,2,serpent.colors?'rgb':'indexed']));
        continue;
    }
    if (src.w>256) {
        gaps.push(['FACES',src.id,src.n,src.w,src.h,0,'','','full screen'].join('\t'));
        continue;
    }
    save('face'+k+'.png',dialoguePortrait(src,palette));
    faceRows.push(record(src,[1,2,'rgb']));
}
console.log('FACES: '+(faceRows.length-2)+' original-art enhancements');
for (const [file,contents] of [['identity.txt',[identity]],['sprites.txt',spriteRows],['faces.txt',faceRows],
    ['npcs.txt',npcRows],['gumps.txt',gumpRows],['gaps.tsv',gaps],['frames.txt',frames]])
    writeFileSync(out(file),contents.join('\n')+'\n');
console.log(identity+' built in '+target);
