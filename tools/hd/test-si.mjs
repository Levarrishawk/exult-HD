// SPDX-License-Identifier: GPL-2.0-or-later
// Run without arguments for synthetic tests, or supply an installed game
// and a generated SI pack for a full census of the three archives.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {inflateSync} from 'node:zlib';
import {decodeFrame, fingerprint, flex, layout, render} from './pack-io.mjs';
import {serpentTerrain,iceRamp,iceTints,iceRelief,isIce} from './serpent-terrain.mjs';
import {dragonShape,dragonTile} from './white-dragon.mjs';
import {castleChart,castleFigure,castleResidents,castleShape} from './shaminos-castle.mjs';
import {furnaceFigure,furnaceResidents,furnaceShape} from './furnace.mjs';
import {forestFigure,forestResidents,forestShape,repaintForest} from './great-northern-forest.mjs';
import {repaintWesternForest,westernForestShape} from './western-forest.mjs';
import {cliffLayout,cliffSurface} from './ice-cliffs.mjs';
import {ruinShape,waterfall} from './waterfalls-and-ruins.mjs';
import {storyActor,storyResidents,storyShape,storySprite} from './serpent-actors.mjs';
import {swimmingTurtle,turtleParts,turtleRise} from './sea-turtle.mjs';
import {serpentShot,serpentEffect} from './serpent-effects.mjs';
import {environmentalShape,silverTree} from './serpent-environment.mjs';
import {questArtifact,questChart,repaintBook} from './quest-artifacts.mjs';
import {iceCaveShape,iceFieldShape,repaintIceCaves} from './ice-dragon-caves.mjs';
import {monitorPeer,monitorShape} from './monitor.mjs';
import {interiorPeer,interiorShape} from './monitor-interiors.mjs';
import {monitorResidents,monitorFigure} from './monitor-residents.mjs';
import {trialPeer,trialShape} from './knights-test.mjs';
import {trialCreature} from './trial-creatures.mjs';
import {fawnPeer,fawnShape} from './fawn.mjs';
import {fawnResidents,fawnFigure} from './fawn-residents.mjs';
import {moonshadePeer,moonshadeShape} from './moonshade.mjs';
import {moonshadeFigure,moonshadeResidents} from './moonshade-residents.mjs';
import {moonshadeInterior,repaintMoonshade} from './moonshade-interiors.mjs';
import {freedomPeer,freedomShape} from './freedom.mjs';
import {freedomFigure,freedomResidents} from './freedom-residents.mjs';
import {dreamPeer,dreamShape} from './dream-realm.mjs';
import {dreamFaces,dreamFigure,dreamResidents} from './dream-residents.mjs';
import {monkPeer,monkShape} from './monk-isle.mjs';
import {monkResidents,monkFigure} from './monk-residents.mjs';
import {bullShape} from './sleeping-bull.mjs';
import {bullResidents,bullFigure} from './bull-residents.mjs';
import {goblinPeer,goblinShape} from './goblin-camp.mjs';
import {goblinResidents,goblinFaces,goblinFigure} from './goblin-residents.mjs';
import {gwaniPeer,gwaniShape} from './gwani.mjs';
import {gwaniResidents,gwaniFaces,gwaniFigure} from './gwani-residents.mjs';
import {skullPeer,skullShape,skullSprite} from './skullcrusher.mjs';
import {skullResidents,skullFaces,skullFigure} from './skullcrusher-residents.mjs';
import {spinePeer,spineShape} from './spinebreaker.mjs';
import {spineResidents,spineFaces,spineFigure} from './spinebreaker-residents.mjs';
import {mageFigure,mageResidents,mageShape} from './mad-mage.mjs';
import {highwayShape,highwayTile} from './serpent-highway.mjs';
import {balanceShape} from './temple-of-balance.mjs';
import {emotionShape} from './temple-of-emotion.mjs';
import {logicShape} from './temple-of-logic.mjs';
import {disciplineShape} from './temple-of-discipline.mjs';
import {ethicalityShape} from './temple-of-ethicality.mjs';
import {enthusiasmShape} from './temple-of-enthusiasm.mjs';
import {toleranceFigure,toleranceResidents,toleranceShape} from './temple-of-tolerance.mjs';
import {cryptPeer,cryptShape} from './isle-of-crypts.mjs';
import {mazeShape} from './maze.mjs';
import {lairPeer,lairShape} from './aram-dol.mjs';
import {domainPeer,domainShape} from './fiends-domain.mjs';
import {fangShape} from './serpents-fang.mjs';
import {outpostShape,outpostSprite} from './abandoned-outpost.mjs';
import {components,decodeCompanion} from './test-image-utils.mjs';
import {grassTiles,roadTiles} from './terrain.mjs';

// The last encoded scanline ends at the declared shape size. Padding is
// excluded from the hash and the signed registration must survive.
const rle=Buffer.alloc(28);
rle.writeUInt32LE(25,0);
rle.writeUInt32LE(8,4);
rle.writeInt16LE(1,8);
rle.writeInt16LE(-1,10);
rle.writeUInt16LE(2,16);
rle.writeInt16LE(1,18);
rle[22]=73;
const one=decodeFrame(rle.subarray(0,25),0);
assert.deepEqual([one.w,one.h,one.left,one.above,...one.pixels],[1,1,-1,0,73]);
assert.deepEqual(decodeFrame(rle.subarray(0,26),0),one);
assert.throws(()=>decodeFrame(rle,0));
assert.throws(()=>decodeFrame(rle.subarray(0,26),1));

const tile=(id,c)=>serpentTerrain({pixels:Buffer.alloc(64,c)},id,0,7);
assert.equal(tile(35,244),null); // A damage cell in SI, meadow in BG.
assert.equal(tile(48,0),null);
assert.equal(tile(41,81),null);
assert.equal(tile(69,90).sample(0,0),90);
assert(isIce({id:390,pixels:Buffer.from([15,73,74,75,76,77,255])}));
assert(!isIce({id:390,pixels:Buffer.from([73,81,255])}));
assert(!isIce({id:390,pixels:Buffer.from([0,118,119,120,121,255])}));
for (const [id,c] of [[41,169],[31,74],[6,81],[37,215],[72,143]]) {
    const {sample}=tile(id,c), colors=new Set();
    for (let i=0; i<256; ++i) {
        const x=i*3%256, y=i*11%256, ink=sample(x,y,c);
        assert(ink>=0 && ink<224);
        assert.equal(ink,sample(x+256,y+256,c));
        colors.add(ink);
    }
    assert(colors.size>=3,'missing texture on '+id);
}
for (let c=224; c<232; c++) {
    const {sample}=tile(6,c);
    assert.equal(sample(1,1,c),c);
    assert(sample(1,2,c)<224);
}
// The same source ice must have the same daylight value whether the
// renderer draws a tiled surface, a floating chip or a glacier sprite.
// Average the texture over a tile so the test permits individual glints.
for (const c of [73,74,75]) {
    const palette=Buffer.alloc(768);
    for (const id of [3,6,9,11,16,25,31,32,33,168,234,235,236,444,448]) {
        const w=id<150?8:32;
        const src={id,n:0,w,h:w,left:w-1,above:w-1,pixels:Buffer.alloc(w*w,c)};
        const paint=id<150?tile(id,c):iceCaveShape(src,palette)??iceFieldShape(src,palette);
        if (id<150) assert(paint.tint);
        else assert.equal(paint.surface,'ground');
        const rgb=[0,0,0];
        for (let y=0;y<32;y++) for (let x=0;x<32;x++) {
            const ink=id<150?iceTints.get(paint.sample(x,y,c)):paint.sample(8*x+4,8*y+4,c);
            assert(Number.isInteger(ink)&&ink>=0);
            for (let i=0;i<3;i++) rgb[i]+=ink>>(8*i)&255;
        }
        for (let i=0;i<3;i++)
            assert(Math.abs(rgb[i]/1024-(iceRamp[c-72]>>(8*i)&255))<11,'Ice color '+id+' slot '+c);
    }
}
// The dark slope at lift zero touches the pale summit at lift five.
// Match the joint in projected pixels and keep the interior contrast.
{
    const panel=(id,w,c,left)=>({id,n:0,w,h:w,left,above:left,pixels:Buffer.alloc(w*w,c)});
    const low=panel(168,32,75,51),high=panel(444,64,73,63);
    const cliffs=cliffLayout();
    cliffs.place(low,7,7);
    cliffs.place(high,15,11,5);
    const dark=cliffSurface(low,cliffs.border(low)),pale=cliffSurface(high,cliffs.border(high));
    let seam=0,center=0,outer=0;
    for(let y=32;y<224;y+=4) {
        seam+=Math.abs((dark(255,y,75)>>16)-(pale(0,y,73)>>16));
        center+=Math.abs((dark(128,y,75)>>16)-(pale(120,y,73)>>16));
        outer+=Math.abs((dark(0,y,75)>>16)-(iceRamp[2]>>16));
    }
    assert(center>2400&&seam<center*.12&&outer<center*.12);
    // A single summit used to stamp the same grain into all four
    // quarters. Even uniform snow should vary inside the shared rim.
    let repeated=0;
    for(let j=72;j<192;j+=4)for(let i=72;i<192;i+=4)
        if(pale(i,j,73)===pale(i+256,j,73))repeated++;
    assert(repeated<220,'Repeating summit texture');
    // A crack against a neighbour is paintable only if that same gap
    // does not open into empty space in another instance of this shape.
    const hole=16*32+31;
    low.pixels[hole]=255;
    assert.equal(cliffs.border(low).join[hole],1);
    cliffs.place(low,55,55);
    assert.equal(cliffs.border(low).join[hole],0);
}
const shore={id:234,w:3,h:1,pixels:Buffer.from([255,226,74])};
const art=render(shore,iceRelief(shore,Buffer.alloc(768,150)),1,2,false,()=>73);
assert(art.cycle && !art.allColors);
for (let y=0; y<8; y++) for (let x=0; x<24; x++) {
    const i=y*24+x;
    assert.equal(art.indexed[i],x<8?255:x<16?226:73);
    assert.equal(art.colors[4*i+3],x<8?0:255);
}
console.log('SI frame bounds, terrain repetition, transparency and live water passed');

// Both halves of each street corner must select the same brick and
// kerbstone as their neighbours. Check the direction as well as the ink.
const paving=(id,n,c)=>serpentTerrain({pixels:Buffer.alloc(64,c)},id,n,12);
const clay=paving(18,4,186);
assert(clay.tint && clay.tiles===roadTiles);
for (let n=16;n<20;n++) {
    const curb=paving(62,n,186);
    const coords=[[25,5],[5,25],[5,5],[25,25]][n-16];
    const [x,y]=coords;
    assert.equal(curb.sample(x,y),clay.sample(x,y));
    assert(curb.sample(31-x,31-y)>=118);
}
for (const [id,n,c] of [[18,4,186],[1,11,120],[1,29,215],[62,19,186],[62,20,166]]) {
    const {sample,tiles}=paving(id,n,c);
    for (let k=0;k<96;k++) {
        const x=k*5,y=k*3,a=sample(x,y);
        assert(Number.isInteger(a) && a>=0 && a<224);
        assert.equal(a,sample(x+32*tiles,y));
        assert.equal(a,sample(x,y+32*tiles));
    }
}
assert.equal(paving(1,15,0),null);
assert.deepEqual(monitorPeer(256,1),[253,1]);
assert.equal(monitorPeer(256,3),undefined);
for (const [id,n] of [[777,4],[777,14],[748,10],[253,11],[348,16],[193,9]])
    assert.equal(monitorShape({id,n}),null);
console.log('Monitor brick bond, curb directions, repeat periods and excluded masks passed');

assert.deepEqual(interiorPeer(696,17),[696,3]);
assert.deepEqual(interiorPeer(1011,20),[1011,6]);
assert.equal(interiorShape({id:696,n:21}),null);
assert.equal(interiorShape({id:275,n:0}),null);
assert.equal(interiorShape({id:607,n:0}),null);
assert.equal(monitorResidents.get(74),647);
assert.equal(monitorResidents.get(150),565);
assert.equal(monitorFigure({id:647,n:0},null,75),null);
assert.equal(monitorFigure({id:647,n:0},null,11),null);
const setting={id:300,w:5,h:11,n:8,hash:1,pixels:Buffer.alloc(55,124)};
const silver=Buffer.alloc(768,124);
const fork=interiorShape(setting,silver).sample;
const across=interiorShape({...setting,n:12,w:11,h:5},silver).sample;
const reverse=interiorShape({...setting,n:16},silver).sample;
let teeth=0;
for (let i=0;i<40;i++) {
    if (fork(i,11)>=0&&fork(i-1,11)<0) ++teeth;
    for (let j=0;j<88;j++) {
        assert.equal(fork(i,j),across(j,i));
        assert.equal(fork(i,j),reverse(i,87-j));
    }
}
assert(teeth>=2);
console.log('Monitor place settings, bedding, excluded markers and personal body keys passed');

assert.deepEqual(trialPeer(327,6),[327,0]);
assert.deepEqual(trialPeer(641,16),[641,25]);
assert.deepEqual(trialPeer(296,1),[298,0]);
assert.equal(trialPeer(327,7),undefined);
for (const [id,n] of [[159,0],[159,17],[965,3],[899,10],[941,0],[785,8],[894,5]])
    assert.equal(trialShape({id,n}),null);
assert.equal(trialCreature({id:275}),null);
const inlay=paving(18,27,224);
for (const c of [224,227]) {
    assert.equal(inlay.sample(1,1,c),c);
    assert(inlay.sample(1,2,c)<224);
    assert.equal(inlay.sample(1,2,c),inlay.sample(257,258,c));
}
const shaft={id:785,n:5,w:30,h:30,pixels:Buffer.alloc(900,120)};
shaft.pixels.fill(255,0,90);
const stone=trialShape(shaft,silver);
assert.equal(stone.surface,'solid');
assert.equal(stone.sample(10,5),-1);
assert(stone.sample(60,40)>=0 && stone.sample(136,135)>=0);
assert.notEqual(stone.sample(136,135),trialShape({...shaft,n:1},silver).sample(136,135));
console.log('Test room masks, pillar colors and live inlay passed');

assert.deepEqual(fawnPeer(156,11),[156,15]);
assert.equal(fawnPeer(156,10),undefined);
for (const [id,n] of [[153,12],[153,17],[388,10],[35,0],[158,7],[769,7],[411,6]])
    assert.equal(fawnShape({id,n}),null);
// A wall along the water can occupy less than a single original pixel
// at its narrowest. The two sides must use different material ramps.
for (const id of [14,38,39]) {
    const pixels=Buffer.alloc(64,81);
    for (let i=0;i<64;i++) if ((i&7)<4) pixels[i]=152;
    const bank=serpentTerrain({pixels},id,id===14?20:1,11);
    const sea=tile(38,81);
    assert(bank.tint);
    for (let y=0;y<256;y++) {
        const land=bank.sample(3,y,152);
        assert(land===118||land>=208&&land<224);
        assert.equal(bank.sample(28,y,81),sea.sample(28,y,81));
        assert.equal(bank.sample(259,y+256,152),land);
    }
}
console.log('Fawn quay materials, sea joins and excluded transforms passed');

assert.equal(fawnResidents.size,17);
for(let npc=46;npc<=61;npc++)assert(fawnResidents.has(npc));
assert.equal(fawnResidents.get(260),496);
for(const npc of [49,50,51])assert.equal(fawnResidents.get(npc),855);
assert.equal(fawnFigure({id:818,n:0},null,33),null); // Torrissio shares Zulith's body.
assert.equal(fawnFigure({id:496,n:0},null),null);
assert.equal(fawnFigure({id:855,n:0},null,260),null);
assert.equal(fawnFigure({id:855,n:0},null,55),null);
assert.deepEqual(fawnPeer(381,17),[485,17]);
assert.equal(fawnShape({id:518,n:25}),null); // Pure palette transform.
console.log('Fawn resident keys, shared guards and glass mask passed');

for (let q=0;q<4;q++) {
    const [x,y]=[[27,27],[4,27],[27,4],[4,4]][q];
    const diamond=paving(18,12+q,0).sample;
    assert(diamond(x,y)>=92 && diamond(x,y)<=98);
    assert(diamond(31-x,31-y)>=130);
    assert.equal(diamond(15,15),0);
    const sill=paving(18,20+q,0).sample;
    const [a,b]=[[27,4],[27,27],[4,4],[4,27]][q];
    assert(sill(a,b)<=131 && sill(31-a,31-b)>=140);
    assert.equal(sill(15,15),14);
}
for (const [id,n,c] of [[18,13,95],[18,22,144],[18,25,77],[40,6,215],[40,21,132],[57,17,154]]) {
    const {sample,tiles=grassTiles}=paving(id,n,c),inks=new Set();
    for(let k=0;k<128;k++) {
        const x=k*11,y=k*3,value=sample(x,y,c);
        assert(Number.isInteger(value) && value>=0 && value<224);
        assert.equal(sample(x+32*tiles,y,c),value);
        assert.equal(sample(x,y+32*tiles,c),value);
        inks.add(value);
    }
    assert(inks.size>1,id+'.'+n);
}
assert.deepEqual(moonshadePeer(212,6),[214,0]);
assert.deepEqual(moonshadePeer(213,11),[215,5]);
assert.equal(moonshadePeer(213,12),undefined);
for(const [id,n] of [[390,7],[769,7],[961,0]])assert.equal(moonshadeShape({id,n}),null);
console.log('Moonshade paving, bridge remaps and mask exclusions passed');

assert.equal(moonshadeResidents.size,39);
for(let npc=4;npc<=33;npc++)assert(moonshadeResidents.has(npc));
const machines=[5,6,7,8,9,10,11,12,25,191,192,193,194,198,199,200,206,216];
for(const npc of machines)assert.equal(moonshadeResidents.get(npc),747);
assert.equal(moonshadeResidents.get(28),658);
assert.equal(moonshadeResidents.get(21),744);
assert.equal(moonshadeFigure({id:747,n:16},null,28),null);
assert.equal(moonshadeFigure({id:658,n:16},null,25),null);
assert.equal(moonshadeFigure({id:818,n:16},null,61),null);
assert.equal(moonshadeFigure({id:742,n:0},null,48),null);
assert(!repaintMoonshade(745,2)&&!repaintMoonshade(848,6));
assert.equal(moonshadeInterior({id:696,n:21}),null); // Solid registration block.
assert.equal(moonshadeInterior({id:810,n:9}),null);
console.log('Moonshade personal keys, messengers, machines and excluded masks passed');

assert.equal(freedomResidents.size,14);
for(let npc=160;npc<=169;npc++)assert(freedomResidents.has(npc));
assert.equal(freedomResidents.get(168),451);
assert.equal(freedomResidents.get(282),259);
assert.equal(freedomFigure({id:747},null,5),null);
assert.equal(freedomFigure({id:401},null,168),null);
assert.deepEqual(freedomPeer(59,25),[59,9]);
assert.equal(freedomPeer(59,26),undefined);
assert.deepEqual(freedomPeer(756,3),[546,11]);
for(const [id,n] of [[152,0],[840,20],[843,30],[844,30],[876,15],[704,4]])
    assert.equal(freedomShape({id,n}),null);
const deep=freedomShape({id:840,n:0,w:32,h:32,pixels:Buffer.alloc(1024,147)},silver);
for(const [i,j] of [[0,0],[255,255],[128,6]])assert.equal(deep.sample(i,j),0x7c7c7c);
const caveJoin=paving(59,18,155);
assert(caveJoin.sample(7,8)>=151&&caveJoin.sample(7,8)<=161);
assert.equal(caveJoin.sample(7,8),caveJoin.sample(7+32*caveJoin.tiles,8+32*caveJoin.tiles));
console.log('Freedom resident keys, chasm edges, mixed cavern tiles and masks passed');

assert.deepEqual(dreamPeer(335,8),[334,3]);
assert.equal(dreamPeer(98,0),undefined); // Solid fill under the ice.
assert.deepEqual(dreamPeer(793,4),[466,7]);
assert.equal(dreamPeer(793,17),undefined); // The SI crown has a different anchor.
assert.equal(dreamPeer(230,13),undefined);
assert.equal(dreamResidents.size,9);
assert.equal(dreamResidents.get(182),469);
assert.equal(dreamFaces.get(280),276);
assert.equal(dreamFigure({id:451},null,168),null);
assert.equal(dreamFigure({id:299},null,182),null);
for(const [id,n] of [[380,0],[726,30],[727,5],[965,3],[941,0],[899,10]])
    assert.equal(dreamShape({id,n}),null);
const sparks={w:8,h:8,pixels:Buffer.alloc(64)};
sparks.pixels[18]=76;
sparks.pixels[53]=242;
const sky=serpentTerrain(sparks,63,17,0);
const stars=render(sparks,sky.sample,sky.tiles,1,false,undefined,sky.highColors);
assert.equal(stars.indexed[25*32+21],242);
assert.equal(stars.indexed.filter(c=>c===242).length,4);
assert.equal(stars.indexed[31*32+31],0);
assert(stars.indexed[9*32+9]>=73&&stars.indexed[9*32+9]<=76);
const trail=serpentTerrain({...sparks,pixels:sparks.pixels.map((c,i)=>i%8<4?144:0)},80,0,5);
assert.equal(trail.sample(27,4),0);
assert.equal(trail.sample(5,6),trail.sample(5+32*trail.tiles,6+32*trail.tiles));
assert(trail.sample(5,6)>=137&&trail.sample(5,6)<=147);
assert.equal(paving(83,29,0),null);
const rings={w:49,h:49,id:726,n:18};
assert.notEqual(dreamShape(rings).sample(244,196),dreamShape({...rings,n:21}).sample(244,196));
console.log('Gorlab remaps, dream doubles, ledge joins, live stars and pulse phases passed');

assert.deepEqual(monkPeer(161,13),[161,6]);
assert.deepEqual(monkPeer(220,5),[216,0]);
assert.equal(monkPeer(870,0),undefined); // The SI drawbridge has its own origin.
assert.equal(monkResidents.size,9);
assert.equal(monkResidents.get(211),250);
assert.equal(monkResidents.get(215),392);
assert.equal(monkFigure({id:250},null,215),null);
assert.equal(monkFigure({id:179},null,207),null);
for(const [id,n] of [[370,14],[869,14],[869,16],[961,0],[759,24],[1021,4]])
    assert.equal(monkShape({id,n}),null);
console.log('Monk Isle roof remaps, resident keys and cutaway exclusions passed');

assert.equal(bullResidents.size,12);
assert.equal(bullResidents.get(37),772);
assert.equal(bullResidents.get(40),457);
assert.equal(bullFigure({id:772},null,41),null);
assert.equal(bullFigure({id:457},null,37),null);
for(const [id,n] of [[162,8],[173,8],[360,6],[360,8],[411,6],[829,2],[951,8]])
    assert.equal(bullShape({id,n}),null);
const sign=bullShape({id:360,n:7,w:41,h:20}).sample;
assert(sign(140,8)>=0); // Bracket
assert.equal(sign(140,30),-1); // Air between the chains
assert(sign(202,88)>=0); // Flank
assert.equal(sign(240,144),-1); // Between legs
const money=new Set();
for(let n=0;n<8;n++) {
    const {sample}=bullShape({id:951,n});
    const pixels=Buffer.alloc(160*144);
    for(let y=0;y<160;y++)for(let x=0;x<144;x++)pixels[144*y+x]=Number(sample(x,y)>=0);
    money.add(fingerprint(pixels));
}
assert.equal(money.size,8);
console.log('Sleeping Bull sign, coin piles, resident keys and frame exclusions passed');

assert.equal(goblinResidents.size,22);
assert.equal(goblinResidents.get(265),354);
assert.equal(goblinFaces.get(265),270);
assert.equal(goblinResidents.get(285),228);
assert.equal(goblinFigure({id:354},null,285),null);
assert.equal(goblinFigure({id:725},null,101),null);
assert.equal(goblinFigure({id:691},null,119),null);
assert.deepEqual(goblinPeer(854,9),[354,16]);
assert.equal(goblinPeer(354,16),undefined);
for(const [id,n] of [[308,8],[273,8],[348,16],[774,18],[785,8],[869,16],[899,10],[937,4]])
    assert.equal(goblinShape({id,n}),null);
console.log('Goblin camp bodies, king portrait, chess piece and cutaway exclusions passed');

assert.equal(gwaniResidents.size,10);
assert.equal(gwaniResidents.get(147),867);
assert.equal(gwaniResidents.get(148),862);
assert.equal(gwaniFaces.get(275),280);
assert.equal(gwaniFaces.get(295),289);
assert.equal(gwaniFigure({id:862},null,147),null);
assert.equal(gwaniFigure({id:917},null),null);
assert.equal(gwaniFigure({id:214},null,143),null);
assert.deepEqual(gwaniPeer(579,1),[579,0]);
assert.equal(gwaniPeer(579,0),undefined);
for(const [id,n] of [[176,7],[905,3],[905,10],[961,0],[889,6],[197,0],[762,3]])
    assert.equal(gwaniShape({id,n}),null);
const gravel=Buffer.from(Array.from({length:64},(_,i)=>i%8<4?144:216));
const seam=serpentTerrain({pixels:gravel},53,16,123);
assert.equal(seam.tiles,16);
for(let y=0;y<32;y++)for(const x of [0,31]) {
    const c=seam.sample(x,y);
    assert(x===0?c>=137&&c<=147:c>=209&&c<=223);
    assert.equal(c,seam.sample(x+512,y+512));
}
const drift={pixels:Buffer.alloc(64,74)};
const fieldSnow=serpentTerrain(drift,31,1,123);
for(const id of [5,54,56,60]) {
    const entrance=serpentTerrain(drift,id,31,123);
    for(let y=0;y<512;y+=7)for(let x=0;x<512;x+=5)
        assert.equal(entrance.sample(x,y),fieldSnow.sample(x,y),'Snow mismatch on shape '+id);
}
console.log('Gwani bodies, trapper portraits, cave floor and cutaway exclusions passed');

assert.equal(skullResidents.size,9);
assert.equal(skullResidents.get(294),588);
assert.equal(skullFaces.get(294),264);
assert.equal(skullFigure({id:588},null,264),null);
assert.equal(skullFigure({id:862},null,148),null);
assert.equal(skullFigure({id:747},null,191),null);
assert.deepEqual(skullPeer(774,7),[390,1]);
assert.deepEqual(skullPeer(774,11),[390,8]);
assert.equal(skullPeer(774,8),undefined);
assert.equal(skullSprite({id:60}),null);
for(const [id,n] of [[151,11],[152,0],[728,0],[411,6],[905,3],[294,12],[774,10]])
    assert.equal(skullShape({id,n}),null);
const joinPixels=Buffer.from(Array.from({length:64},(_,i)=>i%8<4?125:215));
for(let n=20;n<=23;n++) {
    const tile=serpentTerrain({pixels:joinPixels},63,n,121);
    assert.equal(tile.tiles,16);
    for(const x of [0,31])for(let y=0;y<32;y++) {
        const c=tile.sample(x,y);
        assert(x===0?c>=118&&c<=133:c>=209&&c<=223);
        assert.equal(c,tile.sample(x+512,y+512));
    }
}
console.log('Skullcrusher registrations, rune chamber paving and mask exclusions passed');

assert.equal(spineResidents.size,7);
assert.deepEqual([...mageResidents],[[34,815],[35,226],[36,304]]);
assert.equal(mageFigure({id:226},null,34),null);
assert.equal(mageFigure({id:304},null,15),null);
for(const [id,n] of [[794,24],[542,0],[677,2],[998,9],[152,0],[226,16],[304,16]])
    assert.equal(mageShape({id,n}),null);
for(const [id,n] of [[774,3],[765,3],[160,0],[526,2],[610,6],[209,10]])
    assert.equal(highwayShape({id,n}),null);
assert.equal(highwayTile({pixels:Buffer.alloc(64)},76,22),null);
const diagonal=highwayTile({pixels:Buffer.alloc(64,125)},40,0);
assert.equal(diagonal.sample(0,31,0),0);
assert(diagonal.sample(31,0,125)>=118);
assert.equal(spineFaces.get(272),273);
assert.equal(spineFigure({id:883},null,273),null);
assert.equal(spineFigure({id:747},null,127),null);
assert.equal(spineFigure({id:458},null),null);
assert.deepEqual(spinePeer(414,8),[414,28]);
assert.equal(spinePeer(414,9),undefined);
for(const [id,n] of [[473,0],[687,8],[439,13],[965,3],[931,2],[388,10]])
    assert.equal(spineShape({id,n}),null);
for(let n=16;n<20;n++) {
    const t=serpentTerrain({pixels:Buffer.alloc(64)},52,n,0);
    assert.equal(t.tiles,16);
    for(let y=0;y<32;y++)for(let x=0;x<32;x++) {
        const c=t.sample(x,y);
        assert(c===0||c>=80&&c<=84);
        assert.equal(c,t.sample(x+512,y+512));
    }
}
console.log('Spinebreaker body keys, shrine tiles and unpainted transforms passed');

assert.deepEqual(cryptPeer(231,4),[559,4]);
assert.equal(cryptPeer(231,5),undefined);
for(const [id,n] of [[152,15],[189,15],[209,6],[778,8],[845,20],[948,6]])
    assert.equal(cryptShape({id,n}),null);
const icePanel=cryptShape({id:152,n:18},Buffer.alloc(768));
assert.equal(icePanel.sample(4,4,255),-1);
for(let c=224;c<=230;c++)assert.equal(icePanel.sample(4,4,c).slot,c);
console.log('Isle of Crypts frame selection and ice panel passed');

// The Maze only borrows the stone ends of the two magical wall shapes.
for(const [id,n] of [[475,9],[728,0],[728,1],[402,27],[152,18],[272,0],[998,5]])
    assert.equal(mazeShape({id,n}),null);
const orangePad=mazeShape({id:152,n:20},Buffer.alloc(768));
assert.equal(orangePad.sample(4,4,255),-1);
for(let c=233;c<=239;c++)assert.equal(orangePad.sample(4,4,c).slot,c);
console.log('Maze masonry selection and orange panel passed');

assert.deepEqual(lairPeer(892,1),[762,2]);
assert.equal(lairPeer(892,2),undefined);
for(const [id,n] of [[854,7],[854,9],[186,14],[186,19],[892,1]])
    assert.equal(lairShape({id,n}),null);
for(const [id,c] of [[990,251],[1001,247],[666,225],[854,237]]) {
    const src={id,n:id===854?8:0,w:1,h:1,pixels:Buffer.from([c])};
    const brush=lairShape(src,Buffer.alloc(768));
    const art=render(src,brush.sample,1,2,false,()=>0,brush.highColors);
    assert(art.cycle&&art.indexed.every(v=>v===c));
    assert.equal(art.allColors,c>=240);
}
console.log('Lair frame selection and live colours passed');

assert.deepEqual(domainPeer(975,28),[462,28]);
assert.deepEqual(domainPeer(770,5),[925,2]);
assert.deepEqual(domainPeer(774,13),[390,2]);
assert.equal(domainPeer(774,15),undefined);
for(const [id,n] of [[854,21],[402,20],[762,8],[585,3],[366,8],[159,0]])
    assert.equal(domainShape({id,n}),null);
for(const id of [242,410]) {
    const blade=domainShape({id,n:0,w:2,h:1,pixels:Buffer.from([0,255])},Buffer.alloc(768));
    assert.equal(blade.sample(4,4,0),0);
    assert.equal(blade.sample(12,4,255),-1);
}
console.log('Domain frame selection and retracted saw slots passed');

for(const [id,n] of [[151,16],[364,0],[728,1],[728,4],[332,7],[178,4],[513,5],[544,12]])
    assert.equal(outpostShape({id,n}),null);
assert.equal(outpostSprite({id:52,n:1}),null);
assert.equal(outpostSprite({id:51,n:0}),null);
const forceWall=outpostShape({id:728,n:0});
for(const c of [244,247,251,254,255])assert.equal(forceWall.sample(4,4,c),-1);
assert(forceWall.sample(4,4,7)>0);
console.log('Outpost frame selection and force wall transparency passed');

for(const [id,n] of [[485,1],[450,7],[450,13],[649,11],[649,13],[718,1],[402,28],[778,8]])
    assert.equal(fangShape({id,n}),null);
for(const [id,n,slot] of [[485,0,234],[450,10,225],[450,8,248],[649,12,252]]) {
    const art=fangShape({id,n,w:1,h:1,pixels:Buffer.from([slot])},Buffer.alloc(768));
    assert.equal(art.sample(4,4,slot).slot,slot);
    assert.equal(art.sample(4,4,255),-1);
    if(slot>=240)assert(art.highColors);
}
console.log('Fang frame selection and live highlights passed');

for(const [id,n] of [[615,0],[615,10],[743,12],[881,8],[941,0],[687,11],[209,10],[332,8]])
    assert.equal(balanceShape({id,n}),null);
for(let n=0;n<4;n++) {
    const blue=serpentTerrain({pixels:Buffer.alloc(64)},52,16+n,7);
    const red=serpentTerrain({pixels:Buffer.alloc(64)},52,20+n,7);
    for(let y=0;y<32;y++)for(let x=0;x<32;x++) {
        const c=red.sample(x,y);
        assert.equal(c===0,blue.sample(x,y)===0);
        assert(c===0||c>=22&&c<=26);
    }
}
for(const n of [23,30]) {
    const pit=serpentTerrain({pixels:Buffer.alloc(64,147)},73,n,9);
    for(let i=0;i<256;i++)assert.equal(pit.sample(i,(i*31)%256,147),147);
}
console.log('Balance channel cuts, chasm fill and excluded frames passed');

for(const [id,n] of [[519,1],[209,9],[209,14],[305,6],[463,9],[728,0],[727,3],[688,3],[898,2]])
    assert.equal(emotionShape({id,n}),null);
// A single live colour at an exposed corner must survive the relief kernel.
for(const [id,n,c] of [[209,13,225],[519,0,245]]) {
    const src={id,n,w:2,h:2,pixels:Buffer.from([255,255,255,c])};
    const brush=emotionShape(src,Buffer.alloc(768,77));
    for(const offset of [0,4]) {
        assert.equal(brush.sample(offset,offset,255),-1);
        assert.equal(brush.sample(8+offset,8+offset,c).slot,c);
    }
}
console.log('Emotion palette anchors and excluded frames passed');

for(const [id,n] of [[233,3],[233,4],[233,7],[305,5],[330,22],[400,7],[562,4],
        [642,16],[714,2],[755,0],[854,8]])assert.equal(logicShape({id,n}),null);
for(const [n,c] of [[0,224],[1,248]]) {
    const src={id:233,n,w:1,h:1,pixels:Buffer.from([c])};
    const brush=logicShape(src,Buffer.alloc(768,92));
    assert.equal(brush.highColors,n===1);
    assert.equal(brush.sample(4,4,c).slot,c);
    assert.equal(brush.sample(4,4,255),-1);
}
console.log('Logic platform highlights and excluded frames passed');

for(const [id,n] of [[160,7],[209,13],[209,18],[210,3],[243,0],[641,27],
        [748,9],[788,7],[854,18],[912,23]])assert.equal(disciplineShape({id,n}),null);
