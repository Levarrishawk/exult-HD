// SPDX-License-Identifier: GPL-2.0-or-later
// Interior hangings, framed pictures, mirrors and plants in The Black Gate.
// Dimensions below are in 4x display pixels, sampled twice on each axis.
import {light,mix} from './portraits.mjs';
import {arrangement} from './flowers.mjs';
import {picture,mirror} from './gallery.mjs';

// Only the three ordinary states of each looking glass share this design.
// 848.3 onwards are a separate animated effect.
export const decorationFrames=new Map([
    [657,12],[678,12],[849,8],[293,8],[286,1],
    [282,4],[821,4],[999,8],[268,3],[848,3]
]);

const {min,max,abs,hypot,sqrt,sin,cos,exp,floor,PI}=Math;
const clamp=x=>min(1,max(0,x));
const mod=(x,d)=>x-d*floor(x/d);
const bell=(x,s)=>exp(-(x*x)/(s*s));
const fabrics=[0x78206d,0xa51a23,0x186033,0x263e94,0x3b383e,0x765039];
const gold=0xe7b34d;
function braid(x,d,shade=0) {
    const thread=sin(2.28*x-1.8*d);
    return light(gold,shade+24*thread+51*bell(d+0.68,0.54)-81*bell(d-1.41,0.64));
}

// A small stitched fleur-de-lis. Narrow stems and side petals remain
// legible when Exult compresses the motif along the slant of the wall.
function lily(x,y) {
    const u=abs(x);
    if(abs(y)>8||u>7) return false;
    if(abs(y-2)<0.78 && u<3.2) return true;
    if(y>2.9) return abs(u-(y-3)*0.73)<0.95 && y<5.6 || u<1.1 && y<6.5;
    if(u<1.75*max(0,1-abs(y+3.2)/5)+0.27 && y<1.1) return true;
    const b=u-4.3;
    return (b*b*0.27+(y+0.49*b+1.6)**2*0.4<1 || abs(u-2.75+0.7*y)<0.79 && y<1.35 && y>-2);
}
function weave(x,y,hash) {
    return (hash(floor(x),floor(y))-0.5)*12+3.5*cos(3.02*y)+2.4*sin(x*2.8+y*1.7);
}

function velvet(x,y,w,h,base,open,plain,f) {
    // Warp the weft and the embroidery together at the folds.
    const v=y/h,u=x/w;
    const split=0.39+0.1*v;
    const left=u<split;
    const edge=left ? x : w-x;
    const sweep=open ? (left ? 1 : -1)*w*(0.19*(1-v)**2+0.01*sin(7*v)) : 0;
    const a=x-sweep+0.65*sin(x*0.18+v*4)+sin(v*2.4+x*0.22);
    const phase=2*PI*(a/(w/(open?7:5))+0.051*cos(a*0.25)+0.05*v);
    const valley=clamp((1-cos(phase))*0.5);
    const b=y-2.35*cos(phase)*v-1.7*sin(u*PI);
    const fold=17*cos(phase)-29*valley**3+10*sin(phase)+14*bell(cos(phase+0.6)-1,0.33)
        +6*sin(phase*2.1-0.4)-17*bell(v,0.12);
    const nap=weave(a,b,f.hash)+9*(f.noise(a*0.065,b*0.093)-0.5);
    const bottom=h-3.4+1.42*cos(phase)+0.39*cos(a*0.22);
    const top=1.5+0.81*cos(u*PI*8);
    const selvedge=edge-1.5+0.72*sin(5*v);
    const opening=left ? w*(0.29+0.015*cos(8*v))-x : x-w*(0.642-0.016*cos(8*v));
    // The gathered swag spans the lintel. Preserve the clear gap below it.
    const arch=(left ? 0.53-0.18*clamp(u/split)**2
        : 0.35+0.17*sin((u-split)/(1-split)*PI));
    const swag=open ? h*arch-y : -100;
    const inner=open ? max(swag,opening) : w*abs(u-split);
    const d=min(selvedge,bottom-y,y-top,open?inner:w,(selvedge+bottom-y-1.64)*0.71);
    if(d<0) return -1;
    if(d<1.28) return light(mix(0x1f131b,base,0.18),fold*0.15);
    let fabric=base,shade=fold;
    if(!plain) {
        const row=floor((b+1)/21.5);
        const px=mod(a+row*12.5+5,25)-12.5,py=mod(b+1,21.5)-10.75;
        if(lily(px,py)) fabric=light(gold,19*sin(3*px+2*py)-17*abs(px)/6);
        else if(abs(px)+abs(py)*1.1<1.52) fabric=gold;
        else if(abs(abs(px)+abs(py)*1.17-11.8)<0.53) fabric=mix(base,gold,0.17);
    } else {
        shade+=5*sin(a*0.73)+6*cos(a*0.32);
    }
    if(!open) shade-=27*bell(inner,1.5);
    if(open && swag>-2.5) {
        const sweepFold=swag*0.56-0.5*sin(9*u);
        shade=0.35*fold+19*sin(sweepFold)-21*cos(1.35*sweepFold)-19;
        if(swag<0) shade-=31;
        else if(swag<4.4 && y>top+3.2)
            fabric=plain?light(base,35):braid(x,swag-2);
        else if(swag<6.3) shade-=40;
    }
    if(open && opening>0 && opening<4.6 && swag<0.1)
        fabric=plain?light(base,17):braid(y,opening-2.55,-18);
    if(min(bottom-y,selvedge)<4.9 && !plain) {
        const t=min(bottom-y,selvedge)-3.05;
        fabric=braid(selvedge<bottom-y?y:x,t,-15);
    }
    if(y-top<3.3) fabric=plain?light(base,-19):braid(x,y-top-1.6,-23);
    if(open&&swag<0) shade-=14*bell(swag,3.3);
    return light(fabric,nap+shade*(fabric===base?1:1.21));
}

