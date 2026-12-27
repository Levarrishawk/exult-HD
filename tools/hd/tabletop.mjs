// SPDX-License-Identifier: GPL-2.0-or-later
// Loose objects use the original frame registration. Work in display
// pixels, at two samples per axis. A negative colour leaves a hole.
import {light,mix} from './portraits.mjs';
import {meal} from './food.mjs';

const seq=n=>Array.from({length:n},(_,i)=>i);
export const tabletopFrames=new Map([
    [642,seq(30)], [761,seq(5)], [797,seq(4)], [675,seq(21)],
    [628,seq(16)], [824,seq(6)], [616,seq(16)], [340,seq(9)],
    [682,seq(12)], [839,[0,1]], [944,seq(6)], [717,seq(6)],
    [388,seq(14).filter(n=>n!==6 && n!==7)], [615,seq(5)], [377,seq(32)],
    [336,seq(16)], [338,seq(16)]
]);
const {abs,sin,cos,floor,min,max,hypot,exp,sqrt,atan2}=Math;
const clamp=t=>min(1,max(0,t));
const bell=(v,w)=>exp(-(v*v)/(w*w));
const mod=(v,w)=>v-w*floor(v/w);
const ink=0x241810, gold=0xd99c40, paper=0xe9ce94;
const box=(x,y,w,h,r=0)=>{
    const a=max(-x,x-w)+r,b=max(-y,y-h)+r;
    return r-min(0,max(a,b))-hypot(max(a,0),max(b,0));
};
function segment(x,y,a,b,u,v) {
    const dx=u-a,dy=v-b;
    const t=clamp(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy));
    return hypot(x-a-t*dx,y-b-t*dy);
}
function linen(c,x,y,f) {
    return light(c,14*(f.hash(floor(x),floor(y))-0.5)+9*(f.noise(x/6,y/7)-0.5));
}
function bead(c,x,y,r) {
    const d=hypot(x,y);
    if(d>r+0.96) return -1;
    if(d>r) return ink;
    return light(c,-39*(x+y)/r+85*bell(hypot(x+r*0.3,y+r*0.4),r*0.41)-34*(d/r)**3);
}
// Irregular strokes grouped into short lines. Marks follow the curvature
// of each leaf, leaving the actual document text to Exult.
function script(x,y,w,h,c,seed,f) {
    if(x<0 || y<0 || x>w || y>h) return c;
    const row=floor(y/4.25),u=mod(y,4.25),col=floor(x/2.4);
    const r=f.hash(col+seed*13,row);
    if(x<5.4 && y<6.4) {
        const d=max(abs(x-2.6),abs(y-3.25)*0.8);
        if(d<2.48) return d>1.4 || abs(x-y*0.6)<0.6 ? 0x9e3020 : gold;
        return c;
    }
    if(r<0.12 || x>w*(0.72+0.31*f.hash(row,seed+5))) return c;
    const stroke=abs(u-2.36+0.38*sin(x*1.67+row));
    if(stroke<0.51 || (mod(x+0.22*y,2.4)<0.92 && u<3 && u>1.36-r*1.35))
        return mix(c,0x34221b,0.57+0.39*r);
    return c;
}

const bindings=[0x686019,0x362f2f,0x646135,0x55532b,0x263994,0x1a2b69,
    0x771a1f,0x644033,0x203460,0x935741];
