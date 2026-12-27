// SPDX-License-Identifier: GPL-2.0-or-later
// Node 22.15+. Build the pilot locally from an installed copy of BG/FoV.
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { flex, gameIdentity, daylight, fingerprint, decodeFrame, indexedPng, colorPng, nearestPalette, render } from './pack-io.mjs';
import { buildInventory } from './inventory.mjs';
import { strict as assert } from 'node:assert';
import { architecture, architectureBrush, lightingSurface, lightManifest } from './architecture.mjs';
import { canopy } from './trees.mjs';
import { grass, cobbles, roadTiles, grassTiles } from './terrain.mjs';
import { pavingFrames, paving } from './paving.mjs';
import { roofFrames } from './rooftops.mjs';
import { sections, isSeal } from './sections.mjs';
import { panelFrames } from './panels.mjs';
import { cryptFrames } from './crypt.mjs';
import { orreryFrames } from './orrery.mjs';
import { gardenFrames } from './garden.mjs';
import { transportFrames } from './transport.mjs';
import { miscFrames, seatMarker } from './misc.mjs';
import { remainsFrames } from './remains.mjs';
import { alternateFrames,alternateArt } from './alternates.mjs';
import { spellTiles,spellTile,overlaySprites,overlayArt } from './spells.mjs';
import { deltaIds, delta, current, riverGap, rockyBank } from './coast.mjs';
import { groundFrames, ground } from './tracks.mjs';
import { dirt, dirtFrames } from './dirt.mjs';
import { roadside, roadsideFrames } from './roadside.mjs';
import { coast, coastFrames, coastTints, surfIds, waveIds, surf, breaker, bubbles } from './coast.mjs';
import { marshPlant, plantFrames } from './wetlands.mjs';
import { figure } from './figures.mjs';
import { bgParty } from './bg-party.mjs';
import { residents, residentArt, trimSpecks } from './residents.mjs';
import { workers, workerArt } from './workers.mjs';
import { court, courtArt } from './court.mjs';
import { fellowship, storyBodies, fellowshipArt } from './fellowship.mjs';
import { britain, britainArt } from './britain.mjs';
import { jhelom, jhelomArt } from './jhelom.mjs';
import { islands, islandArt } from './islands.mjs';
import { pawsHold, pawsHoldArt } from './paws-hold.mjs';
import { terfinVesper, terfinVesperArt } from './terfin-vesper.mjs';
import { den, denArt } from './buccaneers-den.mjs';
import { skara, skaraArt } from './skara-brae.mjs';
import { ferryman } from './ferryman.mjs';
import { capital, capitalArt } from './capital.mjs';
import { outlying, islandResident } from './outlying.mjs';
import { destard, retreatAndDestardArt } from './destard.mjs';
import { yew, yewArt } from './yew.mjs';
import { coveMinoc, coveMinocArt } from './cove-minoc.mjs';
import { townBodies,townArt } from './townsfolk.mjs';
import { waterfrontFrames } from './waterfront.mjs';
import { floorFrames, floorBrush, floorTiles, floorTints, raisedFloors } from './floors.mjs';
import { caveFloors, caveGround, caveSpan } from './cave-floors.mjs';
import { cavernFrames, cavernWall } from './cave-walls.mjs';
import { dungeonProps, dungeonArt } from './dungeon-props.mjs';
import { magicShapes, spellSprites, magicBrush, spriteSurface, liveAmmo } from './magic.mjs';
import { furnitureFrames } from './furniture.mjs';
import { tabletopFrames } from './tabletop.mjs';
import { decorationFrames } from './decorations.mjs';
import { ornamentFrames } from './ornaments.mjs';
import { fixtureFrames } from './fixtures.mjs';
import { tradeFrames } from './trade.mjs';
import { farmFrames, farmBrush } from './farm.mjs';
import { wildlifeFrames, wildlife } from './wildlife.mjs';
import { creatureFrames, creature } from './creatures.mjs';
import { undeadFrames, undead } from './undead.mjs';
import { giantsFrames, giant } from './giants.mjs';
import { dragonsFrames, dragon } from './dragons.mjs';
import { fountain } from './fountain.mjs';
import { equipment, equipmentFrames } from './equipment.mjs';
import { artifacts, artifactBrush, artifactColors } from './artifacts.mjs';
import { isGenerator, paintGuardian } from './guardian.mjs';
import {cliffs,cliffBrush,paintHighlands} from './mountains.mjs';
import {wildernessFrames,wilderness,meadowFrames,wildflowers} from './wilderness.mjs';
import {maritimeFrames} from './maritime.mjs';
import {etherealVoid, voidTiles} from './ethereal-void.mjs';
import {sharedActor, sharedBodies} from './shared-actors.mjs';
import {dialoguePortrait,paintedPortrait} from './dialogue-portraits.mjs';

