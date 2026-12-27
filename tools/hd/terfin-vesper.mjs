// SPDX-License-Identifier: GPL-2.0-or-later
// Individual BG appearances. Runeb and Quan keep their Fellowship art.
import {light,mix,outline} from './portraits.mjs';
import {figure} from './figures.mjs';
import {civilianArt,projection} from './residents.mjs';
import {townDye} from './townsfolk.mjs';
import {human,hairColor,outfit} from './cove-minoc.mjs';
import {features} from './britain.mjs';
import {medallion} from './fellowship.mjs';

export const terfinVesper=new Map([
    [180,473],[181,274],[182,473],[183,473],[186,475],[187,475],[188,475],[189,274],[190,475],
    [203,455],[204,463],[205,462],[206,455],[207,455],[208,265],[209,451],[210,454],
    [211,475],[212,452],[213,471],[214,475],[215,473],[216,473],[217,475],[218,475],[219,473]
]);
const {abs,cos,sin,max,min,hypot,exp}=Math;
const bell=(d,w)=>exp(-((d/w)**2));
const tone=([a,b,c],t)=>t<0.5?mix(a,b,t*2):mix(b,c,t*2-1);
const rim=d=>26*bell(d+0.89,0.74)-38*bell(d,0.75);
const gold=[0x4e2209,0xca821c,0xffee9f],brass=[0x3a160b,0x9e5213,0xffc45b];
const steel=[0x111525,0x777f92,0xe5e9dd],silver=[0x302c33,0xb5ac97,0xfff6dc];
const red=[0x350718,0xb71427,0xff5a3e],oxblood=[0x260715,0x8b1020,0xeb463a];
const scarlet=[0x480717,0xdf1a31,0xff8a5b],russet=[0x350718,0xa32b18,0xfc8136];
const violet=[0x280419,0x9c1035,0xf13f59],wine=[0x250812,0x761025,0xd33941];
const iris=0x62b72b,amber=0xea9a21;
// Eye, horn inclination and taper, scale color and harness dye come
// from each dialogue portrait. The wingless miners have shorter snouts.
const gargoyles=new Map([
    [180,{skin:oxblood,eye:0x4279cf,horn:0.64,size:0.42,trim:gold,fang:1.05}], // Draxinusom
    [181,{skin:scarlet,eye:0xeb8749,horn:0.45,size:0.48,trim:steel,fang:1.43}], // Inforlem
    [182,{skin:red,eye:0xa4bb49,horn:0.38,size:0.47,trim:silver,fang:1.24}], // Inmanilem
    [183,{skin:wine,eye:0xb59348,horn:0.21,size:0.65,trim:brass,fang:0.7}], // Teregus
    [186,{skin:violet,eye:iris,horn:0.68,size:0.68,trim:steel,fang:1}], // Quaeven
    [187,{skin:red,eye:0xc2a439,horn:0.53,size:0.61,trim:brass,fang:1.61}], // Silamo
    [188,{skin:oxblood,eye:iris,horn:0.75,size:0.39,trim:gold,fang:0.89}], // Sarpling
    [189,{skin:oxblood,eye:0xba901d,horn:0.62,size:0.32,trim:brass,fang:1.51}], // Forbrak
    [190,{skin:wine,eye:0x68982b,horn:0.13,size:0.67,trim:wine,fang:0.75}], // Betra
    [211,{skin:oxblood,eye:0x32bf45,horn:0.1,size:0.33,trim:brass,fang:1.33}], // Lap-Lem
    [214,{skin:scarlet,eye:0x5db6ff,horn:0.98,size:0.39,trim:gold,fang:0.88}], // For-Lem
    [215,{skin:red,eye:amber,horn:0.88,size:0.46,trim:brass,fang:0.98}], // Ansikart
    [216,{skin:violet,eye:0x6b72a8,horn:1.03,size:0.56,trim:[0x210529,0x6c1961,0xaf579b],fang:0.75}], // Wis-Sur
    [217,{skin:russet,eye:0xde5022,horn:0.38,size:0.34,trim:brass,fang:1.1}], // Anmanivas
    [218,{skin:red,eye:0xffcabc,horn:0.72,size:0.35,trim:[0x310f0b,0x763419,0xe8964a],fang:1.54}], // Foranamo
    [219,{skin:violet,eye:amber,horn:0.91,size:0.48,trim:silver,fang:1.39}] // Aurvidlem
]);