// Two sizes of the same pictorial hanging. Draw its reclining figure in
// the loom's coordinates so the smaller panel retains the same scene.
function panel(x,y,f) {
    const a=x*180,b=y*66;
    const near=(u,v,w,h)=>((a-u)/w)**2+((b-v)/h)**2<1;
    const wave=cos(0.45*a+0.057*b);
    let c=light(0x8a1923,18*wave-0.19*b);
    const column=mod(a+7,23)-11.5;
    if(lily(column*0.88,mod(b+4+9*floor(a/23),22)-11)) c=0xc38a38;
    if(a>124 && b<43) {
        c=light(0x2a1930,9*wave);
        if(a>139 && a<167 && b<29 && near(153,25,14,24))
            c=mix(0x181c50,0x5962ab,b/30);
        if(near(158,11,3.2,3.5)) c=0xf4db89;
        if(a>132 && a<172 && abs(b-29)<1.7) c=0xac612a;
        if(a<141-0.32*b || a>165+0.21*b) c=light(0x511424,21*wave);
    }
    const shore=40+0.061*a-5*sin(a*0.061);
    if(b>shore) c=light(0x1d367a,14*cos(b*0.66+0.07*a)+10*wave);
    if(abs(b-shore-3)<1.5) c=0xb4732c;
    if(near(26,34,25,12)) c=light(0xd7a967,14*sin(0.7*a)-0.7*b);
    if(near(29,22,16,18) || near(22,32,17,9))
        c=light(0x68321a,19*sin(a*1.15+cos(0.42*b))+17*wave);
    // Ochre sleeve, raised hand and the little gold cup.
    if(a>39 && a<88 && abs(b-26+0.21*(a-39))<4.6) c=light(0xe6b27d,12*wave);
    if(near(86,16,4,4)) c=0xeab17a;
    if(abs(a-87)<0.9 && b>9 && b<17 || near(87,8,6,4.4)) c=light(gold,22*wave);
    if(near(33,17,9.4,10.8)) {
        c=light(0xe5ad7b,11-3*abs(a-34)-1.25*(b-14));
        if(b<10+0.26*(35-a) || a<26+1.5*cos(b*0.7)) c=0x7d4126;
        if(near(32,16,1.65,0.96)||near(39,15,1.6,0.92)) c=0x50241f;
        if(near(37,21,2.3,0.86)) c=0xa34b3e;
    }
    if(near(27,21,1.2,1.74)) c=0xffda79;
    const slope=b-0.132*a;
    const edge=26-4.1*cos(a*0.07);
    const hem=40+3.4*cos(0.083*a);
    if(a>34 && a<169 && slope>edge && slope<hem) {
        const fold=cos(a*0.38+slope*0.41+1.52*sin(slope*0.19))+0.58*cos(a*0.67-slope*0.1);
        c=light(0xe2a878,22*fold-0.86*(slope-23));
        if(a>73) c=light(0xead1aa,23*fold-1.86*(slope-23));
        if(abs(slope-hem+1.72)<1.1 || abs(a-72+0.31*slope)<1.48) c=0xbc742e;
    }
    if(near(41,30,12,8) || a>37 && a<72 && abs(b-31-(a-38)*0.37)<4.36)
        c=light(0xd09369,12*wave+33*bell(b-29-(a-38)*0.37,2.5));
    if(near(74,44,7,3.2)) c=0xedbd91;
    return light(c,9*(f.noise(a/1.8,b)-0.5));
}

