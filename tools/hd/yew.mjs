// SPDX-License-Identifier: GPL-2.0-or-later
// Yew, the Great Forest and the two lost travellers near Despise.
import {figure} from './figures.mjs';
import {caveArt} from './bee-cave.mjs';
import {light,mix,outline} from './portraits.mjs';
import {civilianArt} from './residents.mjs';
import {features} from './britain.mjs';
import {townDye,townCloth} from './townsfolk.mjs';
import {human,hairColor,outfit,fitCap} from './cove-minoc.mjs';
import {emp} from './forest-creatures.mjs';
import {gharl} from './giant-kin.mjs';

export const yew=new Map([
    [255,229],[241,228],[102,445],[108,454],[105,451],[106,265],[117,720],
    [112,265],[111,861],[114,448],[242,318],[245,318],[238,318],[104,460],
    [115,461],[116,265],[103,485],[109,318],[110,445],[6,479],[98,479],
    [100,479],[101,479]
]);

const {hypot,abs,sin,cos,exp,min,max}=Math;
const bell=(x,w)=>exp(-((x/w)**2));
const tone=([a,b,c],v)=>v<0.5?mix(a,b,v*2):mix(b,c,v*2-1);
const dark=[0x120e12,0x2d1c1a,0x75514a],auburn=[0x34110d,0x853311,0xd98543];
const tawny=[0x351710,0x7d4724,0xd59255],flax=[0x623513,0xd68d34,0xffe296];
const white=[0x382e31,0xbdb4ac,0xfffae7],silver=[0x272327,0x877d78,0xe2dfd4];
const blue=[0x091033,0x1c3c96,0x598fe7],plum=[0x300e23,0x82205c,0xd25aa8];
const red=[0x470b13,0xc21c24,0xff6142],gold=[0x6f360c,0xd39024,0xffed88];
const leather=[0x30150f,0x834623,0xcd8652],sage=[0x162417,0x436432,0x9cbb64];
const ash=[0x22191c,0x645452,0xbca897],bark=[0x24110f,0x63321a,0xb46f38];
const fair=[0x703427,0xcf8963,0xffe4c7],tan=[0x5a261a,0xb86538,0xffc589];
const umber=[0x39150e,0x964822,0xe3955c];
const portraits=new Map([
    [102,{skin:umber,hair:white,trim:blue,hood:blue,width:1,height:1.09,age:true,brow:0.29,beard:true}], // Nicodemus
    [108,{skin:fair,hair:tawny,trim:ash,width:0.94,height:1.03,part:-4,long:true,short:true,wave:1,smile:true,iris:0x428399,lip:0xb34938}], // Reyna
    [105,{skin:fair,hair:silver,trim:red,width:1.01,height:1.09,strong:true,age:true,curve:-0.036,brow:0.21}], // Sir Jeff
    [106,{skin:tan,hair:white,trim:plum,width:1.02,height:1.07,age:true,smile:true,strong:true}], // Tiery
    [117,{skin:fair,hair:silver,trim:ash,width:1.1,height:0.93,age:true,short:true,jaw:1.14,gaze:0.31,brow:0.21}], // Goth
    [112,{skin:umber,hair:dark,trim:red,width:0.96,height:1.07,strong:true,smile:true,part:-5,gaze:0.49}], // D'Rel
    [114,{skin:fair,hair:flax,trim:gold,hood:ash,width:0.95,height:1,smile:true,short:true,lip:0xc44448,iris:0x477791}], // Aimi
    [242,{skin:tan,hair:tawny,trim:gold,hood:bark,width:1.06,height:0.94,jaw:0.96,curve:-0.013}], // Taylor
    [245,{skin:tan,hair:dark,trim:leather,hood:leather,width:0.99,height:1.09,strong:true,gaze:0.68,brow:0.25}], // Kreg
    [238,{skin:fair,hair:tawny,trim:red,hood:bark,width:1,height:1.03,age:true,brow:0.18}], // Perrin
    [104,{skin:fair,hair:auburn,trim:sage,width:0.99,height:1.05,smile:true,wave:1.3,strong:true}], // Bradman
    [115,{skin:tan,hair:[0x180e0d,0x563221,0x925735],trim:silver,width:0.95,height:1.09,long:true,short:true,lip:0xc94d38}], // Penni
    [116,{skin:tan,hair:dark,trim:sage,width:1.09,height:1.01,beard:true,strong:true,brow:0.18}], // Ben
    [103,{skin:tan,hair:flax,trim:sage,width:1.05,height:1.04,smile:true}], // Thad
    [109,{skin:fair,hair:auburn,trim:ash,hood:tawny,width:1.08,height:0.97,jaw:1.22}], // Wayne
    [110,{skin:fair,hair:auburn,trim:bark,width:1.12,height:0.95,beard:true,age:true,brow:0.18}] // Garok
]);
const emps=new Map([
    [6,{fur:[0x42220e,0xad6817,0xffd146],ruff:0xf9c54c,nose:0xe4ac43,eye:0x55ec2d,brow:0x77461d,width:1.17}],
    [98,{fur:[0x37130d,0x923511,0xd67126],ruff:0xffce36,nose:0xc28d64,eye:0xb9cd4a,brow:0xd7b079,width:1.34}],
    [100,{fur:[0x3a1611,0xa3482e,0xe38450],ruff:0xbb6434,nose:0xedb395,eye:0x93b150,brow:0xefba99,width:1.51}],
    [101,{fur:[0x31272a,0xb2a7a2,0xfff6ed],ruff:0xfffbec,nose:0xe2ac96,eye:0xfa464a,brow:0xffead5,width:1.4}]
]);