function book(x,y,w,h,n,spell,f) {
    const family=spell ? 1 : floor(n/3);
    const open=!spell && n%3===0, upright=spell ? n>=3 : n%3===2;
    const leather=bindings[family];
    const leaf=[1,4,5,8].includes(family)?0xd6cfc1:family===0?0xf2e59f:paper;
    if(upright) {
        const z=min(w*0.54,18),a=x-y,b=x+y;
        const side=x-z,depth=h-w;
        const v=y-max(0,side);
        if(v<0 || v>depth+z || (a>z-1) || (b<1.4) || x<1 || x>w-1) return -1;
        if(min(x,w-x,v,depth+z-v)<1.5) return ink;
        if(side>0) {
            const d=min(side,w-z-side,v,depth+z-v);
            if(abs(d-3)<0.76 || abs(v-8)<1) return gold;
            return light(leather,15*cos(side*0.23));
        }
        if(min(v,depth+z-v)<4.8) return 0xa97532;
        return light(leaf,-37+10*sin(x*2.3)-37*bell(x-z,3));
    }
    const thick=open?5:6,dx=w-thick,dy=h-thick;
    const z=max(0,x-dx,y-dy),u=x-z,v=y-z;
    const d=box(u,v,dx,dy,3.4);
    if(z>0) {
        if(min(u,v)<2 || z>=thick-0.65) return -1;
        if(z>thick-2.7 || z<1.4 || min(u,v)<4) return light(leather,-26);
        return light(leaf,-48+13*cos(z*3.6));
    }
    if(d<0) return -1;
    if(d<1.3) return ink;
    if(!open) {
        const side=min(u,dx-u),end=min(v,dy-v);
        const c=linen(leather,u,v,f);
        if(abs(d-4)<0.68 || (side<8 && end<8 && side+end<12))
            return light(gold,14*sin(v));
        if(u<6) return light(c,26*sin(u*0.83));
        const a=u-dx/2-1,b=v-dy*0.44;
        if(spell && !n) {
            if(abs(v-dy*0.48)<2.5 && u>dx*0.46) return light(0x969797,38*cos(v));
            if(hypot(a,b)<3.7) return bead(0x2755a9,a,b,3.2);
        }
        if(abs(a)<dx*0.24 && abs(b)<dy*0.132)
            return min(dx*0.24-abs(a),dy*0.132-abs(b))<1.2 || abs(abs(a)+abs(b)-3)<0.9 ? gold : light(c,-16);
        return light(c,16*bell(d-2.2,1)-27*bell(d,1.2));
    }
    const half=dx/2,dist=abs(u-half),t=dist/half;
    const page=v+2.9*sin(t*3.14),margin=min(page-3.8,dy-2.1-page,half-2.8-dist);
    if(margin<0) return light(leather,16*bell(d-2,0.74));
    let c=linen(leaf,u,v,f);
    if(margin<1.2) c=light(c,-55);
    c=script(mod(u,half)-6,page-7.25,half-12,dy-11,c,n+(u>half?1:0),f);
    return light(c,12*sin(t*4.3)-65*bell(dist,2.35)-14*bell(dist-half+4,2));
}
function scroll(x,y,w,h,n,f) {
    const a=x-w/2, u=abs(a);
    const small=n===2 || n===3;
    if(small) {
        const end=n===2?16:36;
        const r=hypot(x-w*0.58,y-end+2);
        if(r<5.8) return light(0xa21c29,36*bell(r-3.4,0.7)-6*(y-end)-22*bell(r,1.3));
        const tail=y-end;
        if(tail>0 && abs(abs(x-w*0.58)-tail*0.43)<2.4 && y<h-2) return light(0x792551,13*sin(x));
        const d=box(x-1,y-1,w-2,end,2);
        if(d<0) return -1;
        if(d<1.6) return ink;
        const c=linen(0xead9bd,x,y,f);
        return n===2 ? light(c,-18*bell(y-11,1)) : script(x-6,y-7,w-13,end-13,c,n,f);
    }
    const b=min(y,h-y);
    if(b<19) {
        const r=abs(b-11.5);
        const collar=u-w*0.29;
        if(collar>3) {
            const knob=bead(0xac7330,collar-4,b-11.5,3);
            if(knob>=0) return knob;
            if(r>1.9 || u>w*0.42) return -1;
            return 0x6d3514;
        }
        if(abs(collar)<3.1 && r<9.6)
            return light(gold,31*bell(collar+1,1.1)-34*bell(r-8.5,1)-26*cos(collar*1.7));
        if(r>7.8) return -1;
        if(r>6.5) return ink;
        return light(linen(0xdfb869,x,y,f),54*bell(b-9.4,2.6)-64*bell(r-6,2.1));
    }
    if(u>21) return -1;
    if(u>19.6) return 0x69401d;
    const c=n===0 ? linen(0xe2bc77,x,y,f)
        : script(a+15,y-23,30,h-45,linen(0xefd898,x,y,f),n,f);
    return light(c,-51*bell(b-18,4.4)-22*bell(u-18,1.4));
}

