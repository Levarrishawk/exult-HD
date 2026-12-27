// SPDX-License-Identifier: GPL-2.0-or-later
// The blue sanctuary, western halls and the frozen approaches to Spinebreaker.
import {relief} from './relief.mjs';
import {finish} from './monitor-interiors.mjs';
import {bell,clamp,noise,surface} from './husbandry.mjs';
import {light,mix} from './portraits.mjs';
import {iceRelief} from './serpent-terrain.mjs';

const {abs,cos,sin,hypot}=Math;

export function spinePeer(id,n) {
    if(id===414&&n===8)return [414,28];
}

// The original quadrants overlap by one source pixel. Continue the
// weave across the joint at 40 pixels, including the gold serpent border.
function tapestry(src,palette) {
    const {n,id}=src,ink=relief(src,palette);
    const dx=id===332&&n>=2?40:0,dy=id===332&&n%2?40:0;
    return (i,j,index)=>{
        if(index===255)return -1;
        const s=ink(i,j),x=dx+(i+.5)/8,y=dy+(j+.5)/8;
        const thread=6*cos(3.2*Math.PI*x)*cos(3.2*Math.PI*y)+4*sin(2*Math.PI*y);
        const base=s?.color??palette.readUIntBE(index*3,3);
        if(id===186)return light(base,thread+.36*(s?.slope??0));
        if(index<15) {
            const braid=sin((x+y)*Math.PI/4)*sin((x-y)*Math.PI/4);
            return light(mix(base,0xd8a349,.16),thread+14*braid+.47*(s?.slope??0));
        }
        const pile=cos(.5*Math.PI*x)*cos(.5*Math.PI*y);
        return light(mix(base,0x122f71,.12),thread+6*pile+.48*(s?.slope??0));
    };
}

// A cold plume starts at a small disk and pulls apart into separate
// wisps. Index 248 is an instruction to tint the scene behind the flame.
function blueFire(src,palette) {
    const body=surface(src,c=>c===248?0:1,c=>c===199?0:c===192||c===193?.87:(80-c)/7);
    return (i,j,index)=>{
        if(index===248)return -1;
        const s=body(i,j);
        if(!s)return index===255?-1:palette.readUIntBE(index*3,3);
        const x=(i+.5)/8-src.left,y=(j+.5)/8-src.above;
        const trail=x-y*.78+.64*sin(.61*y+.3*x);
        const streak=sin(3.14*trail+.73*sin(1.62*y));
        const heat=clamp(s.shade+.13*streak+.15*noise(.56*trail,.23*y)-.24*s.edge);
        const rim=mix(0x30208a,0x6578fe,1.8*heat);
        return mix(rim,0xe8ffff,clamp((heat-.42)*1.86)+.17*bell((streak-.77)/.21));
    };
}

function column(src,palette) {
    const ink=relief(src,palette);
    return (i,j,index)=>{
        const s=ink(i,j);
        if(!s)return index===255?-1:palette.readUIntBE(3*index,3);
        const x=i/8,y=j/8;
        const flute=sin((x-y)*2.24);
        const glint=bell((x+y-23)/3.1)+.6*bell((x+y-42)/1.6);
        if(index===0||s.lum<22)return light(s.color,-12*s.edge);
        const stone=mix(s.color,0x5274d1,.14);
        return light(stone,.43*s.slope+10*flute+29*glint-22*s.edge+6*cos(4*x+2*y));
    };
}

function metal(src,palette) {
    const ink=finish(src,palette,src.id===586?'shield':'metal');
    return (i,j,index)=>{
        if(index>=224&&index<255)return {slot:index,color:palette.readUIntBE(3*index,3)};
        const c=ink(i,j,index);
        if(c<0)return index===255?-1:palette.readUIntBE(3*index,3);
        if(src.id!==489)return c;
        const u=i/8-4.5,v=j/8-4.5;
        return light(c,39*bell(hypot(u,v)/1.75)+18*bell((u+v)/1.4));
    };
}

const masonry=new Map([[151,11],[152,15],[441,13],[910,20]]);
export function spineShape(src,palette) {
    const {id,n}=src;
    if(id===473&&n>=1&&n<=9) {
        // Frame zero is all transform 246. In the other states only the
        // blue cycling bands are HD ink. Leave all intervening glass clear.
        return {surface:'clear',sample:(i,j,c)=>c>=224&&c<=231?
            {slot:c,color:palette.readUIntBE(3*c,3)}:-1};
    }
    if(id===561)return {sample:blueFire(src,palette),surface:'lit'};
    if(id===687&&n===11)return {sample:column(src,palette),surface:'solid'};
    if(id===332&&n<4||id===186&&n===14)return {sample:tapestry(src,palette),surface:'ground'};
    if(id===313&&n===5||id===931&&n===3)return {sample:iceRelief(src,palette),surface:'solid'};
    if(id===209&&(n===0||n===6)||id===489&&n===0||id===586&&n===0||id===997&&(n===4||n===5))
        return {sample:metal(src,palette),surface:id===209&&n===0?'lit':'solid'};
    if(masonry.get(id)===n) {
        const rock=finish(src,palette,'stone');
        return {surface:'solid',sample:(i,j,c)=>c===255?-1:c===0?0:rock(i,j,c)};
    }
    return null;
}
