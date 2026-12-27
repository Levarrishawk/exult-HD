// SPDX-License-Identifier: GPL-2.0-or-later
// Individual Black Gate portraits for Cove and Minoc. Keep the actors who
// already have personal artwork in their original sets.
import {light,mix,outline,steel} from './portraits.mjs';
import {civilianArt,projection} from './residents.mjs';
import {townCloth,townDye} from './townsfolk.mjs';
import {features} from './britain.mjs';

export const coveMinoc=new Map([
    [74,445],[75,452],[76,462],[77,451],[78,454],[79,454],[80,457],
    [83,459],[96,457],[84,457],[85,455],[86,454],[88,455],[90,455],
    [93,455],[89,460],[82,265],[91,451],[92,957],[94,461],[95,462],
    [97,265],[99,475]
]);

const {abs,min,max,exp,hypot,sin,cos,tanh}=Math;
const bell=(x,w)=>exp(-((x/w)**2));
const tone=([a,b,c],v)=>v<0.5?mix(a,b,v*2):mix(b,c,v*2-1);
const seam=d=>24*bell(d+0.9,0.69)-33*bell(d,0.82);
const black=[0x0c0a10,0x22191c,0x605455],grey=[0x251c1c,0x72645f,0xbfb6a6];
const white=[0x392f36,0xa8a3a2,0xfffcf4],brown=[0x29120e,0x703519,0xc97a43];
const honey=[0x422214,0xb46e31,0xf8c674],flax=[0x5a3123,0xcc864d,0xffdfa5];
const fair=[0x672f23,0xc7825b,0xffdebd],tan=[0x4d2419,0xb56942,0xffc992];
const umber=[0x36140e,0x924722,0xe9965c],warm=[0x662812,0xc96927,0xffce87];
const gold=[0x56250a,0xd99424,0xffef98],wine=[0x2b0c23,0x7c1b62,0xda5aa0];
const scarlet=[0x390a1a,0xad1427,0xff584b],cobalt=[0x0b1232,0x2545a5,0x709cec];
const leaf=[0x122211,0x426832,0xa4bd5d],linen=[0x453436,0xc2b5a3,0xfffbea];
const iron=[0x141621,0x716e71,0xe8e6db],sienna=[0x2e1512,0x894224,0xd68c45];

