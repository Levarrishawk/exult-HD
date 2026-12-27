// SPDX-License-Identifier: GPL-2.0-or-later
// Aram-Dol's Lair and the spider caves reached across the map seam.
import {liche} from './bones.mjs';
import {carving} from './fawn-stone.mjs';
import {floorBrush} from './floors.mjs';
import {bell,clamp,noise,oval,surface} from './husbandry.mjs';
import {light,mix} from './portraits.mjs';
import {relief} from './relief.mjs';

const {abs,atan2,cos,floor,hypot,sin}=Math;

export function lairPeer(id,n) {
    if(id===892&&n===1)return [762,2];
}

// The small grey highlight travels with the abdomen, independently of
// the human torso and the spread of the legs. Centre the shell on it.
function manspider(src,palette) {
    let cx=0,cy=0,count=0;
    for(const [k,c] of src.pixels.entries()) {
        if(c<124||c>126)continue;
        cx+=k%src.w+.5;
        cy+=floor(k/src.w)+.5;
        count++;
    }
    cx=count?cx/count:src.w/2;
    cy=count?cy/count:src.h/2;
    const sample=surface(src,c=>{
        if(!c)return 1;
        if(c>=124&&c<=133)return 2;
        if(c>=149&&c<=162||c===192)return 3;
        if(c>=64&&c<=72)return 4;
        if(c===28||c===29)return 5;
        return 6;
    },c=>palette[3*c+1]);
    return (i,j)=>{
        const s=sample(i,j);
        if(!s)return -1;
        const u=(i+.5)/8-cx,v=(j+.5)/8-cy;
        const d=hypot(u,v),a=atan2(v,u),grain=noise(3*u,3*v)-.5;
        if(s.mat===1)return light(0x100d16,9*s.edge+5*grain);
        if(s.mat===4)return light(0x49c91b,63*bell((s.slope+.3)/.25)-52*s.boundary);
        if(s.mat===5)return light(0x881912,65*bell((s.slope+.33)/.2)-31*s.boundary);
        const shade=14*grain-23*s.slope-24*s.boundary;
        if(s.mat===2) {
            const t=clamp((s.shade-9)/132);
            const shell=mix(mix(0x151323,0x484355,t*1.86),0x958894,(t-.53)*2.12);
            const ridges=cos(3.7*d+.8*sin(8*a));
            const hairs=sin(41*a+1.4*d+noise(u,v)*3);
            return light(shell,shade+6*ridges+12*hairs*bell((d-9)/3)
                +46*oval(u+.6,v+.6,2.1,1.6)+24*bell((d-8.2)/.24)*bell((a+2)/.92));
        }
        if(s.mat===3) {
            const flesh=mix(0x402d34,0xe4cebb,clamp((s.shade-26)/176));
            return light(flesh,shade+8*sin(u+v*1.4)+6*noise(u,v));
        }
        const hair=mix(0x351612,0xab5321,clamp(s.shade/86));
        const strands=5.7*u+1.4*v+4*noise(u*.85,v*.36)+1.7*sin(.84*v);
        return light(hair,shade+11*sin(strands)+6*cos(2.1*strands));
    };
}

// Keep the original live palette indices through the axe's pommel, the
// gauntlets and the armour. Only the stationary metal takes the engraving.
function treasure(src,palette) {
    const metal=relief(src,palette);
    return (i,j,c)=>{
        if(c>=224&&c!==255)return {slot:c,color:palette.readUIntBE(3*c,3)};
        const s=metal(i,j);
        if(!s)return -1;
        const x=(i+.5)/8,y=(j+.5)/8;
        const base=light(s.color,.44*s.slope-28*s.edge+9*(noise(x*4,y*4)-.5));
        if(!c||c===255)return base;
        if(c<=12) {
            const bead=sin(2.4*(x+y));
            return light(mix(base,0xf3a322,.18),15*bead+38*bell((bead-.87)/.13));
        }
        if(c>=118&&c<=131) {
            const glint=x+.61*y+.8*sin(.72*y);
            return light(mix(base,0x95badc,.14),49*bell(sin(.48*glint)/.15)
                +6*cos(9*glint)+29*bell((s.lum-201)/13));
        }
        return base;
    };
}

function plate(src,palette) {
    const stone=relief(src,palette);
    return (i,j,c)=>{
        if(c===255)return -1;
        const s=stone(i,j);
        if(!s)return palette.readUIntBE(3*c,3);
        const x=(i+.5)/8,y=(j+.5)/8;
        const rim=Math.min(x,y,src.w-x,src.h-y);
        const lip=bell((rim-1.35)/.32)-.72*bell((rim-1.91)/.24);
        const grit=21*(noise(3*x,3*y)-.5)+12*(noise(x,y)-.5);
        return light(s.color,(src.n%2?-26:26)*lip+grit+.35*s.slope-26*s.edge);
    };
}

export function lairShape(src,palette) {
    const {id,n}=src;
    // Leave the fallen crown and the tips of the spider legs intact.
    if(id===981)return {surface:'solid',sample:liche(src,n,id)};
    if(id===979)return {surface:'solid',sample:manspider(src,palette)};
    if(id===990||id===1001||id===666)
        return {surface:'solid',sample:treasure(src,palette),highColors:id!==666};
    if(id===886)return {surface:'ground',sample:plate(src,palette)};
    if(id===186&&n>=15&&n<=18)
        return {tint:true,sample:floorBrush(src,id,n,src.hash)};
    if(id===854&&n===8) {
        const cat=carving(src,palette);
        return {surface:'solid',sample:(i,j,c)=>c===237?
            {slot:c,color:palette.readUIntBE(3*c,3)}:cat(i,j)};
    }
    return null;
}
