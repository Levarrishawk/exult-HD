// SPDX-License-Identifier: GPL-2.0-or-later
// Shared material brushes in display pixels. Positive distances are inside.
import {light,mix} from './portraits.mjs';

const {sin,cos,exp,min,max,abs,hypot,floor}=Math;
export const ink=0x201615;
export const sat=x=>max(0,min(1,x));
export const mod=(x,w)=>x-floor(x/w)*w;
export const bell=(x,r)=>exp(-((x/r)**2));
export const grit=(x,y,f)=>f.hash(floor(x),floor(y))-0.5;

export function rect(x,y,w,h,r=0) {
    const a=max(-x,x-w)+r,b=max(-y,y-h)+r;
    return r-min(0,max(a,b))-hypot(max(a,0),max(b,0));
}
export function axis(x,y,x1,y1,x2,y2) {
    const a=x2-x1,b=y2-y1,len=hypot(a,b);
    return [((x-x1)*a+(y-y1)*b)/len,((y-y1)*a-(x-x1)*b)/len,len];
}
export function line(x,y,x1,y1,x2,y2) {
    const [t,d,l]=axis(x,y,x1,y1,x2,y2);
    return hypot(d,max(-t,0,t-l));
}
export function brass(t,v=0) {
    return light(mix(0x70421b,0xe6ad52,0.49-t*0.48),42*bell(t+0.44,0.21)+v);
}
export function steel(t,v=0) {
    return light(0x726f70,39*cos(2*t+0.4)+47*bell(t+0.42,0.23)-26*bell(t-0.44,0.24)+v);
}
export function rail(c,x,y,x1,y1,x2,y2,w,f,seed,tone=0x92522a) {
    const [t,d,l]=axis(x,y,x1,y1,x2,y2);
    const rim=rect(t,d+w,l,w*2,min(2.1,w/2));
    if(rim<0) return c;
    if(rim<1.2) return ink;
    return light(f.timber(tone,t,d,seed,0.85),32*bell(d+w-2.2,1)-27*bell(w-d-2,1.3)-1.8*d);
}
export function water(x,y,edge,f) {
    const wave=sin(y*0.67+sin(x*0.43)+0.5*cos(y*0.71))+0.6*sin(x*0.44-y*0.46);
    const caustic=sin(0.72*y+0.25*x+1.4*cos(x/6))+0.46*cos(0.5*x+0.43*y);
    const c=light(0x3078b0,15*wave+18*caustic+12*(f.noise(x/6,y/4)-0.5)
        +31*bell(edge-2,0.9)-33*bell(edge,5)+36*bell(caustic-1.34,0.16));
    return wave>1.29 && caustic>0.07 && edge>2 ?
        {slot:224+mod(floor(y/3+x/5),8),color:0x9ed9fa}:c;
}
