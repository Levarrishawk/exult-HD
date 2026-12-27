// SPDX-License-Identifier: GPL-2.0-or-later
// Pale limestone, fluted columns and the stone bridges of Fawn.
import {relief} from './relief.mjs';
import {mix,light} from './portraits.mjs';
import {bell,clamp,grain,noise} from './husbandry.mjs';

const {abs,floor,max,min,sin,cos,hypot}=Math;
const mod=(x,n)=>x-n*floor(x/n);
const line=(x,n)=>abs(mod(x+n*.5,n)-n*.5);
const edge=d=>-51*bell(d/.92)+18*bell((d-1.53)/.72)-8*bell((d+1.6)/1.14);

// Use the same fine grain on freestanding pieces and wall courses.
// The wider traces split and rejoin where they meet a porous patch.
function grainStone(x,y) {
    const cloud=noise(x*.049,y*.049)-.5;
    const pits=noise(x*.64,y*.64)-.5;
    const trace=sin(x*.144-y*.072+2.8*cloud+.15*pits);
    return 19*cloud+13*pits+12*(grain(floor(x),floor(y))-.5)
        -16*bell(trace/.096)-9*bell((trace-.35-.17*cloud)/.061);
}

// The little lip of an upper floor overlaps the wall beneath it. Fit
// the tile grid to the walking surface, excluding the dropped edges.
function platform(src,palette) {
    const sample=relief(src,palette);
    const ox=(src.left-35)*4,oy=(src.above-35)*4;
    return (i,j)=>{
        const s=sample(i,j);
        if(!s)return -1;
        const x=(i+.5)/2-ox,y=(j+.5)/2-oy;
        const z=max(x,y)-128;
        const texture=grainStone(x,y);
        if(z>0) {
            const t=min(x,y)-z;
            return light(0xcabcb1,texture+edge(z-2.6)+edge(z-13.8)+edge(line(t,16))
                +12*sin(z*.41)-(x>y?0:21)-41*s.edge);
        }
        const a=floor(x/16),b=floor(y/16);
        const check=(a+b)&1;
        const base=src.n===0?0xc5b7af:check?0xece1d6:0xd8cbc4;
        const d=min(line(x,16),line(y,16));
        return light(base,texture+edge(d)+14*(grain(a,b)-.5)-34*s.edge);
    };
}

function column(src,palette) {
    const sample=relief(src,palette);
    return (i,j)=>{
        const s=sample(i,j);
        if(!s)return -1;
        const x=(i+.5)/2,y=(j+.5)/2;
        const u=(x-y)*Math.SQRT1_2,z=(x+y)*.5;
        const capital=min(x,y,68-x,68-y);
        const texture=grainStone(x,y);
        const end=min(z-45,104-z);
        let shade;
        if(capital>=0)shade=1.3*edge(capital)+edge(capital-6)+.58*edge(capital-10)
            +17*bell((capital-4)/1.76)+.11*(s.lum-205);
        else if(end<7)shade=18*cos(end*.91)+edge(end-4.9)-22*bell((end-2)/.86)
            +(u>0?9:-17)+.28*(s.lum-194);
        else {
            const flute=mod(u,7);
            shade=26*bell((u-6)/8)-.073*u*u+(u>0?4:-19)
                +edge(flute-2)*.68-42*bell((end-7)/3.9)+.24*(s.lum-196);
        }
        return light(0xe4dbd0,shade+texture-51*s.edge);
    };
}

// Handrails sit one lift above the bridge deck. The long sides are
// made of four repeated blocks. The short returns show both faces.
function parapet(src,palette) {
    const sample=relief(src,palette);
    const w=src.id===826?128:32,h=src.id===782?128:32;
    const ox=4*(src.w-8)-w,oy=4*(src.h-8)-h;
    return (i,j)=>{
        const s=sample(i,j);
        if(!s)return -1;
        const x=(i+.5)/2-ox,y=(j+.5)/2-oy;
        const z=max(x-w,y-h),right=x-w>y-h;
        const grit=grainStone(x,y),age=(s.lum-203)*.14;
        if(z<0) {
            const d=min(line(x,32),line(y,32));
            return light(0xeee4d7,grit+age+edge(d)+.61*edge(min(x,y,w-x,h-y)-4)-38*s.edge);
        }
        const run=(right?y:x)-z,cut=line(run,32);
        const ledge=min(abs(z-3.5),abs(z-9),abs(z-25),abs(z-29));
        return light(right?0xd4c7b9:0xb8aba2,grit+age+edge(ledge)+edge(cut)*.8+
            15*cos(z*.44)+20*bell((z-23)/2.8)-29*bell((z-12)/2.6)-38*s.edge);
    };
}