// Width, height and expression belong to the portrait, independent of
// the costume. The four artisans sharing shape 455 have different profiles.
const portraits=new Map([
    [74,{hair:white,skin:warm,trim:wine,width:1,height:1.10,age:true,strong:true,brow:0.22,curve:-0.02}], // Rudyom
    [75,{hair:flax,skin:warm,trim:scarlet,width:0.97,height:1,part:3,long:true,short:true,iris:0x456c87,lip:0xb44030,gaze:0.44}], // Nastassia
    [76,{hair:brown,skin:tan,trim:cobalt,width:0.94,height:1.03,brow:0.14,gaze:-0.58}], // Rayburt
    [77,{hair:grey,skin:fair,trim:scarlet,width:1.02,height:1.02,age:true,strong:true,jaw:0.94}], // Lord Heather
    [78,{hair:black,skin:umber,trim:scarlet,width:1,height:1.03,part:-4,long:true,wave:1.4,lip:0xdb4044}], // Pamela
    [79,{hair:black,skin:warm,trim:black,width:1.05,height:1.01,part:-3,long:true,age:true,wave:0.6,lip:0xc8232c,curve:0.05}], // Zinaida
    [80,{hair:grey,skin:umber,trim:scarlet,width:1.04,height:1.03,age:true,long:true,wave:0.42,smile:true}], // De Maria
    [83,{hair:black,skin:tan,trim:linen,width:1.09,height:1,part:-2,long:true,wave:1.31,lip:0xd32a41,smile:true,short:true}], // Margareta
    [96,{hair:black,skin:tan,trim:sienna,width:1.06,height:1.07,strong:true,brow:-0.14,curve:-0.06}], // Jergi
    [84,{hair:black,skin:tan,trim:leaf,width:0.94,height:1.06,part:1,wave:0.55,brow:0.18}], // Sasha
    [85,{hair:[0x320e0b,0x962d13,0xf28931],skin:fair,trim:cobalt,width:0.96,height:1.08,iris:0x415e81,gaze:-0.55,strong:true}], // Gladstone
    [86,{hair:honey,skin:fair,trim:linen,width:1.12,height:0.96,long:true,wave:0.95,part:-5,short:true,lip:0xb01c32,smile:true,jaw:0.84}], // Xanthia
    [88,{hair:black,skin:fair,trim:sienna,width:1.03,height:1.03,part:-1,smile:true,gaze:0.55}], // Seara
    [90,{hair:[0x180e10,0x4c2921,0x875640],skin:tan,trim:cobalt,width:1,height:1.03,smile:true,age:true,strong:true}], // Owen
    [93,{hair:black,skin:tan,trim:linen,width:0.94,height:1.02,part:-6,smile:true,curve:0.11,gaze:-0.62}], // William
    [89,{hair:[0x24100f,0x5d351d,0xa57544],skin:umber,trim:black,width:1.04,height:1.05,beard:true,age:true}], // Karl
    [82,{hair:grey,skin:tan,trim:leaf,width:1.07,height:1.05,age:true,wave:1,brow:0.19}], // Gregor
    [91,{hair:honey,skin:tan,trim:gold,width:1.11,height:0.96,age:true,jaw:1.21,brow:0.25,curve:-0.06}], // Burnside
    [92,{hair:honey,skin:tan,trim:leaf,width:1,height:1.09,strong:true,age:true,curve:0.06}], // Rutherford
    [94,{hair:[0x251011,0x63321a,0xa36539],skin:fair,trim:leaf,width:0.99,height:0.99,short:true,iris:0x264e8a,smile:true,long:true}], // Karenna
    [95,{hair:black,skin:tan,trim:iron,width:1.07,height:1.02,jaw:0.84,smile:true}], // Jakher
    [97,{hair:[0x2a1c1c,0x624535,0x99735b],skin:tan,trim:leaf,width:1.10,height:0.98,smile:true,part:-6,age:true,jaw:0.96}] // Mikos
]);

// Rudyom has a white forelock, a bare crown above the temples and a
// narrow, swept beard. Leave skin visible between lip and beard.
const taper=outline(-11.6,38.7, -8.2,41,-5.2,40.1, -1,38.8,2.4,32.6,
    3.6,35,6.4,34.9, 6.6,40,-0.7,44.6, -3.9,48.1,-10.5,50,
    -10,48.7,-10.5,47, -11.4,48.8,-13.4,49, -11.1,44.2,-11.6,38.7);
const whiteLocks=outline(-12,26, -12,20,-7,17, 0,12,6,16, 15,17,14,29,
    13,37,17,40, 13,40,11,37, 14,43,11,45, 10,41,8,40, 9,45,3,47,
    5,42,2,38, 6,33,4,28, 1,25,0,21, -4,19,-5,20, -11,20,-12,26);
const nape=outline(-12,27, -13,15,-4,14, 4,11,11,18, 16,24,12,36,
    10,39,8,37, 6,41,3,40, 4,39,3,38, -2,42,-6,39, -12,38,-12,27);
const sweep=outline(-12,28, -15,18,-6,15, -2,12,3,14, 9,13,13,22, 15,30,11,37,
    9,39,6,36, 7,30,4,31, 2,31,2,33, 0,30,-0.5,26, -2,22,-5,22, -10,22,-12,28);
const waterfall=outline(4,22, 14,21,14,31, 14,37,16.7,43, 15,44,12,41, 15,47,9,50,
    9,47,7,45, 6,50,0,50, 3,46,3,43, 7,37,5,31, 3,26,4,22);
const mane=outline(-13,23, -6,15,11,20, 14,26,14,35, 14,39,15,45,
    14,46,11,44, 12,49,7,50, 9,48,6,46, 3,51,-3,51, -1,50,-2,48,
    -6,51,-11,49, -10,47,-10,44, -12,48,-16,47, -12,38,-13,23);