function writing(x,y,w,h,n,f) {
    if(n===1 || n===14 || n===15) {
        const u=n===1 ? x : w-x,t=y/h;
        const shaft=w*(0.17+0.68*t*t);
        const dx=u-shaft;
        const feather=sin(3.14*clamp((t-0.035)/0.74))**0.67;
        const width=w*0.245*feather;
        if(abs(dx)<1.47 && t>0.04 && t<0.96)
            return t>0.79 ? 0x412615 : 0xeac189;
        if(abs(dx)>width || t>=0.78 || t<=0.035) return -1;
        const barb=y-abs(dx)*0.68+0.012*dx*dx;
        if(mod(barb,8.6)<0.73 && abs(dx)>width*0.62 && t>0.25 && t<0.6) return -1;
        return light(n===14 ? 0x2d539a : 0xae8052,14*sin(barb*3.14)-dx*2.5-24*bell(abs(dx)-width,1));
    }
    if(n===6 || n===13) {
        const d=box(x-1,y-1,w-2,h-2,2);
        if(d<0) return -1;
        if(d<1.23) return ink;
        return script(x-5,y-6,w-10,h-11,linen(0xead9b9,x,y,f),3,f);
    }
    if(n===2) {
        const d=box(x-1,y-2,w-2,h-4,4);
        if(d<0) return -1;
        const r=hypot(abs(x-w/2)-16,(y-11)*1.2);
        if(r<6.5) return r<4.8 ? 0x181926 : light(0xaaa493,40*sin(x));
        return light(0x918776,39*bell(d-2,1.5)-54*bell(d,1)-45*clamp((y-h+8)/4));
    }
    if(n===16) {
        const u=x-w*0.46,v=y-h*0.33,r=hypot(u,v);
        if(r<16.1) {
            if(r>14.8) return ink;
            if(r>11.6) return light(gold,-(u+v)*1.8);
            return light(0xb6c8d6,53*bell(u-v+3,2.8)-2*v);
        }
        return segment(x,y,18,27,28,48)<3.2 ? light(gold,27*sin(x-y/2)) : -1;
    }
    if(n===0) {
        const a=x-w/2;
        if(abs(a)<15 && y>4 && y<19) {
            return light(0x9c571d,39*bell(y-8,2)-33*bell(y-18,2)+27*bell(abs(a)-10,1.1));
        }
        return abs(a)<3.4+2.8*bell(y-48,2.7) && y>=18 && y<52 ? light(0x78421c,-6*a) : -1;
    }
    if(n===11) {
        const d=box(x,y,w,h,2);
        if(d<0) return -1;
        if(d<4) return light(0x824521,32*bell(d-2,1));
        const q=mod(x-4,7)-3.5;
        const v=y-(q>0?0.37:0);
        if(abs(v-17)<2) return 0x7e4922;
        const t=mod(v-5+floor(x/7)*3,10)-5;
        const c=bead(0xb26a29,q,t,2.4);
        return c>=0 ? c : abs(q)<0.63 ? gold : 0x302218;
    }
}

// Reflect a tall window on the lit side of a curved vessel. Keep a dark
// band alongside the highlight so clear glass is visible on a white plate.
function curved(c,u,glass) {
    const a=abs(u);
    const v=21-29*u-51*a**3+21*bell(u-0.78,0.12)
        +(glass?93:37)*bell(u+0.46,0.16)-23*bell(u+0.24,0.1);
    return light(c,v);
}

function bottle(x,y,w,h,n,potion,f) {
    const colors=potion ? [0x707ce5,0xe3b52d,0xa71b2b,0x319029,0xce6718,
        0xb449ae,0xcecec1,0x343737,0x8c3519] :
        [0x316129,0x17883d,0xa0599b,0x88512c,0x795136,0x287031,0x58341d,0xb6b6ac,
        0x24773a,0xc97733,0x7789ad,0x951e18,0xc1789c,0x9d7842,0xb59c63,0x242fab];
    const c=colors[n], u=x/w,v=y/h;
    const size=min(w,h),s=(u+v)*0.5;
    const q=(u-v)*size*0.7071;
    const long=!potion && [1,2,10,11,12,15].includes(n);
    const wicker=!potion && n===5;
    const shoulder=long ? 0.57 : 0.43;
    const r=size*(long?0.2:potion?0.29:0.282);
    const stem=size*(long?0.073:0.102);
    const t=(s-0.68)*1.4142*size;
    const glass=potion || ![3,4,6,13,14].includes(n);
    const bulge=r*sqrt(clamp(1-(t/(r*(long?1.27:1.02)))**2));
    const lip=bell(s-0.159,0.035)*size*0.055;
    const body=s<0.66 ? max(bulge,stem+(r-stem)*clamp((s-shoulder+0.08)/0.24)) : bulge;
    const width=body+lip;
    const d=min(width-abs(q),(s-0.084)*size*1.4142);
    if(d<0 || width<0.12) return -1;
    if(d<1.27) return ink;
    if(s<0.124) return light(0xae7646,-6*q+9*sin(q*2));
    const p=q/width;
    let col=curved(c,p,glass);
    if(glass && s<0.50) col=mix(col,0xb6c6bd,0.33);
    if(wicker && s>0.61) {
        const a=mod(q,5.54),b=mod(t,5.54);
        col=light(curved(0xb87c2f,p,false),13*cos(t*1.2)+12*sin(q*1.2)-40*bell(min(a,b),0.93));
        if(s<0.647) col=light(0xa8772d,28*sin(q*1.75)-26*p);
    }
    if(!potion && (n===3 || n===4 || n===6 || n===12) && abs(t)<5.3 && abs(p)<0.79) {
        const border=min(5.3-abs(t),10*(0.79-abs(p)));
        col=border<1.1 ? 0xaf813d : curved(n===3?0x9b2a21:0xd6bf8c,p,false);
        if(abs(t)<1 && abs(q)<3.7) col=0x653819;
    }
    const glint=bell(q+r*0.34,1.56)*bell(t+0.34*r,2.3);
    if(abs(s-0.165)<0.018) col=light(0xc99951,-31*p);
    return light(col,58*glint+26*bell(s-0.17,0.015)-33*bell(d-1.2,1.2)
        -27*clamp(t/r)+7*(f.noise(x/2,y/2)-0.5));
}