// Face-on on both winged shapes. On 475 the facial plane turns toward
// the left shoulder while the skull stays centered on the neck.
export function crest(npc,m,u,y,back,small){
    const r=abs(u),x=u+(!back&&small?4.6:0),a=abs(x);
    if(y< -24||y>18||r>18)return -1;
    if(npc===211){
        // A miner's lamp projects out from the front of Lap-Lem's helmet.
        const lamp=hypot(u+9.1,y+13.2);
        if(!back&&lamp<5.4)return lamp>4.03?tone(brass,0.55-0.08*(y+13)):light(0xffffcb,-16*lamp);
        const dome=hypot(u,(y+6.3)*1.12);
        if(dome<16.55&&y< -2+0.036*u*u)return tone(gold,0.06+0.62*bell(u+6,9)*bell(y+15,8)
            +0.33*bell(y+4-0.034*u*u,1.3)+0.14*bell(u+0.23*y,1.39));
    }else{
        const horn=y+(small?7:8)+m.horn*(r-9)+0.028*(r-10)**2;
        const length=small?15.49:17.8;
        if(r>8.44&&r<length-0.64&&abs(horn)<max(0.63,(length-r)*m.size))
            return light(tone(m.hornColor??(npc===188?silver:gold),0.47-horn*0.121+0.12*sin(3*r)),rim(r-9.6));
    }
    if(hypot(u/15.4,(y+4)/17.6)>1&&!(y>0&&a<10.95-0.23*y&&y<17.4-0.051*x*x))return -1;
    const brow=y+8.1-0.026*r*r;
    if(npc===180||npc===186){
        const jewel=hypot(u,y+9.8);
        if(!back&&jewel<3.43)return jewel>2.05?tone(gold,0.61+0.12*(y+10)):
            light(npc===180?0x961b25:0xa4dbfb,164*bell(u+0.7,0.71)*bell(y+10.6,0.95));
        const band=y+8.3-0.08*r;
        if(abs(band)<1.78||!back&&r<10.8&&abs(y+6.74+0.69*r)<1.25)
            return tone(npc===180?gold:silver,0.53+0.31*cos(1.46*band)+0.14*sin(u*1.81));
    }
    const dome=tone(m.skin,0.16+0.61*bell(u+2.9,11.3)*bell(y+12,7.2)+0.14*bell(u+4.6,3.8)*bell(y+15,2.1));
    if(back)return light(dome,26*bell(r-7,2.41)*bell(y,9)+rim(r-3.11)*bell(y+1,9));
    const eye=y-0.33+(m.slant??(npc===214?0.08:0.37))*(a-6.98);
    const orbit=hypot((a-6.72)/(x<0&&small?3.26:4.21),eye/(npc===211||npc===214?3.25:2.53));
    if(npc===216){
        const lens=hypot(a-6.69,(y+0.25)*1.04);
        if(lens<5.81)return lens>4.44?tone(gold,0.63-0.07*y):
            tone([0x554920,0xacc3d8,0xfffdef],0.82-0.045*y+0.25*bell(x+0.62*y+5,1)-0.061*lens);
        if(abs(y+1.1)<0.94&&a<2)return 0xe0bb64;
    }
    if(orbit<1.28){
        if(orbit>0.84)return light(0x260612,-21*eye);
        if(abs(a-6.69)<0.68&&eye> -1.56)return 0x1d0a1a;
        return light(m.eye,14*eye+111*bell(a-7.75,0.74)*bell(eye+0.56,0.76));
    }
    if(y< -5.7)return light(dome,0.38*rim(brow));
    const smiling=m.smile||npc===214||npc===215||npc===189;
    const bite=y-(smiling?11.24:9.45)+(m.curve??(smiling?0.054:-0.022))*x*x;
    if(abs(a-5.1)<(3.86-bite)*0.34*m.fang&&bite>0&&bite<3.86)return light(0xffdeb0,-21*bite);
    if(a<6.7&&bite> -0.56&&bite<(m.opening??(smiling?2.56:1.21))){
        if((smiling||npc===180)&&cos(x*2.56)>-0.8)return light(0xe9cdaf,-29*bite);
        return 0x230712;
    }
    if(hypot(a-2.12,y-5.34+0.58*(a-2.12))<1.04)return 0x380711;
    const z=0.23+0.36*bell(x,2.23)+0.21*bell(eye+3.66,1.42)+0.32*bell(a-9,3.2)*bell(eye-4,2.18)
        +0.19*bell(y-6,1.79)*bell(a,7)+0.27*bell(y-14,1.59)*bell(x,5.15);
    return light(tone(m.skin,z),rim(eye+3.27)+rim(a-7.86+0.26*(y-6))*bell(y-9,4.92));
}

