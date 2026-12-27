// SPDX-License-Identifier: GPL-2.0-or-later
// Britain lays two-tile-wide walks in long slabs. Shape 1 records the
// cut lines, and shape 24 supplies paired castings and broken curb stones.
import {brush} from './materials.mjs';
import {guide,meadow,noise,roadTiles} from './terrain.mjs';

export const pavingFrames=new Map([
    [1,Array.from({length:11},(_,i)=>i)],
    [24,[22,23,24,25,30,31]]
]);

const {min,max,round,floor,abs,hypot,sin,exp}=Math;
const size=roadTiles*32;
const clamp=(n,a=0,b=1)=>min(b,max(a,n));
const bell=(t,w)=>exp(-((t/w)**2));
const random=brush(0x75ba1701);
const cloud=noise(size,12,random),wash=noise(size,32,random);
const bedding=noise(size,67,random),chip=noise(size,147,random);
const grain=noise(size,283,random),weather=noise(size,21,random);
const grit=Float32Array.from({length:size*size},()=>random()-0.5);
const index=(x,y)=>(y&(size-1))*size+(x&(size-1));

// Combine the neutral palette with existing floor tints. Indices below
// 118 and the water animation range are never used for stone.
const grey=[8,24,36,53,69,81,97,109,125,142,158,174,190,206,223,239];
const warm=[74,86,98,111,122,135,145,155,164,174,184,192,201,209,218,226];
const iron=[38,42,48,55,61,68,74,81,86,91,97,103,112,122,132,143,153,163];
function ramp(shades,start,step){
    return Uint8Array.from({length:256},(_,v)=>{
        let i=0;
        while(i+1<shades.length && v>(shades[i]+shades[i+1])/2)i++;
        return start+i*step;
    });
}
const ash=ramp(grey,133,-1),limestone=ramp(warm,208,1),slate=ramp(iron,148,1);
function stone(v,t){
    const a=clamp(round(v),0,255);
    if(a<73)return slate[a];
    if(t>0.57)return limestone[a];
    return a<154&&t>-0.16 ? slate[a] : ash[a];
}

// Hairline splits and tiny mineral pits, laid down once in chunk space.
// Fragments can cross tile boundaries without breaking on a frame change.
function flaws(){
    const relief=new Float32Array(size*size);
    for(let i=0;i<1240;i++){
        const x=floor(random()*size),y=floor(random()*size);
        const depth=16+random()*37;
        relief[index(x,y)]-=depth;
        relief[index(x,y+1)]+=depth*0.55;
        if(random()<0.27)relief[index(x+1,y)]-=depth*0.54;
    }
    for(let i=0;i<36;i++){
        const sideways=random()<0.5,dx=random()<0.5?-1:1;
        const length=11+floor(random()*45),slope=(random()-0.5)*1.26;
        let x=floor(random()*size),y=random()*size;
        for(let k=0;k<length;k++,x+=dx){
            y+=slope+1.3*(random()-0.5);
            const f=sin(Math.PI*k/length),a=floor(y);
            const at=b=>sideways?index(b,x):index(x,b);
            for(let j=a-1;j<=a+2;j++)
                relief[at(j)]+=f*(23*bell(j-y-1.1,0.62)-54*bell(j-y,0.69));
        }
    }
    return relief;
}
const marks=flaws();
function sidewalk(source,n){
    const tint=guide(source,123,120,125);
    return (x,y)=>{
        const u=x%32,v=y%32,i=index(x,y);
        const a=cloud(x,y),b=wash(x,y),p=chip(x,y),s=grain(x,y);
        const dust=grit[i],w=weather(x,y);
        const strata=bedding(x,y)+0.5*bedding(x+26,y+79);
        const hue=0.71*w+0.36*b+0.19*strata+0.26*s+0.45*dust;
        const sand=9*strata+9*p+9*s+19*dust;
        const vein=10*bell(a*1.2+b*0.4+strata*0.13+p*0.06-0.23,0.053);
        let value=160+16*a+13*b+sand+vein+marks[i]-3*tint(x,y);
        // Frames 2/3 end a north-south run and 4/5 end its transpose.
        // The miter at each street corner spans two diagonal frames.
        if(n<=1)return stone(value,hue);
        const dx=u-29.9,dy=v-29.9;
        const joint=n<4?dy:n<6?dx:n===6?(abs(dx)<abs(dy)?dx:dy)
            :n===7||n===10?(v-u)*Math.SQRT1_2:(u+v-31)*Math.SQRT1_2;
        const cut=joint+0.45*p+0.22*dust;
        const d=abs(cut)-max(0,strata+0.8*s-0.49)*2.21;
        const sun=(n===7||n===10?0.35:1)*(cut>0?1:-1);
        if(d<0.94)return stone(63+14*b+18*s+16*dust+19*d,hue);
        value+=bell(d-1.95,0.98)*(sun*45-7)-21*bell(d-3.65,2.32);
        if(d<2.55 && w+p*0.31+s*0.23>0.69)
            return clamp(round(170+2*p+2*dust),168,174);
        return stone(value,hue);
    };
}

