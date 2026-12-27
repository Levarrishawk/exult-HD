// SPDX-License-Identifier: GPL-2.0-or-later
// The opening beach and the northern wastes use very different material
// assignments from Britannia, even where tile numbers coincide.
import {brush} from './materials.mjs';
import {noise, grass, grassTiles, cobbles} from './terrain.mjs';
import {dirt, mask} from './dirt.mjs';
import {coast, coastTints} from './coast.mjs';
import {mix, light} from './portraits.mjs';
import {monitorPaving} from './monitor-paving.mjs';
import {fawnPaving} from './fawn-paving.mjs';
import {caveGround,caveSpan} from './cave-floors.mjs';
import {dreamTerrain} from './dream-terrain.mjs';
import {highwayTile} from './serpent-highway.mjs';
import {dragonTile} from './white-dragon.mjs';

const {abs, min, max, round, sin, PI} = Math;
const side = 32 * grassTiles;
const tone = (value, lo, hi) => min(hi, max(lo, round(value)));
const at = (x,y) => (y % side) * side + x % side;
const tile = (x,y) => (y % 32) * 32 + x % 32;

// Share a periodic wind field across all source frames. The two narrow
// bands straddling the lee side of a drift catch light and cast shadow.
function winter() {
    const random = brush(0x1ce5eed);
    const broad = noise(side,5,random), ridges = noise(side,13,random);
    const grain = noise(side,89,random), chips = noise(side,40,random);
    const snow = new Float32Array(side*side), ice = new Float32Array(side*side);
    const stone = new Float32Array(side*side);
    for (let y=0; y<side; ++y) for (let x=0; x<side; ++x) {
        const i=at(x,y), a=broad(x,y), b=ridges(x,y), c=chips(x,y), d=grain(x,y);
        const wind = (3*x + 13*y)*2*PI/side + a*4 + b*1.3 + c*.27;
        const edge = sin(wind) - .78, grit = random()-.5;
        const drift = Math.exp(-40*edge**2) - Math.exp(-55*(edge-.19)**2);
        snow[i] = .88*a + .54*b + .31*c + .24*d + .49*grit + drift*(.7+.5*b);
        // Fine, forked fissures sit under a brighter rim in the harder ice.
        const line = sin((11*x - 7*y)*2*PI/side + 2.4*b + .62*c + .18*d);
        const crack = max(0, 1-abs(line)*6) - .8*max(0, 1-abs(line-.25)*7);
        ice[i] = .54*a + .75*b + .35*c + .28*d + .28*grit + crack*max(0,1+1.6*a);
        stone[i] = .65*b + .5*c + .46*d + .88*grit + (d>.73 ? 1.1 : 0);
    }
    return {snow, ice, stone};
}
const field = winter();
const frost = c => c===15 || c>=73 && c<=80;
export const iceRamp=[0xfaffff,0xe3f1ff,0xc4dbfa,0x95bfe6,0x749fcd,0x5086ba,
    0x386495,0x274a7c,0x153864,0x112843,0x0f2137,0x0b1b31,0x09162a];

// SI's indexed terrain shares the glacier colors with the RGB cliffs.
// These slots are unused by other tinted SI frames (checked in test-si).
// Concentrate the small steps around 73 and 74, the two snow shades.
const iceSlots=[1,59,2,60,17,61,18,62,71,98,99,206,100,72,207];
export const iceTints=new Map(iceSlots.map((slot,i)=>{
    const level=i<=9?i/3:3+(i-9)*.75, k=Math.floor(level);
    return [slot,mix(iceRamp[k],iceRamp[k+1],level-k)];
}));
const iceInk=level=>iceSlots[tone(level<=3?3*level:9+(level-3)/.75,0,iceSlots.length-1)];
// Round the four-pixel corners of individual frost marks, keeping
// the surrounding drift continuous across the edges of each tile.
function snowDepth(pixels) {
    const depth=mask(pixels,c=>c===15?0:frost(c)?c-72:2);
    const field=new Float32Array(depth.length);
    const at=(x,y)=>depth[max(0,min(31,y))*32+max(0,min(31,x))];
    for(let y=0;y<32;y++) for(let x=0;x<32;x++) {
        const row=y=>at(x-2,y)+2*at(x,y)+at(x+2,y);
        field[y*32+x]=(row(y-2)+2*row(y)+row(y+2))/16;
    }
    return field;
}