// The two springers are unequal. Trace the intrados of each from its
// own frame, then fan joints out perpendicular to the opening.
function archEdge({w,h,pixels},vertical) {
    const span=vertical?h:w,depth=vertical?w:h;
    const ends=Array.from({length:span},(_,a)=>{
        for(let b=depth-1;b>=0;b--)
            if(pixels[vertical?a*w+b:b*w+a]!==255)return 4*(b+1);
        return 0;
    });
    const at=k=>ends[max(0,min(k,span-1))];
    return u=>{
        const k=floor(u/4-.5),t=u/4-.5-k;
        return ((1-t)*at(k-1)+(2-t)*at(k)+(1+t)*at(k+1)+t*at(k+2))*.25;
    };
}

// Project a round aperture and the two grilles onto the same wall
// plane. The bars have a bright rim and a recessed sill behind them.
function windowInset(t,z,type,vertical,grit) {
    if(type==='round') {
        const x=t-(vertical?70:64),y=z-(vertical?37:42);
        const d=hypot(x*.86,y)-9.4;
        if(d<0)return -1;
        if(d>12)return null;
        const ring=light(0xd5cbbe,grit+edge(d-3)+edge(d-9.5)-63*bell(d/2.9)
            +21*sin(.46*d)+1.6*(x-y));
        return mix(0xd8cbc0,ring,clamp((12-d)/2));
    }
    const a=t-72,b=z-32;
    const dist=max(abs(a)-29,abs(b)-18);
    if(dist>7)return null;
    if(dist>=0)return light(0xcbbdb1,grit+edge(dist-4.2)-48*bell(dist/2));
    const upright=abs(a)<19?line(a,16):100;
    const cross=abs(abs(b-4)-6);
    const d=min(upright,cross);
    if(d<1.9)return light(0x373234,grit*.62+27*bell((d-.74)/.48)-21*bell((d-1.8)/.4));
    if(b<4&&a> -13&&a<28)return -1;
    return light(0x89796a,grit-33*bell(dist/3)+2*b-22*bell((a+15)/2));
}

function facade(src,palette) {
    const {id,n,w,h}=src,vertical=w<h;
    const sample=relief(src,palette);
    const arch=id===212||id===213?archEdge(src,vertical):null;
    const windowed=id===757||id===764||id===769||id===158;
    const round=n===1||n===(id===769?5:4);
    const grille=n===2||n===(id===769?4:5)&&id!==158;
    const inset=windowed&&(round||grille)?(round?'round':'bars'):null;
    const offset=4*((vertical?src.left:src.above)-28);
    return (i,j)=>{
        const s=sample(i,j);
        const u=((vertical?j:i)+.5)/2,v=((vertical?i:j)+.5)/2-offset;
        const grit=grainStone(u,v),z=v-32;
        const t=u-max(0,z);
        if(inset&&z>6&&z<60&&t>35&&t<109) {
            const detail=windowInset(t,z,inset,vertical,grit);
            if(detail!==null)return detail;
        }
        if(!s)return -1;
        if(z<0) {
            const d=min(v,32-v,line(u,32));
            return light(0xede4d9,grit+edge(d)+edge(z+4)*.57-42*s.edge
                +.12*(s.lum-218)+11*(grain(floor(u/32),13)-.5));
        }
        const row=floor(z/16);
        const a=t+(row&1)*25;
        const joint=min(line(z,16),line(a,48));
        const cut=min(abs(z-12),abs(z-19),abs(z-64),abs(z-73));
        const band=z<21||z>62;
        const base=vertical?0xe7ddd1:0xd5c8be;
        const patina=grain(floor(a/48),row);
        let c=light(base,grit+19*(patina-.5)+(band?edge(cut)+19*cos(z*.55):
            edge(joint)-16*bell((z-22)/3))-38*s.edge);
        if(arch) {
            const d=arch(u)-v;
            const angle=mod(u+(n%2?1:-1)*d*.55,18);
            const face=light(0xe0d3be,grit+edge(line(angle,18))+edge(d-13)
                -52*bell((d-.4)/2.1)-24*s.edge);
            return mix(c,face,clamp((16-d)/3));
        }
        // Keep cracks, carved surrounds, iron window grilles and their
        // actual openings. The frame mask also defines the broken walls.
        const cutout=inset?0:clamp((190-s.lum)/94);
        const iron=light(s.color,.27*s.slope+grit*.5-32*s.edge);
        return mix(light(c,.16*(s.lum-194)),iron,.18+.82*cutout);
    };
}

