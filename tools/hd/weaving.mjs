// SPDX-License-Identifier: GPL-2.0-or-later
import {light,mix} from './portraits.mjs';
import {ink,sat,mod,bell,grit,axis,line,rect,steel,brass,rail} from './workshop.mjs';
const {hypot,sin,cos,abs,min,max,floor,atan2,PI}=Math;

// The two strokes of the loom share the rest frame. The batten travels
// up and back while the shuttle crosses the warp in alternate directions.
const posts=[[14,6,14,120],[101,6,101,120],[59,53,59,173],[145,53,145,173]];
const ties=[[14,13,101,13],[60,53,144,53],[60,145,145,145],[14,117,101,117]];
function loom(n,x,y,f) {
    const step=n%8;
    const beam=[88,78,64,49,33,49,64,78][step];
    let c=-1;
    for(let j=2;j<4;j++) c=rail(c,x,y,...posts[j],6.7,f,j,0x92572c);
    for(let j=0;j<3;j++) c=rail(c,x,y,...ties[j],7,f,6+j,0xb37a43);
    for(const dx of [14,101]) for(const dy of [6,118])
        c=rail(c,x,y,dx,dy,dx+46,dy+49,7,f,dy+dx,0xb47943);
    if(x>=44 && x<101 && y>=18 && y<=148) {
        const a=x+0.49*sin(y*0.13+0.2*x)*bell(y-beam,14);
        const thread=mod(a-44,4.7), strand=thread-2.3;
        const dye=floor((a-44)/4.7)%2?0xe88825:0xedaa38;
        if(abs(strand)<1.42) c=light(dye,8*sin(y*3+strand*4)-24*strand-36*bell(y-beam,10));
        if(y>126) {
            const weft=sin(1.6*x)*cos(y*2);
            c=light(y>130 && y<134?0x993724:0xcf822e,20*weft+11*grit(x,y,f)
                -21*cos(thread*1.32)-31*bell(y-146,3));
        }
    }
    c=rail(c,x,y,37,beam,115,beam,5.4,f,17,0xb6814c);
    for(let j=0;j<2;j++) {
        c=rail(c,x,y,...posts[j],7.8,f,j+3,0xc78a50);
        const a=x-posts[j][0];
        if(abs(a)<6 && y>16 && y<105) c=light(c,-23*bell(abs(a)-3.8,0.95));
        for(const y0 of [11,115]) c=f.pin(c,a,y-y0,2.34);
    }
    c=rail(c,x,y,...ties[3],6.6,f,12,0xaf7038);
    c=rail(c,x,y,2,73,102,73,6.1,f,11,0xc28749);
    for(const dx of [15,101]) c=f.pin(c,x-dx,y-73,2.36);
    const sx=step===0?70:70+24*sin(n*PI/8);
    const d=hypot((x-sx)/14,(y-95)/4.6);
    if(d<1) c=d>0.77?ink:abs(x-sx)<6?light(0xb63721,31*cos(x*2)-6*(y-95)):brass((y-95)/5);
    return c;
}

function spinning(n,x,y,f) {
    let c=-1;
    const a=x-48,b=(y-32)*1.9,r=hypot(a,b);
    const angle=atan2(b,a)+n*PI/16;
    if(hypot(a,b-8)<46 && hypot(a,b-8)>34)
        c=light(0x65331b,12*sin(9*angle)-24*bell(b-53,3));
    if(r<47) {
        const cross=abs(sin(angle*4))*r/4;
        if(cross<3.1) c=cross>2?ink:light(0x9c602f,17*cos(r*0.5)-11*cross);
        if(r>35) {
            const seam=mod(angle*8/PI,1);
            c=min(r-35,47-r)<1.6?ink:light(f.timber(0x965224,angle*40,r,4),
                37*bell(r-43,1.65)-32*bell(r-38,1)-31*bell(seam,0.052));
        }
    }
    for(const sign of [-1,1]){
        const cord=line(x,y,58,32+sign*22,117,32+sign*6);
        if(cord<1.15) c=cord>0.74?ink:0xdbbd79;
    }
    c=rail(c,x,y,47,33,67,82,5.2,f,2);
    c=rail(c,x,y,115,34,132,86,5.1,f,3);
    c=rail(c,x,y,53,57,120,57,8.7,f,5,0x8e4d27);
    c=rail(c,x,y,110,41,141,67,4.6,f,6);
    c=rail(c,x,y,117,2,117,58,4.8,f,7);
    if(abs(x-117)<9 && y>24 && y<45) {
        const u=(x-117)/9;
        c=abs(y-34)>8?brass(u):light(0xe2d4b3,12*sin(y*3+n)+7*grit(x,y,f)-41*u*u);
    }
    if(r<11) c=r>9?ink:brass(a/9);
    c=f.pin(c,a,y-32,3.1);
    return f.pin(c,x-116,y-57,2.3);
}

