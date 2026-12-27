// SPDX-License-Identifier: GPL-2.0-or-later
// Wood and slate roofs in Trinsic. All coordinates are 4x display pixels.
// The 32-pixel shapes have different amounts of overhang at their anchors.
import {mix,light} from './portraits.mjs';

const {floor,abs,min,max,sin,cos,exp,hypot}=Math;
const mod=(v,p)=>v-p*floor(v/p);
const bell=(d,w)=>exp(-((d/w)**2));
const noise=(x,y)=>mod(sin(x*12.9898+y*78.233)*43758.5453,1);
const clamp=t=>min(1,max(0,t));

// The stable has four slopes. On the narrow ends one hip crosses two
// shapes, so evaluate both halves with a shared 1:2 slope.
function plane(id,n,x,y) {
    let face,hip=1000,along=0;
    if(id===170) {
        if(n===0) {
            hip=(x-y)*Math.SQRT1_2;
            along=(x+y)*0.5;
            face=hip>0?1:0;
        } else if(n===1 || n===4) face=n===1?0:2;
        else {
            hip=(x+y*0.5-(n===2?64:128))/1.118;
            along=y;
            face=hip>0?0:2;
        }
    } else if(id===176) {
        return plane(170,n+2,x,y);
    } else if(id===963 || id===174) {
        // The two ridge junctions. Their arms meet one third of the
        // way into the tile. Keep the cap continuous through the peak.
        const four=id===174;
        const d=x-128/3, e=y-128/3;
        if(n===5) {
            hip=d; along=y; face=hip>0?1:2;
        } else {
            if(e<min(d,-0.5*d)) face=3;
            else if(four && e>max(d,-2*d)) face=0;
            else face=d<0?2:1;
            const diag=(four || d<=0) ? abs(e-d)*Math.SQRT1_2 : hypot(d,e);
            const east=d>=0 ? abs(e+0.5*d)/1.118 : hypot(d,e);
            const west=e>=0 ? abs(d+(four?e*0.5:0))/(four?1.118:1) : hypot(d,e);
            hip=min(diag,east,west);
            along=hip===east?x:y;
        }
    } else {
        if(id===962 && (n===11 || n===12)) {
            hip=(y+x*0.5-(n===11?128:64))/1.118;
            along=x;
            face=hip>0?3:1;
        } else if(n===0) {
            hip=(x-y)*Math.SQRT1_2;
            along=(x+y)*0.5;
            face=hip>0?3:2;
        } else if(n===1 || n===4 || n===10) face=n===1?3:n===10?2:1;
        else {
            hip=(y+x*0.5-(n===2?128:64))/1.118;
            along=x;
            face=hip>0?1:3;
        }
    }
    return {face,hip,along};
}

// Shakes overlap along the fall line. Each has its own exposure, grain,
// broken toe and narrow contact shadow. The repeating unit is a whole
// roof tile. Negative coordinates belong to the preceding course.
function course(u,v,face,slate) {
    const pitch=128/6,step=128/(slate?4:6);
    const row=floor((v+3.4)/pitch);
    const t=v+3.4-pitch*row;
    const run=mod(row,6);
    const stagger=u+(run%2)*step/2+4*noise(run,37)+0.42*sin(v*0.38+run);
    const shift=k=>5.8*(noise(mod(k,slate?4:6),run)-0.5);
    let column=floor(stagger/step);
    if(stagger-column*step<shift(column)) --column;
    else if(stagger-(column+1)*step>=shift(column+1)) ++column;
    const key=mod(column,slate?4:6)+6*run+face*47;
    const a=noise(key,27), b=noise(key,35);
    const s=stagger-column*step;
    const l=s-shift(column), r=step-s+shift(column+1);
    const side=min(l,r);
    const rough=sin(u*2.4+sin(v*0.9))*0.23+0.26*cos(u*0.83);
    const chip=bell(l-step*(0.4+0.33*a),1.27)*clamp((0.31-b)*7)*2.4;
    const toe=1.2+3.5*a+rough+(b-0.5)*s*0.14+max(0,3.3-side)*0.55+chip;
    const end=pitch-t-toe;
    if(end<0) {
        // Underlap. Carry the dark seam into the shadow of the next course.
        return -20+end*2-10*bell(end,0.8);
    }
    const split=abs(s-step*(0.24+0.46*a)+0.28*sin(v*0.83));
    const edge=side+rough*0.65;
    let value=22*(b-0.5)+14*(a-0.5)+13*t/pitch;
    value-=19*bell(t,4.1)+34*bell(edge,0.86);
    value+=17*bell(l-1.6,0.72)-9*bell(r-1.3,0.8);
    value+=21*bell(end-1.05,0.79)-9*bell(end,0.45);
    if(a>0.45) value-=47*bell(split,0.65)*clamp(1-end/(8+6*b));
    if(slate) {
        value+=2.9*sin(0.68*u-0.81*v+sin(v*0.4))+2.3*cos(v*1.1+u*1.85);
        if(b>0.74) value-=14*bell(split+end*0.38-2,0.56)*clamp(1-end/7);
    } else {
        const grain=s+0.52*sin(v*0.21+a*10)+0.32*sin(v*0.52+u*0.15);
        value+=6*sin(2.31*grain)+5*cos(0.83*grain+t*0.04)+3.1*cos(4.2*grain+a);
        value-=8*bell(sin(0.77*grain+1.7),0.17)*(0.5+0.5*sin(t*0.53+a*6));
    }
    return value;
}