const guardPane=disciplineShape({id:748,n:10});
assert.equal(disciplineShape({id:714,n:2}).surface,'solid');
assert.equal(disciplineShape({id:714,n:3}),null);
assert.equal(guardPane.surface,'clear');
for(const c of [244,247,251,254,255])assert.equal(guardPane.sample(4,4,c),-1);
assert(guardPane.sample(4,4,7)>0);
console.log('Discipline guard wall and excluded frames passed');

for(const [id,n] of [[188,1],[411,6],[412,1],[483,3],[544,16],[687,8],[714,2],
        [714,3],[727,2],[965,3]])assert.equal(ethicalityShape({id,n}),null);
for(const n of [0,1,2]) {
    const lamp=ethicalityShape({id:965,n,w:1,h:1,pixels:Buffer.from([240])},Buffer.alloc(768,88));
    assert.equal(lamp.surface,'lit');
    assert.equal(lamp.highColors,true);
    for(const c of [240,241,242,243])assert.equal(lamp.sample(4,4,c).slot,c);
    assert.equal(lamp.sample(4,4,255),-1);
}
console.log('Ethicality lamp inks and excluded frames passed');

for(const [id,n] of [[35,0],[35,1],[40,17],[52,28]])
    assert.equal(serpentTerrain({pixels:Buffer.alloc(64)},id,n,0),null);
for(const [id,n] of [[445,8],[617,1],[942,5],[544,12],[476,1],[682,12],[715,0],[688,4]])
    assert.equal(enthusiasmShape({id,n}),null);
const crystal=enthusiasmShape({id:445,n:6,w:4,h:1,pixels:Buffer.from([252,253,255,26])},Buffer.alloc(768,92));
assert.equal(crystal.surface,'clear');
for(const [x,c] of [252,253,255].entries())assert.equal(crystal.sample(x*8+4,4,c),-1);
assert(crystal.sample(28,4,26)>=0);
console.log('Enthusiasm prism transforms and excluded tiles passed');

assert.deepEqual([...toleranceResidents],[[152,817]]);
assert.equal(toleranceFigure({id:817},null,17),null);
assert.equal(toleranceFigure({id:809},null,152),null);
for(const [id,n] of [[784,6],[379,12],[845,19],[845,24],[854,16],[305,3],[787,9]])
    assert.equal(toleranceShape({id,n}),null);
const strand=toleranceShape({id:784,n:4,w:3,h:1,pixels:Buffer.from([5,255,1])},Buffer.alloc(768,120));
assert(strand.sample(4,4,5)>=0);
assert.equal(strand.sample(12,4,255),-1);
assert(strand.sample(20,4,1)>=0);
console.log('Tolerance resident, thread openings and frame exclusions passed');

for(const [id,n] of [[24,3],[24,8],[10,16],[10,30]])
    assert.equal(dragonTile({id,n}),null);
for(const [id,n] of [[193,8],[193,15],[241,5],[409,13],[293,7],[253,8],[785,3]])
    assert.equal(dragonShape({id,n}),null);
for(let n=4;n<8;n++) {
    const {sample}=dragonTile({id:24,n});
    for(let y=0;y<32;y++)for(let x=0;x<32;x++) {
        const d=[x-y,x+y-31,31-x-y,y-x][n-4],c=sample(x,y);
        assert(d===0?c===14:d>0?c>=118&&c<=122:c>=141&&c<=147);
    }
}
const outline=dragonShape({id:317,n:16,left:1,above:0,w:3,h:1,
    pixels:Buffer.from([224,228,255])},Buffer.alloc(768,91));
assert.equal(outline.sample(4,4,224).slot,224);
assert.equal(outline.sample(12,4,228).slot,228);
assert.equal(outline.sample(20,4,255),-1);
console.log('White Dragon inlay joins, cycling outline and exclusions passed');

assert.deepEqual([...castleResidents],[[203,816],[204,464],[205,805]]);
assert.equal(castleFigure({id:805},null,203),null);
assert.equal(castleChart({id:59,n:0}),null);
for(const [id,n] of [[301,16],[414,20],[892,5],[687,1],[849,8],[222,4],[396,8],[854,22],[854,23]])
    assert.equal(castleShape({id,n}),null);
for(const [id,pixels] of [[482,[246,252,253,254,255]],[301,[249,249,249,249,255]]]) {
    const art=castleShape({id,n:0,w:5,h:1,left:4,above:0,pixels:Buffer.from(pixels)});
    assert.equal(art.surface,'spirit');
    for(let x=0;x<4;x++) {
        let painted=0;
        for(let i=0;i<2;i++)for(let j=0;j<2;j++)
            if(art.sample(4+8*x+i,j+4,pixels[x])!==-1)painted++;
        assert(painted>0&&painted<4);
    }
    assert.equal(art.sample(36,4,255),-1);
}
console.log("Shamino's Castle guards, spectral coverage and frame exclusions passed");

assert.deepEqual([...furnaceResidents],[[85,747],[87,747],[92,747],[93,747],[170,480],
    [176,462],[177,816],[183,720],[259,533]]);
assert.equal(furnaceFigure({id:747},null,170),null);
for(const [id,n] of [[480,1],[508,5],[864,6],[271,0],[774,13],[158,7],[463,10],[212,6],[892,4]])
    assert.equal(furnaceShape({id,n}),null);
for(const [id,n] of [[864,3],[508,1],[271,1],[774,12],[212,4],[463,1],[671,7]]) {
    const src={id,n,left:0,above:0,w:2,h:1,pixels:Buffer.from([23,255])};
    const art=furnaceShape(src,Buffer.alloc(768,100));
    assert.equal(art.surface,'solid');
    assert(art.sample(4,4,23)>=0);
    assert.equal(art.sample(12,4,255),-1);
}
console.log('Furnace residents, cutaways and frame exclusions passed');
assert.deepEqual([...forestResidents],[[155,742],[156,816],[157,462],[158,720],
    [159,581],[269,874],[276,447]]);
assert.equal(forestFigure({id:447},null,269),null);
assert.equal(forestFigure({id:917},null,275),null);
for(const [id,n] of [[310,-1],[181,1],[185,5],[325,1],[331,13],[967,6],[1006,6],
    [467,0],[306,0],[960,6],[993,11],[690,3],[286,4]]) {
    assert(!repaintWesternForest(id,n));
    assert.equal(westernForestShape({id,n}),null);
}
for(const [id,n,slot] of [[960,0,240],[993,9,224]]) {
    const src={id,n,left:1,above:0,w:3,h:1,pixels:Buffer.from([23,slot,255])};
    const cap=westernForestShape(src,Buffer.alloc(768,100));
    assert.equal(cap.highColors,true);
    assert.equal(typeof cap.sample(4,4,23),'number');
    assert.deepEqual(cap.sample(12,4,slot),{slot,color:0x646464});
    assert.equal(cap.sample(20,4,255),-1);
}
for(const [id,n] of [[874,4],[874,15],[874,32],[674,6],[932,3],[673,9],[306,0],[693,6]]) {
    assert.equal(forestShape({id,n}),null);
    assert(!repaintForest(id,n));
}

for(const [id,n] of [[798,-1],[798,7],[798,14],[798,23],[798,30],[798,32],
    [892,6],[279,7],[390,14],[390,18],[436,0],[531,10],[905,10],[234,24],[235,9]]) {
    assert(!repaintIceCaves(id,n));
    assert.equal(iceCaveShape({id,n}),null);
}
for(const n of [0,13,16,29])assert(repaintIceCaves(798,n));
{
    const src={id:234,n:0,w:3,h:1,left:2,above:0,pixels:Buffer.from([224,231,255])};
    const shelf=iceCaveShape(src,Buffer.alloc(768,96));
    assert.equal(shelf.surface,'ground');
    assert.deepEqual(shelf.sample(4,4,224),{slot:224,color:0x606060});
    assert.deepEqual(shelf.sample(12,4,231),{slot:231,color:0x606060});
    assert.equal(shelf.sample(20,4,255),-1);
}

{
    const palette=Buffer.alloc(768,96),falls=waterfall(()=>assert.fail('Unexpected cascade'),palette);
    for(const [id,n] of [[941,0],[395,7],[84,32],[110,32],[899,10],[198,5],[152,0],[320,5]]) {
        assert.equal(falls({id,n}),null);
        assert.equal(ruinShape({id,n},palette),null);
    }
    // Different lifts, same point in the red field behind the arch.
    const paint=(n,x,y)=>ruinShape({id:152,n,left:52,above:27,w:53,h:28,
        pixels:Buffer.alloc(53*28,23)},palette).sample(x*8,y*8,23);
    assert.equal(paint(9,21,2),paint(11,41,22));
    assert.equal(paint(11,41,22),paint(12,9,22));
}

{
    for(const [id,n] of [[178,1],[178,5],[506,2],[520,5],[535,5],[552,5],[552,7],
        [552,24],[761,6],[806,5],[988,8],[988,-1]])assert.equal(questArtifact({id,n}),null);
    for(const id of [21,23,52,56,60])assert.equal(questChart({id,n:0}),null);
    assert.equal(questChart({id:57,n:1}),null);
    assert(repaintBook(761,2)&&repaintBook(761,4)&&!repaintBook(761,1));
    const palette=Buffer.alloc(768,112);
    const paper={id:58,n:0,w:3,h:1,pixels:Buffer.from([255,9,253])};
    const map=questChart(paper,palette);
    assert.equal(map.sample(4,4,255),-1);
    assert.deepEqual(map.sample(20,4,253),{slot:253,color:0x707070});
    // Frame zero points north. The wide arrowhead rotates clockwise
    // in eighth turns, while the outer brass housing stays stationary.
    const dial=questArtifact({id:988,n:0}).sample;
    for(let n=0;n<8;n++) {
        const draw=questArtifact({id:988,n}).sample,a=n*Math.PI/4;
        const red=(x,y)=>{const c=draw(Math.floor(44+8*x),Math.floor(44+8*y));
            return (c>>16)-(c>>8&255)>90;};
        const x=2.2*Math.sin(a),y=-2.2*Math.cos(a);
        assert(red(x+.58*Math.cos(a),y+.58*Math.sin(a)),n+' missing compass point');
        assert(!red(-x+.58*Math.cos(a),-y+.58*Math.sin(a)),n+' reversed compass point');
        assert.equal(draw(44,7),dial(44,7));
    }
    console.log('Quest artifact bounds, chart transparency, live ink and compass bearings passed');
}

{
    assert.deepEqual([...storyResidents],[[149,669],[55,660]]);
    assert.equal(storyActor({id:274},55),null);
    assert.equal(storyActor({id:669},55),null);
    assert.equal(storyActor({id:1029}),null);
    for(const [id,n] of [[400,1],[414,20],[512,6],[892,7],[987,5],[987,10],[987,16]])
        assert.equal(storyShape({id,n}),null);
    for(const [id,n] of [[35,0],[36,10],[39,1],[48,10],[50,24],[53,15]])
        assert.equal(storySprite({id,n}),null);
    const palette=Buffer.alloc(768,116);
    const turtle=swimmingTurtle(()=>assert.fail('unexpected barge part'),palette);
    assert.equal(turtle({id:503,n:0}),null);
    assert.equal(turtle({id:215,n:6}),null);
    const test={id:46,n:0,w:5,h:5,pixels:Buffer.alloc(25,80)};
    test.pixels[12]=76;
    const ring=turtleRise(test,palette);
    assert.equal(ring.surface,'spirit');
    assert.equal(ring.sample(0,0,80),-1);
    assert(ring.sample(20,20,76)>=0);
    // A wash is a translucency command on a body. The same ink
    // on an opaque barge panel is a live palette entry.
    const frame={id:892,n:22,w:5,h:5,left:4,above:4,pixels:Buffer.alloc(25,240)};
    const body=storyShape(frame,palette);
    assert.equal(body.surface,'spirit');
    assert.equal(typeof body.sample(20,20,240),'number');
    const part=swimmingTurtle(()=>frame,palette)({id:221,n:0});
    assert.deepEqual(part.sample(20,20,240),{slot:240,color:0x747474});
    console.log('Story appearances, barge limits, water matte and transform inks passed');
}

{
    const palette=Buffer.alloc(768,114);
    const test={id:32,n:0,w:5,h:5,left:2,above:2,pixels:Buffer.alloc(25,238)};
    const spiral=serpentEffect(test,palette);
    assert.equal(spiral.surface,'spirit');
    assert.equal(typeof spiral.sample(20,20,238),'number');
    assert.deepEqual(serpentShot({...test,id:397},palette).sample(20,20,238),{slot:238,color:0x727272});
    assert.equal(serpentShot({...test,id:807,n:7},palette),null);
    assert.equal(serpentEffect({...test,id:35},palette),null);
    for(const n of [0,2,8,12,28])assert.equal(serpentEffect({id:0,n},palette),null);
    for(const n of [3,7,13,20,21,27]) {
        const frame=serpentEffect({id:0,n,left:0,above:0},palette);
        assert(frame.sample(4,4)>=0,'weather center '+n);
    }
    assert.equal(serpentEffect({...test,id:56,n:16},palette),null);
    // A three-pixel strike needs a bright central filament, a colored
    // shoulder, and open space beyond the transparent fringe.
    const bolt={n:0,w:13,h:13,left:6,above:6,pixels:Buffer.alloc(169,255)};
    for(let y=0;y<13;y++)bolt.pixels.fill(195,13*y+5,13*y+8);
    const fringes=new Set();
    for(const id of [40,41,42,43]) {
        const {sample}=serpentEffect({...bolt,id},palette);
        const center=sample(52,52,195),side=sample(44,52,195);
        assert([16,8,0].every(shift=>((center>>shift)&255)>225));
        assert(side>=0&&side!==center);
        fringes.add(side);
        assert.equal(sample(4,52,255),-1);
    }
    assert.equal(fringes.size,4);
    const wall=environmentalShape({...test,id:475,n:3},palette);
    assert.equal(wall.surface,'clear');
    assert.equal(wall.highColors,true);
    assert.equal(wall.sample(20,20,246),-1);
    assert.deepEqual(wall.sample(20,20,241),{slot:241,color:0x727272});
    for(const [id,n] of [[475,0],[475,10],[153,11],[207,3],[332,8],[655,30],[884,4]])
        assert.equal(environmentalShape({id,n},palette),null);
    const tree=silverTree(()=>assert.fail('Early growth should not load mature parts'),palette);
    assert.equal(tree({...test,id:1023,n:1}).surface,'solid');
    assert.equal(tree({id:1023,n:6}),null);
    console.log('SI spell slots, green wall, environmental ranges and early growth passed');
}

const [game,pack]=process.argv.slice(2);
if (!game && !pack) process.exit(0);
assert(game && pack,'Supply both SERPENT_ISLE and SI_PACK');
const read=name=>readFileSync(join(pack,name));
const rows=file=>read(file).toString().trimEnd().split(/\r?\n/);
const gaps=new Set(rows('gaps.tsv').slice(1).map(r=>r.split('\t').slice(0,3).join('/')));
assert.equal(gaps.size,rows('gaps.tsv').length-1);

const tints=new Map(rows('tints.txt').map(line=>{
    const [index,hex]=line.split(/\s+/);
    return [+index,parseInt(hex,16)];
}));
for(const [slot,color] of iceTints)assert.equal(tints.get(slot),color,'Ice tint '+slot);
function check(archive,file,type,prefix) {
    const source=readFileSync(join(game,'STATIC',archive+'.VGA'));
    const [version,...data]=rows(file+'.txt');
    assert.equal(version,'exult-si-'+type+'-4x-v1');
    const result=new Map();
    for (const r of data) {
        if (r.startsWith('#')) continue;
        const [id,n,left,above,hash,tiles=1,samples=1,mode]=r.split(' ');
        const k=id+'_'+n;
        assert(!result.has(k),file+' duplicate '+k);
        const f=decodeFrame(flex(source,+id),+n,320);
        assert.deepEqual([+left,+above,parseInt(hash,16)],[f.left,f.above,fingerprint(f.data)],k);
        const name=prefix+k+'.png', png=read(name);
        const width=f.w*tiles*samples*4, height=f.h*tiles*samples*4;
        assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20),png[25]],[width,height,3],name);
        // Check all nonwinter sheets for collisions too, including
        // copied coastal and paving tiles whose PNG palette is ignored.
        if (mode==='tint') {
            const winter=archive==='SHAPES'&&([3,6,9,11,16,25,31,32,33,42,43,44,45,46,68,69].includes(+id)||
                [5,54,56,60].includes(+id)&&+n>=16);
            const p=png.indexOf('IDAT',33);
            const indices=inflateSync(png.subarray(p+4,p+4+png.readUInt32BE(p-4)));
            if(!winter) {
                for(const slot of iceTints.keys())assert(!indices.includes(slot),k+' reuses ice tint '+slot);
            } else if (+id===3||+id===6) {
                for(const [i,c] of f.pixels.entries()) if(c>=224&&c<=231) {
                    const pos=(4*Math.floor(i/8)+1)*(width+1)+4*(i%8)+2;
                    assert.equal(indices[pos],c,k+' live glint');
                }
            } else if (+id<42&&+id!==5) {
                for(const slot of new Set(indices))assert(slot===0||iceTints.has(slot),k+' snow slot '+slot);
            }
        }
        if (mode==='rgb') {
            if(r.endsWith(' cycle')||r.endsWith(' cycle-all'))
                assert.match(r,/ rgb (ground|solid|lit|roof|clear|glass|spirit) cycle(-all)?$/,k);
            const rgba=read('color/'+name);
            assert.deepEqual([rgba.readUInt32BE(16),rgba.readUInt32BE(20),rgba[25]],[width,height,6],name);
        }
        if (archive==='SHAPES' && id==='234') {
            assert(r.endsWith('rgb ground cycle'));
            const p=png.indexOf('IDAT',33);
            const indices=inflateSync(png.subarray(p+4,p+4+png.readUInt32BE(p-4)));
            for (let i=0; i<f.pixels.length; ++i) if (f.pixels[i]>=224) {
                const offset=Math.floor(i/f.w)*8*(width+1)+8*(i%f.w)+1;
                assert.equal(indices[offset],f.pixels[i],k+' live index');
            }
        }
        result.set(k,r);
    }
    for (let id=0; id<source.readUInt32LE(84); ++id) {
        if (!source.readUInt32LE(132+8*id)) continue;
        const shape=flex(source,id), {count,flat}=layout(shape);
        for (let n=0; n<count; ++n) {
            const f=decodeFrame(shape,n,320);
            const reported=gaps.delete([archive,id,n].join('/'));
            const built=result.has(id+'_'+n);
            assert.equal(+reported + +built,Number(flat || f.pixels.some(c=>c!==255)),archive+' '+id+'.'+n);
        }
    }
    console.log(archive+' verified '+result.size+' entries');
    return result;
}

const world=check('SHAPES','frames','indexed','');
const effects=check('SPRITES','sprites','sprites','sprite');
const faces=check('FACES','faces','faces','face');
assert.equal(gaps.size,0);
for (let n=0; n<32; ++n) {
    for (const id of [41,66,1024,1025,1026,1027,1028,1029]) assert(world.has(id+'_'+n));
}
for (const id of [465,487,488,248]) assert(world.has(id+'_0'));
for (const id of [384,985,1008,1009])
    for (let n=0; n<17; ++n) assert(world.has(id+'_'+n),'missing wave '+id+'.'+n);
assert(world.has('390_15') && world.has('390_18') && !world.has('390_7'));
for (const id of [0,1,2,3]) assert(faces.has(id+'_0'));
for (const id of [256,296]) assert(!faces.has(id+'_0'));
for (const k of ['35_0','48_5','12_0','473_0']) assert(!world.has(k),k);
// SI 490 is Dupre's shield, keyed to the SI source in check() above.
assert(world.get('490_0').endsWith('1 2 rgb solid'));
// SI 489 is the rod on the ridge. It must never inherit the BG party member.
assert(world.get('489_0').endsWith('1 2 rgb solid cycle'));
assert.equal(new Set([1024,1025,1026,1027,1028,1029].map(id=>
    fingerprint(read('color/'+id+'_16.png')))).size,6);
console.log('All populated slots accounted for. SI party, prow and archive boundaries passed.');

function checkPeople() {
    const [version,...data]=rows('npcs.txt');
    assert.equal(version,'exult-si-npc-4x-v1');
    const expected=new Set();
    const rosters=[monitorResidents,fawnResidents,moonshadeResidents,freedomResidents,dreamResidents,
        monkResidents,bullResidents,goblinResidents,gwaniResidents,skullResidents,spineResidents,mageResidents,
        toleranceResidents,castleResidents,furnaceResidents,forestResidents,storyResidents];
    // Yelinda has two body shapes under the same NPC number.
    const residents=rosters.flatMap(roster=>[...roster]);
    assert.equal(new Set(residents.map(pair=>pair.join('_'))).size,residents.length);
    const noPortrait=new Set([260,21,163,164,165,166,167,169,196,217,208,210,214,37,119,258,
        ...castleResidents.keys(),176,177,183,259,157,158,276]);
    for (const [npc,id] of residents) {
        // Some face slots are empty or contain unrelated art, including
        // the standard automatons and most of Freedom's prisoners.
        // The camp uses the numbered guards' bodies, not the unrelated
        // face slots of the same numbers. Only Pomdirgun has a portrait.
        const face=goblinResidents.has(npc)?goblinFaces.get(npc):
            skullResidents.has(npc)?skullFaces.get(npc):spineResidents.has(npc)?spineFaces.get(npc):
            npc===269?279:dreamFaces.get(npc)??gwaniFaces.get(npc)??npc;
        if(face!==undefined&&!noPortrait.has(npc)&&id!==747)assert(faces.has(face+'_0'));
        for (let n=0;n<32;n++) {
            const k=id+'_'+n;
            if (world.has(k)) expected.add(npc+'_'+k);
        }
    }
    const source=readFileSync(join(game,'STATIC','SHAPES.VGA'));
    for (const id of new Set([228,...residents.map(([,id])=>id)])) {
        const shape=flex(source,id);
        for (let n=0;n<layout(shape).count;n++) {
            const f=decodeFrame(shape,n);
            if (f.pixels.some(c=>c!==255)) assert(world.has(id+'_'+n),'Missing body '+id+'.'+n);
        }
    }
    const count=expected.size;
    for (const r of data) {
        if (r.startsWith('#')) continue;
        const [npc,id,n,...rest]=r.split(' '), k=id+'_'+n, name='npc'+npc+'_'+k+'.png';
        assert(expected.delete(npc+'_'+k),name);
        assert(rosters.some(roster=>roster.get(+npc)===+id));
        const options=world.get(k).split(' ').slice(2,5).concat('1','2','rgb');
        if(k==='401_9')options.push('spirit');
        assert.deepEqual(rest,options,name);
        const indexed=read(name),rgba=read('color/'+name);
        const f=decodeFrame(flex(source,+id),+n);
        for (const [png,type] of [[indexed,3],[rgba,6]]) {
            assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20),png[25]],[8*f.w,8*f.h,type],name);
        }
        assert(!rgba.equals(read('color/'+k+'.png')),name+' identical to shared body');
        if(!monitorResidents.has(+npc)) {
            const parts=components(decodeCompanion(rgba,name));
            assert.equal(parts.length,1,name+' disconnected silhouette');
        }
    }
    assert.equal(expected.size,0);
    for(const n of [0,16,17,19,26]) {
        const coats=[49,50,51].map(npc=>fingerprint(read('color/npc'+npc+'_855_'+n+'.png')));
        assert.equal(new Set(coats).size,3,'Indistinguishable captains in pose '+n);
        const habits=[...monkResidents].filter(([,id])=>id===250)
            .map(([npc])=>fingerprint(read('color/npc'+npc+'_250_'+n+'.png')));
        assert.equal(new Set(habits).size,8,'Indistinguishable monks in pose '+n);
        const coatsGwani=[...gwaniResidents].filter(([,id])=>id===862)
            .map(([npc])=>fingerprint(read('color/npc'+npc+'_862_'+n+'.png')));
        assert.equal(new Set(coatsGwani).size,7,'Indistinguishable Gwani in pose '+n);
    }
    for(const [id,npcs] of [[747,[...machines,160,161,162,186,187,188,189,190,125,126,129,202]],
        [805,[75,127]],[458,[57,196,128]],[883,[266,272]],
        [862,[140,141,142,143,144,145,146,148,153,154]],[818,[33,61]],[742,[13,48,70]],
        [652,[20,72,44]],[817,[17,163]],[451,[69,168,124]],[581,[22,167]],[766,[31,217]],
        [299,[64,201]],[814,[18,220]],[401,[169,219,81]],[469,[65,182]],[809,[62,26,181]],
        [462,[16,59,79,38]],[265,[60,218,39]],[454,[46,41]],[455,[56,68,42]],
        [319,[52,43]],[457,[58,40]],[816,[71,45]],[917,[275,295]],
        [226,[24,35]],[304,[15,36,78]],
        [725,[66,119,...Array.from({length:11},(_,i)=>108+i)]],
        [744,[21,101,102,103,104,105,106,107]],[691,[256,258,274]]]) {
        const front=npcs.map(npc=>fingerprint(read('color/npc'+npc+'_'+id+'_16.png')));
        assert.equal(new Set(front).size,npcs.length,'Indistinguishable residents on body '+id);
    }
    console.log('Verified '+count+' personal poses for '+residents.length+' SI appearances');
}
checkPeople();

// Survey complete chunks, with exclusive east and south bounds. Void,
// black cutaways, two-pixel registration markers and empty frames are
// intentional. Collect creature generators separately from scenery.
function survey(name,x0,y0,x1,y1,onFixed,onMovable,expectedMovable,onRecord) {
    const data=file=>readFileSync(join(game,'STATIC',file));
    const map=data('U7MAP'),chunks=data('U7CHUNKS'),shapes=data('SHAPES.VGA');
    const regions=new Map(),ignored=new Set(),spawns=new Set();
    let terrain=0,fixed=0;
    function covered(value) {
        const id=value&1023, n=value>>10&31, k=id+'_'+n;
        if (world.has(k)) return 1;
        if (!ignored.has(k)) {
            const f=decodeFrame(flex(shapes,id),n);
            if (id===12 && n<=1) assert(f.pixels.every(c=>c===(n===0?226:175)),k);
            else if (k==='10_16') assert(f.pixels.every(c=>c===132),k); // Plain charcoal runner.
            else if (k==='12_4'||k==='40_17') assert(f.pixels.every(c=>c===73),k); // Solid ice.
            else if (k==='324_4') { // Registration frame above the southern passages.
                assert.deepEqual([f.w,f.h],[64,64]);
                assert(f.pixels.every((c,i)=>c===(i<64||i>=4032||i%64===0||i%64===63?20:255)),k);
            }
            else if (k==='905_10') { // Pale diagonal fill over the ice caves.
                assert.deepEqual([f.w,f.h],[28,52]);
                assert(f.pixels.every(c=>c===73||c===255),k);
            }
            else if (k==='198_5') assert(f.pixels.every(c=>c===251||c===255),k); // Arch light.
            else if (k==='35_0') assert(f.pixels.every(c=>c===244),k); // Damage cell.
            else if (k==='35_1') assert(f.pixels.every(c=>c===80),k);
            else if (k==='98_0'||k==='102_0') assert(f.pixels.every(c=>c===93),k);
            else if (k==='380_0'||k==='473_0'||k==='615_0') assert(f.pixels.every(c=>c===246||c===255),k);
            else if (id===71&&[1,3,12,19,22,25,26].includes(n))assert(f.pixels.every(c=>c===147),k);
            else if (k==='152_0') { // Cave cutaway with five dark flecks.
                assert(f.pixels.every(c=>[0,146,147,255].includes(c)),k);
                assert.equal(f.pixels.filter(c=>c===146||c===147).length,5);
            }
            else if (k==='961_0') { // Barge registration, hidden during play.
                assert.deepEqual([f.w,f.h],[70,69]);
                assert(f.pixels.every(c=>c===22||c===81||c===255),k);
            } else if (k==='769_7') { // Black wall cutaway with three dark flecks.
                assert(f.pixels.every(c=>c===0||c===132||c===255),k);
                assert.equal(f.pixels.filter(c=>c===132).length,3);
            } else if (k==='899_10') {
                assert(f.pixels.every((c,i)=>c===(i===0||i===f.pixels.length-1?171:255)),k);
            } else assert(f.pixels.every(c=>c===0 || c===133 || c===255),name+' gap '+k);
            ignored.add(k);
        }
        return 0;
    }
    for (let cy=y0/16;cy<y1/16;cy++) for (let cx=x0/16;cx<x1/16;cx++) {
        const region=(cy>>4)*12+(cx>>4), slot=(cy&15)*16+(cx&15);
        const base=map.readUInt16LE(region*512+slot*2)*512;
        for (let offset=0;offset<512;offset+=2)
            terrain+=covered(chunks.readUInt16LE(base+offset));
        if (!regions.has(region)) regions.set(region,data('U7IFIX'+region.toString(16).padStart(2,'0')));
        const objects=regions.get(region);
        if (!objects.readUInt32LE(132+slot*8)) continue;
        const list=flex(objects,slot);
        assert.equal(list.length%4,0);
        for (let p=0;p<list.length;p+=4) {
            const value=list.readUInt16LE(p+2);
            fixed+=covered(value);
            onFixed?.(value&1023,value>>10&31,cx*16+(list[p]>>4),cy*16+(list[p]&15),list[p+1]&15);
        }
    }
    // Only count top-level IREG objects. Contents of chests and bags
    // use coordinates relative to the container gump, not the world.
    const init=data('INITGAME.DAT'),tfa=data('TFA.DAT'),seen=new Set();
    const banquet=[];
    let movable=0;
    for (let i=0;i<init.readUInt32LE(84);i++) {
        if (!init.readUInt32LE(132+i*8)) continue;
        const entry=flex(init,i);
        const match=/^u7ireg([0-9a-f]{2})\0/i.exec(entry.toString('ascii',0,13));
        if (!match) continue;
        const region=parseInt(match[1],16);
        if (!regions.has(region)) continue;
        seen.add(region);
        let depth=0,root;
        for (let p=13;p<entry.length;) {
            const len=entry[p++];
            if (len<2) {
                if (depth) --depth;
                continue;
            }
            assert([6,12,18].includes(len)&&p+len<=entry.length,'IREG record in '+region);
            const val=entry.readUInt16LE(p+2),id=val&1023,cls=tfa[id*3+1]&15;
            const x=region%12*256+entry[p],y=Math.floor(region/12)*256+entry[p+1];
            // A nested item belongs to the last top-level container.
            // Expose its world location without counting its contents twice.
            if(onRecord) {
                if(!depth)root=x>=x0&&x<x1&&y>=y0&&y<y1?[id,x,y]:null;
                if(root)onRecord(root,id,val>>10&31,entry,p,len,depth);
            }
            if (!depth && x>=x0 && x<x1 && y>=y0 && y<y1) {
                if (cls===7 && len===12 && (entry[p+4]&15)===1)
                    spawns.add(entry.readUInt16LE(p+10)&1023);
                if (id!==275 && id!==607) {
                    movable+=covered(val);
                    onMovable?.(id,val>>10&31,x,y,entry[p+(len===6?4:9)]>>4);
                }
                if (id===964 && y===2682) banquet.push([x,val>>10&31]);
            }
            if (len===12&&cls!==7&&cls!==11&&entry.readUInt16LE(p+4)) ++depth;
            p+=len;
        }
        assert.equal(depth,0);
    }
    assert.deepEqual(seen,new Set(regions.keys()));
    if(expectedMovable===undefined)assert(movable>0);
    else assert.equal(movable,expectedMovable,name);
    console.log(name+' checked '+terrain+' terrain, '+fixed+' fixed and '+movable+' movable placements');
    return {shapes,banquet,spawns};
}

function checkMonitor() {
    const {shapes,banquet}=survey('Monitor',768,2448,1152,2784);
    // The upper arm of the U-shaped table is four overlapping pieces.
    // Probe the actual alpha plane across every join at three depths.
    const top=banquet.map(([x,n])=>{
        const f=decodeFrame(flex(shapes,964),n);
        const png=read('color/964_'+n+'.png'),p=png.indexOf('IDAT',33);
        const pixels=inflateSync(png.subarray(p+4,p+4+png.readUInt32BE(p-4)));
        return (u,v)=>{
            const i=u-8*((x+1)*8-f.left),j=v-8*(2683*8-f.above);
            return i>=0&&i<8*f.w&&j>=0&&j<8*f.h&&pixels[j*(32*f.w+1)+4*i+4]===255;
        };
    });
    assert.equal(top.length,4);
    for (const y of [2678,2679,2680]) for (let i=1046*64;i<1065*64;i++)
        assert(top.some(hit=>hit(i,y*64)),'Gap in the banquet table at '+i/64+','+y);
    for (const [id,count] of [[300,32],[717,11],[977,10],[873,32],[695,12],[976,4],
        [729,3],[1005,6],[1007,4],[1010,7],[1019,13]]) {
        for (let n=0;n<count;n++) assert(world.has(id+'_'+n),'Missing interior state '+id+'.'+n);
    }
    for (const k of ['522_6','519_0','616_19']) assert(world.get(k).endsWith('cycle-all'),k);
    for (const [id,count] of [[270,24],[376,24],[432,16],[433,16],[290,8],[291,8],
        [326,18],[470,8],[998,2]]) {
        for (let n=0;n<count;n++) assert(world.has(id+'_'+n),'Monitor state '+id+'.'+n);
    }
    for (const k of ['293_10','849_10','868_4','868_5','361_1','361_4','810_0'])
        assert(world.has(k),k);
    for (const k of ['270_23','376_23','432_15','433_15'])
        assert(world.get(k).endsWith('solid cycle'),k);
    for (const k of ['338_4','338_5']) assert(world.get(k).endsWith('lit cycle-all'),k);
    const jets=new Set();
    for (let n=0;n<6;n++) {
        const png=read('326_'+n+'.png'), p=png.indexOf('IDAT',33);
        const inks=inflateSync(png.subarray(p+4,p+4+png.readUInt32BE(p-4)));
        for (let c=224;c<=231;c++) assert(inks.includes(c),'missing jet glint '+c);
        jets.add(fingerprint(inks));
    }
    assert.equal(jets.size,6);
}
checkMonitor();