function wool(n,x,y,s,f) {
    if(!s) return -1;
    if(n===1) [x,y]=[y,x];
    const u=x-max(0,y-35),a=f.noise(x*0.51,y*0.48);
    const base=n===2?mix(s.color,0xe5dfd1,0.18):0xe6dac3;
    const curl=sin(2.6*x+5*cos(y*0.73+4*a));
    let c=light(base,15*curl+34*(a-0.5)+16*grit(x,y,f)
        +(n===2?0:-44*sat((y-33)/5)-32*sat((u-63)/6)));
    if(n!==2) {
        const t=mod(u-5,19)-9.5;
        if(abs(t)<5) c=abs(t)>4?0x4a2d16:light(0xa16a29,
            -5*t+15*cos(2*t+y*1.9)-36*sat((y-34)/6));
        else c=light(c,-28*bell(abs(t)-5,1.46));
    }
    return mix(c,ink,max(s.edge,sat((32-s.lum)/32)));
}

function spindle(n,x,y,w,h,f) {
    const color=[0xa53a93,0xe4a32c,0x3d58ce,0xc52734,0x35872c][n>>1];
    if(n===0 && y<49) {
        const d=abs(x-43-4*sin(y*0.17)-1.6*sin(y*0.36));
        if(y>2 && d<1.94) return d>1.13?ink:light(color,29);
    }
    const diagonal=n===1 || n===2 || n===4 || n===6 || n===8;
    const up=n<5;
    const ends=diagonal?[4,up?h-4:4,w-4,up?4:h-4]:w>h?[4,h-10,w-4,h-10]:[10,4,10,h-4];
    const [t,u,l]=axis(x,y,...ends);
    let c=rail(-1,t,u,-3,0,l+3,0,3.3,f,15,0xc08746);
    const a=t-l*0.5,d=min(9-abs(u)-0.017*a*a,l*0.25-abs(a));
    if(d>=0) c=d<1.2?ink:light(color,36*cos(0.27*u+0.7)+10*sin(2.6*t+0.43*u)+12*grit(x,y,f));
    return c;
}

function cloth(n,x,y,s,f) {
    if(!s) return -1;
    const weave=6*sin(2.4*x)*cos(2.4*y)+11*grit(x,y,f);
    let c=light(s.color,weave+8*cos(x*0.48+0.05*y));
    if(n===0 || n===4) {
        const band=min(abs(x-6),abs(x-30));
        c=light(0x2b4291,33*sin(x*0.21)-39*sat((y-38)/8)+weave);
        const d=abs(mod(x-2,12)-6)+abs(mod(y-2,12)-6);
        if(band<1.5 || abs(d-4)<0.79 || (n===4 && sin(0.54*x)*sin(0.54*y)>0.45))
            c=light(0xd9a13d,16*cos(y*0.6)+weave);
    }
    if(n<3 && y>38 && x<35) c=light(c,-34*bell(mod(y-38,4),1));
    return mix(c,ink,max(s.edge,sat((28-s.lum)/27)));
}

function shears(n,x,y,s) {
    if(n!==0 && n!==5) return s?mix(light(s.color,0.22*s.slope),ink,s.edge):-1;
    const b=n?40:37,a=n?40:38;
    const near=n===5?[[43,2],[2,43]]:[[5,3],[71,3]];
    const loop=hypot(x-a,y-b);
    let c=abs(loop-5)<2.6 && y>=b-1?steel((loop-5)*0.45,-28):-1;
    for(let j=0;j<2;j++) {
        const [t,u,l]=axis(x,y,a+(j?5:-5),b,...near[j]);
        const width=2.67+2.1*sin(PI*sat((t-5)/(l-5)));
        if(t>0 && t<l && abs(u)<width)
            c=abs(u)>width-1.23?ink:steel(u/width,19*bell(t-l+5,2.3));
    }
    return c;
}

export function textile(id,n,x,y,s,f,source) {
    switch(id) {
    case 261:return loom(n,x,y,f);
    case 651:return spinning(n,x,y,f);
    case 653:return wool(n,x,y,s,f);
    case 654:return spindle(n,x,y,source.w*4,source.h*4,f);
    case 851:return cloth(n,x,y,s,f);
    case 698:return shears(n,x,y,s);
    }
}
