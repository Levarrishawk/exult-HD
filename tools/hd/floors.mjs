// SPDX-License-Identifier: GPL-2.0-or-later
// Black Gate floors. Flat tiles use the chunk coordinates supplied by Exult.
// Rugs may instead be individual objects or pieces of a larger fitted carpet.
import { brush } from './materials.mjs';
import { guide, noise } from './terrain.mjs';
import { deck } from './waterfront.mjs';
import { light } from './portraits.mjs';

const {abs,min,max,hypot,floor,round,sin,cos,exp} = Math;
const mod = (x,n) => (x%n+n)%n;
const clamp = (x,hi=1) => min(hi,max(0,x));
const bell = (x,w) => exp(-(x*x)/(w*w));
const mix = (a,b,t) => a+(b-a)*t;
const seq = (count,first=0) => Array.from({length:count},(_,i)=>first+i);
export const floorFrames = new Map([
    [17,seq(32)], [21,seq(32)], [18,seq(12)], // remaining 18s include void masks
    [0,seq(27)], [27,seq(30)], [47,seq(26)],
    [188,[0,1]], [483,[0,1]],
    ...[186,187,189,190,269,294,413,733,758].map(id=>[id,seq(13)]),
    [750,[...seq(13),...seq(14,16)]]
]);
export const floorTiles = id => id===17 || id===21 ? 16 : id===18 ? 8 : id<150 ? 4 : 1;

// The loft also uses 367.2 and 367.3, already painted as pier sections.
// Keep the same board spacing right through to the adjoining panels.
export const raisedFloors = new Map([
    [193,seq(9)], [367,[0,1,...seq(7,10)]], [368,seq(8)], [369,seq(5)], [370,[0,1,3]]
]);

export function raisedFloor(source,id,n,seed,tools) {
    const {noise,timber}=tools;
    const w=id===369||id===370 ? 32 : 128, h=id===368||id===370 ? 32 : 128;
    const masonry=id===193 && n>=1 && n<=4;
    const depth=id===193 && n>=5 ? 12 : 16;
    const ox=(source.left+1)*4-w-16, oy=(source.above+1)*4-h-16;
    return (i,j)=>{
        const x=(i+0.5)/2-ox, y=(j+0.5)/2-oy;
        const z=max(0,x-w,y-h);
        if(x<z || y<z || z>=depth) return -1;
        if(!z) {
            const u=w===32 ? x+32 : x, v=h===32 ? y*0.8 : y;
            return deck(u,v,seed,true,tools);
        }
        const right=x-w>y-h, t=(right ? y : x)-z;
        const value=16*noise(t/9,z/4)-2.2*z-(right?12:0)
            -25*bell(z,1.4)-30*bell(depth-z,1.1);
        if(masonry) return light(0x796f65,value+16*noise(x,y)-23*bell(mod(t+2,32)-2,1.2));
        return timber(light(0x734728,value),t,z,seed%409);
    };
}

// Only slots unused by the existing tinted images are available here.
// Each material has its own continuous gradient under the live world lighting.
export const floorTints = new Map();
function gradient(start,count,...stops) {
    for(let i=0;i<count;i++) {
        const p=i*(stops.length-1)/(count-1), a=min(stops.length-2,floor(p));
        const channel=s=>round(mix((stops[a]>>s)&255,(stops[a+1]>>s)&255,p-a));
        floorTints.set(start+i,channel(16)*65536+channel(8)*256+channel(0));
    }
    return v=>start+round(clamp(v,count-1));
}
const rush = gradient(1,18,0x3d2416,0x8b552a,0xbd8950,0xe6bc79);
const gilt = gradient(19,12,0x482412,0x9d5c1a,0xd4a039,0xffdd84);
const oak = gradient(31,32,0x170f0c,0x432510,0x643813,0x885027,0xb88049);
const soot = gradient(63,10,0x090809,0x25201f,0x514540);
const blue = gradient(88,12,0x080d22,0x141e57,0x294395,0x648cc3);
const clay = gradient(100,18,0x310f0d,0x691d12,0x963e20,0xc16c3a,0xd6a270);
const slate = gradient(148,18,0x262326,0x4a4849,0x696969,0xa3a3a0);
const stone = gradient(176,32,0x292322,0x534844,0x71625c,0x968679,0xc9b7a1);
const marble = gradient(208,16,0x504642,0x94877e,0xc3b8ae,0xece2d1);