const fringe=outline(-12.6,27, -15,22,-11,19, -6,12,5,16, 1,22,-4,23,
    -2,23,-1,22, -3,25,-8,24, -11,24,-12.6,27);
const plume=outline(-15,24, -18,17,-6,14, -11,17,-11,20, -12,19,-15,24);
const cap=outline(-14,27, -16,19,-8,16, -1,11,8,15, 16,16,15,24, 14,28,11,31,
    7,25,2,24, -7,21,-14,27);
const scarf=outline(-13,26, -14,18,-7,16, -4,13,5,14, 12,16,13,22, 14,29,11,31,
    7,27,2,25, -7,22,-13,26);
const coif=outline(-13,28, -16,17,-5,14, 8,10,13,21, 15,27,14,34, 14,39,17,45,
    11,49,2,47, -1,44,1,39, 4,33,2,28, 0,22,-6,23, -11,23,-13,28);

function clothHat(npc,x,y,back){
    if(npc===76)return steel(x,y,back);
    if(npc===95){
        // The light and shadow alternate on staggered rows of mail.
        const rim=y-22.5-0.068*(x+5)**2;
        if(coif(x,y)||back&&abs(x)<13.5&&y>=18&&y<47-0.019*x*x){
            const loop=cos(2.03*x+1.42*sin(1.2*y))*sin(2.4*y);
            return tone(iron,0.29+0.47*bell(y-18-0.035*x*x,5.7)+0.2*loop
                +0.14*bell(x-11,3.1)-0.25*bell(rim,0.86)*Number(!back));
        }
    }
    if(npc===83||npc===96){
        const wrap=y-23.6-0.023*(x+6)**2;
        const knot=hypot(x-11,y-27);
        if(knot<3.2)return light(0xb72332,45*cos(knot*1.4));
        if(scarf(x,y))return tone(scarlet,0.54+0.28*bell(y-17.6,3.2)
            +0.12*sin(1.52*wrap+0.6*cos(x*0.59))-0.25*bell(wrap,1.51));
    }
    if(npc===77||npc===85||npc===89||npc===94){
        const u=(npc===77?-x:x)*(npc===77&&back?1.19:1),v=y+(npc===77&&!back?0.16:0.055)*u-(npc===77&&back?0.92:0);
        if(npc===94&&plume(u,v))return light(0xa9232b,30*sin(1.69*v-0.42*u));
        if(cap(u,v)){
            const colors=npc===77?leaf:npc===85?cobalt:npc===94?honey:black;
            const rim=v-22.4-0.028*(u+5)**2;
            let t=0.27+0.57*bell(v-16.9+0.083*u,3.3)+0.15*bell(rim,1)
                -0.21*bell(rim+1.56,0.87)+0.05*sin(0.88*u+0.6*v);
            if(npc===85&&x<-1&&!back&&y>22.1+0.21*(x+8)+0.066*(x+6)**2&&y<26)
                return tone(brown,0.55+0.3*cos(1.18*x+0.93*y));
            return tone(colors,t);
        }
    }
    return -1;
}

export function hairColor(m,x,y,back){
    const dx=x-(back?-1:1)*(m.part??0);
    const flow=dx-3.4*tanh(dx*0.46)*sin((y-17)*0.15)+0.73*sin(0.5*y+0.21*x);
    const wave=m.wave??0;
    const strand=flow+wave*sin(0.91*y+0.53*x);
    const lightBand=bell(y-19-0.031*x*x+0.75*cos(flow),4.8)*bell(x+2,13);
    const highlight=bell(back?x:x-10,back?13:4.7)*bell(y-34,10);
    const grain=0.089*cos(strand*1.86)+0.073*sin(strand*2.96+0.41*y)+0.065*cos(1.07*flow+y*0.37);
    return tone(m.hair,0.16+0.66*lightBand+0.43*highlight+grain
        +0.066*wave*sin(y*1.32-x)-0.27*bell(dx,1.1)*bell(y-17,3.88));
}