export function winged(source,npc,id,n,palette,m,headY){
    const mail=id===274,front=n>=16&&n<=22||headY!==undefined,back=n<=6||n===11||n===12;
    const x0=front?(mail?56.5:55):(n===12?60:56);
    const y0=headY??(front?(mail?(n===18?55.5:51.5):(n===17?57:53)):(n===12?57:n===11?49:41));
    return figure(source,id,n,palette,{
        dye(a,b,k){return k===15?118:k},
        profile(a,b,covered){
            if(covered<0.56||!front&&!back)return;
            const u=a-x0,v=b-y0;
            const c=front&&m.turn?crest(npc,m,u*m.turn.c-v*m.turn.s,u*m.turn.s+v*m.turn.c,false,false):
                crest(npc,m,u,v,back,false);
            if(c>=0)return c;
        },
        costume(a,b,mat,base,value,weight){
            const u=a-x0,v=b-y0;
            const wing=front?u>39&&v<1.18*(u-30)+20:back&&(u< -7||u>12&&v<0.96*u+9);
            const t=v+29,p=u-(front?49:-41)-(front?0.45:0.24)*t;
            const strut=min(abs(p+0.28*t),abs(p-0.15*t),abs(p-0.42*t));
            let c=base;
            if(mat===16){
                c=tone(m.skin,(30.8-value)/11.2+0.04*sin(a*0.88+b*0.54));
                if(wing)c=light(c,39*bell(strut,1.51)-19*bell(strut-2.2,1.08)+10*sin(0.48*p+0.073*t));
                else c=light(c,17*bell(value-22.2,1.03)-13*bell(value-27.1,1.22));
            }else if(mat===1||mat===31||mat===118||mat===148){
                const z=mat===1?(15-value)/11:mat===31?0.58:((mat===118?133:162)-value)/14;
                c=tone(m.trim,z);
                if(front)c=light(c,rim(v-36+0.026*(u-17)**2)+16*cos(0.87*u-0.42*v));
            }
            if(front&&mat!==0&&v>14&&v<44&&u> -2&&u<32){
                const chain=v-33+0.61*abs(u-15);
                if(npc===180||npc===182||npc===216){
                    if(abs(chain)<(npc===180?2.24:1.44))c=tone(m.trim,0.56-0.11*chain+0.19*sin(u*2.72));
                    const gem=hypot(u-15.1,v-33.5);
                    if(gem<3.3)c=gem>2.2?0xe3ad42:light(npc===180?0x903355:0x498987,54*(1.3-gem));
                }
            }
            return light(c,4.1*cos(a*1.66)*sin(b*1.7)-26*max(0,1.49-weight));
        }
    });
}

