// SPDX-License-Identifier: GPL-2.0-or-later
// Adjacent raw tiles share the same continuous, periodic material. Each frame
// still contributes its original value pattern and its own land/road mask.
import { brush } from './materials.mjs';

export const grassTiles = 8, roadTiles = 16;
const tile = 32, lawnSize = tile * grassTiles, streetSize = tile * roadTiles;
const {abs, min, max, round, floor, hypot, sin, cos} = Math;
const clamp = (v, lo, hi) => min(hi, max(lo, v));
const tone = (v, lo, hi) => clamp(round(v),lo,hi);
const wrap = (n, m) => (n % m + m) % m;
const mix = (a,b,t) => a + (b-a)*t;
const smooth = x => x*x*(3-2*x);

// A low-frequency field with matching opposite edges, in [-1,1].
export function noise(size, cells, random) {
    const samples = Float32Array.from({length:cells*cells}, () => random()*2-1);
    const at = (x,y) => samples[wrap(y,cells)*cells + wrap(x,cells)];
    return (x,y) => {
        const u = x*cells/size, v = y*cells/size, a = floor(u), b = floor(v);
        const t = smooth(u-a);
        return mix(mix(at(a,b),at(a+1,b),t),mix(at(a,b+1),at(a+1,b+1),t),smooth(v-b));
    };
}

export function guide({pixels}, neutral, lo, hi) {
    const values = new Float32Array(tile*tile);
    const at = (x,y) => {
        const c = pixels[clamp(y,0,7)*8 + clamp(x,0,7)];
        return c < lo || c > hi ? neutral : c;
    };
    for (let y = 0; y < tile; y++) for (let x = 0; x < tile; x++) {
        const u = (x-1.5)/4, v = (y-1.5)/4, a = floor(u), b = floor(v);
        const value = mix(mix(at(a,b),at(a+1,b),u-a),mix(at(a,b+1),at(a+1,b+1),u-a),v-b);
        // Fade the source-specific tint at the seam without repeating or
        // clipping any actual leaf, joint or stone along that seam.
        values[y*tile+x] = (value-neutral)*min(1,x/4,y/4,(31-x)/4,(31-y)/4);
    }
    return (x,y) => values[(y%tile)*tile+x%tile];
}

function growGrass() {
    const size = lawnSize, random = brush(0x75a120a1);
    const patches = noise(size,7,random), hummocks = noise(size,17,random);
    const flecks = noise(size,64,random), wind = noise(size,6,random);
    const ground = new Float32Array(size*size);
    const at = (x,y) => wrap(y,size)*size + wrap(x,size);
    const color = (x,y) => 170 + 0.94*patches(x,y) + 0.68*hummocks(x,y);
    for (let y=0; y<size; ++y) for (let x=0; x<size; ++x) {
        ground[at(x,y)] = color(x,y) + 0.63*flecks(x,y) + 0.45*(random()-0.5);
    }

    // Paint back to front. Low, broken strokes bind the tufts to the ground.
    const tufts = [];
    for (let i=0; i<3800; ++i) {
        const x = floor(random()*size), y = floor(random()*size);
        const density = 0.54 + 0.36*hummocks(x,y) - 0.25*patches(x,y);
        if (random() > density) continue;
        const tall = random() < 0.19*density;
        tufts.push({x,y,tall});
    }
    tufts.sort((a,b) => a.y-b.y);
    for (const {x,y,tall} of tufts) {
        const lean = wind(x,y)*0.76 - 0.33;
        const base = color(x,y) + (random()-0.5)*1.2;
        const count = tall ? 4+floor(random()*4) : 2+floor(random()*2);
        const length = tall ? 5+random()*5 : 2+random()*3;
        // A compact, uneven root shadow and individually tapered blades.
        const radius = tall ? 4 : 2;
        for (let i=-radius; i<=radius; ++i) {
            const p = at(x+1+i,y+1);
            ground[p] = max(ground[p],base+(tall ? 2.8 : 1.4)*(1-abs(i)/(radius+1)));
        }
        for (let i=0; i<count; ++i) {
            const fan = 2*i/(count-1)-1;
            const h = max(2,round(length*(0.62+random()*0.45)*(1-0.35*abs(fan))));
            const root = x+round(fan*radius*0.54);
            const reach = h*(lean+fan*0.77+0.3*(random()-0.5));
            const sun = (tall ? 2.1 : 1.2) + random()*0.65;
            let last = root;
            for (let v=0; v<=h; ++v) {
                const t = v/h, px = root+round(reach*t*(0.52+0.48*t));
                const ink = base + (tall ? 1.9 : 0.9)*(1-t) - sun*t;
                if (tall && t<0.72) ground[at(px+1,y-v)] = ink+1.3;
                if (abs(px-last)>1) ground[at(round((px+last)/2),y-v)] = ink+0.45;
                ground[at(px,y-v)] = ink;
                last = px;
            }
        }
    }
    return (x,y) => ground[at(x,y)];
}