// Keep the torn hanging's irregular outline and the pictorial border.
function antique(s,x,y,w,h,torn,f) {
    if(!s) return -1;
    const u=x/w,v=y/h;
    const fold=sin(2*PI*u*3+v*0.52)+0.5*cos(u*34-v);
    const warp=weave(x+fold,y,f.hash);
    if(torn) {
        const blue=(s.color&255)-(s.color>>16);
        let c=blue>12 ? mix(0x203464,s.color,0.32) : mix(s.color,0x7b542f,0.26);
        if(blue>12 && lily(mod(x+11*floor(y/22),23)-11,mod(y,22)-11)) c=mix(c,gold,0.64);
        if(s.edge>0.25) c=mix(c,0x987c57,f.hash(floor(x),floor(y))*0.53);
        return light(c,warp+14*fold-4);
    }
    const d=min(x,w-x,y,h-y);
    const along=min(x,w-x)<min(y,h-y)?y:x;
    let c=panel((x-8)/(w-16),(y-8)/(h-16),f);
    if(d<8.8) {
        c=0x921e28;
        if(d<1.4 || d>7.6) c=0x381721;
        else if(d<2.7 || d>6.75 || abs(mod(along,7)-3.5)+abs(d-4.7)<1.95)
            c=braid(along,d-4,-21);
    }
    return light(c,warp+6*fold);
}

// Gold suspension cord, scarlet piping and a fringed hem around the
// original heart emblem. The diagonal silver stroke crosses the field.
function banner(x,y,w,f) {
    const a=x-w*0.5,b=abs(a);
    const cord=abs(y-2.6-b*0.289);
    if(y<13) return b<39 && cord<2.35 ? (cord<1.3?braid(a,cord):0x522817) : -1;
    if(y<21) {
        if(b>41.5) return -1;
        return b>37.3?braid(2*a,y-17):light(0x68351b,79*bell(y-15,1.26)-42*bell(y-19,1.2));
    }
    const fold=cos(0.237*x+0.006*y);
    const v=y-fold*1.16;
    if(b>37.3 || y>92.8) return -1;
    if(v>84) {
        const t=mod(x,4)-2;
        return abs(t)<1.64?braid(y,t,-28+11*fold):-1;
    }
    const d=min(37-b,v-19,84-v);
    let c=d<1.62?0x441120:d<6?0xbd2034:d<7.8?gold:0x86166d;
    if(d>8) {
        const h=(v-52)*1.15;
        const heart=hypot(a+(a<0?9:-9),h+8)<11.6 || (h>-9 && h<20 && b<18-0.9*h);
        if(heart) c=light(0xdd1838,-h*2.6-1.05*a+66*bell(hypot(a+12,h+13),3.2));
        const t=(a-h)*0.707,l=(a+h)*0.707;
        if(abs(l)<3.55 && t>-8 && t+abs(l)*2<36) c=l<0?0xf6f1d8:0x9196a3;
        if(abs(t+8)<1.9 && abs(l)<9 || t<-9 && t>-21 && abs(l)<2.1) c=light(0x935125,23*cos(2*t));
    }
    return light(c,12*fold+weave(x,v,f.hash));
}

export function decoration(source,id,n,palette,f) {
    if(id===999) return arrangement(source,n,f);
    const side=[678,293,821,268].includes(id);
    const h=4*(side?source.w:source.h);
    const w=4*(side?source.h:source.w)-h+4;
    const glass=id===268 || id===848;
    const curtain=id===657 || id===678;
    const tapestry=id===849 || id===293;
    const original=tapestry && [4,5,7].includes(n) ? f.surface(source,palette) : null;
    // Undo the shear before drawing. Both facings use the same patterns,
    // while each frame retains its own canvas and registration in Exult.
    return (i,j)=>{
        const x=((side?j:i)+0.5)/2,y=((side?i:j)+0.5)/2;
        const u=x-y+2;
        if(glass) return mirror(x,y,n,f);
        if(id===286) return banner(u,y,w,f);
        if(curtain) return velvet(u,y,w,h,fabrics[n>>1],!(n&1),n>=10,f);
        if(original) return antique(original((i+0.5)/2,(j+0.5)/2),u,y,w,h,n===7,f);
        if(tapestry) return velvet(u,y,w,h,fabrics[[3,1,0,2,0,0,4][n]],false,false,f);
        return picture(u,y,w,h,n,f);
    };
}