// A casting spans two 8x8 frames. Draw all seven slots in the same
// coordinate system, transposing the entire grate on a north-south road.
function grate(n,x,y){
    const u=(n<24?x:y)%32+(n%2)*32+0.5;
    const v=(n<24?y:x)%32+0.5;
    const a=32-abs(u-32),b=16-abs(v-16);
    const p=grain(x,y),r=grit[index(x,y)],g=chip(x,y);
    const rim=min(a,b,(a+b-3.5)*Math.SQRT1_2);
    const sun=(a<b?u<32:v<16)?1:-1;
    const fleck=p*9+14*r+4*g;
    if(rim<0.62)return 132;
    if(rim<3.3)return stone(115+sun*22+fleck-49*bell(rim-2.9,0.47),g);
    if(rim<4.3)return 131;
    // Dome-headed pins near the corners, with a recessed ferrule.
    const dx=a-6.5,dy=b-7.5,R=hypot(dx,dy);
    if(R<2.47){
        if(R>1.85)return 131;
        return stone(140-25*(dx+dy)-18*R,0.5);
    }
    const patina=weather(x,y)*0.62+0.64*g+p*0.22+0.25*r;
    let value=94+fleck+11*wash(x,y)+sun*32*bell(rim-4.91,0.86);
    const k=clamp(round((u-11)/7),0,6);
    const edge=u-11-7*k;
    const d=hypot(edge,max(0,abs(v-16)-7.43));
    if(d<1.78)return b<9||edge<0?133:132;
    const bevel=abs(v-16)>7.43?v>16:edge>0;
    value+=(bevel?49:-45)*bell(d-2.23,0.84)-14*bell(d-3.41,0.64);
    if(patina>0.62)return clamp(round(180+(value-53)*0.136),177,196);
    return slate[clamp(round(value),0,255)];
}

// Splintered lip around a rooted tuft. Use the original palette mask
// as a single 32x64 field so blades and cracks cross the join at y=32.
function gap(top,bottom,seed){
    const source=Buffer.concat([top.pixels,bottom.pixels]);
    const mask=Float32Array.from(source,p=>p>=166&&p<=175?1:p===0?0.52:0);
    const at=(x,y)=>mask[clamp(y,0,15)*8+clamp(x,0,7)];
    const roots=new Float32Array(32*64);
    for(let y=0;y<64;y++)for(let x=0;x<32;x++){
        const u=(x-1.5)/4,v=(y-1.5)/4,i=floor(u),j=floor(v);
        const s=u-i,t=v-j;
        roots[y*32+x]=(1-t)*((1-s)*at(i,j)+s*at(i+1,j))
            +t*((1-s)*at(i,j+1)+s*at(i+1,j+1));
    }
    const tufts=new Uint8Array(32*64);
    const rng=brush(seed);
    for(let j=12;j<39;j++)for(let i=4;i<29;i++){
        if(roots[j*32+i]<0.65 || rng()>0.043)continue;
        for(let k=-2;k<=2;k++){
            const h=3+floor(rng()*9),s=k*0.31+rng()*0.4-0.25;
            for(let m=0;m<h;m++){
                const t=m/h,u=i+round(m*s*(0.36+t)),v=j-m;
                if(u<1||u>=31)continue;
                tufts[v*32+u]=clamp(round(174-9*t+2*rng()),166,175);
            }
        }
    }
    return {roots,tufts};
}

function broken(pair,n,x,y){
    const u=x%32,v=y%32+(n===30?32:0),i=v*32+u;
    const dust=grit[index(x,y)],p=chip(x,y),w=wash(x,y),s=grain(x,y);
    if(pair.tufts[i])return pair.tufts[i];
    const m=pair.roots[i]+0.12*p+0.1*s+0.06*dust+0.13*w;
    if(m>0.62)return clamp(round(meadow(x,y)+3.3*(1-m)+s),166,175);
    if(m>0.43)return m>0.49?174:131;
    const edge=min(u,31-u,v,63-v)+0.47*s+0.26*p;
    if(edge<0.6)return 130;
    const side=(min(u,v)<min(31-u,63-v)?1:-1);
    const depth=12*cloud(x,y)+11*p+9*s+23*dust+8*w;
    const split=abs(v-38-0.74*u+2.6*w+p+1.4*sin(u*0.5));
    const crack=clamp(1-(u-4)/18)*(14*bell(split-1.8,0.63)-69*bell(split,0.86));
    return stone(135+depth+side*35*bell(edge-1.46,1.01)+crack
        +24*bell(m-0.13,0.08)-60*bell(m-0.36,0.08),w-0.29);
}

export function paving(source,id,n,read){
    if(id===1)return sidewalk(source,n);
    if(n<=25)return (x,y)=>grate(n,x,y);
    const top=read(24,31),bottom=read(24,30);
    const gaps=Array.from({length:16},(_,i)=>gap(top,bottom,0x1eaf71+7951*i));
    return (x,y)=>{
        // Select by the upper tile even when the pair straddles a chunk.
        const ty=(y>>5)-(n===30?1:0);
        return broken(gaps[(ty+5*(x>>5))&15],n,x,y);
    };
}
