// SPDX-License-Identifier: GPL-2.0-or-later
// Monitor uses separate shapes for the walks, the kerbs and their mitres.
// All three are sampled in chunk coordinates so the bond crosses tile seams.
import {brush} from './materials.mjs';
import {cobbles, guide, meadow, noise, roadTiles} from './terrain.mjs';
import {mask} from './dirt.mjs';

const {abs, floor, max, min, round, sin, exp} = Math;
const size=roadTiles*32;
const random=brush(0xb71c731);
const wash=noise(size,13,random), chips=noise(size,83,random), pores=noise(size,217,random);
const grit=Float32Array.from({length:size*size},()=>random()-.5);
const batch=Float32Array.from({length:16*32},()=>random()*2-1);
const tone=(v,a,b)=>max(a,min(b,round(v)));
const bell=(v,w)=>exp(-((v/w)**2));
const sample=(x,y)=>(y&31)*32+(x&31);
const grain=(x,y)=>grit[(y&(size-1))*size+(x&(size-1))];

// The first row starts halfway along a brick. Erode the four corners
// independently and leave a thin band of lime between the fired faces.
function brick(x,y,shade) {
    const u=x+((y&16)?0:16), a=(u&31)+.5, b=(y&15)+.5;
    const dx=min(a,32-a), dy=min(b,16-b);
    const fleck=grain(x,y), chip=chips(x,y), pore=pores(x,y);
    const key=((y>>4)&31)*16+((u>>5)&15);
    const d=min(dx,dy)-max(0,3.8-max(dx,dy))*.48 +.51*fleck+.45*pore-.74*chip;
    const lip=dx<dy?(a<16?1:-1):(b<8?1:-1);
    const color=110.3+1.88*batch[key]+1.11*wash(x,y)+.95*chip+1.05*pore+2.3*fleck
        -shade*.43 +.49*sin(.52*a+.22*b+3*chip);
    const bevel=lip*(3.7*bell(d-2.2,.82)+.96*bell(d-3.5,1.7));
    if (d<.88) return tone(103.4+1.5*chip+2*fleck,100,117);
    return tone(color+bevel-3.9*bell(d-.8,.71)-3.1*max(0,4*pore-2.9),100,117);
}

function walkway(src,n) {
    const shade=guide(src,186,181,189);
    // A worn paving tile exposes earth through its lower right corner.
    const missing=n===6 && mask(src.pixels,c=>c>=140 && c<=145);
    return (x,y)=>{
        if (missing) {
            const lip=missing[sample(x,y)]+.15*chips(x,y)+.08*grain(x,y);
            if (lip>.47) return tone(143+wash(x,y)+1.4*pores(x,y)+2*grain(x,y)+
                2.3*bell(lip-.53,.16),140,146);
        }
        return brick(x,y,shade(x,y));
    };
}

function mitre(src,n) {
    const shade=guide(src,186,181,189), curb=cobbles(src,2);
    return (x,y)=>{
        const u=(x&31)+.5, v=(y&31)+.5;
        const d=[u-v,v-u,32-u-v,u+v-32][n-16]*Math.SQRT1_2
            +.44*chips(x,y)+.45*grain(x,y);
        if (d>1.25) return brick(x,y,shade(x,y));
        if (d>-.65) return tone(130+2*grain(x,y),129,132);
        return tone(curb(x&(size-1),y&(size-1))+(n===16||n===19?2:-2)*bell(d+2,1),118,132);
    };
}

// Fractured sandstone near the ruins. Follow the tufts in each frame,
// keeping exposed turf on the same grass field as the adjoining meadow.
function overgrown(src) {
    const turf=mask(src.pixels,c=>c<180);
    const shade=guide(src,215,209,223);
    return (x,y)=>{
        const u=(x&31)+.5,v=(y&31)+.5;
        const p=pores(x,y), g=grain(x,y), c=chips(x,y);
        const edge=turf[sample(x,y)]+.17*c+.12*p+.19*g;
        if (edge>.45) return tone(meadow(x,y)-1.8*p+1.7*bell(edge-.49,.15),164,175);
        const d=min(u,v,32-u,32-v,12*(.45-edge))+.63*c+.54*g;
        const side=min(u,v)<min(32-u,32-v)?-1:1;
        return tone(215+.79*shade(x,y)+1.04*wash(x,y)+.87*c+.84*p+1.9*g+
            4*bell(d,.96)+side*2*bell(d-2.1,.88),209,223);
    };
}

export function monitorPaving(src,id,n) {
    if (id===18 && n>=4 && n<=7) return {sample:walkway(src,n),tiles:roadTiles,tint:true};
    if (id===62 && n>=16 && n<=19) return {sample:mitre(src,n),tiles:roadTiles,tint:true};
    if (id===1 && n>=16 && n<=31 || id===62 && n>=20 && n<=23)
        return {sample:overgrown(src),tiles:roadTiles};
    if (id===1 && n>=11 && n<=14) {
        const shade=guide(src,120,118,122);
        return {tiles:roadTiles,sample:(x,y)=>{
            const u=x&31,v=y&31,d=min(u,v,31-u,31-v);
            return tone(120.2+shade(x,y)+wash(x,y)+pores(x,y)+1.7*grain(x,y)+
                4*bell(d,.94),118,126);
        }};
    }
    return null;
}
