// SPDX-License-Identifier: GPL-2.0-or-later
// The Abandoned Outpost, its well shafts and the ice caves.
import {carving} from './fawn-stone.mjs';
import {bell,clamp,noise,surface} from './husbandry.mjs';
import {finish} from './monitor-interiors.mjs';
import {light,mix} from './portraits.mjs';
import {relief} from './relief.mjs';
import {remainsBrush} from './remains.mjs';

const {abs,cos,hypot,sin}=Math;

// Anchor the turned grooves to the opening. The guide rope extends
// beyond the rim in the second frame, shifting its bounding rectangle.
function well(src,palette) {
    const sample=surface(src,c=>{
        if(!c)return 1;
        if(c>=68&&c<=71)return 2;
        if(c<=12||c>=209)return 3;
        return 4;
    },c=>palette[3*c+1]);
    return (i,j)=>{
        const s=sample(i,j);
        if(!s)return -1;
        const x=(i+.5)/8-src.left+26,y=(j+.5)/8-src.above+27;
        const u=(x+y)*.707,v=(y-x)*.707;
        const r=hypot(.83*u,1.18*v);
        const p=16*(noise(2*x,2*y)-.5);
        if(s.mat===1)return light(0x130f0c,p*.37);
        if(s.mat===2) {
            const moss=mix(0x19321b,0x639125,clamp((s.shade-37)/102));
            return light(moss,p+16*sin(3*u+sin(v))-28*s.boundary);
        }
        if(s.mat===4)return light(mix(0x241612,0x845637,s.shade/142),p-25*s.slope);
        const brass=mix(mix(0x4c260e,0xcb8918,(s.shade-39)/108),
            0xffe185,(s.shade-142)/81);
        const groove=bell((r-17.2)/.28)-.78*bell((r-16.8)/.32);
        const polish=bell((v-3.1*sin(.19*u)+4.2)/2.2);
        const cord=src.n===1||src.n===3?sin(3.5*u)*bell((s.shade-71)/23):0;
        return light(brass,p+6*cos(4*r)+24*groove+37*polish+14*cord
            -33*s.slope-25*s.boundary-20*s.edge);
    };
}

// The blue strap is a moving palette ramp. Leave the phase at the
// centre of each cell intact, with a thin stitched seam at the edges.
function belt(src,palette) {
    const leather=relief(src,palette);
    return (i,j,c)=>{
        const s=leather(i,j);
        if(c>=225&&c<=231) {
            const color=palette.readUIntBE(3*c,3);
            const thread=sin((i+j)*.68);
            if(s&&s.edge>.38&&thread>.12)return light(color,54*thread);
            return {slot:c,color};
        }
        if(!s)return -1;
        if(c===6)return light(0xeaae33,52*cos(.6*i+.36*j));
        return light(s.color,.3*s.slope-26*s.edge);
    };
}

function platform(src,palette) {
    const coin=relief(src,palette);
    return (i,j,c)=>{
        const s=coin(i,j);
        if(!s)return -1;
        const u=(i+.5)/8-30,v=(j+.5)/8-30;
        const r=Math.max(abs(u),abs(v),.707*(abs(u)+abs(v)));
        const edge=bell((r-26.5)/.36)-.84*bell((r-25.9)/.35);
        const shine=bell((u+.72*v+4*sin(.16*v))/5);
        const grain=12*(noise(2.7*u,2.7*v)-.5);
        return light(s.color,grain+.52*s.slope-32*s.edge+(c&&c<15?34*edge+27*shine:0));
    };
}

// The gate sits a pixel lower than the matching BG bars. Honour the
// SI cutout and the gaps between the bars, including at their ends.
function gate(src,palette) {
    const iron=relief(src,palette);
    return (i,j,c)=>{
        if(c===255)return -1;
        const s=iron(i,j);
        if(!s)return palette.readUIntBE(3*c,3);
        const line=(j-i)/8;
        return light(mix(s.color,0x506579,.14),.47*s.slope-31*s.edge
            +23*bell(sin(line*1.05)/.24)+9*(noise(i*.31,j*.31)-.5));
    };
}

// The cloth item and the full opened map use separate archives.
// Preserve the torn perimeter and fine strokes of the original chart.
function parchment(src,palette) {
    const paper=relief(src,palette);
    return (i,j,c)=>{
        if(c===255)return -1;
        const base=palette.readUIntBE(3*c,3),s=paper(i,j);
        if(!s)return base;
        const x=(i+.5)/8,y=(j+.5)/8;
        const fibre=9*(noise(x*.83,y*4)-.5)+6*(noise(x*5,y*.7)-.5);
        const stain=12*(noise(x*.16,y*.16)-.5);
        const ink=c===0||c===83||c===29;
        return light(mix(s.color,base,ink?.61:.21),fibre+stain+.23*s.slope-30*s.edge);
    };
}

export function outpostSprite(src,palette) {
    if(src.id===52&&src.n===0)return {surface:'solid',sample:parchment(src,palette)};
    return null;
}

export function outpostShape(src,palette) {
    const {id,n}=src;
    if(id===958)return {surface:'solid',sample:well(src,palette)};
    if(id===996&&n===0)return {surface:'solid',sample:belt(src,palette)};
    if(id===364&&n===1)return {surface:'ground',sample:platform(src,palette)};
    if(id===151&&n===17)return {surface:'solid',sample:gate(src,palette)};
    if(id===178&&n===5)return {surface:'solid',sample:parchment(src,palette)};
    if(id===414&&[2,10,12,15].includes(n))
        return {surface:'spirit',sample:remainsBrush(src,id,n,palette,noise)};
    if(id===332&&n===8)return {surface:'ground',sample:finish(src,palette,'cloth')};
    if(id===513&&n===4||id===544&&n===13||id===202&&(n===7||n===8))
        return {surface:'solid',sample:carving(src,palette)};
    if(id===728&&n===0) {
        // Only the fine gold rim is opaque. The other four indices
        // transform the room behind the wall in the classic renderer.
        return {surface:'clear',sample:(i,j,c)=>c===7?
            light(0xd6a32b,28*sin(.4*(i+j))):-1};
    }
    return null;
}
