// SPDX-License-Identifier: GPL-2.0-or-later
// The frozen fountain, the buried hall and the three tests of Ethicality.
import {bell,clamp,grain,noise} from './husbandry.mjs';
import {light,mix} from './portraits.mjs';
import {relief} from './relief.mjs';
import {templeCarving} from './temple-of-logic.mjs';

const {abs,cos,hypot,max,min,round,sin}=Math;
const ridge=(d,w=.21)=>31*bell((d+.32)/w)-36*bell(d/w);
const repeat=(x,p)=>x-p*round(x/p);

function marble(id,n,x,y,c,s,grit) {
    const u=x+y,v=x-y;
    const vein=noise(.38*x,.37*y)-.5;
    const frost=c>=73&&c<=85;
    let base=mix(s.color,frost?0xb6dcff:0xbcb2aa,.14);
    let detail=11*grit+13*vein+10*bell((sin(.77*x-.46*y+1.5*vein)-.62)/.17);
    if(id===687) {
        // Flutes run down the diagonal shaft, between two square caps.
        const shaft=clamp((u-25)*.34)*clamp((53-u)*.34);
        const flute=repeat(v+.11*sin(.42*u),3.18);
        const cap=min(x,y,36-x,36-y);
        const trim=ridge(cap-1.83)+.7*ridge(cap-3.02);
        if(n===3)
            base=mix(base,mix(0x744120,0xffdf79,clamp(s.lum/175)),.58*shaft);
        detail+=shaft*(ridge(flute)+11*cos(v*1.93))+(1-shaft)*trim;
    } else if(id===724) {
        // The serpent covers the circular recess on top of this plinth.
        const edge=min(37-x,38-y);
        detail+=ridge(edge-1.7)+ridge(edge-4.3)+ridge(hypot(x-9,y-10)-19.2);
    } else {
        // Fractures follow the stepped faces of the fallen pillars.
        const seam=repeat(.86*y-.45*x+1.84*vein+.4*sin(x*2.2),8.5);
        detail+=.5*ridge(seam,.16)+.3*ridge(abs(v+2*vein)-5);
    }
    if(frost)detail+=21*bell((vein-.27)/.1)+13*grit;
    return light(base,detail+.72*s.slope-36*s.edge);
}

// Keep the coiled serpent from the original meditation mat. Two rows
// of stitched diamonds enclose the field inside the woven border.
function carpet(mat,x,y,s,grit) {
    const edge=min(x,y,64-x,64-y);
    const along=min(x,64-x)<min(y,64-y)?y:x;
    const warp=sin(x*7.8+.36*sin(y*3.1));
    const weft=cos(y*8.3+.32*cos(x*3.1));
    let base=mix(s.color,mat?0xa55d38:0xe29926,.13);
    let detail=10*warp+8*weft+10*grit+.32*s.slope;
    if(edge<5.5) {
        const d=abs(repeat(along-2,4))+abs(edge-2.74);
        detail+=ridge(edge-.88)+ridge(edge-4.88)+ridge(d-1.42);
        base=mix(base,0xf0b759,.32*bell((d-1.34)/.36));
    } else if(!mat) {
        const knot=abs(repeat(x,8))+abs(repeat(y,8));
        detail+=.42*ridge(knot-3.9)+13*bell((knot-.6)/.31);
    } else {
        const thread=clamp((s.lum-57)/69);
        base=mix(base,mix(0x52301e,0xe3ae6e,thread),.54);
        detail+=.54*s.slope+13*sin(x*.54-y*.73)*bell((s.lum-97)/33);
    }
    return light(base,detail);
}

function gold(id,n,x,y,s,grit) {
    const base=mix(s.color,mix(0x7e3309,0xffdd64,clamp(s.lum/174)),.37);
    let detail=10*grit+18*sin(.73*x+.53*y);
    if(id===718) {
        const rim=min(x,y,27-x,27-y);
        detail+=ridge(rim-1.43)+.81*ridge(rim-3.2);
        if(x<19&&y<19)detail+=ridge(abs(x-10)+abs(y-10)-5.4);
    } else if(id===709) {
        const [u,v]=n===1?[y,x]:[x,y];
        const pin=hypot(abs(u-9.5)-7.1,v-3.5);
        detail+=47*bell(pin/.57)-36*bell((pin-.88)/.2);
        if(u>4&&u<15)detail+=ridge(v-3.5-.8*sin(1.84*u));
    } else {
        const cut=repeat(x-.77*y+.41*sin(y*2),2.12);
        detail+=.8*ridge(cut)+39*bell((x-4.1+.2*y)/.43);
    }
    return light(base,detail+.72*s.slope-33*s.edge);
}

function fittings(src,palette) {
    const model=relief(src,palette),{id,n}=src;
    return (i,j,c)=>{
        if(c===255)return -1;
        // The four green inks cycle in the engine, including at night.
        if(c>=224)return {slot:c,color:palette.readUIntBE(c*3,3)};
        const s=model(i,j);
        if(!s)return palette.readUIntBE(c*3,3);
        const x=(i+.5)/8,y=(j+.5)/8,grit=grain(i,j)-.5;
        if(id===188||id===483)return carpet(id===483,x,y,s,grit);
        if(id===544||id===687||id===727||id===724)return marble(id,n,x,y,c,s,grit);
        if(id===718||id===709||id===688)return gold(id,n,x,y,s,grit);
        if(id===965) {
            const stem=n===0?x-y:n===1?x-4:y-4;
            return light(mix(s.color,0xe0ac4e,.15),ridge(stem-.64)+.73*s.slope-32*s.edge);
        }
        // Both ends of each scroll roll away from the parchment.
        const u=n===1?x:(x+y)*.71,v=n===1?y:(y-x)*.71;
        const ink=abs(repeat(v,2.1))<.25&&sin(5*u+.91*v)>-.32;
        return light(mix(s.color,0xe5b462,.16),.74*s.slope+12*grit
            -34*s.edge+13*cos(u*1.6)-(ink&&s.lum>112?26:0));
    };
}

export function ethicalityShape(src,palette) {
    const {id,n}=src;
    if(id===714&&(n===0||n===6)||id===412&&n===3)
        return {surface:'solid',sample:templeCarving(src,palette)};
    if(id===965&&n<=2)return {surface:'lit',highColors:true,sample:fittings(src,palette)};
    if(id===188&&n===0||id===483&&n===2)return {surface:'ground',sample:fittings(src,palette)};
    if(id===544&&(n===2||n>=12&&n<=15)||id===687&&(n>=3&&n<=6||n===9)||
        id===724&&n===0||id===727&&(n===3||n===4)||id===718&&n===5||
        id===688&&n===4||id===709&&(n===1||n===2)||id===707&&(n===1||n===4||n===5))
        return {surface:'solid',sample:fittings(src,palette)};
    return null;
}