function ornaments(npc,x,y,back){
    if(npc===75){
        // A pair of small red blossoms nestled in the swept hair.
        for(const [i,j] of [[10,32],[11.4,36.9]]){
            const u=x-i,v=y-j,d=hypot(u,v);
            if(d<0.85)return 0xe8a63b;
            if(d<2.76+0.51*cos(5*Math.atan2(v,u)))return tone(scarlet,0.39+0.33*bell(d-1.86,0.63)-0.1*v);
        }
    }
    if(npc===78){
        const d=back?y-28+0.021*x*x:y-25.2-0.024*(x+5)**2;
        if(abs(d)<1.16&&abs(x)<12.36)return light(0xc21d3d,-43*d+22*cos(x*0.51));
    }
    if(!back&&(npc===79||npc===83||npc===96)){
        const loop=hypot(x-4.3,(y-36)*0.81);
        if(abs(loop-(npc===83?2.11:1.51))<0.66)return light(0xf4be4d,35*(36-y));
    }
    if(npc===88&&y<20.6&&y>14.4+0.034*(x+1)**2&&x>-12&&x<10)
        return tone(linen,0.69+0.19*cos(y*1.1+x*0.16)-0.23*bell(y-20,1.2));
    return -1;
}

function face(npc,m,x,y){
    if(npc===74&&taper(x,y)){
        const curl=x+7+0.39*(y-42)+0.54*sin(0.73*y+0.66*x);
        return tone(white,0.32+0.36*bell(y-43,4.78)+0.098*sin(curl*2.76)+0.087*cos(curl*1.4)
            -0.18*bell(x+4,1.78));
    }
    if(npc===74&&y>31&&y<37&&x>2.6&&x<5.8)return tone(warm,0.38+0.18*sin(x*2.1)-0.05*(y-33));
    if(npc===92){
        // The patch covers his right eye in the original dialogue art.
        const strap=y-30.6+0.42*(x+10.8);
        if(hypot((x+10.6)*1.01,y-30.6)<3.23)return light(0x21171b,16*bell(y-29,1.13));
        if(abs(strap)<0.73&&x>-11&&x<5)return light(0x281716,13*cos(x*0.56));
    }
    if(npc===77||npc===96||npc===82||npc===80||npc===90||npc===74){
        const a=x/m.width,b=30+(y-30)/m.height;
        const u=abs(a+8.23),up=npc===82;
        const d=b-36.52-(up?-0.041:npc===96?0.12:0.053)*u*u;
        const size=npc===96?1.69:up?1.28:npc===77?1.39:1.01;
        if(abs(d)<size+0.14*sin(2.83*a)&&u<(up?6.13:5.3)-0.31*d){
            const hair=up||npc===80?white:npc===74?grey:npc===77?black:m.hair;
            return tone(hair,0.5-0.19*d+0.12*cos(2.41*a-0.8*d));
        }
    }
    let c=features(npc,m,x,y);
    if(c<0)return c;
    if(npc===75||npc===86||npc===83)
        c=mix(c,0xd65441,0.34*bell(x+2.6,3.05)*bell(y-33.84,1.39));
    if(npc===74)c=light(c,-58*bell(y-28+0.19*(x+5),0.89)*bell(x+6,7));
    if(npc===83)c=mix(c,0x782e6c,0.62*bell(y-29.1,0.84)*bell(x+4,3.3));
    if(npc===91)c=light(c,-40*bell(y-28.5+0.28*(x+4),0.95)*bell(x+4,4));
    return c;
}

