// SPDX-License-Identifier: GPL-2.0-or-later
import {light,mix} from './portraits.mjs';
import {surface,finish,clamp,noise,oval,bell} from './husbandry.mjs';
const {abs,min,max,hypot,sin,floor}=Math;

// The edge of the acidic trail contains several *different* original
// transforms. Leave them to Exult, including the pools in the curled poses.
export function slug(src,n) {
    const sample=surface(src,c=>c>=247?0:!c?2:c===67?3:1,
        c=>c===15?0:c===16?0.17:c===88?0.29:c>=102?0.11+0.08*(c-102):0.29+0.118*(c-73));
    const curled=n%16===13;
    // Track the crest from the solid body only, excluding the tail of slime.
    const {w,h,pixels}=src;
    const centers=Array.from({length:h},(_,j)=>{
        let sum=0,k=0;
        for(let i=0;i<w;i++) {
            const c=pixels[j*w+i];
            if(c && c<247) {sum+=i+0.5;k++;}
        }
        return k?sum/k:0;
    });
    return (i,j,index)=>{
        if(index>=247) return -1;
        const s=sample(i,j);
        if(!s) return -1;
        if(s.mat===2) return 0x261933;
        if(s.mat===3) return 0x76952b;
        const x=(i+0.5)/8,y=(j+0.5)/8;
        const k=floor(y),center=centers[k]+0.5*(y-k-0.5)
            *(centers[min(k+1,h-1)]-centers[max(0,k-1)]);
        const u=curled?hypot(x-w*0.55,y-h*0.53)-8:x-center;
        const v=curled?y:(n<16?y:h-y);
        const r=u+0.23*sin(0.85*v);
        let c=mix(mix(0xfff6dc,0xd2b1cf,s.shade*2),0x4d50bc,(s.shade-0.42)*1.72);
        c=mix(c,0x879dea,0.46*bell((u-1.86)/1.4));
        const shine=bell((r+1.28)/0.57)*(0.58+0.42*sin(0.8*v));
        const folds=bell((sin(2.5*v+0.16*u*u)+1)/0.32)*clamp(abs(u)*0.45-0.41);
        const wet=bell((noise(u*1.3,v*1.1)-0.81)/0.13);
        return light(c,48*shine-16*folds+16*wet-16*s.slope-18*s.boundary);
    };
}

// Slime_actor uses four connection bits, N/E/S/W, with two variants
// per mask. Use the hotspot to recover the 16 by 16 footprint from the
// cropped frame. A shared profile keeps adjacent ends the same color
// and thickness even when the two actors change variant independently.
function junction(x,y,mask) {
    const d=min(mask&1?y:16,mask&2?16-x:16,mask&4?16-y:16,mask&8?x:16);
    if(d>=1.88) return;
    const t=d===y||d===16-y?x:y;
    const u=t-8;
    const edge=abs(u)-5.91;
    let color=mix(0x384622,0xa6a43a,clamp(0.48-u*0.089));
    color=mix(color,0xd8c434,0.73*bell((u+3.2)/1.13));
    color=light(color,37*bell((u+3.6)/0.34)-11*bell((u-4.38)/0.68));
    if(edge>-0.69) color=0x21250e;
    return {color,edge,weight:clamp(1.11-d*0.59)};
}
export function slime(src,n) {
    const sample=surface(src,c=>!c?2:1,c=>c===15?1.44:c<=4?1.14:c<=55?0.9-(c-49)*0.041:(176-c)*0.071);
    return (i,j)=>{
        const x=(i+0.5)/8+15-src.left,y=(j+0.5)/8+15-src.above;
        const join=junction(x,y,n>>1);
        if(join && join.weight===1) return join.edge>=0?-1:join.color;
        const s=sample(i,j);
        if(!s) return -1;
        const l=s.shade;
        const v=noise(x*0.77,y*0.77);
        let c=mix(mix(0x26341b,0x829037,l*1.54),0xe9ce2f,(l-0.65)*2.36);
        c=mix(c,0xfff4b0,(l-1.03)*3.92);
        const lens=bell((v-0.77)/0.052)-0.73*bell((v-0.66)/0.058);
        c=s.mat===2?0x192111:light(c,27*lens+10*(v-0.5)-9*s.boundary-13*s.slope);
        if(!join) return c;
        if(join.edge>0 && join.weight>0.5) return -1;
        return mix(c,join.color,join.weight);
    };
}

export function splash(src) {
    const sample=surface(src,c=>c?1:2,c=>c===15?1.4:c===4?1.06:
        c<=54?0.69:c>=201?(206-c)/7:(174-c)/10);
    return (i,j)=>{
        const s=sample(i,j);
        if(!s) return -1;
        if(s.mat===2) return 0x192111;
        let c=mix(0x414d16,0xe3d52c,(s.shade-0.18)*1.15);
        c=mix(c,0xfff9c1,(s.shade-0.88)*2.3);
        return finish(light(c,33*bell((s.shade-1)/0.076)-18*s.slope),s);
    };
}

export function corpser(src) {
    // The mound, the stem and the row of crimson hooks all have distinct
    // ramps. Preserve the bare patch of earth in the resting frame.
    const sample=surface(src,c=>!c?2:c<30?3:c<100?1:c>=167?5:4);
    return (i,j)=>{
        const s=sample(i,j);
        if(!s) return -1;
        const x=(i+0.5)/8-src.left,y=(j+0.5)/8-src.above;
        if(s.mat===2) return light(0x13170c,-7*s.slope);
        let c;
        if(s.mat===1) {
            const u=clamp((71.8-s.shade)/5.1);
            c=mix(mix(0x102d17,0x368a1d,u*1.5),0xa4d059,(u-0.64)*2.3);
            c=light(c,8*sin(5*x+1.6*sin(y))+18*(noise(x*2,y*0.89)-0.5)-19*s.slope);
        } else if(s.mat===3) {
            c=mix(0x8a1220,0xf96838,(25.7-s.shade)*0.27-0.32*s.slope);
        } else {
            c=s.mat===4?mix(0x38200f,0xc7975c,(147-s.shade)/9):
                mix(0x232718,0x766c30,(175-s.shade)/5);
            c=light(c,52*(noise(x*2.7,y*2.7)-0.5)-12*s.slope);
        }
        return finish(c,s);
    };
}