const tawny=[0x53240e,0xad6a3e,0xffce91],fair=[0x65291e,0xd58c67,0xffdfbc],deep=[0x2f120d,0x7c391b,0xdb8d4e];
const umber=[0x29140e,0x6c351e,0xb47643],ash=[0x281d1c,0x705541,0xb4967c];
const flax=[0x673407,0xce9229,0xffea95],black=[0x080911,0x221b21,0x5f4945];
const blue=[0x091545,0x254296,0x82a6e9],linen=[0x605243,0xc7b796,0xffedd5];
const people=new Map([
    [203,{skin:fair,hair:ash,width:1.13,height:1.02,trim:linen,strong:true,age:true}], // Cador
    [204,{skin:tawny,hair:flax,width:1.04,height:0.99,trim:[0x311408,0x81451b,0xdc922f],lip:0x98152a,smile:true}], // Mara
    [205,{skin:deep,hair:black,width:1.06,height:1.03,trim:steel,beard:true,short:true,strong:true}], // Zaksam
    [206,{skin:fair,hair:silver,width:1.09,height:1.06,trim:blue,age:true,brow:0.24}], // Eldroth
    [207,{skin:tawny,hair:umber,width:1.19,height:0.91,trim:steel,smile:true,jaw:0.84}], // Yongi
    [208,{skin:fair,hair:ash,width:0.95,height:1.09,trim:[0x1e2507,0x76731d,0xb6b54c],strong:true,brow:0.34,age:true}], // Blorn
    [209,{skin:fair,hair:[0x32100a,0x923710,0xed9151],width:1.07,height:1.02,trim:gold,beard:true,wave:1.62,age:true}], // Auston
    [210,{skin:tawny,hair:ash,width:1.06,height:1.06,trim:[0x451a46,0x9f397a,0xe596bf],age:true,lip:0x963f35}], // Liana
    [212,{skin:fair,hair:black,width:0.99,height:1.04,trim:umber,long:true,part:2,lip:0x9e3930}], // Yvella
    [213,{skin:fair,hair:flax,width:1.07,height:0.92,trim:linen,smile:true,iris:0x336f9b,long:true,wave:1.04}] // Catherine
]);
const hat=outline(-16,25,-13,16,-6,12, 0,11,10,12,14,19, 16,25,11,28,6,24, -3,22,-9,25,-16,25);
function portrait(npc,m,x,y,back){
    const r=abs(x),a=abs(x+8.2);
    const miner=npc===204;
    const brim=y-23.1-0.015*x*x;
    if(miner&&!back){
        const lamp=hypot(x+9.6,y-19.31);
        if(lamp<5.26)return lamp>3.88?tone(steel,0.65-0.1*(y-19)):light(0xfffee6,-15*lamp);
    }
    if((npc===203||npc===206||miner)&&(hat(x,y)||r<16.1&&abs(brim)<1.67)){
        const dye=miner?gold:npc===203?umber:ash;
        if(npc===206&&hypot(x-6.9,y-19.6)<1.75)return light(0xffc33b,-33*(y-19));
        return tone(dye,0.28+0.44*bell(x+5,8.16)*bell(y-16,6)+0.33*bell(brim,1)
            -0.27*bell(brim+2,1.31)+0.065*cos(0.57*x+0.21*y));
    }
    if(npc===207){
        const d=hypot(x,y-26);
        if(d<13.4&&(back||y<25+0.019*x*x))return tone(m.skin,0.17+0.58*bell(x+4,11)*bell(y-20,11)+0.24*bell(x+4,4)*bell(y-18,2.36));
        if(back)return d<14.01?hairColor(m,x,y,true):-1;
        return features(npc,m,x,y);
    }
    if(!back&&(npc===203||npc===206)){
        const lip=y-36.6+(npc===203?-0.061:0.041)*a*a;
        if(abs(lip)<1.67&&a<6.25-0.22*lip)return tone(m.hair,0.46-0.19*lip+0.16*cos(x*2.23));
    }
    if(npc===209&&!back&&abs(x+5.4)<9.95-0.44*(y-38)&&y>37.1&&y<48.1-0.06*(x+6)**2)
        return hairColor(m,x,y,false);
    if(npc===210||npc===204){
        const bun=hypot(x-(back?3.4:10.02),y-32.9);
        if(bun<6.5)return tone(m.hair,0.72-0.061*bun+0.16*cos(2.4*bun+0.61*x));
    }
    const c=human(npc,x,y,back,m);
    if(c>=0&&npc===210)return mix(c,0xc6a992,0.48*bell(x-7.9,2.76)*bell(y-23,5.3));
    return c;
}
function head(npc,m,u,v,back){
    const child=npc===213,scale=child?0.652:0.81;
    const x=u/scale,y=26+(v-27.63)/scale;
    const ink=portrait(npc,m,x,y,back);
    const neck=(child?39.8:back?41.7:43.8)-0.062*(u+0.19)**2;
    if(ink>=0){
        if(v<(child?36.1:37.6)||!back&&u<2&&v<(npc===209?46.5:m.beard?44:41.5)
            ||m.long&&(back||u>2.8)||v<neck&&abs(u)<5.8)return ink;
        return -1;
    }
    if(v>31&&v<neck&&abs(u-0.56)<(child?3.8:4.9))return tone(m.skin,0.18+0.25*bell(u-2.68,2.51));
    return -1;
}

