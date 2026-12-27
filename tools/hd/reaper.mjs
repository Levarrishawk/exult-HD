// SPDX-License-Identifier: GPL-2.0-or-later
import {light,mix} from './portraits.mjs';
import {surface,noise,clamp,oval,bell,fract} from './husbandry.mjs';
const {abs,hypot,floor,sin,min}=Math;

// The large boughs flex independently. Trace their centers through the
// bends, using the same local grain coordinate from shoulder to fork.
const boughs={
    0:[[23,31,14,28,6,30,3,35],[30,21,36,16,40,10]],
    7:[[21,31,11,28,7,23,4,19],[28,19,33,13,30,5]],
    8:[[21,31,15,31,9,35,7,39],[28,20,35,15,43,12,48,12]],
    9:[[22,29,23,34,23,39,26,43],[26,23,35,25,33,30,30,32]],
    16:[[18,26,12,32,9,37,8,41],[23,19,34,20,42,17,44,13]],
    23:[[21,30,13,26,7,22,4,20],[25,20,32,13,30,6,31,2]],
    24:[[13,20,7,20,4,16],[22,17,29,14,36,11,39,9]],
    25:[[20,16,29,15,32,12,27,6]]
};
function trace(points) {
    const segments=[];
    let length=0;
    for(let i=2;i<points.length;i+=2) {
        const x=points[i-2],y=points[i-1],dx=points[i]-x,dy=points[i+1]-y;
        const span=hypot(dx,dy);
        segments.push({x,y,a:dx/span,b:dy/span,span,length});
        length+=span;
    }
    return (x,y)=>{
        let d=3.9,u=0,v=0;
        for(const s of segments) {
            const dx=x-s.x,dy=y-s.y,t=dx*s.a+dy*s.b;
            const k=s.span*clamp(t/s.span);
            const r=hypot(dx-k*s.a,dy-k*s.b);
            if(r<d) {d=r;u=dx*s.b-dy*s.a;v=s.length+k;}
        }
        if(d>=3.9) return;
        const grain=bark(u,v,true);
        return {amount:clamp((3.9-d)*0.72)*clamp(v/3),tone:grain+21*bell((u+0.45)/0.9)-9*d};
    };
}

// Work along the trunk in world-relative coordinates. The archive crops
// the moving branches to different bounds as the tree reaches forward.
function bark(u,v,arm) {
    const knotX=u-1.84,knotY=v+11.3;
    const r=hypot(knotX,knotY*0.55);
    const bend=knotX*1.66*bell(r/3.17);
    const grain=u+0.39*sin(v*0.28+u*0.21)+0.63*(noise(u*0.5,v*0.14)-0.5)
        +0.73*(noise(u*0.98,v*0.37)-0.5)+bend;
    const seam=fract(grain*0.56)-0.5;
    const crack=0.43+0.57*noise(floor(grain*0.56),v*0.37);
    const ridges=(21*bell((seam+0.16)/0.098)-46*bell(seam/0.069))*crack;
    const split=bell((fract(1.88*grain+noise(u,v*0.27))-0.5)/0.124);
    let delta=ridges-14*split+15*(noise(4.33*u,2.7*v)-0.5);
    if(!arm && r<3.1) delta+=bell(r/2.11)*(23*sin(8*r)-63*bell(r/0.84));
    return delta;
}

function splitFace(c,x,y) {
    // The near eye and the opening in the wood share the same slant.
    // Carve a rim into the surrounding bark while keeping the red center.
    const u=0.7071*(x-y),v=0.7071*(x+y);
    const notch=hypot(u/1.53,v/0.89);
    if(notch<1.6) {
        if(notch<0.92) {
            const fire=oval(u,v,0.89,0.44);
            return mix(mix(0x260b0c,0xfc3b13,fire),0xffdc83,oval(u+0.17,v,0.37,0.2));
        }
        return light(c,39*bell((notch-1.26)/0.23)-20*bell((notch-1.01)/0.15));
    }
    const dx=u+2.16+0.29*sin(2.39*v);
    const mouth=hypot(dx/2.37,(v-7.81)/4.71);
    c=light(c,24*bell((mouth-1.18)/0.118)-39*bell((mouth-0.99)/0.114));
    if(mouth<1) {
        const ember=bell((v-8.4)/2.83)*bell((dx-0.4)/1.55);
        const fang=bell((fract(v*0.87)-0.5)/0.23)*clamp((mouth-0.4)*2);
        c=mix(0x170c0c,0x9d1912,ember*(0.72+0.21*sin(v*2)));
        c=mix(c,0x99674b,0.78*fang);
    }
    return c;
}

export function reaper(src,n) {
    const sample=surface(src,c=>!c?4:c<100?3:1);
    const active=n===7 || n===8 || n===9;
    // Frame 29 is the back-facing idle drawing with a one-pixel lift.
    const above=n===29?src.above-1:src.above;
    const branches=(boughs[n]??boughs[n<16?0:16]).map(trace);
    return (i,j)=>{
        const s=sample(i,j);
        if(!s) return -1;
        const x=(i+0.5)/8,y=(j+0.5)/8;
        const a=x-src.left,b=y-above;
        const u=(a-b)*0.7071,v=(a+b)*0.7071+30;
        const arm=abs(u)>6.14 && v<22;
        const tone=clamp((162.7-s.shade)/7.75);
        let bole=arm?bark(u,v,true)*0.5:bark(u,v,false);
        if(arm||n===9||n===25) for(const trace of branches) {
            const branch=trace(x,y);
            if(branch) bole+=(branch.tone-bole)*branch.amount;
        }
        let c=mix(mix(0x281e1b,0x67534a,tone*1.82),0xab9884,(tone-0.54)*2.18);
        const wash=bell((u-1.7)/4.35)*19-20*bell((u+4.6)/2.3)-min(14,abs(u)*1.1);
        c=light(c,bole+wash-14*s.slope-9*s.boundary);
        if(s.mat===4) c=light(0x171314,9*s.boundary+0.21*bole);
        if(s.mat===3) c=mix(0x2b0b0e,0xd0311c,(29.8-s.shade)/8);
        if(active) c=splitFace(c,x-26.5,y-25.5);
        return c;
    };
}
