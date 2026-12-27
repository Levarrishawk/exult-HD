// SPDX-License-Identifier: GPL-2.0-or-later
// The two ghost bodies have only two or three palette transforms each.
// Retain their exact coverage and draw the residents inside that mask.
import {light,mix} from './portraits.mjs';
import {projection} from './residents.mjs';
import {human,hairColor} from './cove-minoc.mjs';
import {ghost} from './ghosts.mjs';
import {horance} from './horance.mjs';
import {noise,oval} from './husbandry.mjs';

// Bit 14 selects the second portrait in Actor::paint. Quenton (146)
// already has a full set of translucent frames in workers.mjs.
export const freedHorance=141|0x4000;
export const skara=new Map([[141,519],[140,317],[142,317],[143,299],
    [144,299],[145,299],[147,317],[247,317],[freedHorance,519]]);

const {abs,hypot,cos,sin,exp}=Math;
const bell=(x,w)=>exp(-((x/w)**2));
const tone=([a,b,c],t)=>t<0.5?mix(a,b,t*2):mix(b,c,2*t-1);
const pearl=[0x373047,0xb4afcb,0xf1ffff],slate=[0x101125,0x485071,0xa6bbde];
const dark=[0x0e0e22,0x292935,0x66718b],chestnut=[0x251422,0x6e3942,0xce9980];
const silver=[0x292337,0x90849c,0xf4eaf4],ruby=[0x420e2e,0xb9325b,0xff9a96];
const pale=[0x382739,0xc1a793,0xfff6e6],copper=[0x210f1a,0x865044,0xf6d399];
const bronze=[0x291921,0x9b7256,0xfee4a2],gilt=[0x522b28,0xc89c5f,0xffedbe];
const spirits=new Map([
    [140,{hair:dark,skin:copper,width:1.11,height:0.96,short:true,smile:true,part:4,
        cloth:[0x210f26,0x934553,0xe5888b],trim:gilt,light:0xd1e1ff}], // Markham
    [142,{hair:dark,skin:bronze,width:1.06,height:1.1,part:0,beard:true,strong:true,brow:0.16,
        cloth:[0x16131d,0x61473e,0xc1a080],trim:slate,light:0xc5e6ed}], // Trent
    [143,{hair:silver,skin:bronze,width:1.04,height:1.05,age:true,wave:1.05,brow:0.22,part:-2,
        cloth:[0x290f29,0x743667,0xc67696],trim:ruby,light:0xefcefa}], // Mordra
    [144,{hair:ruby,skin:pale,width:0.98,height:1.04,long:true,wave:1.09,lip:0xac2943,iris:0x4e78a2,
        cloth:[0x261325,0x963457,0xffadc4],trim:pearl,light:0xffe3fc}], // Rowena
    [145,{hair:dark,skin:bronze,width:0.94,height:1.05,long:true,short:true,lip:0xb23138,
        cloth:[0x231328,0x81243b,0xe45e70],trim:gilt,light:0xdabffd}], // Paulette
    [147,{hair:chestnut,skin:bronze,width:1.16,height:1.02,age:true,short:true,jaw:1.4,curve:-0.06,
        cloth:[0x2f1d28,0x805037,0xbb8d74],trim:gilt,light:0xd0d6f3}], // Forsythe
    [247,{hair:chestnut,skin:copper,width:1.07,height:1.04,wave:1.1,part:5,curve:-0.091,
        cloth:slate,trim:pearl,light:0xabcffb}] // Caine
]);
function face(npc,m,x,y,back){
    const r=abs(x);
    // The mayor's exposed temples and single central forelock.
    if(npc===147){
        const dome=hypot(x+0.5,(y-26.21)*1.07);
        const tuft=r<2.05-0.12*(y-14)&&y>11.63&&y<19.85-0.28*x*x;
        if(tuft||dome<13.69&&(back?y>22-0.036*x*x:x>6.32+0.073*(y-22)))return hairColor(m,x,y,back);
        if(dome<13.49&&(back||y<25.32+0.017*x*x)){
            const brow=tone(m.skin,0.24+0.62*oval(x+4,y-22,12.3,8.7)+0.17*oval(x+5,y-19,5.1,1.82));
            if(back||y<21.35)return brow;
            return mix(brow,human(npc,x,y,back,m),(y-21.35)/3.81);
        }
    }
    if(npc===145&&!back&&x<5.74&&x>-11.18&&y>20.4&&y<27.95+0.065*(x+5)**2+1.04*cos(1.33*x))
        return hairColor(m,x,y,back);
    if(npc===143){
        const curl=hypot((r-10.06)*0.88,y-29.91);
        if(curl<4.47+0.57*sin(2.42*y)&& (back||x>0||x< -11.65))
            return tone(silver,0.45+0.21*sin(1.91*curl)+0.18*cos(1.6*x+0.4*y));
    }
    if(npc===144&&y>23&&y<46+1.63*cos(x*1.73)&&r<13.1+0.86*sin(y*0.63)
        &&(back||x>3.61+1.22*cos(0.43*y)))return hairColor(m,x,y,back);
    if(npc===247&&!back){
        const lock=y-23.4+0.56*(x+4);
        if(abs(lock)<2.2&&x>-10.5&&x<5)return hairColor(m,x,y,back);
    }
    let ink=human(npc,x,y,back,m);
    if(ink<0||back)return ink;
    if(npc===142&&y<24&&y>19&&r<8&&y<23.67-0.096*(x+2)**2)return hairColor(m,x,y,back);
    if(npc===247){
        ink=mix(ink,0x54213b,0.8*oval(x+4.62,y-30.26,3.3,2.12));
        const mouth=hypot((x+8.2)/2.4,(y-38.61)/1.27);
        if(mouth<1)ink=light(0x2a0c21,38*bell(y-39.3,0.47));
    }
    if(npc===143||npc===147)ink=light(ink,-49*oval(x+4.8,y-31.9,3.41,0.67)
        +33*oval(x+3.46,y-33,3.3,1.06)-26*oval(x+5.2,y-24.41,4.12,0.42));
    return ink;
}

