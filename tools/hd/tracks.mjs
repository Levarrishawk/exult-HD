// SPDX-License-Identifier: GPL-2.0-or-later
// Black Gate sand tracks, diagonal paving and the Enclosed Prism floor.
import {coast} from './coast.mjs';
import {dirt,rut} from './dirt.mjs';
import {grassTiles,noise,guide} from './terrain.mjs';
import {brush} from './materials.mjs';

const {max,min,abs,floor,round,hypot,exp,sin}=Math;
const sat=x=>max(0,min(1,x));
const bell=(x,r)=>exp(-((x/r)**2));
const seq=(n,start=0)=>Array.from({length:n},(_,i)=>i+start);
export const groundFrames=new Map([
    [16,seq(32)],[18,seq(16,12)],[24,[4,5,6,7,12,13,14,15]],[63,[15]]
]);
const size=grassTiles*32;
const random=brush(0x759a1810);
const field=n=>noise(size,n,random);
const drift=field(9),broad=field(4),edge=field(46),grit=field(126),dust=field(216);
const tone=(x,lo,hi)=>max(lo,min(hi,round(x)));

// Sample the existing desert so a wheel leaves only its depression and
// displaced sand. For a bend project the same displacement onto both rails.
export function sandPath(n,x,y){
    if(n<4){
        const u=n===1||n===2?32-x:x,v=n>=2?32-y:y;
        return hypot(u,v)-29;
    }
    if(n<24)return rut(n,x,y);
    if(n===24)return (x+y-32)*Math.SQRT1_2;
    if(n===25)return (x-y)*Math.SQRT1_2;
    return (abs(x-16)-5-y*.34)/1.056;
}
function sandRut(source,n,seed){
    const base=coast(source,10,n,seed);
    const tint=guide(source,138,135,144);
    const profile=[];
    for(let v=.5;v<32;v++)for(let u=.5;u<32;u++){
        const a=sandPath(n,u+.5,v)-sandPath(n,u-.5,v);
        const b=sandPath(n,u,v+.5)-sandPath(n,u,v-.5);
        const r=hypot(a,b)||1;
        profile.push([sandPath(n,u,v),a/r,b/r]);
    }
    return (x,y,c)=>{
        const u=x&31,v=y&31;
        const sand=base(x,y,c);
        if(n>=27)return tone(sand+.64*tint(x,y),134,145);
        const [d,a,b]=profile[v*32+u];
        const q=edge(x,y),g=grit(x,y);
        const t=d+a*(1.14*drift(x,y)+.49*q)+b*(1.16*drift(y,x)+.36*g);
        const two=n>=4&&n<26;
        const band=two?t-(t<0?-6:6):t;
        const normal=(band<0?-1:1)*(.61*a+.79*b);
        const r=abs(band)+.47*q+.36*g;
        const wear=.95+.46*broad(x,y)+.32*q+.24*g;
        const cut=2.28*bell(r,2.5)+(.84-normal*1.23)*bell(r-2.5,1.03);
        const lip=(1.27+.66*normal)*bell(r-4.48,1.18);
        // On the map frame 0 appears in isolation on loose sand. Let its
        // two ends disappear into the surrounding dunes.
        const fade=n<4?sat(min(u,v,31-u,31-v)/6):1;
        return tone(sand+(cut-lip)*wear*fade,134,145);
    };
}

// The slopes advance half a tile for each tile down the chamber.
// Carry the bevel through the little return pieces behind each slope.
export function prismDistance(n,x,y){
    const side=n===19||n===20||n===24||n===25?32-x:x;
    const k=side+y*.5;
    if(n===17||n===20)return k-32;
    if(n===18||n===19)return k-16;
    if(n===25||n===26)return k;
    if(n===22||n===24)return min(k-16,32-y);
    return n===23?32-y:64;
}
function prism(n,x,y){
    const d=prismDistance(n,(x&31)+.5,(y&31)+.5);
    if(d<0)return 0;
    const f=drift(x,y),q=edge(x,y),g=grit(x,y),r=dust(x,y);
    const mineral=sin((x-2*y)*.063+4.1*broad(x,y)+1.3*f+q*.2);
    const seam=bell(mineral,.086)*sat(1.72*q+f);
    const tone=131-.42*f-.32*q+.47*g+.36*r+.81*seam;
    const cut=d+.31*g+.19*q;
    const lip=3.04*bell(cut-2,1.83)+1.44*bell(cut-6,2.86);
    const reveal=.86*bell(cut-10.1,1.16);
    return max(126,min(132,round(tone-lip+reveal)));
}

export function ground(source,id,n,seed){
    if(id===16)return sandRut(source,n,seed);
    if(id===63||id===18&&(n===16||n===27))return (x,y,c)=>c;
    if(id===18&&n>=17)return (x,y)=>prism(n,x,y);
    const sand=coast(source,10,n,seed);
    const road=id===24&&n<8?dirt(source,23,0,seed):null;
    return (x,y,c)=>{
        const a=(x&31)+.5,b=(y&31)+.5;
        const q=edge(x,y),g=grit(x,y),f=drift(x,y);
        if(id===18){
            const d=[a+b-28,b-a,a-b,28-a-b][n-12];
            if(d< -2)return 0;
            if(d<2+.66*q)return tone(157+q+g+1.7*bell(d+1,1),154,161);
            return tone(sand(x,y,c)+2.12*bell(d-2,2.1),134,144);
        }
        if(!road){
            const d=[b-a,32-a-b,a+b-32,a-b][n-12];
            if(d<0)return 0;
            return tone(sand(x,y,c)+1+1.16*bell(d,3),135,145);
        }
        const d=[a-b,a+b-32,32-a-b,b-a][n-4]+.5*q;
        if(d<0)return road(x,y,c);
        // Pale diagonal kerbstone. Keep the thin shaded arris on the
        // earth side, with shallow tool marks across the lit part.
        const nick=sat((q+.48*g-.38)*3);
        const rim=d-2.4*nick;
        return tone(120.5+1.43*f+q+.92*g+6*bell(rim,1.58)-2*bell(rim-3,1.6)
            +.61*sin(.92*d+q),118,130);
    };
}