function frozen(source,id) {
    const snow = id===31 || id===32;
    const floor = id===4 || id===34 || id===37;
    const mixed = !floor && source.pixels.some(c=>c>=209);
    const boundary = mixed && mask(source.pixels,frost);
    const blocks = (floor || mixed) && mask(source.pixels,c=>c>=209 ? c : 214);
    const relief = !floor && snowDepth(source.pixels);
    return (x,y) => {
        const i=at(x,y), j=tile(x,y);
        const lip = mixed ? boundary[j]-.5 + .075*field.ice[i] : 1;
        if (floor || lip<0) {
            // Follow the original mortar courses and highway inlay, even
            // where frost partly obscures a paving stone.
            const value = blocks[j], edge = max(0,1+lip*5);
            return tone(value + .34*(value-214) + field.stone[i] + (mixed ? 2*edge : 0),209,223);
        }
        const texture = snow ? field.snow[i] : field.ice[i];
        return iceInk(relief[j] + .29*texture - .68*max(0,1-5*lip));
    };
}

// These are free-standing RLE shapes. In particular 234 draws water as
// well as ice, so a flat tile underneath cannot color its open channels.
const iceShapes = new Set([168,232,234,235,236,237,295,436,437,444,448,466,477,504]);
const winterVariants = new Set([197,279,316,324,341,390,531,905,924,925,928,931]);
export function isIce({id,pixels}) {
    // Caverns also contain black cutaways, solid fill masks and ordinary
    // stone. Only the snow-covered faces have a full blue relief ramp.
    return iceShapes.has(id) || (winterVariants.has(id) &&
        pixels.every(c=>c===255 || c===15 || c>=73 && c<=84) && new Set(pixels).size>=5);
}
const ocean = coast({pixels:Buffer.alloc(64,81)},8,8,0);
const blues = [0xffffff,0xe7edff,0xcddcf8,0xa9c4ec,0x82a7d6,0x6389be,
    0x45689e,0x355984,0x264364,0x172f51,0x132846,0x102238,0x101e32];
export function iceRelief({id,w,h,pixels},palette) {
    const shore=id===234;
    const shades=Float32Array.from(pixels,c=>c===15 ? 0 : c>=73 && c<=84 ? c-72 : 9);
    const sample=(x,y)=>shades[max(0,min(y,h-1))*w+max(0,min(x,w-1))];
    return (sx,sy,index)=>{
        if (index===255) return -1;
        if (index>=224) return {slot:index,color:palette.readUIntBE(3*index,3)};
        if (index>=192) return palette.readUIntBE(3*index,3);
        const x=(sx-3.5)/8, y=(sy-3.5)/8, a=Math.floor(x), b=Math.floor(y);
        const u=x-a, v=y-b, i=at(sx>>1,sy>>1);
        const row=j=>sample(a,j)*(1-u)+sample(a+1,j)*u;
        const value=row(b)*(1-v)+row(b+1)*v;
        const contour=sample(sx>>3,sy>>3);
        const level=max(0,min(11.99,.82*value+.18*contour+.32*field.ice[i]));
        const k=Math.floor(level);
        const ridge=(value-contour)*14 + field.snow[i]*5;
        const color=light(mix(blues[k],blues[k+1],level-k),ridge);
        if (!shore || level<=4) return color;
        const water=coastTints.get(ocean(sx>>1,sy>>1,81));
        return mix(color,water,min(1,(level-4)/4.5));
    };
}

