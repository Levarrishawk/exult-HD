// SPDX-License-Identifier: GPL-2.0-or-later
// Door, window and shutter faces in display pixels. Along a course u
// increases horizontally (vertically on the return). v runs down-right
// in both projections. The caller keeps the source mask and anchor.
import {mix,light} from './portraits.mjs';

const {abs,min,max,hypot,sin,exp,floor}=Math;
const mod=(x,p)=>x-p*floor(x/p);
const bell=(d,w)=>exp(-((d/w)**2));
const clamp=t=>max(0,min(1,t));

// Rounded studs stay round on the screen even though the straps recede.
function stud(base,u,v,r) {
    const d=hypot(u+v,v);
    if(d>r+1) return base;
    if(d>r) return 0x1f1815;
    return mix(0x57402d,0xf1d7a1,0.43-(u+2*v)*0.45/r);
}

function strap(base,u,v,start) {
    const a=u-start;
    const width=3.1+1.8*bell(a-7,3.4)+1.6*bell(u-103,9);
    const edge=min(width-abs(v),a*0.82-abs(v),110-u);
    if(edge<0) return light(base,-37*clamp(1+edge/2.8)*clamp(v+1));
    const face=light(0x403d38,7*sin(u*0.29)+4*sin(3*u+v)
        +38*bell(v+width-1,0.78)-23*bell(v-width+1.3,1.1));
    let col=mix(0x1b1412,face,edge);
    if(u>99) {
        const k=mod(u-99,10);
        col=light(0x302f2d,65*bell(k-3.1,1.55)-27*bell(k-8,1.2)
            -23*bell(abs(v)-3.2,0.57));
    }
    const t=start<0 ? mod(u+7.5,22)-11 : a-7;
    return stud(col,t,v,1.35);
}

// The three consecutive frames carry the same iron plate with different
// hardware. Use a single pivot for the drop ring, lever and locking hasp.
function latch(base,u,v,state) {
    const plate=min(6.4-abs(u),9-abs(v),10.8-abs(v)-abs(u)*0.88);
    let col=light(base,-35*clamp(1+plate/2.5));
    if(plate>0) col=light(0x39322c,38*bell(plate-1,0.6)-21*bell(plate,0.63));
    col=stud(col,u,v+5.9,1);
    const a=u+v,b=v;
    const ring=hypot(a-2.8,(b-5.3)*0.96);
    const d=state===0 ? abs(ring-5.4)-1.38
        : state===1 ? hypot(u-clamp(u/13)*13,v)-2.1
        : max(abs(u)-3.9,abs(v-5)-7.2);
    if(d<1.6) col=0x241a12;
    if(d<0) col=light(0xb58442,57*bell(d+1,0.68)-26*sin(a*0.5+b*0.62)
        -35*clamp(b/10));
    if(state===2 && (hypot(u,v-6)<1.65 || (abs(u)<1 && v>6 && v<10))) col=0x231916;
    return stud(col,u,v,2.55);
}

const cuts=[-16,4,27,48,70,89,109];
const tone=[4,-6,6,-3,1,8];
export function doorLeaf(u,v,side,n,timber) {
    const slotted=n>=8;
    const oak=side?0x925b39:0x68432b;
    if(v<2.5 || v>101 || u<-17 || u>125) return 0x21160f;
    if(u>109) {
        const edge=side?0x462b1c:0x94704d;
        return light(timber(edge,v,u,20),-33*bell(u-110,1.4)+14*bell(u-113,1.3)
            -28*bell(u-124,2)-22*bell(v-99,3));
    }
    let i=0;
    while(i<5 && u>=cuts[i+1]) i++;
    const k=u-cuts[i], t=cuts[i+1]-u;
    const top=v<15;
    const face=top ? 0x956646 : oak;
    const bevel=-50*bell(k,1.1)+27*bell(k-2.2,0.93)-29*bell(t,1.56);
    const wear=-26*bell(v-99,4)-34*bell(v-15,1.1)+27*bell(v-12.9,1.02)
        -29*bell(v-3,1.6)+12*bell(v-5,1.1);
    const plank=top ? timber(face,u,v,i,0.65) : timber(face,v,u,i+23);
    let col=light(plank,bevel+wear+tone[i]+4*sin(v*0.081+i));
    if(top) return col;
    if(slotted) {
        // The original little opening is partly cut through the leaf.
        // Its missing pixels are handled by the source mask.
        const a=u-40,b=v-37;
        const edge=min(23-abs(a),9-abs(b));
        if(edge>0) {
            const bar=mod(a+6,12)-6;
            if(edge>2.9) return abs(bar)<1.75 ? light(0x524d43,62*bell(bar+0.8,0.65)) : 0x161311;
            col=light(0x393530,49*bell(edge-1.5,0.54)-22*bell(edge,0.58));
            return stud(col,abs(a)-20,abs(b)-7.2,1);
        }
        col=light(col,29*bell(b-10.5,1.08)*clamp(24-abs(a)));
    }
    const y=v<(slotted?56:62)?v-(slotted?31:44):v-80;
    if(abs(y)<9) col=strap(col,u,y,slotted?75:-4);
    return latch(col,u-(side?4:0),v-59,n%4);
}

