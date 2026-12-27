// SPDX-License-Identifier: GPL-2.0-or-later
import {light,mix} from './portraits.mjs';
import {surface,clamp,noise,nap,bell,oval} from './husbandry.mjs';
import {stone} from './golems.mjs';
const {abs,hypot,atan2,sin,round}=Math;

// Left and right wings fan out from different knuckles on the downbeat.
// The folded views have two overlapping arcs on the same side of the
// body. Keep the shafts running all the way into the original tips.
const fans={
    1:[34,27,6,41,6],7:[30,23,6,39,5],8:[29,23,26,35,26],
    10:[29,23,30,35,30],17:[34,27,27,41,27],23:[27,22,6,36,6],
    24:[28,21,28,35,28],26:[29,22,6,36,6]
};
function plumes(x,y,pose,variant) {
    const fan=fans[pose];
    let u,v;
    if(fan) {
        const near=x<fan[0],dx=near?fan[1]-x:x-fan[3],dy=y-(near?fan[2]:fan[4]);
        const above=pose===8||pose===10||pose===17||pose===24;
        v=hypot(dx,dy);
        u=atan2(dx,above?-dy:dy)*8.7+0.026*v+0.07*sin(v*0.44);
        if(v<5) return 9*nap(dx,dy)/8;
    } else {
        const flip=pose>=16,back=pose===13;
        v=flip?variant-y:y;
        u=(back?-x:x)-0.51*v+2.03*sin((v-9)*0.19);
        u/=2.67;
    }
    // A raised shaft and short, overlapping barbs, with the grain
    // reversing either side. Do not lay feathers across the dark trim.
    const d=u-round(u);
    const barb=noise(v*2.27+abs(d)*3.85,u*3.47);
    const tier=v+2.3*d*d+1.1*sin(1.53*round(u));
    const edge=tier-5.9*round(tier/5.9);
    return 31*bell(d/0.075)-39*bell((abs(d)-0.49)/0.095)
        +24*(barb-0.5)+14*sin(d*6.28)+17*(noise(round(u),2.4)-0.5)
        +clamp((18-v)*0.18)*(14*bell((edge+0.47)/0.33)-28*bell(edge/0.35));
}

// The hair falls forward over the forehead. Only the diving and
// wing-spread poses show the face below the parting.
const faces={16:[14.04,32.14],17:[29.04,25.45],23:[23.86,7.44],
    24:[23.55,22.27],25:[12.84,30.17],26:[26.56,20.48]};
function profile(c,x,y,rock) {
    const r=hypot(x/2.21,y/2.36);
    if(r>1.19) return c;
    const w=abs(x),v=y+0.19*w;
    const cheek=mix(rock?0x544748:0x8a391a,rock?0xb8a69b:0xf1aa72,0.76-0.18*y-0.09*x);
    c=mix(c,cheek,clamp((1.12-r)*3.07));
    c=light(c,23*oval(w-0.89,v+0.59,0.75,0.28)-69*oval(w-0.91,v,0.81,0.43)
        -53*oval(w-1.83,y-0.78,0.49,1.01)-49*oval(x,y-1.98,1.35,0.32)
        +42*oval(x,y-0.46,0.36,0.43)-39*oval(x,y-0.82,0.56,0.22));
    if(hypot((w-0.91)/0.67,v/0.28)<1) return abs(w-1.23)<0.14?0xf2d5a0:0x1f1112;
    return mix(c,rock?0x372525:0x611714,oval(x,y-1.29-0.15*x*x,1.04,0.19));
}
const wing=1,ink=2,copper=3,claw=4,leg=5,locks=6,basalt=7;
export function harpy(src,n,id,guide) {
    const rock=id===753;
    // Slots 2 and 3 hold the same extended wing as slot 1.
    const pose=n%16===2||n%16===3?n-n%16+1:n;
    const face=faces[pose];
    const classify=(c,k)=>{
        if(guide) {
            const ref=guide.pixels[k];
            if(ref>=178&&ref<=191) return ref>=186?locks:basalt;
            if(ref>=38&&ref<=46) return basalt;
        }
        if(c===0) return ink;
        if(c===15||c===76) return claw;
        if(c===29||c===208) return locks;
        if(c>=38&&c<=46) return leg;
        if(c>=178&&c<=191) return copper;
        return wing;
    };
    const tone=(c,k)=>{
        if(guide&&classify(c,k)===basalt)
            return c===0||c===208||c===29?14:c>=148&&c<=162?c-148:8;
        if(c>=209) return c-209;
        if(c>=148&&c<=162) return c-148;
        if(c>=128&&c<=133) return c-119;
        if(c===31||c===16) return 0;
        if(c>=104&&c<=117) return c-104;
        if(c>=135&&c<148) return c-134;
        return c;
    };
    const sample=surface(src,classify,tone);
    return (i,j)=>{
        const s=sample(i,j);
        if(!s) return -1;
        const x=(i+0.5)/8,y=(j+0.5)/8;
        const a=face?x-face[0]:x-src.w/2,b=face?y-face[1]:y;
        const strand=nap(a-0.31*b+0.19*sin(b*1.47),b);
        let c;
        if(s.mat===wing) {
            const t=clamp(1.03-s.shade/14);
            c=mix(mix(0x292128,rock?0x948681:0x997e70,t*1.96),0xffedda,(t-0.5)*2);
            const texture=plumes(x,y,pose,src.h);
            c=light(c,texture*(rock?0.73:1)+22*s.slope-17*s.boundary);
        } else if(s.mat===basalt) {
            c=light(mix(0x3a3032,0xb5a399,1-s.shade/14),18*s.slope-13*s.boundary);
        } else if(s.mat===copper) {
            const t=clamp((190.82-s.shade)/11.3);
            c=mix(mix(0x31100d,0x9e4418,t*1.81),0xffc493,(t-0.54)*2.18);
            c=light(c,strand*(s.shade>184?1.86:0.75)-19*s.boundary+22*s.slope);
        } else if(s.mat===leg) c=light(mix(0x51260d,0xc37118,(45-s.shade)/6),22*s.slope);
        else if(s.mat===claw) c=mix(0xfffbdf,0x9296bc,(s.shade-15)/61);
        else if(s.mat===locks) c=light(0x352326,strand*1.64+19*s.slope);
        else c=0x211518;
        if(face&&s.cover>0.78) c=profile(c,0.9*a-0.39*b,0.86*b+0.5*a,rock);
        if(rock&&s.mat!==ink) c=light(c,0.84*stone(a,b));
        return mix(c,0x20161a,s.edge*0.88);
    };
}