const [, , game, target] = process.argv;
assert(game && target, 'Usage: node tools/hd/build.mjs GAME_DIRECTORY OUTPUT_DIRECTORY [--faces-only | --gumps-only | --maps-only]');
const read = name => readFileSync(join(game, 'STATIC', name));
const archive = read('SHAPES.VGA');
const effects = read('SPRITES.VGA');
const palette = daylight(read('PALETTES.FLX'));
assert(['FORGE','ULTIMA7'].includes(gameIdentity(read('INITGAME.DAT'))), 'Expected The Black Gate or Forge of Virtue');
const fallback = nearestPalette(palette);

function frame(id, n, file = archive, shape = flex(file, id)) {
    return decodeFrame(shape, n, file === effects ? 320 : 256);
}

mkdirSync(join(target,'color'), {recursive:true});
// Conversation portraits belong to a separate archive. Shape 5000 is
// supplied by Exult's BG extension and resolved by the Avatar skin table.
function buildFaces() {
    const faces=read('FACES.VGA');
    const extra=readFileSync(new URL('../../data/bg/mr_faces.shp',import.meta.url));
    const rows=['exult-bg-faces-4x-v1','# face frame left above fnv1a tiles samples rgb'];
    let painted=0;
    // Face 258 is shared by guards. The Trinsic gate script requests 259.
    const trinsic=[11,12,13,14,16,17,18,19,20,21,22,236,233,234,235,258];
    // Britain and Castle Britannia share a surround. Jesse has a costume change.
    // Face 48 belongs to Amanda on Dagger Isle.
    const capital=[24,25,26,64,65,71,70,66,69,31,32,33,34,67,68,72,73,41,43,42,237,
        27,28,29,30,40,37,38,39,44,46,47,35,36,45,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63];
    // Face 98 is Saralek in the Great Forest. Owings and Malloy use cave frames.
    const coast=[74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,99,239,243];
    const forest=[255,241,102,108,105,106,117,112,111,114,242,245,238,104,115,116,103,
        109,110,6,98,100,101,113,256];
    const jhelomFaces=[119,125,126,127,121,120,124,122,123];
    const magincia=[246,129,130,131,132,133,134,135,136,137];
    const moonglow=[150,153,152,159,248,249,118,160,161,162,163,164,165,155,157,158,156,250];
    const pawsFaces=[166,167,168,169,170,171,172,173,174,175,176,177,178,179];
    // Historical batch order. Face 267 is a copy of Hydra head 282.
    const holdFaces=[192,193,194,195,196,197,198,199,200,201,267];
    const terfinFaces=[180,181,182,183,184,185,186,187,188,189,190];
    const vesperFaces=[203,204,205,206,207,208,209,210,211,212,213,214,215,216,217,218,219];
    // Grod, Anton and Danag are outside the contiguous Buccaneer's Den range.
    const denFaces=[220,221,222,223,224,225,226,227,228,229,230,231,232,154,240,251];
    // The Ferryman uses face 285. Horance, Trent and Rowena each have two states.
    const skaraFaces=[141,285,146,142,144,143,145,140,147,247];
    const outlyingFaces=[15,48,107,191,151];
    const retreatFaces=[128,138,202],destardFaces=[244,252,253,254];
    const gateFaces=[259,283,284,280,281,282,273,274,275,276];
    const gateCopies=[148,261,262,263,264,265,266];
    const forgeFaces=[286,287,288,289,290,291,292,293];
    const poses=new Map([[5000,6],[286,4],[287,3],[289,2],[290,2]]);
    for(const id of [0,1,3,4,23,5000,2,5,7,8,9,10,...trinsic,...capital,...coast,...forest,
        ...jhelomFaces,...magincia,...moonglow,...pawsFaces,...holdFaces,...terfinFaces,...vesperFaces,
        ...denFaces,...skaraFaces,...outlyingFaces,...retreatFaces,...destardFaces,...gateFaces,...gateCopies,
        ...forgeFaces,277]){
        const shape=id===5000?extra:flex(faces,id);
        const count=shape.readUInt32LE(4)/4-1;
        assert.equal(count,poses.get(id)??([0,2,28,141,142,144].includes(id)?2:1));
        for(let n=0;n<count;n++){
            const src=frame(id,n,faces,shape);
            const key='face'+id+'_'+n,name=key+'.png';
            const hash=fingerprint(src.data);
            const art=paintedPortrait(src,key,hash.toString(16),fallback);
            if(art)painted++;
            // Stray transform ink at the outer edge of Ben, Tavenor and Beverlea.
            // Keep the archive hash, canvas size and original anchors.
            if(!art&&(id===116||id===100||id===173)){
                const stray=id===116?[25*src.w]:id===173?[0,32*src.w+48,33*src.w+48]
                    :[49*src.w+50,50*src.w+50];
                for(const pos of stray)
                    if(src.pixels[pos]===254)src.pixels[pos]=255;
            }
            const {width,height,indexed,colors}=art??dialoguePortrait(src,palette);
            writeFileSync(join(target,name),indexedPng(width,height,indexed,palette));
            writeFileSync(join(target,'color',name),colorPng(width,height,colors));
            const row=[id,n,src.left,src.above,hash.toString(16),1,2,'rgb'];
            if(art&&id===277)row.push('lit');
            rows.push(row.join(' '));
        }
    }
    writeFileSync(join(target,'faces.txt'),rows.join('\n')+'\n');
    const speech = new URL('../../.hd-work/speech-hd/pack/speech.txt',import.meta.url);
    if (existsSync(speech)) writeFileSync(join(target,'speech.txt'),readFileSync(speech));
    console.log('Built '+(rows.length-2)+' dialogue portraits ('+painted+' painted) in '+target);
}
const mapsOnly=process.argv.includes('--maps-only');
if(!process.argv.includes('--gumps-only')&&!mapsOnly)buildFaces();
if(process.argv.includes('--faces-only'))process.exit(0);
buildInventory(target,palette,read('GUMPS.VGA'));
if(process.argv.includes('--gumps-only'))process.exit(0);

