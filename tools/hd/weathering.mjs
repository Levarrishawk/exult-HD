// SPDX-License-Identifier: GPL-2.0-or-later
// Natural materials for original RLE shapes. Work in display pixels and
// keep the four independent coverage samples used by the Exult compositor.
import {brush} from './materials.mjs';
import {rgb,mix,light} from './portraits.mjs';
import {noise} from './terrain.mjs';

const {sin,cos,abs,min,max,hypot,exp,floor,ceil,atan2}=Math;
const clamp=t=>max(0,min(1,t));
const luminance=c=>0.27*(c>>16)+0.57*(c>>8&255)+0.16*(c&255);
const green=c=>(c>=60 && c<=73) || (c>=163 && c<=177) || (c>=199 && c<=205);

// Precompute a small separable filter. Discard transparent samples before
// averaging RGB, keeping narrow twigs separate from their background.
const weights=Array.from({length:8},(_,j)=>{
    const t=(j+0.5)/8-0.5;
    return [-1,0,1].map(x=>exp(-((t-x)**2)*2.48));
});
function relief({w,h,pixels,left,above},id,palette) {
    const p=Uint8Array.from(pixels);
    const ink=Array.from({length:256},(_,k)=>palette.readUIntBE(3*k,3));
    ink[0]=id===306 || id===672 ? 0x17200f : 0x251f1c;
    // Some shapes include a square of the old grass at their anchor.
    for(let y=above-7;y<=above;y++) for(let x=left-7;x<=left;x++) {
        const k=y*w+x,c=p[k];
        if(id===320 && c>=166 && c<=175
           || id===672 && [169,173,203,204,205].includes(c) && x>=w-6 && y>=h-6)
            p[k]=255;
    }
    return (x,y)=>{
        const ax=floor(x/8),ay=floor(y/8);
        const sx=weights[x%8],sy=weights[y%8];
        let a=0,r=0,g=0,b=0,leaf=0;
        for(let j=-1;j<=1;j++) for(let i=-1;i<=1;i++) {
            if(ax+i<0 || ax+i>=w || ay+j<0 || ay+j>=h) continue;
            const c=p[(ay+j)*w+ax+i];
            if(c===255) continue;
            const v=sx[i+1]*sy[j+1]*(c===0?0.55:1),col=ink[c];
            a+=v;
            r+=v*(col>>16);g+=v*(col>>8&255);b+=v*(col&255);
            if(id===670 ? ((c>=15 && c<=30) || (c>=47 && c<=58)) : green(c)) leaf+=v;
        }
        const coverage=a/((sx[0]+sx[1]+sx[2])*(sy[0]+sy[1]+sy[2]));
        if(!a) return null;
        return {coverage,color:rgb(r/a,g/a,b/a),leaf:leaf/a};
    };
}

// Estimate the local slope from the occupancy of the surrounding native
// pixels. This gives the outer facets a bevel even on the smaller rocks.
function bevel({pixels,w,h}) {
    const inset=new Float32Array(w*h);
    for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
        let d=5;
        for(let j=-4;j<=4;j++) for(let i=-4;i<=4;i++) {
            if(x+i<0 || x+i>=w || y+j<0 || y+j>=h || pixels[(y+j)*w+x+i]===255)
                d=min(d,hypot(i,j));
        }
        inset[y*w+x]=d;
    }
    const at=(x,y)=>x<0 || y<0 || x>=w || y>=h ? 0 : inset[y*w+x];
    return (x,y)=>{
        const a=x/4-0.5,b=y/4-0.5,i=floor(a),j=floor(b),s=a-i,t=b-j;
        const u=at(i,j),v=at(i+1,j),r=at(i,j+1),q=at(i+1,j+1);
        const d=(1-t)*(u*(1-s)+v*s)+t*(r*(1-s)+q*s);
        const slope=(1-t)*(v-u)+t*(q-r)+0.8*((1-s)*(r-u)+s*(q-v));
        return [d,slope];
    };
}