// Preserve the mortar and borders of the original courses. Only use
// continuous interpolation where every source index is in the same ramp.
function masonry(pixels) {
    for (const [lo,hi] of [[118,133],[134,147],[148,162],[178,191],[209,223]]) {
        if (!pixels.every(c=>c>=lo && c<=hi)) continue;
        if (pixels.every(c=>c===pixels[0])) return null;
        const blocks=mask(pixels,c=>c);
        return {sample:(x,y,c)=>tone(.76*blocks[tile(x,y)]+.24*c+field.stone[at(x,y)],lo,hi)};
    }
    return null;
}

function iceWater(source,id,n,seed) {
    const waves = coast(source,id,n,seed);
    const shelf = mask(source.pixels,c=>c===15 || c>=73 && c<=77);
    const depth = mask(source.pixels,c=>c>=73 && c<=77 ? c-72 : 0);
    return (x,y,index) => {
        // Leave a small live glint within each original cycle pixel.
        if (index>=224 && index<=231 && (x&3)!==3 && (y&3)===1) return index;
        const i=at(x,y), j=tile(x,y), edge=shelf[j]+.075*field.ice[i];
        if (edge>.45) {
            // Divide out the sea's contribution at the silhouette.
            return iceInk(depth[j]/shelf[j] + .31*field.ice[i] - .45*max(0,3-5*edge));
        }
        return waves(x,y,index);
    };
}

// Moonshade's palace diamonds and the stone-to-earth thresholds are
// pairs of triangular cuts. Follow the diagonal at display resolution,
// with opposite lips on the two faces instead of eight square steps.
function moonshadePaving({pixels},id,n,seed) {
    if(id===18&&(n>=12&&n<=15||n>=20&&n<=23)) {
        const violet=n<16;
        return {sample:(x,y)=>{
            const u=(x&31)+.5,v=(y&31)+.5,i=at(x,y);
            const d=violet?[u+v-32,v-u,u-v,32-u-v][n-12]:
                [u-v,u+v-32,32-u-v,v-u][n-20];
            const pores=field.stone[i],vein=sin(2*PI*(8*x+5*y)/side+field.ice[i]);
            if(abs(d)<1.5)return violet?0:14;
            const lip=abs(d)<3.5?(n&1?1:-1):0;
            if(d<0)return violet?tone(132+.52*pores+.45*vein,130,133):
                tone(144+lip+pores+.63*vein,140,147);
            return violet?tone(95+.53*pores+.48*vein+lip,92,98):
                tone(123.5+lip+pores+vein,120,131);
        }};
    }
    // The dangerous paving in the southern hall has the same
    // bevel as the ordinary tiles. Retain the original shade difference.
    if(id===40&&n===19||id===35&&(n===2||n===3)) {
        const red=n!==3;
        return {sample:(x,y)=>{
            const u=x&31,v=y&31,d=min(u,v,31-u,31-v);
            const grain=field.stone[at(x,y)]*.58;
            const bright=min(31-u,v)===d;
            if(red) {
                const bevel=d===0?(bright?21:25):d<4?(bright?20:24):23;
                return tone(bevel+grain+(id===35?.16:0),18,27);
            }
            return tone((d===0?132:d<4?(bright?129:131):132)+grain,128,133);
        }};
    }
    if(id===52&&n===29) {
        return {tiles:caveSpan,sample:(x,y)=>{
            const d=(y&31)-(x&31);
            if(d<0)return 0;
            return tone((d<4?96:95)+.56*field.stone[at(x,y)],94,97);
        }};
    }
    if(id===40&&n>=21&&n<=23) {
        const speck=mask(pixels,c=>c===132?1:0);
        return {sample:(x,y)=>{
            const u=x&31,v=y&31,d=min(u,v,31-u,31-v);
            const grain=field.stone[at(x,y)]*.58;
            const bevel=d===0?132:d<4?(min(31-u,v)===d?129:131):133;
            return tone(bevel+grain-speck[tile(x,y)]*1.4,127,133);
        }};
    }
    // The broken paving at the southern approach uses both warm
    // limestone and grey rock. Never interpolate through the dye ramps.
    if(id===40&&n>=4&&n<=9||id===57&&n>=16&&n<32) {
        const stone=id===57?148:209;
        const top=mask(pixels,c=>c>=stone?1:0);
        const value=mask(pixels,c=>c>=stone?c:stone+9);
        const base=mask(pixels,c=>c>=134&&c<148?c:144);
        const cave=id===57?caveGround({pixels},n,seed):null;
        return {tiles:caveSpan,sample:(x,y,c)=>{
            const i=at(x,y),k=tile(x,y),p=field.stone[i];
            if(c===0)return 0;
            if(top[k]+.067*p>.5)return tone(value[k]+p,stone,stone+14);
            if(cave)return cave(x,y);
            if(n%2===0)return tone((c<134?c:126)+p,120,132);
            return tone(base[k]+p,140,147);
        }};
    }
    return null;
}

