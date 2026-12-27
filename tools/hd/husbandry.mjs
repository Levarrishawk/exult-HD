// SPDX-License-Identifier: GPL-2.0-or-later
// Local coordinates are expressed in Classic pixels. Each original pixel
// has 8 x 8 samples, resolved by Exult at four display pixels per side.
import {light,mix} from './portraits.mjs';
const {min,max,floor,exp,hypot}=Math;
export const clamp=t=>max(0,min(1,t));
export const bell=t=>exp(-t*t);
export const oval=(x,y,w,h)=>bell(hypot(x/w,y/h));
export const fract=t=>t-floor(t);
export function grain(i,j) {
    let n=Math.imul(i,374761393)+Math.imul(j,668265263);
    n=Math.imul(n^(n>>>13),1274126177);
    return ((n^(n>>>16))>>>0)/4294967296;
}
export function noise(x,y) {
    const a=floor(x),b=floor(y);
    let u=x-a,v=y-b;
    u*=u*(3-2*u);v*=v*(3-2*v);
    return (1-v)*((1-u)*grain(a,b)+u*grain(a+1,b))+
        v*((1-u)*grain(a,b+1)+u*grain(a+1,b+1));
}
// Oriented, tapered strokes. Use the body or head as the origin so
// strands stay registered to the moving animal between adjacent poses.
export function nap(u,v) {
    return (noise(4.9*u,0.97*v)-0.5)*17+(noise(u*2.7+8,0.46*v)-0.5)*12
        +6*(noise(7*u,7*v)-0.5);
}

// Reconstruct contours and material boundaries independently. A soft
// second kernel removes palette dithering inside a coat, but only within
// the winning material. The narrow coverage kernel preserves toe tips.
const kernels=Array.from({length:64},(_,k)=>{
    const taps=[];
    const x=(k%8-3.5)/8,y=((k>>3)-3.5)/8;
    let total=0;
    for(let j=-2;j<=2;j++) for(let i=-2;i<=2;i++) {
        const d=(i-x)**2+(j-y)**2;
        if(d>5.3) continue;
        const a=exp(-d*1.74);
        taps.push({i,j,a,b:exp(-d*0.94)});
        total+=a;
    }
    for(const tap of taps) tap.a/=total;
    return taps;
});
export function surface({w,h,pixels},classify,shadeOf=c=>c) {
    const type=Uint8Array.from(pixels,(c,k)=>c===255?0:classify(c,k));
    const tone=Float32Array.from(pixels,shadeOf);
    const weight=new Float64Array(16);
    return (i,j)=>{
        const u=i>>3,v=j>>3,taps=kernels[(i&7)+8*(j&7)];
        let cover=0,mat=0,best=0;
        weight.fill(0);
        for(const {i:dx,j:dy,a} of taps) {
            const x=u+dx,y=v+dy;
            if(x<0||x>=w||y<0||y>=h) continue;
            const k=type[x+y*w];
            if(!k) continue;
            cover+=a;
            const vote=weight[k]+=a;
            if(vote>best) { best=vote;mat=k; }
        }
        if(cover<0.40) return;
        // Remove stray single-pixel outlines within the coat without
        // rounding away legs or narrowing a curved tail.
        if(mat===2 && cover>0.925 && best<0.62) {
            let runner=0;
            for(let k=1;k<weight.length;k++) if(k!==2 && weight[k]>weight[runner]) runner=k;
            if(weight[runner]>0.25) { mat=runner; best=weight[runner]; }
        }
        let shade=0,count=0,sx=0,sy=0;
        for(const {i:dx,j:dy,a,b} of taps) {
            const x=u+dx,y=v+dy;
            if(x<0||x>=w||y<0||y>=h) continue;
            const p=x+w*y;
            if(type[p]!==mat) continue;
            const t=0.36*a+0.64*b;
            count+=t;
            shade+=t*tone[p];
            sx+=dx*a;sy+=dy*a;
        }
        return {mat,shade:shade/count,cover,edge:clamp((0.7-cover)*3.5),
            boundary:clamp((0.86-best)*2.5),slope:(sx+sy)/best-((i&7)+(j&7)-7)/8};
    };
}

// An almond shaped eyelid wraps a small iris. Positions and sizes use
// the same perspective as the skull, including a foreshortened far eye.
export function eye(color,x,y,size=1,iris=0x91491c) {
    x/=size;y/=size;
    const d=hypot(x*0.9,y*1.38);
    let c=light(color,28*oval(x,y+1.23,1.53,0.43)-36*oval(x,y,1.53,1.1));
    if(d>1.03) return c;
    c=mix(0x190d0b,iris,clamp(0.42+y)*bell((d-0.67)/0.23));
    if(d>0.79) c=y<0?0x20130f:0x552e1f;
    return mix(c,0xffefc6,clamp(1.29-4.8*hypot(x+0.25,y+0.22)));
}
export function finish(color,s) {
    return mix(light(color,-8*s.boundary-7*s.slope),0x211510,s.edge*0.86);
}