// Broad planes catch light above the chipped rim. Light and shade on
// opposite sides of a thin fracture separate flakes from the larger mass.
function mineral(color,x,y,edge,u,v,grain,seed,shape) {
    const [inset,slope]=shape(x,y);
    const seam=(d,w)=>exp(-((d/w)**2));
    const cut=(d,t)=>{
        const strength=clamp(-0.02+0.61*sin(t*0.084+seed)+0.44*u+0.38*v);
        const q=d+0.29*grain+0.43*v;
        const f=q-Math.round(q/39)*39;
        return strength*(31*seam(f-1.1,0.69)-57*seam(f,0.56));
    };
    const a=x+0.44*y+2.7*u+0.73*v+0.23*grain;
    const b=y-0.37*x+3.8*u+0.95*v;
    const crack=cut(a+sin(b*0.078)*4+seed,b)+cut(b*0.69+sin(a*0.13)*1.2+seed*0.6,a);
    const facet=6.1*Math.sign(u+0.23*v)+4*Math.sign(v);
    const plane=clamp((inset+0.28*v-0.66)*0.69);
    const ridge=clamp((2.8-inset)*0.6)*slope;
    const warmth=clamp(0.35+u*0.47);
    const rock=mix(color,mix(0x555b60,0xa9987d,warmth),0.22);
    const tone=mix(0x483f34,rock,0.52+0.44*plane);
    const mottled=light(tone,facet+8*u+5*v+13*grain+crack+ridge*29-14*(1-plane));
    const moss=clamp((v-u+grain*0.5-0.97)*2.3)*clamp(0.95-slope);
    const aged=mix(mottled,light(0x7c8048,grain*39),moss*0.53);
    return mix(aged,0x211f1d,edge*0.85);
}

function timber(color,x,y,id,n,edge,u,v,grain) {
    // Orient the grain along the individual fallen trunk. Around a cut,
    // transform the grain into the foreshortened rings of the end face.
    let along=x,across=y;
    if(id===315) {along=y;across=x+(n===0?0.14:0.04)*y;}
    if(id===313 || id===306 || id===320 || id===670 || id===672) {
        along=x*0.74+y*0.67; across=x*0.67-y*0.74;
    }
    const ring=id===313 && n===3 && x>64 && y>43 && (color>>16)>(color&255)+19;
    if(ring) across=hypot((x-94)*1.22,y-73);
    const f=across+3.8*u+0.69*v+1.42*sin(along*0.114+across*0.23);
    const split=sin(1.33*f+0.66*sin(f*0.43)+0.26*grain);
    const fissure=clamp((split-0.57)*2.6)*clamp(0.46+u+0.42*cos(along*0.13));
    const relief=sin(f*0.58)*7+sin(f*2.63)*4+cos(1.33*f)*9-46*fissure;
    const wood=mix(color,0x795336,0.24);
    return mix(light(wood,relief+v*9+grain*10),0x23150d,edge*0.85);
}

// Paint a spray of pointed needles or a folded leaf. Vary the angle of
// the sunlit half with the direction of the spray.
function leaf({data,w,h},x,y,angle,length,radius,tint,shadow=0x0c2414,glint=0xe2e29c) {
    const a=cos(angle), b=sin(angle),reach=length+radius;
    const x0=max(0,floor(2*(x-reach))),x1=min(w,ceil(2*(x+reach)));
    const y0=max(0,floor(2*(y-reach))),y1=min(h,ceil(2*(y+reach)));
    const hi=mix(tint,glint,0.2),lo=mix(tint,shadow,0.37);
    for(let j=y0;j<y1;j++) for(let i=x0;i<x1;i++) {
        const u=(i+0.5)*0.5-x,v=(j+0.5)*0.5-y;
        const t=(u*a+v*b)/length;
        if(abs(t)>1) continue;
        const q=(v*a-u*b)/radius+0.22*(1-t*t);
        const span=1-abs(t)**1.52;
        if(abs(q)>span) continue;
        data[j*w+i]=abs(q)<0.15 ? hi : (a-b)*q>0 ? lo : tint;
    }
}

// Old outline pixels can become isolated dots at the edge of a crown.
// Clear only small, completely detached fragments after all leaves land.
function trimCrown({data,w,h}) {
    const seen=new Uint8Array(w*h),region=[];
    for(let i=0;i<data.length;i++) {
        if(data[i]===-1 || seen[i]) continue;
        region.length=0;
        region.push(i);
        seen[i]=1;
        for(let k=0;k<region.length;k++) {
            const p=region[k],x=p%w;
            for(let dy=-w;dy<=w;dy+=w) for(let dx=-1;dx<=1;dx++) {
                const j=p+dy+dx;
                if(x+dx>=0 && x+dx<w && data[j]>=0 && !seen[j]) {
                    seen[j]=1;
                    region.push(j);
                }
            }
        }
        if(region.length<0.004*w*h) for(const p of region) data[p]=-1;
    }
}