function checkTrial() {
    const {shapes,spawns}=survey("Knight's Test and woods",736,2032,1184,2448);
    for (const id of [179,302,665,691,882]) assert(spawns.has(id),'Missing generator '+id);
    for (const id of [...spawns,447,449,478,754,327,785,479,296,200,965,240]) {
        const shape=flex(shapes,id);
        for (let n=0;n<layout(shape).count;n++) {
            const f=decodeFrame(shape,n);
            if (f.pixels.some(c=>c!==255)) assert(world.has(id+'_'+n),'Missing Test frame '+id+'.'+n);
        }
    }
    for (let n=1;n<=16;n++) assert(world.get('159_'+n).endsWith('rgb lit'));
    for (let n=0;n<3;n++) assert(world.get('965_'+n).endsWith('lit cycle-all'));
    // Keep each cycling index at its original location, even in the
    // smaller live flecks within the otherwise solid blue inlay.
    for (const [id,n] of [[18,27],[200,1],[296,2],[965,0],[965,1],[965,2]]) {
        const k=id+'_'+n, f=decodeFrame(flex(shapes,id),n);
        const png=read(k+'.png'), p=png.indexOf('IDAT',33);
        const pixels=inflateSync(png.subarray(p+4,p+4+png.readUInt32BE(p-4)));
        const stride=png.readUInt32BE(16)+1, scale=id===18?4:8;
        if (id!==18) assert(world.get(k).endsWith('cycle-all'),k);
        for (let i=0;i<f.pixels.length;i++) {
            const c=f.pixels[i];
            if (c<224 || c===255) continue;
            const pos=(scale*Math.floor(i/f.w)+1)*stride+1+scale*(i%f.w);
            assert.equal(pixels[pos],c,k+' lost palette index '+c);
        }
    }
    for (const k of ['159_0','159_17','899_10','965_3','941_0']) assert(!world.has(k),k);
    console.log('Verified '+spawns.size+' encounter shapes, wildlife, pillars, traps and relics');
}
checkTrial();

function alphaPlane(k) {
    const {pixel}=decodeCompanion(read('color/'+k+'.png'),k);
    return (x,y)=>pixel(x,y)&255;
}

function checkHighlights(shapes,k,sample=0) {
    const [id,n]=k.split('_').map(Number),f=decodeFrame(flex(shapes,id),n);
    const png=read(k+'.png'),p=png.indexOf('IDAT',33);
    const data=inflateSync(png.subarray(p+4,p+4+png.readUInt32BE(p-4)));
    for(const [i,c] of f.pixels.entries())if(c>=224&&c!==255) {
        const offset=(8*Math.floor(i/f.w)+sample)*(8*f.w+1)+8*(i%f.w)+sample+1;
        assert.equal(data[offset],c,k+' lost live highlight');
    }
}

function checkGlass(shapes,id,n) {
    const k=id+'_'+n,f=decodeFrame(flex(shapes,id),n),alpha=alphaPlane(k);
    assert(world.get(k).endsWith(id===153?'rgb glass':'rgb clear'));
    for(let p=0;p<f.pixels.length;p++)if(f.pixels[p]>=240&&f.pixels[p]!==255)
        assert.equal(alpha(8*(p%f.w)+4,8*Math.floor(p/f.w)+4),0,k+' painted over a transform');
}

function checkFawn() {
    const spans=[],decks=new Map(),arches=new Map();
    const {shapes,spawns}=survey('Fawn',848,1616,1152,2000,(id,n,x,y,z)=>{
        if(id===829&&z===5)decks.set(x+','+y,n);
        if(id===212||id===213) {
            arches.set(x+','+y,n);
            if(n===14&&id===212||n===12&&id===213)spans.push({x,y,vertical:id===213,n});
        }
    });
    assert.equal(arches.size,24);
    const surfaces=new Map();
    let bridges=0;
    for(const {x,y,vertical,n} of spans) {
        const pos=(u,v)=>(x+(vertical?v:u))+','+(y+(vertical?u:v));
        if(arches.get(pos(0,7))!==n)continue;
        ++bridges;
        for(const v of [0,7])assert.equal(arches.get(pos(12,v)),n+1);
        // Each 4x4 panel overlaps its neighbour with a dropped edge.
        // Check the walking surface at all three seams on both strips.
        for(const v of [3,7]) for(const u of [0,4,8,12]) {
            const frame=decks.get(pos(u,v));
            assert([0,1,11].includes(frame),'Missing deck at '+pos(u,v));
            if(!surfaces.has(frame))surfaces.set(frame,alphaPlane('829_'+frame));
            const alpha=surfaces.get(frame);
            for(let t=8;t<248;t++)for(const d of [0,1,254,255]) {
                assert.equal(alpha(t,d),255,'Open horizontal deck joint');
                assert.equal(alpha(d,t),255,'Open vertical deck joint');
            }
        }
    }
    assert.equal(bridges,6);
    for(const id of [381,521,536])assert(spawns.has(id),'Missing Fawn generator '+id);
    const rooms=[268,282,292,293,336,543,578,628,633,657,675,678,682,760,821,837,847,849,
        851,858,890,919,971,1003];
    for(const id of [14,15,36,38,39,74,212,213,246,516,515,767,773,908,966,156,...rooms,...spawns]) {
        const shape=flex(shapes,id);
        for(let n=0;n<layout(shape).count;n++) {
            if(id===212&&n<14||id===213&&n<12)continue;
            const f=decodeFrame(shape,n);
            if(f.pixels.some(c=>c!==255))assert(world.has(id+'_'+n),'Missing Fawn state '+id+'.'+n);
        }
    }
    // The two-tile sections of Jendon's bar meet along a 128-sample
    // edge. Include the two corners, both runs and the lower end cap.
    for(const [a,b,vertical] of [[18,16,false],[16,16,false],[16,22,false],
        [18,24,true],[22,24,true],[24,24,true],[24,27,true]]) {
        const first=alphaPlane('847_'+a),second=alphaPlane('847_'+b);
        for(let i=8;i<120;i++) {
            assert.equal(vertical?first(i,127):first(127,i),255,'Open bar edge '+a);
            assert.equal(vertical?second(i,0):second(0,i),255,'Open bar edge '+b);
        }
    }
    assert(!world.has('518_25'));
    for(const k of ['521_16','675_23','682_12','760_0'])checkHighlights(shapes,k);
    console.log('Fawn bar joins, room states and '+spawns.size+' encounter shapes passed');
    for(const [id,count] of [[153,12],[889,2],[841,1]])for(let i=0;i<count;i++) {
        checkGlass(shapes,id,i+(id===153?0:id===889?6:1));
    }
    for(const k of ['526_6','526_7','992_1','992_2'])assert(world.get(k).endsWith('rgb lit'));
    console.log('Fawn bridge decks, drawbridge, doors, roof states and translucent effects passed');
}
checkFawn();

function checkMoonshade() {
    const gate=[],canopy=new Set(),steps=new Map();
    let vines=0,bridges=0;
    const {shapes,spawns}=survey('Moonshade',2032,1712,2528,2160,(id,n,x,y,z)=>{
        if(id===685&&z===0)++vines;
        if((id===212||id===213)&&(n===6||n===7))++bridges;
    },(id,n,x,y,z)=>{
        if(id===684&&n===2&&z===6)canopy.add(x+','+y);
        if(id===160)gate.push([n,x,y,z]);
        if(id>=426&&id<=430&&(n===6||n===7))steps.set(id+'_'+n,[x,y,z]);
    });
    assert.equal(vines,26);
    assert.equal(canopy.size,64);
    assert.equal(bridges,7);
    for(const id of [329,382,846])assert(spawns.has(id),'Missing Moonshade generator '+id);
    const rooms=[188,243,338,340,404,409,481,483,587,641,646,649,653,671,689,690,692,
        695,697,715,718,719,741,745,749,752,786,797,812,825,827,842,848,898,912,944,984];
    for(const id of [18,57,154,160,212,213,233,426,427,428,429,430,453,497,648,656,673,683,684,685,740,776,
        779,790,833,841,913,920,934,960,993,...rooms,...spawns]) {
        const shape=flex(shapes,id);
        for(let n=0;n<layout(shape).count;n++) {
            const f=decodeFrame(shape,n);
            if(f.pixels.some(c=>c!==255))assert(world.has(id+'_'+n),'Missing Moonshade state '+id+'.'+n);
        }
    }
    for(const k of ['961_0','769_7'])assert(!world.has(k),k);
    // The crossbars overlap at four-tile intervals, with a source
    // pixel of overhang on either side. Follow both rails end to end.
    const lattice=alphaPlane('684_2');
    for(let p=8;p<264;p++)for(const edge of [7,263]) {
        assert.equal(lattice(p,edge),255,'Open trellis row');
        assert.equal(lattice(edge,p),255,'Open trellis column');
    }
    assert.deepEqual(gate.sort(([a],[b])=>a-b),[[0,2456,2087,0],[1,2460,2087,0],
        [2,2456,2091,0],[3,2460,2091,0]]);
    for(const [n] of gate) {
        const k='160_'+n,{w,h,pixel}=decodeCompanion(read('color/'+k+'.png'),k);
        for(let x=0;x<w;x++)assert.equal(pixel(x,n&2?0:h-1)&255,255,k+' row seam');
        for(let y=0;y<h;y++)assert.equal(pixel(n&1?0:w-1,y)&255,255,k+' column seam');
    }
    // Follow the runner over the fold at the front of each tread.
    // The two PNGs must agree on the weave wherever they overlap.
    assert.equal(steps.size,10);
    for(let id=426;id<=430;id++) {
        const halves=[6,7].map(n=>{
            const k=id+'_'+n,[x,y,z]=steps.get(k);
            assert.deepEqual([x,y,z],[2307+3*(n-6),1836-(id-426),0]);
            const {left}=decodeFrame(flex(shapes,id),n);
            const start=8*((x-2307)*8-left+4*(id-426));
            return {...decodeCompanion(read('color/'+k+'.png'),k),start};
        });
        for(let y=0;y<96;y++)for(let x=-42;x<17;x++) {
            const u=x+Math.max(0,y-68);
            const colors=halves.filter(h=>u>=h.start&&u<h.start+h.w)
                .map(h=>h.pixel(u-h.start,y)).filter(c=>c&255);
            assert.equal(new Set(colors).size,1,'Runner joint '+id+' at '+x+','+y);
        }
    }
    for(const id of [833,841])for(let n=1;n<=4;n++)checkGlass(shapes,id,n);
    for(const k of ['233_3','648_3','673_10','673_12','934_0'])checkHighlights(shapes,k);
    for(const n of [12,13])assert(read('color/740_0.png').equals(read('color/740_'+n+'.png')));
    console.log('Moonshade vineyard, gate and stair joints, glazing, cycling colors and press states passed');
    for(const k of ['338_16','749_0','749_1','749_16','749_21','749_27','810_8','825_9'])checkHighlights(shapes,k);
    for(const k of ['338_16','825_0','825_9'])assert(world.get(k).includes('rgb lit'));
    for(const k of ['696_21','810_9'])assert(!world.has(k));
    for(const n of [0,6]) {
        const clock=i=>read('color/695_'+(n+i)+'.png');
        assert(clock(0).equals(clock(3))&&clock(2).equals(clock(5)));
        assert.equal(new Set([0,1,2,4].map(i=>fingerprint(clock(i)))).size,4);
    }
    const harp=alphaPlane('745_1');
    const slots=new Set(Array.from({length:64},(_,i)=>harp(8*7,8*10+i)));
    assert.deepEqual(slots,new Set([0,255]),'Closed spaces between harp strings');
    for(const n of [27,28]) {
        const k='762_'+n,{h,pixel}=decodeCompanion(read('color/'+k+'.png'),k);
        for(const x of [79,97])assert.equal(pixel(x,n===27?36:h-37)>>>8,0x9edfea,k+' eye position');
    }
    console.log('Moonshade furnishings, clock, harp, alchemy and '+spawns.size+' encounter shapes passed');
}
checkMoonshade();

function checkFreedom() {
    const planks=[],bridges=[],winches=[],stones=[];
    function feature(id,n,x,y,z) {
        if(id===582)planks.push([x,y,z,n]);
        if(id===515)bridges.push([x,y,z]);
        if(id===949)winches.push([x,y,z]);
        if(id===894&&n===7)stones.push([x,y]);
    }
    // The two bands cover all six Freedom regions in location_ids.uc
    // and their approaches, excluding the Isle of the Mad Mage.
    const north=survey('Freedom north',2160,1296,2688,1408,feature,feature);
    const {shapes,spawns}=survey('Freedom south',2000,1408,2688,1824,feature,feature);
    for(const id of north.spawns)spawns.add(id);
    for(const id of [247,259,337,372,917])assert(spawns.has(id),'Missing Freedom generator '+id);
    for(const id of [...spawns,885,515,582,949,787,788,303,935,936,711,796,952,667,297,756,200]) {
        const shape=flex(shapes,id);
        for(let n=0;n<layout(shape).count;n++) {
            const f=decodeFrame(shape,n);
            if(f.pixels.some(c=>c!==255))assert(world.has(id+'_'+n),'Missing Freedom state '+id+'.'+n);
        }
    }
    const across=(a,b)=>a[1]-b[1]||a[0]-b[0];
    assert.deepEqual(planks.sort(across),[1488,1493,1498,1503].flatMap(y=>[[2357,y,10,2],[2365,y,10,2]]));
    assert.deepEqual(bridges.sort(across),[[2488,1389,0],[2492,1389,0]]);
    assert.deepEqual(winches.sort(across),[[2488,1381,0],[2361,1490,11]]);
    assert.deepEqual(stones.sort(across),[[2479,1647],[2498,1647],[2479,1666],[2498,1666]]);
    for(let n=0;n<15;n++)assert(world.has('876_'+n));
    assert(world.get('401_9').endsWith('rgb spirit'));
    for(const k of ['521_16','673_10'])assert(world.get(k).endsWith('rgb ground cycle'),k);
    for(const [id,count] of [[840,20],[843,30],[844,30]]) {
        for(let n=0;n<count;n++)assert(world.get(id+'_'+n).endsWith('rgb ground'));
        assert(!world.has(id+'_'+count));
    }
    for(const [id,n] of [[667,1],[667,2],[667,3],[151,13],[152,16],[152,17]]) {
        const k=id+'_'+n,{w,h,pixel}=decodeCompanion(read('color/'+k+'.png'),k);
        let ink=0;
        for(let i=0;i<w*h;i++)if(pixel(i%w,Math.floor(i/w))&255)ink++;
        assert(ink>w&&ink<w*h/4,k+' silk coverage');
    }
    for(const id of [247,711,796,885,952]) {
        const shape=flex(shapes,id);
        for(let n=0;n<layout(shape).count;n++) {
            const f=decodeFrame(shape,n);
            if(!f.pixels.some(c=>c>=224&&c!==255))continue;
            const k=id+'_'+n;
            const surface=id===247||id===885?'spirit':id===796?'lit':'solid';
            assert(world.get(k).endsWith(surface+(f.pixels.some(c=>c>=240&&c!==255)?' cycle-all':' cycle')),k);
            checkHighlights(shapes,k);
        }
    }
    console.log('Freedom drawbridge, winches, catwalk, shrine, cycling colors and '+spawns.size+' encounter shapes passed');
}
checkFreedom();

function checkDreamRealm() {
    const ruins=[],rug=[],doors=[],pulse=new Set();
    const swamp=survey('Gorlab Swamp',1328,1360,1776,1664,null,(id,n,x,y,z)=>{
        if(id===289)ruins.push([x,y,z]);
    });
    assert.deepEqual(ruins.sort((a,b)=>a[0]-b[0]),[[1556,1419,6],[1561,1415,6],[1565,1419,6]]);
    function location(id,n,x,y,z) {
        if(id===187)rug.push([x,y,n]);
        if(id===225||id===471)doors.push([id,x,y,z,n]);
        if(id===726)pulse.add(n);
    }
    // Both sides of the world wrap are required. Check each superchunk
    // in its own U7MAP coordinates, including the outer boundary chunks.
    const west=survey('Dream Realm west',2800,1024,3072,1552,location,location);
    const east=survey('Dream Realm east',0,1024,256,1552,location,location);
    const spawns=new Set([...west.spawns,...east.spawns]),{shapes}=west;
    for(const id of [312,492,915])assert(swamp.spawns.has(id),'Missing Gorlab generator '+id);
    for(const id of [230,521,763,885])assert(spawns.has(id),'Missing dream generator '+id);
    const expected=[0,11,1,9,12,8,2,10,3];
    assert.deepEqual(rug.sort((a,b)=>a[1]-b[1]||a[0]-b[0]),
        expected.map((n,i)=>[2917+i%3*4,1076+Math.floor(i/3)*4,n]));
    assert.deepEqual(doors.sort((a,b)=>a[0]-b[0]||a[3]-b[3]),
        [[225,2927,1463,0,4],[225,2927,1463,5,20],[471,2927,1467,0,4],[471,2927,1467,5,20]]);
    assert.equal(pulse.size,30);
    for(const id of new Set([...swamp.spawns,...spawns,335,289,194,187,726,727,614,225,471,305,688,463])) {
        const shape=flex(shapes,id);
        for(let n=0;n<layout(shape).count;n++) {
            const f=decodeFrame(shape,n);
            if(f.pixels.some(c=>c!==255))assert(world.has(id+'_'+n),'Missing Gorlab or dream state '+id+'.'+n);
        }
    }
    for(const id of [75,77,80,81,82,83])for(let n=0;n<32;n++) {
        const f=decodeFrame(flex(shapes,id),n);
        assert.equal(world.has(id+'_'+n),f.pixels.some(Boolean),'Dream ledge '+id+'.'+n);
    }
    for(const n of [17,18,19,28,29,31]) {
        const k='63_'+n,f=decodeFrame(flex(shapes,63),n),png=read(k+'.png');
        const p=png.indexOf('IDAT',33);
        const data=inflateSync(png.subarray(p+4,p+4+png.readUInt32BE(p-4)));
        for(const [i,c] of f.pixels.entries())if(c>=224)
            assert.equal(data[(4*(i>>3)+1)*33+4*(i&7)+2],c,k+' lost spark');
    }
    for(const n of [0,1]) {
        assert(world.get('727_'+n).endsWith('rgb lit cycle'));
        checkHighlights(shapes,'727_'+n);
    }
    assert(!world.has('380_0'));
    for(let n=1;n<10;n++) {
        const k='380_'+n,f=decodeFrame(flex(shapes,380),n),alpha=alphaPlane(k);
        assert(world.get(k).endsWith('rgb clear cycle'));
        for(const [i,c] of f.pixels.entries())
            assert.equal(alpha(8*(i%f.w)+4,8*Math.floor(i/f.w)+4),c>=240?0:255,k);
    }
    console.log('Dream ledges, carpet, castle doors, crystal, Wall of Lights, '+swamp.spawns.size+
        ' Gorlab and '+spawns.size+' dream encounter shapes passed');
}
checkDreamRealm();

function checkMonkIsle() {
    const sites=[];
    function collect(id,n,x,y,z) {
        sites.push([id,n,x,y,z]);
    }
    const isle=survey('Monk Isle',2240,928,2560,1280,collect,collect);
    const below=survey('Monk Isle passages',2592,1024,2816,1248,collect,collect);
    const at=id=>sites.filter(site=>site[0]===id).map(site=>site.slice(1))
        .sort((a,b)=>a[3]-b[3]||a[1]-b[1]||a[2]-b[2]);
    assert.deepEqual(at(759),[2453,2456,2459].map(x=>[0,x,1065,13]));
    assert.deepEqual(at(998),[[3,2408,1138,0]]);
    const ankh=alphaPlane('998_3');
    assert.deepEqual([42,66,90].map(x=>ankh(x,47)),[255,0,255],'Ankh opening');
    assert.deepEqual(at(898),[[0,2409,1141,0]]);
    assert.deepEqual(at(642),[[18,2409,1141,2],[19,2425,1160,4]]);
    assert.deepEqual(at(705),[[4,2427,1160,4]]);
    assert.deepEqual(at(505),[[2,2423,1171,2]]);
    assert.deepEqual(at(707),[[4,2423,1177,2],[5,2426,1161,2]]);
    for(const [id,x] of [[516,2407],[246,2411]])
        assert.deepEqual(at(id),[[8,x,1179,0],[24,x,1179,5]]);
    assert.deepEqual(at(155).filter(a=>a[3]===9),[[5,2407,1179,9],[6,2411,1179,9]]);
    assert.equal(at(1021).length,18);
    assert.deepEqual(at(870),[[4,2744,1085,1]]);
    assert.deepEqual(at(854),[[16,2739,1126,0],[16,2749,1126,0]]);
    assert.deepEqual(at(160),[[0,2743,1143,0],[2,2743,1147,0],[1,2747,1143,0],[3,2747,1147,0]]);
    assert.deepEqual(isle.spawns,new Set([530,706,915]));
    assert.deepEqual(below.spawns,new Set([523,528]));
    const {shapes}=isle;
    for(const id of [...isle.spawns,...below.spawns,155,161,306,418,505,705,707,738,759,870,1021]) {
        const shape=flex(shapes,id);
        for(let n=0;n<layout(shape).count;n++) {
            const f=decodeFrame(shape,n);
            if(f.pixels.some(c=>c!==255))assert(world.has(id+'_'+n),'Missing Monk Isle state '+id+'.'+n);
        }
    }
    // A repeat of the same swing must not cause a change in the metal.
    const color=k=>read('color/'+k+'.png');
    const swing=[0,1,2,1,0,5,6,5];
    for(let n=0;n<24;n++)
        assert(color('759_'+n).equals(color('759_'+swing[n%8])),'Bell phase '+n);
    assert.equal(new Set(swing.map(n=>fingerprint(color('759_'+n)))).size,5);
    // Same boards, different origins. Preserve each SI record's anchor.
    for(const [a,b] of [['870_0','870_2'],['870_3','515_3']])
        assert(color(a).equals(color(b)),a+' bridge surface');
    assert(world.get('707_6').endsWith('rgb solid cycle'));
    checkHighlights(shapes,'707_6');
    for(const [n,want] of [9,4,2,0].entries()) {
        const bush=decodeCompanion(color('1021_'+n),'berry bush '+n);
        const fruit=components({...bush,pixel:(x,y)=>{
            const c=bush.pixel(x,y);
            return (c>>>24)>130&&(c>>16&255)<66?255:0;
        }});
        assert.equal(fruit.filter(area=>area>32).length,want,'Harvest state '+n);
    }
    console.log('Monk Isle belfry, altar, library, harvest, doors, drawbridge and five encounter shapes passed');
}
checkMonkIsle();

function checkSleepingBull() {
    const sites=[];
    const collect=(id,n,x,y,z)=>sites.push([id,n,x,y,z]);
    const inn=survey('Sleeping Bull and approaches',1024,2016,1408,2432,collect,collect);
    const coast=survey('Southeast coast',1408,2320,1568,2432,collect,collect);
    const jail=survey("Hawk's jail",2800,192,2816,224,collect,collect);
    const at=(id,n)=>sites.filter(a=>a[0]===id&&a[1]===n).map(a=>a.slice(2))
        .sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
    assert.deepEqual(at(360,7),[[1315,2228,0]]);
    const sign=decodeCompanion(read('color/360_7.png'),'bull sign');
    assert.equal(components(sign).length,1,'Detached bull sign');
    for(let y=0;y<sign.h;y++)assert.equal(sign.pixel(sign.w-1,y)&255,0,'Clipped tail');
    for(const n of [1,2,6])assert(world.has('23_'+n));
    assert.deepEqual(at(829,8),[[1303,2203,5]]);
    assert.deepEqual(at(173,5),Array.from({length:11},(_,i)=>[1303,2203+4*i,11]));
    assert.deepEqual(at(173,9),[2223,2227,2231,2283,2287,2291].map(y=>[y<2283?1291:1207,y,11]));
    for(let i=0;i<3;i++)assert.deepEqual(at(162,9+i),[[1223+4*i,2275,5]]);
    for(const k of ['173_5','173_9','162_9','162_10','162_11']) {
        assert(world.get(k).endsWith('rgb roof'),k);
        const alpha=alphaPlane(k),dy=k.startsWith('173')?8:0;
        for(let y=dy;y<256+dy;y++)for(let x=0;x<256;x++)
            if(alpha(x,y)!==255)assert.fail(k+' roof hole at '+x+','+y);
    }
    // Check the bar, guest rooms and front steps independently of
    // the hidden barge marker used by the ferry.
    assert.deepEqual(at(847,1).filter(a=>a[1]===2230),[1283,1285,1287,1289].map(x=>[x,2230,0]));
    for(const [id,blankets] of [[696,[7,7,7,7,7,17,9,18,9,17]],[1011,[11,7,17]]]) {
        const beds=at(id,0).filter(([x,y,z])=>x>=1250&&x<=1312&&y>=2192&&y<2256&&z===6);
        assert.equal(beds.length,blankets.length);
        for(const [i,[x,y]] of beds.entries())
            assert(at(id,blankets[i]).some(([u,v,z])=>x===u&&y===v&&z===7),'Bedding at '+x+','+y);
    }
    for(let i=0;i<5;i++)assert(at(430-i,0).some(([x,y,z])=>x===1307&&y===2225+i&&z===0));
    assert.deepEqual(at(251,5),[[1389,2209,5]]);
    assert.deepEqual(at(251,6),[[1391,2209,5]]);
    assert.deepEqual(at(961,0),[[1392,2220,0]]);
    assert(!world.has('961_0'));
    assert.deepEqual(at(376,10).filter(([x])=>x===2809),[197,206,216].map(y=>[2809,y,0]));
    assert.deepEqual(at(696,2).filter(([x])=>x===2805),[195,204,213].map(y=>[2805,y,0]));
    assert.deepEqual(at(435,0).filter(([x])=>x===2809),[[2809,199,1],[2809,208,1]]);
    assert.equal(at(411,4).length,10);
    assert.deepEqual(at(951,3),[[1379,2381,1]]);
    for(const [n,x,y] of [[5,1221,2215],[6,1348,2230],[11,1347,2254]])
        assert.deepEqual(at(163,n),[[x,y,0]]);
    assert.deepEqual(inn.spawns,new Set([502,537,529,510,498,500,970,509,716,495,811]));
    assert.equal(coast.spawns.size+jail.spawns.size,0);
    for(const id of [...inn.spawns,162,163,173,360,772,951]) {
        const shape=flex(inn.shapes,id);
        for(let n=0;n<layout(shape).count;n++) {
            const f=decodeFrame(shape,n);
            if(f.pixels.some(c=>c!==255))assert(world.has(id+'_'+n),'Missing Sleeping Bull state '+id+'.'+n);
        }
    }
    console.log('Sleeping Bull roof seams, guest rooms, ferry, jail and eleven encounter shapes passed');
}
checkSleepingBull();

function checkGoblinCamp() {
    const sites=[];
    const collect=(id,n,x,y,z)=>sites.push([id,n,x,y,z]);
    const area=(name,...bounds)=>survey(name,...bounds,collect,collect);
    const camp=area('Goblin camp and forest',576,1168,800,1600);
    const west=area('Western shore',480,1168,576,1600);
    const tree=area('Hollow tree',544,1792,640,1888);
    const caves=area('Lower goblin caves',288,1824,544,2048);
    const exit=area('Upper goblin caves',432,1632,608,1792);
    const {shapes}=camp;
    const at=(id,n)=>sites.filter(a=>a[0]===id&&a[1]===n).map(a=>a.slice(2))
        .sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
    for(const n of [0,1])assert.deepEqual(at(470,n),[[713,1340,2*n],[774,1351,2*n]]);
    assert.deepEqual(at(796,2),[[713,1333,0],[611,1406,0]]);
    assert.deepEqual(at(796,3),[[726,1343,0],[426,2014,0]]);
    assert.deepEqual(at(267,0),[[603,1829,2]]);
    assert.deepEqual(at(636,0),[[701,1510,0]]);
    assert.deepEqual(at(854,9),[[783,1499,2]]);
    assert.deepEqual(at(718,2),[[783,1500,0]]);
    assert.deepEqual(at(553,0),[[327,1847,2]]);
    for(const [n,x,y] of [[0,603,1832],[2,520,1928],[5,394,1927],[4,521,1752],[4,682,1593]])
        assert(at(240,n).some(([u,v,z])=>x===u&&y===v&&!z),'Missing stair at '+x+','+y);
    assert.equal(at(467,0).length,9);
    assert.equal(at(467,1).length,10);
    assert.deepEqual(camp.spawns,new Set([523,511,661,493]));
    assert.deepEqual(west.spawns,new Set([691,502,523,537,524]));
    assert.deepEqual(tree.spawns,new Set([537,811,502]));
    assert.deepEqual(caves.spawns,new Set([179,691,514,380,493,536,853,706,915]));
    assert.deepEqual(exit.spawns,new Set([514,716,536]));
    const spawns=new Set([...camp.spawns,...west.spawns,...tree.spawns,...caves.spawns,...exit.spawns]);
    for(const id of [...spawns,264,267,354,383,467,553,636,937]) {
        const shape=flex(shapes,id);
        for(let n=0;n<layout(shape).count;n++) {
            if(id===380&&n===0)continue; // Transform-only frame checked with the Dream Realm.
            const f=decodeFrame(shape,n),k=id+'_'+n;
            if(!f.pixels.some(c=>c!==255))continue;
            assert(world.has(k),'Missing goblin camp state '+k);
            if(id===853)assert(world.get(k).endsWith('rgb spirit'),k);
        }
    }
    // Check gaps in the branches and the silhouettes at the source
    // pixel centers, including the ends of the short log walls.
    for(const [id,n] of [[308,6],[273,6],[344,12],[362,10],[256,4],[348,12],[346,5],[359,7],[374,3]]) {
        const k=id+'_'+n,f=decodeFrame(flex(shapes,id),n),alpha=alphaPlane(k);
        for(const [i,c] of f.pixels.entries())
            assert.equal(alpha(8*(i%f.w)+4,8*Math.floor(i/f.w)+4),c===255?0:255,k+' at '+i);
    }
    for(const k of ['467_4','553_0','553_1','553_2','553_3','553_4','636_0','937_1','937_6']) {
        assert(world.get(k).endsWith('rgb solid cycle-all'),k);
        checkHighlights(shapes,k);
    }
    const shade=alphaPlane('853_16'),f=decodeFrame(flex(shapes,853),16);
    let translucent=0;
    for(let y=0;y<8*f.h;y+=2)for(let x=0;x<8*f.w;x+=2) {
        const a=shade(x,y)+shade(x+1,y)+shade(x,y+1)+shade(x+1,y+1);
        if(a>0&&a<4*255)translucent++;
    }
    assert(translucent>500,'Opaque ghost');
    console.log('Goblin camp walls, wells, stairs, chessboard, live highlights and '+spawns.size+' encounter shapes passed');
}
checkGoblinCamp();

function checkGwani() {
    const sites=[];
    const collect=(id,n,x,y,z)=>sites.push([id,n,x,y,z]);
    const area=(name,...bounds)=>survey(name,...bounds,collect,collect);
    const village=area('Gwani village and ice field',816,816,1136,976);
    const east=area('Eastern caves',1136,736,1168,912);
    const hunt=area('Northern hunting grounds',960,608,1136,816);
    const sea=area('Western ice floes',752,432,960,816);
    const wreck=area('Shipwreck and sea ice',960,432,1136,608);
    const trapper=area('Trapper camp and ice plains',1136,416,1344,608);
    // The two stretches of ice above the passage contain only triggers
    // in IREG. Still check every terrain tile and fixed wall.
    const crags=survey('Southern cave mouths',896,1088,1008,1120,collect,collect,0);
    const trail=survey('Southern ice trail',880,1120,944,1216,collect,collect,0);
    const pass=area('Ice Plains passage',848,1216,944,1360);
    const {shapes}=village;
    const at=(id,n)=>sites.filter(a=>a[0]===id&&a[1]===n).map(a=>a.slice(2))
        .sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
    assert.deepEqual(at(977,4),[[1236,516,0],[1013,874,0]]);
    assert.deepEqual(at(825,9),[[1085,844,0],[938,869,0],[1006,873,0]]);
    assert.deepEqual(at(762,4),[[1094,639,0]]);
    assert.deepEqual(at(961,0),[[975,638,0]]);
    assert.deepEqual(at(579,1),[[1224,455,0]]);
    assert.deepEqual(at(889,0),[[1110,688,0]]);
    assert.deepEqual(at(402,10),[[858,1243,0]]);
    assert.deepEqual(at(959,1),[[880,1241,4],[896,1289,4],[880,1337,4]]);
    assert.equal(at(662,0).length,6);
    assert.equal(at(696,5).length+at(1011,5).length,14);
    assert.deepEqual(village.spawns,new Set([298,447,449]));
    assert.deepEqual(east.spawns,new Set([703]));
    assert.deepEqual(hunt.spawns,new Set([298,706,447,754]));
    assert.deepEqual(sea.spawns,new Set([832,703,298]));
    assert.deepEqual(wreck.spawns,new Set([298,754]));
    assert.deepEqual(trapper.spawns,new Set([832,449,447]));
    assert.deepEqual(pass.spawns,new Set([853,449]));
    const spawns=new Set([village,east,hunt,sea,wreck,trapper,crags,trail,pass].flatMap(a=>[...a.spawns]));
    for(const id of [...spawns,214,862,867,917,889,5,53,54,56,60,694]) {
        const shape=flex(shapes,id);
        for(let n=0;n<layout(shape).count;n++) {
            const f=decodeFrame(shape,n),k=id+'_'+n;
            if(!f.pixels.some(c=>c!==255))continue;
            assert(world.has(k),'Missing frozen wilderness frame '+k);
            if(id===832)assert(world.get(k).endsWith('rgb spirit'),k);
            if(id===214)assert(read('color/'+k+'.png').equals(read('color/862_'+n+'.png')),k);
        }
    }
    // Check the mixed rock / ice silhouettes and the black cutaways.
    for(const [id,n] of [[197,2],[197,5],[316,4],[341,10],[341,11],[343,3],[343,4],
        [203,10],[203,13],[203,14],[273,8],[308,8],[348,16],[176,8],[176,9],[253,11]]) {
        const k=id+'_'+n,f=decodeFrame(flex(shapes,id),n);
        const {pixel}=decodeCompanion(read('color/'+k+'.png'),k);
        for(const [i,c] of f.pixels.entries()) {
            const rgba=pixel(8*(i%f.w)+4,8*Math.floor(i/f.w)+4);
            assert.equal(rgba&255,c===255?0:255,k+' at '+i);
            if(c===0&&[273,308,348,176,253].includes(id))assert.equal(rgba,255,k);
        }
    }
    const spray=alphaPlane('832_16'),f=decodeFrame(flex(shapes,832),16);
    let glints=0;
    for(let y=0;y<8*f.h;y+=2)for(let x=0;x<8*f.w;x+=2) {
        const a=spray(x,y)+spray(x+1,y)+spray(x,y+1)+spray(x+1,y+1);
        if(a>0&&a<4*255)glints++;
    }
    assert(glints>500,'Opaque frost serpent wake');
    console.log('Gwani hearths, beds, fishing rods, cliff edges, serpent wake and '+spawns.size+' encounter shapes passed');
}
checkGwani();

