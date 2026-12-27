// SPDX-License-Identifier: GPL-2.0-or-later
// Grand Shrine of Balance and the western and eastern shrines on Sunrise Isle.
import {bell,clamp,grain,noise} from './husbandry.mjs';
import {light,mix} from './portraits.mjs';
import {relief} from './relief.mjs';

const {abs,cos,hypot,min,round,sin}=Math;
const repeat=(t,period)=>t-period*round(t/period);
const cut=(t,w=.21)=>40*bell((t+.29)/w)-51*bell(t/w);

// Fit the loose serpent and its seated counterpart to the same grooves
// in world coordinates. The gold rim belongs to the slot, not the key.
function blackrock(src,palette) {
    const slot=src.id===927,empty=slot&&src.n<4;
    const model=relief(src,palette);
    return (i,j,c)=>{
        if(c===255)return -1;
        const s=model(i,j);
        if(!s)return palette.readUIntBE(3*c,3);
        const u=(i+.5)/8-src.left,v=(j+.5)/8-src.above;
        const side=src.n%4===3?-u:u;
        const grain=cos(.76*side+.88*v+.32*sin(2.15*v));
        const ridge=repeat(.58*side+v,2.7);
        const glint=bell((grain-.94)/.084);
        if(empty) {
            const brass=mix(s.color,0xab7240,.26);
            return light(brass,10*grain+24*glint+.6*s.slope+26*s.edge-14);
        }
        const rim=slot?clamp((s.lum-61)/51):0;
        const stone=mix(s.color,0x162139,.34);
        return light(mix(stone,0xb1885f,.52*rim),
            27*glint+8*grain+.38*cut(ridge,.14)+.76*s.slope-24*s.edge+16*rim);
    };
}

function shrine(src,palette) {
    const model=relief(src,palette),{id,n}=src;
    return (i,j,c)=>{
        if(c===255)return -1;
        if(c>=224)return {slot:c,color:palette.readUIntBE(c*3,3)};
        const s=model(i,j);
        if(!s)return palette.readUIntBE(3*c,3);
        const x=(i+.5)/8,y=(j+.5)/8;
        const pits=noise(.53*x,.53*y)-.5;
        let base=s.color,detail=11*(grain(i,j)-.5)+12*pits;
        if(id===209) {
            if(c===0)return 0;
            const u=x-.5*src.w,v=y-.5*src.h;
            const r=hypot(u+.12*v,v);
            const iris=n===19?0xc61639:0x1256b7;
            base=mix(base,iris,.21*bell((r-3.28)/1.18));
            detail+=63*bell((r-3.21)/.4)+128*bell(hypot(u+2,v+2)/.6)
                +44*bell((v-.4*u+.63)/.56)-69*bell(u/.5)*bell(v/3);
        } else if(id===894) {
            // The book circle has a dark face and a weathered upper edge.
            const v=y-.79*x;
            const edge=y-24-.06*x-.007*x*x;
            detail+=18*noise(.62*x,.62*y)-9+12*sin(.37*v+4*pits);
            detail+=.61*cut(repeat(v+1.35*pits+2.2*sin(.21*x),10.83),.19);
            detail+=.79*cut(edge+.4*pits);
            if(edge>0)base=mix(base,0x262712,.22);
        } else if(id===718) {
            const rim=min(x,y,21-x,21-y),band=abs(rim-3.15);
            const braid=band-.75*abs(sin(.94*(x+y)));
            detail+=cut(rim-1)+.76*cut(braid,.16)+15*cos(.81*x-.5*y);
            if(rim>=1.8&&rim<4.6)base=mix(base,0xe5b659,.34*bell(braid/.55));
        } else if(id===709) {
            // Small incised marks stay legible on the slanted brass.
            const u=x-y;
            detail+=cut(y-1.14)+cut(y-5.76)+.68*cut(repeat(u-.24*y,1.52),.14)*bell((y-3.3)/1.52);
        } else if(id===715) {
            detail+=18*sin(x*1.9+y)+.6*cut(repeat(y-.5*x,3.94));
        } else if(id===812) {
            const u=x-y;
            detail+=.51*cut(repeat(u,6.75))+.6*cut(repeat(y,9.3));
            detail+=26*bell((sin(.51*u+.34*y)-.93)/.1);
        } else {
            const row=round((x+.44*y)/2.37);
            const scale=repeat(y-.44*x+1.37*row,3.1);
            detail+=.6*cut(repeat(x+.44*y,2.37)+.24*scale*scale,.17);
        }
        return light(base,detail+.76*s.slope-32*s.edge);
    };
}

export function earthShrineShape(src,palette) {
    const {id,n}=src;
    if(n>=0&&(id===262&&n<4||id===927&&n<8))
        return {surface:'solid',sample:blackrock(src,palette)};
    if(id===209&&[9,19,20].includes(n)||id===894&&n===7||id===709&&n===2||
        id===718&&(n===6||n===7)||id===715&&n===4||id===854&&n===16||id===812&&n===2)
        return {surface:id===209?'lit':'solid',highColors:id===209,sample:shrine(src,palette)};
    return null;
}
