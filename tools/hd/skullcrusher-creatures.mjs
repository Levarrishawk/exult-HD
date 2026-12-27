// SPDX-License-Identifier: GPL-2.0-or-later
import {light,mix} from './portraits.mjs';
import {bell,clamp,finish,grain,nap,noise,surface} from './husbandry.mjs';
import {ramp,scales,slit} from './wyrm-hide.mjs';

const {abs,sin,cos,hypot,floor}=Math;
const frost=[0x102148,0x4578bf,0xe5f9ff];

// In the original animation the two red features at the end of the
// muzzle move together. Register the eyes behind them on the skull.
function dragon(src) {
    const {w,n,pixels}=src;
    const snout=pixels.indexOf(20);
    const front=n>=16;
    const a=snout%w+.5-(front?1:0),b=floor(snout/w)+.5+(front?-6:4);
    const sample=surface(src,c=>c===0?2:c===15||c>=118&&c<134?3:
        c>=152?4:c<59?5:1,c=>c===15?118:c);
    return (i,j)=>{
        const s=sample(i,j);
        if(!s)return -1;
        const x=(i+.5)/8-a,y=(j+.5)/8-b;
        const relief=22*s.slope-16*s.boundary;
        let c=0x071128;
        if(s.mat===1) {
            const u=.91*x+.34*y,v=.95*y-.33*x;
            const t=clamp((86-s.shade)/13);
            c=light(ramp(frost,t),relief+.87*scales(u,v)+14*bell((t-.83)/.12));
        }
        if(s.mat===3)c=light(mix(0x353959,0xfff8e6,(132-s.shade)/14),relief+7*sin(3*x-y));
        if(s.mat===4)c=light(0x706164,relief);
        if(s.mat===5)c=light(s.shade<23?0xd64227:s.shade<31?0x0e1837:0xad623c,relief);
        if(snout>=0&&s.cover>.72) {
            const d=abs(x)-1.75;
            c=slit(c,d,y-.31*d,1.09,.84);
        }
        return mix(c,0x0b1631,.88*s.edge);
    };
}

// Catch the light along the boundaries between the ice creature's
// plates. Keep the small green eye pixels on the moving head.
function crystal(src) {
    const sample=surface(src,c=>c===0?2:c===63?3:1,c=>c===15?1:(85-c)/12);
    return (i,j)=>{
        const s=sample(i,j);
        if(!s)return -1;
        if(s.mat===2)return 0x0b1832;
        if(s.mat===3)return light(0x71eeb8,45*s.slope-23*s.boundary);
        // Anchor the ice planes to the creature's feet so trimming
        // different poses does not move the highlights across the body.
        const x=(i+.5)/8-src.left,y=(j+.5)/8-src.above;
        const u=.18*x+.086*y,v=.19*y-.054*x;
        const row=floor(v),col=floor(u+.37*row);
        const a=u+.37*row-col,b=v-row;
        const slope=(row+col)&1?a-b:a+b-1;
        const edge=Math.min(a,1-a,b,1-b,abs(slope)*.75);
        const plane=sin(2.65*col+3.92*row+(slope<0?2.1:0));
        const glint=bell(edge/.034)*(.35+.65*noise(.64*u,.86*v));
        const t=clamp(s.shade+.13*s.slope);
        return light(ramp(frost,t),62*glint+19*plane+8*(b-a)-29*s.boundary-37*s.edge);
    };
}

// 233-239 are live fire. Every source cell retains its palette command
// at the center and along a thin wick. Between wicks, shade the flame.
function elemental(src,palette) {
    const sample=surface(src,c=>c>=233?1:c===0?2:3,
        c=>c>=233?(239-c)/6:palette.readUIntBE(3*c,3)>>8&255);
    return (i,j,index)=>{
        const x=(i+.5)/8,y=(j+.5)/8;
        const lick=sin(x*2.6+1.7*sin(.79*y+.32*x)+.35*y);
        if(index>=233&&index<=239&&((i&7)===(j&7)||abs(lick)>.77))
            return {slot:index,color:palette.readUIntBE(3*index,3)};
        const s=sample(i,j);
        if(!s)return -1;
        if(s.mat===2)return 0x430b05;
        const t=s.mat===1?.12+.92*s.shade:s.shade/470;
        const heat=clamp(t+.14*lick+.23*(noise(x*1.68,y*.57)-.5)-.25*s.edge);
        const base=mix(0x8b1004,0xff7020,heat*1.85);
        return mix(base,0xfff9a6,(heat-.49)*2);
    };
}

function wilderness(src,palette) {
    const gremlin=src.id===363,wild=src.id===334;
    const sample=surface(src,c=>{
        if(c===0)return 2;
        if(gremlin)return c===63?4:c>=118||c===15?3:1;
        if(wild)return c>=200||c===69||c===70?1:c>=93&&c<=98?3:4;
        return c>=118&&c<=133?3:c>=180&&c<=191?4:1;
    },c=>palette.readUIntBE(c*3,3)>>8&255);
    return (i,j)=>{
        const s=sample(i,j);
        if(!s)return -1;
        const u=(i-j)/11.31,v=(i+j)/11.31;
        const folds=sin(u*2.45+.72*sin(.94*v+.74*u));
        const t=clamp(.09+s.shade/238+.056*s.slope);
        let c=0x150f1b;
        if(gremlin) {
            if(s.mat===4)return 0x4df483;
            if(s.mat===1)c=light(mix(0x521550,0xf17bce,t),16*folds);
            if(s.mat===3)c=mix(0x8d87be,0xfffaf4,t);
        } else if(wild) {
            if(s.mat===1)c=light(mix(0x25311c,0xb0cc50,t),18*folds+1.6*nap(u,v));
            if(s.mat===3)c=light(0x602244,11*folds);
            if(s.mat===4)c=mix(0x64201d,0xe79b46,t);
        } else {
            if(s.mat===3)c=light(mix(0x393538,0xceccc0,t),1.86*nap(u,v));
            if(s.mat===4)c=mix(0x412422,0xb78b6f,t);
            if(s.mat===1)c=light(mix(0x251820,0xad8051,t),19*folds+12*(grain(i,j)-.5));
        }
        return finish(c,s);
    };
}

export function skullCreature(src,palette) {
    if(src.id===861)return {sample:elemental(src,palette),surface:'lit'};
    if(src.id===968)return {sample:crystal(src),actor:true};
    if(src.id===877)return {sample:dragon(src),actor:true};
    if([334,363,494].includes(src.id))return {sample:wilderness(src,palette),actor:true};
    return null;
}