function checkSkullcrusher() {
    const sites=[],spawns=new Set();
    const collect=(id,n,x,y,z)=>sites.push([id,n,x,y,z]);
    function area(name,x0,y0,x1,y1,ids) {
        const region=survey(name,x0,y0,x1,y1,collect,collect);
        assert.deepEqual(region.spawns,new Set(ids),name);
        for(const id of region.spawns)spawns.add(id);
        return region.shapes;
    }
    const shapes=area("Western gates and Vasculio's house",928,976,1104,1104,[214,449,528]);
    area('Southern shrine',944,1104,1104,1328,[529]);
    area('Coffin chamber',1104,912,1184,1008,[]);
    area('Lava river and halls',1104,1008,1392,1184,[214,530,861]);
    area('Serpent gate and pools',1184,768,1296,1008,[214,523,661,706,861]);
    area('Northern maze',1104,608,1296,768,[523,530,661,706,865]);
    area('Ice labyrinth',1296,608,1584,832,[214,372,917,968]);
    area('Exit guard and cliff',1296,832,1392,1008,[]);
    area('Frozen shore and ruins',1392,832,1584,1008,[334,528,832,877,968]);
    area('East gate and maze',1392,1008,1584,1136,[]);
    area('South tunnels and woods',1104,1184,1392,1376,[329,334,337,502,510,524,811,917]);
    area('Eastern forest',1392,1136,1552,1376,[302,329,363,524,537,716,811,846,865]);
    area('Western ice',1104,768,1184,912,[703]);
    area('Southern passage',944,1328,1104,1376,[494,528]);
    // The underground rectangle wraps through x=3071 to x=0.
    area('Western catacombs',2832,2048,3072,2288,[334,337,754]);
    area('Eastern catacombs',0,2048,240,2288,[363,493,494,528,529,661,865]);
    area('Northern catacombs',0,1792,192,2048,[523,533,865]);
    const at=(id,n)=>sites.filter(a=>a[0]===id&&a[1]===n).map(a=>a.slice(2))
        .sort((a,b)=>a[1]-b[1]||a[0]-b[0]||a[2]-b[2]);
    assert.deepEqual(at(330,19),[[949,1046,0],[935,1054,2]]);
    assert.deepEqual(at(330,20),[[946,1065,0]]);
    assert.deepEqual(at(330,21),[[937,1048,2]]);
    assert.deepEqual(at(330,22),[[941,1061,0]]);
    assert.deepEqual(at(456,0),[[1090,1011,2]]);
    assert.deepEqual(at(929,0),[[1090,999,2]]);
    assert.deepEqual(at(768,15),[[1111,996,1]]);
    assert.deepEqual(at(450,6),[[1115,999,2]]);
    assert.deepEqual(at(927,3),[[1023,1192,2]]);
    assert.deepEqual(at(412,0),[[999,1231,0]]);
    assert.deepEqual(at(412,3),[[1037,1231,0]]);
    assert.deepEqual(at(322,4),[[1007,1231,0]]);
    assert.deepEqual(at(714,2),[[1037,1239,0]]);
    assert.deepEqual(at(687,10),[[1007,1242],[1026,1250],[1002,1274],[1023,1277]]
        .flatMap(([x,y])=>[[x,y,0],[x,y,5]]));
    assert.deepEqual(at(637,0),[[58,1915,2],[201,2180,0]]);
    assert.equal(at(755,12).length,5);
    assert.deepEqual(at(762,3),[[1218,1300,2]]);
    assert.deepEqual(at(892,25),[[1221,1300,2]]);
    // The carpet is assembled from both games' frames around four
    // center pieces. Check each border orientation in the original map.
    const carpet=[[0,8,8,15],[11,12,12,10],[11,12,12,10],[13,9,9,14]];
    for(let y=0;y<4;y++)for(let x=0;x<4;x++) {
        const n=carpet[y][x];
        assert(at(294,n).some(([u,v,z])=>u===1187+x*4&&v===1043+y*4&&z===0));
        assert(world.get('294_'+n).endsWith('1 1 tint'));
    }
    for(const id of [...spawns,177,184,294,322,330,412,450,456,588,637,714,755,768,927]) {
        const shape=flex(shapes,id);
        for(let n=0;n<layout(shape).count;n++) {
            const f=decodeFrame(shape,n),k=id+'_'+n;
            if(!f.pixels.some(c=>c!==255))continue;
            assert(world.has(k),'Missing Skullcrusher state '+k);
            if(id===861)assert(world.get(k).endsWith('rgb lit cycle'),k);
            if([861,637,450,755].includes(id)&&f.pixels.some(c=>c>=224&&c<255))
                checkHighlights(shapes,k);
            if(id===177||id===184) {
                assert(world.get(k).endsWith('rgb ground'),k);
                const {w,h,pixel}=decodeCompanion(read('color/'+k+'.png'),k);
                for(let y=0;y<h;y++)for(let x=0;x<w;x++)assert.equal(pixel(x,y)&255,255,k);
            }
        }
    }
    for(const k of ['209_10','209_11','209_12']) {
        assert(world.get(k).endsWith('rgb solid cycle-all'));
        checkHighlights(shapes,k);
    }
    // Only the bevel and sparks are painted over the original field.
    assert(world.get('768_15').endsWith('rgb glass'));
    const field=decodeCompanion(read('color/768_15.png'),'768_15');
    let painted=0;
    for(let y=0;y<field.h;y++)for(let x=0;x<field.w;x++)if(field.pixel(x,y)&255)painted++;
    assert(painted>0&&painted<field.w*field.h*.3,'Blocked energy field');
    // Sprite 61 widens and then grows taller as the spark travels
    // around the coffin. The open lid must remain stationary.
    const coffin=flex(readFileSync(join(game,'STATIC','SPRITES.VGA')),61);
    const lid=[];
    assert.equal(layout(coffin).count,20);
    for(let n=0;n<20;n++) {
        const k='61_'+n,src=decodeFrame(coffin,n,320);
        assert(effects.get(k).endsWith('1 2 rgb solid'));
        assert.deepEqual([src.left,src.above],[37,62]);
        const {pixel}=decodeCompanion(read('color/sprite'+k+'.png'),k);
        for(let y=0;y<src.h;y++)for(let x=0;x<src.w;x++) {
            const c=src.pixels[y*src.w+x],rgba=pixel(x*8+4,y*8+4);
            if(c!==255)assert.equal(rgba&255,255,k+' missing particle');
            if(c>=17&&c<=26&&c!==22)assert((rgba>>>24)>165,k+' dim spark');
            if(x<14&&y<50) {
                if(n===0)lid.push(rgba);
                // The last source frame darkens one edge pixel at (1,10).
                // Check the silhouette there and the colors outside its filter radius.
                else if(n===19&&x<=3&&Math.abs(y-10)<=2)
                    assert.equal(rgba&255,lid[y*14+x]&255,k+' lid silhouette');
                else assert.equal(rgba,lid[y*14+x],k+' moving lid');
            }
        }
    }
    console.log('Skullcrusher runes, carpet, fountains, field, lava, coffin and '+spawns.size+' encounter shapes passed');
}
checkSkullcrusher();

function checkSpinebreaker() {
    const sites=[],spawns=new Set();
    const collect=(id,n,x,y,z)=>sites.push([id,n,x,y,z]);
    function area(name,x0,y0,x1,y1,expected,movable) {
        const region=survey(name,x0,y0,x1,y1,collect,collect,movable);
        assert.deepEqual(region.spawns,new Set(expected),name);
        for(const id of region.spawns)spawns.add(id);
        return region.shapes;
    }
    const shapes=area('Western doors and halls',1840,512,1984,768,[]);
    area('Serpent gate and carpet hall',1984,512,2096,768,[917,846]);
    area('Central courts',2096,592,2208,752,[530,523,865]);
    area('Northern galleries',2096,512,2208,592,[530]);
    area('Antechamber and east halls',2208,512,2352,752,[]);
    area('Eastern passage',2352,512,2400,752,[832],0);
    area('Blue flame cavern',2160,336,2304,512,[298,493,754,511]);
    area('Grand Shrine and ridge',2304,336,2400,512,[530]);
    area('Northwestern ice',1840,416,2160,512,[298,449],0);
    area('Western snowfields',1584,480,1840,592,[917,298],0);
    area('Glacier trail',1584,592,1760,688,[447]);
    area('Southwest ruins',1584,688,1840,880,[298,754]);
    area('Southern wilderness',1840,768,2096,880,[754,703,449,447]);
    area('Southern caves',2096,752,2224,880,[865]);
    area('Southeastern slope',2224,752,2400,784,[],0);
    area('Eastern ice',2400,336,2544,784,[832,298],0);
    area('Southern ice flats',1744,880,2400,928,[298,917],0);
    area('Northern shore',2032,336,2160,416,[],0);
    const at=(id,n)=>sites.filter(a=>a[0]===id&&a[1]===n).map(a=>a.slice(2))
        .sort((a,b)=>a[1]-b[1]||a[0]-b[0]||a[2]-b[2]);
    assert.deepEqual(at(931,3),[1891,1895,1899,1903].map(x=>[x,736,5]));
    assert.deepEqual(at(186,14),[[2077,652,0],[2077,678,0]]);
    for(let n=0;n<4;n++)
        assert.deepEqual(at(332,n),[[2073+(n>>1)*5,663+(n&1)*5,0]]);
    // The snow-covered stump is embedded in a map chunk.
    assert(world.has('313_5'));
    for(let n=16;n<20;n++) {
        const k='52_'+n,f=decodeFrame(flex(shapes,52),n);
        assert(world.get(k).endsWith(' 16'));
        const tile=serpentTerrain(f,52,n,fingerprint(f.data));
        for(let y=0;y<8;y++)for(let x=0;x<8;x++)
            assert.equal(tile.sample(4*x+2,4*y+2)===0,f.pixels[8*y+x]===0,k+' diagonal');
    }
    assert.deepEqual(at(414,8),[[1592,856,0]]);
    assert.deepEqual(at(489,0),[[2342,340,4]]);
    assert.deepEqual(at(586,0),[[2232,429,0]]);
    assert.deepEqual(at(687,11),[[2335,370],[2353,370],[2337,393],[2351,393],
        [2337,401],[2351,401],[2337,408],[2351,408]].flatMap(([x,y])=>[[x,y,0],[x,y,5]]));
    assert.deepEqual(at(473,0),[[2350,367,5],...[2339,2343,2347,2351].flatMap(x=>[[x,369,0],[x,369,5]])]);
    // At x=2265 the original map has two different flames on one tile.
    const fire=sites.filter(a=>a[0]===561);
    assert.equal(fire.length,27);
    assert.deepEqual(new Set(fire.map(a=>a[2])),new Set(Array.from({length:26},(_,i)=>2243+i)));
    assert(fire.every(([,n,,y,z])=>n>=9&&n<=15&&y===415&&z===0));
    for(const id of [...spawns,318,561,965,997]) {
        const shape=flex(shapes,id);
        for(let n=0;n<layout(shape).count;n++) {
            const f=decodeFrame(shape,n),k=id+'_'+n;
            if(!f.pixels.some(c=>c!==255))continue;
            assert(world.has(k),'Missing Spinebreaker state '+k);
            if(id!==561)continue;
            assert(world.get(k).endsWith('rgb lit'));
            const alpha=alphaPlane(k);
            for(const [p,c] of f.pixels.entries())if(c!==255)
                assert.equal(alpha(8*(p%f.w)+4,8*Math.floor(p/f.w)+4),c===248?0:255,k);
        }
    }
    for(const k of ['209_0','489_0','641_30'])checkHighlights(shapes,k);
    for(let n=1;n<=9;n++) {
        const k='473_'+n,f=decodeFrame(flex(shapes,473),n),alpha=alphaPlane(k);
        assert(world.get(k).endsWith('rgb clear cycle'));
        const png=read(k+'.png'),p=png.indexOf('IDAT',33);
        const ink=inflateSync(png.subarray(p+4,p+4+png.readUInt32BE(p-4)));
        for(const [i,c] of f.pixels.entries()) {
            const x=8*(i%f.w)+4,y=8*Math.floor(i/f.w)+4;
            assert.equal(alpha(x,y),c>=240?0:255,k+' blue wall coverage');
            if(c<240)assert.equal(ink[y*(8*f.w+1)+x+1],c,k+' blue wall cycle');
        }
    }
    console.log('Spinebreaker gates, carpets, blue fire, pillars, Wall of Lights and '+spawns.size+' encounter shapes passed');
}
checkSpinebreaker();

function checkIsleOfCrypts() {
    const sites=[],spawns=new Set();
    const collect=(id,n,x,y,z)=>sites.push([id,n,x,y,z]);
    function area(name,x0,y0,x1,y1,expected,movable) {
        const region=survey(name,x0,y0,x1,y1,collect,collect,movable);
        assert.deepEqual(region.spawns,new Set(expected),name);
        for(const id of region.spawns)spawns.add(id);
        return region.shapes;
    }
    const shapes=area('Northwest landing',112,800,256,896,[]);
    area('Western tombs',112,896,256,1024,[]);
    area('Northern chambers',256,800,448,944,[865,460]);
    area('Eastern approach',448,800,592,944,[298],0);
    area('Inner tombs',256,944,448,1056,[373,865,530]);
    area('Entrance and stairs',448,944,592,1056,[298]);
    area('Southern floes',256,1056,592,1136,[],0);
    area('North channel',256,432,496,800,[832,298],0);
    area('Northern penguin island',496,432,752,688,[832,298]);
    area('Iceberg passage',496,688,752,800,[832],0);
    area('Western ice caves',0,672,256,800,[968,372,703]);
    area('Western tunnels',0,800,112,1024,[968,372,523,703]);
    area('Northeast strait',592,800,752,832,[],0);
    const at=(id,n)=>sites.filter(a=>a[0]===id&&a[1]===n).map(a=>a.slice(2))
        .sort((a,b)=>a[1]-b[1]||a[0]-b[0]||a[2]-b[2]);
    assert.deepEqual(at(189,16),[[279,918,0]]);
    assert.deepEqual(at(209,19),[[269,925,0]]);
    assert.deepEqual(at(768,15),[[271,927,1]]);
    assert.deepEqual(at(189,17),[[349,920,2],[424,953,2],[419,1017,2]]);
    assert.deepEqual(at(189,18),[[440,990,2]]);
    assert.deepEqual(at(189,19),[[312,989,2],[376,1012,2]]);
    assert.deepEqual(at(845,22),[[393,1036,0]]);
    assert.deepEqual(at(522,4),[[391,1047,0]]);
    assert.deepEqual(at(152,18),[[57,726,0],[219,734,0],[57,853,0],[58,888,0],[90,997,0]]);
    assert.deepEqual(at(778,7),[[206,744,0],[92,987,0]]);
    assert.deepEqual(at(545,0),[[227,727,0]]);
    assert.deepEqual(at(231,0),[[601,597,1]]);
    assert.deepEqual(at(577,5),[[601,597,1],[625,615,1]]);
    assert.deepEqual([0,1,2,3,4,5,6].map(n=>at(577,n).length),[10,7,11,9,13,2,0]);

    // Include the cave loot, the assembled and separate blackrock pieces,
    // and the equipment checked when the mummy wakes.
    for(const id of [...spawns,231,262,545,549,570,577,638,640,948,1004]) {
        const shape=flex(shapes,id);
        for(let n=0;n<layout(shape).count;n++) {
            const f=decodeFrame(shape,n),k=id+'_'+n;
            if(!f.pixels.some(c=>c!==255))continue;
            assert(world.has(k),'Missing Isle of Crypts state '+k);
            if(![231,460,549,577].includes(id)||!f.pixels.some(c=>c>=224&&c<255))continue;
            assert(world.get(k).endsWith(f.pixels.some(c=>c>=240&&c<255)?' cycle-all':' cycle'),k);
            // Magebane's shared blade brush rounds the outer corners.
            // Check the center of every original light in all poses.
            checkHighlights(shapes,k,4);
        }
    }
    for(const k of ['189_16','209_19','152_18'])checkHighlights(shapes,k);
    assert(world.get('209_19').endsWith('rgb lit cycle-all'));
    for(let n=17;n<=20;n++) {
        const alpha=alphaPlane('189_'+n);
        for(let i=0;i<256;i++)
            for(const [x,y] of [[0,i],[255,i],[i,0],[i,255]])assert.equal(alpha(x,y),255);
    }
    for(const [id,n] of [[152,18],[189,16],[845,22]]) {
        const k=id+'_'+n,f=decodeFrame(flex(shapes,id),n),alpha=alphaPlane(k);
        for(const [p,c] of f.pixels.entries())
            assert.equal(alpha(8*(p%f.w)+4,8*Math.floor(p/f.w)+4),c===255?0:255,k);
    }
    // The eye slit stays dark between the pale strips as the head moves.
    for(const [n,x,y] of [[16,3,5],[20,4,5],[21,4,6],[30,11,10],[31,11,5]]) {
        const k='373_'+n,{pixel}=decodeCompanion(read('color/'+k+'.png'),k);
        const red=dy=>pixel(8*x+4,8*(y+dy)+4)>>>24;
        assert(red(0)+80<Math.min(red(-1),red(1)),k+' eye slit');
    }
    console.log('Isle of Crypts paving, mechanisms, nests, cave loot and '+spawns.size+' encounter shapes passed');
}
checkIsleOfCrypts();

function checkMaze() {
    const sites=[],spawns=new Set();
    const collect=(id,n,x,y,z)=>sites.push([id,n,x,y,z]);
    const rooms=new Set(),links=[],helms=[];
    function mazeRecord(root,id,n,entry,p,len,depth) {
        const [parent,x,y]=root;
        if(depth) {
            if(id===1013)helms.push([parent,x,y,n]);
            return;
        }
        if(id!==275||len!==12)return;
        const type=entry[p+4]&15;
        if(type===7)links.push([x,y]);
        if(type===5&&entry.readUInt16LE(p+10)===0x6ca)rooms.add(x+','+y);
    }
    function area(name,x0,y0,x1,y1,expected,movable) {
        const region=survey(name,x0,y0,x1,y1,collect,collect,movable,x0<2560&&y0>=2560?mazeRecord:undefined);
        assert.deepEqual(region.spawns,new Set(expected),name);
        for(const id of region.spawns)spawns.add(id);
        return region.shapes;
    }
    const shapes=area('Northwest grid',2304,2560,2432,2688,[]);
    area('Northeast grid',2432,2560,2560,2688,[]);
    area('Southwest grid',2304,2688,2432,2816,[]);
    area('Southeast grid',2432,2688,2560,2816,[]);
    area('Maze approach',2560,2560,2688,2688,[]);
    area('Eastern paths',2688,2560,2816,2688,[]);
    area('Northern earthworks',2560,2688,2816,2720,[]);
    area('Western slope',2560,2720,2624,2912,[]);
    area('Eastern slope',2752,2720,2816,2912,[]);
    area('Southern field',2560,2912,2816,2944,[],0);
    area('Keep gate and drawbridge',2624,2832,2752,2912,[]);
    area('North bank',2624,2720,2752,2752,[]);
    area('Courtyard',2672,2784,2720,2832,[]);
    area('Western watch',2624,2752,2672,2832,[734]);
    area('Eastern watch',2720,2752,2752,2832,[734]);
    area('Central watch',2672,2752,2720,2784,[]);
    area('Northern cells',592,832,816,896,[]);
    area('Shrine',592,896,720,960,[179]);
    area('Eastern passages',720,896,816,976,[494]);
    area('Crossings',592,960,720,1040,[491]);
    area('Lower east',720,976,816,1040,[491,691]);
    area('Lower passages',592,1040,816,1152,[511,691,493]);
    area('Ice strait',816,816,912,976,[298,447],0);
    area('Outer coast',816,976,944,1088,[]);
    area('South channel',816,1088,880,1184,[],0);
    area('Western strait',576,1136,816,1184,[],0);
    const at=(id,n)=>sites.filter(a=>a[0]===id&&a[1]===n).map(a=>a.slice(2))
        .sort((a,b)=>a[1]-b[1]||a[0]-b[0]||a[2]-b[2]);
    assert.equal(at(728,4).length,150);
    assert.equal(at(475,10).length,138);
    assert.equal(at(534,0).length,48);
    // Seven boundaries in each direction across six rows of six rooms.
    // One original wall is doubled and the northeast exit uses a different end.
    const edges=new Map();
    for(const [id,n,x,y,z] of sites)if([728,475,534].includes(id)||id===151&&n===11&&x===2527) {
        assert.equal(z,0);
        const k=x+','+y;
        if(!edges.has(k))edges.set(k,[]);
        edges.get(k).push(id);
    }
    assert.deepEqual(edges.get('2511,2745').sort(),[475,534]);
    assert.deepEqual(edges.get('2527,2585'),[151]);
    for(const x of [2319,2447])for(const y of [2575,2703]) {
        for(let row=0;row<6;row++)for(let col=0;col<=6;col++) {
            const a=16*row+10,b=16*col;
            assert(edges.delete((x+a)+','+(y+b)));
            assert(edges.delete((x+b)+','+(y+a)));
        }
    }
    assert.equal(edges.size,0);
    assert.equal(rooms.size,139);
    for(const key of rooms)assert(key.split(',').every(v=>v%16===7));
    assert.equal(links.length,7);
    assert.equal(at(233,0).filter(([x,y])=>x===2504&&y===2744).length,2);
    assert.equal(sites.filter(([id])=>id===561).length,142);
    assert.deepEqual(at(402,28),[[2322,2587,0],[2516,2587,0],[2330,2598,0],[2340,2760,0]]);
    assert.deepEqual(helms,[[402,2516,2587,0]]);
    assert(world.get('1013_0').endsWith('rgb lit'));
    assert(world.get('402_28').endsWith('rgb spirit'));
    assert.deepEqual(at(591,28),[[2331,2595,0]]);
    assert.deepEqual(at(525,0),[[2544,2741,0],[2506,2744,0]]);
    assert.deepEqual(at(272,1),[[2695,2848,0],[2699,2848,0]]);
    assert.equal(at(774,15).length,54);
    assert.deepEqual(at(441,9),[[2751,2755,5]]);
    assert.deepEqual(at(998,4),[[760,868,2]]);
    assert.deepEqual(at(152,20),[[681,919,0]]);
    // Include the suit awakened by the statue script, the visitor on
    // the slopes and the complete arrow, orb and portcullis sequences.
    for(const id of [...spawns,550,665,591,450,272,525]) {
        const shape=flex(shapes,id);
        for(let n=0;n<layout(shape).count;n++) {
            const f=decodeFrame(shape,n),k=id+'_'+n;
            if(f.pixels.every(c=>c===255))continue;
            assert(world.has(k),'Missing Maze state '+k);
            if(id!==591)continue;
            assert(world.get(k).endsWith('rgb solid cycle-all'),k);
            checkHighlights(shapes,k,4);
        }
    }
    checkHighlights(shapes,'152_20',4);
    for(const [id,n] of [[728,4],[475,10],[534,0],[272,1],[774,15],[441,9],[525,0],[525,1],[152,20]]) {
        const k=id+'_'+n,f=decodeFrame(flex(shapes,id),n),alpha=alphaPlane(k);
        for(const [i,c] of f.pixels.entries())
            assert.equal(alpha(8*(i%f.w)+4,8*Math.floor(i/f.w)+4),c===255?0:255,k+' coverage');
    }
    console.log('Maze walls, transporters, Helm of Light, portcullis and '+spawns.size+' encounter shapes passed');
}
checkMaze();

function checkAramDol() {
    const sites=[],spawns=new Set();
    const collect=(id,n,x,y,z)=>sites.push([id,n,x,y,z]);
    const summoners=[],links=[],armour=[];
    function lairRecord(root,id,n,entry,p,len,depth) {
        const [parent,x,y]=root;
        if(depth) {
            if(id===666)armour.push([parent,x,y,n]);
            return;
        }
        if(id!==275||len!==12)return;
        const type=entry[p+4]&15;
        if(type===7) {
            const region=entry[p+8];
            links.push([x,y,region%12*256+entry[p+10],Math.floor(region/12)*256+entry[p+11]]);
        }
        if(type===5&&entry.readUInt16LE(p+10)===0x769)summoners.push([x,y]);
    }
    function area(name,x0,y0,x1,y1,expected) {
        const region=survey(name,x0,y0,x1,y1,collect,collect,undefined,lairRecord);
        assert.deepEqual(region.spawns,new Set(expected),name);
        for(const id of region.spawns)spawns.add(id);
        return region.shapes;
    }
    const shapes=area('Treasure vault',2976,2496,3072,2560,[]);
    area('Lich chamber',2976,2560,3072,2672,[]);
    area('Hall of armour',2928,2544,2976,2656,[550]);
    area('Dragon caverns',2816,2560,2928,2656,[460]);
    area('Fire crossing',2896,2656,2976,2720,[]);
    area('Mummy galleries',2976,2672,3072,2816,[373]);
    area('Fire tunnels',2816,2656,2896,2816,[895,494]);
    area('Southern steps',2896,2720,2976,2816,[]);
    area('Connecting stairs',0,2816,128,3072,[523]);
    area('Western maze',128,2816,256,3008,[865,979,706]);
    area('Lower route',128,3008,256,3072,[979,865]);
    area('Rocky paths',256,2816,352,3008,[706,979]);
    area('Northern cavern',352,2816,512,2912,[979]);
    area('East tunnels',352,2912,512,3008,[865]);
    area('Southern caves',256,3008,512,3072,[865,979]);
    area('Northern approach',2688,2560,2816,2688,[]);
    area('Eastern perimeter',2752,2688,2816,2944,[]);
    area('South ravine',2752,2944,2816,3072,[]);
    const at=(id,n)=>sites.filter(a=>a[0]===id&&a[1]===n).map(a=>a.slice(2))
        .sort((a,b)=>a[1]-b[1]||a[0]-b[0]||a[2]-b[2]);
    assert.deepEqual(summoners,[[3015,2565]]);
    assert.deepEqual(armour,[[522,3040,2518,0]]);
    assert.deepEqual(at(1001,0),[[3031,2521,2]]);
    assert.deepEqual(at(990,0),[[3047,2521,2]]);
    assert.deepEqual(at(886,2),[[2937,2789,0]]);
    assert.deepEqual(at(892,1),[[362,2870,0]]);
    assert.deepEqual(at(854,8),[[278,3023,2]]);
    assert(world.get('892_1').endsWith('rgb spirit'));
    // Stairs cross the map seam. Check the endpoints beside the steps
    // independently of the transport eggs on the return trip.
    for(const [x,y,tx,ty] of [[2936,2790,55,3002],[3030,2663,419,2871],
        [2791,2958,24,3028],[2791,2583,347,2903]]) {
        assert.deepEqual(links.find(row=>row[0]===x&&row[1]===y),[x,y,tx,ty]);
        assert(links.some(([u,v])=>Math.abs(u-tx)+Math.abs(v-ty)<=3));
    }
    // Both rows must use the same dye ramp, including the SI corner cuts.
    for(const [i,n] of [0,8,8,16,18,17,17,15].entries()) {
        assert(at(186,n).some(([x,y])=>x===3011+4*(i%4)&&y===2571+4*Math.floor(i/4)));
        assert(world.get('186_'+n).endsWith('1 1 tint'));
    }
    for(const n of [15,16,17,18]) {
        const f=decodeFrame(flex(shapes,186),n);
        const png=read('186_'+n+'.png'),p=png.indexOf('IDAT',33);
        const data=inflateSync(png.subarray(p+4,p+4+png.readUInt32BE(p-4)));
        for(const [i,c] of f.pixels.entries()) {
            const t=data[(4*Math.floor(i/f.w)+2)*(4*f.w+1)+4*(i%f.w)+3];
            assert.equal(t===255,c===255,'Dais outline');
            if(c>=152&&c<=162)assert(t>=176&&t<208,'Stone below throne carpet');
        }
    }
    // Aram-Dol is created by usecode. The monster eggs alone omit him.
    for(const id of [...spawns,981,886,990,1001,666]) {
        const shape=flex(shapes,id);
        let poses=0;
        for(let n=0;n<layout(shape).count;n++) {
            const f=decodeFrame(shape,n),k=id+'_'+n;
            if(f.pixels.every(c=>c===255))continue;
            assert(world.has(k),'Missing lair state '+k);
            poses++;
            if(id===979||id===981) {
                const alpha=alphaPlane(k);
                for(const [i,c] of f.pixels.entries())if(c!==255)
                    assert(alpha(8*(i%f.w)+4,8*Math.floor(i/f.w)+4),k+' lost detail');
            }
            if(id===886) {
                const alpha=alphaPlane(k);
                for(const [i,c] of f.pixels.entries())
                    assert.equal(alpha(8*(i%f.w)+4,8*Math.floor(i/f.w)+4),c===255?0:255,k+' coverage');
            }
            if(id===990||id===1001||id===666) {
                assert(world.get(k).endsWith(id===666?'solid cycle':'solid cycle-all'),k);
                checkHighlights(shapes,k,4);
            }
        }
        if(id===981)assert.equal(poses,32);
        if(id===979)assert.equal(poses,14);
        if(id===990)assert.equal(poses,5);
    }
    checkHighlights(shapes,'854_8',4);
    console.log("Aram-Dol, vault treasures, stair links and "+spawns.size+" encounter shapes passed");
}
checkAramDol();

function checkFiendsDomain() {
    const sites=[],spawns=new Set(),links=[],traps=new Map(),missiles=new Set();
    const collect=(id,n,x,y,z)=>sites.push([id,n,x,y,z]);
    function record([,x,y],id,n,entry,p,len,depth) {
        if(depth||len!==12||id!==275&&id!==200)return;
        const type=entry[p+4]&15;
        if(type===5) {
            const fn=entry.readUInt16LE(p+10);
            if(!traps.has(fn))traps.set(fn,[]);
            traps.get(fn).push([x,y,entry[p+7]]);
        }
        if(type===6)missiles.add(entry.readUInt16LE(p+7));
        if(type===7) {
            const region=entry[p+8];
            links.push([x,y,region%12*256+entry[p+10],Math.floor(region/12)*256+entry[p+11]]);
        }
    }
    function area(name,x0,y0,x1,y1,expected) {
        const region=survey(name,x0,y0,x1,y1,collect,collect,undefined,record);
        assert.deepEqual(region.spawns,new Set(expected),name);
        for(const id of region.spawns)spawns.add(id);
        return region.shapes;
    }
    const shapes=area('Northwest tunnels',2816,2816,2912,2880,[882,846]);
    area('Northern dens',2912,2816,2992,2880,[846,530]);
    area('Missile corridor',2992,2816,3072,2880,[491]);
    area('Scorched cave',2816,2880,2880,2944,[514,661]);
    area('Saw corridor',2880,2880,2944,2944,[]);
    area('Statue gallery',2944,2880,3008,2944,[]);
    area('Laboratory',3008,2880,3072,2944,[530]);
    area('Western halls',2816,2944,2912,3008,[550,706,501]);
    area('Central stairs',2912,2944,2992,3008,[550]);
    area('Ring chamber',2992,2944,3072,3008,[550]);
    area('Southern passages',2816,3008,2912,3072,[]);
    area('Chest room',2912,3008,2992,3072,[]);
    area('Southeast',2992,3008,3072,3072,[550]);
    area('Eastern causeway',2752,2816,2816,2928,[]);
    area('Southern bank',2560,2896,2752,2976,[]);
    area('Keep chambers',2560,2976,2704,3072,[]);
    area('Cells',2704,2976,2752,3072,[]);
    area('South ravine',2752,2928,2816,3072,[]);
    area('Western landing',784,2832,848,2928,[]);
    area('Whistle cavern',848,2832,896,2928,[334]);
    area('Eastern landing',896,2832,1008,2880,[]);
    area('Trapped passage',896,2880,1008,2944,[529]);
    area('Lower western caves',784,2928,896,2992,[334]);
    area('Lower eastern caves',896,2944,1008,2992,[514,511]);
    area('Southern caverns',784,2992,1008,3056,[334]);
    const at=(id,n)=>sites.filter(a=>a[0]===id&&a[1]===n).map(a=>a.slice(2))
        .sort((a,b)=>a[1]-b[1]||a[0]-b[0]||a[2]-b[2]);
    assert.equal(spawns.size,12);
    assert.deepEqual(at(296,3),[[3031,2969,0]]);
    assert.deepEqual(at(693,0),[[870,2869,2]]);
    assert.equal(sites.filter(([id,,x,y])=>id===965&&x>=3008&&y>=2880&&y<2944).length,9);
    assert.deepEqual(at(854,23),[[2968,2886,0],[2983,2935,0]]);
    assert.deepEqual(at(854,22),[[2983,2951,0],[2950,2985,0],[2953,2985,0]]);
    // The copper effigies and the animated suit share resting poses.
    for(const [statue,suit] of [[22,0],[23,16]]) {
        const a='854_'+statue,b='550_'+suit;
        assert.deepEqual(world.get(a).split(' ').slice(2),world.get(b).split(' ').slice(2));
        for(const prefix of ['','color/'])
            assert(read(prefix+a+'.png').equals(read(prefix+b+'.png')),a+' differs from '+b);
    }
    assert.equal(at(402,21).length,7);
    assert.equal(at(762,7).length,5);
    for(const k of ['402_21','762_7'])assert(world.get(k).endsWith('rgb spirit'));
    assert.equal(at(585,1).length+at(585,2).length,4);
    assert.equal(at(586,1).length+at(586,2).length,3);
    // The landings in the second cave network are in a different
    // superchunk. Return links put the party just clear of the stairs.
    for(const [x,y,tx,ty] of [[2932,2983,827,2856],[2965,2983,853,2855],
        [824,2856,2927,2983],[856,2855,2970,2983],[3015,2840,2840,2934],
        [2950,2887,2862,3048],[2983,2887,2880,3047]]) {
        assert.deepEqual(links.find(row=>row[0]===x&&row[1]===y),[x,y,tx,ty]);
    }
    assert.equal(at(410,0).length,5);
    assert.equal(at(159,0).length,5);
    assert.equal(traps.get(0x7b1).length,4);
    for(const [x,y,quality] of traps.get(0x7b1)) {
        const id=quality===3?410:159;
        assert(at(id,0).some(([u,v])=>x===u&&y===v));
    }
    for(const [fn,count] of [[0x7b2,4],[0x7a1,3],[0x6ce,3],[0x781,4]])
        assert.equal(traps.get(fn).length,count);
    assert.deepEqual(missiles,new Set([287,676,856,731]));
    // Include the Fiend, summoned creatures, fields and moving trap
    // parts that aren't present among the initial monster eggs.
    const counts=new Map([[975,28],[242,9],[410,11],[159,16]]);
    for(const id of new Set([...spawns,...missiles,...counts.keys(),753,754,528,768,561,895,900,902])) {
        const shape=flex(shapes,id);
        let poses=0;
        for(let n=0;n<layout(shape).count;n++) {
            const f=decodeFrame(shape,n),k=id+'_'+n;
            if(f.pixels.every(c=>c===255))continue;
            if(id===159&&(n===0||n===17)) {
                assert.deepEqual([...f.pixels],[0]);
                assert(!world.has(k));
                continue;
            }
            assert(world.has(k),'Missing domain state '+k);
            poses++;
            if(id!==242&&id!==410)continue;
            const {pixel}=decodeCompanion(read('color/'+k+'.png'),k);
            for(const [i,c] of f.pixels.entries()) {
                const rgba=pixel(8*(i%f.w)+4,8*Math.floor(i/f.w)+4);
                assert.equal(rgba&255,c===255?0:255,k+' saw outline');
                if(!c)assert.equal(rgba,255,k+' slot');
            }
        }
        if(counts.has(id))assert.equal(poses,counts.get(id),String(id));
    }
    console.log("Fiend, saw and flamer sequences, armour, missiles and "+spawns.size+" encounter shapes passed");
}
checkFiendsDomain();

