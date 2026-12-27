// SPDX-License-Identifier: GPL-2.0-or-later
// The boatman is a single scenery shape with usecode 0x9b and portrait
// 285. His deep blue highlights include four live palette entries.
import {mix,light} from './portraits.mjs';
import {surface,bell,oval,clamp,noise} from './husbandry.mjs';
const {abs,sin,cos,hypot}=Math;
const bone=t=>mix(mix(0x372f39,0xa7a5aa,t*2),0xfff8e5,2*t-1);

function hood(x,y){
    const dx=x-82.15,dy=y-26.4,u=0.79*dx-0.613*dy,v=0.613*dx+0.79*dy;
    const rim=hypot((u+2.4-0.16*v)/(14.5-0.12*v),(v-0.7)/16.82)
        +0.023*sin(u*0.28-v*0.39);
    if(rim>1.31)return -1;
    if(rim>0.96)return light(0x2e2a36,38*bell((rim-1.033)/0.064)
        +15*cos(0.49*u+0.35*v)-23*bell((rim-1.12)/0.064)-v*0.71);
    const a=u+2.24+0.25*v,b=v-0.37*u;
    const cheek=hypot(a/9.72,(b-0.1)/8.16);
    const jaw=hypot((a+1)/5.85,(b-7.1)/6.83);
    if(cheek>1&&jaw>1)return 0x0b0912;
    const socket=hypot((abs(a)-4.93)/3.8,(b+1.3)/3.4);
    const nose=hypot((abs(a+0.6)-0.86)/1.08,(b-3.42)/1.94);
    const eye=hypot(abs(a)-4.94,b+0.95);
    let c=bone(0.49+0.31*oval(a-1,b-3,6.24,2.08)+0.29*oval(abs(a)-6.78,b-2.86,2.16,1.51)
        -0.22*cheek-0.11*abs(a)/7+0.2*oval(a+1,b-11.1,3.64,1.15));
    c=mix(c,0x100c17,clamp((1.09-socket)*5)+clamp((1.22-nose)*4));
    if(b>5.36&&b<10.68&&abs(a+0.84)<5.2){
        const gap=b-8+0.062*(a+0.8)**2;
        c=bone(0.74-0.56*bell(gap/0.49)-0.48*bell(sin((a+0.08)*1.6)/0.52)-0.082*abs(gap));
    }
    c=mix(c,0x0d0b13,clamp((-b-0.5)/3.4));
    c=mix(c,0xbb101b,0.99*bell(eye/1.27));
    return mix(c,0xff9061,bell(eye/0.51));
}

export function ferryman(src){
    const sample=surface(src,c=>c>=224||c>=73&&c<=85?1:c===0?2:c===15||c>=118&&c<=123?3:4,
        c=>c>=224?73:c===15?118:c===117||c===160?131:c);
    return (i,j,index)=>{
        const p=sample(i,j);
        if(!p)return -1;
        const x=(i+0.5)/2,y=(j+0.5)/2;
        const u=0.79*x-0.613*y,v=0.613*x+0.79*y;
        if(index>=224&&index<240&&hypot(i%8-3.5,j%8-3.5)<3.8)
            return {slot:index,color:index===232||index===224?0xffffff:0xb2d7f3};
        if(p.mat===1){
            const t=clamp((85.7-p.shade)/12);
            return light(mix(mix(0x0a063b,0x161ae3,1.74*t),0xbce7ff,(t-0.57)*2.28),
                12*cos(x*0.59+y*0.64)-21*p.slope+36*bell((x-16.3+0.62*(y-40))/1.27));
        }
        const face=hood(x,y);
        if(face>=0)return face;
        if(p.mat===2)return 0x0e0b18;
        if(p.mat===3)return bone(0.41+0.094*(123-p.shade)-0.27*p.boundary
            -0.17*bell(sin(1.49*u+0.31*v)/0.48));
        const fold=u+2.7*sin(0.14*v+0.09*u)+0.51*cos(0.42*v);
        const c=mix(0x161421,0x736e7b,clamp((132.75-p.shade)/7.8));
        return light(c,17*sin(0.55*fold)+6*cos(1.45*fold)+18*(noise(u*1.4,v*0.6)-0.5)
            -12*p.slope-13*p.boundary+32*bell((v-87.2+0.023*(u-48)**2)/1.1));
    };
}