// Four board courses per original 32-pixel block. Cut each course from
// different lengths of stock. Wrap both ends of a board as one piece.
function joinery(size) {
    const random=brush(0x706c616e), field=noise(size,12,random);
    const fibre=noise(size,103,random), split=noise(size,168,random);
    const boards=new Uint8Array(size*size);
    for(let y0=0; y0<size; y0+=32) {
        const offset=(y0%64 ? 74 : 10)+floor(random()*37);
        const count=random()<0.22 ? 3 : 4;
        let start=offset;
        for(let i=1;i<=count;i++) {
            const end=offset+round(i*size/count+(i<count ? random()*52-26 : 0));
            const len=end-start, base=12.8+random()*5.4, phase=random()*90;
            const knotX=len*(0.18+0.64*random()), knotY=6+19*random();
            const knot=random()<0.47 ? 0.68+random()*0.66 : 0;
            const cut=5+random()*21, fromLeft=random()<0.5;
            const nails=Array.from({length:4},()=>[5+random()*2,5+random()*3,random()]);
            for(let v=0;v<32;v++) for(let u=0;u<len;u++) {
                const x=mod(start+u,size), y=y0+v;
                const wood=field(x,y), grit=random()-0.5;
                const a=u-knotX, b=v-knotY, r=hypot(a*0.48,b);
                const drift=1.28*sin(u*0.035+phase+v*0.085)+1.1*wood;
                const wave=v+drift+0.42*fibre(x*0.36,y)+knot*b*2.4*bell(r,9);
                const grain=sin(wave*1.48+sin(wave*0.74+phase)+phase);
                const thin=split(u*0.44,wave*3.1);
                let t=base+1.46*wood+2.15*thin+1.12*grain-2.1*max(0,grain)**6
                    +1.13*sin(wave*0.57+phase)+2.25*grit;
                t+=knot*(2.4*cos(2.5*r)*bell(r,6)-7*bell(r,2.6)+2*bell(r-4.4,1.4));
                // Splits and plugged nail holes catch light on the lower lip.
                const along=fromLeft ? u : len-1-u;
                t-=7*bell(v-cut+0.6*sin(along/6)+wood,0.57)*bell(along,18);
                const side=min(u,len-1-u),rim=min(side,v,31-v);
                t+=4.2*bell(rim-1.8,0.86)-2.6*bell(31-v,3.2);
                t-=1.4*bell(side,8);
                if(side<10) {
                    const [nx,ny,p]=nails[(u>len/2?2:0)+(v>=16?1:0)];
                    const dx=side-nx,dy=min(v,30-v)-ny,d=hypot(dx,dy);
                    if(p>0.12 && d<3.6) {
                        t+=4*bell(d-2.2,0.66)*(dy>0?1:0.2)-9*bell(d,1.75);
                        if(d<1.25) {
                            boards[y*size+x]=slate(3.6+p*2-dy*2.6+grit);
                            continue;
                        }
                    }
                }
                const gap=min(side+0.18,v+0.5,30.6-v)+0.34*grit+0.33*fibre(x,y);
                t=mix(1.5+grit+wood,t,clamp((gap+0.15)*0.91));
                boards[y*size+x]=oak(t);
            }
            start=end;
        }
    }
    return boards;
}

// Irregular dressed flags laid in pale lime mortar. Work in unwrapped
// coordinates near each edge, wrapping only the seed lookup and noise.
function flagstones(size) {
    const random=brush(0x6c696d65), cols=10,rows=12;
    const cloud=noise(size,10,random), stain=noise(size,29,random);
    const chips=noise(size,110,random), sand=noise(size,221,random);
    const sites=Array.from({length:rows*cols},()=>({
        x:0.12+random()*0.76,y:0.12+random()*0.76,cool:random()<0.24,
        tint:random()*6-3, crack:random()<0.23, axis:random()*6.28
    }));
    const out=new Uint8Array(size*size);
    for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
        const dust=random()-0.5, fleck=sand(x,y),cut=chips(x,y);
        const fx=x+2.7*stain(x,y)+0.88*cut+fleck*0.52;
        const fy=y+2.4*stain(y,x)+0.76*chips(y,x)+dust*0.52;
        const col=floor(fx*cols/size),row=floor(fy*rows/size);
        let best=Infinity,next=Infinity,third=Infinity,site,a,b,dx,dy;
        for(let i=row-2;i<=row+2;i++) for(let j=col-2;j<=col+2;j++) {
            const s=sites[mod(i,rows)*cols+mod(j,cols)];
            const u=fx-(j+s.x)*size/cols, v=fy-(i+s.y)*size/rows;
            const d=u*u+v*v;
            if(d<best) {
                third=next;next=best;best=d;dx=a;dy=b;a=u;b=v;site=s;
            } else if(d<next) {
                third=next;next=d;dx=u;dy=v;
            } else if(d<third) third=d;
        }
        const span=hypot(dx-a,dy-b), light=((dx-a)*0.55+dy-b)/span;
        const edge=(next-best)/(2*span)-1.65*bell((third-best)/span,6);
        const grain=cloud(x,y)*1.7+stain(x,y)*1.1+cut+fleck*1.4+dust*3.4;
        const mortar=20.7+grain*1.14;
        if(edge<0.95) {out[y*size+x]=stone(mortar);continue;}
        let t=14.4+site.tint+grain+0.044*(a+b);
        t+=bell(edge-2.6,1.12)*(light*7.1+1.5)-3.6*bell(edge-1.55,0.6);
        t-=4.7*clamp((cut+fleck+dust-1.12)*2);
        if(site.crack) {
            const line=a*sin(site.axis)+b*cos(site.axis)+2.6*stain(x,y)+cut;
            t-=6.5*bell(line,0.72)*clamp((edge-1)*0.32);
        }
        t=mix(mortar,t,clamp((edge-0.95)*1.45));
        out[y*size+x]=site.cool ? slate(t*0.60) : stone(t);
    }
    return out;
}