function checkOutpost() {
    const sites=[],contents=[],spawns=new Set(),links=[],missiles=[],scripts=new Map();
    const collect=(id,n,x,y,z)=>sites.push([id,n,x,y,z]);
    function record([parent,x,y],id,n,entry,p,len,depth) {
        if(depth) {
            contents.push([parent,x,y,id,n]);
            return;
        }
        if(len!==12||id!==275&&id!==200)return;
        const type=entry[p+4]&15;
        if(type===5) {
            const fn=entry.readUInt16LE(p+10);
            if(!scripts.has(fn))scripts.set(fn,[]);
            scripts.get(fn).push([x,y]);
        }
        if(type===6)missiles.push(entry.readUInt16LE(p+7));
        if(type===7) {
            const region=entry[p+8];
            links.push([x,y,region%12*256+entry[p+10],Math.floor(region/12)*256+entry[p+11]]);
        }
    }
    function area(name,x0,y0,x1,y1,expected) {
        const region=survey(name,x0,y0,x1,y1,collect,collect,undefined,record);
        assert.deepEqual(region.spawns,new Set(expected),name);
        for(const id of region.spawns)spawns.add(id);
        return region.shapes;
    }
    const shapes=area('Lava crossing',2304,2816,2368,2880,[706]);
    area('North passages',2368,2816,2432,2880,[]);
    area('Collapsed arch',2432,2816,2496,2880,[]);
    area('Eastern steps',2496,2816,2560,2880,[]);
    area('First well',2304,2880,2368,2944,[865]);
    area('Poison hall',2368,2880,2448,2960,[900]);
    area('Library',2448,2880,2480,2928,[]);
    area('Golden platform',2480,2880,2528,2928,[768]);
    area('Eastern trap',2528,2880,2560,2960,[]);
    area('Ruined crossing',2448,2928,2528,2960,[]);
    area('Second well',2304,2944,2368,3024,[]);
    area('Third well',2368,2960,2448,3024,[]);
    area('Force walls',2304,3024,2448,3072,[]);
    area('South barracks',2448,2960,2528,3024,[334]);
    area('East gallery',2528,2960,2560,3072,[334]);
    area('Entry hall',2448,3024,2528,3072,[550]);
    area('West chamber',1280,2896,1376,2976,[]);
    area('Isolated landing',1376,2896,1536,2976,[]);
    area('Western passage',1280,2976,1376,3040,[550]);
    area('Pressure plates',1376,2976,1440,3040,[]);
    area('Mushroom chamber',1440,2976,1536,3040,[]);
    area('Cave entrance',1536,2848,1600,2928,[703,968]);
    area('Ruined columns',1600,2848,1664,2928,[]);
    area('Split stairs',1664,2848,1760,2928,[]);
    area('Belt chamber',1536,2928,1600,3008,[561]);
    area('Blue fire',1600,2928,1664,3008,[968,561]);
    area('East cave',1664,2928,1760,2976,[]);
    area('Return stairs',1664,2976,1760,3040,[]);
    area('Outpost approach',2560,2944,2624,3056,[]);
    area('Western wall',2560,2720,2624,2944,[]);
    area('Northwest trail',2560,2560,2624,2720,[]);
    area('Shrine approach',2624,2560,2688,2720,[]);
    const at=(id,n)=>sites.filter(a=>a[0]===id&&a[1]===n).map(a=>a.slice(2))
        .sort((a,b)=>a[1]-b[1]||a[0]-b[0]||a[2]-b[2]);
    assert.deepEqual(at(958,0),[[2351,2927,0]]);
    assert.deepEqual(at(958,1),[[2335,2975,0]]);
    assert.deepEqual(at(958,2),[[2383,3007,0]]);
    assert.deepEqual(at(996,0),[[1559,2975,2]]);
    assert.deepEqual(at(364,1),[[2489,2910,0]]);
    assert.deepEqual(at(151,17),[[2496,2953,0],[2512,2953,0]]);
    assert.equal(at(332,8).length,4);
    assert.deepEqual(at(728,0),[[2391,3027,0],[2395,3027,0]]);
    assert.deepEqual(missiles,[676,676,676,676]);
    assert.deepEqual(scripts.get(0x75e),[[2406,2905]]);
    assert.deepEqual(scripts.get(0x760),[[2487,2909]]);
    const plates=[...at(886,0),...at(886,1)];
    assert.equal(plates.length,5);
    const triggers=scripts.get(0x75f);
    assert.equal(triggers.length,plates.length);
    for(const [x,y] of plates)
        assert(triggers.some(([u,v])=>Math.abs(u-x)<=1&&Math.abs(v-y)<=1));
    // The rope and map use inventory offsets, not map coordinates.
    assert.deepEqual(contents.filter(a=>a[3]===649),[[400,1452,2943,649,13]]);
    assert.deepEqual(contents.filter(a=>a[3]===178),[[414,2462,2966,178,5]]);
    assert.equal(contents.filter(([id,x,y,item,n])=>
        id===522&&x===2457&&y===2998&&item===585&&n===0).length,2);
    for(const [,,,id,n] of contents)assert(world.has(id+'_'+n),'Outpost inventory '+id+'_'+n);
    for(const [x,y,tx,ty] of [[2437,2837,1461,2945],[1463,2945,2440,2837],
        [2325,3031,1684,2922],[1687,2922,2328,3031],[2487,2898,1742,2901],
        [1742,2903,2487,2901],[1703,3015,2495,3047]]) {
        assert.deepEqual(links.find(row=>row[0]===x&&row[1]===y),[x,y,tx,ty]);
    }
    for(const id of [...spawns,958,676,886,549]) {
        const shape=flex(shapes,id);
        for(let n=0;n<layout(shape).count;n++) {
            const f=decodeFrame(shape,n),k=id+'_'+n;
            if(!f.pixels.every(c=>c===255))assert(world.has(k),'Missing outpost state '+k);
        }
    }
    assert(world.get('996_0').endsWith('rgb solid cycle'));
    checkHighlights(shapes,'996_0',4);
    checkGlass(shapes,728,0);
    const rim=alphaPlane('728_0'),wall=decodeFrame(flex(shapes,728),0);
    for(const [i,c] of wall.pixels.entries())if(c===7)
        assert.equal(rim(8*(i%wall.w)+4,8*Math.floor(i/wall.w)+4),255);
    for(const n of [2,10,12,15])assert(world.get('414_'+n).endsWith('rgb spirit'));
    // Usecode displays the unfolded artifact from the sprite archive.
    assert(effects.get('52_0').endsWith('rgb solid'));
    const chart=decodeFrame(flex(readFileSync(join(game,'STATIC','SPRITES.VGA')),52),0,320);
    for(const [key,source] of [['sprite52_0',chart],['178_5',decodeFrame(flex(shapes,178),5)],
        ['151_17',decodeFrame(flex(shapes,151),17)]]) {
        const alpha=alphaPlane(key);
        for(const [i,c] of source.pixels.entries())
            assert.equal(alpha(8*(i%source.w)+4,8*Math.floor(i/source.w)+4),c===255?0:255,key+' outline');
    }
    console.log("Outpost wells, map, rope, belt, fields and "+spawns.size+" encounter shapes passed");
}
checkOutpost();

function checkFang() {
    const sites=[],links=[],sockets=[],contents=[],spawns=new Set();
    const collect=(id,n,x,y,z)=>sites.push([id,n,x,y,z]);
    function record([parent,x,y],id,n,entry,p,len,depth) {
        if(depth) {
            contents.push([parent,x,y,id,n]);
            return;
        }
        if(len!==12||id!==275)return;
        const type=entry[p+4]&15;
        if(type===5&&entry.readUInt16LE(p+10)===0x765)sockets.push([x,y]);
        if(type===7) {
            const s=entry[p+8];
            links.push([x,y,s%12*256+entry[p+10],Math.floor(s/12)*256+entry[p+11]]);
        }
    }
    function area(name,x0,y0,x1,y1,expected=[]) {
        const region=survey(name,x0,y0,x1,y1,collect,collect,undefined,record);
        assert.deepEqual(region.spawns,new Set(expected),name);
        for(const id of region.spawns)spawns.add(id);
        return region.shapes;
    }
    const shapes=area('Northwest cliff',2560,2560,2624,2624);
    area('Seed chamber',2624,2560,2688,2624);
    area('Northern library',2688,2560,2752,2624);
    area('Northeast stair',2752,2560,2816,2624);
    area('Ravine drawbridge',2560,2624,2624,2688);
    area('Upper landing',2624,2624,2688,2688);
    area('North stair pair',2688,2624,2752,2688);
    area('East trail',2752,2624,2816,2688);
    area('North approaches',2560,2688,2816,2720);
    area('Hollow tree',2560,2720,2624,2800);
    area('Northern moat',2624,2720,2752,2752);
    area('East approach',2752,2720,2816,2800);
    area('West tower',2624,2752,2672,2784,[734]);
    area('Banquet hall',2672,2752,2720,2784);
    area('East tower',2720,2752,2752,2784,[734]);
    area('West rooms',2624,2784,2672,2832);
    area('Courtyard',2672,2784,2720,2832);
    area('East rooms',2720,2784,2752,2832,[734]);
    area('Southwest path',2560,2800,2624,2944);
    area('West rampart',2624,2832,2672,2880);
    area('Portcullis',2672,2832,2720,2880);
    area('East rampart',2720,2832,2752,2880);
    area('Eastern slope',2752,2800,2816,2944);
    area('South bridge',2624,2880,2752,2944);
    area('Upper west rooms',2560,2944,2624,2976);
    area('Upper east rooms',2624,2944,2704,2976);
    area('Cask and cellar',2560,2976,2624,3048);
    area('Stores',2624,2976,2704,3048);
    area('Cells',2704,2944,2752,3048);
    area('Lower ravine',2752,2944,2816,3072);
    area('South edge',2560,3048,2752,3072);
    area('Maze passage',2464,2592,2528,2656);
    area('Dragon cavern',256,3008,336,3056);
    area('Laboratory',3008,2864,3072,2928,[530]);
    const order=(a,b)=>a[1]-b[1]||a[0]-b[0];
    const at=(id,n)=>sites.filter(a=>a[0]===id&&a[1]===n).map(a=>a.slice(2)).sort(order);
    assert.deepEqual(at(297,1),[[2585,2734,0]]);
    assert.deepEqual(at(434,0),[[2584,2998,0]]);
    assert.deepEqual(at(870,4),[[2601,2639,0],[2601,2647,0],[2695,2878,0],
        [2699,2878,0],[2695,2886,0],[2699,2886,0]]);
    assert.deepEqual(at(649,12),[[2648,2584,2]]);
    assert.deepEqual(at(718,10),[[2648,2584,0]]);
    const bases=[...at(718,5),...at(718,1)].filter(([x,y])=>x<2688&&x>=2624&&y<2624);
    assert.deepEqual(sockets.sort(order),[[2643,2596],[2648,2596],[2653,2596],[2648,2600]]);
    assert.deepEqual(bases.map(a=>a.slice(0,2)).sort(order),sockets);
    for(const [x,y,tx,ty] of [[2648,2754,2583,2981],[2584,2981,2650,2754],
        [2737,2754,2670,2981],[2671,2981,2739,2754],
        [2642,2806,2581,3031],[2582,3031,2644,2806],
        [2738,2802,2673,3017],[2673,3016,2738,2800],
        [2581,2997,2665,2661],[2666,2661,2583,2997],
        [2599,2662,2711,2653],[2711,2651,2599,2661]]) {
        assert.deepEqual(links.find(a=>a[0]===x&&a[1]===y),[x,y,tx,ty]);
    }
    for(const [,,,id,n] of contents)assert(world.has(id+'_'+n),'Fang inventory '+id+'_'+n);
    assert.equal(contents.filter(([id,x,y])=>id===819&&x===2721&&(y===2771||y===2776)).length,14);
    // These actors are created by function 0x612, without personal NPC
    // records. The three sisters use one additional shared shape, 665.
    const cast=new Map([[945,28],[1015,26],[946,22],[947,28],[975,28],[957,32],[978,16],[665,26]]);
    for(const id of [...cast.keys(),...spawns,485,450,649]) {
        const source=flex(shapes,id);
        let count=0;
        for(let n=0;n<layout(source).count;n++) {
            const f=decodeFrame(source,n),k=id+'_'+n;
            if(f.pixels.every(c=>c===255))continue;
            ++count;
            assert(world.has(k),'Missing Fang state '+k);
            if(cast.has(id)&&id!==975&&id!==665) {
                const art=decodeCompanion(read('color/'+k+'.png'),k);
                assert.equal(components(art).length,1,'Disconnected pose '+k);
            }
        }
        if(cast.has(id))assert.equal(count,cast.get(id),'Fang poses '+id);
    }
    for(let id=305;id<=314;id++)assert(faces.has(id+'_0'),'Silver Seed portrait '+id);
    for(const k of ['402_26','402_27','402_28','402_29','402_30','400_20','778_9'])
        assert(world.get(k).endsWith('rgb spirit'),k);
    for(const k of ['485_0','450_8','450_10','450_11','649_12'])checkHighlights(shapes,k,4);
    for(const k of ['450_8','450_11','649_12'])assert(world.get(k).endsWith('rgb solid cycle-all'));
    for(const k of ['485_0','450_10'])assert(world.get(k).endsWith('rgb solid cycle'));
    for(const k of ['485_0','718_5','718_10','450_8','450_9','450_10','450_11','450_12','649_12']) {
        const [id,n]=k.split('_').map(Number),f=decodeFrame(flex(shapes,id),n),alpha=alphaPlane(k);
        for(const [i,c] of f.pixels.entries())
            assert.equal(alpha(8*(i%f.w)+4,8*Math.floor(i/f.w)+4),c===255?0:255,k+' outline');
    }
    console.log('Fang cast, key ring, stair links, pedestals, orbs and Silver Seed passed');
}
checkFang();

function checkJawbone() {
    const source=readFileSync(join(game,'STATIC','GUMPS.VGA'));
    const [version,...entries]=rows('gumps.txt').filter(r=>!r.startsWith('#'));
    assert.equal(version,'exult-si-gumps-4x-v1');
    const expected=new Set(['2_0','2_1','56_0',...Array.from({length:18},(_,n)=>'57_'+n)]);
    for(const row of entries) {
        const [kind,id,n,left,above,hash]=row.split(' '),k=id+'_'+n,name=kind+k+'.png';
        assert(kind===(id==='2'?'button':'gump')&&expected.delete(k),row);
        const f=decodeFrame(flex(source,+id),+n);
        assert.deepEqual([+left,+above,parseInt(hash,16)],[f.left,f.above,fingerprint(f.data)],row);
        const png=read(name),at=png.indexOf('IDAT',33);
        const data=inflateSync(png.subarray(at+4,at+4+png.readUInt32BE(at-4)));
        const {w,h,pixel}=decodeCompanion(read('color/'+name),name);
        assert.deepEqual([w,h,png.readUInt32BE(16),png.readUInt32BE(20),png[25]],
            [8*f.w,8*f.h,8*f.w,8*f.h,3],name);
        // The imported checkmark painting has its own coverage.
        if(kind==='button')continue;
        // The click mask stays in the original grid even when teeth overlap.
        for(let y=0;y<h;y++)for(let x=0;x<w;x++) {
            const clear=f.pixels[(y>>3)*f.w+(x>>3)]===255;
            assert.equal(data[y*(w+1)+x+1]===255,clear,name);
            assert.equal(pixel(x,y)&255,clear?0:255,name);
        }
    }
    assert.equal(expected.size,0);
}

function checkMage() {
    const sites=[],links=[],triggers=[],contents=[],spawns=new Set();
    const collect=(id,n,x,y,z)=>sites.push([id,n,x,y,z]);
    function record([parent,x,y],id,n,entry,p,len,depth) {
        if(depth) {
            contents.push([parent,x,y,id,n]);
            return;
        }
        if(len!==12||id!==275)return;
        const type=entry[p+4]&15;
        if(type===5&&entry.readUInt16LE(p+10)===0x6c6)triggers.push([x,y]);
        if(type===7) {
            const s=entry[p+8];
            links.push([x,y,s%12*256+entry[p+10],Math.floor(s/12)*256+entry[p+11]]);
        }
    }
    function area(name,x0,y0,x1,y1,expected=[],movable) {
        const region=survey(name,x0,y0,x1,y1,collect,collect,movable,record);
        assert.deepEqual(region.spawns,new Set(expected),name);
        for(const id of region.spawns)spawns.add(id);
        return region.shapes;
    }
    const shapes=area('Mushroom cave',1984,1088,2048,1168, [491]);
    area('Northern cave',2048,1088,2128,1152, [334]);
    area('Western forest',1984,1168,2048,1264, [334]);
    area('Stream and woods',2048,1152,2128,1216, [716,533,706,530]);
    area('Return platform',2048,1216,2128,1264, [533,501]);
    area('Fire chambers',2128,1088,2192,1264);
    area('Western quarters',1920,1264,2000,1312, [230,933]);
    area('Armoury',2000,1264,2048,1312, [938]);
    area('Landing and jetty',2048,1264,2144,1312, [],0);
    area('Treasure and music rooms',1920,1312,2000,1360, [846,230,938]);
    area('Jawbone chamber',2000,1312,2048,1360);
    area('Laboratory and lookout',2048,1312,2144,1360, [498]);
    area('Southern cliffs',1920,1360,2000,1408);
    area('Southern shore',2000,1360,2144,1408);
    assert.deepEqual(links,[[2071,1237,2067,1318]]);
    assert.deepEqual(triggers,[[2035,1349]]);
    const at=id=>sites.filter(a=>a[0]===id).map(a=>a.slice(1));
    assert.deepEqual(at(555),[[0,2035,1349,0]]);
    assert.deepEqual(at(789),[[0,2072,1320,0]]);
    assert.deepEqual(at(790),[[0,2074,1317,0]]);
    assert.deepEqual(at(160).map(a=>a[0]).sort(),[0,1,2,3]);
    assert.deepEqual(at(934),[[1,2056,1332,11]]);
    assert.deepEqual(at(788),[[2,2140,1191,3]]);
    assert.deepEqual(at(892),[[20,2147,1199,0]]);
    assert.equal(contents.length,102);
    for(const [,,,id,n] of contents)assert(world.has(id+'_'+n),'Island inventory '+id+'_'+n);
    assert(faces.has('301_0'),'Boydon before restoration');
    const counts=new Map([[815,28],[226,26],[304,32],[933,14],[938,14],[702,6],
        [555,19],[559,18],[577,7],[789,6],[790,12],[794,30]]);
    for(const id of new Set([...spawns,...counts.keys(),419,452,476,490,542,547,548,551,573,635,663,677,836,926])) {
        const source=flex(shapes,id);
        let count=0;
        for(let n=0;n<layout(source).count;n++) {
            const f=decodeFrame(source,n),k=id+'_'+n;
            if(f.pixels.every(c=>c===255))continue;
            if(k==='677_2') {
                assert.equal(f.pixels.filter(c=>c===247).length,240);
                assert(!world.has(k));
                continue;
            }
            ++count;
            assert(world.has(k),'Missing island state '+k);
            if(id===815)assert.equal(components(decodeCompanion(read('color/'+k+'.png'),k)).length,1,k);
            if([702,452,547,548,551,663,677,926].includes(id)&&f.pixels.some(c=>c>=224&&c<255)) {
                checkHighlights(shapes,k,4);
                assert(world.get(k).endsWith(f.pixels.some(c=>c>=240&&c<255)?' cycle-all':' cycle'),k);
            }
        }
        if(counts.has(id))assert.equal(count,counts.get(id),'Island poses '+id);
    }
    checkJawbone();
    console.log('Isle of the Mad Mage, inhabitants, machine, Jawbone layers, encounters and inventory passed');
}
checkMage();

function checkHighway() {
    // Each row follows one tooth, in frame order. The matching path
    // markers outside the Highway are not numbered in tooth order.
    const routes=[
        ["Temple of Balance",1679,271,6,19],
        ["Temple of Emotion",1431,959,1,20, [528,334]],
        ["Shrine of Chaos",1227,907,1,26, [214]],
        ["Shrine of Order",2128,664,3,27],
        ["Temple of Discipline",1784,648,1,25, [449]],
        ["Monk Isle",2743,1143,1,32],
        ["Isle of Crypts",227,840,1,31],
        ["Fawn",1079,1559,1,30],
        ["White Dragon ruins",1712,1176,1,33, [530]],
        ["Sleeping Bull passage",399,1551,1,36, [511]],
        ["Furnace",2902,1636,1,21],
        ["Erstam's island",2037,1384,1,35],
        ["Moonshade",2456,2087,1,29],
        ["Temple of Enthusiasm",2344,311,1,21],
        ["Temple of Tolerance",1575,501,1,22, [528]],
        ["Monitor crypts",719,2609,1,28],
        ["Temple of Ethicality",2639,955,1,24],
        ["Temple of Logic",1586,841,1,23]
    ];
    const groups=[],contents=[],doors=[],spawns=new Set(),links=[];
    function area(name,x0,y0,x1,y1,expected=[]) {
        const pieces=[],markers=[],lamps=[],switches=[];
        groups.push({pieces,markers,lamps,switches});
        function record([,x,y],id,n,entry,p,len,depth) {
            if(depth) {
                contents.push(id+'_'+n);
                return;
            }
            if(id===160)pieces.push([n,x,y,entry[p+(len===6?4:9)]>>4]);
            if(groups.length===1) {
                if(id===526)lamps.push(n);
                if(id===303||id===876)doors.push([entry[p+5],id,n,x,y]);
            }
            if(id!==275||len!==12)return;
            const type=entry[p+4]&15;
            if(type===9&&n===6)markers.push([entry[p+7],x,y]);
            if(type===5&&entry.readUInt16LE(p+10)===0x7df)switches.push([x,y]);
            if(type===7) {
                const s=entry[p+8];
                links.push([x,y,s%12*256+entry[p+10],Math.floor(s/12)*256+entry[p+11]]);
            }
        }
        const site=survey(name,x0,y0,x1,y1,undefined,undefined,undefined,record);
        assert.deepEqual(site.spawns,new Set(expected),name);
        for(const id of site.spawns)spawns.add(id);
        return site.shapes;
    }
    const shapes=area('Serpent Highway',2688,384,2928,624);
    const hub=groups[0];
    assert.equal(hub.pieces.length,76);
    assert.equal(hub.markers.length,19);
    assert.deepEqual(hub.lamps.sort(),[0,0,0,1,1,1,4,4,5,5]);
    // Six shared doors and eighteen individual ones, each with its own
    // adjacent trigger. The 1-pixel black padding beyond pose 14 stays Classic.
    assert.equal(doors.length,24);
    assert.equal(hub.switches.length,24);
    for(const [i,[quality,id,n,x,y]] of doors.sort(([a],[b])=>a-b).entries()) {
        assert.equal(quality,i+1);
        assert.equal(n,14);
        const dx=id===876?-2:0,dy=id===303?-2:0;
        assert(hub.switches.some(([u,v])=>u===x+dx&&v===y+dy),'Door '+quality);
    }
    function plate(pieces,z,turned=false) {
        const ns=turned?[5,6,4,7]:[0,1,2,3];
        const x=Math.min(...pieces.map(p=>p[1])),y=Math.min(...pieces.map(p=>p[2]));
        assert.deepEqual(pieces.sort(([a],[b])=>ns.indexOf(a)-ns.indexOf(b)),
            ns.map((n,i)=>[n,x+4*(i&1),y+4*(i>>1),z]));
    }
    // Gate travel uses an array of three immediate values, pushed in
    // reverse order. Check the landing rather than assuming the marker
    // is always on the landing tile or at ground level.
    const archive=readFileSync(join(game,'STATIC','USECODE'));
    const functions=new Map();
    for(let p=0;p<archive.length&&functions.size<2;) {
        const extended=archive.readUInt16LE(p)===0xffff;
        const id=archive.readUInt16LE(p+(extended?2:0)),width=extended?4:2;
        const size=archive.readUIntLE(p+width,width);
        p+=2*width;
        if(id===0x7e0||id===0x8c9)functions.set(id,archive.subarray(p,p+size));
        p+=size;
    }
    const code=functions.get(0x7e0),unlock=functions.get(0x8c9);
    assert(code,'Missing Serpent Gate function');
    assert(unlock,'Missing Jawbone door function');
    // Door quality equals the branch number AND one of the route
    // numbers matches the tooth frame plus one.
    const branches=[[2,3],[4,5],[10,11,12,13],[6,7,8,9],[14,15],[17,18]];
    for(const [i,ids] of branches.entries()) {
        const compare=(slot,n)=>[0x21,slot,0,0x1f,n,0,0x22];
        const condition=Buffer.from([...compare(2,i+19),...ids.flatMap(n=>compare(10,n)),
            ...Array(ids.length-1).fill(0x0f),0x0e]);
        assert(unlock.includes(condition),'Shared door '+(i+19));
    }
    let offset=0;
    function landing(x,y,z) {
        const pushes=Buffer.from([31,z,0,31,y&255,y>>8,31,x&255,x>>8,30,3,0]);
        const pos=code.indexOf(pushes,offset);
        assert(pos>=0,'Missing or out-of-order landing '+[x,y,z]);
        offset=pos+pushes.length;
    }
    for(let i=0;i<=routes.length;i++) {
        const [,u,v]=hub.markers.find(([index])=>index===i);
        plate(hub.pieces.filter(([,x,y])=>Math.abs(x-u)<5&&Math.abs(y-v)<5),0);
        if(!i)continue;
        const [name,x,y,z,marker,expected]=routes[i-1];
        const cx=16*Math.round(x/16),cy=16*Math.round(y/16);
        area(name,cx-32,cy-32,cx+32,cy+32,expected);
        const gate=groups[i];
        assert.equal(gate.markers.length,1,name);
        const [q,mx,my]=gate.markers[0];
        assert.equal(q,marker,name);
        assert(Math.abs(x-mx)<=2&&Math.abs(y-my)<=2,name);
        plate(gate.pieces,z-1,i===14);
        landing(x,y,z);
    }
    landing(2808,504,1);
    assert.equal(contents.length,21);
    for(const k of contents)assert(world.has(k),'Gateway inventory '+k);
    assert(links.some(([x,y,u,v])=>x===421&&y===1544&&u===1276&&v===2199));
    for(const id of [...spawns,303,876,935,936,526,610]) {
        const source=flex(shapes,id);
        for(let n=0;n<layout(source).count;n++) {
            const f=decodeFrame(source,n);
            if(f.pixels.every(c=>c===255))continue;
            const k=id+'_'+n;
            if(id===876&&n>=15) {
                assert(f.w===1&&f.pixels.every(c=>c===0)&&!world.has(k));
                continue;
            }
            assert(world.has(k),k);
            if(id===526)assert(world.get(k).endsWith('rgb lit'),k);
        }
    }
    // Opposing pieces have a five-pixel overlap in the original RLE.
    // Compare every sample along the joins in both orientations.
    for(const order of [[0,1,2,3],[5,6,4,7]]) {
        const sections=order.map(n=>{
            const f=decodeFrame(flex(shapes,160),n),k='160_'+n;
            return {...decodeCompanion(read('color/'+k+'.png'),k),f};
        });
        for(const [a,b] of [[0,1],[2,3],[0,2],[1,3]]) {
            const l=sections[a],r=sections[b],dx=8*(32*((b&1)-(a&1))+l.f.left-r.f.left);
            const dy=8*(32*((b>>1)-(a>>1))+l.f.above-r.f.above);
            for(let y=0;y<Math.min(l.h-dy,r.h);y++)for(let x=0;x<Math.min(l.w-dx,r.w);x++)
                assert.equal(l.pixel(x+dx,y+dy),r.pixel(x,y),'Serpent gate seam '+order[a]+' / '+order[b]);
        }
    }
    console.log('Highway, 18 destinations, 24 doors, return markers, gate seams and inventory passed');
}
checkHighway();

function checkSerpentPortraits() {
    const archive=readFileSync(join(game,'STATIC','FACES.VGA'));
    for(const id of [293,294,295,300]) {
        const k=id+'_0',src=decodeFrame(flex(archive,id),0,320);
        assert.deepEqual([src.w,src.h],[320,200]);
        assert(faces.get(k).endsWith(id===300?'1 2 indexed':'1 2 rgb'),k);
        const png=read('face'+k+'.png'),p=png.indexOf('IDAT',33);
        const ink=inflateSync(png.subarray(p+4,p+4+png.readUInt32BE(p-4)));
        const stride=8*src.w+1;
        for(const [i,c] of src.pixels.entries())if(c>=224) {
            const offset=(8*Math.floor(i/src.w)+4)*stride+8*(i%src.w)+5;
            assert.equal(ink[offset],c,k+' live slot');
        }
        if(id===300) {
            const allowed=new Set(src.pixels);
            assert.deepEqual(allowed,new Set([246,251,252,253,254,255]));
            for(let i=0;i<ink.length;i++)if(i%stride)assert(allowed.has(ink[i]));
        }
    }
}
checkSerpentPortraits();

function checkBalance() {
    // The six satellites and their connecting wilderness occupy the
    // same map as the gate chamber and the Grand Shrine.
    const areas=[
        ["Spring banks",1280,0,1344,112,0,[]],
        ["Spring pool",1344,0,1408,112,4,[536,509]],
        ["Spring trail",1408,0,1536,112,0,[]],
        ["Monolith circle",1280,112,1408,256,2,[]],
        ["Western woods",1408,112,1536,256,0,[]],
        ["Western grove",1280,256,1536,416,5,[524]],
        ["Western stones",1536,0,1600,96,3,[]],
        ["Scroll rooms",1600,0,1632,96,6,[]],
        ["West fountain",1632,0,1648,96,1,[]],
        ["Grand Shrine altar",1648,0,1696,32,31,[]],
        ["Braziers",1648,32,1696,64,16,[]],
        ["Ice ambush",1648,64,1696,96,11,[]],
        ["East fountain",1696,0,1728,96,1,[]],
        ["Bow and relics",1728,0,1760,96,9,[]],
        ["Eastern walls",1760,0,1792,96,0,[]],
        ["Ice chamber",1536,96,1632,176,29,[]],
        ["West puzzle rooms",1632,96,1664,176,69,[]],
        ["Central stair",1664,96,1696,176,33,[]],
        ["East puzzle rooms",1696,96,1728,176,46,[]],
        ["Lava chamber",1728,96,1792,176,81,[]],
        ["Flame crossings",1536,176,1792,240,6,[]],
        ["Temple of Balance",1616,240,1744,320,41,[]],
        ["Western book",1536,240,1616,320,2,[]],
        ["Eastern trail",1744,240,1792,320,0,[]],
        ["Garden shrine",1536,320,1792,416,20,[511,716]],
        ["Eastern wetlands",1792,0,1936,160,0,[]],
        ["Marsh shrine",1936,0,1984,160,3,[517,529]],
        ["Outer marsh",1984,0,2048,160,0,[]],
        ["Void shrine",1792,160,2048,288,3,[861]],
        ["Southeastern sands",1792,288,2048,416,5,[493,706]]
    ];
    let shapes;
    const all=[],contents=[],spawns=new Set(),triggers=new Map(),pads=[],targets=[];
    function record([,x,y],id,n,data,p,len,depth) {
        if(depth) {
            contents.push([id,n,x,y]);
            return;
        }
        if(id!==275||len!==12)return;
        const quality=data[p+7],type=data[p+4]&15;
        if(type===5) {
            const fn=data.readUInt16LE(p+10);
            if(!triggers.has(fn))triggers.set(fn,[]);
            triggers.get(fn).push([quality,x,y]);
        }
        if(type===7)pads.push([quality,x,y]);
        if(type===9)targets.push([quality,x,y]);
    }
    const place=(...entry)=>all.push(entry);
    for(const [name,x,y,u,v,count,expected] of areas) {
        const area=survey(name,x,y,u,v,place,place,count,record);
        shapes=area.shapes;
        assert.deepEqual(area.spawns,new Set(expected),name);
        for(const id of expected)spawns.add(id);
    }
    const ordered=a=>a.sort(([n,x,y,z],[m,u,v,w])=>n-m||x-u||y-v||(z??0)-(w??0));
    const at=id=>ordered(all.filter(r=>r[0]===id).map(r=>r.slice(1)));
    assert.equal(contents.length,50);
    for(const [id,n] of contents)assert(world.has(id+'_'+n),'Nested item '+id+'_'+n);
    for(const [id,n] of [[710,0],[887,0],[887,1],[209,20],[209,19],[262,1],[262,2],[262,3]])
        assert(contents.some(([k,f,x,y])=>k===id&&f===n&&x===1683&&y===139));
    assert.equal(contents.filter(([id,n])=>id===209&&n===22).length,18);
    assert.deepEqual(at(610),[[0,1675,253,0],[0,1675,291,0],[0,1683,253,0],
        [0,1684,291,0],[3,1679,253,0],[3,1679,291,0]]);
    assert.deepEqual(at(682).filter(([,x,y])=>y>240),
        [[12,1715,291,2],[13,1645,290,2],[18,1645,253,2],[19,1715,253,2]]);
    const checkTriggers=(fn,xy)=>assert.deepEqual(ordered(triggers.get(fn)),xy.map(([x,y],i)=>[i,x,y]));
    checkTriggers(0x71d,[[1675,253],[1683,253],[1675,291],[1684,291]]);
    checkTriggers(0x721,[[1602,350],[1960,47],[1383,63],[1960,367],[1352,303],[1959,227]]);
    for(const [,x,y] of triggers.get(0x721))assert(at(718).some(([,u,v])=>x===u&&y===v));
    assert.deepEqual(ordered(triggers.get(0x722)),[[150,1687,233],[151,1687,206],[152,1672,201],[153,1671,174]]);
    checkTriggers(0x723,[[1591,132],[1752,132]]);
    checkTriggers(0x724,[[1672,120]]);
    // Grand Shrine and the flanking rooms on northern Sunrise Isle.
    assert.deepEqual(ordered(triggers.get(0x71f)),[[2,1668,27],[3,1671,27],[4,1675,27]]);
    checkTriggers(0x720,[[1672,24]]);
    checkTriggers(0x733,[[1671,70]]);
    const north=id=>at(id).filter(([,x,y])=>y<96&&x>=1536&&x<1792);
    assert.deepEqual(north(898),[[1,1673,24,1]]);
    assert.deepEqual(north(724),[[0,1640,57,0],[0,1672,23,2],[0,1706,52,0]]);
    assert.deepEqual(north(209),[[3,1591,55,2],[4,1591,23,2],[6,1750,55,2],
        [7,1591,38,2],[8,1750,39,2],[18,1750,23,2]]);
    assert.deepEqual(north(715),[[1,1732,25,2],[1,1732,68,2],[1,1736,53,2],
        [1,1737,36,2],[1,1738,28,2],...[1613,1621].flatMap(x=>[29,41,54].map(y=>[4,x,y,2]))]);
    assert.deepEqual(north(711),[[0,1731,47,2]]);
    assert.deepEqual(north(412),[[1,1640,22,0],[1,1716,21,0]]);
    assert.deepEqual(north(714),[[3,1640,30,0],[3,1716,29,0]]);
    assert.deepEqual(north(812),[[2,1663,78,0],[2,1682,78,0]]);
    assert.deepEqual(north(854).filter(([n])=>n===16),[1608,1625,1704,1735].map(x=>[16,x,18,0]));
    assert.equal(at(894).filter(([n,x,y])=>n===7&&x<1408&&y>=112&&y<256).length,8);
    assert.deepEqual(at(709).filter(([,x,y])=>y<112),[[2,1383,64,2],[2,1952,56,1]]);
    for(const k of ['209_9','209_19','209_20','715_4','894_7','709_2','718_6','718_7','854_16','812_2']) {
        assert(world.has(k),k);
        checkHighlights(shapes,k,4);
    }
    assert.deepEqual(at(232),[1589,1594,1599].map(x=>[0,x,128,0]));
    assert.deepEqual(ordered(pads),[[1,1643,119],[2,1699,135],[3,1698,113],[4,1644,133]]);
    assert.deepEqual(ordered(targets),[[1,1709,135],[2,1635,119],[3,1635,134],[4,1708,114],[19,1679,271]]);
    assert.deepEqual(at(927),[[1,1668,28,1],[2,1671,28,1],[3,1675,28,1]]);
    assert.deepEqual(at(743),[[4,1672,23,3]]);
    assert.deepEqual(at(615),Array.from({length:15},(_,i)=>[0,1659+4*(i>>1),17,i===14?5:5*(i&1)]));
    assert.deepEqual(at(332),[[4,1591,351,0],[5,1596,351,0],[6,1591,356,0],[7,1596,356,0]]);
    // Include scripted creatures, the sword in use, the fall of the
    // statue and every active state of the translucent wall.
    for(const id of [...spawns,968,710,887,610,682,262,927,233,743,881,941,615,232,289,561,895]) {
        const source=flex(shapes,id);
        for(let n=0;n<layout(source).count;n++) {
            const f=decodeFrame(source,n);
            if(f.pixels.every(c=>c===255)||id===615&&n===0)continue;
            const k=id+'_'+n;
            assert(world.has(k),k);
            if(id===941&&n>1)checkHighlights(shapes,k,4);
        }
    }
    for(const n of [1,2,8,18,20,23])checkHighlights(shapes,'209_'+n,4);
    assert(!world.has('615_0'));
    for(let n=1;n<=9;n++) {
        const k='615_'+n,f=decodeFrame(flex(shapes,615),n),alpha=alphaPlane(k);
        assert(world.get(k).endsWith('rgb clear cycle'),k);
        const png=read(k+'.png'),p=png.indexOf('IDAT',33);
        const ink=inflateSync(png.subarray(p+4,p+4+png.readUInt32BE(p-4)));
        for(const [i,c] of f.pixels.entries()) {
            const x=8*(i%f.w),y=8*Math.floor(i/f.w);
            assert.equal(alpha(x+4,y+4),c>=240?0:255,k+' band');
            if(c<240)assert.equal(ink[(y+4)*(f.w*8+1)+x+5],c,k+' live slot');
            if(c===246)for(let v=0;v<8;v++)for(let u=0;u<8;u++)
                assert.equal(alpha(x+u,y+v),0,k+' glass');
        }
    }
    console.log('Sunrise Isle, six shrines, scales, bridges, teleporters, statue and Wall of Lights passed');
}
checkBalance();

