// SPDX-License-Identifier: GPL-2.0-or-later
// Dream doubles have independent NPC numbers even when their bodies
// and dialogue portraits belong to people in the waking world.
import {figure} from './figures.mjs';
import {projection} from './residents.mjs';
import {lordBritish} from './regalia.mjs';
import {monitorFigure} from './monitor-residents.mjs';
import {moonshadeFigure,townFigure} from './moonshade-residents.mjs';
import {freedomFigure} from './freedom-residents.mjs';
import {light,mix} from './portraits.mjs';
import {bell} from './husbandry.mjs';

const {abs,sin,cos,hypot}=Math;
export const dreamResidents=new Map([
    [124,451],[178,465],[181,809],[182,469],[201,299],
    [218,265],[219,401],[220,814],[280,793]
]);
export const dreamFaces=new Map([[124,168],[201,64],[218,39],[219,81],[220,18],[280,276]]);
const people=new Map([
    [181,{hair:[0x16121a,0x43393c,0x918888],skin:[0x37170b,0xa25b33,0xe9aa74],
        beard:true,moustache:true,long:true,strong:true,age:true,iris:0x613218}],
    [182,{hair:[0x491306,0x9f3911,0xf89044],long:true,fringe:true,wave:1.79,iris:0x5a813b,lip:0x923125}],
    [218,{hair:[0x100c13,0x2a2023,0x684935],skin:[0x371808,0x995030,0xf2b07b],width:1.1,smile:true}],
    [219,{hair:[0x2b1007,0x6c331c,0xb6793e],long:true,wave:1.67,iris:0x694629}]
]);

// SI duplicates the pointing poses in slots 4..6. Its extra overhead
// gestures shift the crown independently of the trim around the sprite.
function king(src,palette) {
    const n=src.n%16>=4&&src.n%16<=6?src.n+3:src.n;
    const pose=projection(466,n);
    if(n%16>=14) {
        pose.x+=28;
        if(n===14)pose.y+=16;
        if(n===30)pose.y+=12;
    }
    return lordBritish(src,n,palette,pose);
}

function robes(npc,id,m,u,v,mat,c,value,back,fallen) {
    if(mat===178)return c;
    const x=u+(back?0:3),r=abs(x),fold=cos(.51*x+.12*v+.74*sin(.14*v));
    const collar=v-49+.025*x*x;
    if(npc===181)c=mix(c,0x451653,.32);
    if(npc===182&&v>42&&r<18)c=mix(c,0xb93857,.32);
    if(!fallen&&r<17&&v>38) {
        const gold=npc===182?0xffe3c1:0xe8b24c;
        if(abs(collar)<1.65||npc===181&&abs(collar-4.7)<1.15)
            return light(gold,22*fold-21*sin(collar));
        if(!back&&hypot(x,collar-3)<3.47)
            return light(npc===181?0xbc153a:0x73d4ed,36*fold-13*collar);
        if(npc===182&&v>52&&v<84&&r<1.4)return light(gold,25*fold-21*x);
        if(npc===218&&abs(v-71+.017*x*x)<2.7)return light(0x623520,-11*(v-71));
    }
    return light(c,10*fold+4*sin(2.3*x)*cos(2.84*v));
}

// A cool edge on the existing double keeps the recognizable face and
// equipment without assigning the dream NPC's look to the original.
function moonlight(draw) {
    return (i,j,c)=>{
        const ink=draw(i,j,c);
        if(ink<0)return ink;
        const shine=bell(sin(.035*i+.026*j)/.28);
        return light(mix(ink,0x8cb3ff,.061+.118*shine),9*shine);
    };
}

export function dreamFigure(src,palette,npc) {
    const {id,n}=src;
    if(npc===undefined)return id===793?king(src,palette):null;
    if(dreamResidents.get(npc)!==id)return null;
    if(npc===124)return moonlight(freedomFigure(src,palette,168));
    if(npc===178)return moonlight(figure(src,id,n,palette));
    if(npc===201)return moonlight(monitorFigure(src,palette,64));
    if(npc===220)return moonlight(moonshadeFigure(src,palette,18));
    if(npc===280)return moonlight(king(src,palette));
    return townFigure(src,palette,npc,people.get(npc),undefined,robes);
}