function vessel(x,y,w,h,id,n,f) {
    const pitcher=id===824,pot=id===944;
    const k=n>>1;
    const glass=!pot && !pitcher && (k===0 || k===2);
    const handle=pitcher || (!pot && [1,4,5].includes(k));
    const stem=!pot && !pitcher && (k===0 || k===7);
    const base=pot ? [0x75716c,0x817f76,0x827d77,0x7e5036,0x384f9c,0xb6812b][n] :
        pitcher ? [0x78864d,0x975f32,0x938e81][k] :
        [0x85accb,0x995b3b,0x819ecb,0x89847c,0x956348,0xad8252,0x534d4b,0xd09a31][k];
    // Circular lip in the horizontal plane, with the body projected down-right.
    const r=min(w,h)*(pot?0.344:stem?0.271:pitcher?0.282:0.312);
    const ax=(w-2*r)*(pot?0.23:0.13)+r,ay=(h-2*r)*0.16+r;
    const a=x-ax,b=y-ay,d=hypot(a,b);
    const length=min(w-ax-r,h-ay-r)-1.1;
    const z=clamp((a+b)/(2*length)),t=z*length;
    const q=(a-b)*0.7071/r;
    const side=hypot(a-t,b-t);
    const rim=r*(pitcher?0.79:1);
    const lip=stem ? hypot((a+b)*0.96,(a-b)*0.68) : d;
    const grain=(f.hash(floor(x),floor(y))-0.5)*7;
    if(lip<rim) {
        if(lip>rim-1.15) return ink;
        const edge=rim-lip;
        const inside=light(mix(base,0x171418,glass?0.43:0.68),2.4*(a+b)+grain);
        if(edge>3.1) {
            if(id===628 && n===15) return light(0x8f2031,2*b+43*bell(a+3,1.1)*bell(b,3));
            return light(inside,14*bell(edge-4.4,1.1)+(glass?59*bell(a-b+4.5,1.35):0));
        }
        return light(base,52-(a+b)*2.6+23*bell(edge-2.1,0.6));
    }
    if(stem) {
        const foot=hypot((x-w*0.778+y-h*0.778)*0.96,(x-y)*0.68);
        const radius=1-0.82*clamp((z-0.22)/0.49)**2;
        if(foot<r*0.65) return foot>r*0.52 ? ink : light(base,12-17*q);
        if(a+b<0 || abs(q)>radius || z>=1) return -1;
        if(abs(q)>radius-0.09) return ink;
        return light(curved(base,q/radius,true),-23*z+17*bell(z-0.61,0.1));
    }
    const contour=r*(pitcher ? 1+0.22*sin(3.14*z) : 1);
    if(side<contour) {
        if(contour-side<1.4) return ink;
        const bands=(!glass && !pot && !pitcher && k===1) ? 12*sin(q*16)-16*bell(z-0.73,0.04) : 0;
        return light(curved(base,q,glass),bands+grain-31*z+20*bell(d-rim,1.6));
    }
    if(handle) {
        const loop=hypot((x-w*0.76)/(w*0.164),(y-h*0.354)/(h*0.237));
        if(abs(loop-0.91)<0.32) return abs(loop-0.91)>0.2 ? ink : light(base,23*cos(loop*7));
    }
    return -1;
}

