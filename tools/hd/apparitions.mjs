// SPDX-License-Identifier: GPL-2.0-or-later
import {light,mix} from './portraits.mjs';
import {bell,clamp,finish,noise,oval,surface} from './husbandry.mjs';
const {hypot,abs,min,max,floor,sin,atan2}=Math;

// A cold core, two curved filaments and a fine rim inside the original
// transformed halo. Derive the center from the sprite rather than its
// hotspot, which is deliberately off center as the wisp bobs around.
export function wisp({w,h}) {
    const flare=w===11,r=flare?3.25:(w-2)*0.5;
    return (i,j,index)=>{
        if(index>=240) return -1;
        const x=((i+0.5)/8-w/2)/r,y=((j+0.5)/8-h/2)/r;
        const d=hypot(x,y),angle=atan2(y,x);
        const curl=bell((d-0.57-0.13*sin(2*angle+4.4*d))/0.105);
        let c=mix(0x101249,0x3761ef,clamp(3.54-2.91*d));
        c=mix(c,0x8bdfff,clamp(1.13-d+0.36*curl+0.19*bell((d-0.86)/0.06)));
        const core=oval(x+0.1,y+0.1,0.39,0.47);
        const rays=bell(min(abs(x),abs(y))/(flare?0.098:0.052));
        const cross=bell(abs(abs(x)-abs(y))/0.071);
        const glow=flare?1.23*rays+0.42*cross+0.86*bell(d/0.77):0.74*rays;
        return mix(c,0xf4ffff,clamp(1.6*core+glow*bell(d/(flare?1.36:0.76))));
    };
}

function lens(c,u,v,r) {
    u/=r;v/=r;
    const d=hypot(u,1.39*v);
    if(d>1.22) return light(c,28*oval(u,v+1.01,1.15,0.26));
    if(d>1) return 0x09202b;
    const iris=hypot(u,v*1.09);
    c=mix(0xb8d5ff,0x5a69ba,clamp(d-0.5-v*0.36));
    if(iris<0.68) {
        c=mix(0x192354,0x4eb8ff,clamp(0.45+v)*bell((iris-0.52)/0.19));
        if(hypot(1.94*u,v)<0.44) c=0x040e22;
    }
    return mix(c,0xfaffff,clamp(1.63-6.9*hypot(u+0.22,v+0.21)));
}

export function gazer(src,n) {
    // Color 60 follows the high point of the shell, and 65 follows the
    // movable tips. The charge can replace some of those tips completely.
    const {pixels,w}=src;
    const point=k=>[k%w+0.5,floor(k/w)+0.5];
    const [hx,hy]=point(pixels.indexOf(60));
    const tips=[];
    for(let k=0;k<pixels.length;k++) if(pixels[k]===65) {
        const [x,y]=point(k);
        let sx=0,sy=0,count=0;
        for(let b=-1;b<4;b++) for(let a=-3;a<=3;a++) {
            const j=k+a+b*w;
            if(j<0 || j>=pixels.length || abs(j%w-k%w)>3 || pixels[j]!==74) continue;
            sx+=a;sy+=b;count++;
        }
        if(count) tips.push([x+sx/count,y+sy/count]);
    }
    const main=({16:[17,15.26],17:[18.14,14.1],19:[18.14,17.1]})[n];
    const flash=n===9?[22.5,7.5]:n===24||n===25?[18.5,17.5]:null;
    const sample=surface(src,c=>!c?2:c===15||c>72?3:1,c=>c===15?70:c>100?76:c);
    return (i,j)=>{
        const s=sample(i,j);
        if(!s) return -1;
        const x=(i+0.5)/8,y=(j+0.5)/8;
        const dx=x-hx,dy=y-hy;
        const glint=oval(dx,dy,1.27,1.84);
        const r=hypot(dx+0.9,dy-2.72);
        const t=clamp((72.3-s.shade)/8.11);
        let c=mix(mix(0x06231d,0x20713c,t*1.56),0x9cd555,(t-0.62)*2.55);
        if(s.mat===2) c=0x061612;
        else if(s.mat===3) c=mix(0xf8ffff,0x4546ec,(s.shade-70)/8);
        else {
            const pores=noise(dx*1.38,dy*1.38);
            c=light(c,42*glint+31*oval(dx-0.41,dy-0.27,0.41,0.56)
                +22*(pores-0.5)-11*s.boundary-9*s.slope-20*bell((r-5.78)/0.26));
        }
        for(const [tx,ty] of tips) if(abs(x-tx)<1.8 && abs(y-ty)<1.75)
            c=lens(c,x-tx,y-ty,0.99);
        if(main) {
            const u=x-main[0],v=y-main[1]+0.17*u;
            c=lens(c,u,v*1.37,3.15);
        }
        if(flash) {
            const u=x-flash[0],v=y-flash[1];
            const d=hypot(u,v);
            const spokes=bell(min(abs(u),abs(v))/0.26)+0.58*bell((abs(u)-abs(v))/0.27);
            const energy=n===24?0.64:1;
            c=mix(c,0x769fff,clamp((0.69+spokes)*bell(d/4.53)*energy));
            c=mix(c,0xfaffff,clamp(energy*(1.6*bell(d/2.07)+spokes*bell(d/4))));
        }
        return finish(c,s);
    };
}