// Maple leaves sit in small fans along the original red and gold sprays.
// Keep the little holes in the crown so the branches remain legible.
function maple(image,points,gold,random,coarse) {
    const deep=gold ? 0x4b3810 : 0x4b1012;
    const mid=gold ? 0xbf8a10 : 0xac1521;
    const sun=gold ? 0xf8e368 : 0xff8980;
    const rim=gold ? 0xffeb8d : 0xffb58b;
    for(const {x,y,tint} of points) {
        const value=clamp(0.02+(luminance(tint)-25)/(gold?205:159)+0.26*coarse(x,y));
        const a=random()*6.28;
        const b=0.86+random()*0.6;
        for(let j=-2;j<=2;j++) {
            const d=a+j*1.05+random()*0.45;
            const r=(1.9+random()*1.53)*b;
            const cx=x+cos(d)*r,cy=y+sin(d)*r;
            const l=clamp(0.12+value*0.72+random()*0.21-0.14*sin(d)-0.1*cos(d)-0.21*y/(image.h/2));
            const color=l<0.54 ? mix(deep,mid,l*1.85) : mix(mid,sun,(l-0.54)*2.1);
            leaf(image,cx,cy,d,r+0.57,1.25+0.91*random(),color,deep,rim);
        }
    }
    trimCrown(image);
}

function foliage(image,patches,id,random,coarse) {
    const pine=id===306, hedge=id===672;
    for(const {x,y,tint} of patches) {
        const a=0.62+1.5*sin(0.06*x+0.04*y)+coarse(x,y);
        const angle=pine ? atan2(y-x,x-y)+0.7+coarse(x,y)*1.3 : a;
        const count=pine ? 10 : hedge ? 9 : 4;
        const sun=0.38*coarse(x,y)+random()*0.31;
        for(let k=0;k<count;k++) {
            const f=k/(count-1);
            const d=angle+1.95*(f-0.5)+(random()-0.5)*0.65;
            const r=1+random()*3.1;
            const cx=x+r*cos(d),cy=y+r*sin(d);
            const lightness=clamp(sun+0.14-0.21*sin(d)+random()*0.32);
            const shade=mix(tint,0x10261a,0.41-0.49*lightness);
            const color=light(shade,lightness*36-10);
            leaf(image,cx,cy,d,pine ? 2.3+random()*3.6 : 1.7+random()*2.3,
                pine ? 0.63+random()*0.62 : 1.23+random()*1.09,color);
        }
    }
}

export function weathered(image,source,id,n,seed,palette) {
    const {w,h,data}=image;
    const random=brush(seed);
    const read=relief(source,id,palette);
    const stone=[163,203,331,341,316,342,343].includes(id);
    const pine=id===306 || id===327;
    const shape=stone && bevel(source);
    const coarse=noise(256,16,random),fissures=noise(256,58,random),sand=noise(256,176,random);
    const patches=[];
    for(let j=0;j<h;j++) for(let i=0;i<w;i++) {
        const sample=read(i,j);
        if(!sample) continue;
        const x=(i+0.5)*0.5,y=(j+0.5)*0.5;
        const u=coarse(x,y),v=fissures(x,y),g=sand(x,y);
        const a=sample.coverage+0.058*v+0.032*g;
        if(a<(stone?0.4:0.39)) continue;
        const edge=clamp((0.77-a)*2.7);
        const c=sample.color;
        let col;
        if(stone) col=mineral(c,x,y,edge,u,v,g,seed%239,shape);
        else if(id===670 && sample.leaf>0.14) {
            col=mix(n>=4 ? 0x342607 : 0x2e0b0b,c,0.43*(1-edge));
            if(i%2===0 && j%2===0 && random()<0.092) patches.push({x,y,tint:c});
        } else if(sample.leaf>0.31) {
            // Keep the distinction between sage, deep green and the
            // yellow-green sprouts in the hollow trunks.
            const value=clamp(luminance(c)/185);
            const rich=pine && n>=5;
            const shade=rich ? 0x0e301c : 0x212c0e;
            const lightest=rich ? 0x89bc50 : pine ? 0xc7d796 : 0xc1cd6b;
            const tint=mix(mix(shade,lightest,value),c,rich?0.19:0.45);
            col=mix(light(tint,12*v+8*g+9*u),shade,0.16+edge*0.7);
            if(i%2===0 && j%2===0 && random()<(pine?0.074:0.102))
                patches.push({x,y,tint});
        } else col=timber(c,x,y,id,n,edge,u,v,g);
        data[j*w+i]=col;
    }
    if(id===670) maple(image,patches,n>=4,random,coarse);
    else foliage(image,patches,id,random,coarse);
}
