// SPDX-License-Identifier: GPL-2.0-or-later
// The inn's residents, visitors and the two goblins along its approaches.
import {townFigure} from './moonshade-residents.mjs';
import {serpentPortrait} from './monitor-residents.mjs';
import {light,mix} from './portraits.mjs';
import {surface,finish,clamp,bell,eye} from './husbandry.mjs';

const {abs,hypot,sin,cos}=Math;
const copper=[0x451509,0x9f4219,0xea9749],brown=[0x26160e,0x5b3721,0xb88346];
const dark=[0x110e14,0x322025,0x6e5140],blond=[0x602d0a,0xcc8932,0xffde82];
const tan=[0x402013,0xa65a30,0xf8b97b];
const people=new Map([
    [38,[462,{hair:blond,skin:tan,wave:1.63,part:4,strong:true,iris:0x547b99}]], // Argus
    [39,[265,{hair:[0x181219,0x423434,0x90796a],bald:true,skin:tan,width:1.09,smile:true}]], // Byrin
    [40,[457,{hair:brown,beard:true,moustache:true,earring:true,skin:tan,width:1.1}]], // Hawk
    [41,[454,{hair:copper,part:-3,wave:2.1,smile:true,iris:0x50825d,lip:0x9d3523}]], // Devra
    [42,[455,{hair:brown,long:true,part:2,wave:1.35,iris:0x759730}]], // Flindo
    [43,[319,{hair:[0x52200c,0x8b4414,0xeea35c],beard:true,moustache:true,age:true}]], // Kane
    [44,[652,{hair:[0x643011,0xd09b5e,0xffefbe],long:true,part:5,wave:1.85,lip:0xcb4055,iris:0x565ec4}]], // Selina
    [45,[816,{hair:brown,width:1.12,skin:tan,strong:true,part:-4,iris:0x668288}]], // Wilfred
    [81,[401,{hair:brown,long:true,age:true,part:-4,iris:0x40472d}]], // Ensorcio
    [119,[725,{hair:dark,skin:[0x142312,0x506c33,0xa4b566],goblin:true,iris:0xe79617}]],
    [258,[691,{hair:dark,skin:[0x151e0c,0x637131,0xc6c275],goblin:true,iris:0xd64515,mark:'cheek'}]]
]);
export const bullResidents=new Map([[37,772],...Array.from(people,([npc,[id]])=>[npc,id])]);

// Use the location of the cheek in the moving head, including the
// upside-down pose. The wing tips extend outside the usual foot anchor.
function parrot(src,ale) {
    const read=surface(src,c=>c===0?2:c===57?3:c>=59&&c<=72?1:c<12?4:5,
        c=>c>=59&&c<=72?(72-c)/13:(12-c)/11);
    const k=src.pixels.indexOf(57),cx=k%src.w+.5,cy=Math.floor(k/src.w)+.5;
    return (i,j)=>{
        const s=read(i,j);
        if(!s)return -1;
        const x=(i+.5)/8,y=(j+.5)/8;
        const u=x-cx,v=y-cy;
        let c=0x12191a;
        if(s.mat===1) {
            const flight=src.n%16>=4;
            const vane=flight?y-.34*abs(u):x+.17*y;
            const tips=flight?abs(u)/(src.w*.45):y/src.h;
            c=mix(0x093625,0x79ed2e,clamp(s.shade));
            c=mix(c,ale?0x1974ac:0x12734b,clamp((tips-.63)*2.7));
            c=light(c,13*cos(3.7*vane+.35*sin(y))+
                24*bell(sin(2.8*vane+.47*cos(.8*y))/.22));
        }
        if(s.mat===3)c=0xf6e599;
        if(s.mat===4)c=mix(ale?0xb54e0d:0xbd8211,0xffe479,clamp(s.shade));
        if(s.mat===5)c=0x966535;
        if(k!==-1&&hypot(u,v)<1.23)c=eye(0xf4dc85,u,v,.79,0xb2631e);
        return finish(c,s);
    };
}