export function human(npc,x,y,back,m=portraits.get(npc)){
    const add=ornaments(npc,x,y,back);
    if(add>=0)return add;
    const hat=clothHat(npc,x,y,back);
    if(hat>=0)return hat;
    const wave=m.wave??0;
    const u=x+0.4*wave*sin(y*0.94+x*0.26);
    const v=y+0.61*wave*cos(x*0.89);
    const r=abs(x),long=m.long||npc===74;
    const length=long&&(back?mane:waterfall)(u,v+(npc===80||npc===74?5:0));
    if(npc===74||npc===90||npc===91||npc===92){
        const dome=hypot(x+0.48,(y-26.5)*1.02);
        const temple=npc===74?5.9:npc===92?3.6:4.5;
        const tuft=npc===74?y<17.65-0.077*(x+4)**2+0.42*sin(x*2.91):npc===91?y<16.1-0.026*x*x:false;
        const sides=back?y>23-0.055*x*x:x>temple+0.18*(y-23)+0.49*cos(1.12*y)||x<-10.5&&y<26;
        if(length||(npc===74&&whiteLocks(x,y)&&sides)||dome<12.95&&(tuft||sides))
            return hairColor(m,x,y,back);
        if(dome<12.77&&(back||y<25.5+0.013*x*x)){
            const skin=tone(m.skin,0.2+0.61*bell(x+4,12)*bell(y-22,10)+0.21*bell(x+5,4)*bell(y-19,2.5));
            if(back||y<20)return skin;
            const base=face(npc,m,x,y);
            return base<0?skin:mix(skin,base,(y-20)/4.36);
        }
    }else{
        const high=npc===97||npc===80?1.91*bell(y-24,4):0;
        const bangs=!back&&(npc===75||npc===84||npc===88||npc===93)&&fringe(u,v-(npc===75?1.12:0));
        if(length||bangs||(back?nape(u,v):sweep(u,v+high))){
            let c=hairColor(m,x,y,back);
            if(npc===79||npc===97||npc===88)c=mix(c,0xbeb4aa,0.53*bell(r-8.6,2.64)*bell(y-23.2,5.3));
            if(npc===75&&bangs)c=tone(flax,0.56+0.21*bell(y-20+0.41*x,3.06)
                +0.078*cos(2.39*y+0.98*x)-0.28*bell(y-25,1.12));
            return c;
        }
    }
    if(back||x>0){
        const ear=hypot((back?r-10.9:x-4.35)*1.29,y-32.6);
        if(ear<2.91)return tone(m.skin,0.23+0.39*bell(ear-2.1,0.76)-0.07*(y-32.8));
    }
    if(back)return y>29&&y<43.5-0.032*x*x&&r<9.6?tone(m.skin,0.19+0.18*bell(y-40,1.9)):-1;
    return face(npc,m,x,y);
}

// Fodus has the deep eye sockets, amber ridges and ivory fangs of the
// wingless mine workers. The far ridge is foreshortened in profile.
const red=[0x390918,0xad1423,0xff5b37];
const muzzle=outline(-13,25, -11,14,-1,14, 8,14,12,22, 15,30,10,36,
    9,41,6,43, -1,46,-8,43, -14,41,-13,37, -16,34,-13,31, -15,28,-13,25);
function fodus(x,y,back){
    const r=abs(x),d=y-26;
    const horn=d+7+0.64*(r-8);
    if(r>5&&r<14&&abs(horn)<0.38*(15-r))
        return tone(gold,0.53-0.15*horn+0.13*sin(2.63*r));
    if(!muzzle(back?abs(x)-0.2:x,y))return -1;
    let c=tone(red,0.21+0.56*bell(y-21,6)*bell(x+3,13)+0.24*bell(y-34,3.46));
    if(back)return light(c,27*bell(r-7.4,1.6)*bell(y-27,9)-28*bell(r,1.91));
    const eye=min(hypot((x+4.15)*0.87,y-29.16),hypot((x+11.8)*1.35,y-28.96));
    const ridge=y-25.25+0.39*(x+4.6);
    if(eye<1.78)return light(0xd19a67,62*(0.82-eye)-16*(y-29));
    if(eye<3.75)return light(0x220619,14*eye-8*(y-29));
    if(abs(ridge)<1.64&&x>-8&&x<3)return tone(gold,0.46-0.17*ridge);
    const plane=y-33.76+0.57*(x+3.1);
    const hinge=x-0.67*(y-37)+3.56;
    c=light(c,51*bell(plane,1.24)*bell(x,5.42)-48*bell(plane-2.54,2.07)*bell(x-1,5)
        -61*bell(hinge,1.33)*bell(y-38,4.44)+36*bell(x+7,4.4)*bell(y-41.52,1.19)
        -45*bell(x+8.2,1.2)*bell(y-23.6,4));
    if(abs(y-35.3)<0.6&&abs(x+8.5)<4.23)return 0xe28c67;
    if(y>35.8&&y<40.6&&abs(x+8.4)<4.4){
        if(abs(abs(x+8.4)-3.06)<0.33*(40.6-y))return light(0xebceab,24*(37-y));
        if(y<37&&cos(x*3.3)>0.16)return 0xd1a480;
        return 0x290b17;
    }
    return light(c,47*bell(x+8.9,1.26)*bell(y-31,3.6)-70*bell(x+10.6,1.94)*bell(y-34.1,0.83)
        +45*bell(y-33+0.35*x,1.14)*bell(x-1,5.4)-31*bell(y-40.9,1.17));
}

