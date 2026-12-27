// SPDX-License-Identifier: GPL-2.0-or-later
// The market, waterfront and remaining castle residents in The Black Gate.
import {light,mix} from './portraits.mjs';
import {civilianArt,projection} from './residents.mjs';
import {features} from './britain.mjs';
import {hairColor,human} from './cove-minoc.mjs';
import {townDye,townCloth} from './townsfolk.mjs';
import {figure} from './figures.mjs';
import {clamp,noise,oval} from './husbandry.mjs';
import {youngResident} from './nursery.mjs';

export const capital=new Map([[45,265],[49,462],[50,265],[51,452],[54,472],[55,455],[56,452],
    [57,455],[59,455],[62,449],[69,319],[31,864],[32,864],[33,864]]);
const {abs,cos,sin,exp,hypot,max}=Math;
const bell=(x,w)=>exp(-((x/w)**2));
const tone=([lo,mid,hi],t)=>t<0.5?mix(lo,mid,t*2):mix(mid,hi,t*2-1);
const walnut=[0x271310,0x65321e,0xbf8351],ginger=[0x43190d,0xa84516,0xffbf64];
const pitch=[0x0e0c16,0x272130,0x655662],grey=[0x31252a,0x887473,0xebddca];
const gold=[0x442009,0xb77623,0xffe07e],honey=[0x42220e,0x936121,0xf5cc68];
const pale=[0x4b231b,0xc48058,0xffdeaf],ruddy=[0x411912,0xb85a32,0xffc384];
const tan=[0x321210,0x96512d,0xf3b276],brown=[0x220f14,0x71341f,0xd48855];
const cobalt=[0x131438,0x293882,0x9caff8],plum=[0x2e0d27,0x992362,0xffa3e2];
const linen=[0x483639,0xb8aa9c,0xffefcd],red=[0x49101b,0xb32132,0xff7460];
const bark=[0x211418,0x64402b,0xb08b55],green=[0x16231b,0x435132,0xb0ac6d];
const models=new Map([
    [45,{hair:ginger,skin:ruddy,trim:green,width:1.11,height:1.03,age:true,brow:0.34,jaw:1.3,curve:-0.095,wave:0.74}], // Figg
    [49,{hair:pitch,skin:tan,trim:red,width:0.96,height:1.11,beard:true,strong:true,brow:0.29,curve:-0.045}], // Denby
    [50,{hair:grey,skin:tan,trim:plum,width:1.03,height:1.07,smile:true,age:true,strong:true,curve:0.13}], // Fred
    [51,{hair:honey,skin:pale,trim:cobalt,width:1.05,height:1.02,age:true,smile:true,part:4,lip:0xb44d42}], // Kelly
    [55,{hair:pitch,skin:brown,trim:linen,width:1.11,height:1.01,short:true,smile:true,curve:0.13}], // Grayson
    [56,{hair:gold,skin:pale,trim:gold,width:0.96,height:1.02,short:true,smile:true,iris:0x3c6c98,wave:1.12,part:-3}], // Diane
    [57,{hair:walnut,skin:tan,trim:plum,width:1.08,height:1.07,age:true,strong:true,jaw:1.05,brow:0.24,curve:-0.05}], // Clint
    [59,{hair:[0x2b1b19,0x724837,0xc39978],skin:pale,trim:plum,width:0.93,height:1.04,short:true,gaze:0.42,brow:0.19,part:4}], // Sean
    [62,{hair:[0x1d1014,0x4c342d,0xb09880],skin:tan,trim:bark,width:1.01,height:1.06,age:true,beard:true,smile:true,wave:0.98}], // Snaz
    [69,{hair:[0x120f14,0x38241d,0x88523e],skin:tan,trim:linen,width:0.98,height:1.05,brow:-0.19,curve:-0.11,gaze:0.59,wave:0.58}] // Weston
]);

function headwear(npc,x,y,back){
    const r=abs(x);
    if(hypot(x,y-26)>16.33)return -1;
    if(npc===49){
        // A checked head wrap with folded ends at the nape.
        const a=x+0.24*(y-20),b=y-19+0.12*x+0.012*x*x;
        if(hypot(a/15.1,(b-1)*0.165)<1.02||hypot((x-1.9)/14,(y-18.8)/8.1)<1){
            const cross=sin(a*0.69+0.37*sin(b)),stripe=cos(0.88*b);
            const dye=mix(red[1],0xffebd9,0.94*clamp((cross+stripe)*1.53+0.35));
            return light(dye,18*cos(1.53*a)-4*b-46*bell(b-6.52,0.88)-26*bell(a-11,3));
        }
        if(back&&hypot((x-5.5)/3.78,(y-30.22)/8.31)<1)return tone(red,0.57+0.29*sin(x*1.52));
    }
    if(npc===57){
        // Clint's broad purple cap and the darker folded band beneath it.
        const u=x+(back?-1:1)*(y-24)*0.45,v=y-22+0.016*x*x;
        const rim=hypot((u+1.5)/16.56,(v+3.4)/7.93);
        if(rim<1.01+0.033*sin(1.17*x)||abs(v-1.4)<2.52&&r<13.93){
            const fold=sin(1.14*u+0.52*v);
            return tone(plum,v< -0.73?0.32+0.48*bell(v+7,3.53)+0.14*fold-0.16*rim:
                0.49+0.34*bell(v-0.36,0.72)-0.054*v+0.05*fold);
        }
    }
    return -1;
}