export const meadow = growGrass();
// Larger foreground blades use the identity of the original grass frame.
// Keep these accents inside the patch so a blade is never cut off where
// the original frame changes. Only the shared meadow crosses those joins.
function tussocks(random, tint, fullMeadow) {
    const strokes = new Uint8Array(lawnSize*lawnSize);
    // A long blade can lean all the way to the seam. Reserve the
    // perimeter on full meadow tiles. Dirt banks mask their own edges.
    const point = (x,y,c) => {
        if(!fullMeadow || ((x&31)>0 && (x&31)<31 && (y&31)>0 && (y&31)<31))
            strokes[y*lawnSize+x] = tone(c,165,175);
    };
    for (let j=0; j<grassTiles; ++j) for (let i=0; i<grassTiles; ++i) {
        if (random()<0.34) continue;
        const x = i*tile+11+floor(random()*10), y = j*tile+15+floor(random()*15);
        const base = 170 + 0.54*tint(x,y) + (random()-0.5)*1.5;
        const size = 0.63+random()*0.37, lean = random()*0.76-0.55;
        const count = 4+floor(random()*5);
        for (let t=-5; t<=6; ++t) {
            if (random()<0.8) point(x+t,y+1,base+2.7-abs(t)*0.24);
            point(x+t,y,base+3.5-abs(t)*0.31);
        }
        for (let t=0; t<count; ++t) {
            const a = random()*2-1;
            const root = x+round(3*a), h = round((9+random()*6)*size*(1-abs(a)*0.4));
            const tilt = 6*a+3*lean, bend = 3*(random()-0.5);
            const glint = random()*2.3;
            for (let k=0; k<=h; ++k) {
                const f = k/h;
                const bx = root+round(tilt*f*f + bend*f*(1-f));
                const c = base + 2.1 - f*(4.7+glint);
                if (f<0.8) point(bx+1,y-k,c+1.75);
                point(bx,y-k,c);
            }
        }
    }
    return strokes;
}
export function grass(source, n, seed) {
    const tint = guide(source,170,164,176);
    const accents = tussocks(brush(seed),tint,source.pixels.every(c=>c>=164&&c<=176));
    return (x,y) => accents[(y%lawnSize)*lawnSize + x%lawnSize]
        || tone(meadow(x,y) + 0.43*tint(x,y),165,175);
}