function plate(x,y,w,h,n,f) {
    const timber=n>=1 && n<=4;
    const u=x-w/2,v=y-h/2;
    const r=hypot(u,v),ellipse=hypot(u/(w*0.5),v/(h*0.5));
    const d=n>=1 && n<=3 ? box(x,y,w,h,4) : w/2-r;
    if(d<0.85) return -1;
    if(d<2.3) return ink;
    const theta=atan2(v,u),shine=sin(theta+0.87);
    if(timber) {
        const edge=n===4 ? d : (1-ellipse)*min(w,h)/2+1;
        const c=f.timber(n===4?0x9e6836:0x8a5527,x,y,23,0.84);
        return light(c,23*bell(d-3.5,1.2)-22*bell(d-5.3,0.94)
            +26*shine*bell(edge-7,2.25)-17*clamp(edge-7));
    }
    const rim=n===0 ? 8.2 : 6;
    let c=linen(0xe3dacf,x,y,f);
    if(n===5 && abs(d-3.66)<0.54) c=0x998475;
    if(n===0 && (abs(d-4.1)<0.87 || (abs(d-6.5)<1.34 && cos(theta*16)>0.38)))
        c=0x345898;
    return light(c,36*shine*bell(d-rim,1.76)-21*shine*bell(d-3.5,1.9)
        -16*clamp((d-rim)/2.6)-26*bell(d-2.1,0.85));
}

// The last two bottle frames show the same lidded tankard with and
// without froth. Keep the handle, metal bands and foot in registration.
function tankard(x,y,full,f) {
    if(full) y-=16;
    const t=(x+y-40)*0.5,q=(x-y)*0.7071;
    const lid=hypot(x-18,y-18);
    const a=segment(x,y,29,13,36,7);
    const b=segment(x,y,36,7,52,23);
    const c=segment(x,y,52,23,46,31);
    const loop=min(a,b,c);
    let col=loop>3.86 ? -1 : loop>2.55 ? ink : light(0x81796b,17*cos(loop));
    const r=segment(x,y,18,18,39,39);
    if(r<14.4) {
        const wood=f.timber(0x98652b,t,q,33,0.65);
        const band=min(abs(t-4),abs(t-18));
        col=r>13.2 ? ink : curved(band<2 || t>19 ? 0x857969 : wood,q/14,band<2);
        if(t<19 && band>=2) col=light(col,-27*bell(mod(q,6)-1,0.87));
    }
    if(lid<14) col=lid>12.8 ? ink : light(0x69635c,38*bell(lid-11,1.4)-23*bell(lid-9,1.5)-q*2);
    if(full) {
        const cap=min(lid-13,hypot(x-27,y-13)-7,hypot(x-12,y-12)-9,
            hypot(x-15,y-23)-9,segment(x,y,16,29,26,39)-3.7);
        if(cap<0) return light(linen(0xf7eacf,x,y,f),-54*bell(cap,1.9)+7*sin(x*2)*sin(y*2));
        if(segment(x,y,19,5,34,-11)<3.3) return light(0x777571,23*cos(x+y));
        if(segment(x,y,10,3,30,0)<4.4) return light(0x787368,41*bell(y,1.4));
    }
    return col;
}

function utensil(x,y,w,h,n) {
    if(n>=8) y=h-y;
    const a=x-w/2, v=y/h, u=abs(a), kind=(n%8)>>1;
    const bowl=hypot(a/(w*0.43),(v-0.24)/0.209);
    if(kind===2 && bowl<1) return bowl>0.81 ? ink : light(0x989494,35*sin(a*0.55)+16*cos(v*14));
    if(kind===0 && v<0.44) {
        if(v<0.043 || u>w*0.37 || (v<0.31 && abs(mod(a+2.8,5.6)-2.8)>1.66)) return -1;
        return u>w*0.31?ink:light(0xa6a39d,43*cos(a*1.15));
    }
    if(kind===1 && v<0.58) {
        if(v<0.04 || a < -3*clamp(6*v) || a>3.3) return -1;
        return u>2.1 ? ink : light(0xb5b4a8,-14*a);
    }
    if(v<0.31 || v>0.96 || u>2.49+bell(v-0.87,0.11)) return -1;
    return u>1.57 ? ink : light(kind===1?0x874823:0x9b9895,-24*a);
}

