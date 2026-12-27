// SPDX-License-Identifier: GPL-2.0-or-later
// Fawn's quays use the sea and marble ramps on the same indexed sheet.
// All distances here are display pixels at 4x.
import {coast} from './coast.mjs';
import {mask,dirt} from './dirt.mjs';
import {floorBrush} from './floors.mjs';
import {grassTiles,noise} from './terrain.mjs';
import {brush} from './materials.mjs';
import {bell,grain} from './husbandry.mjs';

const {abs,min,max,round,floor,sin,PI}=Math;
const water=c=>c>=73&&c<=87;
const side=32*grassTiles;
const marble=v=>v>223.8?118:max(208,min(223,round(v)));
const joint=d=>-5.9*bell(d/.95)+1.37*bell((d-1.7)/.78)-.57*bell((d-3.3)/1.45);
const stone=c=>c===15?146:water(c)?154:c;

// Continue the mineral grain across a whole chunk, independently of
// which coping, half-block or diagonal was used to finish a bank.
function limestone() {
    const rng=brush(0xfaceca1),cloud=noise(side,6,rng),fold=noise(side,19,rng);
    const texture=new Float32Array(side*side);
    for(let y=0;y<side;y++)for(let x=0;x<side;x++) {
        const a=cloud(x,y),b=fold(x,y);
        const vein=sin(2*PI*(x*3-y*5)/side+3.2*a+1.2*b+.19*rng());
        texture[y*side+x]=.74*a+.52*b+1.05*(rng()-.5)-1.35*bell(vein/.14);
    }
    return texture;
}
const field=limestone();

function walkway(source,n) {
    const relief=mask(source.pixels,stone);
    return (x,y)=>{
        x%=side;y%=side;
        const u=x%32+.5,v=y%32+.5;
        const a=field[y*side+x];
        // The main running bond is interrupted by large single slabs.
        if(n===4) {
            const row=y>>4,p=(x+16*(row&1))%32+.5;
            const d=min(p,32-p,v%16,16-v%16);
            return marble(221.73+joint(d)+a+1.9*(grain(floor((x+16*(row&1))/32)%8,row)-.5));
        }
        if(n===5)return marble(222.18+joint(min(u,v,32-u,32-v))+.9*a);
        // Some edge pieces contain only half a course of the check.
        const block=n===20?v<16:n===21?v>=16:n===22?u>=16:n===23?u<16:false;
        const d=block?min(u,v,32-u,32-v):min(u%16,v%16,16-u%16,16-v%16);
        const base=relief[(y&31)*32+(x&31)];
        const check=((x>>4)^(y>>4))&1;
        return marble((block?222:check?219:217.4)+a+joint(d)-.31*(base-(block?150:154)));
    };
}

function bank(source,id,n,seed) {
    const {pixels}=source;
    const wet=mask(pixels,water),level=mask(pixels,stone);
    // Substitute water for stone only in the wave sampler. The normal
    // coast brush would otherwise paint a strip of dirt around each pier.
    const waves=coast({pixels:pixels.map(c=>water(c)?c:81)},id,n,seed);
    const vertical=id===38&&(n&7)===0,horizontal=id===38&&(n&7)>=4&&n<12;
    return (x,y,c)=>{
        x%=side;y%=side;
        const u=x%32+.5,v=y%32+.5,i=(y&31)*32+(x&31);
        const a=field[y*side+x],w=wet[i];
        if(w===1)return waves(x,y,c);
        if(w>=.5) {
            const wave=waves(x,y,c);
            const shadow=bell((w-.82)/.16),lip=bell((w-.55)/.07);
            return min(87,max(73,round(wave+2.3*shadow-3.4*lip)));
        }
        const shade=level[i];
        if(id===14&&n>=4&&n<=7) {
            const d=n===4?u:n===5?v:min(u,v);
            return marble(222.1+a+.72*joint(min(u,v,32-u,32-v))
                -2.8*bell((d-2)/1.9)+1.94*bell((d-22)/1.3)-.25*(shade-151));
        }
        // Diagonal cuts through the top of the quay have the brighter
        // finish of the paving. Only the exposed faces below are shaded.
        if(id===14)return marble(220.23+.8*a-.81*(shade-153)-2.8*w);
        // Separate courses of dressed stone below the water-side lip.
        const depth=vertical?u:horizontal?v:0;
        const t=vertical?v:u;
        const seam=min(t%16,16-t%16);
        const cut=depth?joint(depth)+.59*joint(seam)-2.3*bell((depth-10)/1.1)
            +1.9*bell((depth-13)/1.7)-.083*depth:0;
        const face=id===39?217.7:vertical?218.6:horizontal?217.2:214.6;
        return marble(face+.8*a-.72*(shade-153)+cut-3.6*w);
    };
}

export function fawnPaving(source,id,n,seed) {
    if(id===15)return {tint:true,sample:walkway(source,n)};
    if(id===14&&(n&4)&&n<30||id===38||id===39) {
        if(source.pixels.every(water))return {tint:true,sample:coast(source,id,n,seed)};
        return {tint:true,sample:bank(source,id,n,seed)};
    }
    if(id===36||id===74) {
        // Two cuts of the same parquet stock, along opposite axes.
        const wood=floorBrush(source,17,n,seed);
        return {tiles:16,tint:true,sample:id===36?wood:(x,y)=>wood(y,x)};
    }
    if(id===27&&(n===12||n===13)||id===47&&(n===26||n===27))
        return {tiles:4,tint:true,sample:floorBrush(source,27,n,seed)};
    if(id===23&&n===3)return {sample:dirt(source,id,n,seed)};
    return null;
}