function costume(npc,id,m,u,v,mat,c,value,back,turned,weight){
    c=outfit(npc,m,id,u,v,mat,c,value,back,turned,weight);
    const x=u+(back?0:2.8),r=abs(x),d=v-52+0.027*x*x;
    if(id===475){
        if(mat===16||mat===31){
            const inner=r-13.9-0.08*(v-55);
            const joint=bell(v-61,11)*rim(inner);
            const chest=bell(r-7.9,5.32)*bell(v-56.6,5.48);
            const waist=v-74+0.021*x*x;
            c=mix(c,tone(m.skin,(30.8-value)/10.76),0.38);
            c=light(c,joint+38*chest+rim(waist)*bell(x,12)+25*bell(r-15,4)*bell(v-52,5)
                -26*bell(x,1.33)*bell(v-58,10)+3*cos(x*2.1)*sin(v*1.33));
        }
        if(mat===1)c=light(tone(m.trim,(15-value)/11),rim(v-78+0.023*x*x)+rim(v-81+0.023*x*x));
        if(!turned&&abs(d)<(npc===190?6.68:2.13)&&r<17)c=light(tone(m.trim,0.46+0.26*cos(d*0.7)),rim(d+1));
        if(npc===186||npc===188)c=medallion(c,u,v,mat,back,turned);
        if(npc===218&&v<72&&r<17&&abs(v+u*0.87-59)<3.6)c=tone(umber,0.54+0.18*sin(u*0.82));
        return c;
    }
    if(mat===118&&(id===463||id===462)){
        const band=v-56.4+0.03*(r-16)**2;
        c=light(tone(steel,(133-value)/13.4),rim(band)+rim(band+4.11)+15*bell(r-14.86,2.74));
        if(npc===204&&v>60&&v<78&&r<13)c=tone(umber,(132-value)/13);
    }
    if(!turned&&r<17&&v>37&&v<65){
        if(abs(d+3.21)<3.86)c=light(tone(m.trim,0.53+0.2*cos(0.48*x)),rim(d));
        if(npc===206&&abs(d+3.6)<1.43&&cos(1.44*x)>0.17)c=tone(gold,0.87-0.18*(d+3.6));
        if(npc===209&&abs(d-3)<1.25)c=tone(gold,0.56+0.24*cos(2.3*x));
        if(npc===207&&abs(d+3)<4.6)c=light(c,23*cos(x*2.8+0.3*v)*sin(2.06*v));
    }
    return c;
}
export function terfinVesperArt(source,npc,n,palette,headY){
    const id=terfinVesper.get(npc),m=gargoyles.get(npc)??people.get(npc);
    if(id===473||id===274)return winged(source,npc,id,n,palette,m,headY);
    const art=civilianArt(id,n,{
        npc,townPose:true,walkShoulders:true,longHair:[452,454,463].includes(id),
        portrait:(u,v,back)=>{
            if(id!==475)return head(npc,m,u,v,back);
            const c=crest(npc,m,u/0.77,(v-27.8)/0.79,back,true);
            if(c>=0)return c;
            if(v>31&&v<45.4-0.044*u*u&&abs(u-0.81)<6.82)
                return tone(m.skin,0.15+0.28*bell(u-3,2.8)+0.19*bell(v-42,2));
            return -1;
        },
        dyeMap:(u,v,k,back)=>{
            if(id===475&&k>=9&&k<=15&&v<63)return 22;
            if(id===463&&v<60&&abs(u)<22&&((k>=157&&k<=162)||(k>=178&&k<=191)||(k===0&&abs(u)<15&&v>38)))return 128;
            return townDye(id,u,v,k,back);
        },
        dress:(...args)=>costume(npc,id,m,...args)
    });
    if(id===471){
        const previous=art.profile,{x,y,s,c,turned}=projection(id,n);
        art.profile=(a,b,covered)=>{
            const ink=previous(a,b,covered);
            if(ink>=0)return ink;
            if(n===1&&a>29&&b<29||n===29&&a>38&&b>52)return;
            const u=(a-x)*c-(b-y)*s,v=(a-x)*s+(b-y)*c+26;
            if(!turned&&v>=36.5+0.026*min(u*u,121))return;
            return ink;
        };
    }
    if(id===463&&(n===27||n===28)){
        const original=art.profile;
        art.profile=(a,b,w)=>n===27&&a<9.5&&b>20&&b<24||n===28&&a>=49&&b>76?-1:original(a,b,w);
    }
    return figure(source,id,n,palette,art);
}