// Startup uses its own transient texture, outside the world manifest.
const loading=new URL('../../.hd-work/gate-load/pack/loading.png',import.meta.url);
if(!mapsOnly&&existsSync(loading))writeFileSync(join(target,'loading.png'),readFileSync(loading));

const manifest = ['exult-bg-indexed-4x-v1', '# shape frame left above fnv1a [tiles-per-side [samples-per-axis [rgb|tint]]]'];
const tinted = Buffer.from(palette);
for (const [index, color] of coastTints) tinted.writeUIntBE(color, index*3, 3);
const floorPalette = Buffer.from(palette);
for (const [index, color] of floorTints) {
    assert(!coastTints.has(index));
    floorPalette.writeUIntBE(color, index*3, 3);
}
const actors = ['exult-bg-npc-4x-v1', '# npc shape frame left above fnv1a tiles samples rgb'];
const sprites = ['exult-bg-sprites-4x-v1', '# sprite frame left above fnv1a tiles samples rgb'];
const navigation=new Map([[178,1],[650,2],[765,12]]);
function chartSamples(source,id,n,hash,sprite){
    if(sprite?id!==22:!navigation.has(id))return;
    const key=(sprite?'sprite':'')+id+'_'+n+'-'+hash.toString(16);
    const url=new URL('../../.hd-work/cartography/art/'+key+'.rgba',import.meta.url);
    if(!existsSync(url))return;
    const data=readFileSync(url),width=source.w*8;
    assert.equal(data.length,width*source.h*8*4,key);
    return (x,y)=>{
        const p=4*(y*width+x);
        return data[p+3]<128?-1:data.readUIntBE(p,3);
    };
}
function paint(id, n, material, tiles = 1, sampling = 1, tint = false, npc = null, sprite = false) {
    const source = frame(id, n, sprite ? effects : archive);
    const {left, above, pixels, data} = source;
    if ((sprite || id>=150) && pixels.every(c => c===255)) return;
    const hash = fingerprint(data);
    const allowHighColors = !sprite && ((equipmentFrames.has(id) && id!==604) || liveAmmo.has(id)
        || artifactColors.has(id) || isGenerator(id) || isSeal(id,n) || id===233
        || (id===665 && n>=16 && n<=19));
    const chart=npc===null&&sampling===2?chartSamples(source,id,n,hash,sprite):null;
    const {width,height,indexed:result,colors,cycle,allColors} =
        render(source, chart??material(source, n, hash), tiles, sampling, tint, fallback, allowHighColors);
    if (!sprite && id < 150) assert(!result.includes(255));
    if(residents.has(npc)||court.has(npc)||fellowship.has(npc)||britain.has(npc)||coveMinoc.has(npc)||yew.has(npc)||jhelom.has(npc)
        ||(islands.has(npc)&&id!==477)||pawsHold.has(npc)||terfinVesper.has(npc)||den.has(npc)
        ||capital.has(npc)||(outlying.has(npc)&&id!==380&&id!==382)||(workers.has(npc)&&id!==317)
        ||(destard.has(npc)&&id!==375)
        ||(!sprite&&npc===null&&(townBodies.has(id)||storyBodies.has(id)||alternateFrames.has(id)
            ||(sharedBodies.has(id)&&id!==375&&id!==382))))
        trimSpecks(width,height,result,colors);
    const colorsForFile=tint==='floor' ? floorPalette : tint ? tinted : palette;
    const name=(sprite?'sprite':npc===null?'':'npc'+npc+'_')+id+'_'+n+'.png';
    writeFileSync(join(target, name), indexedPng(width, height, result, colorsForFile));
    const record = [id, n, left, above, hash.toString(16)];
    if (tiles > 1 || sampling > 1 || tint) record.push(tiles);
    if (sampling > 1 || tint) record.push(sampling);
    if (tint) record.push("tint");
    if (colors) {
        writeFileSync(join(target,'color',name),colorPng(width,height,colors));
        record.push('rgb');
        const surface = sprite ? spriteSurface(id) : lightingSurface(id,n);
        if (surface) record.push(surface);
        if (cycle) record.push(allColors?'cycle-all':'cycle');
    }
    if(sprite) sprites.push(record.join(' '));
    else if(npc===null) manifest.push(record.join(' '));
    else actors.push([npc,...record].join(' '));
}
// A map-only build also emits the lazy archive via buildInventory above.
// Do not replace the full world or sprite manifests with partial lists.
if(mapsOnly){
    const missing=()=>{throw Error('Missing registered map painting. Run import-cartography.mjs first.');};
    paint(22,0,missing,1,2,false,null,true);
    for(const [id,count] of navigation)for(let n=0;n<count;n++)paint(id,n,missing,1,2);
    console.log('Built the Britannia chart and 15 navigation object frames.');
    process.exit(0);
}
for (const id of [35, 146, 147, 148])
    for (let n = 0; n < 32; ++n) paint(id, n, grass, grassTiles);