// Marble and glazed squares have a single course. Brick frames 5 and 6
// include unbroken faces so the original bond changes at those positions.
function paving(source,n,seed) {
    const random=brush(seed), size=256;
    const mottling=noise(size,28,random), pore=noise(size,124,random);
    const brick=n>=4 && n<8, glaze=n>=8;
    const values=guide(source,...(brick ? [185,181,188] : glaze ? [86,83,87] : [154,149,159]));
    const batches=Float32Array.from({length:128},()=>random()*2-1);
    return (x,y)=>{
        const u=x%32, v=y%32, m=mottling(x,y), p=pore(x,y), fine=random()-0.5;
        const vein=sin((x-y)*0.19+2*m+0.4*p), saw=values(x,y);
        // Frame 6 is a single square paver. Its two halves must have
        // the same batch colour and the same vertical joints.
        const by=floor(y/16),offset=brick && !(by%2) && (n===4 || n===7) ? 16 : 0;
        const l=mod(u+offset,32),t=brick && n!==6 ? v%16 : v;
        const height=brick && n!==6 ? 16 : 32;
        const batch=batches[(brick && n!==6 ? by : y>>5)*8+((x+offset)>>5)%8];
        const r=31-l,b=height-1-t;
        const edge=min(l,t,r,b)+(p+fine)*(brick ? 0.74 : 0.22);
        const bevel=(min(l,b)<min(r,t) ? -1 : 1)*bell(edge-1.5,0.84);
        if(brick) {
            const face=8+batch*1.7+1.04*m+1.02*p+fine*2.3-saw*0.39+bevel*2.9;
            return clay(mix(3.8+p+m+fine,face,clamp((edge+0.2)*0.84)));
        }
        if(glaze) {
            const line=v-u-[0,7,-3,-8][n-8]+0.3*m+3*batch;
            const streak=bell(line,1.65)*bell(u-13-7*batch,9)+0.43*bell(line-4,4.4);
            return blue(mix(0.4,3.14+0.81*batch+0.48*m+0.27*p+fine*0.72
                +bevel*1.92-0.5*saw+(1.48+batch)*streak,clamp(edge+0.24)));
        }
        let c=5.9+0.76*batch+0.7*m+0.71*p+0.83*fine-0.46*saw+2.1*bevel;
        c+=1.2*max(0,vein)**7;
        if(n!==0) {
            const cut=(n===3 ? u+v-24 : v-u+(n===1?6:2))+m*2.3+p;
            c+=clamp((n===2?31:26-v)*0.14)*(1.9*bell(cut-1,0.74)-3.5*bell(cut,0.75));
        }
        return marble(mix(1.65+m+p,c,clamp(edge+0.23)));
    };
}