function portrait(npc,x,y,back){
    const m=models.get(npc),r=abs(x),cap=headwear(npc,x,y,back);
    if(cap>=0)return cap;
    if(npc===51){
        const bun=hypot((x-3.5)*0.94,y-17.3);
        if(bun<6.96+0.27*cos(2.3*x))
            return tone(m.hair,0.23+0.39*oval(x-1.7,y-14.86,5.31,3.81)
                +0.092*cos(2.14*x+0.14*(y-17)**2)+0.05*sin(bun*3.25));
    }
    if(npc===56&&hypot(x,y-26)<13.8+0.53*cos(1.43*y)&&y<26.4-0.019*x*x+0.92*sin(0.86*x)){
        const k=x+1.16*sin(0.57*y);
        const curl=sin(0.99*k+1.35*cos(0.93*y+0.7*x))+0.58*sin(y*1.67-0.71*k);
        return tone(gold,0.42+0.16*curl+0.26*bell(y-19,4)-0.18*bell(k-10,3.32));
    }
    // The hairlines in these four portraits differ substantially from
    // their shared sprites. Keep Fred's silver fringe around a bare crown.
    if([45,50,55,62].includes(npc)){
        const cap=hypot(x+0.48,(y-26.34)*1.055);
        const temple=npc===50?7.8:npc===55?5.2:4.15;
        const opening=npc===50?8:npc===55?16.45:npc===62?17.21:19.47;
        const crest=y<opening+(npc===45?1.61*cos(x*0.73):0.45*sin(1.2*x));
        const hair=back?y>22.5-0.067*x*x||crest&&npc!==50&&npc!==62:
            x>temple+0.153*(y-24)+0.57*sin(1.38*y)||x< -10.48&&y<26||crest;
        if(cap<13.34+(m.wave??0)*0.54*cos(x*0.74+y*0.9)&&hair){
            if(npc===55)return tone(pitch,0.25+0.17*cos(x*3.4+y*0.75)+0.17*bell(y-17,4));
            let h=hairColor(m,x,y,back);
            if(npc===62||npc===45)h=mix(h,0xccc1aa,0.38*bell(x-9,3.1)*bell(y-24,6.06));
            return h;
        }
        if(cap<12.98&&(back||y<25.59+0.011*x*x)){
            const skin=tone(m.skin,0.22+0.52*oval(x+4.2,y-21,12.8,8.54)+0.17*oval(x+5.7,y-19.4,4.63,1.78));
            if(back||y<20.3)return skin;
            const cheek=features(npc,m,x,y);
            return cheek<0?skin:mix(skin,cheek,(y-20.3)/4.67);
        }
        if(back)return y>30&&y<43-0.032*x*x&&r<9.6?tone(m.skin,0.27):-1;
    }
    if(!back&&(npc===45||npc===57)){
        const a=x+8.17,d=y-36.35-(npc===57?0.13:0.06)*a*a;
        if(abs(a)<(npc===57?6.39:5.01)&&abs(d)<(npc===57?1.65:1.08)+0.24*cos(a*2.77))
            return tone(m.hair,0.46-0.17*d+0.094*sin(3.36*a-0.7*d));
        if(npc===57&&x>1.34&&x<7&&y>26&&y<40.7-0.13*(x-2)**2)
            return hairColor(m,x,y-5,back);
    }
    let c=[45,50,55,62].includes(npc)?features(npc,m,x,y):human(npc,x,y,back,m);
    if(c<0||back)return c;
    if(npc===45||npc===50||npc===57)c=light(c,-32*bell(y-26.2+0.054*(x+4)**2,0.47)*bell(x+5,4.2)
        -35*oval(x+1.6,y-32.3,2.64,0.61)+24*oval(x+2.33,y-33,2.12,0.74));
    if(npc===62)c=mix(c,0xb5a9a0,0.64*oval(x+7,y-36.1-0.059*(x+8)**2,5.12,0.98));
    if(npc===69)c=light(c,-29*oval(x+4.22,y-32.1,3.24,1.45)-31*oval(x+6.4,y-41,4.1,2.08));
    return c;
}

