// SPDX-License-Identifier: GPL-2.0-or-later
import {townFigure} from './moonshade-residents.mjs';
import {serpentPortrait} from './monitor-residents.mjs';
import {winterCoat} from './gwani-residents.mjs';
import {light,mix} from './portraits.mjs';
import {bell} from './husbandry.mjs';

const {abs,cos,sin,hypot}=Math;

// The two eastern guards have matching enamel and different pin counts.
// These eight numbered actors have no individual dialogue portraits.
const sentries=new Map([
    [186,{enamel:0xa63a25,pins:1}],[187,{enamel:0xa63a25,pins:2}],
    [188,{enamel:0x267469,pins:3}],[189,{enamel:0x47628f,pins:2}],
    [190,{enamel:0xbf8632,pins:3}]
]);
const pelts=new Map([
    [140,[0xbabac0,0x484953,0xd78c34,null,1,'tuft']],
    [141,[0xc4b9a9,0x4e5059,0xe5cb73,null,-1,'bar']],
    [142,[0xb4c1cd,0x414765,0x9ed0e5,null,0,'arch']]
]);
export const skullResidents=new Map([
    ...Array.from(pelts.keys(),npc=>[npc,862]),
    ...Array.from(sentries.keys(),npc=>[npc,747]),
    [294,588]
]);
export const skullFaces=new Map([[294,264]]);

function portrait(npc,id,m,x,y,back) {
    const c=serpentPortrait(m,x,y,back);
    if(back||c<0)return c;
    const u=x+7.5,lip=y-36+.049*u*u;
    if(abs(abs(u)-3)<.78*(1-lip/3)&&lip>=0&&lip<3)return light(0xf5eaca,-14*lip);
    if(abs(u)<4.6&&abs(lip)<.98)return light(0x52121c,-18*lip);
    return light(c,-21*bell((y-28)/1.9)*bell(u/7));
}

function robe(npc,id,m,u,v,mat,c,value,back,fallen) {
    if(mat===178)return mix(c,m.skin[1],.38);
    const x=u+(back?0:3),r=abs(x);
    const fold=.56*x+.068*v+sin(.2*v+.09*x);
    const sheen=cos(fold)+.37*cos(2.36*fold);
    const dye=npc===294?0x152c85:0x252060;
    c=light(mix(c,dye,.34),14*sheen+5*cos(2.77*x)*sin(2.41*v));
    if(fallen||v<37||v>114||r>18)return c;
    const edge=v-54+.041*x*x;
    if(abs(edge)<1.7)return light(0xb2bacf,28*sheen-21*edge);
    if(!back&&hypot(x,edge-1)<3.8)
        return light(hypot(x,edge-1)<2.5?0xb91723:0xdeb55c,30*sheen-9*edge);
    if(!back&&v>57&&r<1.65)return light(0x46448d,23*sheen-18*x);
    const sash=v-76+.024*x*x;
    if(abs(sash)<3.1&&r<15)return light(0x22162b,12*sheen-7*sash);
    return c;
}

export function skullFigure(src,palette,npc) {
    if(npc===undefined?src.id!==588:skullResidents.get(npc)!==src.id)return null;
    if(src.id===862)return winterCoat(src,palette,npc,pelts.get(npc));
    if(src.id===747)return townFigure(src,palette,npc,sentries.get(npc));
    // Face 264 has a high hairline, red eyes and a close brown beard.
    const m={hair:[0x170c09,0x5c321a,0xb57c44],long:true,part:3,wave:.58,beard:true,
        skin:[0x4b2928,0xce9782,0xffedde],iris:0xf3221c,age:true};
    const draw=townFigure(src,palette,npc,m,portrait,robe);
    // In the raised-hand pose the profile mask leaves a detached line
    // over the hair, in the empty space before the wrist.
    return src.n===3?(i,j)=>j<30&&i>49&&i<80&&i-j>=47?-1:draw(i,j):draw;
}
