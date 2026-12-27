// SPDX-License-Identifier: GPL-2.0-or-later
// The Xenkan order has one hooded body. Only Xenka has a separate
// silver-haired figure. Derive individual features from the six faces.
import {townFigure} from './moonshade-residents.mjs';
import {serpentPortrait} from './monitor-residents.mjs';
import {light,mix} from './portraits.mjs';
import {clamp,bell} from './husbandry.mjs';

const {abs,cos,sin,hypot,max}=Math;
const ash=[0x29232a,0x847c72,0xd9d1bd],umber=[0x241514,0x70402a,0xb76a3c];
const amber=[0x55220c,0xb15c2a,0xefac69];
const people=new Map([
    [207,{hair:ash,skin:amber,bald:true,age:true,strong:true,edging:0xbb9860}], // Karnax
    [208,{silent:2,edging:0x938473}],
    [209,{hair:umber,beard:true,moustache:true,part:5,iris:0x4c6150,edging:0x8a9baa}], // Miggim
    [210,{silent:3,edging:0x778b90}],
    [211,{hair:[0x6d3310,0xd09433,0xffea95],iris:0x416390,lip:0xb01c35,edging:0xe3cc93}], // Thoxa
    [212,{hair:[0x361611,0x8e361d,0xd1783b],bald:true,beard:true,moustache:true,
        strong:true,width:1.06,edging:0xbe7550}], // Braccus
    [213,{hair:[0x110c13,0x3f211b,0x90523d],fringe:true,lip:0x843931,edging:0xa487a3}], // Draxta
    [214,{silent:1,edging:0xa09a84}],
    [215,{hair:[0x3e3944,0xa5a4ac,0xeceef2],skin:amber,long:true,age:true,iris:0x47684f,
        wave:1.48,edging:0xe0af42}] // Xenka
]);
export const monkResidents=new Map([...people.keys()].map(npc=>[npc,npc===215?392:250]));

function cowl(npc,id,m,x,y,back) {
    if(id===392)return serpentPortrait(m,x,y,back);
    // A folded hood narrows to a point at the crown. The downward turn
    // of the near cheek is on the viewer's left in the front poses.
    const d=y-12,side=abs(x+.13*d);
    const span=4.6+.93*d-.012*d*d;
    const edge=span-side;
    if(d<0||edge<0||d>33.5-.023*x*x)return -1;
    const opening=hypot((x+3)/12,(y-31)/13.8);
    if(!back&&opening<1) {
        if(!npc||m.silent) {
            const stripe=m.silent??0;
            if(stripe&&y>32&&y<35&&abs(x+3)<stripe*2&&cos((x+3)*1.57+(stripe%2?0:3.14))>0)
                return light(m.edging,-32-18*abs(y-33.5));
            return light(0x16131b,9*sin(.67*x)+6*bell((y-38)/3));
        }
        const face=serpentPortrait(m,x,y,false);
        return face<0?0x131116:light(face,-16-59*opening**5-23*bell((y-23)/4));
    }
    const rim=back?edge:12*(opening-1);
    const fold=cos(.39*x+.16*d+1.8*sin(.12*d));
    let c=mix(0x17161d,0x9b9590,clamp(.68-.016*d+.16*fold-.014*x));
    if(abs(rim-1.3)<.76)c=mix(c,m.edging,.68);
    return light(c,21*bell((edge-2)/1.6)-24*bell(rim/1.14)+4*sin(2.52*x+.82*d));
}

function habit(npc,id,m,u,v,mat,c,value,back,fallen) {
    if(mat===178)return c;
    const x=u+(back?0:3),r=abs(x);
    const fold=cos(.44*x+.047*v+sin(.11*v+.23*x));
    const weave=sin(2.3*x)*cos(2.8*v);
    const cloth=mix(0x110f18,0x645963,clamp(.32+.18*fold+.05*weave-.008*x));
    if(fallen||r>19||v<39||v>116)return mix(c,cloth,.18);
    const collar=v-49+.024*x*x;
    const belt=v-79+.019*x*x;
    if(abs(collar)<1.33)return light(m.edging,19*fold-25*collar);
    if(!back&&npc===215&&v>48&&belt<0&&r<1.1)return light(m.edging,-33*x);
    if(abs(belt)<2.2||!back&&belt>0&&belt<18&&abs(x-5+.17*belt)<1.33)
        return light(0xc49035,37*cos(1.6*x+1.62*v)-1.26*max(0,belt-1));
    if((mat===1||mat===134)&&v>65)return light(cloth,6*fold);
    return light(mix(c,cloth,.48),7*fold+4*weave-18*bell((belt-3)/1.6));
}

export function monkFigure(src,palette,npc) {
    if(src.id!==250&&src.id!==392)return null;
    if(npc!==undefined&&monkResidents.get(npc)!==src.id)return null;
    const traits=people.get(npc)??{hair:ash,long:src.id===392,edging:0x89776a};
    return townFigure(src,palette,npc,traits,cowl,habit);
}
