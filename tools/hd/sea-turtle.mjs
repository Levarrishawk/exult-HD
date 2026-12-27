// SPDX-License-Identifier: GPL-2.0-or-later
// SI usecode 0x2f7 creates five independent barge parts. Filter a
// complete swim pose, then return the samples under each original RLE.
import {coastTints} from './coast.mjs';
import {bell,clamp,noise,surface} from './husbandry.mjs';
import {light,mix} from './portraits.mjs';

const {abs,cos,hypot,min,sin}=Math;
// Relative to 221 at (2244,1279). The head is one lift higher.
export const turtleParts=new Map([[252,[-64,-64]],[459,[0,-64]],
    [219,[-64,0]],[221,[0,0]],[215,[-100,-52]]]);
const risingHead=[[59,127],[50,114],[42,100],[38,91],[29,78],[22,66],[16,57],[10,46],[3,38]];
const scutes=[[-80,-94],[-47,-98],[-15,-62],[-88,-62],
    [-55,-68],[-33,-64],[-79,-35],[-47,-33]];
const swatch=c=>c>=73&&c<=87||c===250||c===248?1:2;
const shellColors=[0xf1efd1,0xd3dbac,0xb4c48a,0x9daa6e,0x86985a,
    0x718948,0x5c773f,0x496635,0x39522f,0x2b442c,0x233628,
    0x1c2a23,0x14211d,0x0e1917,0x091412];
function shell(x,y,s,ink,ridge) {
    const v=clamp((s.shade-163+.69*(ink-s.shade))/14)*14,k=v|0;
    const green=mix(shellColors[k],shellColors[min(14,k+1)],v-k);
    const weather=noise(x*.32,y*.32)-.5,grain=noise(x*3,y*3)-.5;
    const dome=hypot((x+62)/54,(y+62)/52);
    const lip=clamp(abs(ridge)*.63);
    let color=light(green,13*weather+19*grain-17*s.slope+10*ridge);
    color=mix(color,0xffebad,.31*lip*bell((v-3.69)/1.31));
    color=mix(color,0x132320,.27*lip*bell((v-8.12)/1.16));
    // Fine growth lines turn around the centre of each plate. Their
    // weight falls off before the pale border and the rough flippers.
    if(dome<1.02) {
        let d=Infinity;
        for(const [a,b] of scutes)d=min(d,hypot(x-a,(y-b)*.81));
        const band=cos(3.61*d+2.75*weather+.69*sin(.88*y));
        const enamel=clamp((1.02-dome)*9)*clamp((v-2)*.52);
        color=light(color,enamel*(4*band+12*weather+9-16*dome));
        color=mix(color,0xffdfa1,.17*bell((v-3.3)/.89));
    }
    return mix(color,0x14261f,.68*s.edge);
}
function face(base,x,y,blink) {
    // The six head drawings differ only at the eyelid. Retain the
    // two repeated holds and the small change at the end of the blink.
    const u=x-17.45,v=y-26.32+.14*u,r=hypot(u*.77,v);
    if(r>3.8)return base;
    const lid=abs(v-.19+.1*u*u);
    let c=light(base,36*bell((r-2.75)/.4)-49*bell((r-2.27)/.37));
    if(r<2.4)c=mix(c,0x10180f,.88*bell(lid/.33));
    const iris=hypot(u,v/blink);
    if(iris<1.93) {
        c=iris>1.62||iris<.91?0x11130c:light(0xbb852e,47*v);
        c=mix(c,0xfffced,.97*bell(hypot(u+.52,v+.54)/.37));
    }
    return c;
}

function painter(frame,eyeX,eyeY,blink) {
    const shape=surface(frame,swatch,c=>c===250||c===248?75:c===236?166:c);
    // The coverage kernel is broad enough to round foam, but its
    // average can obscure a scale only a pixel wide. Recover the
    // slope from the same four samples on either side of a join.
    const {pixels,w,h}=frame;
    const at=(x,y,fallback)=>{
        if(x<0||x>=w||y<0||y>=h)return fallback;
        const c=pixels[y*w+x];
        return c>=163&&c<=177?c:fallback;
    };
    const sample=(i,j,fallback)=>{
        const a=(i-4)>>3,b=(j-4)>>3,u=(((i-4)&7)+.5)/8,v=(((j-4)&7)+.5)/8;
        const tl=at(a,b,fallback),tr=at(a+1,b,fallback);
        const bl=at(a,b+1,fallback),br=at(a+1,b+1,fallback);
        return (1-v)*(tl+u*(tr-tl))+v*(bl+u*(br-bl));
    };
    return (i,j)=>{
        const s=shape(i,j);
        if(!s)return -1;
        const x=(i+.5)/8-eyeX,y=(j+.5)/8-eyeY;
        if(s.mat===1) {
            const k=s.shade|0;
            const color=mix(coastTints.get(k),coastTints.get(k+1),s.shade-k);
            const spray=noise(1.4*x,3.6*y)-.5;
            return light(color,6*cos(4.9*y+.36*x+sin(x*.87))+43*spray-16*s.slope+10*s.boundary);
        }
        const ink=sample(i,j,s.shade);
        const ridge=(sample(i+4,j+4,ink)-sample(i-4,j-4,ink))*.49;
        return face(shell(x-159,y-98,s,ink,ridge),x,y,blink);
    };
}

function assemble(frame,n) {
    const w=184,h=160,pixels=Buffer.alloc(w*h,255),offsets=new Map();
    for(const [id,[x,y]] of turtleParts) {
        const part=frame(id,n),dx=164+x-part.left,dy=140+y-part.above;
        offsets.set(id,[dx,dy]);
        for(let j=0;j<part.h;j++)for(let i=0;i<part.w;i++) {
            const c=part.pixels[j*part.w+i];
            if(c!==255)pixels[(j+dy)*w+i+dx]=c;
        }
    }
    const [a,b]=offsets.get(215);
    const draw=painter({pixels,w,h},a,b,[.84,.44,.09,.44,.84,.77][n]);
    return {offsets,pixels,w,draw};
}
export function swimmingTurtle(frame,palette) {
    const poses=new Map();
    return ({id,n})=>{
        if(!turtleParts.has(id)||n<0||n>=6)return null;
        if(!poses.has(n))poses.set(n,assemble(frame,n));
        const {draw,offsets,pixels,w}=poses.get(n),[dx,dy]=offsets.get(id);
        return {highColors:true,surface:'ground',sample:(i,j,c)=>{
            if(c>=224&&c<255)return {slot:c,color:palette.readUIntBE(c*3,3)};
            const x=i+8*dx,y=j+8*dy;
            if(c===255&&pixels[(y>>3)*w+(x>>3)]!==255)return -1;
            return draw(x,y);
        }};
    };
}

export function turtleRise(src,palette) {
    if(src.id!==46||src.n<0||src.n>=22)return null;
    // 80 is a solid blue matte in the movie, including behind the
    // early rings. Leave that water to the active scene in HD.
    const pixels=src.pixels.map(c=>c===80?255:c);
    const [a,b]=risingHead[src.n-13]??[0,0];
    const draw=painter({...src,pixels},a,b,.84);
    return {surface:'spirit',sample:(i,j,c)=>{
        if(c===236)return {slot:c,color:palette.readUIntBE(3*c,3)};
        if(c===248)return 0xffefb0;
        return draw(i,j);
    }};
}