for (const n of [0,1,2,3,8,9,10,11,16,17,18,19,20,21,26,27,28,29]) paint(24, n, cobbles, roadTiles);
for (const [id, frames] of dirtFrames)
    for (const n of frames) paint(id, n, (source, frame, seed) => dirt(source, id, frame, seed), grassTiles);
for (const [id, frames] of roadsideFrames)
    for (const n of frames) paint(id, n, (source, frame, seed) =>
        roadside(source, id, frame, seed, palette), 1, 2);
for (const n of [0, 1]) paint(453, n, (source, frame, seed) =>
    canopy(source, frame, seed, palette), 1, 2);
for (const [id, frames] of architecture) {
    const count=flex(archive,id).readUInt32LE(4)/4-1;
    for (const n of frames ?? Array.from({length:count},(_,i)=>i))
        paint(id,n,(source,frame,seed)=>architectureBrush(source,frame,seed,id,palette),1,2);
}
const handOffsets=read('WIHH.DAT');
for (const id of [721,989,465,319,720]) {
    const count = flex(archive,id).readUInt32LE(4)/4-1;
    for (let n=0; n<count; ++n) paint(id,n,source => bgParty(source,id,n,palette,handOffsets),1,2);
}
// Append the coastal set so smaller budgets retain the original pilot first.
for (const [id, frames] of coastFrames) for (const n of frames) {
    if (frame(id,n).pixels.every(c => c === 93)) continue; // unused magenta slots
    paint(id,n,(source,f,seed) => coast(source,id,f,seed),grassTiles,1,true);
}
for (const id of surfIds) {
    const frames = Array.from({length:11}, (_,n) => frame(id,n));
    const shore = surf(frames);
    for (let n=0; n<frames.length; ++n) paint(id,n,() => shore(n),1,1,true);
}
for (const id of waveIds) for (let n=0; n<17; ++n) paint(id,n,breaker,1,1,true);
for (const id of [334,335]) for (let n=0; n<8; ++n) paint(id,n,bubbles);
for (const [id, count] of plantFrames)
    for (let n=0; n<count; ++n) paint(id,n,(source,f,seed) =>
        marshPlant(source,id,f,seed,palette),1,2);