function spectral(ink,m,saturation){
    const l=((ink>>16)*3+(ink>>8&255)*5+(ink&255))/2295;
    return mix(mix(0x130f25,m.light,l*1.17),ink,saturation);
}

function clothing(npc,m,u,v,back,strength){
    const x=u+(back?0:2.6),r=abs(x),seam=v-(back?49:54)+0.029*x*x;
    const fold=x+1.4*sin(0.25*x+0.13*v)+0.49*cos(0.47*x-0.19*v);
    let t=0.29+0.13*cos(0.51*fold)+0.22*bell(x+5,8.2)+0.27*(strength-0.5);
    let c=tone(m.cloth,t);
    if(r<17&&v<70){
        const trim=npc===140?2.3:npc===147?5.2:npc===247?4.12:1.23;
        if(seam< -trim)c=tone(npc===142?slate:m.cloth,0.15+0.53*strength);
        if(abs(seam)<trim)c=tone(m.trim,0.61+0.24*cos(1.66*x)-0.05*seam);
        if(npc===142&&seam>0&&r<11.81+0.12*seam)
            c=light(tone(m.cloth,t-0.15),31*bell(seam-1.2,0.86)+22*bell(r-9.88,0.81));
        if(!back){
            if(npc===144&&hypot(x,seam-2.6)<2.32)c=tone(pearl,0.78-0.14*(seam-2.6));
            if(npc===143&&abs(seam+5)<1.44)c=tone(ruby,0.74-0.13*(seam+5));
            if(npc===145&&r<3.1&&seam>0)c=light(c,32*cos(seam*1.16+1.03*r));
            if(npc===247&&abs(x+0.31*(v-48))<2.62)c=tone(slate,0.53+0.27*cos(x));
        }
    }
    if(r<15&&abs(v-70+0.018*x*x)<2.82)c=tone(npc===147?gilt:dark,0.44+0.23*cos(v*0.88));
    return spectral(c,m,0.46);
}

export function skaraArt(source,npc,n){
    if(npc===141||npc===freedHorance)return horance(source,n,npc===freedHorance);
    const id=skara.get(npc),m=spirits.get(npc);
    const shade=ghost(source,n,id);
    // The women's frames follow the same crop changes as the living
    // shape 459. The men's poses use Quenton's shape 317 registration.
    const {x,y,s,c,turned}=projection(id===299?459:317,n);
    const back=turned||n<16;
    return (i,j)=>{
        const base=shade(i,j);
        if(base<0)return -1;
        const a=(i+0.5)/2-x,b=(j+0.5)/2-y;
        const u=a*c-b*s,v=a*s+b*c+26;
        if(abs(u)<16&&v<49){
            const ink=face(npc,m,u/0.81,26+(v-27.5)/0.81,back);
            if(ink>=0)return spectral(ink,m,npc===144?0.58:0.36);
        }
        const l=((base>>16)*3+(base>>8&255)*5+(base&255))/2295;
        const trail=bell(v-57,52),rim=bell(abs(u)-16,3.87);
        let color=mix(base,clothing(npc,m,u,v,back,l),trail*(0.86-0.44*rim));
        color=mix(color,m.light,0.13+0.19*rim+0.14*bell(v-107,21.7));
        const folds=bell(v-82,25)*bell(sin(0.37*u+1.1*sin(0.08*v)),0.32);
        return light(color,22*(noise(0.24*u,0.051*v)-0.5)+14*sin(u*0.29+v*0.08)+34*folds);
    };
}