const cowl=outline(-15,27, -14,13,-3,13, 5,9,13,15, 18,15,17,24,
    15,32,18,39, 16,45,6,47, 0,48,-5,47, 0,44,2,38,
    6,31,3,26, 0,19,-7,21, -13,21,-15,27);
const hoodBack=outline(-15,28, -15,14,-2,13, 9,10,14,20, 15,28,17,36,
    17,43,2,49, -6,46,-15,39, -17,34,-15,28);
const bangs=outline(-13,26, -12,18,-3,19, 2,18,4,26, -1,24,-2,22,
    -2,26,0,27, -4,26,-6,22, -7,25,-13,26);
const kerchief=outline(-14,25, -13,14,-5,14, 2,11,11,16, 17,21,13,31,
    7,30,4,26, -7,22,-14,25);
const tail=outline(12,25, 19,27,17,36, 16,43,19,45, 14,45,13,42, 10,45,8,47, 11,38,12,25);
const longBeard=outline(-12,38,-9,41,-5,39, -1,39,2,33, 7,41,-1,49, -6,53,-9,55,
    -8,53,-9,52, -11,55,-14,55, -12,49,-12,38);
const sideHair=outline(-12,26, -11,12,2,14, 14,15,14,29, 15,39,9,38, 6,35,4,29,
    1,25,1,20, -8,15,-12,26);

function head(npc,x,y,back){
    const m=portraits.get(npc),r=abs(x);
    if(npc===102&&!back&&longBeard(x,y+0.58*cos(1.86*x))){
        const curl=x+0.28*(y-41)+0.75*sin(y*0.6+x);
        return tone(white,0.42+0.29*bell(y-46,5)+0.11*sin(curl*2.8)+0.09*cos(curl*1.4)-0.21*bell(x+6,1.71));
    }
    if(m.hood){
        const rim=y-20-0.043*(x+6)**2;
        const tilt=back?0:max(0,min(1,(x+3)/12));
        if(npc===114&&!back&&bangs(x,y-0.7))return hairColor(m,x,y-1,back);
        if((back?hoodBack:cowl)(x+tilt*1.76,y-tilt*(npc===102?3.1:1.31))){
            const fold=back?y-39+0.043*x*x:x-9+0.34*(y-27);
            let t=0.28+0.49*bell(y-17.3-0.023*x*x,4.27)+0.26*bell(x-11,4.2)
                +0.16*bell(fold,1.3)-0.18*bell(fold+1.61,1.31)+0.054*sin(fold*1.11);
            if(!back)t-=0.27*bell(rim,1.18);
            if(npc===102&&abs(rim)<1.27&&!back)return tone(red,0.58-0.16*rim);
            return light(tone(m.hood,t),5*cos(2.11*x+y)*sin(1.32*y-x));
        }
        if(!back&&npc===102&&y<26.8&&y>18&&x>-12&&x<4)return tone(blue,0.21+0.14*cos(y*1.27));
        if(!back&&npc===242&&y<25.3&&y>18&&x>-11&&x<3)return hairColor(m,x,y,back);
        if(back)return -1;
        const c=features(npc,m,x,y);
        return c<0?c:light(c,-41*bell(y-24-0.027*(x+5)**2,3.2)-28*bell(x-2,3.48));
    }
    if(npc===106||npc===117){
        const dome=hypot(x,(y-26.4)*1.04);
        const sides=back?y>25-0.041*x*x:x>4.8+0.12*(y-26)+0.49*sin(y)&&y<33.8-0.052*(x-8)**2;
        if((npc===106&&sideHair(x,y)&&sides)||dome<13&&sides)return hairColor(m,x,y,back);
        if(dome<12.8&&(back||y<26.3)){
            const skin=tone(m.skin,0.18+0.62*bell(x+3,11)*bell(y-22,11)+0.16*bell(x+5,4)*bell(y-18.7,2.8));
            if(back||y<20)return skin;
            const f=features(npc,m,x,y);
            return f<0?skin:mix(skin,f,(y-20)/4.42);
        }
        const ear=hypot(((back?r:x)-(back?11:4))*1.54,y-32.48);
        if(ear<3.6)return tone(m.skin,0.2+0.42*bell(ear-2.52,0.74)+0.06*(33-y));
        if(back)return r<9&&y>29&&y<44?tone(m.skin,0.38):-1;
        return features(npc,m,x,y);
    }
    if(npc===116||npc===103){
        const v=y-0.11*x;
        if(kerchief(x,v)||tail(back?-x:x,y)){
            const fold=v-22-0.017*(x+3)**2;
            let dye=red;
            if(npc===116&&sin(fold*1.92)>-0.26)dye=white;
            if(npc===103&&cos(x*1.52)*sin(fold*1.48)>0.56)dye=gold;
            return tone(dye,0.41+0.28*bell(y-19,3.8)+0.11*cos(fold*2.17)+0.092*sin(x*1.1));
        }
        if(!back&&npc===103){
            const a=x+4.38;
            if(y>26.89&&y<32.2+0.59*cos(a)&&x>-13&&x<6){
                if(hypot(a/2.14,(y-30)*0.9)<1||hypot((x+11)/1.3,y-30)<0.92)return features(npc,m,x,y);
                return tone(dark,0.26+0.22*bell(y-27.5,0.61));
            }
        }
        if(npc===116&&!back&&y>35&&abs(y-36.6-0.096*(x+9)**2)<1.23&&x>-13&&x<-2)return tone(dark,0.43+0.14*cos(x*2.3));
    }
    if(npc===105||npc===115){
        const band=y-(back?26:23.1)+(back?0.021*x*x:-0.022*(x+5)**2);
        const r=hypot(x+5.67,y-23.2);
        if(npc===115&&!back&&r<2.46)return tone(blue,0.54+0.4*cos(r*2.82));
        if(abs(band)<2.24&&abs(x)<13.6){
            const stud=npc===105&&cos(x*1.31)>0.16&&abs(band)<1.57;
            return tone(stud?gold:npc===105?plum:silver,0.52+0.28*bell(band+1.14,0.72)-0.13*band);
        }
    }
    if(npc===112&&!back&&abs(hypot((x-4.62)*1.21,y-36.3)-2.32)<0.71)
        return tone(gold,0.58+0.3*cos(y*1.1));
    if(npc===108&&!back&&bangs(x,y))return hairColor(m,x,y,back);
    return human(npc,x,y,back,m);
}