for (const [id, frames] of waterfrontFrames) for (const n of frames)
    paint(id,n,(source,f,seed)=>architectureBrush(source,f,seed,id,palette),1,2);
for (const [id, frames] of floorFrames) for (const n of frames)
    paint(id,n,(source,f,seed)=>floorBrush(source,id,f,seed),floorTiles(id),1,'floor');
for (const [id, frames] of raisedFloors) for (const n of frames)
    paint(id,n,(source,f,seed)=>architectureBrush(source,f,seed,id,palette),1,2);
for (const [id,count] of furnitureFrames) for (let n=0;n<count;n++)
    paint(id,n,(source,f,seed)=>architectureBrush(source,f,seed,id,palette),1,2);
for (const [id,frames] of tabletopFrames) for (const n of frames) {
    // Keep the original manifest positions of the four existing lights.
    if (architecture.some(([shape,ns])=>shape===id && (!ns || ns.includes(n)))) continue;
    paint(id,n,(source,f,seed)=>architectureBrush(source,f,seed,id,palette),1,2);
}
for (const [id,count] of decorationFrames) for (let n=0;n<count;n++)
    paint(id,n,(source,f,seed)=>architectureBrush(source,f,seed,id,palette),1,2);
for (const [id,count] of ornamentFrames) for (let n=0;n<count;n++)
    paint(id,n,(source,f,seed)=>architectureBrush(source,f,seed,id,palette),1,2);
// Keep Britannia's eight live blue cycle slots in the fountain jets.
for (let n=0;n<5;n++) paint(893,n,fountain,1,1,true);
for (const [id,frames] of fixtureFrames) for (const n of frames)
    paint(id,n,(source,f,seed)=>architectureBrush(source,f,seed,id,palette),1,2);
for (const [id,frames] of tradeFrames) for (const n of frames)
    paint(id,n,(source,f,seed)=>architectureBrush(source,f,seed,id,palette),1,2);
// Only occupied poses are emitted. Unused actor slots must stay empty.
for (const [id,count] of farmFrames) for (let n=0;n<count;n++)
    paint(id,n,source=>farmBrush(source,id,n),1,2);
for (const [id,count] of wildlifeFrames) for (let n=0;n<count;n++)
    paint(id,n,source=>wildlife(source,id,n),1,2);
for (const [id,count] of creatureFrames) for (let n=0;n<count;n++)
    paint(id,n,source=>creature(source,id,n),1,2);
for (const [id,count] of undeadFrames) for (let n=0;n<count;n++)
    paint(id,n,source=>undead(source,id,n),1,2);
for (const [id,count] of giantsFrames) for (let n=0;n<count;n++)
    paint(id,n,source=>giant(source,id,n,frame),1,2);
for (const [id,count] of dragonsFrames) for (let n=0;n<count;n++)
    paint(id,n,source=>dragon(source,id,n),1,2);