// Lay a full chunk of setts in uneven, staggered courses. Distances to
// the two nearest crowns give a shared mortar joint, including at the wrap.
function paveStreet() {
    const size = streetSize, random = brush(0x7c0bb1e);
    const warpX = noise(size,27,random), warpY = noise(size,22,random);
    const chips = noise(size,109,random), pits = noise(size,156,random);
    const patina = noise(size,8,random), wear = noise(size,42,random);
    const count = size*size;
    const first = new Float32Array(count).fill(Infinity);
    const second = new Float32Array(count).fill(Infinity);
    const owner = new Uint16Array(count), light = new Float32Array(count);
    const offsetX = new Float32Array(count), offsetY = new Float32Array(count);
    const fracture = new Float32Array(count);
    for (let y=0; y<size; ++y) for (let x=0; x<size; ++x) {
        const j = y*size+x;
        offsetX[j] = warpX(x,y)*2.7 + chips(x,y)*0.83;
        offsetY[j] = warpY(x,y)*2.45 + pits(x,y)*0.74;
    }
    const stones = [];
    function sett(cx,cy,width,height) {
        const aspect = clamp((width/height)**0.44,0.78,1.52);
        const slope = (random()-0.5)*0.67;
        const roundness = 0.28+random()*0.58;
        const r = random(), angle = random()*6.28;
        const split = random()<0.105, a = cos(angle), b = sin(angle);
        const id = stones.length;
        stones.push({value:126.95+(r-0.5)*2.8, warm:random()<0.024, edge:0.26+random()*0.62});
        for (let y=floor(cy)-27; y<=cy+27; ++y) for (let x=floor(cx)-27; x<=cx+27; ++x) {
            const j = wrap(y,size)*size+wrap(x,size);
            const u = x-cx+offsetX[j], v = y-cy+offsetY[j];
            const dx = abs(u+slope*v)/aspect, dy = abs(v-slope*u)*aspect;
            const d = mix(max(dx,dy),Math.sqrt(dx*dx+dy*dy),roundness);
            if (d < first[j]) {
                second[j] = first[j];
                first[j] = d;
                owner[j] = id;
                light[j] = clamp((0.59*u+0.81*v)/max(2,d),-1,1);
                fracture[j] = split && u*b-v*a > 0.8 && abs(u*a+v*b+sin(v-u)*0.7)<0.54 ? 2.3 : 0;
            } else if (d < second[j]) second[j] = d;
        }
    }
    // Alternate broad and narrow stones without aligning their vertical joints.
    const rows = 34;
    for (let row=0; row<rows; ++row) {
        const y = (row+0.5)*size/rows + 3.5*(random()-0.5);
        const quantity = 25+floor(random()*10);
        const widths = Array.from({length:quantity}, () => 0.55+random()*0.92);
        const scale = size/widths.reduce((sum,w) => sum+w,0);
        let x = random()*19;
        for (const weight of widths) {
            const width = weight*scale;
            sett(x+width/2,y+(random()-0.5)*6.1,width,13+random()*4);
            x += width;
        }
    }
    const result = new Float32Array(count);
    for (let y=0; y<size; ++y) for (let x=0; x<size; ++x) {
        const j = y*size+x, stone = stones[owner[j]];
        const grain = random()-0.5;
        const edge = (second[j]-first[j])/2 + 0.38*grain + 0.44*chips(x,y);
        const tint = patina(x,y)*0.94 + wear(x,y)*0.83;
        const nick = random();
        const speck = nick<0.036 ? 1.65 : nick>0.97 ? -1.2 : 0;
        let c = stone.value + tint + 0.42*light[j] + fracture[j];
        if (edge < stone.edge) c = 130.7 + 0.68*tint;
        else if (edge < stone.edge+2.2) c += (3.25-(edge-stone.edge))*light[j];
        c += 0.8*pits(x,y) + grain*0.89 + speck;
        result[j] = clamp(c,121,132) + (stone.warm && edge > stone.edge ? 30 : 0);
    }
    return (x,y) => result[y*size+x];
}

// 8..11 meet grass; 21..18 are the other halves beside the road. Fold each
// pair into a single coordinate system. The diagonal never resets halfway
// across a curb, even when a chunk boundary cuts through the pair.
export function verge(frame,x,y) {
    const inner = frame>=18;
    const facing = inner ? 29-frame : frame;
    const flipX = facing===10 || facing===11;
    const flipY = facing===9 || facing===11;
    const a = (flipX ? 31-x%tile : x%tile) + (inner ? tile : 0);
    const b = flipY ? 31-y%tile : y%tile;
    const across = a-b;
    const along = y + (flipY ? -1 : 1)*(across-16)*0.5;
    return {across,along,flipX,flipY};
}