function head(npc,id,m,x,y,back) {
    if(npc===40) {
        const v=y+.22*x;
        if(hypot(x/16,(v-21)/10)<1&&v<22)return light(0x241d29,18*cos(.21*x)+13*bell((v-16)/1.7));
        if(hypot(x/21,(v-20)/3.36)<1)return light(0x211e27,13*cos(.24*x)+21*bell((v-18)/.8));
        if(abs(x)<13.3&&v>20&&v<25.4)
            return light(0x822992,25*cos(v*1.72)+14*sin(.37*x));
    }
    if(npc===41&&hypot((x-6.5)/7,(y-18)/6.4)<1)
        return light(0x913716,27*cos(hypot(x-5,y-17)*2.5)-4*(y-18));
    return serpentPortrait(m,x,y,back);
}

function clothing(npc,id,m,u,v,mat,c,value,back,fallen) {
    if(mat===178||fallen)return c;
    const x=u+(back?0:3),r=abs(x);
    const fold=cos(.47*x+.04*v+.83*sin(v*.16)),weave=sin(2.4*x)*cos(2.7*v);
    if(v<38||v>113||r>23)return c;
    const collar=v-50+.022*x*x,belt=v-75+.018*x*x;
    if(npc===38||npc===45||m.goblin) {
        if(v<74&&r<16) {
            const mail=sin(1.79*x+1.4*cos(1.38*v))*cos(1.54*v);
            c=light(mix(c,npc===45?0x49627d:0x726865,.39),23*mail+14*fold);
        }
        if(abs(collar)<1.92&&r<16)return light(npc===258?0xae461d:0xb7bcc0,26*fold-16*collar);
        if(abs(belt)<2.3&&r<16)return light(npc===119?0x815124:0x58311d,-8*belt);
    }
    if(npc===39&&abs(belt)<3.5&&r<17)return light(0x921f20,19*fold-6*belt);
    if(npc===40) {
        if(abs(collar)<1.28&&r<14)return light(0xd7a457,21*fold);
        if(!back&&hypot(x,collar-2.8)<3.3)return light(0x941d15,43-16*(collar-1.3));
        if(abs(belt)<3&&r<16)return light(0x7d2883,21*fold-6*belt);
    }
    if(npc===41&&!back&&v>55&&r<9+.11*(v-55))
        return light(0xdfcda5,21*fold+5*weave-52*bell((v-74)/1.6));
    if(npc===42&&v<79&&r<16) {
        const border=abs(r-6-.08*(v-39));
        return light(border<1.2?0xffcf64:0xad5712,23*fold+5*weave);
    }
    if(npc===43&&abs(belt)<3.5&&r<16)return light(0x56311e,15*fold-8*belt);
    if(npc===44&&r<14) {
        if(abs(collar-2)<5&&hypot((x+18)%4-2,(collar+8)%4-2)<1.66)
            return light(0xf7e4c8,31*cos(1.49*x)+19*sin(1.6*collar));
        if(v>55)c=mix(c,0x1843bb,.3);
    }
    if(npc===81&&r<17) {
        if(abs(collar)<1.6||!back&&v>48&&abs(r-9)<1.3)
            return light(0xd9af52,26*fold+13*cos(v*1.25));
        c=mix(c,!back&&r<8?0xe7d7af:0x96132c,.56);
    }
    return light(c,10*fold+4*weave);
}

export function bullFigure(src,palette,npc) {
    if(npc!==undefined&&bullResidents.get(npc)!==src.id)return null;
    if(src.id===772)return parrot(src,npc===37);
    if(npc===undefined)return null;
    // Armed goblins have the same head registration as shape 725.
    const body=src.id===691?{...src,id:725}:src;
    return townFigure(body,palette,npc,people.get(npc)[1],head,clothing);
}