// Append the four additional companions so the existing pack keeps its
// load order when running with a reduced budget.
for (const id of [487,488,489,490]) {
    const count = flex(archive,id).readUInt32LE(4)/4-1;
    for (let n=0; n<count; ++n) paint(id,n,source => bgParty(source,id,n,palette,handOffsets),1,2);
}
// Equipment and accessories. Preserve the original in-hand registration
// and leave unused slots, including the gaps before spin poses, empty.
for (const [id,poses] of equipmentFrames) if(!artifacts.has(id)) for(const n of poses)
    paint(id,n,source=>equipment(source,id,n,palette),1,2);
// These defaults also serve actors without a personal sprite. Keep the
// per-NPC versions in npcs.txt so Exult can choose by actor and pose.
for(const id of townBodies) {
    const count=flex(archive,id).readUInt32LE(4)/4-1;
    for(let n=0;n<count;++n)paint(id,n,source=>figure(source,id,n,palette,townArt(id,n)),1,2);
}
// Black Gate NPC numbers and their shared bodies from INITGAME.DAT.
for (const [npc,id] of [[7,462],[8,454],[9,452],[10,460]]) {
    const count=flex(archive,id).readUInt32LE(4)/4-1;
    for(let n=0;n<count;++n) paint(id,n,source=>figure(source,id,n,palette),1,2,false,npc);
}
for (const [npc,id] of residents) {
    const count=flex(archive,id).readUInt32LE(4)/4-1;
    for(let n=0;n<count;++n)
        paint(id,n,source=>figure(source,id,n,palette,residentArt(npc,n)),1,2,false,npc);
}
for(const [npc,id] of workers) {
    const count=flex(archive,id).readUInt32LE(4)/4-1;
    for(let n=0;n<count;++n)
        paint(id,n,source=>workerArt(source,npc,n,palette),1,2,false,npc);
}
for(const [npc,id] of court) {
    const count=flex(archive,id).readUInt32LE(4)/4-1;
    for(let n=0;n<count;++n)
        paint(id,n,source=>courtArt(source,npc,n,palette),1,2,false,npc);
}
// Some story characters reappear with different actor numbers. Only
// their dedicated shapes get a shared entry. Civilian bodies stay local.
for(const [id,npc] of storyBodies) {
    const count=flex(archive,id).readUInt32LE(4)/4-1;
    for(let n=0;n<count;++n)
        paint(id,n,source=>fellowshipArt(source,id,npc,n,palette),1,2);
}
for(const [npc,id] of fellowship) {
    const count=flex(archive,id).readUInt32LE(4)/4-1;
    for(let n=0;n<count;++n)
        paint(id,n,source=>fellowshipArt(source,id,npc,n,palette),1,2,false,npc);
}
for(const [npc,id] of britain) {
    const count=flex(archive,id).readUInt32LE(4)/4-1;
    for(let n=0;n<count;++n)
        paint(id,n,source=>figure(source,id,n,palette,britainArt(npc,n)),1,2,false,npc);
}
for(const [npc,id] of coveMinoc) {
    const count=flex(archive,id).readUInt32LE(4)/4-1;
    for(let n=0;n<count;++n)
        paint(id,n,source=>figure(source,id,n,palette,coveMinocArt(npc,n)),1,2,false,npc);
}
for(const [npc,id] of yew) {
    const count=flex(archive,id).readUInt32LE(4)/4-1;
    for(let n=0;n<count;++n)
        paint(id,n,source=>yewArt(source,npc,n,palette),1,2,false,npc);
}
for(const [npc,id] of jhelom) {
    const count=flex(archive,id).readUInt32LE(4)/4-1;
    for(let n=0;n<count;++n)
        paint(id,n,source=>figure(source,id,n,palette,jhelomArt(npc,n)),1,2,false,npc);
}
for(const [npc,id] of islands) {
    const count=flex(archive,id).readUInt32LE(4)/4-1;
    for(let n=0;n<count;++n)
        paint(id,n,source=>islandArt(source,npc,n,palette),1,2,false,npc);
}
for(const [npc,id] of pawsHold) {
    const count=flex(archive,id).readUInt32LE(4)/4-1;
    for(let n=0;n<count;++n)
        paint(id,n,source=>pawsHoldArt(source,npc,n,palette),1,2,false,npc);
}
for(const [npc,id] of terfinVesper) {
    const count=flex(archive,id).readUInt32LE(4)/4-1;
    for(let n=0;n<count;++n)
        paint(id,n,source=>terfinVesperArt(source,npc,n,palette),1,2,false,npc);
}
for(const [npc,id] of den) {
    const count=flex(archive,id).readUInt32LE(4)/4-1;
    for(let n=0;n<count;++n)
        paint(id,n,source=>denArt(source,npc,n,palette),1,2,false,npc);
}
// Preserve the gaps between the translucent samples. Trimming specks
// on these figures would erase highlights and change their opacity.
for(const [npc,id] of skara) {
    const count=flex(archive,id).readUInt32LE(4)/4-1;
    for(let n=0;n<count;++n)
        paint(id,n,source=>skaraArt(source,npc,n),1,2,false,npc);
}
paint(155,0,ferryman,1,2);
for(const [npc,id] of capital) {
    const count=flex(archive,id).readUInt32LE(4)/4-1;
    for(let n=0;n<count;++n)
        paint(id,n,source=>capitalArt(source,npc,n,palette),1,2,false,npc);
}
for(const [npc,id] of outlying) {
    const count=flex(archive,id).readUInt32LE(4)/4-1;
    for(let n=0;n<count;++n)
        paint(id,n,source=>islandResident(source,npc,n,palette),1,2,false,npc);
}
for(const [npc,id] of destard) {
    const count=flex(archive,id).readUInt32LE(4)/4-1;
    for(let n=0;n<count;++n)
        paint(id,n,source=>retreatAndDestardArt(source,npc,n,palette),1,2,false,npc);
}
for(const [id,frames] of caveFloors)for(const n of frames)
    paint(id,n,caveGround,caveSpan);
