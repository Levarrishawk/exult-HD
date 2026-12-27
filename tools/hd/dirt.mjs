// SPDX-License-Identifier: GPL-2.0-or-later
// Black Gate raw terrain. The map supplies the shape of a road, including
// the individual wheel tracks. Material and lighting live in chunk space.
import { brush } from './materials.mjs';
import { grassTiles, grass, meadow, noise, guide } from './terrain.mjs';

const {abs, min, max, round, floor, hypot} = Math;
const clamp = (x,a,b) => min(b,max(a,x));
const tone = (x,a,b) => clamp(round(x),a,b);
const ramp = (x,a,b) => clamp((x-a)/(b-a),0,1);
const size = grassTiles*32;
const index = (x,y) => (y & (size-1))*size + (x & (size-1));
const range = (start,end) => Array.from({length:end-start},(_,i)=>start+i);
const all = range(0,32);
// Skip the red markings in grass and empty dirt slots.
export const dirtFrames = new Map([
    [4,[0,1,3,4,5,6,...range(8,32)]],
    [23,[...range(0,7),8,9,...range(16,28)]],
    [25,all], [45,all], [46,all],
    ...range(134,146).map(id=>[id,all]), [149,all]
]);

// Signed distance across each wheel path, in display pixels. The shallow
// S bends enter eight pixels off centre and meet at the midpoint of the
// next edge. The tight quarters meet both tangents of the sloping pieces.
export function rut(n,x,y) {
    const u = x-16, v = y-16;
    // Project offsets onto the local normal. At t=32 the tangent has
    // slope 1/2, so the groove joins the angled piece at its full width.
    const bend = (a,t) => (a-t*t/128)/hypot(1,t/64);
    const turn = (a,b) => (a+b+a*b/16-16)/Math.sqrt(5);
    const slope = (a,b) => (a+b*0.5)/Math.sqrt(1.25);
    switch (n) {
    case 0: return turn(x,y);
    case 1: return turn(32-x,y);
    case 2: return -turn(32-x,32-y);
    case 3: return -turn(x,32-y);
    case 4: case 5: return v;
    case 6: case 7: return u;
    case 8: return slope(x-32,v);
    case 9: return slope(x,-v);
    case 10: return slope(y-32,u);
    case 11: return slope(y-32,-u);
    case 12: return slope(x-32,-v);
    case 13: return slope(x,v);
    case 14: return slope(y,-u);
    case 15: return slope(y,u);
    case 16: return bend(v,32-x);
    case 17: return bend(v,x);
    case 18: return bend(u,32-y);
    case 19: return -bend(-u,32-y);
    case 20: return -bend(-v,32-x);
    case 21: return -bend(-v,x);
    case 22: return bend(u,y);
    case 23: return -bend(-u,y);
    case 24: case 25: return (u+v)*Math.SQRT1_2;
    case 26: case 27: return (u-v)*Math.SQRT1_2;
    // The last four marks peter out in the loose ground.
    case 28: case 29: return u;
    case 30: case 31: return v;
    default: throw new RangeError('Unknown rut '+n);
    }
}

// Scatter fragments in loose clusters. A dark contact pixel under the
// downhill side seats even the smallest flakes in the surface.
function gravel(random,shared) {
    const chips = new Uint8Array(size*size);
    for (let i=0; i<125; ++i) {
        const cx = random()*size, cy = random()*size;
        const count = 1+floor(random()*6);
        for (let j=0; j<count; ++j) {
            const x = round(cx+random()*15), y = round(cy+random()*11);
            // Assign the whole fragment, including its contact shadow, to
            // the common layer if its footprint might cross a tile seam.
            const u=x%32, v=y%32;
            if ((u<3 || u>=28 || v<2 || v>=29)!==shared) continue;
            const r = j ? 0.4+random() : 0.8+random()**2*2.3;
            const lean = (random()-0.5)*1.2;
            const stone = r>1.3 && random()<0.32;
            const base = (stone ? 156 : 142) + random()*2;
            for (let b=-2; b<=2; ++b) for (let a=-3; a<=3; ++a) {
                if (hypot(a+b*lean,b*1.45)>r) continue;
                const shade = base + (a+b*2)*1.7/r + random()-1;
                chips[index(x+a+1,y+b+1)] = 146;
                chips[index(x+a,y+b)] = stone ? tone(shade,153,159) : tone(shade,139,145);
            }
        }
    }
    return chips;
}

