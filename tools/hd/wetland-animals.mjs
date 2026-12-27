// SPDX-License-Identifier: GPL-2.0-or-later
import {mix,light} from './portraits.mjs';
import {surface,clamp,finish,eye,noise,oval,bell,fract} from './husbandry.mjs';
const {abs,hypot,sin,floor,min,max}=Math;

// A row of raised scales catches the light at its leading edge. Offset
// successive rows to avoid a square grid along bends in the back.
function scales(u,v,size) {
    const line=v/size;
    const a=fract(u/(1.26*size)+0.5*(floor(line)&1))-0.5;
    const b=fract(line)-0.44;
    const d=hypot(a,b-0.43*a*a);
    return 22*bell((d-0.3)/0.17)-17*bell((d-0.52)/0.097)-16*(a+b);
}
function gator(source,n) {
    // The paired chartreuse marks identify the brow in every swimming
    // and walking pose. A side view has only the near mark.
    const first=source.pixels.indexOf(64),side=n===13 || n===29;
    const ax=first%source.w+(side?0.5:3.5),ay=floor(first/source.w)+0.5;
    const sample=surface(source,c=>{
        if(!c) return 2;
        if(c===15 || c>=119) return 3;
        if(c<30) return 4;
        return c<59?5:1;
    });
    // Follow the main column of green scales through the tail. The feet
    // have little weight so they cannot move the middle ridge sideways.
    const spine=Array.from({length:source.h},(_,y)=>{
        let sum=0,count=0;
        for(let j=max(0,y-2);j<=min(y+2,source.h-1);j++)for(let i=0;i<source.w;i++) {
            const c=source.pixels[j*source.w+i];
            if(c<64 || c>72) continue;
            const weight=(73-c)**2*bell((j-y)/1.71);
            count+=weight;sum+=(i+0.5)*weight;
        }
        return count?sum/count:ax;
    });
    return (i,j)=>{
        const s=sample(i,j);
        if(!s) return -1;
        const x=(i+0.5)/8,y=(j+0.5)/8;
        const k=floor(y),t=fract(y);
        const dx=x-ax,dy=y-ay,back=(n>=16?-1:1)*dy;
        const u=x-spine[k]*(1-t)-spine[min(k+1,source.h-1)]*t;
        const grain=12*(noise(x*3,y*3)-0.5);
        let c;
        if(s.mat===2) c=0x121f13;
        else if(s.mat===3) c=light(0xede1bc,grain-16*s.boundary);
        else if(s.mat===4) c=mix(0x6c1f1a,0xda5540,clamp((29-s.shade)/6));
        else if(s.mat===5) c=light(0x908139,scales(x,y,1.21)-9*s.slope);
        else {
            const shade=clamp((72.04-s.shade)/5.33);
            c=mix(0x162b18,0x739f42,shade);
            // Double file of dorsal scutes tapering into the tail.
            const width=1-0.51*clamp((back-20)/16);
            const ridge=abs(u)/width;
            const plate=fract(back*0.39+0.042*ridge);
            const peak=clamp((back-1)/2.3)*bell((ridge-1.43)/1.2);
            const lightEdge=57*bell((plate-0.26)/0.15)-34*bell((plate-0.85)/0.19);
            const shield=lightEdge+26*bell((ridge-1.12)/0.32)-18*bell((ridge-1.98)/0.39);
            c=light(c,grain+0.6*scales(u,back,1.04)+peak*shield-14*s.slope);
            if(!side && back<0) {
                c=light(c,21*oval(dx,back+3,1.64,4.37)
                    -24*oval(abs(dx)-2.36,back+4.3,0.34,2.06));
            }
        }
        const brow=side?dx:abs(dx)-2.83;
        if(abs(dy)<2.6) {
            c=eye(c,brow,dy,0.91,0xeebe43);
            if(hypot(brow,dy)<0.57 && abs(brow)<0.13) c=0x161806;
        }
        if(!side && (n%16)<3) c=light(c,-53*oval(abs(dx)-0.86,back+6.24,0.41,0.62));
        return mix(c,0x111d12,0.79*s.edge);
    };
}

const snakeHead={
    0:[3.4,3.4],1:[4,3.4],2:[2.6,3.4],3:[5,2.7],4:[4.8,3.2],5:[6,3.1],
    6:[3,3.5],16:[3.2,21.4],17:[4,21.6],18:[2.6,21.6],19:[2.2,10.7],
    20:[2.2,12.6],21:[3.9,11.7],22:[3,24.5]
};
function snake(source,n) {
    const sample=surface(source,c=>!c?2:c===15?3:c===25?4:c>=167?5:1);
    const head=snakeHead[n];
    return (i,j)=>{
        const s=sample(i,j);
        if(!s) return -1;
        const x=(i+0.5)/8,y=(j+0.5)/8;
        const lean=0.42*sin(0.53*y);
        let c;
        if(s.mat===2) c=0x182812;
        else if(s.mat===3) c=0xf2dcbd;
        else if(s.mat===4) c=0xc83c34;
        else {
            c=s.mat===5?mix(0x4c5b26,0xa2b35b,clamp((174-s.shade)/6)):
                mix(0x205328,0x51a354,clamp((71-s.shade)/5));
            const spots=bell((fract(0.26*y+0.1*x)-0.5)/0.19);
            c=light(c,0.7*scales(x+lean,y,0.81)-29*spots-13*s.slope);
        }
        if(head) c=eye(c,abs(x-head[0])-1.12,y-head[1],0.51,0xe2b04e);
        return finish(c,s);
    };
}

// Some fish frames are only a splash, including the one-pixel resting
// ripple. Retain the small footprints instead of inventing visible fins.
function fish(source,n) {
    const sample=surface(source,c=>!c?2:c>=73?3:1);
    return (i,j)=>{
        const s=sample(i,j);
        if(!s) return -1;
        const x=(i+0.5)/8,y=(j+0.5)/8;
        const a=x-source.w/2,b=n<16?y:source.h-y;
        if(s.mat===3) {
            const ripple=hypot(a,b-source.h*0.49);
            const c=mix(0x254797,0xc7ecfd,clamp((80-s.shade)/7));
            return light(c,22*sin(5.4*ripple)-13*s.slope);
        }
        let c=s.mat===2?0x15332d:mix(0x157742,0xa1df8f,clamp((72-s.shade)/11));
        c=light(c,scales(a,b,0.92)+13*bell(a/1.17));
        if(n%16===5 || n%16===13)
            c=eye(c,a-(n%16===5?1.56:0.3),b-2.72,0.54,0xf5ce51);
        return finish(c,s);
    };
}
export function wetlandAnimal(source,id,n) {
    // BG reuses the closed-jaw step at the end of the snap, and
    // the same submerged pixel for both directions of the fish.
    if(id===492) return gator(source,n===25?17:n);
    if(id===530) return snake(source,n);
    return fish(source,n===17?1:n);
}