function clothing(npc,id,u,v,mat,base,value,back,turned,weight){
    const m=models.get(npc),x=u+(back?0:2.8),r=abs(x);
    const weave=0.065*(noise(u*1.49,v*0.93)-0.5);
    const fold=0.083*cos(0.48*u+0.69*sin(v*0.17))+weave;
    const seam=v-52+0.024*x*x;
    let c=townCloth(id,u,v,mat,base,value,back,turned,weight);
    if(id===449){
        const vest=0.37+fold+0.062*(mat+8-value)+0.1*noise(0.28*u,0.13*v);
        if(mat===1||mat===134||mat===31||mat===102)c=tone(v>80?walnut:bark,vest);
        if(mat===118)c=tone(linen,(133-value)/16+fold);
        if(mat===178&&abs(u)>18&&v>80&&!turned)
            return tone(bark,0.19+0.4*(191-value)/12+0.044*sin(u*2.6+v*0.33));
        if(mat===178&&v<100)return tone(tan,0.068+(191-value)/14);
        if(!turned&&v<81&&r<14.4){
            const opening=r-0.42*(65-v);
            if(!back&&opening<0)c=tone(linen,0.37+fold+0.063*opening);
            if(!back)c=light(c,37*bell(opening-0.88,0.81)-24*bell(opening,0.68));
            const belt=v-73.6+0.13*u;
            if(abs(belt)<2.68)c=light(0x38231d,30*bell(belt+1.62,0.74)+9*weave);
        }
        return light(c,-28*bell(seam-2,0.82)*bell(r,14)+10*sin(0.87*u+v*0.35));
    }
    if(mat===178&&v>57&&v<101){
        const hand=0.24+0.56*(190-value)/11.8+0.1*cos(0.39*u+0.13*v)-0.21*clamp(1.86-weight);
        c=mix(c,tone(m.skin,hand),0.78);
        if(id===452&&u>7&&!turned){
            const cuff=v+0.22*(u-13)-80.5;
            if(cuff<0)c=tone(linen,0.63+fold-0.21*bell(cuff+2,0.88)+0.27*bell(cuff+3.3,0.92));
            else c=light(c,-31*bell(cuff,1.32)-29*bell(u+0.53*cuff-12.5,0.74));
        }
    }
    if(npc===49&&mat===118){
        const rings=cos(u*1.74+1.15*sin(v*1.41))*sin(v*1.6);
        c=light(mix(c,0x354765,0.21),11*rings+23*bell(seam-1,0.91));
    }
    if(id===455&&v<81&&v>44&&mat===31){
        const tint=npc===55?0x904623:npc===57?0x744124:0xa55b2d;
        c=mix(c,tint,npc===59?0.17:0.32);
        c=light(c,16*fold-24*bell(x-0.27*(v-50),1.15)*bell(r,13));
    }
    if(!turned&&r<17&&v>36&&seam<14&&(mat!==178||v<54||id===265)){
        const tunic=npc===69?bark:npc===50?plum:npc===45?red:npc===55?linen:m.trim;
        const collar=seam+(id===265?-2:0);
        if(collar<0)c=tone(tunic,0.37+fold+0.27*bell(collar+3.44,2.17)-0.22*bell(v-41,4));
        if(abs(collar)<1.28)c=tone(npc===59?gold:linen,0.6-0.21*collar+fold);
        if(!back){
            if(npc===55||npc===59||npc===57){
                const point=r+0.57*seam;
                if(point<6.19&&seam>0)c=tone(npc===55?linen:tunic,0.52+fold-0.046*point);
                if(abs(point-6.3)<0.87&&seam>0)c=light(c,23);
            }
            if(npc===51&&r<12&&seam>0)c=mix(c,tone(cobalt,0.53+fold),0.39*bell(seam,7));
            if(npc===56&&abs(seam-2.48)<0.76)c=tone(gold,0.5+0.28*cos(x*1.59));
            if(npc===49&&r<4&&seam>0)c=tone(red,0.51+fold-0.033*seam);
            if([49,51,59].includes(npc)&&hypot(x,seam-2)<1.89)c=light(0xd49b46,41*(1.3-seam)-12*x);
        }
    }
    return c;
}

export function capitalArt(source,npc,n,palette){
    const id=capital.get(npc);
    if(id===864||id===472)return youngResident(source,npc,n);
    const art=civilianArt(id,n,{
        npc,townPose:true,walkShoulders:true,longHair:id===452,
        portrait:(u,v,back)=>portrait(npc,u,v,back),
        dyeMap:(u,v,k,back)=>townDye(id,u,v,k,back),
        dress:(...args)=>clothing(npc,id,...args)
    });
    if(n%16===0||n%16===10){
        const profile=art.profile,{x,y,s,c}=projection(id,n);
        art.profile=(a,b,w)=>{
            const ink=profile(a,b,w);
            if(ink>=0&&ink!==0x211619)return ink;
            const u=abs((a-x)*c-(b-y)*s),v=(a-x)*s+(b-y)*c+26;
            // Roll the shoulder down to the sleeve instead of keeping
            // the abrupt corner at the edge of the old hair.
            if(v<39.38+0.011*u*u+0.068*max(0,u-16)**2&&v<56)return -1;
            if(ink!==-1&&ink!==0x211619)return ink;
        };
    }
    if(id===449&&(n===27||n===28)){
        // Snaz's crutches cross the crown in these poses, as with Komor.
        const profile=art.profile;
        art.profile=(a,b,w)=>{
            const ink=profile(a,b,w);
            if(ink>=0)return ink;
            if(n===27&&(b>53||a<16&&b>39)||n===28&&(a<43||b>59))return;
            return ink;
        };
    }
    return figure(source,id,n,palette,art);
}