function checkEmotion() {
    const areas=[
        ["Western shore",1328,800,1392,912,0,[]],
        ["Northwestern ice",1392,800,1456,848,0,[]],
        ["Ice dragon",1456,800,1536,864,23,[968,877]],
        ["Eastern ridge",1536,800,1584,864,20,[968]],
        ["Frozen inlet",1392,848,1456,912,0,[832]],
        ["Eastern ice",1456,864,1584,912,3,[]],
        ["Western cliffs",1328,912,1392,1008,7,[]],
        ["Threshold",1392,912,1456,944,20,[832,528]],
        ["Gate and altar",1392,944,1456,960,12,[334]],
        ["Rubble chambers",1392,960,1440,992,38,[]],
        ["Banquet",1392,992,1440,1008,27,[]],
        ["Serpent statue",1440,960,1488,992,2,[]],
        ["Four channels",1440,992,1488,1008,4,[]],
        ["East approach",1456,912,1488,960,0,[]],
        ["Eastern cliffs",1488,912,1584,1008,0,[]]
    ];
    let shapes;
    const all=[],spawns=new Set(),channels=[],targets=[],guides=[],fields=[];
    function record([,x,y],id,n,data,p,len,depth) {
        if(depth)return;
        if(id===607)guides.push([n,x,y]);
        if(id!==275||len!==12)return;
        const quality=data[p+7],type=data[p+4]&15,z=data[p+9]>>4;
        if(type===9)targets.push([quality,x,y,z]);
        if(type!==5)return;
        const fn=data.readUInt16LE(p+10);
        if(fn===0x763)channels.push([quality,x,y,z]);
        if(fn===0x762)fields.push([quality,x,y,z]);
    }
    const place=(...entry)=>all.push(entry);
    for(const [name,x,y,u,v,count,expected] of areas) {
        const area=survey(name,x,y,u,v,place,place,count,record);
        shapes=area.shapes;
        assert.deepEqual(area.spawns,new Set(expected),name);
        for(const id of expected)spawns.add(id);
    }
    const at=id=>all.filter(r=>r[0]===id).map(r=>r.slice(1)).sort(([n,x],[m,u])=>n-m||x-u);
    assert.deepEqual(at(209),[[10,1431,940,2],[11,1417,954,2],[12,1421,999,2]]);
    assert.deepEqual(at(898),[[1,1418,954,0],[1,1433,993,0]]);
    assert.deepEqual(at(688),[[4,1432,993,2]]);
    assert.deepEqual(at(715),[[0,1428,1000,2]]);
    assert.deepEqual(at(616),[[8,1425,993,3],[18,1427,993,3]]);
    assert.deepEqual(at(727),[[4,1447,917,0]]);
    assert.deepEqual(at(728),[[1,1430,967,0]]);
    assert.deepEqual(at(305),[[0,1464,983,2]]);
    assert.deepEqual(at(724),[[0,1464,983,0]]);
    assert.deepEqual(at(519),[[0,1464,994,0]]);
    const roof=at(463);
    assert.equal(roof.length,56);
    assert(roof.every(([n,,,z])=>n>=10&&n<=15&&z===5));
    assert.deepEqual(targets,[[20,1432,960,1]]);
    assert.deepEqual(fields,[[3,1419,984,0]]);
    assert.deepEqual(channels.sort((a,b)=>a[2]-b[2]),[1,2,4,3].map((q,i)=>[q,1447,995+3*i,2]));
    assert.equal(guides.length,27);
    assert.deepEqual(new Set(guides.map(([n])=>n)),new Set([0,1,2,3]));
    for(const id of [...spawns,305,463,724,727,728,895,898]) {
        const source=flex(shapes,id);
        for(let n=0;n<layout(source).count;n++) {
            if(decodeFrame(source,n).pixels.every(c=>c===255))continue;
            assert(world.has(id+'_'+n),id+'_'+n);
        }
    }
    // Love is supplied by the quest. Its blue rim uses the lower
    // animation slots, unlike the other three stones and the Eye.
    for(const k of ['519_0','209_10','209_11','209_12','209_13']) {
        assert(world.get(k).endsWith(k==='209_13'?'rgb solid cycle':'rgb solid cycle-all'),k);
        checkHighlights(shapes,k);
        checkHighlights(shapes,k,4);
    }
    // Both wall states and every snow panel retain the source silhouette.
    for(const [id,frames] of [[728,[1,2]],[727,[4]],[463,[10,11,12,13,14,15]]]) {
        for(const n of frames) {
            const k=id+'_'+n,f=decodeFrame(flex(shapes,id),n),alpha=alphaPlane(k);
            for(const [p,c] of f.pixels.entries())
                assert.equal(alpha(8*(p%f.w)+4,8*Math.floor(p/f.w)+4),c===255?0:255,k);
        }
    }
    console.log('Temple of Emotion, lodestones, channels, frozen pool and ice encounters passed');
}
checkEmotion();

function checkLogic() {
    // The four pads are on the ice map. The return pad, two puzzles
    // and the basin occupy a separate set of rooms in the northeast.
    const areas=[
        ["Northwest passage",1376,576,1456,640,3,[]],
        ["North ice sheet",1456,576,1600,640,0,[]],
        ["West trap",1376,640,1440,688,12,[]],
        ["Frozen camp",1440,640,1456,688,5,[]],
        ["Coloured platforms",1456,640,1504,672,4,[]],
        ["Troll camp",1456,672,1520,704,4,[372]],
        ["Northeast shelf",1504,640,1520,672,0,[]],
        ["Eastern snow",1520,640,1600,704,0,[]],
        ["West loop",1376,688,1440,784,15,[968]],
        ["Caltrops",1440,688,1456,704,0,[]],
        ["Central maze",1440,704,1520,784,16,[372,968]],
        ["Eastern camp",1520,704,1600,784,8,[372]],
        ["Southern ice",1376,784,1456,896,0,[832]],
        ["Lower labyrinth",1456,784,1520,832,2,[968]],
        ["Ice dragon",1456,832,1552,896,25,[968,877]],
        ["Frozen passage",1520,784,1600,832,6,[968]],
        ["Logic gate",1552,832,1600,896,21,[]],
        ["Fountain",2720,80,2768,96,5,[]],
        ["Dormitory",2720,96,2736,112,6,[]],
        ["Northern channel",2736,96,2752,112,2,[]],
        ["Study",2752,96,2768,112,6,[]],
        ["Six stones",2704,112,2720,128,10,[]],
        ["Serpent hall",2720,112,2768,128,6,[]],
        ["Broken prison",2768,112,2784,128,9,[]],
        ["Statue rooms",2720,128,2768,144,9,[]],
        ["Rune entrance",2736,144,2752,160,11,[]]
    ];
    let shapes;
    const placed=[],contents=[],spawns=new Set(),events=[],pads=[];
    function record([root,x,y],id,n,data,p,len,depth) {
        if(depth) {
            contents.push([root,x,y,id,n]);
            return;
        }
        if(id!==275||len!==12)return;
        const type=data[p+4]&15,q=data[p+7],fn=data.readUInt16LE(p+10);
        if(type===5&&fn>=0x71a&&fn<=0x71c)events.push([fn,q,x,y,data[p+9]>>4]);
        if(type===7)pads.push([q,x,y,fn&255,fn>>8,data[p+8]]);
    }
    const place=(...entry)=>placed.push(entry);
    for(const [name,x,y,u,v,count,expected] of areas) {
        const area=survey(name,x,y,u,v,place,place,count,record);
        shapes=area.shapes;
        assert.deepEqual(area.spawns,new Set(expected),name);
        for(const id of expected)spawns.add(id);
    }
    const at=id=>placed.filter(r=>r[0]===id).map(r=>r.slice(1))
        .sort(([n,x,y],[m,u,v])=>n-m||x-u||y-v);
    assert.equal(contents.length,83);
    for(const [,,,id,n] of contents)assert(world.has(id+'_'+n),'Nested item '+id+'_'+n);
    assert.deepEqual(at(755),[[12,1446,675,0],[12,1447,679,0],[12,1448,675,0],
        [12,1448,677,0],[12,1449,679,0]]);
    assert.deepEqual(contents.filter(([root,,,id])=>root===755&&[400,414,642].includes(id))
        .map(r=>r.slice(1)).sort(([x,y],[u,v])=>x-u||y-v),
        [[1446,675,414,17],[1446,675,642,16],[1447,679,400,20],
         [1448,675,400,6],[1448,677,414,8],[1449,679,400,20]]);
    assert.deepEqual(at(233),[[0,1466,649,0],[1,1478,649,0],[2,2744,156,0],
        [5,1478,660,0],[6,1466,660,0]]);
    assert.deepEqual(events.sort(([a,q],[b,r])=>a-b||q-r),[
        [0x71a,0,2743,144,0],[0x71b,0,2711,120,1],
        [0x71c,0,1465,659,1],[0x71c,1,1477,648,1],
        [0x71c,2,1465,648,1],[0x71c,3,1477,659,1]]);
    assert.deepEqual(pads,[[255,2743,155,191,142,29]]);
    assert.deepEqual(at(330),[[2,2707,120,0],[2,2709,120,0],[2,2711,118,0],
        [2,2711,120,0],[2,2711,122,0],[2,2713,120,0],
        [21,2739,154,2],[23,2747,150,2],[24,2739,150,2],[25,2747,154,2]]);
    assert.deepEqual(at(432),[[14,2743,143,0]]);
    assert.deepEqual(at(768),[[15,2708,116,2]]);
    assert.deepEqual(at(641),[[0,2707,115,0]]);
    assert.deepEqual(at(305),[[7,2744,121,2]]);
    assert.deepEqual(at(714),[[3,2744,91,0]]);
    assert.deepEqual(at(412),[[1,2744,83,0]]);
    assert.deepEqual(at(562),[[0,2781,120,0],[1,2777,120,0],[2,2781,116,0],[3,2777,116,0]]);
    for(const id of [...spawns,747,233,305,330,755,768,965]) {
        const source=flex(shapes,id);
        for(let n=0;n<layout(source).count;n++) {
            if(decodeFrame(source,n).pixels.every(c=>c===255))continue;
            assert(world.has(id+'_'+n),id+'_'+n);
        }
    }
    for(let npc=94;npc<=99;npc++)assert(faces.has(npc+'_0'));
    for(const k of ['233_0','233_1'])for(const offset of [0,4])checkHighlights(shapes,k,offset);
    let coverage=1;
    for(let n=0;n<16;n++) {
        const k='768_'+n;
        assert(world.get(k).endsWith('rgb glass'));
        const src=decodeFrame(flex(shapes,768),n),alpha=alphaPlane(k);
        // Slot 251 traces the diagonal bevel across the glass.
        let opaque=0;
        for(let y=0;y<src.h*8;y++)for(let x=0;x<src.w*8;x++)
            if(alpha(x,y))opaque++;
        const ratio=opaque/(src.w*src.h*64);
        assert(ratio>0&&ratio<coverage,k+' glass expansion');
        if(n>=8)assert(ratio<.28,k+' panes');
        coverage=ratio;
    }
    // Project the four sections using their world anchors. Their bounds
    // overlap, but each painted cell belongs to exactly one piece.
    const floor=new Map(),joins=new Map();
    for(const [n,x,y] of at(562)) {
        const k='562_'+n,f=decodeFrame(flex(shapes,562),n);
        const {pixel}=decodeCompanion(read('color/'+k+'.png'),k);
        for(let j=0;j<8*f.h;j++)for(let i=0;i<8*f.w;i++) {
            const rgba=pixel(i,j),c=f.pixels[(j>>3)*f.w+(i>>3)];
            assert.equal(rgba&255,c===255?0:255,k);
            if(c===255)continue;
            const pos=(8*(8*y-f.above)+j)*65536+8*(8*x-f.left)+i;
            assert(!floor.has(pos),k+' overlap');
            floor.set(pos,[n,rgba]);
        }
    }
    for(const [p,[n,rgba]] of floor)for(const d of [1,65536]) {
        const other=floor.get(p+d);
        if(!other||other[0]===n)continue;
        const key=other[0]+'-'+n;
        if(!joins.has(key))joins.set(key,[]);
        const delta=[8,16,24].map(s=>Math.abs((rgba>>>s&255)-(other[1]>>>s&255)));
        joins.get(key).push(Math.max(...delta));
    }
    assert.deepEqual(new Set(joins.keys()),new Set(['1-0','0-1','0-2','2-3','1-3']));
    for(const [name,delta] of joins)assert(Math.max(...delta)<32,name+' colour seam');
    console.log('Logic ice maze, platforms, rune tablets, automatons, field and shattered floor passed');
}
checkLogic();

function checkDiscipline() {
    const areas=[
        ["Northwestern ice",1600,480,1712,576,0,[]],
        ["Northern inlet",1712,480,1792,576,0,[917,298]],
        ["Eastern headland",1792,480,1856,576,0,[]],
        ["Western shore",1600,576,1664,640,0,[]],
        ["Ice channel",1664,576,1744,704,0,[447]],
        ["Ruined lodge",1600,640,1664,704,20,[]],
        ["Western foothills",1744,576,1776,704,3,[]],
        ["Northern spring",1776,576,1824,608,10,[]],
        ["Western chambers",1776,608,1792,624,28,[]],
        ["Water channel",1792,608,1808,624,2,[]],
        ["Eastern chambers",1808,608,1824,624,16,[]],
        ["West stair",1776,624,1792,640,26,[]],
        ["Bridge",1792,624,1808,640,3,[]],
        ["East stair",1808,624,1824,640,22,[]],
        ["Serpent Gate",1776,640,1792,656,14,[]],
        ["Altar and library",1792,640,1808,656,18,[]],
        ["The study",1808,640,1824,656,13,[]],
        ["Guard chamber",1824,576,1856,656,55,[]],
        ["Entrance hall",1776,656,1856,704,3,[449]],
        ["Southern ice",1600,704,1712,816,0,[]],
        ["Frozen narrows",1712,704,1776,816,0,[298]],
        ["Southern ruins",1776,704,1856,816,0,[754]],
        ["Coffin gallery",2816,80,2848,112,15,[]],
        ["West landing",2816,112,2848,128,5,[530]],
        ["Concealed chest",2816,128,2848,160,14,[]],
        ["Eastern gallery",2880,80,2912,112,13,[]],
        ["East landing",2880,112,2912,128,5,[]],
        ["Hall of urns",2880,128,2912,160,21,[]],
        ["Acid corridor",2944,80,2960,96,11,[]],
        ["Lower landing",2944,96,2960,112,6,[]],
        ["Blue key",2944,112,2960,128,3,[523]]
    ];
    const all=[],contents=[],spawns=new Set(),triggers=new Map(),stairs=[];
    let shapes;
    function record([,x,y],id,n,data,p,len,depth) {
        if(depth) {
            contents.push([id,n,x,y]);
            return;
        }
        if(id!==275||len!==12)return;
        const q=data[p+7],type=data[p+4]&15,z=data[p+9]>>4;
        if(type===5) {
            const fn=data.readUInt16LE(p+10);
            if(!triggers.has(fn))triggers.set(fn,[]);
            triggers.get(fn).push([x,y,z,q]);
        }
        if(type===7) {
            assert.equal(q,255);
            const region=data[p+8];
            stairs.push([x,y,z,region%12*256+data[p+10],Math.floor(region/12)*256+data[p+11]]);
        }
    }
    const place=(...entry)=>all.push(entry);
    for(const [name,x,y,u,v,count,expected] of areas) {
        const area=survey(name,x,y,u,v,place,place,count,record);
        shapes=area.shapes;
        assert.deepEqual(area.spawns,new Set(expected),name);
        for(const id of expected)spawns.add(id);
    }
    const at=id=>all.filter(r=>r[0]===id).map(r=>r.slice(1))
        .sort(([n,x,y],[m,u,v])=>n-m||x-u||y-v);
    assert.deepEqual(stairs.sort(([a],[b])=>a-b),[
        [1780,636,0,2838,125],[1794,606,0,2946,86],[1801,630,0,2954,103],[1816,636,0,2888,124],
        [2846,126,5,1784,635],[2880,126,5,1811,635],[2946,80,5,1794,604],[2948,103,5,1797,630]]);
    assert.deepEqual(at(160),[[0,1782,647,0],[1,1786,647,0],[2,1782,651,0],[3,1786,651,0]]);
    assert.deepEqual(at(209),[[17,1797,641,1],[17,1802,641,1]]);
    assert.deepEqual(at(210),[[4,1779,618,0],[4,1786,613,0],[4,1786,618,0]]);
    assert.deepEqual(at(305),[[6,1800,635,2]]);
    assert.deepEqual(at(412),[[1,1800,596,0]]);
    assert.deepEqual(at(714),[[2,1800,604,0]]);
    assert.equal(at(854).length,16);
    assert.equal(at(243).filter(([n])=>n===4).length,18);
    assert.equal(at(914).filter(([n,,,z])=>n===0&&z===2).length,18);
    assert.equal(contents.length,25);
    for(const [id,n] of contents)assert(world.has(id+'_'+n),'Nested item '+id+'_'+n);
    const critical=contents.filter(([id])=>id===641||id===209||id===715);
    assert.deepEqual(critical.sort((a,b)=>a[2]-b[2]),[
        [715,6,1644,667],[209,14,1810,610],[209,15,1821,649],
        [641,27,1821,649],[641,3,2831,137],[641,25,2951,124]]);
    for(const [fn,x,y,z,q=0] of [[0x6fd,1810,631,0],[0x6fe,1816,631,0],
            [0x70e,1802,641,1],[0x711,1797,641,1],[0x70f,1799,642,0,13],[0x70a,1799,678,0]])
        assert.deepEqual(triggers.get(fn),[[x,y,z,q]]);
    const acid=triggers.get(0x710);
    assert.equal(acid.length,15);
    assert(acid.every(([x,y])=>x>=2945&&x<=2956&&y>=82&&y<=93));
    assert(faces.has('28_0'));
    for(const id of [...spawns,747,721,658,714,160,210,641,800,788,748,243,914,240,200]) {
        const source=flex(shapes,id);
        for(let n=0;n<layout(source).count;n++) {
            if(decodeFrame(source,n).pixels.every(c=>c===255))continue;
            assert(world.has(id+'_'+n),id+'_'+n);
        }
    }
    for(const k of ['641_25','912_24'])for(const off of [0,4])checkHighlights(shapes,k,off);
    // Verify every sample of the guard barrier. The four transform
    // colours belong to Exult. Only index 7 is an opaque gold edge.
    assert(world.get('748_10').endsWith('rgb clear'));
    const field=decodeFrame(flex(shapes,748),10),pane=alphaPlane('748_10');
    for(let j=0;j<field.h*8;j++)for(let i=0;i<field.w*8;i++)
        assert.equal(pane(i,j),field.pixels[(j>>3)*field.w+(i>>3)]===7?255:0);
    for(const [id,frames] of [[209,[14,15,16,17]],[210,[4]],[160,[8,9,10,11]]]) {
        for(const n of frames) {
            const k=id+'_'+n,f=decodeFrame(flex(shapes,id),n),alpha=alphaPlane(k);
            for(const [p,c] of f.pixels.entries())
                assert.equal(alpha(8*(p%f.w)+4,8*Math.floor(p/f.w)+4),c===255?0:255,k);
        }
    }
    console.log('Discipline stairs, crypts, sockets, bridge, force wall and acid corridor passed');
}
checkDiscipline();

function checkEthicality() {
    const areas=[
        ["Northern ice shelf",2304,704,2400,736,0,[]],
        ["Frost serpent inlet",2256,736,2400,768,0,[832]],
        ["Western ice wall",2208,768,2256,816,8,[754]],
        ["Fountain ruins",2256,768,2304,816,15,[]],
        ["Eastern cliffs",2304,768,2400,816,0,[]],
        ["Western snowfield",2112,816,2208,880,0,[]],
        ["Fallen columns",2208,816,2256,864,17,[754]],
        ["Serpent pool",2256,816,2272,864,16,[]],
        ["Ruined stair",2272,816,2304,864,19,[754]],
        ["Eastern ice",2304,816,2352,864,1,[]],
        ["Trapper and ruins",2096,880,2176,928,0,[917]],
        ["Timberwolf coast",2096,928,2176,960,0,[447]],
        ["Penguin shore",2176,880,2256,928,0,[298]],
        ["South of the fountain",2256,864,2320,912,0,[]],
        ["Southern ice field",2208,864,2256,880,0,[]],
        ["Stair passage",2592,960,2624,976,13,[]],
        ["Gate chamber",2624,944,2656,976,12,[]],
        ["North alcoves",2656,928,2704,960,21,[]],
        ["Crossing",2656,960,2704,976,12,[]],
        ["South alcoves",2656,976,2704,1008,21,[]],
        ["Meditation mat",2704,944,2736,976,27,[]],
        ["Educator",2592,880,2624,912,4,[]],
        ["Cave entrance",2464,848,2496,896,7,[]],
        ["Lit passage",2496,848,2544,864,2,[]],
        ["First trial door",2512,832,2560,848,1,[]],
        ["Fire chamber",2512,800,2560,832,12,[]],
        ["Gold pedestal",2592,800,2640,816,6,[]],
        ["Two carvings",2640,784,2656,832,4,[]],
        ["First traps",2656,784,2704,832,9,[]],
        ["Middle traps",2704,784,2752,832,9,[]],
        ["Last traps",2752,784,2784,832,6,[]],
        ["Far switch",2784,784,2816,832,6,[]],
        ["Final trial",2736,880,2768,912,8,[]]
    ];
    const objects=[],contents=[],spawns=new Set(),links=[],triggers=new Map();
    const place=(...r)=>objects.push(r);
    function record([,x,y],id,n,data,p,len,depth) {
        if(depth) {
            contents.push([id,n,x,y]);
            return;
        }
        if(id!==275||len!==12)return;
        const type=data[p+4]&15,z=data[p+9]>>4;
        if(type===5) {
            const fn=data.readUInt16LE(p+10);
            if(!triggers.has(fn))triggers.set(fn,[]);
            triggers.get(fn).push([x,y,z,data[p+7]]);
        } else if(type===7) {
            const region=data[p+8];
            assert.equal(data[p+7],255);
            links.push([x,y,z,region%12*256+data[p+10],Math.floor(region/12)*256+data[p+11]]);
        }
    }
    let shapes;
    for(const [name,x,y,u,v,count,expected] of areas) {
        const area=survey(name,x,y,u,v,place,place,count,record);
        shapes=area.shapes;
        assert.deepEqual(area.spawns,new Set(expected),name);
        for(const id of expected)spawns.add(id);
    }
    const at=id=>objects.filter(r=>r[0]===id).map(r=>r.slice(1))
        .sort(([n,x,y],[m,u,v])=>n-m||x-u||y-v);
    assert.deepEqual(links,[[2283,828,0,2604,967],[2603,967,1,2280,828]]);
    assert.deepEqual(triggers.get(0x6ba),[[2280,828,0,1],[2606,967,0,0]]);
    for(const [fn,x,y,z] of [[0x6b0,2266,794,0],[0x6a8,2599,887,0],
            [0x6a5,2534,823,0],[0x6a7,2621,807,2],[0x6a9,2654,807,0]])
        assert.deepEqual(triggers.get(fn),[[x,y,z,0]]);

    assert.deepEqual(at(714),[[6,2264,798,0]]);
    assert.deepEqual(at(412),[[3,2264,790,0]]);
    assert.deepEqual(at(724),[[0,2264,825,0]]);
    assert.deepEqual(at(305),[[11,2263,824,0]]);
    assert.equal(at(544).length,14);
    assert.deepEqual(at(544).filter(([n])=>n===15),[[15,2267,835,0]]);
    assert.equal(at(965).length,52);
    assert.equal(at(507).length,9);
    assert.equal(at(188).length,8);
    assert.deepEqual(at(483),[[2,2723,963,0]]);
    assert.deepEqual(at(707),[[4,2716,951,0]]);
    assert.deepEqual(at(788),[[8,2524,815,0],[8,2801,803,0]]);
    assert.deepEqual(at(718).filter(([n])=>n===5),[[5,2621,807,0]]);
    assert.equal(at(200).length,17);
    assert.equal(at(854).length,6);
    assert.equal(contents.length,18);
    for(const [id,n] of contents)assert(world.has(id+'_'+n),'Nested item '+id+'_'+n);
    assert.deepEqual(contents.filter(([id])=>id===688),[[688,4,2647,799],[688,4,2647,815]]);
    const scrolls=contents.filter(([id])=>id===707);
    assert.equal(scrolls.length,7);
    for(const [,,x,y] of scrolls)assert(at(507).some(([,u,v])=>u===x&&v===y));

    // Examine the scripted fire, actors, currency and restored water
    // as well as the objects present in the initial map.
    for(const id of [...spawns,747,817,318,895,644,645,646,760,948,951,952,544,412,714,305,688]) {
        const source=flex(shapes,id);
        for(let n=0;n<layout(source).count;n++) {
            if(decodeFrame(source,n).pixels.every(c=>c===255))continue;
            assert(world.has(id+'_'+n),id+'_'+n);
        }
    }
    for(const n of [0,1,2]) {
        const k='965_'+n;
        assert(world.get(k).endsWith('rgb lit cycle-all'));
        for(const sample of [0,4,7])checkHighlights(shapes,k,sample);
    }
    for(const [id,n] of [[188,0],[483,2],[544,14],[544,15],[687,9],[714,0],[714,6],[412,3]]) {
        const k=id+'_'+n,f=decodeFrame(flex(shapes,id),n),alpha=alphaPlane(k);
        for(const [p,c] of f.pixels.entries())
            assert.equal(alpha(8*(p%f.w)+4,8*Math.floor(p/f.w)+4),c===255?0:255,k);
    }
    console.log('Ethicality ruins, fountain, alcoves, trials and cycling lamps passed');
}
checkEthicality();

function checkEnthusiasm() {
    const areas=[
        ["Far western pack ice",2080,256,2160,336,0,[]],
        ["Western inlet",2160,256,2240,336,0,[]],
        ["Western snowfield",2080,336,2176,416,0,[]],
        ["Penguin shore",2176,336,2240,384,0,[298]],
        ["Open water and floes",2240,256,2320,288,0,[]],
        ["Ice above the maze",2320,256,2400,288,0,[]],
        ["Northern cape",2400,256,2496,304,0,[298]],
        ["Gallery of relics",2240,288,2256,304,24,[]],
        ["Snow behind the library",2256,288,2304,304,1,[]],
        ["North walk",2304,288,2336,304,0,[]],
        ["North garden",2336,288,2368,304,0,[]],
        ["Eastern headland",2368,288,2400,304,0,[]],
        ["Library",2240,304,2256,320,26,[]],
        ["Courtyard approach",2256,304,2272,320,10,[]],
        ["Well of Enthusiasm",2272,304,2288,320,1,[]],
        ["Lens pedestal",2288,304,2304,320,3,[]],
        ["Western maze",2304,304,2320,320,26,[]],
        ["Eastern maze",2320,304,2336,320,25,[]],
        ["Serpent Gate",2336,304,2352,320,6,[]],
        ["Garden",2352,304,2368,320,5,[]],
        ["Trap chamber",2240,320,2256,336,13,[]],
        ["Western checkerboard",2256,320,2272,336,8,[528]],
        ["Middle checkerboard",2272,320,2288,336,4,[]],
        ["Upper landing",2288,320,2304,336,24,[]],
        ["Boots and stair",2304,320,2320,336,20,[]],
        ["Maze entrance",2320,320,2336,336,18,[]],
        ["Southern garden",2336,320,2368,336,12,[]],
        ["Wolf trail",2368,304,2400,336,0,[447]],
        ["Southern wall",2240,336,2320,368,0,[]],
        ["Shrine approach",2320,336,2368,352,5,[]],
        ["Southern ledge",2368,336,2400,368,1,[]],
        ["East snowfield",2400,304,2464,368,0,[]],
        ["Eastern floes",2464,304,2528,368,0,[]],
        ["Frost serpent coast",2400,368,2528,400,0,[832]],
        ["Southern peninsula",2400,400,2528,480,0,[]]
    ];
    const objects=[],contents=[],traps=[],triggers=[],books=[],spawns=new Set();
    const place=(...r)=>objects.push(r);
    function record([,x,y],id,n,data,p,len,depth) {
        if(depth)contents.push([id,n,x,y]);
        else if(id===705)books.push([data[p+5],x,y]);
        else if((id===275||id===200)&&len===12) {
            const type=data[p+4]&15;
            if(type===6)traps.push([x,y,data[p+9]>>4]);
            if(type===5)triggers.push([x,y,data.readUInt16LE(p+10)]);
        }
    }
    let shapes;
    for(const [name,x,y,u,v,count,expected] of areas) {
        const area=survey(name,x,y,u,v,place,place,count,record);
        shapes=area.shapes;
        assert.deepEqual(area.spawns,new Set(expected),name);
        for(const id of expected)spawns.add(id);
    }
    const at=id=>objects.filter(r=>r[0]===id).map(r=>r.slice(1))
        .sort(([n,x,y],[m,u,v])=>n-m||x-u||y-v);
    assert.deepEqual(at(160),[[4,2344,315,0],[5,2344,311,0],[6,2348,311,0],[7,2348,315,0]]);
    assert(triggers.some(([x,y,fn])=>x===2360&&y===305&&fn===0x75c));
    assert(at(507).some(([n,x,y])=>n===4&&x===2359&&y===309));
    // Three north-facing staircases, one of them on the middle level.
    for(let i=0;i<5;i++) {
        assert.deepEqual(at(426+i),[[8,2303,329-i,0],[8,2307,313-i,0],[8,2318,316-i,6]]);
        assert.deepEqual(at([385,386,387,973,974][i]),[[2,2290+i,334,6]]);
    }
    assert.equal(at(420).length,117);
    assert.deepEqual(at(800),[[5,2244,328,0],[5,2313,329,0]]);
    assert.deepEqual(contents,[[476,0,2244,328],[641,0,2244,328],[587,4,2313,329]]);
    assert.deepEqual(at(200),[[3,2244,324,3],[3,2244,328,3]]);
    assert.deepEqual(traps.sort((a,b)=>a[1]-b[1]),[[2244,324,3],[2244,328,3]]);
    assert.deepEqual(at(617),[[0,2279,313,0]]);
    assert.deepEqual(at(505),[[0,2292,312,2]]);
    assert.deepEqual(at(548),[[1,2246,305,2]]);
    assert.deepEqual(at(942),[[0,2242,295,2]]);
    assert.deepEqual(at(682),[[13,2246,301,2]]);
    assert.equal(at(705).length,7);
    // The seven books share a cover. Quality 213 selects Svenjaja's account.
    assert.deepEqual(books.filter(([q])=>q===213),[[213,2252,309]]);
    assert.deepEqual(at(715),[[1,2245,313,2],[1,2255,310,2]]);
    for(const id of [...spawns,617,942,445,505,548,587,476,641]) {
        const source=flex(shapes,id);
        for(let n=0;n<layout(source).count;n++) {
            if(decodeFrame(source,n).pixels.every(c=>c===255))continue;
            assert(world.has(id+'_'+n),id+'_'+n);
        }
    }
    for(const k of ['548_0','548_1','682_13','715_1'])
        for(const sample of [0,4,7])checkHighlights(shapes,k,sample);
    for(let n=0;n<8;n++) {
        const k='445_'+n,f=decodeFrame(flex(shapes,445),n),alpha=alphaPlane(k);
        assert(world.get(k).endsWith(n>=5?'rgb clear':'rgb solid'));
        for(let j=0;j<8*f.h;j++)for(let i=0;i<8*f.w;i++)
            assert.equal(alpha(i,j),f.pixels[(j>>3)*f.w+(i>>3)]>=240?0:255,k);
    }
    for(const [id,n] of [[35,2],[35,3],[40,19],[52,29]]) {
        const f=decodeFrame(flex(shapes,id),n);
        const tile=serpentTerrain(f,id,n,fingerprint(f.data));
        assert(world.get(id+'_'+n).endsWith(id===52?' 16':' 8'));
        for(let y=0;y<32;y++)for(let x=0;x<32;x++) {
            const c=tile.sample(x,y);
            if(id===52)assert.equal(c===0,y<x);
            else if(n===3)assert(c>=128&&c<=133);
            else assert(c>=18&&c<=27);
        }
    }
    console.log('Enthusiasm maze, well, library, checkerboard and prism halos passed');
}
checkEnthusiasm();

