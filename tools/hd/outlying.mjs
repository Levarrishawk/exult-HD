// SPDX-License-Identifier: GPL-2.0-or-later
// Dagger Isle, Spektran and Ambrosia. Use the named actor key even
// for the creatures, so neither spectators nor other cyclopes change.
import {figure} from './figures.mjs';
import {light,mix} from './portraits.mjs';
import {human,hairColor} from './cove-minoc.mjs';
import {civilianArt} from './residents.mjs';
import {townCloth,townDye} from './townsfolk.mjs';
import {noise,oval} from './husbandry.mjs';
import {iskander} from './iskander.mjs';
import {kissme} from './kissme.mjs';

export const outlying=new Map([[15,459],[48,454],[191,451],[107,380],[151,382]]);
const {abs,exp,hypot,cos,sin}=Math;
const bell=(x,r)=>exp(-((x/r)**2));
const tone=([a,b,c],t)=>t<0.5?mix(a,b,t*2):mix(b,c,t*2-1);
const ebony=[0x090812,0x211a22,0x575060],oak=[0x2c100a,0x77421e,0xce8737];
const pearl=[0x483432,0xc8c1b8,0xfffcf5],copper=[0x451707,0xbf570b,0xffd461];
const green=[0x142117,0x49662b,0xb7c864],gold=[0x4e270c,0xba7525,0xffea90];
const steel=[0x151722,0x5c606e,0xdfe6e5],plum=[0x300e19,0x941b35,0xe95454];
const models=new Map([
    [15,{skin:[0x582721,0xd18c73,0xffddbc],hair:ebony,width:0.99,height:1.02,
        lip:0xab3741,iris:0x413036,part:2.1,long:true,short:true,curve:0.06}],
    [48,{skin:[0x60301c,0xcf8248,0xffdf97],hair:oak,width:1.06,height:1.03,
        lip:0xc93932,part:4.7,wave:0.92,smile:true,curve:0.114,long:true}],
    [191,{skin:[0x361817,0xa05b38,0xedb277],hair:[0x1e1013,0x532318,0x975033],
        width:1.07,height:1.06,brow:0.24,jaw:0.97,curve:-0.067,gaze:-0.41,strong:true}]
]);

function turban(x,y,back){
    const a=x+0.34,v=y-20.61+0.013*a*a;
    const rim=hypot(a/14.7,v/7.84);
    if(rim>1.02||hypot(x,y-26)>14.33)return -1;
    const fold=v+(back?-0.19:0.19)*a+0.037*(a+1.6)**2+0.29*sin(0.88*a);
    const band=sin(fold*1.31+0.31*sin(a*0.72));
    let c=tone(copper,0.39+0.24*band+0.29*oval(x+5,y-16,11.52,5.1)-0.23*rim);
    c=light(c,23*bell(band+0.27,0.24)+25*bell(v-6.23,0.65)-26*bell(v-7.35,0.61));
    if(!back){
        const u=x+6.1,b=y-19.7+0.16*u,r=hypot(u,b*0.91);
        if(r<3.68)return r>2.41?tone(gold,0.59+0.23*cos(4.12*r)-0.067*b):
            light(mix(0x500d34,0xdc3d9d,0.27+0.19*b),188*oval(u+0.81,b+1.11,0.93,0.84));
    }
    return c;
}

function head(npc,x,y,back){
    const m=models.get(npc);
    if(npc===191){
        const silk=turban(x,y,back);
        if(silk>=0)return silk;
        const u=x+8.37,d=y-36.83-0.055*u*u;
        if(!back&&abs(d)<1.46-0.074*abs(u)&&abs(u)<5.46)
            return tone(m.hair,0.41+0.15*cos(3.05*u)-0.19*d);
    }else if(!back){
        if(npc===15){
            const drop=hypot((x-5.12)*1.2,y-36.2);
            if(drop<1.39)return light(0xb9b3c3,102*oval(x-4.75,y-35.57,0.79,0.83)-41*(y-36.2));
            if(abs(x-5.15)<0.36&&y>33.32&&y<=35.3)return 0xceb782;
            if(x>0.8&&x<6&&y>19&&y<33.8-0.57*(x-3.7)**2)return hairColor(m,x,y,back);
        }else{
            const strand=y-24.36+0.28*(x+5)+0.032*(x+4)**2+0.67*cos(x*1.12);
            if(abs(strand)<2.94&&x>-11.4&&x<7.75)return light(hairColor(m,x,y,back),23*bell(strand+1,0.83));
        }
    }
    let c=human(npc,x,y,back,m);
    if(c<0||back)return c;
    if(npc===15){
        const lid=y-29.65+0.24*(x+4.35);
        c=mix(c,0x28131b,1.13*bell(lid,0.54)*bell(x+4.27,3.05));
        c=mix(c,0xe48c82,0.33*oval(x+2.63,y-33.68,3.76,1.6));
    }else if(npc===48){
        const smile=y-37.76+0.094*(x+8.04)**2;
        c=mix(c,0xfde7c7,0.91*bell(smile,0.61)*bell(x+8,3.12));
    }else{
        c=light(c,-54*oval(x+4.72,y-32.21,3.13,0.71)+103*oval(x+5.31,y-30.14,0.59,0.49));
    }
    return c;
}

