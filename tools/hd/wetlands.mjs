// SPDX-License-Identifier: GPL-2.0-or-later
import {roadside,arc,blade} from './roadside.mjs';
import {brush} from './materials.mjs';
import {mix,light} from './portraits.mjs';

export const plantFrames=new Map([[321,12],[323,4],[611,2],[327,6],[163,3]]);
const {sin,cos,PI,hypot,atan2,abs,min,max}=Math;
const clamp=x=>min(1,max(x));

// Long strands stranded on the bank. Coordinates follow the original
// shoots and their anchors, including the bent and bleached variants.
const strands=[
    [[38,33,2,5],[37,32,23,21],[24,20,7,2]],
    [[48,42,8,9],[45,40,24,18],[44,39,18,34]],
    [[30,33,3,8],[28,34,26,2],[26,31,17,9]],
    [[29,30,16,2],[36,28,4,24],[39,25,28,12]],
    [[37,33,2,4],[36,32,23,20],[24,20,10,3]],
    [[31,41,3,2],[29,41,7,23],[28,39,14,13]],
    [[33,34,2,8],[32,33,20,2],[31,32,5,24]],
    [[24,19,2,3],[23,18,4,14],[22,17,11,5]],
    [[38,31,2,2],[34,29,18,9]],
    [[37,30,2,2],[34,28,18,9]],
    [[24,19,2,3],[23,18,4,14],[22,17,11,5]]
];

function shoots(image,n,random) {
    const straw=n>=5 && n!==6;
    const dark=straw?0x463215:0x273713;
    const pale=straw?0xd7ab57:n===6?0xaacc5a:0x99ad42;
    for(const [ax,ay,bx,by] of strands[n]) {
        const x=ax*4,y=ay*4,u=bx*4,v=by*4,l=hypot(u-x,v-y),dx=(u-x)/l,dy=(v-y)/l;
        const bend=random()*0.22-0.11;
        const f=t=>[x+(u-x)*t-(v-y)*bend*4*t*(1-t),y+(v-y)*t+(u-x)*bend*4*t*(1-t)];
        const [mx,my]=f(0.5);
        arc(image,x,y,2*mx-(x+u)/2,2*my-(y+v)/2,u,v,t=>3.2-2.38*t,
            (t,q,s)=>light(mix(dark,pale,0.44+0.24*t),42*s*q-45*abs(q)**4));
        const gap=n===8||n===9?23:11;
        for(let j=6;j<l;j+=gap*(0.8+random()*0.56)) {
            const t=j/l;
            for(const side of [-1,1]) {
                const [a,b]=f(clamp(t+(random()-0.5)*0.12));
                const r=(n===8||n===9?20:10)+18*random(),k=side*r*(0.22+random()*0.63);
                const p=clamp(t+random()*0.55);
                const tx=max(3,min(image.w/2-3,a+dx*r*p-dy*k));
                const ty=max(3,min(image.h/2-3,b+dy*r*p+dx*k));
                const bend=min(2*min(tx,ty,image.w/2-tx,image.h/2-ty),3+random()*12);
                blade(image,a,b,tx,ty,
                    (straw?1.8:3.1)*(0.6+random()),side*bend,
                    mix(dark,pale,0.45+0.55*random()));
            }
        }
        if(n===6) head(image,x,y,u,v,random);
    }
}

function head(image,x,y,a,b,random) {
    const d=hypot(x-a,y-b),u=(x-a)/d,v=(y-b)/d;
    const l=min(26,d*0.34),w=2.8+random()*1.35;
    arc(image,x,y,(x+a)*0.5+4,(y+b)*0.5-6,a,b,t=>1.6-0.65*t,
        (t,q,s)=>light(0x80803d,40*q*s-39*abs(q)**4-24*(1-t)));
    arc(image,a+u*l,b+v*l,a+u*l/2,b+v*l/2,a,b,
        t=>w*(0.68+0.36*sin(t*PI)),(t,q,s)=>{
            const glint=clamp(0.54+0.9*q*s-0.48*q*q);
            return light(mix(0x392014,0xbb7840,glint),random()*23-15+19*t);
        });
}

