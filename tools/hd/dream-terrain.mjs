// SPDX-License-Identifier: GPL-2.0-or-later
// The Dream Realm straddles x=3071/0. Flat banks and the larger ledges
// both contain rock, sky and individual stars in the same source frame.
import {mask} from './dirt.mjs';
import {caveGround,caveSpan} from './cave-floors.mjs';
import {noise,clamp,bell} from './husbandry.mjs';
import {light} from './portraits.mjs';

const {abs,min,max,hypot,sin,cos,round,floor}=Math;
const stone=c=>c>=137&&c<=147;
const blue=c=>c>=73&&c<=87;
const tone=(t,a,b)=>min(b,max(a,round(t)));

// Project each star from its original center. A cross has one bright
// core and dimmer arms. Keep isolated blue points and live sparks.
function sky({pixels,w=8,h=8}) {
    const width=w*4,lum=new Float32Array(width*h*4);
    for(const [k,c] of pixels.entries()) {
        if(!blue(c))continue;
        const x=k%w,y=floor(k/w);
        if(c>77&&[k-1,k+1,k-w,k+w].some(i=>pixels[i]>=73&&pixels[i]<=77))continue;
        const size=c<=77?10:4;
        for(let j=-size;j<size;j++)for(let i=-size;i<size;i++) {
            const u=x*4+2+i,v=y*4+2+j;
            if(u<0||v<0||u>=width||v>=4*h)continue;
            const a=abs(i+.5),b=abs(j+.5),r=hypot(a,b);
            const glow=c<=77?1.36*bell(r/2.13)+.4*bell(r/5.6)+
                .9*bell(min(a,b)/.85)*max(0,1-max(a,b)/size):
                (1.25-.09*(c-80))*bell(r/1.46);
            lum[v*width+u]+=glow;
        }
    }
    return (x,y)=>{
        const value=lum[(y%(4*h))*width+x%width];
        return value<.046?0:tone(87-7.9*value,73,87);
    };
}

function bank(src,n,seed) {
    const star=sky(src),coverage=mask(src.pixels,stone);
    // Do not let blue and black sky pixels turn into pebbles on the lip.
    const earth=caveGround({pixels:src.pixels.map(c=>stone(c)?c:146)},n,seed);
    return {tiles:caveSpan,sample:(x,y)=>{
        const k=(y&31)*32+(x&31),v=coverage[k];
        if(!v)return star(x,y);
        const edge=v+.47*v*(1-v)*(noise(x*.25,y*.25)-.5);
        if(edge<.5)return star(x,y);
        return tone(earth(x,y)+2.3*bell((edge-.55)/.11)-1.9*bell((edge-.8)/.12),137,147);
    }};
}

export function dreamTerrain(src,id,n,seed) {
    const {pixels}=src;
    if(id===63&&(n>=16&&n<=19||n===28||n===29||n===31)) {
        const star=sky(src);
        return {tiles:1,highColors:true,sample:(x,y,c)=>{
            if(c>=224&&c!==255&&(x&3)>=1&&(x&3)<=2&&(y&3)>=1&&(y&3)<=2)return c;
            return star(x,y);
        }};
    }
    if(id===75||id===77||id>=80&&id<=83)
        return pixels.some(Boolean)?bank(src,n,seed):null;
    if(id===40&&(n===1||n===3)) {
        const slab=mask(pixels,c=>c||133),rim=mask(pixels,c=>c===0);
        return {sample:(x,y)=>{
            const k=(y&31)*32+(x&31);
            return rim[k]>.5?0:tone(slab[k]+2*noise(x*.44,y*.44)-1,120,133);
        }};
    }
    return null;
}

// Four-tile cliff faces use the same blue points as the flat path.
// Interpolate the rock height separately so stars never tint the soil.
export function dreamLedge(src,palette) {
    const {pixels,w,h}=src,star=sky(src);
    const at=(x,y)=>pixels[min(h-1,max(0,y))*w+min(w-1,max(0,x))];
    return (i,j)=>{
        const x=(i-3.5)/8,y=(j-3.5)/8,a=floor(x),b=floor(y);
        let cover=0,depth=0,slope=0;
        for(let v=b;v<=b+1;v++)for(let u=a;u<=a+1;u++) {
            const c=at(u,v);
            if(!stone(c))continue;
            const t=(1-abs(x-u))*(1-abs(y-v));
            cover+=t;depth+=t*(147-c);slope+=t*(147-c)*(u+v-x-y);
        }
        if(cover<.5)return palette.readUIntBE(star(i>>1,j>>1)*3,3);
        const grit=noise(.31*i,.31*j)-.5;
        const vein=sin((i-j)*.18+2*sin(.064*j)+.71*cos(.08*i)+.32*grit);
        const ink=tone(147-depth/cover,137,147);
        return light(palette.readUIntBE(ink*3,3),17*slope+16*grit+
            12*bell((vein-.2)/.18)-21*bell(vein/.16)-44*(1-cover));
    };
}
