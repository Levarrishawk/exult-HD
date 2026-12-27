// SPDX-License-Identifier: GPL-2.0-or-later
import {brush} from './materials.mjs';
import {contour} from './figures.mjs';

const {min,max,abs,sin,cos,round,floor} = Math;
const clip = (x,maxValue) => max(-maxValue,min(maxValue,x));

// Keep the actual block joints. Their positions vary where different tower,
// parapet and walkway shapes abut. Use the same daylight direction as the road.
export function limestone(source,n,seed) {
    const random = brush(seed);
    const {pixels,w,h} = source;
    const shade = c => {
        if (c===255 || c===0) return -1;
        if (c>=209) return c-208;
        if (c>=148 && c<=162) return c-148;
        if (c>=118 && c<=133) return c-118;
        return -1;
    };
    const samples = Array.from(pixels,shade);
    const read = (x,y) => x<0 || y<0 || x>=w || y>=h ? -1 : samples[y*w+x];
    const chips = new Float32Array(w*h*16);
    const width=w*4;
    // A few stone chips and a short broken fissure, kept inside each block.
    for (let i=0; i<w*h/34; ++i) {
        const x=floor(random()*width), y=floor(random()*h*4);
        const base=read(x>>2,y>>2);
        if (base<0 || base>10) continue;
        const sign=random()<0.5 ? 1 : -1;
        const length=random()<0.13 ? 9+round(random()*6) : 1+round(random()*2);
        for (let j=0; j<length; j++) {
            const u=x+sign*round(j*0.58+sin(j*1.13)), v=y+j;
            if (u<1 || v>=h*4 || u>=width-1 || abs(read(u>>2,v>>2)-base)>2.3) break;
            chips[u+v*width]=2.15-j*0.07;
            chips[u+1+v*width]=-0.8;
        }
    }
    return contour(source,(x,y,lo,value,slope,ink) => {
        if (shade(ink)<0) return value;
        const streak = sin(0.21*x-0.37*y+sin(y*0.25));
        const grain = random()-0.5;
        const relief = clip(slope,1.9)*0.95;
        const mineral = 0.31*streak + 0.24*cos(x*0.51+y*1.23) + 0.98*grain;
        const rim = sin((x+y)*0.15)*0.28;
        return value + relief + mineral + rim + chips[x+y*width];
    },false);
}

// Timber follows the projected axis of a beam, the verticals on a plank,
// or the long edge of a stair tread. Retain iron pins and dark outlines.
export function joinery(source,id) {
    const upright = id===376 || id===949 || id===361;
    const tread = [385,386,387,973,974].includes(id);
    const wall = id===345 || id===355;
    return contour(source,(x,y,lo,value,slope,ink) => {
        if (lo===118) {
            if (ink>=131) return value;
            return value + 0.48*clip(slope,2) + 0.61*cos(x*1.12-y*0.74);
        }
        if (lo===148) return value+clip(slope,1.3)*0.63;
        if (lo!==102 && lo!==134 && lo!==209) return value;
        const across = tread || id===276 ? x : upright || id===889 ? x-y : wall ? x-y*0.82 : y;
        const along = tread || id===276 || upright ? y : x;
        const growth = across + 0.48*sin(along*0.10+across*0.28) + 0.35*cos(along*0.33);
        const ring = sin(growth*1.64) + 0.55*cos(growth*0.79) + 0.3*sin(along*0.48);
        const score = sin(growth*0.5)>0.975 ? 0.66 : 0;
        return value + ring*(wall ? 0.46 : 0.53) + score + 0.42*clip(slope,2);
    });
}