// Shape 338 can extend one or two source pixels past its unlit partner.
// Work relative to the same base so the candlestick stays fixed in place.
function luminary(source,n,lit) {
    const left=[6,5,7,16,32,24,8,6,17,9,22,22,23,22,21,23][n];
    const above=n===4?24:n===5?32:n===8?6:left;
    const ox=(source.left-left)*4,oy=(source.above-above)*4;
    const metal=[4,5,12,13].includes(n)?0xbd8030:0x72645a;
    const red=n===7||n===9||n===10;
    const candles=[];
    const rods=[];
    const balls=[];
    const bar=(a,b,c,d,r)=>rods.push([a,b,c,d,r]);
    const foot=(x,y,r)=>balls.push([x,y,r]);
    const taper=(x,y,len,r)=>candles.push([x,y,len,r]);
    if(n===3 || n===4 || n===5) {
        const iron=n===3;
        const tips=iron?[[6,29],[14,25],[21,21],[25,14],[29,6]]:
            [[6,6],[33,10],[46,10],[66,10],[93,6]];
        const cx=iron?44:69,cy=iron?44:43,end=iron?61:111;
        for(const [x,y] of tips) {
            const z=iron?14:20;
            taper(x,y,z,3.6);
            bar(x+z,y+z,cx,cy,3.7);
            foot(x+z,y+z,4.8);
        }
        bar(cx,cy,end,iron?61:83,5.1);
        foot(cx,cy,7);foot(end,iron?61:83,iron?8:12);
    } else if(n>=10) {
        const end=[79,76,78,78,75,78][n-10];
        const short=n===12||n===15;
        bar(31,31,end,end,5.1);
        if(n===10||n===12||n===14) {
            bar(end-10,end+9,end+9,end-10,4.3);
            bar(end-8,end-8,end+9,end+9,4.1);
        }
        foot(end,end,n===10 || n===12 || n===14?8:10.3);
        foot(34,34,8.4);foot(27,27,10.2);
        taper(short?21:8,short?21:8,short?6:19,6.6);
    } else if(n===8) {
        bar(3,3,22,13,4.1);bar(38,12,55,6,2.7);
        bar(55,6,63,16,2.7);bar(63,16,42,17,2.7);
    } else {
        const short=n===2;
        if(n===6 || short) {
            foot(22,22,short?9.1:10.7);
            bar(17,16,26,10,3);
            bar(26,10,29,16,2.8);
            bar(29,16,26,21,2.8);
        }
        if(n===9) foot(32,32,5.3);
        const tip=short?19:n===7?5:7;
        const end=[25,21,23,0,0,0,20,22,0,30][n];
        taper(tip,tip,end-tip,n===1?3.6:n===7?4.6:5.7);
    }
    return (i,j)=>{
        const x=n===5?j-oy:i-ox,y=n===5?i-ox:j-oy;
        let col=-1;
        for(const [a,b,c,d,r] of rods) {
            const q=segment(x,y,a,b,c,d);
            if(q<=r) col=q>r-1.2?ink:curved(metal,(q/r)*Math.sign(x-a-y+b),true);
        }
        for(const [a,b,r] of balls) {
            const sphere=bead(metal,x-a,y-b,r);
            if(sphere>=0) col=sphere;
        }
        if(n===6) {
            const r=hypot(x-22,y-22);
            if(r<10.5) col=light(0x754e2c,42*bell(r-9,0.95)-23*bell(r-7.5,1.4)+8*sin(r*4));
        }
        if(n===8) {
            const r=hypot((x-32)/19,(y-15)/10);
            if(r<1) col=r>0.91 ? ink : light(0xa76c35,27*sin(r*6)-2*(y-15));
            if(hypot(x-32,y-9)<5) col=0x392216;
        }
        for(const [a,b,len,r] of candles) {
            const along=(x-a+y-b)/2,q=(x-a-y+b)*0.7071;
            const d=segment(x,y,a,b,a+len,b+len);
            if(d<r) {
                const wax=red ? 0x9e1f22 : 0xe3c798;
                col=d>r-1.12 ? ink : light(wax,15-24*q/r-21*clamp(along/len)
                    +27*bell(along,1.5)+23*bell(q+1.8,0.91)*bell(along,5));
            }
            if(along<0 && along>-5 && abs(q)<1.12) col=ink;
        }
        if(lit) {
            const tips=n===8?[[2,2]]:candles;
            for(const [a,b] of tips) {
                const cx=max(3.8-ox,a-3.1),cy=max(4.2-oy,b-3.3);
                const u=x-cx,v=y-cy;
                const r=hypot((u-0.31*v)/3.54,v/4.74);
                if(r<=1) return mix(0xfffaab,0xfe701a,clamp((r-0.34)*1.5));
                if(col>=0) col=mix(col,0xffb03a,0.73*bell(r,2.23));
            }
        }
        return col;
    };
}