// The horn, forelock, eye and muzzle are all in the first of the three
// separate pieces making up the unicorn in the pool.
function unicorn(x,y,c) {
    const h=y-6.3-.274*x;
    if(x<10&&abs(h)<.35+.13*x) {
        const spiral=sin(4.3*x-3*h);
        return light(0xdad2be,26*spiral-34*h-39*bell((abs(h)-.12*x)/.21));
    }
    const crest=x-17-.44*y;
    if(y<14&&abs(crest)<6) {
        const strand=crest+.57*sin(y*.84-.63*crest);
        c=light(c,(19*sin(3*strand)+9*cos(5.8*strand))*bell(crest/4.4));
    }
    const eye=hypot((x-14.4)*.8,y-11.28+.35*(x-14.4));
    const nose=hypot(x-16.24,(y-19.16)*1.24);
    return light(c,-135*bell(eye/.74)+62*bell((eye-1.24)/.29)
        -93*bell(nose/.68)+37*bell((nose-1.1)/.34));
}

// Sharpen changes of plane on small carved figures. Compare the
// interpolated relief with the same field one source pixel away.
function sculpture(src,sample) {
    const horse=src.id===998&&src.n===7;
    return (i,j)=>{
        const s=sample(i,j);
        if(!s)return -1;
        const x=(i+.5)/8,y=(j+.5)/8;
        const surround=((sample(i-8,j)?.lum??s.lum)+(sample(i+8,j)?.lum??s.lum)+
            (sample(i,j-8)?.lum??s.lum)+(sample(i,j+8)?.lum??s.lum))*.25;
        const chisel=sin(3.6*x+1.16*y+.8*noise(x,y));
        const color=light(mix(s.color,0xe4e0da,.09),grainStone(x*4,y*4)+4*chisel+
            .48*s.slope+.74*(s.lum-surround)-48*s.edge);
        return horse?unicorn(x,y,color):color;
    };
}

// Smaller quoins, steps and plinths have their own cuts.
export function carving(src,palette) {
    const sample=relief(src,palette);
    if(src.id===998||src.id===854||src.id===249)return sculpture(src,sample);
    return (i,j)=>{
        const s=sample(i,j);
        if(!s)return -1;
        const x=(i+.5)/2,y=(j+.5)/2;
        const gloss=bell((s.lum-220)/36);
        const base=mix(s.color,0xeee4d9,clamp((s.lum-83)/352));
        const seam=line(x-y,32);
        return light(base,grainStone(x,y)+.36*s.slope-39*s.edge+gloss*edge(seam)*.28);
    };
}

const walls=new Map([
    [757,[0,1,2,3,4,5]], [764,[0,1,2,3,4,5]], [158,[0,1,2,3,5]],
    [769,[0,1,2,3,4,5]], [845,[24]], [152,[19]], [212,[14,15]], [213,[12,13]]
]);
const details=new Map([
    [388,[3,5,6,7]], [441,[16,19]],
    [513,[3]], [370,[4,15]], [353,[2]], [770,[3,4]], [266,[3]], [953,[4,5]],
    [351,[3]], [943,[4]], [206,[4]], [220,[4]], [378,[10]], [538,[10]],
    [854,[3,7,21]], [998,[7,8,9]], [249,[0,1]], [155,[2,3,9]]
]);
export function fawnStone(src,palette) {
    const {id,n}=src;
    if(id===439&&[3,4,5,6,11,12].includes(n)||(id===826||id===782)&&n===2)
        return parapet(src,palette);
    if(id===829&&(n<2||n>=9&&n<=12))return platform(src,palette);
    if(id===777&&n===13||id===687&&n===7)return column(src,palette);
    if(walls.get(id)?.includes(n))return facade(src,palette);
    if(id===767&&n<12||id===773&&n<18||details.get(id)?.includes(n)||
       [385,386,387,973,974].includes(id)&&n===3||id>=426&&id<=430&&n===9||
       id===429&&n===5)return carving(src,palette);
    return null;
}