// The dungeon occupies a separate block of the map west of the temple.
function checkTolerance() {
    const areas=[
        ["Western frost serpent inlet",1280,400,1312,512,0,[832]],
        ["Sea above the glacier",1312,400,1424,448,0,[]],
        ["Northwest pack ice",1424,400,1504,448,0,[]],
        ["Northern ice edge",1504,416,1616,448,0,[]],
        ["Northeast cape",1616,416,1712,480,0,[]],
        ["Far eastern pack ice",1712,432,1792,512,0,[]],
        ["Western pass",1312,448,1344,544,0,[]],
        ["Glacier ridge",1344,448,1424,464,0,[]],
        ["West cavern wall",1344,464,1360,528,0,[]],
        ["Dungeon landing",1360,464,1424,480,13,[]],
        ["Web chamber",1360,480,1376,496,6,[]],
        ["Upper rat passage",1376,480,1392,496,6,[]],
        ["Northern cells",1392,480,1424,496,5,[]],
        ["Treasure room",1360,496,1376,512,37,[523]],
        ["Middle rat passage",1376,496,1392,512,1,[]],
        ["Middle cells",1392,496,1424,512,3,[]],
        ["Hidden key",1360,512,1376,528,7,[]],
        ["Lower rat passage",1376,512,1392,528,5,[]],
        ["Southern cells",1392,512,1424,528,4,[]],
        ["Glacier lip",1344,528,1424,544,0,[]],
        ["West snowfield",1424,448,1472,544,0,[]],
        ["North grove",1472,448,1616,480,0,[]],
        ["Outer west grove",1472,480,1488,544,0,[]],
        ["Sleeping quarters",1488,480,1520,496,5,[]],
        ["Upper stair",1520,480,1536,512,21,[]],
        ["West hall",1488,496,1520,512,15,[]],
        ["Winch room",1536,480,1568,512,16,[]],
        ["Serpent Gate",1568,480,1584,512,4,[]],
        ["East grove",1584,480,1616,544,0,[]],
        ["Key and table",1488,512,1520,528,12,[]],
        ["Burned chamber",1488,528,1504,544,34,[]],
        ["Scroll room",1504,528,1520,544,8,[]],
        ["Statue gallery",1520,512,1536,544,2,[]],
        ["Pool and drawbridge",1536,512,1568,544,41,[]],
        ["Main entrance",1568,512,1584,544,0,[528]],
        ["Eastern trail",1616,480,1712,576,0,[]],
        ["Penguin and trapper shore",1712,512,1792,576,0,[917,298]],
        ["Southern trees",1472,544,1616,576,0,[]],
        ["Western glacier traps",1312,544,1424,624,3,[]],
        ["Lower western slope",1424,544,1472,640,0,[]],
        ["Southern snowfield",1472,576,1600,640,0,[]],
        ["Timberwolf headland",1600,576,1712,640,0,[447]],
        ["Southeast ruins",1600,640,1664,704,20,[]]
    ];
    const placed=[],keys=[],links=[],cargo=[],spawns=new Set();
    const collect=(...r)=>placed.push(r);
    function record([,x,y],id,n,data,p,len,depth) {
        if(depth)cargo.push([id,n,x,y]);
        else if(id===275&&len===12&&(data[p+4]&15)===7) {
            const region=data[p+8];
            links.push([x,y,256*(region%12)+data[p+10],256*Math.floor(region/12)+data[p+11]]);
        } else if(len===6&&[641,270,376,950,515,715].includes(id))
            keys.push([id,x,y,data[p+5]]);
    }
    let shapes;
    for(const [name,x,y,u,v,count,expected] of areas) {
        const area=survey(name,x,y,u,v,collect,collect,count,record);
        shapes=area.shapes;
        assert.deepEqual(area.spawns,new Set(expected),name);
        for(const id of expected)spawns.add(id);
    }
    const at=id=>placed.filter(r=>r[0]===id).map(r=>r.slice(1))
        .sort(([n,x,y],[m,u,v])=>n-m||x-u||y-v);
    assert.deepEqual(links,[[1402,472,1530,498],[1527,498,1400,472]]);
    assert.deepEqual(at(160),[[0,1575,501,0],[1,1579,501,0],[2,1575,505,0],[3,1579,505,0]]);
    assert.deepEqual(at(950),[[0,1554,501,0]]);
    assert.deepEqual(at(515),[[0,1551,514,0]]);
    const quality=q=>keys.filter(r=>r[3]===q).map(r=>r.slice(0,3))
        .sort(([id,x,y],[b,u,v])=>id-b||x-u||y-v);
    assert.deepEqual(quality(181),[[515,1551,514],[950,1554,501]]);
    assert.deepEqual(quality(210),[[376,1561,507],[641,1362,517]]);
    assert.deepEqual(quality(219),[[270,1402,515],[270,1402,520],[270,1412,488],
        [270,1418,482],[376,1399,492],[376,1399,499],[641,1493,514]]);
    assert.deepEqual(at(305),[[4,1528,510,2]]);
    assert.deepEqual(at(724),[[0,1528,510,0]]);
    assert.deepEqual(at(854),[15,17].flatMap(n=>[529,533,537].map(y=>[n,n===15?1523:1533,y,0])));
    assert.equal(at(420).length,72);
    assert.equal(at(825).length,4);
    assert.equal(at(204).length+at(207).length,13);
    assert.deepEqual(at(715),[[1,1369,482,0],[1,1512,530,2],[1,1566,499,2]]);
    assert.deepEqual(at(845),[[20,1368,495,0],[20,1539,508,0],[20,1551,512,0]]);
    assert.deepEqual(at(784),[[4,1365,490,0]]);
    assert.deepEqual(at(379),[[11,1391,520,0]]);
    assert.deepEqual(at(787),[[11,1362,508,0]]);
    assert.deepEqual(at(898),[[1,1364,501,0],[1,1364,505,0]]);
    assert.deepEqual(cargo,[[637,0,1369,506],[715,6,1644,667]]);
    for(const [id,n] of cargo)assert(world.has(id+'_'+n));
    // Both drawbridge orientations and all the bodies used in the cells,
    // including the prisoners and Mortegro's later appearance.
    for(const id of [...spawns,515,870,950,784,965,637,817,809,754,846,334,382]) {
        const source=flex(shapes,id);
        for(let n=0;n<layout(source).count;n++) {
            if(decodeFrame(source,n).pixels.every(c=>c===255))continue;
            assert(world.has(id+'_'+n),id+'_'+n);
        }
    }
    for(const npc of [152,267,268,273,279,26])assert(faces.has(npc+'_0'));
    for(const [id,frames] of [[784,[0,1,2,3,4,5]],[845,[20,21,22,23]],[379,[11]]]) {
        for(const n of frames) {
            const k=id+'_'+n,f=decodeFrame(flex(shapes,id),n),alpha=alphaPlane(k);
            assert(world.get(k).endsWith('rgb solid'),k);
            for(let y=0;y<8*f.h;y++)for(let x=0;x<8*f.w;x++)
                assert.equal(alpha(x,y),f.pixels[(y>>3)*f.w+(x>>3)]===255?0:255,k);
        }
    }
    assert.equal(new Set(Array.from({length:6},(_,n)=>fingerprint(read('color/784_'+n+'.png')))).size,6);
    console.log('Tolerance dungeon locks, winch, bridge, prisoners, vault and Web of Fate passed');
}
checkTolerance();

function checkWhiteDragon() {
    const areas=[
        ["Northwest ruin",1600,1152,1664,1232,0,[502,530]],
        ["Ruin gate",1664,1152,1744,1200,4,[530]],
        ["Eastern ruins",1744,1152,1808,1200,0,[]],
        ["Deer trail",1664,1200,1744,1248,0,[502]],
        ["Eastern forest",1744,1200,1808,1264,0,[]],
        ["Wolf woods",1808,1152,1872,1216,0,[537]],
        ["Fox coast",1872,1152,1952,1216,0,[811,510]],
        ["Northern bay",1808,1216,1952,1264,0,[]],
        ["Western road",1600,1232,1664,1312,0,[]],
        ["Fallen trees",1664,1248,1744,1312,0,[524]],
        ["Coastal path",1744,1264,1808,1312,0,[]],
        ["Shore below the bay",1808,1264,1952,1312,0,[]],
        ["Western wilderness",1600,1312,1696,1440,1,[]],
        ["North curtain wall",1696,1312,1888,1360,31,[]],
        ["West court",1696,1360,1760,1440,101,[312,532]],
        ["Throne room",1760,1360,1824,1392,99,[514]],
        ["Banquet hall",1824,1360,1888,1392,96,[363]],
        ["Trophy room",1760,1392,1792,1424,53,[885]],
        ["Southeast rooms",1792,1392,1888,1424,112,[]],
        ["Inner gate",1760,1424,1888,1440,80,[]],
        ["Western marsh",1600,1440,1696,1520,4,[529,492]],
        ["South towers and bridge",1696,1440,1888,1472,118,[337,877]],
        ["South shore",1696,1472,1888,1520,1,[]],
        ["East coast",1888,1312,1952,1520,1,[]],
        ["West bedchambers",2432,16,2480,64,53,[]],
        ["Cellar stair",2480,16,2496,64,15,[511]],
        ["East bedchambers",2496,16,2544,64,64,[]],
        ["Torture chamber",2432,64,2480,96,54,[514]],
        ["Lower passage",2480,64,2512,96,40,[]],
        ["Green curtains",2512,64,2544,96,17,[528]],
        ["Three thrones",2432,96,2480,144,24,[]],
        ["Statue gallery",2480,96,2544,144,10,[]]
    ];
    const all=[],links=[],encounters=new Set();
    const place=(...r)=>all.push(r);
    function record([,x,y],id,n,data,p,len,depth) {
        if(depth||id!==275||len!==12||(data[p+4]&15)!==7)return;
        const region=data[p+8];
        links.push([x,y,data[p+9]>>4,(region%12)*256+data[p+10],Math.floor(region/12)*256+data[p+11]]);
    }
    let shapes;
    for(const [name,x,y,u,v,count,expected] of areas) {
        const area=survey(name,x,y,u,v,place,place,count,record);
        assert.deepEqual(area.spawns,new Set(expected),name);
        for(const id of expected)encounters.add(id);
        shapes=area.shapes;
    }
    // The two castle stairs share the survey with a separate east coast link.
    const sorted=a=>a.sort(([x,y,z],[u,v,w])=>x-u||y-v||z-w);
    const at=(id,n)=>sorted(all.filter(r=>r[0]===id&&r[1]===n).map(r=>r.slice(2)));
    assert.deepEqual(sorted(links),[[1766,1361,0,2489,34],[1949,1470,1,1926,1957],
        [2485,33,4,1763,1361]]);
    assert.deepEqual(at(193,10),[[1795,1367,0]]);
    assert.deepEqual(at(193,11),[[1799,1367,0],[1803,1367,0]]);
    assert.deepEqual(at(193,12),[[1807,1367,0]]);
    assert.deepEqual(at(193,13),[[1795,1363,0]]);
    assert.deepEqual(at(193,14),[[1799,1363,0],[1803,1363,0],[1807,1363,0]]);
    assert.deepEqual(at(409,14),[[1761,1412,8],[1761,1419,8],[1825,1370,2]]);
    assert.deepEqual(at(241,0),[[2461,70,0]]);
    assert.deepEqual(at(292,21),[[2451,111,2],[2455,105,1],[2455,117,1]]);
    assert.deepEqual(at(897,15),[[2451,113,2],[2455,107,1],[2455,119,1]]);
    assert.equal(at(785,4).length,77);
    for(const [id,lo,hi,tiles] of [[24,4,7,8],[10,17,29,4]])for(let n=lo;n<=hi;n++) {
        const k=id+'_'+n,src=decodeFrame(flex(shapes,id),n);
        assert(world.get(k).endsWith(' '+tiles),k);
        const png=read(k+'.png'),p=png.indexOf('IDAT',33);
        const ink=inflateSync(png.subarray(p+4,p+4+png.readUInt32BE(p-4)));
        const side=tiles*32;
        for(let y=0;y<side;y++)for(let x=0;x<side;x++) {
            const c=src.pixels[((y>>2)&7)*8+((x>>2)&7)],v=ink[y*(side+1)+x+1];
            if(id===10)assert(c===132?v===132:v>=6&&v<=11,k);
            else if(c!==14)assert(c<=122?v>=118&&v<=122:v>=141&&v<=147,k);
        }
    }
    assert(!world.has('10_16'));
    assert.equal(encounters.size,17);
    for(const id of [...encounters,241,317,880,906]) {
        const src=flex(shapes,id);
        let used=0;
        for(let n=0;n<layout(src).count;n++) {
            const f=decodeFrame(src,n);
            if(f.pixels.every(c=>c===255))continue;
            const k=id+'_'+n;
            assert(world.has(k),k);
            if(id===317) {
                assert(world.get(k).endsWith('rgb ground cycle'),k);
                checkHighlights(shapes,k,4);
            }
            used++;
        }
        if([317,880,906].includes(id))assert.equal(used,id===880?26:28);
    }
    console.log('White Dragon floors, stairs, thrones, 17 encounters and 82 Bane poses passed');
}
checkWhiteDragon();

function checkShaminosCastle() {
    const areas=[
        ["Northwest ridge",1728,848,1824,944,1,[]],
        ["Northern frost line",1824,848,1952,944,0,[449,703]],
        ["Eastern ice",1952,848,2048,944,0,[447]],
        ["West of the castle",1728,944,1792,1040,0,[]],
        ["Western slopes",1728,1040,1792,1120,23,[865,706]],
        ["Northwest guard room",1792,944,1824,992,30,[]],
        ["Well and stairs",1824,944,1856,992,18,[]],
        ["Mess hall",1856,944,1904,992,35,[865,329]],
        ["Armory",1904,944,1952,992,37,[]],
        ["West barracks",1792,992,1840,1040,38,[865]],
        ["Keep entrance",1840,992,1872,1040,135,[865]],
        ["Upper chambers",1872,992,1904,1040,114,[865]],
        ["East barracks",1904,992,1952,1040,27,[494]],
        ["Chapel",1792,1040,1856,1088,72,[]],
        ["Library and stores",1856,1040,1904,1088,44,[]],
        ["Inner gate",1904,1040,1952,1088,25,[]],
        ["Southern passage",1792,1088,1888,1120,1,[706]],
        ["Outer gate",1888,1088,1952,1120,8,[970]],
        ["Glacier",1952,944,2048,1040,0,[]],
        ["Cliff and shore",1952,1040,2048,1120,5,[]],
        ["Western treeline",1728,1120,1840,1184,0,[530,537]],
        ["Southern woods",1840,1120,1952,1184,0,[811,510]],
        ["Southeastern promontory",1952,1120,2048,1184,12,[491]],
        ["Upper tunnel",2960,64,2992,128,0,[]],
        ["Well landing",2992,64,3024,128,9,[706]],
        ["Cyclops chamber",3024,64,3056,128,41,[501]],
        ["Western bend",2960,128,2992,176,0,[530]],
        ["Cross passage",2992,128,3024,176,8,[]],
        ["Eastern tunnel",3024,128,3056,176,20,[]],
        ["Bear passage",2960,176,2992,240,1,[302]],
        ["Southern loop",2992,176,3024,240,0,[]],
        ["Southern stairs",3024,176,3056,240,11,[]]
    ];
    const all=[],links=[],triggers=[],spawns=new Set();
    const place=(...r)=>all.push(r);
    function record([,x,y],id,n,data,p,len,depth) {
        if(depth||id!==275||len!==12)return;
        const type=data[p+4]&15,region=data[p+8],z=data[p+9]>>4;
        if(type===7)links.push([x,y,z,(region%12)*256+data[p+10],Math.floor(region/12)*256+data[p+11]]);
        if(type===5)triggers.push([data.readUInt16LE(p+10),data[p+7],x,y]);
    }
    let shapes;
    for(const [name,x,y,u,v,count,expected] of areas) {
        const area=survey(name,x,y,u,v,place,place,count,record);
        assert.deepEqual(area.spawns,new Set(expected),name);
        for(const id of expected)spawns.add(id);
        shapes=area.shapes;
    }
    const sorted=a=>a.sort(([x,y,z],[u,v,w])=>x-u||y-v||z-w);
    const at=(id,n)=>sorted(all.filter(r=>r[0]===id&&r[1]===n).map(r=>r.slice(2)));
    assert.deepEqual(sorted(links),[[1841,961,0,3015,81],[1846,1111,0,3037,231],
        [3016,86,3,1840,965],[3030,232,5,1844,1111]]);
    const calls=fn=>sorted(triggers.filter(r=>r[0]===fn).map(r=>r.slice(1)));
    assert.deepEqual(calls(0x6f7),[[0,1927,1106]]);
    assert.deepEqual(calls(0x6fc),[[0,1882,1063],[1,1927,1057],[2,1895,967],[4,1846,967]]);
    assert.deepEqual(at(414,21),[[1886,1011,6]]);
    assert.deepEqual(at(892,4),[[3030,126,0]]);
    assert.deepEqual(at(955,4),[[1889,1006,6]]);
    assert.deepEqual(at(222,3),[[1927,1098,9]]);
    assert.deepEqual(at(222,5),[[1942,1098,9]]);
    assert.deepEqual(at(950,0),[[1906,1068,0],[1917,1091,0]]);
    assert.deepEqual(at(272,0),[[1913,1071,0],[1929,1096,0]]);
    assert.deepEqual(at(301,6),[[1863,1040,0],[1867,1040,0]]);
    assert.deepEqual(at(301,7),[[1875,1040,0]]);
    assert.deepEqual(at(301,15),[[1871,1040,0]]);
    assert.deepEqual(at(787,0),[1922,1924,1926,1927,1930].map(x=>[x,962,0]));
    assert.deepEqual(at(787,1),[1923,1925,1928,1929,1931].map(x=>[x,962,0]));
    assert.equal(at(522,0).length,26);
    assert.equal(at(687,2).length,27);
    assert.equal(at(292,27).length,30);
    assert.equal(spawns.size,15);
    for(const id of [...spawns,482,301]) {
        const source=flex(shapes,id);
        let used=0;
        for(let n=0;n<layout(source).count;n++) {
            const f=decodeFrame(source,n);
            if(f.pixels.every(c=>c===255))continue;
            const k=id+'_'+n;
            assert(world.has(k),k);
            if(id!==482&&id!==301)continue;
            used++;
            assert(world.get(k).endsWith('rgb spirit'),k);
            const alpha=alphaPlane(k);
            let painted=0;
            for(let y=0;y<f.h*8;y+=2)for(let x=0;x<f.w*8;x+=2) {
                const coverage=alpha(x,y)+alpha(x+1,y)+alpha(x,y+1)+alpha(x+1,y+1);
                assert(coverage<4*255,k+' opaque sample');
                if(coverage)painted++;
            }
            assert(painted>0,k);
        }
        if(id===482||id===301)assert.equal(used,id===482?22:16);
    }
    assert(faces.has('286_0'));
    const chart=decodeFrame(flex(readFileSync(join(game,'STATIC','SPRITES.VGA')),60),0,320);
    assert.deepEqual([chart.w,chart.h],[311,191]);
    assert(effects.get('60_0').endsWith('rgb solid'));
    const alpha=alphaPlane('sprite60_0');
    for(const [i,c] of chart.pixels.entries())
        assert.equal(alpha((i%chart.w)*8+4,Math.floor(i/chart.w)*8+4),c===255?0:255);
    console.log("Shamino's Castle, chart, guards, stairs, 15 encounters, Beatrix and blue barrier passed");
}
checkShaminosCastle();

function checkFurnace() {
    const areas=[
        ["Northwest woods",1152,2320,1376,2416,34,[811]],
        ["Northern doorway",1376,2320,1536,2416,19,[]],
        ["North shore",1536,2320,1744,2416,0,[]],
        ["Viper pedestal",1744,2320,1824,2416,4,[882]],
        ["Northern stairs",1824,2320,1952,2416,3,[]],
        ["Northeast coast",1952,2320,2080,2416,0,[]],
        ["Western caves",1152,2416,1280,2544,6,[533]],
        ["Western farm",1280,2416,1376,2544,159,[500,970,533]],
        ["Troll approach",1376,2416,1456,2544,6,[]],
        ["Hall of Zhelkas",1456,2416,1504,2544,51,[]],
        ["First bridge",1504,2416,1568,2544,36,[]],
        ["Smithy",1568,2416,1680,2544,136,[883]],
        ["Western cells",1680,2416,1760,2544,169,[501]],
        ["Central chamber",1760,2416,1824,2544,39,[]],
        ["Serpent hall",1824,2416,1936,2544,165,[530]],
        ["Eastern headland",1936,2416,2080,2544,0,[]],
        ["Western tunnels",1152,2544,1280,2656,26,[533]],
        ["Key bearer",1280,2544,1376,2656,75,[533]],
        ["Western lava",1376,2544,1456,2656,35,[861,533]],
        ["Lava islands",1456,2544,1568,2656,128,[]],
        ["Raised crossings",1568,2544,1648,2656,96,[]],
        ["Gargoyle quarter",1648,2544,1712,2656,128,[883]],
        ["Fountain and stair",1712,2544,1792,2656,121,[536]],
        ["Eastern lava",1792,2544,1888,2656,46,[530,861]],
        ["Eastern passage",1888,2544,1952,2656,3,[530]],
        ["Eastern stairs",1952,2544,2080,2656,1,[]],
        ["West shore",1152,2656,1280,2752,6,[]],
        ["Southern troll caves",1280,2656,1408,2752,78,[533]],
        ["Cavern bends",1408,2656,1536,2752,40,[533]],
        ["Thieves",1536,2656,1616,2752,58,[514]],
        ["South of the city",1616,2656,1728,2752,20,[883]],
        ["South shore",1728,2656,1792,2752,12,[]],
        ["Automaton hall",1792,2656,1888,2752,133,[]],
        ["Twin portcullises",1888,2656,1936,2752,18,[528]],
        ["Mushroom cavern",1936,2656,2080,2752,176,[529]],
        ["Southwest bay",1152,2752,1456,2864,1,[]],
        ["Southern inlet",1456,2752,1696,2864,0,[]],
        ["Southern waters",1696,2752,1888,2864,0,[]],
        ["Eastern beach",1888,2752,1936,2864,0,[]],
        ["Mushroom altar",1936,2752,2032,2864,115,[]],
        ["Southeastern rocks",2032,2752,2080,2864,17,[]],
        ["Northern landing",2176,2128,2288,2224,7,[523]],
        ["Highway stairs",2832,1552,2944,1600,5,[]],
        ["Highway lava chamber",2832,1600,2944,1680,41,[]],
        ["Gallery stair",2832,1808,2960,1856,17,[]],
        ["Coffin gallery",2832,1856,2960,1936,30,[]],
        ["Western test room",0,1568,80,1680,32,[]],
        ["Moongate",80,1568,128,1680,14,[]],
        ["Hammer room",128,1568,192,1680,32,[]],
        ["Upper stair landing",2560,80,2624,128,35,[]],
        ["Lower stair landing",2592,144,2656,176,15,[511]],
        ["Western stair landing",64,1808,128,1856,39,[533]],
        ["Eastern stair landing",800,2384,864,2432,29,[]]
    ];
    const all=[],links=[],watch=[],spawns=new Set();
    const placed=(...r)=>all.push(r);
    function record([,x,y],id,n,data,p,len,depth) {
        if(depth||id!==275||len!==12)return;
        const type=data[p+4]&15,region=data[p+8];
        if(type===7)links.push([x,y,data[p+9]>>4,(region%12)*256+data[p+10],
            Math.floor(region/12)*256+data[p+11]]);
        if(type===5&&data.readUInt16LE(p+10)===0x6ff)watch.push([x,y,data[p+7]]);
    }
    let shapes;
    for(const [name,x,y,u,v,count,expected] of areas) {
        const area=survey(name,x,y,u,v,placed,placed,count,record);
        assert.deepEqual(area.spawns,new Set(expected),name);
        for(const id of area.spawns)spawns.add(id);
        shapes=area.shapes;
    }
    const sorted=a=>a.sort(([x,y,z],[u,v,w])=>x-u||y-v||z-w);
    const at=(id,n)=>sorted(all.filter(r=>r[0]===id&&r[1]===n).map(r=>r.slice(2)));
    // Preserve the marker with a zero destination beside the lower stair.
    assert.deepEqual(sorted(links),[
        [87,1831,1,1315,2454],
        [1325,2455,1,102,1826],
        [1494,2391,0,2221,2167],
        [1724,2578,0,2619,166],
        [1909,2434,0,2885,1575],
        [1910,2407,0,2583,98],
        [1997,2597,1,834,2407],
        [2218,2167,1,1490,2391],
        [2579,98,3,1905,2407],
        [2589,98,0,2896,1818],
        [2612,167,5,0,0],
        [2613,167,4,1720,2578],
        [2883,1591,7,1906,2437],
        [2891,1818,4,2585,98]
    ]);
    assert.deepEqual(sorted(watch),[1820,1830,1867,1876,1885].map((x,i)=>[x,2669,65+i]));
    assert.deepEqual(at(950,0),[[1890,2674,0]]);
    assert.deepEqual(at(271,1),[[1888,2678,0],[1888,2684,0]]);
    assert.deepEqual(at(508,0),[[156,1645,0]]);
    assert.deepEqual(at(864,1),[[105,1603,0]]);
    assert.deepEqual(at(892,5),[[1191,2537,0],[1316,2473,0],[1323,2467,0]]);
    assert.equal(at(243,4).filter(([x])=>x>=2832).length,14);
    // Three paired arches cross the main river. The Highway has an
    // extended deck at lift four, with separate ramps at each end.
    const bridges=all.filter(([id])=>id===212);
    assert.equal(bridges.length,58);
    for(const [left,y] of [[1367,2627],[1511,2469],[1607,2613]]) {
        for(const row of [y,y+5])for(const [i,n] of [0,2,4,5,3,1].entries()) {
            const lift=[0,0,1,1,4,4][n];
            assert(at(212,n).some(([x,v,z])=>x===left+4*i&&v===row&&z===lift));
        }
    }
    assert.equal(bridges.filter(([,,x,,z])=>x>=2832&&z===4).length,14);
    assert.equal(spawns.size,15);
    // Test of Purity actors 171-175 and 178-180 keep their existing
    // shared bodies. Iolo's double also has a Dream Realm override.
    const trialBodies=[469,652,888,766,304,465,487,488];
    for(const id of [...spawns,...trialBodies,480,508,864,177,184,212,463,671,960,993]) {
        const shape=flex(shapes,id),frames=new Set();
        for(let n=0;n<layout(shape).count;n++) {
            const f=decodeFrame(shape,n);
            if(f.pixels.every(c=>c===255))continue;
            const k=id+'_'+n;
            assert(world.has(k),k);
            if(id!==508&&id!==864&&!(id===212&&n<6))continue;
            assert(world.get(k).endsWith('rgb solid'),k);
            const alpha=alphaPlane(k);
            for(const [i,c] of f.pixels.entries())
                assert.equal(alpha((i%f.w)*8+4,Math.floor(i/f.w)*8+4),c===255?0:255,k);
            frames.add(fingerprint(read('color/'+k+'.png')));
        }
        if(id===508||id===864)assert.equal(frames.size,id===508?5:6);
    }
    assert(faces.has('170_0'));
    assert(world.get('892_5').endsWith('rgb spirit'));
    for(const k of ['480_0','158_6','353_3','765_3','774_12','271_1'])
        assert(world.get(k).endsWith('rgb solid'),k);
    const poses=rows('npcs.txt');
    for(const [npc,id] of furnaceResidents) {
        const count=poses.filter(row=>row.startsWith(npc+' '+id+' ')).length;
        assert.equal(count,npc===170?26:npc===259?20:28);
    }
    console.log('Furnace bridges, stairs, guards, hammer, portal and 15 encounters passed');
}
checkFurnace();

function checkNorthernForest() {
    const areas=[
        ["Northwest ridge",1520,1008,1648,1088,1,[]],
        ["Northern caverns",1648,1008,1728,1088,7,[661]],
        ["Northeast chambers",1728,1008,1792,1088,21,[865]],
        ["Mountain path",1520,1088,1568,1152,5,[]],
        ["Draygan's camp",1568,1088,1632,1152,80,[]],
        ["East gate",1632,1088,1728,1152,1,[]],
        ["Scorpion den",1728,1088,1792,1152,2,[706]],
        ["Timber trail",1520,1152,1616,1216,0,[716]],
        ["Deer clearing",1616,1152,1696,1216,0,[502,530]],
        ["Serpent Gate",1696,1152,1792,1216,4,[530]],
        ["Western foothills",1104,1216,1280,1264,0,[329]],
        ["North of the spring",1280,1216,1392,1264,0,[]],
        ["Wolf trail",1392,1216,1536,1264,0,[524,537]],
        ["Fox clearing",1536,1216,1648,1264,0,[510]],
        ["Eastern ruins",1648,1216,1696,1264,0,[]],
        ["West woods",1104,1264,1200,1376,1,[502,524]],
        ["Trapper lodge",1200,1264,1248,1312,118,[502,917,329]],
        ["Hollow trees",1200,1312,1248,1376,1,[]],
        ["Reaper woods",1248,1264,1312,1376,1,[334,524]],
        ["Cattail spring",1312,1264,1360,1344,4,[811,502,329]],
        ["Double doors",1312,1344,1360,1376,18,[510]],
        ["Boar trail",1360,1264,1408,1376,1,[329]],
        ["Naga clearing",1408,1264,1488,1328,1,[846]],
        ["Spider ruins",1408,1328,1488,1376,49,[865,302]],
        ["Southern trail",1488,1264,1584,1376,0,[329]],
        ["Marsh edge",1584,1264,1696,1376,0,[]],
        ["West bay",560,1600,640,1728,0,[524,716]],
        ["Rabbit trail",640,1600,688,1728,0,[811,502]],
        ["Silverleaf grove",688,1600,736,1648,0,[]],
        ["Morghrim's cottage",688,1648,736,1696,33,[]],
        ["Bear trail",688,1696,736,1728,0,[302]],
        ["East beach",736,1600,816,1728,0,[510]],
        ["Lower stair",2160,80,2224,144,5,[]]
    ];
    const objects=[],contents=[],stairs=[],spawns=new Set();
    const placed=(...r)=>objects.push(r);
    function record([,x,y],id,n,data,p,len,depth) {
        if(depth) {
            assert(world.has(id+'_'+n),'Forest container at '+x+','+y+' missing '+id+'.'+n);
            contents.push([id,n,x,y]);
        } else if(id===275&&len===12&&(data[p+4]&15)===7) {
            const region=data[p+8];
            stairs.push([x,y,data[p+9]>>4,(region%12)*256+data[p+10],
                Math.floor(region/12)*256+data[p+11]]);
        }
    }
    let shapes;
    for(const [name,x,y,u,v,count,expected] of areas) {
        const area=survey(name,x,y,u,v,placed,placed,count,record);
        assert.deepEqual(area.spawns,new Set(expected),name);
        for(const id of area.spawns)spawns.add(id);
        shapes=area.shapes;
    }
    const at=(id,n)=>objects.filter(o=>o[0]===id&&o[1]===n).map(o=>o.slice(2));
    assert.equal(spawns.size,15);
    assert.equal(contents.length,46);
    assert.deepEqual(stairs,[[1655,1083,0,2184,104],[2184,99,5,1656,1079]]);
    assert.deepEqual(at(240,6),[[1656,1083,0]]);
    for(let i=0;i<4;i++)assert.deepEqual(at(426+i,0),[[1207,1305-i,0],[2185,103-i,0]]);
    assert.deepEqual(at(430,0),[[1207,1301,0],[1207,1300,0],[2185,99,0]]);
    assert.deepEqual(at(470,0),[[1604,1098,0],[714,1685,0]]);
    assert.deepEqual(at(651,0),[[1587,1112,0],[1468,1355,0]]);
    assert.deepEqual(at(522,0),[[1586,1094,0]]);
    assert.deepEqual(at(522,2),[[1222,1294,6]]);
    assert.deepEqual(at(641,9),[[1230,1302,3]]);
    assert.deepEqual(at(932,0),[[702,1662,5]]);
    for(let i=0;i<4;i++)assert.deepEqual(at(160,i),[[1711+4*(i&1),1174+4*(i>>1),0]]);
    for(const [id,n,x,y] of [[722,31,1578,1112],[227,4,1222,1294],[842,3,1375,1336],
        [608,0,1432,1289],[937,1,693,1661]]) {
        assert(contents.some(([a,b,c,d])=>id===a&&n===b&&x===c&&y===d));
    }

    for(const id of [...spawns,297,306,309,313,315,323,673,674,683,693,874,932]) {
        const shape=flex(shapes,id);
        for(let n=0;n<layout(shape).count;n++) {
            const f=decodeFrame(shape,n);
            if(f.pixels.every(c=>c===255))continue;
            const key=id+'_'+n;
            assert(world.has(key),key);
            if(id===874) {
                const common=decodeCompanion(read('color/'+key+'.png'),key);
                const personal=decodeCompanion(read('color/npc269_'+key+'.png'),key);
                assert.equal(components(common).length,1,key);
                for(let y=0;y<common.h;y++)for(let x=0;x<common.w;x++)
                    assert.equal(common.pixel(x,y)&255,personal.pixel(x,y)&255,key);
            }
            if(id===673&&n>=9)assert(world.get(key).endsWith('cycle'),key);
            if(id===674||id===932)assert(world.get(key).endsWith('rgb solid'),key);
            if(id===693||id===323||id===309||id===315||id===313||id===673&&n<=5) {
                const alpha=alphaPlane(key);
                for(const [i,c] of f.pixels.entries())
                    assert.equal(alpha(i%f.w*8+4,Math.floor(i/f.w)*8+4),c===255?0:255,key);
            }
        }
    }
    const poses=rows('npcs.txt');
    for(const [npc,id] of forestResidents) {
        const count=poses.filter(row=>row.startsWith(npc+' '+id+' ')).length;
        assert.equal(count,npc===155?22:npc===159?32:npc===269||npc===276?16:28);
    }
    assert.equal(poses.filter(row=>row.startsWith('275 917 ')).length,26);
    console.log('Great Northern Forest residents, silverleaf, stairs, hollow trees and 15 encounters passed');
}
checkNorthernForest();

