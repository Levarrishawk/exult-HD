// SPDX-License-Identifier: GPL-2.0-or-later
// mountains_of_freedom in SI Fixes, plus Stefano. DeathMare keeps the
// shared nightmare so that all four feet use the live fire palette.
import {townFigure} from './moonshade-residents.mjs';
import {serpentPortrait} from './monitor-residents.mjs';
import {bell} from './husbandry.mjs';
import {light,mix} from './portraits.mjs';

const {abs,cos,sin,hypot,max}=Math;
const chestnut=[0x210e0a,0x612917,0xa26641],coal=[0x100b14,0x281b1e,0x644337];
const grey=[0x302c32,0x817973,0xe7dece],flax=[0x502f1a,0xa97634,0xffde95];
const tan=[0x34170b,0x9c5536,0xffc489],red=[0x480b16,0xbe1929,0xff7e67];

const people=new Map([
    [160,[747,{enamel:0xbe6531,pins:1}]],
    [161,[747,{enamel:0x40918f,pins:2}]],
    [162,[747,{enamel:0x87365d,pins:3}]],
    [163,[817,{hair:coal,age:true,bald:true,beard:true,iris:0x7f391d}]], // Lorthondo
    [164,[455,{hair:chestnut,beard:true,age:true,width:1.08}]],
    [165,[720,{hair:flax,fringe:true,skin:tan,part:4}]],
    [166,[647,{hair:chestnut,long:true,wave:1.67,iris:0x486b49}]],
    [167,[581,{hair:grey,bald:true,age:true,beard:true,skin:tan}]],
    [168,[451,{hair:chestnut,long:true,wave:1.86,part:-4,skin:tan,smile:true,strong:true}]], // Stefano
    [169,[401,{hair:grey,age:true,long:true,moustache:true,iris:0x387578}]], // Teldrono
    [196,[458,{hair:coal,skin:tan,cap:true,earring:true,beard:true}]], // Pirate
    [217,[766,{hair:flax,long:true,part:4,iris:0x4291b4,lip:0xbd3026}]], // Sabrina
    [266,[883,{hair:[0x77502c,0xd6b88a,0xffefc4],skin:red,long:true,wave:1.92}]],
    [282,[259,{hair:coal,skin:tan,beard:true,age:true}]] // Watson
]);
export const freedomResidents=new Map(Array.from(people,([npc,[id]])=>[npc,id]));
const bodies=new Map([[259,{hair:chestnut}],[401,{hair:chestnut,wave:1.36}]]);

function portrait(npc,id,m,x,y,back) {
    if(id===259) {
        const d=hypot(x+1,(y-21+.24*x)*1.36);
        if(d<14&&y<24-.31*x) {
            const plume=x-4+.53*(y-19);
            if(abs(plume)<1.35&&y<20)return light(0xb9231f,23*plume);
            return light(0x28602a,26*cos(.33*x+.19*y)-39*bell((d-13)/.81));
        }
    }
    if(npc===266&&!back) {
        // Pale mane, red cheeks and green eyes in the prisoner's portrait.
        const u=x+3.3,v=y-28,d=hypot(u,v*.87);
        if(d<10.65) {
            const eye=hypot(abs(u)-4.72,1.29*(v+.71));
            if(eye<3.24)return eye<1.6?0x205327:eye<2.64?0xffedad:0x4d0c14;
            if(abs(v-6+.038*u*u)<1.91&&abs(u)<6.7)
                return light(0xddcdaf,39*cos(3.45*u)-19*(v-5));
            return light(0xcd2435,23*cos(abs(u)*1.57-v*.43)-6*v-56*bell((d-10)/.94));
        }
    }
    const c=serpentPortrait(m,x,y,back);
    if(c>=0&&npc===168&&!back&&y>34&&x<1)
        return light(mix(c,0x301811,.26),9*sin(3*x)*cos(y*3));
    return c;
}

function dress(npc,id,m,u,v,mat,c,value,back,fallen) {
    const x=u+(back?0:3),r=abs(x);
    if(id===883&&mat!==178) {
        const sinew=sin(.53*x+.38*v+.7*sin(.46*v));
        return light(mix(c,0xbe1828,.21),14*sinew+23*bell((sinew-.82)/.14));
    }
    if(mat===178)return c;
    const fold=cos(.56*u+.068*v+.8*sin(v*.22));
    const cloth=light(c,8*fold+4*cos(2.71*x)*sin(2.46*v));
    if(fallen||r>17||v<38||v>95)return cloth;
    const neck=v-49+.027*x*x;
    if(npc===168) {
        const seam=abs(neck);
        if(seam<2.46)return light(0xc7dbed,16*fold-17*neck);
        if(!back&&hypot(x,neck-3)<3.1)return light(0xcc9132,21*fold-22*(neck-3));
        if(neck>2&&v<73)return light(mix(c,0x142a86,.32),12*fold+11*cos(.9*x-.3*v));
    }
    if(npc===163||npc===169||npc===217) {
        const trim=npc===163?0xb43721:npc===169?0xe5b042:0x9cd5ed;
        if(abs(neck)<1.36||abs(neck-4)<.96)return light(trim,17*fold-7*x);
        if(!back&&npc!==217&&v>51&&v<84&&r<1.4)return light(trim,-27*x);
        if(npc===163&&v>49)return light(mix(c,0x431235,.49),14*fold);
    }
    if(npc===196||npc===282||npc>=164&&npc<=167) {
        const belt=v-74+.017*x*x;
        if(abs(belt)<3.21&&r<15) {
            if(!back&&abs(max(.7*r,abs(belt))-2)<.83)return light(0xc99950,-12*belt);
            return light(npc===196?0x932126:0x4c3022,-7*belt);
        }
        if(npc!==196&&npc!==282&&v<70)
            return light(mix(cloth,0x92755c,.26),6*sin(v*2.88)-15*bell((x-8)/1.17));
    }
    return cloth;
}

export function freedomFigure(src,palette,npc) {
    if(npc!==undefined&&freedomResidents.get(npc)!==src.id)return null;
    const traits=npc===undefined?bodies.get(src.id):people.get(npc)[1];
    if(!traits)return null;
    if(src.id===747)return townFigure(src,palette,npc,traits);
    return townFigure(src,palette,npc,traits,portrait,dress);
}