for(const [id,frames] of cavernFrames)for(const n of frames)
    paint(id,n,(source,f,seed)=>cliffs.has(id)?cliffBrush(source,id,f,seed,palette)
        :cavernWall(source,id,f,seed,palette),1,2);
for(const [id,count] of dungeonProps)for(let n=0;n<count;n++)
    paint(id,n,(source,f,seed)=>dungeonArt(source,id,f,seed,palette),1,2);
for(const sprite of [false,true])for(const id of sprite ? spellSprites : magicShapes){
    const data=flex(sprite ? effects : archive,id);
    assert.equal(data.readUInt32LE(0),data.length);
    const count=data.readUInt32LE(4)/4-1;
    for(let n=0;n<count;n++)
        paint(id,n,source=>magicBrush(source,id,n,palette,sprite),1,2,false,null,sprite);
}
for(const id of artifacts){
    const data=flex(archive,id);
    assert.equal(data.readUInt32LE(0),data.length);
    for(let n=0;n<data.readUInt32LE(4)/4-1;n++)
        paint(id,n,source=>artifactBrush(source,id,n,palette),1,2);
}
paintGuardian(paint,frame,palette);
paintHighlands(paint,frame,palette);
for(const [id,frames] of wildernessFrames)for(const n of frames)
    paint(id,n,(source,f,seed)=>wilderness(source,id,f,seed,palette),1,2);
for(const [id,frames] of meadowFrames)for(const n of frames)
    paint(id,n,id===4?wildflowers:grass,grassTiles);
for(const [id,frames] of maritimeFrames)for(const n of frames)
    paint(id,n,(source,f,seed)=>architectureBrush(source,f,seed,id,palette),1,2);
for(const [id,frames] of pavingFrames)for(const n of frames)
    paint(id,n,(source,f)=>paving(source,id,f,frame),roadTiles,1,'floor');
for(const [id,frames] of roofFrames)for(const n of frames)
    paint(id,n,(source,f,seed)=>architectureBrush(source,f,seed,id,palette),1,2);
for(const [id,frames] of sections)for(const [n,kind] of frames){
    if(kind==='mask')paint(id,n,()=> (x,y,index)=>index);
    else paint(id,n,(source,f,seed)=>architectureBrush(source,f,seed,id,palette),1,2);
}
for(const [id,frames] of groundFrames)for(const n of frames){
    const mask=id===63||id===18&&(n===16||n===27);
    const tint=id===16||id===18&&n<16;
    paint(id,n,(source,f,seed)=>ground(source,id,f,seed),mask?1:grassTiles,1,tint);
}
for(const [id,frames] of panelFrames)for(const n of frames)
    paint(id,n,(source,f,seed)=>architectureBrush(source,f,seed,id,palette),1,2);