function checkWesternForest() {
    const areas=[
        ["Outer strait",416,1136,480,1248,58,[]],
        ["Northern shore",480,1136,592,1216,0,[]],
        ["Northern camp",592,1136,688,1232,29,[]],
        ["Northern huts",688,1136,800,1232,15,[]],
        ["Mountain ridge",800,1136,912,1216,0,[]],
        ["Western inlet",416,1248,480,1392,0,[]],
        ["Gem cave",480,1216,592,1280,59,[691]],
        ["West trail",592,1232,688,1296,2,[]],
        ["Pine ridge",688,1232,800,1280,2,[]],
        ["Ghost cave",800,1216,864,1280,88,[853]],
        ["Eastern crags",864,1216,912,1280,3,[]],
        ["Standing stones",480,1280,592,1392,8,[]],
        ["West forest",592,1296,688,1392,39,[523]],
        ["North well",688,1280,752,1360,130,[]],
        ["Eastern huts",752,1280,800,1360,28,[]],
        ["Eastern trail",800,1280,864,1360,0,[449]],
        ["Fitch's passage",864,1280,912,1360,6,[449]],
        ["Southern inlet",416,1392,480,1536,0,[]],
        ["West headland",480,1392,592,1456,0,[502,691]],
        ["West fire ring",592,1392,688,1456,12,[511]],
        ["Camp center",688,1360,752,1408,57,[]],
        ["Outer stockade",752,1360,816,1408,34,[]],
        ["Eastern stair",816,1360,912,1440,33,[865]],
        ["Mushroom woods",480,1456,592,1536,39,[523]],
        ["Southern woods",592,1456,688,1536,1,[]],
        ["Hall",688,1408,768,1488,111,[]],
        ["East woods",768,1408,816,1488,3,[]],
        ["Eastern coast",816,1440,912,1536,57,[665]],
        ["Statue ruins",688,1488,816,1536,23,[661]],
        ["Southwest shore",480,1536,592,1600,7,[537,524]],
        ["South clearing",592,1536,672,1600,0,[493]],
        ["Hillside stair",672,1536,736,1600,18,[661]],
        ["Southern cliffs",736,1536,816,1600,0,[]],
        ["Southeast beach",816,1536,912,1600,0,[]],
        ["Mountain landing",608,1088,688,1136,5,[]],
        ["Hollow tree crossing",560,1792,640,1872,8,[537,811,502]],
        ["Upper landing",432,1664,480,1712,6,[]],
        ["Lower tree landing",496,2016,544,2048,6,[]]
    ];
    const objects=[],contents=[],stairs=[],spawns=new Set();
    const placed=(...r)=>objects.push(r);
    function record([,x,y],id,n,data,p,len,depth) {
        if(depth) {
            assert(world.has(id+'_'+n),'Western Forest container at '+x+','+y+' missing '+id+'.'+n);
            contents.push([id,n,x,y]);
        } else if(id===275&&len===12&&(data[p+4]&15)===7) {
            const region=data[p+8];
            stairs.push([x,y,data[p+9]>>4,(region%12)*256+data[p+10],
                Math.floor(region/12)*256+data[p+11]]);
        }
    }
    let shapes;
    for(const [name,x,y,u,v,count,expected] of areas) {
        const area=survey(name,x,y,u,v,placed,placed,count,record);
        assert.deepEqual(area.spawns,new Set(expected),name);
        for(const id of area.spawns)spawns.add(id);
        shapes=area.shapes;
    }
    assert.equal(spawns.size,13);
    assert.equal(contents.length,109);
    assert.deepEqual(stairs.sort(([x],[u])=>x-u),[
        [452,1687,5,678,1592],[523,2038,5,603,1830],[600,1831,0,517,2038],
        [645,1112,5,838,1399],[682,1592,0,457,1687],[843,1399,0,650,1111]
    ]);
    const at=(id,n)=>objects.filter(o=>o[0]===id&&(n===undefined||o[1]===n)).map(o=>o.slice(2));
    assert.equal(at(825).length,15);
    for(let i=0;i<8;i++)assert.equal(at(775,i).length,1);
    assert.deepEqual(at(248,0),[[450,1174,2]]);
    assert.deepEqual(at(248,7),[[450,1194,2]]);
    assert.deepEqual(at(650,1),[[569,1240,2]]);
    for(const n of [0,1])assert(world.get('650_'+n).endsWith('rgb solid'));
    assert.deepEqual(at(634,0),[[540,1321,0],[539,1335,0],[826,1399,0]]);
    assert.deepEqual(at(634,1),[[552,1328,0],[831,1402,0]]);
    assert.deepEqual(at(634,2),[[535,1327,0],[548,1320,0],[549,1334,0]]);
    assert.equal(at(286).length,20);
    assert.deepEqual(at(690),[[697,1354,0],[692,1350,0],[735,1436,0]]);
    assert.equal(objects.filter(([id,n])=>repaintWesternForest(id,n)).length,61);
    assert.equal(at(467).length,19);
    assert.equal(at(960).length,5);
    assert.equal(at(993).length,25);
    assert.equal(at(481,0).length,5);
    assert.deepEqual(at(854,9),[[783,1499,2]]);
    for(const [id,n,x,y] of [[227,4,837,1245],[715,4,669,1325],[641,14,723,1426],
        [715,3,823,1498],[608,0,701,1515],[760,2,714,1563]]) {
        assert(contents.some(([a,b,c,d])=>a===id&&b===n&&c===x&&d===y));
    }

    let painted=0,cycling=0;
    for(const id of [...spawns,181,185,310,325,331,634,967,1006,960,993,286,690,467,775,825]) {
        const shape=flex(shapes,id);
        for(let n=0;n<layout(shape).count;n++) {
            const f=decodeFrame(shape,n);
            if(f.pixels.every(c=>c===255))continue;
            const key=id+'_'+n;
            assert(world.has(key),key);
            if(!repaintWesternForest(id,n))continue;
            ++painted;
            const live=f.pixels.some(c=>c>=224&&c!==255);
            const high=f.pixels.some(c=>c>=240&&c!==255);
            const mode=high?' cycle-all':live?' cycle':'';
            assert(world.get(key).endsWith('rgb solid'+mode),key);
            if(live)++cycling;
            if(id===181||id===185||id===310||id===325)continue; // Procedural leaf and twig edges.
            const alpha=alphaPlane(key);
            for(const [i,c] of f.pixels.entries())
                assert.equal(alpha(i%f.w*8+4,Math.floor(i/f.w)*8+4),c===255?0:255,key);
            if(id!==960&&id!==993)continue;
            // A rotating spot must never bleed into a neighbouring cap cell.
            const png=read(key+'.png'),p=png.indexOf('IDAT',33);
            const data=inflateSync(png.subarray(p+4,p+4+png.readUInt32BE(p-4)));
            for(let y=0;y<f.h*8;y++)for(let x=0;x<f.w*8;x++) {
                const src=f.pixels[(y>>3)*f.w+(x>>3)],out=data[y*(8*f.w+1)+1+x];
                if(src>=224)assert.equal(out,src,key);
                else assert(out<224,key);
            }
        }
    }
    assert.equal(painted,69);
    assert.equal(cycling,16);
    console.log('Western Forest trees, masonry, live mushrooms, six stairs and 13 encounters passed');
}
checkWesternForest();

function checkIceDragonCaves() {
    const areas=[
        ["Western pack ice",512,0,672,112,0,[298,832]],
        ["Northwest floes",672,0,800,112,0,[832,754]],
        ["Northern strait",800,0,960,112,0,[832]],
        ["Northeast shelf",960,0,1072,112,0,[]],
        ["Far north sea",1072,0,1152,112,0,[298]],
        ["Frost serpent shore",512,112,672,176,0,[]],
        ["Penguin beach",672,112,768,176,3,[754,298]],
        ["Northern ridge",768,112,832,176,5,[754]],
        ["High landing",832,112,912,176,4,[298]],
        ["Eastern landing",912,112,992,176,0,[]],
        ["Eastern headland",992,112,1088,176,0,[449,832,298]],
        ["Outer floes",1088,112,1152,176,0,[]],
        ["Western sound",512,176,672,240,0,[]],
        ["Ice cave mouth",672,176,720,240,0,[]],
        ["Hatchling cavern",720,176,768,240,63,[798,877]],
        ["West passage",768,176,848,240,1,[]],
        ["Corpser shelf",848,176,912,240,2,[703]],
        ["Trapped path",912,176,976,240,8,[703,449]],
        ["Ice door",976,176,1072,240,0,[298]],
        ["Eastern sound",1072,176,1152,240,0,[]],
        ["Southern inlet",512,240,672,304,0,[]],
        ["West ice ridge",672,240,704,304,0,[298,754]],
        ["Dragon cavern",704,240,768,304,24,[877]],
        ["Lower passage",768,240,848,304,3,[447]],
        ["Eastern remains",848,240,912,304,2,[449]],
        ["Southern landing",912,240,992,304,7,[363]],
        ["Snowfield",992,240,1088,304,2,[298]],
        ["East sea",1088,240,1152,304,0,[]],
        ["Southwest ice",512,304,672,368,0,[298]],
        ["Boulders",672,304,768,368,0,[298]],
        ["South bank",768,304,880,368,9,[703,298]],
        ["Southern cave mouth",880,304,992,368,1,[]],
        ["Leopard trail",992,304,1088,368,0,[703,754]],
        ["Ice shelf",1088,304,1152,368,0,[]],
        ["Western floes",512,368,672,432,0,[]],
        ["Southern sea",672,368,832,432,0,[832]],
        ["Southern floes",832,368,992,432,0,[]],
        ["Southeast shore",992,368,1152,432,0,[832,298]]
    ];
    const objects=[],contents=[],travel=[],dragons=[],spawns=new Set();
    const placed=(...r)=>objects.push(r);
    function record([,x,y],id,n,data,p,len,depth) {
        if(depth) {
            assert(world.has(id+'_'+n),'Ice cave container at '+x+','+y+' missing '+id+'.'+n);
            contents.push([id,n,x,y]);
        } else if(id===275&&len===12) {
            const type=data[p+4]&15;
            if(type===1) {
                const shape=data.readUInt16LE(p+10)&1023;
                if(shape===798||shape===877)dragons.push([shape,x,y]);
            } else if(type===7) {
                const region=data[p+8];
                assert.equal(data[p+7],255);
                travel.push([x,y,data[p+9]>>4,(region%12)*256+data[p+10],
                    Math.floor(region/12)*256+data[p+11]]);
            }
        }
    }
    let shapes;
    for(const [name,x,y,u,v,count,expected] of areas) {
        const area=survey(name,x,y,u,v,placed,placed,count,record);
        assert.deepEqual(area.spawns,new Set(expected),name);
        for(const id of area.spawns)spawns.add(id);
        shapes=area.shapes;
    }
    assert.equal(spawns.size,9);
    assert.deepEqual(dragons,[[798,732,187],[798,754,187],[798,726,205],
        [877,743,236],[877,743,230],[877,747,247],[877,755,256]]);
    assert.deepEqual(travel,[
        [838,165,0,939,198],[969,168,4,933,198],[995,230,0,995,294],
        [797,262,0,861,294],[940,262,0,801,230],[930,294,0,850,198]
    ]);
    const at=(id,n)=>objects.filter(o=>o[0]===id&&(n===undefined||o[1]===n)).map(o=>o.slice(2));
    assert.deepEqual(at(892,7),[[874,262,0]]);
    assert.deepEqual(at(810,0),[[725,207,0]]);
    assert.deepEqual(at(522,1),[[727,186,0],[727,194,0]]);
    assert.deepEqual(at(551),[[731,187,0]]);
    assert.deepEqual(at(552),[[761,198,0]]);
    assert.deepEqual(at(637),[[756,196,0]]);
    for(const [id,count] of [[200,10],[507,13],[644,19],[645,4],[646,5],[800,6],[912,5]])
        assert.equal(at(id).length,count);
    assert.equal(contents.length,50);
    assert.equal(contents.filter(([id,n,x,y])=>id===650&&n===1&&x===727&&y===194).length,3);
    for(const [id,n,x,y] of [[552,0,1019,262],[637,0,759,285],[558,31,783,318]])
        assert(contents.some(([a,b,c,d])=>a===id&&b===n&&c===x&&d===y));

    const poses=[0,1,2,3,4,5,6,13,16,17,18,19,20,21,22,29];
    for(const id of spawns) {
        const shape=flex(shapes,id),frames=[];
        for(let n=0;n<layout(shape).count;n++) {
            const f=decodeFrame(shape,n);
            if(f.pixels.every(c=>c===255))continue;
            const key=id+'_'+n;
            assert(world.has(key),key);
            frames.push(n);
            if(id!==798)continue;
            assert(world.get(key).endsWith('1 2 rgb'),key);
            const {pixel}=decodeCompanion(read('color/'+key+'.png'),key);
            const eye=f.pixels.indexOf(n>=16||n===13?24:21,n<13?2*f.w:0);
            assert(eye>=0,key);
            let amber=0;
            for(let y=0;y<8;y++)for(let x=0;x<8;x++) {
                const c=pixel(eye%f.w*8+x,Math.floor(eye/f.w)*8+y);
                if((c&255)===255&&(c>>>24)>170&&(c>>8&255)<100)amber++;
            }
            assert(amber>0,key+' lost the moving eye');
        }
        if(id===798||id===877)assert.deepEqual(frames,poses);
    }
    assert(world.get('892_7').endsWith('rgb spirit'));
    for(const id of [9,11,16,25,31,32,33])for(let n=0;n<32;n++)
        assert(world.get(id+'_'+n).endsWith(' 8 1 tint'),id+' snow '+n);
    // All originally visible cells must survive. A repaired cell must
    // abut the old rim. Cave openings and cutaways keep their masks.
    const slopes=new Map();
    for(const id of [168,236,316,197,931]) {
        const shape=flex(shapes,id);
        for(let n=0;n<layout(shape).count;n++) {
            if(id===316&&(n<5||n>8)||id===197&&n!==3&&n!==4||id===931&&n!==1)continue;
            const key=id+'_'+n,f=decodeFrame(shape,n);
            if(f.pixels.every(c=>c===255))continue;
            const alpha=alphaPlane(key),slope=id===168||id===236;
            const unused=id===168?[15,21,22]:[8,12];
            const surface=slope&&!unused.includes(n)?'glacier':'ground';
            assert(world.get(key).endsWith('rgb '+surface),key);
            for(const [i,c] of f.pixels.entries()) {
                const x=i%f.w,y=Math.floor(i/f.w),a=alpha(x*8+4,y*8+4);
                if(c!==255||!slope)assert.equal(a,c===255?0:255,key);
                else if(a)assert((x&&f.pixels[i-1]!==255)||(x+1<f.w&&f.pixels[i+1]!==255)||
                    (y&&f.pixels[i-f.w]!==255)||(y+1<f.h&&f.pixels[i+f.w]!==255),key+' detached ice');
            }
            if(slope)slopes.set(key,{...f,alpha});
        }
    }
    // Project both diagonal joins behind the dragon family. The upper
    // slope meets a fixed summit five lifts above the terrain.
    slopes.set('448_8',{...decodeFrame(flex(shapes,448),8),alpha:alphaPlane('448_8')});
    const panels=[
        ['236_2',719,147,0],['236_7',719,151,0],['448_8',727,151,5],
        ['236_1',715,159,0],['168_14',719,159,0]
    ].map(([key,x,y,z])=>{
        const f=slopes.get(key);
        return {...f,x:x*8+7-f.left-4*z,y:y*8+7-f.above-4*z};
    });
    const contains=(p,x,y)=>x>=p.x&&x<p.x+p.w&&y>=p.y&&y<p.y+p.h;
    const ice=(x,y)=>panels.some(p=>contains(p,x,y)&&p.pixels[(y-p.y)*p.w+x-p.x]!==255);
    let holes=0;
    for(let y=145*8;y<170*8;y++)for(let x=685*8+1;x<725*8-1;x++) {
        if(ice(x,y)||!ice(x-1,y)||!ice(x+1,y))continue;
        holes++;
        for(let j=0;j<8;j++)for(let i=0;i<8;i++)
            assert(panels.some(p=>contains(p,x,y)&&p.alpha((x-p.x)*8+i,(y-p.y)*8+j)),
                'Open diagonal ice joint at '+x+','+y);
    }
    assert.equal(holes,26);
    const glaciers=[...world].filter(([,row])=>row.endsWith('rgb glacier'));
    assert.equal(glaciers.length,139);
    for(const [key] of glaciers)assert([168,235,236,237,436,437,444,448,466,477].includes(+key.split('_')[0]),key);
    let scenery=0;
    for(const id of [234,235,279,331,390,437,444,448,466,531,694,924,925,928]) {
        const shape=flex(shapes,id);
        for(let n=0;n<layout(shape).count;n++) {
            if(!repaintIceCaves(id,n))continue;
            ++scenery;
            const key=id+'_'+n,alpha=alphaPlane(key),f=decodeFrame(shape,n);
            const mode=id===234?'ground cycle':[235,437,444,448,466].includes(id)?'glacier':'solid';
            assert(world.get(key).endsWith('rgb '+mode),key);
            for(const [i,c] of f.pixels.entries())
                assert.equal(alpha(i%f.w*8+4,Math.floor(i/f.w)*8+4),c===255?0:255,key);
            if(id===234)checkHighlights(shapes,key,7);
        }
    }
    assert.equal(scenery,99);
    console.log('Ice Dragon Caves hatchlings, adult poses, ice edges, nine encounters and six routes passed');
}
checkIceDragonCaves();

function checkWaterfallsAndRuins() {
    const fixed=[],panels=[];
    function onFixed(id,n,x,y,z) {
        if(id===941||id===899&&n===9||id===904&&n===12||id===441&&n===17||
           id===774&&n===17||id===198&&n===5)fixed.push([id,n,x,y,z]);
    }
    function onMovable(id,n,x,y,z) {
        if(id===152&&n>=9&&n<=12||id===845&&n===1)panels.push([id,n,x,y,z]);
    }
    const areas=[
        ["Waterfall",544,2960,592,3024,0],
        ["Fallen trees",1680,1856,1728,1904,13],
        ["High bramble",624,2640,672,2688,10],
        ["Broken windows",1424,1808,1488,1856,133],
        ["Ruined arch",1264,1568,1312,1616,14],
        ["Cave bend",1984,2192,2032,2240,6],
        ["Slit wall",928,1584,976,1632,50],
        ["Eastern shutters",2144,1504,2176,1568,110],
        ["Isolated window",2496,1696,2528,1728,53]
    ];
    for(const [name,x,y,x1,y1,count] of areas)survey(name,x,y,x1,y1,onFixed,onMovable,count);
    assert.deepEqual(panels.sort(),[[152,9,1287,1584,0],[152,10,1291,1584,0],
        [152,11,1287,1584,5],[152,12,1291,1584,5],[845,1,951,1603,0]].sort());
    assert.deepEqual(fixed.sort(),[
        [941,1,567,2983,5],[941,2,575,2983,5],[941,3,567,2991,5],[941,4,575,2991,5],
        [899,9,1451,1839,6],[899,9,1451,1824,6],[899,9,1463,1824,6],[899,9,1463,1847,6],
        [904,12,1440,1833,6],[904,12,1471,1833,6],[904,12,1465,1845,6],[904,12,1458,1845,6],
        [441,17,1440,1827,5],[774,17,2005,2208,0],[198,5,1290,1589,0]
    ].sort());

    const data=name=>readFileSync(join(game,'STATIC',name));
    const shapes=data('SHAPES.VGA'),map=data('U7MAP'),chunks=data('U7CHUNKS');
    function terrain(x,y) {
        const region=(y>>8)*12+(x>>8),slot=(y>>4&15)*16+(x>>4&15);
        const base=map.readUInt16LE(512*region+2*slot)*512;
        const v=chunks.readUInt16LE(base+2*((y&15)*16+(x&15)));
        return [v&1023,v>>10&31];
    }
    assert.deepEqual(terrain(1701,1878),[320,6]);
    assert.deepEqual(terrain(657,2662),[320,7]);
    assert.deepEqual(terrain(567,2995),[395,8]);
    assert.deepEqual(terrain(571,2995),[395,9]);
    for(const id of [84,110])for(let n=0;n<32;n++) {
        const key=id+'_'+n;
        assert.deepEqual(terrain((id===84?560:568)+(n&7),2996+(n>>3)),[id,n]);
        assert(world.get(key).endsWith('1 1 tint'),key);
        const f=decodeFrame(flex(shapes,id),n),png=read(key+'.png'),p=png.indexOf('IDAT',33);
        const indices=inflateSync(png.subarray(p+4,p+4+png.readUInt32BE(p-4)));
        assert(!indices.includes(255),key);
        for(const [i,c] of f.pixels.entries())if(c>=224&&c<=231)
            assert.equal(indices[(4*(i>>3)+1)*33+4*(i&7)+3],c,key+' foam');
    }
    for(const key of ['395_8','395_9','941_1','941_2','941_3','941_4','320_6','320_7',
        '152_9','152_10','152_11','152_12','899_9','904_12','441_17','774_17','845_1']) {
        const [id,n]=key.split('_').map(Number),src=decodeFrame(flex(shapes,id),n);
        const alpha=alphaPlane(key);
        for(const [i,c] of src.pixels.entries())
            assert.equal(alpha(8*(i%src.w)+4,8*Math.floor(i/src.w)+4),c===255?0:255,key);
        if(id===395||id===941&&n>1) {
            assert(world.get(key).endsWith('rgb ground cycle'),key);
            checkHighlights(shapes,key,4);
        }
    }
    for(const [a,b] of [['899_9','346_7'],['904_12','359_8'],['774_17','393_2'],['845_1','845_0']])
        for(const dir of ['','color/'])assert(read(dir+a+'.png').equals(read(dir+b+'.png')),a+' vs '+b);
    for(const key of ['198_5','941_0','899_10'])assert(!world.has(key),key);

    // Every remaining non-flat terrain entry must be a cave cutaway.
    // Check its actual inks as well as its label in the gap report.
    for(const line of rows('gaps.tsv').slice(1)) {
        const [archive,id,n,,,uses,,,category]=line.split('\t');
        if(archive!=='SHAPES'||!Number(uses)||category.startsWith('solid fill'))continue;
        const key=id+'_'+n,f=decodeFrame(flex(shapes,+id),+n);
        assert(['905_3','531_7','279_2','390_7','928_2','924_3','905_10'].includes(key),key);
        assert(f.pixels.every(c=>c===255||(key==='905_10'?c===73:c===0||c===133)),key);
    }
    console.log('Waterfall panels, 64 pool tiles, brambles, scattered ruins and terrain masks passed');
}
checkWaterfallsAndRuins();

function checkQuestArtifacts() {
    const shapes=readFileSync(join(game,'STATIC','SHAPES.VGA'));
    const sprites=readFileSync(join(game,'STATIC','SPRITES.VGA'));
    function inspect(src,key,row) {
        const {w,h,pixels}=src,companion=decodeCompanion(read('color/'+key+'.png'),key);
        const png=read(key+'.png'),p=png.indexOf('IDAT',33),stride=8*w+1;
        const ink=inflateSync(png.subarray(p+4,p+4+png.readUInt32BE(p-4)));
        const mode=pixels.some(c=>c>=240&&c<255)?' cycle-all':pixels.some(c=>c>=224&&c<255)?' cycle':'';
        assert(row.endsWith('rgb solid'+mode),key);
        assert.equal(ink.length,8*h*stride);
        for(const [i,c] of pixels.entries()) {
            const x=8*(i%w)+4,y=8*Math.floor(i/w)+4;
            const slot=ink[y*stride+x+1],alpha=companion.pixel(x,y)&255;
            assert.equal(alpha,c===255?0:255,key+' silhouette');
            if(c>=224)assert.equal(slot,c,key+' transparency or live ink');
            else assert(slot<224,key+' unexpected cycle');
        }
        return companion;
    }
    let count=0;
    for(const id of [178,506,520,535,552,761,806,988]) {
        const shape=flex(shapes,id);
        for(let n=0;n<layout(shape).count;n++) {
            const src=decodeFrame(shape,n),key=id+'_'+n;
            if(src.pixels.every(c=>c===255)) {
                assert(!world.has(key),key);
                continue;
            }
            assert(world.has(key),key);
            const image=inspect(src,key,world.get(key));
            // The hand goes between the guard and pommel in these
            // four poses. An isolated grip is part of the source.
            const held=id===520&&[1,2,4].includes(n)||id===806&&n===1;
            assert.equal(components(image).length,held?2:1,key+' disconnected');
            count++;
        }
    }
    assert.equal(count,58);
    // UI_si_display_map selects these sheets by cloth map frame.
    const charts=[22,57,58,59,60,52];
    for(const [n,id] of charts.entries()) {
        const key=id+'_0',src=decodeFrame(flex(sprites,id),0,320);
        assert(world.has('178_'+n)&&effects.has(key),key);
        const image=inspect(src,'sprite'+key,effects.get(key));
        if(id===22)assert.deepEqual([src.w,src.h,src.left,src.above],[201,200,100,100]);
        if(id===57||id===59) {
            // Written routes and the dotted trail must stay legible
            // against the paper, including the one-pixel strokes.
            const levels=[[],[]];
            for(const [i,c] of src.pixels.entries()) {
                if(c!==9&&c!==(id===57?28:30))continue;
                const rgb=image.pixel(i%src.w*8+4,Math.floor(i/src.w)*8+4);
                levels[Number(c===9)].push(rgb>>>16&255);
            }
            const mean=a=>a.reduce((sum,x)=>sum+x,0)/a.length;
            assert(mean(levels[1])-mean(levels[0])>60,key+' chart contrast');
        }
    }
    console.log('All 58 artifact drawings and six map overlays passed');
}
checkQuestArtifacts();

function checkStoryActors() {
    const data=name=>readFileSync(join(game,'STATIC',name));
    const shapes=data('SHAPES.VGA'),sprites=data('SPRITES.VGA'),tfa=data('TFA.DAT');
    const actors=new Set([229,660,669,891,893,921,930,1030,1031,1032,1033,1034,1035]);
    const bodies=new Set([400,402,414,507,762,778,892]);
    let poses=0;
    // Check all populated human and monster classes, even offstage
    // forms absent from INITGAME. Extended Avatar IDs have no TFA row.
    for(let id=0;id<shapes.readUInt32LE(84);id++) {
        const actor=[12,13].includes(tfa[3*id+1]&15);
        if(!actor&&!actors.has(id)&&!bodies.has(id)&&id!==987&&id!==512)continue;
        if(!shapes.readUInt32LE(132+8*id))continue;
        const shape=flex(shapes,id);
        for(let n=0;n<layout(shape).count;n++) {
            const src=decodeFrame(shape,n),k=id+'_'+n;
            const visible=src.pixels.some(c=>c!==255);
            assert.equal(world.has(k),visible,k+' populated poses');
            if(!visible||!actors.has(id))continue;
            const image=decodeCompanion(read('color/'+k+'.png'),k);
            assert.equal(components(image).length,1,k+' disconnected figure');
            for(const [p,c] of src.pixels.entries())if(c!==255)
                assert(image.pixel((p%src.w)*8+4,Math.floor(p/src.w)*8+4)&255,k+' lost pose detail');
            poses++;
        }
    }
    assert.equal(poses,330);
    for(const n of [0,1]) {
        const k='838_'+n,frame=decodeFrame(flex(shapes,838),n);
        const cage=decodeCompanion(read('color/'+k+'.png'),k);
        assert(world.get(k).endsWith('rgb solid'));
        assert.deepEqual([frame.left,frame.above],n?[19,23]:[24,28]);
        let green=0;
        for(let p=0;p<frame.pixels.length;p++) {
            const ink=cage.pixel(8*(p%frame.w)+4,8*Math.floor(p/frame.w)+4);
            if((ink>>>16&255)>(ink>>>24)+20)green++;
        }
        assert.equal(green>0,Boolean(n),k+' cage occupancy');
    }
    assert(read('color/400_8.png').equals(read('color/669_13.png')));
    for(const n of [0,16,23,29,31])assert.equal(new Set([1030,1031,1032,1033,1034,1035]
        .map(id=>fingerprint(read('color/'+id+'_'+n+'.png')))).size,6);
    for(const k of ['402_13','762_15','762_23','778_3'])assert(world.get(k).endsWith('rgb spirit cycle'));
    for(let n=0;n<6;n++) {
        const cover=new Map();
        let overlaps=0;
        for(const [id,[dx,dy]] of turtleParts) {
            const k=id+'_'+n,part=decodeFrame(flex(shapes,id),n);
            const image=decodeCompanion(read('color/'+k+'.png'),k);
            assert(world.get(k).includes('rgb ground'));
            checkHighlights(shapes,k,4);
            for(const [p,c] of part.pixels.entries())if(c!==255) {
                const x=p%part.w,y=Math.floor(p/part.w),slot=(dy+y-part.above)*512+dx+x-part.left;
                const ink=image.pixel(8*x+4,8*y+4);
                assert(ink&255,k+' hole in shell');
                if(c>=224)continue;
                if(cover.has(slot)) {
                    assert.equal(cover.get(slot),ink,k+' mismatched overlap');
                    overlaps++;
                }
                cover.set(slot,ink);
            }
        }
        assert(overlaps>100,'Turtle joints missing');
    }
    for(const [id,count] of [[36,10],[46,22],[48,10],[50,24],[53,15]]) {
        const shape=flex(sprites,id);
        // Two empty tail frames remove the mummy's shadow.
        assert.equal(layout(shape).count,id===36?12:count);
        for(let n=0;n<layout(shape).count;n++) {
            const k=id+'_'+n;
            const frame=decodeFrame(shape,n,320);
            if(n>=count) {
                assert(!effects.has(k)&&frame.pixels.every(c=>c===255),k);
                continue;
            }
            assert(effects.has(k),k);
            const alpha=alphaPlane('sprite'+k);
            let shown=0;
            for(const [p,c] of frame.pixels.entries()) {
                const a=alpha(8*(p%frame.w)+4,8*Math.floor(p/frame.w)+4);
                if(id===46&&c===80&&p%frame.w===0)assert.equal(a,0,k+' opaque sea matte');
                if(a)shown++;
            }
            assert(shown>0,k+' blank sprite');
            if(id===46) {
                assert(effects.get(k).includes('rgb spirit'));
                assert(shown<frame.w*frame.h/2,k+' blue rectangle');
            }
        }
    }
    console.log('330 character poses, body coverage, turtle joins and 81 scripted frames passed');
}
checkStoryActors();

function checkSerpentEffects() {
    const sprites=readFileSync(join(game,'STATIC','SPRITES.VGA'));
    const shapes=readFileSync(join(game,'STATIC','SHAPES.VGA'));
    const extra=new Set([6,26,27,30,31,32,33,34,39,40,41,42,43,47,51,54,55,56]);
    let animated=0,physical=0;
    function inspect(id,n,sprite) {
        const key=id+'_'+n,k=(sprite?'sprite':'')+key;
        const manifest=(sprite?effects:world).get(key);
        assert(manifest?.includes(' 1 2 rgb '),k);
        const src=decodeFrame(flex(sprite?sprites:shapes,id),n,320);
        const png=read(k+'.png'),p=png.indexOf('IDAT',33);
        const plane=inflateSync(png.subarray(p+4,p+4+png.readUInt32BE(p-4)));
        const alpha=alphaPlane(k);
        let live=0,ink=0;
        for(const [i,c] of src.pixels.entries()) {
            const x=8*(i%src.w)+4,y=8*Math.floor(i/src.w)+4;
            if(c===255)continue;
            if(id===475&&c===246){
                assert.equal(alpha(x,y),0,k+' wall mask');
                continue;
            }
            const slot=plane[1+x+y*(8*src.w+1)];
            if(c>=224&&(c<238||id===397||id===475)) {
                assert.equal(slot,c,k+' lost live ink');
                ++live;
            } else if(c>=238)assert(slot<224||slot===255,k+' exposed transform');
            // All sparks must remain visible, even a single isolated
            // dot. A translucent sample can occupy part of a 2x2 cell.
            const a=alpha(x,y)|alpha(x+1,y)|alpha(x,y+1)|alpha(x+1,y+1);
            assert(a,k+' lost source pixel '+i);
            ++ink;
        }
        assert(ink>0,k);
        assert.equal(manifest.includes(' cycle'),live>0,k);
        if(id===475)assert(manifest.endsWith(' clear cycle-all'),k);
    }
    // Census the whole archive, including weather and shared spells.
    // Retail sprite 35 contains only broken pieces of other sequences.
    for(let id=0;id<sprites.readUInt32LE(84);id++) {
        if(!sprites.readUInt32LE(132+8*id))continue;
        const shape=flex(sprites,id);
        for(let n=0;n<layout(shape).count;n++) {
            const src=decodeFrame(shape,n,320),k=id+'_'+n;
            const visible=src.pixels.some(c=>c!==255);
            assert.equal(effects.has(k),visible&&id!==35,'sprite '+k);
            if(!visible||!extra.has(id))continue;
            inspect(id,n,true);
            ++animated;
        }
    }
    for(const [id,lo,hi] of [[153,12,17],[207,4,7],[332,9,18],[397,0,0],[397,8,23],
        [475,1,9],[655,0,29],[807,0,4],[807,8,23],[884,0,3],[1023,0,5]]) {
        for(let n=lo;n<=hi;n++) {
            inspect(id,n,false);
            ++physical;
        }
    }
    for(let n=3;n<=27;n++)if(n<=7||n>=13) {
        const alpha=alphaPlane('sprite0_'+n);
        // The last rain frame lengthens into a diagonal streak at
        // its lower-right hotspot. Snow uses the upper-left corner.
        if(n===7) {
            assert(alpha(28,28)&&alpha(20,20)&&!alpha(4,28));
        } else {
            assert(alpha(4,4),'weather particle '+n);
            if(n<=20&&n>=13)assert(!alpha(20,20),'snow displacement '+n);
        }
    }
    assert(!world.has('475_0'));
    // Project the mature tree from the four placements in 0x618.
    // Compare the complete samples across overlaps, including the
    // silhouette. A change of paint order must not reveal a seam.
    const tiles=[[568,3018,0],[565,3020,5],[570,3013,5],[563,3013,5]];
    const occupied=new Map();
    let overlaps=0;
    for(const [i,[tx,ty,z]] of tiles.entries()) {
        const k='1023_'+(i+2),src=decodeFrame(flex(shapes,1023),i+2);
        const {pixel}=decodeCompanion(read('color/'+k+'.png'),k);
        const dx=(tx-568)*8-z*4-src.left,dy=(ty-3018)*8-z*4-src.above;
        for(const [j,c] of src.pixels.entries())if(c!==255) {
            const x=j%src.w,y=Math.floor(j/src.w);
            const at=(dx+x)+','+(dy+y),other=occupied.get(at);
            if(other) {
                for(let v=0;v<8;v++)for(let u=0;u<8;u++)
                    assert.equal(pixel(8*x+u,8*y+v),other.pixel(8*other.x+u,8*other.y+v),k+' joint '+at);
                ++overlaps;
            }
            occupied.set(at,{x,y,pixel});
        }
    }
    assert.equal(overlaps,222,'Silver Tree overlap');
    for(const id of [399,621,639]) {
        const shape=flex(shapes,id);
        for(let n=0;n<layout(shape).count;n++) {
            const src=decodeFrame(shape,n);
            assert(src.pixels.every(c=>c===254||c===255));
            assert(!world.has(id+'_'+n),'Keep transform markers out of the visible effect');
        }
    }
    assert.equal(animated,183);
    assert.equal(physical,107);
    console.log(animated+' SI effect sprites, '+physical+' world frames and shared spell and weather coverage passed');
}
checkSerpentEffects();
