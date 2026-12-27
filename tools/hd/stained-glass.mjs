// SPDX-License-Identifier: GPL-2.0-or-later
// The original transformation tables are applied before the glass overlay.
// Only open a sightline where the underlying span really is translucent.
import {light,mix} from './portraits.mjs';
const {min,max,abs,hypot,sin,cos,floor,atan2,exp}=Math;
const bell=(x,w)=>exp(-x*x/(w*w));
const mod=(x,m)=>x-m*floor(x/m);
const lead=0x33282b;
const colors=[
    [0x246695,0xb8303a,0x348363,0xe19a38,0xf7d478],
    [0x7d5942,0x986339,0xc39255,0xdba962,0xffedb0],
    [0x36658e,0x689d9a,0x385396,0x6791b5,0xdbecc7]
];
function glass(x,y,w,h,mode,slot,f) {
    const d=min(x,w-x,y,h-y);
    if(d<2.3) return light(lead,20*bell(d-1.5,0.51));
    if(d<4.4) return light(0xb7803c,52*bell(d-3,0.51)-34*bell(d-4,0.37));
    const a=x-w/2,b=(y-h/2)*48/(h-7);
    const u=abs(a),v=abs(b);
    const r=hypot(a,b),t=atan2(b,a);
    const petal=12.1+4.28*cos(6*t);
    const side=hypot(u-39,b);
    let seam,index;
    if(r<19.2){
        seam=min(abs(r-5.2),abs(r-petal),19.2-r);
        if(r>5.2 && r<petal) seam=min(seam,abs(r*cos(t*3)));
        index=r<5.2?4:r>petal?0:cos(3*t)>0?1:3;
    } else if(side<12.8) {
        const k=abs(u-39)+v;
        seam=min(12.8-side,abs(k-9.8),abs(side-3.7));
        index=side<3.7?4:k<9.8?0:1;
    } else {
        const p=mod(u+v-2,13),q=mod(u-v-2,13);
        seam=min(p,13-p,q,13-q,r-19.2,side-12.8);
        index=(floor((u+v-2)/13)+floor((u-v-2)/13))&1 ? 2:0;
        if(hypot(p-6.5,q-6.5)<2.36) index=3;
    }
    const grain=f.hash(floor(x),floor(y))-0.5;
    if(seam<1.05)
        return light(lead,41*bell(seam-0.74,0.23)+12*grain-12);
    // Let the scene behind the window supply the centers of the outer
    // diamonds. Keep the old blocky black lead out of the new panes.
    if(slot>=248 && slot<=254 && r>21 && side>14 && seam>1.35 && d>5.5) return -1;
    const fleck=16*grain+37*(f.noise(x*0.29,y*0.29)-0.5);
    const shine=26*bell(seam-1.8,0.63)+39*bell(mod(x+0.37*y,27)-6,1.86);
    return light(colors[mode][index],shine+fleck+10*cos(y*0.31)-13);
}

export function stainedGlass(source,id,n,palette,f) {
    const side=id===732 || id===512,tall=id===508 || id===512;
    const original=f.surface(source,palette);
    const mode=tall?n:n===(side?5:7)?2:0;
    const sill=id===438 && (n===5 || n===6);
    const y0=tall?(side?40:44):5,y1=tall?4*(side?source.w:source.h):56;
    const start=tall?(side?-8:-12)-(n?4:0):-4;
    const width=sill?128:120;
    return (i,j,c)=>{
        const x=(i+0.5)/2,y=(j+0.5)/2,s=original(x,y);
        if(!s) return -1;
        const u=(side?y-x:x-y)-start, v=side?x:y;
        const grain=f.hash(floor(x),floor(y))-0.5;
        if(v<y0 || v>=y1) {
            if(!tall && v<y0) return light(lead,41*bell(v-2.3,0.62)+grain*12);
            const seam=mod(u+v*0.32,36);
            const e=tall?y0-v:v-y1;
            const accent=20*bell(e-4,1.4)-27*bell(e-1.5,1.8)-32*bell(seam-0.9,1)+9*bell(seam-3,0.87);
            return light(mix(s.color,0x756862,0.31),accent+grain*18-27*s.edge);
        }
        return glass(u,v-y0,width,y1-y0,mode,c,f);
    };
}