// Build the same seamless relief under the dirt, grassy banks and mud.
// Broad damp depressions have smoother floors and broken, sunlit rims.
function makeSoil() {
    const random = brush(0x7a665de1);
    const field = cells => noise(size,cells,random);
    const wash = field(5), hollows = field(13), clods = field(37);
    const flint = field(73), grit = field(154), drift = field(10);
    const layer = () => new Float32Array(size*size);
    const relief = layer(), soil = layer(), edge = layer(), depth = layer();
    const warpX = layer(), warpY = layer(), common = gravel(random,true);
    const chips = Array.from({length:8},()=>gravel(random,false));
    for (let y=0; y<size; ++y) for (let x=0; x<size; ++x) {
        const i=index(x,y), g=grit(x,y), c=clods(x,y), f=flint(x,y);
        const d=wash(x,y)*0.81+hollows(x,y)*0.63;
        const wet=ramp(d+c*0.24+f*0.1,0.5,0.9);
        relief[i]=(0.48*c + 0.29*f + 0.23*g)*(1-0.68*wet) - wet*0.66;
        soil[i]=143.08 + 1.32*d - 0.47*c + 0.38*f + 0.46*g + 0.98*(random()-0.5);
        edge[i]=0.15*c + 0.19*f + 0.17*g + 0.22*(random()-0.5);
        depth[i]=0.85 + 0.34*drift(x,y) + 0.23*c + 0.11*f;
        warpX[i]=1.9*drift(x,y)+0.59*c+0.31*g;
        warpY[i]=1.9*hollows(x,y)+0.59*f+0.31*g;
    }
    for (let y=0; y<size; ++y) for (let x=0; x<size; ++x) {
        const i=index(x,y);
        const slope = relief[index(x-1,y-1)]-relief[index(x+1,y+1)];
        soil[i] += slope*1.94;
    }
    return {soil,edge,depth,warpX,warpY,common,chips};
}
const {soil,edge,depth,warpX,warpY,common,chips} = makeSoil();

// Project the common displacement onto the normal. This lets a wheel
// wander through a turn without a jump when its tile changes orientation.
function wheel(n) {
    const profile = [];
    for (let y=0.5; y<32; ++y) for (let x=0.5; x<32; ++x) {
        const d = rut(n,x,y);
        const a = rut(n,x+0.5,y)-rut(n,x-0.5,y);
        const b = rut(n,x,y+0.5)-rut(n,x,y-0.5);
        const length = hypot(a,b);
        profile.push([d,a/length,b/length]);
    }
    return (p,i) => {
        const [d,a,b] = profile[p];
        const t = d+a*warpX[i]+b*warpY[i];
        const r = abs(t)+edge[i]*4.2;
        const sun = (t<0 ? 1 : -1)*(0.57*a+0.81*b);
        const floor = ramp(r,6,3);
        const lip = max(0,1-abs(r-5)/2.5);
        const bank = max(0,1-abs(r-8)/3);
        const along=n<30 ? p>>5 : p&31;
        // 28 and 30 start with the same profile as 6 and 4 at the
        // north and west edges. The opposing ends enter from south/east.
        const fade=n<28 ? 1 : ramp(n%2 ? along : 31-along,5,28);
        return (floor*1.68 + lip*(1.34+sun*1.54) - bank*(0.79+sun*1.03))*depth[i]*fade;
    };
}

// Reconstruct the original outline of the grass and the small stones,
// fallen leaves and flowers that interrupt it. Preserve isolated flecks.
export function mask(pixels,weight) {
    const q = Float32Array.from(pixels,weight);
    const values = new Float32Array(32*32);
    const at = (x,y) => q[clamp(y,0,7)*8+clamp(x,0,7)];
    for (let y=0; y<32; ++y) for (let x=0; x<32; ++x) {
        const u = (x-1.5)/4, v = (y-1.5)/4;
        const a=floor(u), b=floor(v), s=u-a, t=v-b;
        values[y*32+x] = (1-t)*((1-s)*at(a,b)+s*at(a+1,b))
                       + t*((1-s)*at(a,b+1)+s*at(a+1,b+1));
    }
    return values;
}
const green = c => c>=163 && c<=177;
const earth = c => c>=134 && c<=147;
const fleck = c => !earth(c) && !green(c) && c!==206 && c!==207 && c!==0;