// Separate the original yarn colours from their checkerboard shading.
// This keeps the knots, corner turns and narrow key lines of fitted pieces.
function textiles({w,h,pixels},id,n,seed) {
    const random=brush(seed), whole=id===188||id===483;
    const mat=id===413 || id===733 || (id===188 && !n) || (id===0 && n<9) || (id===47 && n>=13);
    const dye=c=>c===0 ? soot : mat ? rush : c<=13 ? gilt : c<=29 ? clay :
        c<=86 ? blue : c<=133 ? soot : c<=142 ? (id===27 && n<15 ? gilt : rush) :
        c<=188 ? clay : soot;
    const yarn=Array.from(pixels,dye);
    const blot=noise(128,7,random);
    const at=(u,v)=>yarn[clamp(v,h-1)*w+clamp(u,w-1)];
    return (x,y,c)=>{
        const u=(x%(w*4))>>2,v=(y%(h*4))>>2, f=yarn[v*w+u];
        const fine=random()-0.5;
        const pile=fine*1.47+0.39*blot(x,y)+0.36*sin(x*2.9+y*1.41);
        const dx=(x%4)-1.5,dy=(y%4)-1.5;
        const across=at(u+(dx>0?1:-1),v)!==f,along=at(u,v+(dy>0?1:-1))!==f;
        const hem=max(across ? abs(dx) : 0,along ? abs(dy) : 0)===1.5;
        if(!c) return soot(1.1+pile+0.28*(x%3));
        // The four SI throne carpet cuts include the exposed sides of
        // the stone dais. These greys aren't part of the red yarn ramp.
        if(id===186&&n>=15&&n<=18) {
            if(c>=152&&c<=162)return stone((162-c)*2.55+pile);
            if(c>=126&&c<=130)return slate((132-c)*1.7+pile);
        }
        if(mat) {
            // Broad rushes folded over and under alternating pairs. The
            // binding follows the light/dark stitches of each source border.
            const over=((x>>3)+(y>>2))%2;
            const rib=over ? ((x+0.5)%4)-2 : ((y+0.5)%4)-2;
            const warp=over ? sin(1.5*x+0.1*y) : cos(1.5*y-0.1*x);
            const binding=whole && min(x,y,255-x,255-y)<12;
            const tone=8.1+(140-c)*1.2+1.4*pile+0.65*warp;
            if(binding) return rush(tone+2*sin((x+y)*1.6)+1.2);
            return rush(tone+1.3-rib*0.5-rib*rib*0.65-(hem?2:0));
        }
        // A rounded stitch ends each short run of red or blue ornament.
        if(hem && across && along && abs(dx)+abs(dy)===3 && (f===clay || f===blue)) {
            const surround=at(u+(dx>0?1:-1),v);
            if(surround===rush || surround===gilt) return surround(5+pile);
        }
        if(f===gilt || f===rush) {
            const thread=sin((x+y)*1.57+0.39*sin((x-y)*0.87));
            const shade=hem ? (dx+dy>0 ? -1.25 : 0.78) : 0;
            const value=f===rush ? 8.8+(140-c)*0.91 : c<=13 ? 6.1+(8.6-c)*0.78 : 5;
            return f(value+thread+pile+shade);
        }
        // Interlocking lozenges with a small four-petal flower in each.
        // Anchor the repeat to a tile, including across RLE/terrain joins.
        const a=abs((x+0.5)%32-16), b=abs((y+0.5)%32-16);
        const border=abs(a+b-15);
        const flower=min(hypot(a-4,b),hypot(a,b-4));
        const damask=1.24*bell(border,1.35)+1.53*bell(flower-1.84,1.2)
            +1.24*bell(hypot(a,b),1.8)-0.46*bell(border-3,1.3);
        let field=f===blue ? (c<84 ? 4.85 : 3.95) : f===clay ? (c>=186 ? 6.32 : 4.65) : 2.16;
        if(c===115 || c===116 || c===220) field=3.4;
        if(whole) {
            const sx=abs(x+0.5-w*2), sy=abs(y+0.5-h*2);
            const r=hypot(sx,sy), d=max(sx,sy,(sx+sy)*0.7071);
            const star=max(d*0.84,min(sx+sy,1.4142*max(sx,sy)));
            const petal=min(hypot(sx-17,sy),hypot(sy-17,sx),hypot(sx-12,sy-12));
            const ribbon=min(abs(star-46),abs(star-51),abs(star-36),abs(petal-6),abs(r-7));
            if(ribbon<1.12 || r<3.3) return gilt(5.35+pile-(r>=3.3 ? 1.38*ribbon : 0));
            if(star<46 && star>36) field+=1.48;
            if(petal<5.5) field+=2.02;
        }
        return f(field+pile*0.8+damask-(hem?0.86:0));
    };
}

let planks, slabs;
function timberSheet() {
    return planks ??= joinery(512);
}
export function floorBrush(source,id,n,seed) {
    if(id===18) return paving(source,n,seed);
    if(id!==17 && id!==21) return textiles(source,id,n,seed);
    const wood=id===17;
    const sheet=wood ? timberSheet() : (slabs ??= flagstones(512));
    const shade=wood ? guide(source,144,141,147) : guide(source,156,152,160);
    return (x,y)=>{
        const c=sheet[(y%512)*512+x%512];
        const value=shade(x,y);
        if(wood) return c<63 ? oak(c-31-0.48*value) : c;
        return c>=176 ? stone(c-176-0.53*value) : slate(c-148-0.29*value);
    };
}