export function outfit(npc,m,id,u,v,mat,base,value,back,turned,weight){
    const x=u+(back?0:2.8),r=abs(x);
    const hem=v-51+0.028*x*x;
    const fold=x+1.34*sin(0.11*v+x*0.34);
    const lightness=0.076*cos(0.57*fold)+0.035*sin(1.39*u+0.16*v);
    if(id===475){
        if(mat===16){
            const shoulder=bell(r-15,5.85)*bell(v-52,7.63);
            const ribs=bell(x,9.4)*bell(v-57,8.5);
            const joint=r-13.27-0.053*(v-54);
            const chest=v-57.6+0.024*x*x;
            const knee=v-106+0.024*x*x;
            const shade=0.18*bell(joint,1.45)*bell(v-58,11)+0.22*bell(hem+5.3,3.43)*bell(x,13);
            const relief=0.1*bell(knee,2.4)-0.1*bell(knee-3,1.94);
            let t=0.012+0.79*(30-value)/10.6+0.21*shoulder-shade+relief
                -0.17*bell(r,1.21)*ribs+0.064*sin(u*0.55+v*0.17);
            if(!turned&&r<13){
                t+=0.11*bell(chest+3,3.7)-0.21*bell(chest,1.27);
                t-=0.19*bell(v-75+0.02*x*x,1.43);
            }
            return tone(red,t);
        }
        if(mat===31)return tone(red,0.53+lightness);
        if(mat===1){
            const belt=v-79+0.012*x*x;
            return light(tone(sienna,(15-value)/8+lightness),seam(belt)+seam(belt-3.24));
        }
        return base;
    }
    let c=townCloth(id,u,v,mat,base,value,back,turned,weight);
    if(mat===178&&v>57&&v<97)c=mix(c,tone(m.skin,(190-value)/11),0.59);
    if(npc===75&&mat===178&&v<85&&v>66&&u>10)
        c=light(tone(linen,0.5+lightness),seam(v-82));
    if(id===460||id===461){
        if(mat===74)return mix(base,0x221611,0.69);
        if(mat===59){
            const edge=v-73+0.012*x*x,arm=r-14.1-0.07*(v-46);
            c=tone(leaf,0.16+0.76*(73-value)/7.8+lightness);
            c=light(c,seam(arm)*bell(v-59,11)+seam(v-97)*bell(x,14));
            if(!turned&&r<14&&abs(edge)<2.44)c=light(0x653c20,seam(edge-1.55)+15*sin(x));
        }
        if(mat===16&&v<63)c=tone(brown,(30-value)/8.2);
        if(mat===178&&v<68&&abs(u)<24){
            c=tone(sienna,0.09+0.72*(190-value)/10+lightness);
            c=light(c,seam(v-60+0.023*x*x)+seam(hem+1.63));
        }
        if(mat===178&&v>=68){
            c=mix(base,tone(m.skin,(190-value)/12),0.59);
            c=light(c,15*bell(v-81,4.64)-21*bell(v-92,1.1));
        }
        if(mat===118)c=mix(0x19151a,0x654b3b,(134-value)/7);
    }
    if(id===462&&mat===118){
        c=mix(base,tone(iron,(132-value)/12),0.38);
        if(npc===95)c=light(c,19*sin(v*2.16)*cos(2.1*u+1.35*sin(1.08*v)));
    }
    if(id===445){
        if(mat===102)c=tone([0x221320,0x573044,0x9b5b68],0.12+0.72*(118-value)/9.7+lightness);
        if(mat===178&&v>100)c=mix(c,0x5c301f,0.62);
        if(!turned&&mat===102&&r<16&&v>43&&v<105){
            const stole=r-8.6+0.22*(v-50);
            if(abs(stole)<2.86&&v<73)c=tone(wine,0.51-0.1*stole+lightness);
            if(abs(v-73)<1.84)c=light(0x895027,seam(v-74)+12*cos(u*2.7));
        }
    }
    // Collar dyes follow the portraits, leaving the original clothing
    // families visible at a distance. The three men have distinct
    // borders on their shared short jacket.
    if(!turned&&v>35&&r<18){
        const edge=hem-(id===265?4:0)+(npc===75?1.65:0);
        if(edge<0&&(mat!==178||v<49||id===265)){
            const trim=(npc===80||npc===84||npc===82||npc===97)&&edge<-4?linen:m.trim;
            c=tone(trim,0.46+0.19*bell(edge+3,2.53)+0.08*sin(u*1.23+0.42*v)
                -0.28*bell(v-41,4.1)-0.15*bell(edge,0.78));
            if(npc===77&&edge<-3.61)c=tone(wine,0.66+lightness);
        }
        if(!back&&v<68&&edge>0&&r<12&&(mat!==178||id===459||id===457)){
            const insert=r+0.42*edge;
            if((id===457||npc===90||npc===85||npc===77||npc===88||npc===92)&&insert<7.2){
                c=light(tone(m.trim,0.69-0.037*insert+lightness),seam(insert-7.1));
                if(id===457&&r<0.82)c=light(c,-28);
            }
            if(npc===83&&abs(edge-3+0.033*x*x)<1.45)c=tone(abs(x)<2?scarlet:abs(x)<6?leaf:cobalt,0.66+0.18*cos(x*1.94));
            if((npc===75||npc===80||npc===85||npc===91||npc===97)&&hypot(x,edge-1.1)<1.84)
                c=light(0xe4ab43,43*(1.28-edge)-11*x);
        }
    }
    return c;
}