for(const [id,count] of cryptFrames)for(let n=0;n<count;n++)
    paint(id,n,(source,f,seed)=>architectureBrush(source,f,seed,id,palette),1,2);
for(const [id,count] of orreryFrames){
    const unhit=id===735?frame(id,0,archive):null;
    for(let n=0;n<count;n++)paint(id,n,(source,f,seed)=>
        architectureBrush(unhit?{...source,unhit}:source,f,seed,id,palette),1,2);
}
// Complete the meadow variants not used in the starting map. Keep the
// pilot and its existing frame order intact for smaller pack budgets.
for(const id of [31,32,33,34,36,37,38,39,40,41,42,43,44,66])
    for(let n=0;n<32;n++)if(!meadowFrames.get(id)?.includes(n))paint(id,n,grass,grassTiles);
for(let n=0;n<8;n++)paint(8,n,()=>current(n),grassTiles,1,true);
for(let n=0;n<28;n++)paint(83,n,(source,f,seed)=>coast(source,83,f,seed),grassTiles,1,true);
for(let n=0;n<32;n++)paint(110,n,rockyBank,grassTiles,1,true);
paint(109,16,()=>riverGap(frame(109,8),frame(109,24)),grassTiles,1,true);
for(const id of deltaIds){
    const shore=delta(Array.from({length:11},(_,n)=>frame(id,n)),id);
    for(let n=0;n<11;n++)paint(id,n,()=>shore(n),1,1,true);
}
for(const [id,frames] of gardenFrames)for(const n of frames)
    paint(id,n,(source,f,seed)=>architectureBrush(source,f,seed,id,palette),1,2);
for(const [id,count] of transportFrames)for(let n=0;n<count;n++)
    paint(id,n,(source,f,seed)=>architectureBrush(source,f,seed,id,palette),1,2);
for(const [id,frames] of miscFrames)for(const n of frames){
    if(seatMarker(id,n))paint(id,n,()=> (x,y,p)=>p);
    else if(id===269)paint(id,n,(source,f,seed)=>floorBrush(source,id,f,seed),1,1,'floor');
    else paint(id,n,(source,f,seed)=>architectureBrush(source,f,seed,id,palette),1,2);
}
for(const [id,frames] of remainsFrames)for(const n of frames)
    paint(id,n,(source,f,seed)=>architectureBrush(source,f,seed,id,palette),1,2);
for(const [id,frames] of alternateFrames)for(const n of frames)
    paint(id,n,source=>alternateArt(source,id,n,palette),1,2);
for(const id of spellTiles)
    paint(id,0,source=>spellTile(source,id,palette,fallback));
for(const [id,count] of overlaySprites)for(let n=0;n<count;n++)
    paint(id,n,source=>overlayArt(source,id,n,palette),1,2,false,null,true);
// Leave the solid black 48.4 and the palette-cycling 12.0 untouched.
for(let n=0;n<4;n++)paint(48,n,etherealVoid,voidTiles);
// A clone or scripted actor has no matching personal key. Leave all
// named entries in npcs.txt so the renderer still prefers those poses.
for(const id of sharedBodies) {
    const count=flex(archive,id).readUInt32LE(4)/4-1;
    for(let n=0;n<count;n++)
        paint(id,n,source=>sharedActor(source,id,n,palette),1,2);
}
writeFileSync(join(target,'sprites.txt'),sprites.join('\n')+'\n');
writeFileSync(join(target,'npcs.txt'),actors.join('\n')+'\n');
writeFileSync(join(target,'tints.txt'), Array.from([...coastTints,...floorTints],
    ([i,c]) => i+' '+c.toString(16).padStart(6,'0')+'\n').join(''));
writeFileSync(join(target, 'frames.txt'), manifest.join('\n') + '\n');
writeFileSync(join(target, 'lights.txt'), lightManifest(manifest));
console.log('Built ' + (manifest.length - 2) + ' shared frames, ' + (actors.length - 2) + ' NPC overrides and '
    + (sprites.length - 2) + ' effect frames in ' + target);