function scatter(pixels) {
    const cover = mask(pixels,fleck);
    const shades = mask(pixels,c=>fleck(c) ? c : 0);
    const colors = [...new Set(pixels)].filter(fleck);
    const closest = v => colors.reduce((a,b)=>abs(a-v)<abs(b-v) ? a : b);
    const ink = new Uint8Array(1024);
    for (let p=0; p<1024; ++p) {
        const d=cover[p];
        const shadow = p%32>0 && p>=32 ? cover[p-33] : 0;
        if (d<0.5) {
            if (shadow>=0.52) ink[p]=1;
            continue;
        }
        const light = ((p%32<31 && p<992 ? cover[p+33] : 0)-shadow)*2;
        const c=closest(shades[p]/d);
        if (c===76 || c===90) ink[p] = d>0.72 ? c-1 : c+2;
        else if (c>=119 && c<=132) ink[p]=tone(c-light,121,131);
        else if (c>=148 && c<=162) ink[p]=tone(c-light,151,161);
        else if (c>=212) ink[p]=tone(c-light,212,221);
        else ink[p]=c;
    }
    return ink;
}

// Grow little fans out of the broken bank. Anchor them in the original
// mixed strip and keep the extra strokes within their source tile.
export function shoots(bank,random) {
    const strokes = new Uint8Array(size*size);
    for (let y0=0; y0<size; y0+=32) for (let x0=0; x0<size; x0+=32) {
        for (let j=0; j<52; ++j) {
            const u=2+floor(random()*28), v=3+floor(random()*28);
            const cover=bank[v*32+u];
            if (cover<0.1 || cover>0.84 || random()>0.57) continue;
            const x=x0+u, y=y0+v;
            const lean=random()*0.92-0.68, h=2.6+random()**2*6.3;
            strokes[index(x,y+1)]=146;
            for (let k=-2; k<=2; ++k) {
                const height=min(v,round(h*(0.65+random()*0.55-0.15*abs(k))));
                const light=4+random()*3;
                for (let b=0; b<height; ++b) {
                    const t=b/height, a=round(k*0.42+b*(lean+t*k*0.45));
                    if (u+a<0 || u+a>31) break;
                    strokes[index(x+a,y-b)]=tone(173-t*light,166,174);
                }
            }
        }
    }
    return strokes;
}

export function dirt(source,id,n,seed) {
    const {pixels} = source;
    const tracks = id===25 ? wheel(n) : null;
    const stones = pixels.some(fleck) ? scatter(pixels) : null;
    const turf = pixels.some(green) ? grass(source,n,seed) : null;
    const bank = turf && pixels.some(earth) ? mask(pixels,green) : null;
    const blades = bank && shoots(bank,brush(seed));
    const gravelLayer = chips[seed%chips.length];
    const tint = guide(source,144,134,147);
    const mud = id===149 || (id>=134 && id<=145);
    return (x,y) => {
        const i=index(x,y), p=(y%32)*32+x%32;
        const accent=stones && stones[p];
        if (accent>1) return accent;
        let fringe=0;
        if (turf) {
            if (!bank) return accent ? 174 : turf(x,y);
            if (blades[i]) return blades[i];
            // Let the existing blade tips lean over the lip. The dark
            // contact band breaks up where grit and bare roots poke through.
            const blade=clamp((170-meadow(x,y))*0.073,-0.12,0.29);
            const cover=bank[p]+edge[i]+blade;
            if (cover>0.47) return tone(turf(x,y)+1.5*ramp(cover,0.81,0.47),165,175);
            fringe=ramp(cover,0.14,0.47);
        }
        const wear=tracks ? tracks(p,i) : 0;
        const value=soil[i]+(mud ? 0.4 : 0)+wear+fringe*1.9;
        const chip=common[i] || gravelLayer[i];
        if (chip && wear<0.82 && fringe<0.65) return chip;
        const detail = id===23 && n>=18 ? 0.96 : tracks ? 0.18 : 0.51;
        return accent ? 147 : tone(value+detail*tint(x,y),138,147);
    };
}