// The original enchanted frame has an extra perimeter of moving light.
// Keep its actual palette phases in the engine. The companion image holds
// the starting colors for still previews. Both sizes share the same tilt.
function hourglass({w,h,pixels},n,palette) {
    const halo=[];
    if(n) pixels.forEach((slot,k)=>{
        if(slot<224||slot>231)return;
        const p=3*slot,color=palette[p]*65536+palette[p+1]*256+palette[p+2];
        halo.push({x:k%w+0.5,y:floor(k/w)+0.5,ink:{slot,color}});
    });
    const edge=n?0x0b1040:0x301b0c, dark=n?0x09087b:0x824208;
    const metal=n?0x3939ec:0xe1a423,shine=n?0xbabaff:0xffec80;
    const glint=n?0xe3faff:0xfffcce;
    const len=n?6.05:5.89, radius=n?4.8:4.67;
    return (i,j)=>{
        const x=(i+0.5)/8,y=(j+0.5)/8;
        const u=0.743*(x-w/2)+0.669*(y-h/2),v=0.669*(x-w/2)-0.743*(y-h/2);
        const a=abs(u),b=abs(v),t=v/radius;
        const cap=hypot((a-len)/2.39,t);
        const lip=hypot((a-len-0.86)/2.39,t);
        const base=hypot((a-len+0.76)/2.39,t);
        // Distance from the outer curve. Use the closest source shimmer
        // even where its one-pixel stair steps were rounded off.
        const outside=a<=len+0.86?b-radius:(lip-1)*(2.4+1.8*t*t);
        if(outside>0.17) {
            if(!n||outside>1.11)return -1;
            let near,dist=Infinity,glow=0x152998,weight=0.025;
            for(const p of halo){
                const d=(p.x-x)**2+(p.y-y)**2;
                if(d<dist){dist=d;near=p;}
                if(d<3.5) {
                    const gain=exp(-d*1.9);
                    glow=mix(glow,p.ink.color,gain/(weight+gain));
                    weight+=gain;
                }
            }
            const phase=0.13*cos(u*3.2+v*1.2);
            if(abs(outside-0.57)<0.23+phase||dist<0.125)return near.ink;
            return mix(0x152998,glow,0.95-abs(outside-0.55)*1.25);
        }
        if(outside>-0.18)return edge;
        // The far end is seen from inside. Its curved rim goes behind
        // the lower bulb. Only the near end has a visible domed lid.
        const reflection=bell(t-0.44,0.18)+0.35*bell(t+0.54,0.14);
        let c=-1;
        if(min(cap,base,lip)<1.03) {
            c=mix(dark,metal,0.45+0.45*t);
            c=mix(c,shine,reflection);
            if(base<0.98)c=light(mix(dark,metal,0.38+0.28*t),-12);
            if(abs(base-0.96)<0.075)c=edge;
        }
        if(a<5.88){
            const r=0.48+2.3*sqrt(max(0,1-((a-3.18)/3.18)**2));
            const q=v/r;
            if(abs(q)<1.04){
                const sand=u<0?a<(n?0.63:2.23)-0.42*q*q:
                    a>(n?2.12:2.87)+0.37*b;
                const grain=12*sin(32.4*x+11*cos(y*42));
                const crystal=mix(n?0x526599:0x706955,n?0xc6dbff:0xc9cfd0,0.61+q*0.35);
                c=sand?light(mix(0xac4110,0xffb143,0.7+0.28*q-0.39*q*q),grain):crystal;
                if(!sand&&u>0&&b<0.15)c=0xffcd70;
                c=mix(c,0xffffff,0.86*bell(q-0.55,0.12)+0.44*bell(q+0.8,0.1));
                c=mix(c,0xffffff,bell(a-2.8,0.54)*bell(q-0.32,0.29));
                if(a<0.32)c=mix(c,n?0x87a5e6:0xffdd8d,0.62);
                if(abs(q)>0.9)c=q>0?0xf3ffff:0x48475c;
            }
        }
        if(a<len+0.1 && b>radius-1.24) {
            const d=b-radius+0.68;
            c=abs(d)>0.47?edge:mix(dark,metal,0.93-0.62*abs(d));
            c=mix(c,glint,bell(d-0.18,0.15)*(0.7+0.25*cos(u*1.4)));
            if(abs(a-4.82)<0.29)c=abs(a-4.82)<0.13?shine:dark;
        }
        if(u<0&&min(lip,cap,base)<1){
            c=mix(dark,metal,0.6+0.23*t);
            c=mix(c,shine,reflection*0.8);
            if(lip<0.99) {
                const z=sqrt(max(0,1-lip*lip));
                c=mix(metal,shine,0.26+0.65*t+0.16*z);
                c=mix(c,glint,bell(t-0.44,0.32)*bell(a-len-1.25,0.89));
                if(lip>0.8)c=lip>0.9?mix(metal,glint,0.6+0.45*t):mix(dark,metal,0.36);
            }
        }
        return c;
    };
}
function glassware(x,y,w,h,n) {
    const u=x/w,v=y/h, ax=(u+v)/2;
    const across=(u-v)*0.7071;
    const tube=segment(u,v,0.202,0.202,0.78,0.78);
    const blue=0x526cc1;
    if(n>=10) {
        const d=hypot(u-0.5,v-0.5);
        if(d>0.47) return -1;
        if(d>0.42) return 0x17234a;
        return light(blue,99*bell(hypot(u-0.34,v-0.29),0.108)-66*d+58*bell(d-0.38,0.04));
    }
    const size=n===2?0.264:n===4||n===5?0.188:0.225;
    const lower=hypot(u-0.69,v-0.69);
    const upper=hypot(u-0.238,v-0.238);
    const opening=n===7 || n===8 ? 0.206:0.15;
    if(upper<opening) {
        const rim=upper/opening;
        return rim>0.92?0x20254d:light(blue,89*bell(rim-0.68,0.14)-47*bell(rim,0.57)-34*across);
    }
    if(n!==6 && lower<size) {
        const r=lower/size;
        if(r>0.92 && tube>0.086) return 0x17234a;
        return light(blue,-59*r+103*bell(hypot(u-0.61,v-0.58),0.078)
            +54*bell(r-0.78,0.074)-89*across);
    }
    if(tube>0.094 || ax<0.16 || (n!==6 && ax>0.7)) return -1;
    return tube>0.075?0x2a2a61:curved(blue,across/0.095,true);
}