const spikes=[
    [30,22,10,11,11,28,18,6,36,13,37,21,45,10],
    [28,26,4,10,25,4,43,6,36,34],
    [32,27,5,29,12,9,24,6,41,3,48,22,30,35],
    [31,29,6,22,16,9,27,5,39,4,46,18,45,34,10,34]
];
function cattails(image,n,random) {
    const [x,y,...ends]=spikes[n];
    const a=x*4,b=y*4;
    for(let layer=0;layer<2;layer++) {
        for(let j=0;j<26;j++) {
            const lean=(random()-0.5)*2;
            const r=(38+random()*49)*(1-layer*0.37);
            const u=a+lean*r,v=b-r*(1-0.95*abs(lean))+(layer?27:6)*random()+14*layer;
            blade(image,a+random()*22-11,b+random()*10-5,u,v,2.3+random()*2.8,
                lean*(15+random()*24),mix(0x35441e,0x9fa44d,random()));
        }
        if(layer===0) for(let i=0;i<ends.length;i+=2)
            head(image,a,b,ends[i]*4,ends[i+1]*4,random);
    }
}

// Individual pads have a notch, a low rim and fine radiating veins.
// Preserve the source groups, including the two blooms per frame.
const pads=[
    [[6,14,5],[20,11,8],[29,7,7],[47,8,6],[11,22,5],[21,20,7],[28,28,6],[13,31,6],
     [6,45,6],[19,42,7],[31,39,7],[38,45,6],[52,49,8],[48,31,5],[38,22,3]],
    [[8,9,7],[17,7,6],[24,11,5],[38,3,3],[4,24,5],[14,26,8],[26,28,6],[39,30,7],
     [50,21,6],[18,44,8],[30,46,6],[48,50,9],[32,56,4]]
];
function lilies(img,n,random) {
    for(const [cx,cy,r] of pads[n]) {
        const rot=random()*PI*2,tilt=random()*0.6-0.3;
        const color=mix(0x405a2e,0x91a858,random());
        const rad=r*8;
        for(let j=max(0,cy*8-rad);j<min(img.h,cy*8+rad);j++)
            for(let i=max(0,cx*8-rad);i<min(img.w,cx*8+rad);i++) {
                const x=(i-cx*8)/rad,y=(j-cy*8)/rad*1.23+x*tilt;
                const a=atan2(y,x)-rot,d=hypot(x,y)+0.04*sin(a*5)+0.016*cos(a*14);
                if(d>1 || cos(a)>0.967 && d>0.16) continue;
                const vein=cos(a*12+0.67*d);
                const lit=light(color,12*vein**9-21*y-17*x-26*(1-d)+random()*6-3);
                img.data[j*img.w+i]=d>0.93?mix(lit,0x18251b,0.78):d>0.89?light(lit,24):lit;
            }
    }
    for(const [x,y] of n?[[47,34],[204,204]]:[[82,66],[128,160]]) {
        for(let k=0;k<3;k++) for(let j=0;j<9;j++) {
            const a=j*PI*2/9+0.36*k,r=(17-5*k)*(0.86+0.24*random());
            blade(img,x,y,x+r*cos(a),y+0.84*r*sin(a)-k*1.5,3.5-k*0.6,1.4,
                [0xfff6cf,0xffe67f,0xe8a435][k],true);
        }
    }
}

export function marshPlant(source,id,n,seed,palette) {
    if(id===163 || id===327 || id===321 && n===11)
        return roadside(source,id,n,seed,palette);
    const w=source.w*8,h=source.h*8;
    const image={w,h,data:new Int32Array(w*h).fill(-1)};
    const random=brush(seed);
    if(id===321) shoots(image,n,random);
    if(id===323) cattails(image,n,random);
    if(id===611) lilies(image,n,random);
    return (x,y)=>image.data[y*w+x];
}