const street = paveStreet();
const wear = noise(streetSize,96,brush(742));
const chisel = noise(streetSize,157,brush(312));
const age = noise(streetSize,21,brush(152));
const grain = Float32Array.from({length:streetSize*streetSize},brush(18031));
function flagstone(x,y,edgeX,edgeY,tint) {
    const grit = grain[y*streetSize+x]*2-1;
    const bevel = min(abs(edgeX),abs(edgeY)) + 0.79*chisel(x,y) + 0.83*wear(x,y) + 0.36*grit;
    const lit = (abs(edgeX)<abs(edgeY) ? edgeX : edgeY) > 0;
    let c = 124.1 + 1.42*age(x,y) + 0.72*wear(x,y) + 0.75*chisel(x,y) + 0.35*tint + grit;
    if (bevel<0.7) c = 130.5 + wear(x,y);
    else if (bevel<2.45) c += lit ? -2.05 : 2.9;
    if (abs(edgeX)+abs(edgeY)<5.3+1.8*wear(x,y)) c += 2.3;
    return tone(c,119,132);
}

// Vary the interiors of the two common paving frames without moving any
// sample on their boundaries. This suppresses repeats on long straight roads.
function paveSample(x,y,n) {
    if (n!==0 && n!==1 && n!==16 && n!==17) return street(x,y);
    const ix = x%tile, iy = y%tile;
    const t = min(1,ix/9,iy/9,(31-ix)/9,(31-iy)/9)*(n%2 ? 1 : -1);
    const dx = round(t*3.75*age(x,y)), dy = round(t*3.75*age(y,x));
    return street(x+dx,y+dy) + t*age(x+58,y+145)*1.2;
}

// At the stable threshold original paving breaks up into dirt. Follow
// that mask with rounded chips rather than leaving square bites in the road.
function threshold({pixels}) {
    const sample = (u,v) => pixels[clamp(v,0,7)*8+clamp(u,0,7)];
    return (x,y) => {
        const i = x%32, j = y%32;
        const u = (i-1.5)/4, v = (j-1.5)/4;
        const a = floor(u), b = floor(v);
        const dirt = (dx,dy) => sample(a+dx,b+dy)>=134 ? 1 : 0;
        const d = mix(mix(dirt(0,0),dirt(1,0),u-a),mix(dirt(0,1),dirt(1,1),u-a),v-b);
        const coverage = d + 0.17*chisel(x,y) + 0.2*(grain[y*streetSize+x]-0.5);
        if (coverage<0.4) return 0;
        if (coverage<0.54) return 131;
        const c = sample(round(u),round(v));
        return tone((c<134 ? 145 : c) + wear(x,y) + (coverage<0.73 ? 1 : 0),140,147);
    };
}

export function cobbles(source, n) {
    const tint = guide(source,127.5,118,133);
    const turf = (x,y) => tone(meadow(x,y),165,175);
    const diagonal = (n>=8 && n<=11) || (n>=18 && n<=21);
    const dirt = n>=26 ? threshold(source) : null;
    return (x,y) => {
        if (dirt) {
            const c = dirt(x,y);
            if (c) return c;
        }
        if (diagonal) {
            const {across,along,flipX,flipY} = verge(n,x,y);
            if (across<0) return turf(x,y);
            if (across<32) {
                const s = wrap(along,32);
                const u = (across<16 ? across : across-32)*(flipX ? -1 : 1);
                const v = s<16 ? s : s-32;
                // Sunlight comes from the upper left in all orientations.
                const edge = flipX===flipY ? abs(u)*0.72 : u*0.72;
                return flagstone(x,y,edge,v*1.4,tint(x,y)+4);
            }
        }
        if (n===2 || n===3 || n===29) {
            const u = x%32, v = y%32;
            return flagstone(x,y,u<16 ? u : u-32,v<16 ? v : v-32,tint(x,y)+4);
        }
        const c = paveSample(x,y,n);
        const value = c + 0.18*tint(x,y) + (n===16 ? -0.7 : n===17 ? 0.7 : 0);
        return c>140 ? tone(value,151,162) : tone(value,121,132);
    };
}