function clothes(npc,id,u,v,mat,base,value,back,turned,weight){
    const m=portraits.get(npc),x=u+(back?0:2.6),r=abs(x);
    if(id===460||id===461||id===454||id===265||id===451)
        return outfit(npc,m,id,u,v,mat,base,value,back,turned,weight);
    let c=townCloth(id,u,v,mat,base,value,back,turned,weight);
    const fold=x+1.32*cos(v*0.12+0.36*x);
    const lightness=0.057*cos(fold*0.48)+0.023*sin(u*1.37+v*0.31);
    if(mat===102){
        const cloth=npc===102?blue:npc===110?ash:m.hood??dark;
        c=tone(cloth,(117-value)*0.119+lightness);
        if(!turned){
            const sleeve=abs(u-0.4)-14.2+0.13*(v-54);
            c=light(c,(17*bell(sleeve-1.75,1.42)-35*bell(sleeve,1.21))*bell(v-63,10.4));
            const seam=r-9.1+0.31*(v-52);
            c=light(c,-24*bell(seam,1.28)*bell(v-56,11)+19*bell(seam+1.65,1.14)*bell(v-56,11));
            if(v>39&&v<61&&r<15&&abs(seam)<1.51)c=tone(m.trim,0.58+lightness-0.19*seam);
            if(r<17&&abs(v-72+0.011*x*x)<1.43)c=tone(npc===102?gold:tawny,0.45+0.19*sin(x*2.52)+lightness);
        }
    }
    if(mat===118)c=light(mix(base,tone(silver,(133-value)/13),0.41),19*bell(value-121.8,0.75));
    if(mat===178&&v>95)c=mix(base,tone(m.skin,(189.8-value)/11.4),0.63);
    if(!turned&&v>36&&v<52-0.023*r*r&&r<17)c=tone(m.trim,0.35+0.27*bell(v-47,3.2)+lightness);
    if(!turned&&!back&&m.hood&&hypot(x,v-52)<1.94)c=tone(gold,0.61-0.17*x+0.14*(52-v));
    return c;
}

export function yewArt(src,npc,n,palette){
    const id=yew.get(npc);
    if(id===479)return emp(src,n,emps.get(npc));
    if(id===861)return gharl(src,n);
    if(npc===255||npc===241)return caveArt(npc,n,src);
    const art=civilianArt(id,n,{
        npc,townPose:true,walkShoulders:true,longHair:id===454,
        portrait:(x,y,back)=>head(npc,x,y,back),
        dyeMap:(u,v,k,back)=>{
            if(id===445&&k===0&&v>44&&v<91&&abs(u)<11)return 115;
            return townDye(id,u,v,k,back);
        },
        dress:(...args)=>clothes(npc,id,...args)
    });
    return figure(src,id,n,palette,fitCap(art,id,n));
}