export function coveMinocArt(npc,n){
    const id=coveMinoc.get(npc);
    const art=civilianArt(id,n,{
        npc,townPose:true,walkShoulders:true,longHair:[452,454,459].includes(id),
        portrait:npc===99?fodus:(x,y,back)=>human(npc,x,y,back),
        dyeMap:(u,v,k,back)=>{
            if(id===445&&k===0&&v>44&&v<91&&abs(u)<11)return 115;
            if(id===475&&k>=9&&k<=15&&v<63)return 22;
            return townDye(id,u,v,k,back);
        },
        dress:(...args)=>outfit(npc,portraits.get(npc),id,...args)
    });
    return fitCap(art,id,n);
}

export function fitCap(art,id,n){
    if(id===460||id===461){
        // Remove the old plume and brim outside the shorter cap, leaving
        // the hand that rises above the hat in the high reach.
        const {x,y,c,s,turned}=projection(id,n),profile=art.profile;
        art.profile=(a,b,covered)=>{
            const ink=profile(a,b,covered);
            if(ink!==undefined||turned)return ink;
            const u=(a-x)*c-(b-y)*s,v=(a-x)*s+(b-y)*c+26;
            if(v<41&&u>17.8&&u<23&&n!==9)return -1;
            if(u<-17.8&&v<39&&u>-30.5&&n>=16)return -1;
        };
    }
    return art;
}