// Keep exposed stone and soil in their own tones on mixed winter tiles.
export function serpentTerrain(source,id,n,seed) {
    const pixels = source.pixels;
    const paving=dragonTile(source) ?? highwayTile(source,id,n) ?? monitorPaving(source,id,n) ?? fawnPaving(source,id,n,seed) ??
        moonshadePaving(source,id,n,seed);
    if (paving) return paving;
    if(id===67&&n>=28)return {sample:coast(source,id,n,seed),tint:true};
    const dream=dreamTerrain(source,id,n,seed);
    if(dream)return dream;
    if(id===40&&n>=28&&n<=31||id===48&&n===6)return masonry(pixels);
    // Blue and red teeth along the Grand Shrine's channels. Keep the
    // diagonal cut into the void identical on the two sides.
    if(id===52&&n>=16&&n<=23) {
        const red=n>=20;
        return {tiles:caveSpan,sample:(x,y)=>{
            const u=(x%32+.5)/4,v=(y%32+.5)/4;
            const d=[u+v-6.5,v-u+.5,u-v+.5,7.5-u-v][n%4];
            if(d<0)return 0;
            if(red)return tone((d<1?23:24)+.66*field.stone[at(x,y)],22,26);
            const lip=d<1?81:82;
            return tone(lip+.66*field.stone[at(x,y)]+(v>=7?.82:0),80,84);
        }};
    }
    // The four diagonal joins between Skullcrusher's paving and slate.
    if(id===63&&n>=20&&n<=23) {
        const block=mask(pixels,c=>c>=209?1:0);
        const stone=mask(pixels,c=>c>=209?c:215);
        const cave=caveGround({pixels:pixels.map(c=>c>=209?125:c)},n,seed);
        return {tiles:caveSpan,sample:(x,y)=>{
            const q=tile(x,y),v=block[q];
            if(v<.5)return cave(x,y);
            const seam=max(0,1-(v-.5)*4);
            return tone(stone[q]+3.2*seam+field.stone[at(x,y)],209,223);
        }};
    }
    // Wind-blown snow crosses the thresholds of the Gwani caves. Run
    // the same drift field as the adjacent 31 and 32 snow tiles right
    // up to the exposed soil. The southern passages use slate instead.
    if((id===5||id===54||id===56||id===60)&&n>=16&&n<=31) {
        const coverage=mask(pixels,frost);
        const snow=frozen({pixels:pixels.map(c=>frost(c)?c:74)},31);
        const base=id===5||id===60?125:144;
        const cave=caveGround({pixels:pixels.map(c=>frost(c)?base:c)},n,seed);
        return {tiles:caveSpan,tint:true,ice:true,mixedIce:true,sample:(x,y)=>{
            const v=coverage[tile(x,y)];
            return v+.065*field.snow[at(x,y)]>=.5?snow(x,y):cave(x,y);
        }};
    }
    // Pale rubble over umber at the edge of the northern caves.
    // Keep the pale indices out of the underlying soil height field.
    if(id===53&&n>=16&&n<=31) {
        const cave=caveGround({pixels:pixels.map(c=>c>=209?144:c)},n,seed);
        const rubble=mask(pixels,c=>c>=209?1:0);
        const hue=mask(pixels,c=>c>=209?c:216);
        return {tiles:caveSpan,sample:(x,y)=>{
            const q=tile(x,y),grain=field.stone[at(x,y)];
            if(rubble[q]+.06*grain>.5)return tone(hue[q]+grain,209,223);
            return cave(x,y);
        }};
    }
    // Three of the second bank's cave joins include a third, warmer
    // stone ramp. Preserve it over the continuous slate/earth surface.
    if([55,58,59,61].includes(id)&&n>=16&&n<=31) {
        const cave=caveGround(source,n,seed);
        const rubble=mask(pixels,c=>c>=148?1:0);
        const hue=mask(pixels,c=>c>=148?c:156);
        return {tiles:caveSpan,sample:(x,y)=>{
            const q=tile(x,y),grain=field.stone[at(x,y)];
            if(rubble[q]+.06*grain>.5)return tone(hue[q]+grain,151,161);
            return cave(x,y);
        }};
    }
    // The blue inlay in the eastern passage has two rotating glints.
    // Keep the dark edges and pale flecks inside each individual tile.
    if (id===18 && (n>=24&&n<27 || n===27&&pixels.some(c=>c===224))) {
        const inlay=mask(pixels,c=>c===197?74:c>=224?77:c);
        return {tint:true,sample:(x,y,c)=>{
            if (c>=224 && (x&3)!==3 && (y&3)===1) return c;
            const u=x&31,v=y&31;
            const edge=Math.min(u,31-v)===0?1.7:Math.min(v,31-u)===0?-1.4:0;
            return tone(inlay[tile(x,y)]+edge+.64*field.ice[at(x,y)],73,82);
        }};
    }
    if (id===24 && [3,8,9,10,11,29].includes(n)) return {sample:cobbles(source,n)};
    if ([14,18,63,70,71].includes(id)) {
        if (pixels.every(c=>c>=73 && c<=87)) return {sample:coast(source,id,n,seed),tint:true};
        return masonry(pixels);
    }
    if ([41,66,146,147,148].includes(id) && pixels.every(c=>c>=164 && c<=176))
        return {sample:grass(source,n,seed)};
    // The bottom of the chasm on Sunrise Isle meets solid 147 on the
    // cliff tiles. Gravel from the dirt brush exposes a grid in the pit.
    if(id===73&&(n===23||n===30)&&pixels.every(c=>c===147))
        return {sample:()=>147};
    if ([72,73,78,79,149].includes(id) || id>=134 && id<=145 || id===23 && [1,2,6].includes(n))
        return {sample:dirt(source,id,n,seed)};
    if (id===28 || id>=113 && id<=133 || (id===0 && pixels.every(c=>c>=73 && c<=87)))
        return {sample:coast(source,id,n,seed), tint:true};
    if (id===3 || id===6) return {sample:iceWater(source,id,n,seed), tint:true, ice:true};
    // The first slot in this bank is a solid violet fill, not snow.
    if (id===69 && n===0 && pixels.every(c=>c===90)) return {sample:()=>90};
    if ([4,34,37].includes(id)) return {sample:frozen(source,id)};
    if ([9,11,16,25,31,32,33,42,43,44,45,46,68,69].includes(id)) {
        const tint=pixels.some(frost);
        return {sample:frozen(source,id),tint,ice:tint,mixedIce:pixels.some(c=>c>=209)};
    }
    return null;
}