export function roofing(source,n,id,profile=null) {
    const slate=id===962 || id===963 || (id>=164 && id<=169);
    const base=slate?[0x81736d,0xa99c92,0x574c48,0x716562]:[0x824911,0xa16023,0x572f0d,0x794119];
    const {w,h,left,above}=source;
    // Every shape covers exactly 32x32 at its anchor. One-pixel overlaps
    // on internal joins can otherwise cut the next shape's ridge in half.
    // The exposed edges have a second pixel of overhang for the drip lip.
    const west=left===33,north=above===33,east=w-left===3,south=h-above===3;
    return (sx,sy)=>{
        const x=(sx+0.5)*0.5+(31-left)*4, y=(sy+0.5)*0.5+(31-above)*4;
        if((x<0 && !west)||(y<0 && !north)||(x>=128 && !east)||(y>=128 && !south)) return -1;
        const {face,hip,along}=profile?profile(x,y):plane(id,n,x,y);
        const u=face%2===0?x:y, v=face%2===0?y:x;
        const outer=max(west?-x:-20,north?-y:-20,east?x-128:-20,south?y-128:-20);
        const eave=outer===-x || outer===x-128 ? y:x;
        const span=mod(eave,128)*(slate?4:6)/128;
        const lip=4.6+2.7*(noise(floor(span),11)-0.5)
            +0.29*sin(1.8*eave)+0.35*cos(0.4*eave)-1.3*bell(mod(span,1),0.1);
        if(outer>lip) return -1;
        const grit=17*(noise(floor(x),floor(y))-0.5)+3*sin(2.8*u+1.6*v);
        const d=abs(hip)+0.26*sin(along*1.7)+0.22*sin(along*0.64);
        let color=light(base[face],course(u,v,face,slate)*(face===2?0.7:1)+grit);
        if(d<9) {
            color=light(color,-34*bell(d-4,2.8));
            const joint=mod(along,16);
            const cap=light(slate?0x98897b:0x97511f,grit+31*bell(d-1,1.85)
                -27*bell(d-4,1.1)-32*bell(joint,0.92)+10*bell(joint-1.4,0.6));
            color=mix(color,cap,4.95-d);
        }
        // Faint patches of gray-green weathering settle along the shaded
        // sides of a ridge and in the damp last course above the gutter.
        const stain=clamp(0.41+0.26*sin(u*0.27+cos(v*0.58))+0.32*cos(v*0.38-u*0.14)
            +0.46*(noise(floor(x),floor(y))-0.5));
        const wet=0.43*bell(d-7,5)+0.58*bell(outer+4,9);
        color=mix(color,slate?0x505744:0x594521,wet*stain);
        if(outer>-1) {
            color=light(color,13*bell(lip-outer-2.4,0.8));
            color=mix(color,0x1c110d,0.89*clamp(2.05+outer-lip));
        }
        return color;
    };
}