// The clacker has three frames. Only the outer ball moves.
function clacker(x,y,n,f) {
    const edge=box(x-2,y-2,62,30,2);
    if(edge>=0 && edge<4) return light(f.timber(0x87512a,x,y,7),16*bell(edge-2,0.7));
    if(segment(x,y,62,6,76,19)<2 || segment(x,y,3,31,16,44)<2 ||
       segment(x,y,16,44,76,44)<2 || segment(x,y,76,44,76,19)<2) return 0x633919;
    for(let k=0;k<6;k++) {
        const sx=14+k*8, dx=n===17 && k===0?-8:n===19 && k===5?11:0;
        const u=sx+dx,v=24-abs(dx)*0.57;
        const ball=bead(0x8b8d89,x-u,y-v,3.8);
        if(ball>=0) return ball;
        if(segment(x,y,sx,5,u,v)<0.68) return 0x5a493c;
    }
    return -1;
}

// Retain the original contour of the irregular pieces, including
// the quill holder, parrot and branching glass tubes.
function relief(s,x,y,f) {
    if(!s) return -1;
    if(s.lum<16) return 0x201614;
    return light(s.color,0.18*s.slope-25*s.edge+9*(f.hash(floor(x),floor(y))-0.5)
        +5*sin((x-y)*0.59));
}

export function tabletop(source,id,n,palette,f) {
    if(id===839)return hourglass(source,n,palette);
    const w=source.w*4,h=source.h*4;
    const sample=f.surface(source,palette);
    const lamp=id===336 || id===338 ? luminary(source,n,id===338) : null;
    return (i,j)=>{
        const x=(i+0.5)*0.5,y=(j+0.5)*0.5;
        if(lamp) return lamp(x,y);
        if(id===642 || id===761) return book(x,y,w,h,n,id===761,f);
        if(id===797) return scroll(x,y,w,h,n,f);
        if(id===675) {
            if(n>=17 && n<=19) return clacker(x,y,n,f);
            const c=writing(x,y,w,h,n,f);
            if(c!==undefined) return c;
        }
        if(id===682 && n>1) return glassware(x,y,w,h,n);
        if(id===717) return plate(x,y,w,h,n,f);
        if(id===388) return utensil(x,y,w,h,n);
        if(id===616 && (n===13 || n===14)) return tankard(x,y,n===14,f);
        if(id===340 || id===616) return bottle(x,y,w,h,n,id===340,f);
        if(id===628 || id===824 || (id===944 && n>=2)) return vessel(x,y,w,h,id,n,f);
        const s=sample(x,y);
        if(id===615) {
            const t=n<=1?(x+y)*0.5:n===3?x:y;
            const q=n<=1?(x-y-2)*0.7071:n===3?y-h/2:x-w/2;
            const len=n<=1?h:n===3?w:h;
            const width=n===0?4.2:4;
            const d=min(width-abs(q),t-2,len-t-2);
            if(d<0) return -1;
            if(d<1.2) return ink;
            if(n===0 && t>29) return light(0x7e4824,-9*q+58*bell(t-34,1));
            return light(0x969999,24*sin(t*0.26)-13*q);
        }
        if(id===377) return meal(x,y,w,h,n,s,f);
        if(id===675 && n===10 && s && s.lum>25 && (s.color>>8&255)>(s.color>>16))
            return light(s.color,13*sin(x*1.19-y)+9*cos((x+y)*0.65)-12*s.edge);
        return relief(s,x,y,f);
    };
}