export function casing(u,v,side,n,timber) {
    // All three framed windows have the same opening. The single light
    // omits the center mullion. Keep the innermost rebate dark.
    const oak=n===1;
    const rail=v<16 || v>=49;
    const base=oak ? (side?0x925b3d:0x6e442c) : (side?0x9b8b7d:0x796c62);
    const grain=oak ? timber(base,rail?u:v,rail?v:u,rail?17:41,0.8)
        : light(base,5*sin(0.31*u+v*0.18)+4*sin(3.1*u+v*2.9)+5*sin(4*u-v));
    // The top surface extends past the sloping face to meet the wall.
    const end=108+max(0,16-v);
    if(v<2.5 || v>59.5 || u<-11.5 || u>end-0.5) return 0x271e19;
    // Inset the bevel by one source pixel along u. Every exposed
    // subpixel must be inside an original translucent run.
    const reveal=min(u-12,96-u,v-20,48-v,n===3?100:abs(u-56)-16);
    if(reveal>=0) {
        const a=mod(u+v*1.5,22), b=mod(u-v*1.5,22);
        const d=min(a,b,22-a,22-b);
        if(d>1.06) return -1;
        return light(0x3c3933,52*bell(d-0.74,0.29));
    }
    if(reveal>=-2.5) return 0x2e251d;
    const lip=22*bell(reveal+5.8,1.1)-36*bell(reveal+3.7,1.2);
    const moulding=20*bell(v-6,1.1)-21*bell(v-10,1.05)+27*bell(v-13.3,1.25)
        -30*bell(v-16,1.35)+27*bell(v-53,1.15)-32*bell(v-58,1.55);
    const shade=-26*bell(u+10,1.6)-29*bell(u-end+2,1.25)-22*bell(v-3,1.6);
    const color=light(grain,lip+moulding+shade);
    if(oak && (u<6 || u>98)) return stud(color,u<6?u+4:u-102,v<34?v-11:v-54,1.3);
    return color;
}

export function shutter(x,y,id,n,span,timber) {
    const side=id===291 || id===372;
    const open=id===322 || id===372;
    const a=side?y:x, b=side?x:y;
    // Open leaves are 16 source pixels tall with a 13-pixel gap.
    const lower=open && b>=116;
    const v=lower?b-116:b;
    const width=open?60:(span-11)*2;
    const u=a-v+12;
    const right=open?lower:u>=width;
    const k=right && !open?u-width:u;
    const edge=min(k,width-k);
    const base=n===2 ? (side?0x776b61:0x554a43) : (side?0x965f3d:0x70472f);
    if(v<2.6 || v>=59 || k<-0.6) return 0x23180f;
    if(k>width) {
        if(v<16 && k<width+16-v) return light(timber(base,k,v,23),-8);
        return light(timber(base,v,k,3),-29-21*bell(k-width-1,1.4));
    }
    const slats=v>=20 && v<49 && edge>10;
    const rail=v<=18 || v>50 || slats;
    const i=floor((v-20)/7.25);
    const wood=timber(base,rail?k:v,rail?v:k,slats?i+6:right?25:23,0.73);
    if(slats) {
        const t=mod(v-20,7.25);
        return light(wood,-39*bell(t-1,1.7)+22*bell(t-5.4,0.97)
            -28*bell(t-7,0.84)-32*bell(edge-10,2.9)+4*sin(i*4.7));
    }
    const inner=min(v-20,49-v,edge-10);
    const bevel=23*bell(inner+2.6,1.05)-37*bell(inner+0.45,1.35)
        -42*bell(edge,1.64)+17*bell(k-3,1.32)+23*bell(v-13.5,1.26)
        -29*bell(v-16,1.4)-30*bell(v-58,1.67);
    let col=light(wood,bevel);
    const h=right?width-k:k, j=v<35?v-19:v-53;
    if(h<19 && abs(j)<4) {
        const d=min(2.6-abs(j),16-h-abs(j),h-0.8);
        if(d>0) col=light(0x38332d,46*bell(j+1.44,0.68)-19*bell(j-2,0.88));
        col=stud(col,h-5,j,1.34);
    }
    return col;
}
