// SPDX-License-Identifier: GPL-2.0-or-later
import {light,mix} from './portraits.mjs';
import {ink,sat,mod,bell,rect,brass,grit} from './workshop.mjs';
const {abs,hypot,min,max,sin,cos,atan2,PI,floor}=Math;

// The glass tops are laid over independently placed wares. Slot 254 is
// Exult's translucent pane, including its original picking behavior.
// Keep the centers clear and carry the glints across the 64px grid.
function counter(n,x,y,s,f,source,slot) {
    if(!s) return -1;
    const u=x-4*source.left,v=y-4*source.above;
    const dx=mod(u-4,64),dy=mod(v-4,64);
    const d=min(dx,64-dx,dy,64-dy);
    if(slot===254) {
        const line=mod(u+v,64);
        if((abs(line-22)<0.73 && dx>37 && dx<59) || (abs(line-27)<0.52 && dx>40 && dx<53))
            return light(0x91a7a6,14*cos(u*0.15));
        return -1;
    }
    if(slot===211 || slot===210 || slot===209) {
        const nap=6*sin(2.6*x)*cos(2.6*y)+12*grit(x,y,f);
        return light(0xc7ac92,nap+5*sin(u*0.17+v*0.15)-19*bell(d,2));
    }
    const t=dx<4 || dx>60?u:v;
    const wood=f.timber(0x80502c,x+y,t,n);
    const edge=slot===0 || slot===255;
    const trim=bell(d-2.6,0.8);
    const c=light(wood,0.44*(s.lum-96)-30*bell(d,1.2)+24*trim);
    if(edge) return mix(0x241917,c,0.33);
    if(d>1.7 && d<3.14) return brass(0.61*cos(t*1.27),-12);
    return mix(c,ink,s.edge);
}

function basket(x,y,f) {
    const z=max(0,x-64,y-29),u=x-z,v=y-z;
    const d=rect(u-1,v-1,63,28,6);
    if(z>13 || u<2 || v<1 || (!z && d<0)) return -1;
    const row=z || v;
    const col=x-64>y-29?v:u;
    const strand=mod(col,5)-2.5;
    const cross=cos(floor(col/5)*PI+row*0.92);
    let c=light(0x9f6632,23*cross+12*cos(row*1.84)+9*grit(x,y,f)
        -17*bell(abs(strand)-2,0.6)-(z?28:0));
    if(!z && d<4) c=d<1.3?ink:light(0xc08747,18*cos((u+v)*2.4));
    if(z>11 || min(u,v)<2) c=ink;
    if(abs(x-33)<4 && y>22 && y<35) c=light(0x94301e,9*(32-x));
    return f.pin(c,x-33,y-28,1.65);
}

function bag(x,y,s,f) {
    if(!s) return -1;
    const u=(x-y)*0.7071,v=(x+y)*0.7071;
    const crimp=sin(1.32*u+cos(v*0.32));
    const fold=25*crimp*bell(v-22,9)-20*bell(v-18,3);
    const cloth=light(0x975840,fold+15*grit(x,y,f)+0.35*(s.lum-110)-0.59*v+13*cos(u/5));
    const rope=abs(v-19)<2.8?light(0xe0b364,29*cos(2*u+v)):cloth;
    return mix(rope,ink,max(s.edge,sat((49-s.lum)/38)));
}

const change=[
    [[8,8]], [[8,15],[15,8]], [[8,9],[19,9],[13,15]],
    [[8,9],[17,10],[23,22],[11,22]], [[9,16],[17,9],[23,19],[30,13],[17,22]],
    [[8,10],[20,10],[30,13],[12,21],[24,21],[17,17]],
    [[10,10],[23,8],[31,14],[9,23],[23,28],[35,25],[20,18]],
    [[10,12],[23,9],[32,17],[13,23],[20,34],[34,31],[29,23],[19,17]]
];
function coins(n,x,y) {
    let c=-1;
    for(const [cx,cy] of change[n]) {
        const a=x-cx,b=y-cy;
        const r=hypot(a,b*1.08);
        if(hypot(a-0.9,b-1.5)<7.62) c=0x4c280d;
        if(r>7.38) continue;
        const stamp=abs(a)+abs(b);
        c=r>6.35?0x592e0c:light(0xd8982a,-5*(a+b)+37*bell(r-5,0.54)
            -36*bell(r-4,0.48)+25*bell(stamp-2.6,0.49)-28*bell(stamp-1.8,0.45));
    }
    return c;
}
function bar(x,y,n,f) {
    if(n) [x,y]=[y,x];
    const d=rect(x-1,y-1,54,30,3),t=rect(x-4,y-4,46,20,1);
    if(d<0) return -1;
    if(d<1.45) return 0x512d12;
    const v=sin(x*0.17+y*0.3)*15+grit(x,y,f)*8;
    if(t<0) return light(y>23?0xa16218:0xf0b745,v+27*bell(d-2,0.9));
    const mark=abs(x-27)*0.58+abs(y-14);
    return light(0xe8ae32,v+46*bell(t-1,1)-38*bell(t-3,0.91)
        -52*bell(mark-5.6,0.8)+33*bell(mark-4.5,0.8));
}
const jewels=[0xb4bceb,0xc6ddff,0x29864d,0x259e47,0x776ad1,0x6347c5,
    0x388ecd,0xc21b42,0xe94787,0x9c488f,0xefbc3b,0xc28722,0x364aad,0x207fb6,0x64baf4];
function jewel(n,x,y,w,h) {
    const a=2*x/w-1,b=2*y/h-1,r=hypot(a,b);
    const angle=atan2(b,a),face=floor(angle*4/PI);
    const d=r*cos(mod(angle,PI/4)-PI/8);
    if(d>0.94) return -1;
    if(d>0.81) return 0x211823;
    const shine=d<0.43?-0.3*(a+b)+0.23:0.28*sin(face*2.25)-0.37*cos(face*0.78+0.2);
    const c=shine>0?mix(jewels[n],0xfff9ec,shine):mix(jewels[n],0x1b1429,-shine);
    return light(c,29*bell(d-0.44,0.058)+122*bell(hypot(a+0.27,b+0.42),0.17));
}
export function market(id,n,x,y,s,f,source,slot) {
    if(id===546) {
        if(!s) return -1;
        const blue=(s.color&255)-(s.color>>>16)>32;
        const glaze=blue?mix(0x172768,0x89b2de,s.lum/135):mix(s.color,0xba927a,0.19);
        const c=light(glaze,0.19*s.slope+12*grit(x,y,f)+28*bell(mod(x+0.45*y,13)-3,0.87));
        return mix(c,ink,max(s.edge,sat((25-s.lum)/25)));
    }
    if(id===518) return counter(n,x,y,s,f,source,slot);
    if(id===803) return basket(x,y,f);
    if(id===802) return bag(x,y,s,f);
    if(id===644) return coins(n,x,y);
    if(id===646) return bar(x,y,n,f);
    if(id===760) return jewel(n,x,y,source.w*4,source.h*4);
    return s?mix(light(s.color,0.2*s.slope+27*grit(x,y,f)),ink,s.edge):-1;
}