function garment(npc,id,u,v,mat,base,value,back,turned,weight){
    const x=u+(back?0:2.6),r=abs(x),edge=v-52+0.023*x*x;
    const fold=0.082*sin(u*0.53+0.5*sin(v*0.18))+0.058*(noise(u,v)-0.5);
    let c=townCloth(id,u,v,mat,base,value,back,turned,weight);
    if(mat===178&&v>59&&v<101)c=mix(c,tone(models.get(npc).skin,(189-value)/11.61+fold*0.51),0.69);
    if(npc===191){
        if(mat===74){
            c=tone([0x101634,0x212c9e,0x608bea],(87-value)/11.23+fold);
            const seam=x+0.06*(v-71)+0.71*sin(0.28*v);
            if(!back)c=light(c,-23*bell(seam,1.13)+19*bell(seam+1.45,0.71));
            if(!turned&&abs(v-78.7-0.13*u)<2.53&&r<15)c=tone(gold,0.42+0.25*sin(1.35*v)+fold);
        }
        if(!turned&&v>=36.5&&r<17&&edge<4){
            c=tone(green,0.42+0.27*bell(edge+3,1.87)+fold-0.22*bell(v-42,4.07));
            if(abs(edge-2.28)<1.32)c=tone(gold,0.53+0.29*sin(1.72*x)-0.13*(edge-2.28));
        }
        if(!turned&&!back&&r<14&&v>53&&v<69){
            const chain=edge-7+0.016*x*x;
            if(abs(chain)<0.83)c=tone(gold,0.58+0.21*cos(x*2.64));
            if(hypot(x,chain-2.54)<2.65)c=light(0x882159,158*oval(x+0.82,chain-1.89,1,1));
        }
        return c;
    }
    const eiko=npc===15;
    if(eiko&&!turned&&mat===178&&v>52&&v<65&&r<13)c=tone(ebony,0.53+fold);
    if(!turned&&mat===178&&v>=82&&v<=100&&u>7){
        const crease=v+0.18*(u-17);
        c=light(c,17*bell(crease-85,2.09)-12*bell(crease-89,1.15)
            +7*cos(u*1.82)*bell(crease-90,4.5));
    }
    if(eiko&&mat===16)c=tone(plum,(30-value)/10.57+fold);
    if(!eiko&&mat===31)c=tone(copper,(46-value)/11.43+fold);
    if(eiko&&mat===178&&v>=58&&v<83&&u>8.6&&!turned){
        const band=v+0.32*(u-17);
        c=tone(ebony,0.69+fold-0.22*bell(band-68,2.24));
        if(abs(band-78)<1.5||abs(band-64)<1.11)c=tone(steel,0.55+fold+0.24*cos(band*1.19));
    }
    if(!turned&&v>38&&v<72&&r<18&&(mat!==178||v<57)){
        // Retain each original dress color beneath the fitted shoulder
        // pieces. Their dialogue art shows dark trim and white edging.
        const plate=abs(x)-11.31+0.13*(v-51);
        const border=edge-6-0.22*r;
        const line=plate-0.94*sin(v*0.19);
        if(plate>0&&border<0){
            const sheen=0.22*bell(line-3.01,1.21)+0.15*bell(border+1.63,0.73);
            c=tone(steel,0.43+sheen+fold-0.032*line);
            if(abs(border+0.57)<0.87)c=tone(eiko?steel:gold,0.54+0.21*cos(x*1.03));
        }
        if(edge<0.7&&plate<1.1)c=tone(eiko?ebony:pearl,0.62+fold-0.23*bell(v-41,3.2));
        if(abs(edge)<1.02&&plate<1.7)c=tone(eiko?pearl:gold,0.61+0.22*cos(1.41*x));
        if(!back&&edge>0&&abs(x+0.48*edge)<1.62)c=tone(eiko?ebony:oak,0.54+fold);
        if(!back&&hypot(x,edge-1.48)<1.81)c=tone(eiko?pearl:gold,0.86-0.2*edge);
    }
    return c;
}

export function islandResident(source,npc,n,palette){
    if(npc===107)return iskander(source,n);
    if(npc===151)return kissme(source,n,palette);
    const id=outlying.get(npc);
    const art=civilianArt(id,n,{
        npc,townPose:true,walkShoulders:true,longHair:id!==451,
        portrait:(x,y,back)=>head(npc,x,y,back),
        dyeMap:(u,v,k,back)=>townDye(id,u,v,k,back),
        dress:(...args)=>garment(npc,id,...args)
    });
    return figure(source,id,n,palette,art);
}
