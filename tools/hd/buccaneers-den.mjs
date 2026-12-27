// SPDX-License-Identifier: GPL-2.0-or-later
// Buccaneer's Den. Danag (251) already wears the Fellowship colors.
import {light,mix,outline} from './portraits.mjs';
import {figure} from './figures.mjs';
import {civilianArt,projection} from './residents.mjs';
import {townDye} from './townsfolk.mjs';
import {human,hairColor,outfit} from './cove-minoc.mjs';
import {features} from './britain.mjs';
import {grod} from './giant-kin.mjs';

export const den=new Map([
    [226,458],[227,458],[228,458],[229,455],[231,454],[222,451],[221,459],[223,459],
    [224,457],[230,458],[232,458],[225,720],[220,462],[240,319],[154,861]
]);
const {abs,cos,sin,hypot,exp,min,max}=Math;
const bell=(d,w)=>exp(-((d/w)**2));
const tone=([a,b,c],t)=>t<0.5?mix(a,b,t*2):mix(b,c,t*2-1);
const seam=d=>24*bell(d+0.86,0.68)-32*bell(d,0.77);
const ink=[0x090913,0x201a1e,0x514442],brown=[0x1e0e09,0x633219,0xb37642];
const silver=[0x392926,0x938778,0xeee2cf],flax=[0x894419,0xf4ba4b,0xfff9c8];
const honey=[0x4c210c,0xb2742a,0xf1cf75],gold=[0x522004,0xd69022,0xffeda1];
const tan=[0x441b10,0xb56738,0xfac384],deep=[0x240d0a,0x78341e,0xd28349];
const copper=[0x39140c,0x954222,0xe89a59],fair=[0x743222,0xd58d61,0xffe0ae];
const linen=[0x584033,0xc4b297,0xfff6e1],scarlet=[0x580d1e,0xba102c,0xff5a4b];
const indigo=[0x10122a,0x293e97,0x789af4],wine=[0x350b1b,0x881933,0xe14853];
const green=[0x222014,0x587147,0xc5dc91],violet=[0x2c1134,0x852868,0xf089aa];
const sail=[0x313040,0x948984,0xf4eacf],sea=[0x141a26,0x294e63,0x72969c];
const cast=new Map([
    // The five wearers of shape 458 share the waist sash and bare feet.
    [226,{hair:[0x1a0b06,0x492419,0x96502a],skin:copper,trim:green,shirt:green,age:true,
        beard:true,part:-1,width:1.08,height:1.04,brow:0.22,smile:true}], // Blacktooth
    [227,{hair:brown,skin:tan,trim:linen,shirt:scarlet,age:true,width:1.09,height:1.03,strong:true,brow:0.28}], // Mole
    [228,{hair:ink,skin:deep,trim:gold,shirt:[0x704015,0xe6b33e,0xfff1a4],width:0.95,height:1.09,jaw:0.5}], // Lucky
    [229,{hair:ink,skin:copper,trim:scarlet,width:1.12,height:0.98,part:4,age:true,smile:true,short:true}], // Budo
    [231,{hair:silver,skin:copper,trim:linen,width:1.03,height:1.02,wave:1.25,long:true,age:true,lip:0xa3372b}], // Mandy
    [222,{hair:ink,skin:deep,trim:wine,width:1.1,height:1.06,jaw:1.13,age:true,brow:0.22}], // Glenno
    [221,{hair:flax,skin:[0x824031,0xe3a17c,0xffe5cb],trim:indigo,width:0.94,height:1.02,part:-5,
        long:true,lip:0xb83c4c,wave:0.52,iris:0x507abe,short:true,smile:true}], // Wench
    [223,{hair:[0x12090b,0x331810,0x743e21],skin:deep,trim:violet,width:1,height:1.02,smile:true,
        lip:0xb72336,part:-7,long:true,wave:0.9}], // Martine
    [224,{hair:honey,skin:tan,trim:linen,width:0.99,height:1.09,part:-4,smile:true}], // Roberto
    [230,{hair:[0x673715,0xc38a53,0xffdda0],skin:fair,trim:indigo,shirt:ink,
        width:1.04,height:1.02,part:-7,wave:0.81,age:true}], // Gordy
    [232,{hair:ink,skin:copper,trim:indigo,shirt:indigo,width:1,height:1.07,part:3,brow:0.22,strong:true}], // Smithy
    [225,{hair:ink,skin:copper,trim:green,width:1.14,height:1.01,jaw:1.67,brow:0.27,curve:-0.058}], // Sintag
    [220,{hair:[0x1b1211,0x503429,0x936f51],skin:tan,trim:brown,width:1.04,height:1.08,part:2,
        age:true,strong:true,curve:-0.027,wave:1.28}], // Sullivan
    [240,{hair:[0x47220b,0x88521f,0xd5a15d],skin:fair,trim:sail,width:1.05,height:0.99,part:4,
        wave:1.12,brow:0.16,short:true,curve:-0.03}] // Anton
]);

function portrait(npc,m,x,y,back){
    const r=abs(x);
    const spot=(a,b,w,h)=>bell(x-a,w)*bell(y-b,h);
    if(npc===221){
        const curl=x-8.18+1.94*sin(0.38*(y-23));
        if(!back&&abs(curl)<3.3-0.139*(y-29)&&y>22&&y<45.7)
            return tone(flax,0.6+0.12*cos(2.27*curl)-0.43*bell(y-32,3.41)+0.32*bell(y-38,3.73));
        if(back&&r<11.82-0.19*(y-33)&&y>31&&y<44.2+1.34*sin(0.87*x))
            return hairColor(m,x,y,back);
    }
    // The front hoop sits against the near ear, below the headcloth.
    if(!back&&[226,227,228,231,223,224,232].includes(npc)){
        const hoop=hypot(x-4.82,(y-36.3)*0.86);
        if(abs(hoop-(npc===231||npc===223?2.65:1.77))<0.72)
            return tone(npc===227||npc===232?sail:gold,0.53+0.27*cos(1.34*y)-0.068*(x-5));
        if(npc===226&&hoop<1.31)return light(0xcf436d,59*(36-y));
    }
    // Mandy's knotted cap covers the whole crown. Martine and Roberto
    // keep their hair above much narrower bands.
    if(npc===231||npc===223||npc===224){
        const wrap=npc===231,cloth=npc===224?violet:scarlet;
        const d=y-(back?25:23.1)+(back?-0.018:0.013)*x*x+(npc===223?0.24*x:-0.1*x);
        if((wrap?d<2.32:abs(d)<2.31)&&hypot(x,(y-25.7)*1.03)<13.97)
            return light(tone(cloth,0.22+0.47*spot(-3,18,11,8)+0.12*cos(d*1.65)),seam(d-1.88));
        if(back&&npc!==224&&hypot(x-6.4,y-26)<3.76)return tone(cloth,0.44+0.18*cos(x-y));
        if(back&&npc===231&&abs(x-6.37+0.26*(y-27))<2.8&&y>=26&&y<41+0.39*x)
            return tone(cloth,0.52+0.19*sin(x+0.26*y));
    }
    if(npc===224){
        // The plait descends from the side part, crossing the white collar.
        const a=(back?-x:x)-8.7-0.09*(y-29)-0.78*sin(y*1.04);
        if(y>25&&y<49.2&&abs(a)<2.9-0.051*(y-26)){
            if(abs(y-45)<1.25)return 0x9c3257;
            return tone(honey,0.52+0.23*cos(1.73*y-abs(a)*1.3)-0.13*a);
        }
    }
    if(npc===227||npc===222||npc===228||npc===225){
        const bald=npc===227||npc===222;
        const dome=hypot(x+0.52,(y-26)*1.016);
        const side=back?y>23-0.047*x*x:x>5.8+0.16*(y-23)||x<-11&&y<26;
        if(bald&&dome<12.88){
            if(side&&y>(npc===227?21:17.5))return hairColor(m,x,y,back);
            if(back||y<25.3+0.013*x*x){
                const skin=tone(m.skin,0.21+0.55*spot(-3,23,12,10)+0.25*spot(-5,18,4,2.72));
                return back||y<20?skin:mix(skin,features(npc,m,x,y),(y-20)/4.3);
            }
        }
        if(!bald){
            const top=npc===225?14.4-0.06*x+0.014*x*x:13.9+0.035*x*x;
            const cut=back?35-0.034*x*x:22.7+0.19*x+0.012*x*x;
            if(y>=top&&r<12.2-0.026*(y-22)**2&&(y<cut||side&&y<32)){
                let c=hairColor(m,x,y,back);
                if(npc===225)c=light(c,14*cos(2.51*x+0.33*y)-11*bell(y-21,1.78));
                return c;
            }
            if(back&&y>28&&y<44&&r<8)return tone(m.skin,0.2+0.12*cos(x*0.49));
            if(!back&&x>4&&hypot(x-5.3,y-32)<2.74)return tone(m.skin,0.39+0.18*(x-5.3));
            return back?-1:features(npc,m,x,y);
        }
    }
    if(!back&&(npc===222||npc===232||npc===230)){
        const a=abs(x/m.width+8.51);
        const d=y-36.45-(npc===222?0.136:0.049)*a*a;
        if(a<5.86&&abs(d)<(npc===222?1.69:npc===232?1.11:0.89))
            return tone(m.hair,0.41-0.15*d+0.098*sin(2.74*x));
        if(npc===222&&y>39.1&&y<44.5&&abs(x+7.1)<3.33-0.25*(y-39))
            return hairColor(m,x,y,back);
    }
    if(!back&&(npc===220||npc===240)){
        const tips=(npc===220?25.3:21.7)+1.51*cos(x*1.38)+1.4*sin(x*0.52);
        if(y<tips&&hypot(x,y-25)<12.05)return hairColor(m,x,y,back);
    }
    if(npc===231&&y>24&&y<43+1.64*cos(1.43*x)&&r>6.03+0.13*(y-31)
        &&r<13.9-0.038*(y-31)**2+0.84*sin(1.27*y)&&x>0)return hairColor(m,x,y,back);
    let c=human(npc,x,y,back,m);
    if(c<0)return c;
    if(npc===226&&y<29)c=mix(c,hairColor({...m,hair:silver},x,y,back),
        (0.54+0.22*sin(2.87*x-0.62*y))*bell(y-18,7.7)+0.51*spot(9,25,4.2,5));
    if(!back){
        if(npc===226)c=mix(c,0x2c110a,spot(-8.8,37.9,0.78,0.72));
        if(npc===221)c=mix(c,0x68345b,0.63*spot(-4,28.9,2.41,0.84));
        if(npc===220||npc===240)c=light(c,-33*spot(-4.5,31.7,2.6,1.24)
            -18*spot(-1.4,36.3,2.87,2.19)+10*sin(2.38*x)*cos(y*2.76)*bell(y-39,4));
    }
    return c;
}

function head(npc,m,u,v,back){
    const ink=portrait(npc,m,u/0.81,26+(v-27.6)/0.81,back);
    const neck=(back?41.8:43.7)-0.06*(u+0.2)**2;
    if(ink>=0){
        if(v<37.7||!back&&u<2&&v<(m.beard||npc===222?45:41.4)
            ||m.long&&(back||u>2.7)||npc===224&&(back?u<-3:u>3)||v<neck&&abs(u)<5.96)return ink;
        return -1;
    }
    if(v>31&&v<neck&&abs(u-0.52)<6)return tone(m.skin,0.13+0.25*bell(u-2,3.3));
    return -1;
}

// The near arm of the sleeveless sailor swings across his sash, then
// behind the shoulder. Track the wrist in the torso's rotated axes.
const wrists=new Map([[0,[23,84,-0.27]],[1,[21,85,-0.13]],[2,[32,75,-0.46]],
    [16,[10,80,0.53]],[17,[31,73,-0.59]],[18,[9,83,0.41]]]);
function costume(npc,id,n,m,u,v,mat,c,value,back,turned,weight){
    c=outfit(npc,m,id,u,v,mat,c,value,back,turned,weight);
    const x=u+(back?0:2.8),r=abs(x),hem=v-52.1+0.028*x*x;
    const fold=0.071*cos(x*0.52+sin(0.12*v))+0.034*sin(1.33*u+0.18*v);
    if(mat===178&&v<94)c=mix(c,tone(m.skin,(190-value)/11.18),0.75);
    if(id===458){
        if(mat===178&&v>45&&v<98){
            const joint=v-69+0.015*(r-17)**2;
            c=light(c,23*bell(r-18,5.1)*bell(v-56,7.5)-21*bell(joint,2.46)
                +16*bell(v-75,3.86)*bell(r-15,6.6));
            if(wrists.has(n)){
                const [a,b,s]=wrists.get(n),d=v-b-s*(u-a),z=u-a+s*(v-b);
                if(abs(z)<10.7){
                    c=light(c,19*bell(z,4.4)*bell(d+4,4.3)-29*bell(d,1.5)
                        -19*bell(z+3,0.85)*bell(d-4,4.12)+11*cos(2.1*z)*bell(d-8,1.76));
                    if(npc===226&&abs(d)<2.12)c=light(tone(brown,0.52+0.17*cos(0.36*z)),seam(d-1.2));
                }
            }
        }
        if(mat===118&&v<77){
            const stripe=cos(0.93*(v+0.016*x*x+0.67*sin(x*0.49)));
            const shirt=npc===227&&stripe>0.13?linen:m.shirt;
            c=light(tone(shirt,0.05+(133-value)/12.83+fold),seam(v-68.7)*bell(x,12));
        }
        if(mat===16)c=tone(npc===232?sea:npc===230?indigo:wine,(30-value)/9.46+fold);
        if(mat===118&&v>=77)c=tone(ink,0.13+(133-value)/10.91+fold);
    }
    if(npc===229&&(mat===31||mat===134))c=tone(ink,0.11+(mat===31?46:148)/12-value/12+fold);
    if(npc===222&&mat===74){
        c=tone(ink,(87-value)/10.3+fold);
        if(!turned&&v<64&&abs(hem+3)<2.76)c=tone(wine,0.63+fold);
    }
    if(npc===231&&mat===31)c=tone(wine,(46-value)/11.94+fold);
    if(npc===221&&mat===16)c=tone(indigo,(30-value)/9.5+fold);
    if(npc===223&&mat===16)c=tone(scarlet,(30-value)/10.1+fold);
    if(npc===224&&mat===88)c=tone(violet,(102-value)/9+fold);
    if(npc===225){
        if(mat===16)c=tone(green,(30-value)/9.7+fold);
        if(mat===88)c=tone(sea,(101-value)/10.5+fold);
        if(mat===118)c=light(tone(sail,(133-value)/13.65),seam(v-62+0.021*x*x)*bell(r-18,7));
    }
    // Muted, worn cloth for the two captives. Keep the original folds
    // through the action poses where the chest faces away.
    if(npc===220||npc===240){
        const fabric=npc===220?brown:sail;
        if(npc===240&&v>112)c=tone(brown,0.26+fold);
        else if(mat===118||mat===134||mat===31||mat===16){
            const end=mat===118?133:mat===134?148:mat===31?46:30;
            c=tone(mat===16?sea:fabric,0.04+0.82*(end-value)/12+fold);
            c=light(c,7*cos(x*2.9)*sin(3.2*v)+seam(v-59+0.52*x)*bell(x+5,6));
        }
    }
    if(!turned&&r<16&&v>38&&v<72){
        if(npc===229&&hem<5)c=light(tone(scarlet,0.54+fold),seam(hem+2)+seam(hem-3));
        if(id===458&&hem<1.41){
            const lapel=r-5.8+0.51*hem;
            c=light(tone(npc===230&&lapel<1.64?linen:m.trim,0.52+fold),seam(hem)+seam(lapel));
        }
        if(npc===230&&r<12&&abs(hem-3)<1.03)c=tone(gold,0.64+0.23*cos(1.9*x));
        if((npc===222||npc===223||npc===232)&&r<14&&abs(hem-2.1)<1.21)
            c=tone(npc===223?sail:gold,0.48+0.34*cos(1.64*x)+fold);
        if(!back&&(npc===222||npc===223||npc===231)&&hypot(x,hem-3.41)<2.46)
            c=tone(npc===231?gold:indigo,0.57-0.13*(hem-3.41)-0.08*x);
        if(npc===224&&r+0.43*hem<9.2)c=light(tone(linen,0.67+fold),seam(x)+seam(hem-3));
        if(npc===225&&abs(hem)<2.89)c=tone(green,0.45+fold);
    }
    return c;
}

// Shape 459 shares a single broad skin ramp across sleeve, forearm and
// hand. Follow the original gestures in frame-local 4x coordinates, with
// separate shoulder, elbow, wrist and fingertip positions for each arm.
// The endpoints stay within each original RLE frame, including the seat
// and the three falling poses on either side.
const gestures=new Map([
    [0, [[22,40,22,48,27,51,30,50], [41,23,58,35,74,38,83,35]]],
    [1, [[22,44,24,51,32,53,36,52], [41,27,54,42,65,48,72,50]]],
    [2, [[22,40,20,56,27,62,32,65], [41,23,55,36,78,37,86,34]]],
    [3, [[22,40,17,48,22,53,26,57], [41,23,64,24,72,18,66,10]]],
    [7, [[22,40,25,49,30,50,33,49], [41,23,67,30,54,16,45,14]]],
    [8, [[22,40,22,47,29,51,32,51], [41,23,58,44,72,36,78,31]]],
    [9, [[22,64,25,73,31,75,34,74], [41,47,46,34,34,18,26,12]]],
    [10,[[22,40,23,49,28,52,31,52], [41,23,56,38,68,42,75,41]]],
    [11,[[14,43,13,58,18,67,22,73], [42,43,54,56,65,68,69,73]]],
    [12,[[18,43,10,58,18,63,24,60], [46,43,61,50,63,65,70,72]]],
    [13,[[43,38,36,51,29,52,22,48], [69,51,84,54,86,46,87,40]]],
    [16,[[22,40,31,51,38,60,43,65], [41,23,56,41,54,56,52,63]]],
    [17,[[22,40,22,55,29,66,31,74], [41,23,55,23,69,28,77,32]]],
    [18,[[22,40,29,48,36,51,40,51], [41,23,52,46,39,60,32,66]]],
    [19,[[22,40,19,47,14,53,9,57], [41,23,55,44,44,59,38,64]]],
    [23,[[22,40,27,53,19,48,14,42], [41,23,57,37,39,43,32,48]]],
    [24,[[22,40,31,46,40,41,45,38], [41,23,54,31,76,17,84,10]]],
    [25,[[30,40,28,60,21,50,19,42], [49,23,56,43,44,61,36,68]]],
    [26,[[22,40,37,52,41,61,45,67], [41,23,57,41,60,56,60,64]]],
    [27,[[29,22,41,19,46,18,49,18], [46,42,58,30,74,21,82,16]]],
    [28,[[19,36,14,42,16,46,19,47], [47,42,57,45,61,54,61,61]]],
    [29,[[50,100,37,96,28,98,23,102], [78,100,85,94,85,102,84,108]]]
]);

function arm(points,skin){
    const segments=[];
    for(let i=0;i<3;i++){
        const [x,y,u,v]=points.slice(2*i,2*i+4);
        const len=hypot(u-x,v-y);
        segments.push({x,y,len,c:(u-x)/len,s:(v-y)/len});
    }
    return (a,b)=>{
        let color=-1,best=10;
        for(let i=0;i<3;i++){
            const {x,y,c,s,len}=segments[i],dx=a-x,dy=b-y;
            const l=dx*c+dy*s,d=dy*c-dx*s,t=max(0,min(l/len,1));
            const radius=i===0?4.31-1.08*t:i===1?3.25-0.96*t+0.33*sin(4.1*t):2.26+0.83*sin(2.97*t);
            const end=max(0,-l,l-len);
            let edge=hypot(d,end)-radius;
            if(i===2)edge=min(edge,hypot(d-2.17,(l-3.68)*0.51)-1.38);
            if(edge>0||edge>best)continue;
            best=edge;
            const across=d/radius;
            const lit=0.59-0.23*across*(c-s)+0.19*bell(across+0.18,0.58)
                -0.19*across**2-0.13*end;
            color=tone(skin,lit-0.19*bell(edge,0.49));
            if(i===0){
                color=light(color,-21*bell(l-5.35,1.71)+11*bell(l-10,3.21));
            }else if(i===1){
                color=light(color,12*bell(l-4,3.4)-11*bell(l-len+1,0.76));
            }else{
                const thumb=bell(l-2.71,2.26)*bell(d-0.94,0.62);
                color=light(color,20*thumb-17*bell(d+0.86,0.31)*bell(l-3.55,1.71)
                    -13*bell(l-len+0.2,1.54)*cos(4.83*d));
            }
            if(edge>-0.64)color=mix(color,0x30161b,0.77);
        }
        const {x,y,c,s}=segments[0],u=(a-x)*c+(b-y)*s,v=(b-y)*c-(a-x)*s;
        const cap=hypot(u*0.94,v*1.06);
        if(cap<5.84&&u<4.41-0.046*v*v){
            color=cap>5.25?0x261f28:light(tone(sail,0.95-0.11*cap-0.053*(a+b-x-y)),seam(u-3.54+0.046*v*v));
        }
        return color;
    };
}

function fittedDress(u,v,back){
    const r=abs(u),waist=65.2-0.014*u*u;
    const side=10.66+4.62*bell(v-47,10.7)+1.11*bell(v-40,5);
    if(r>side||v<37.6+0.008*r*r)return -1;
    const trim=v-(back?42.44:47.41)+0.044*u*u;
    if(side-r<1.04||v<38.66+0.008*r*r)return 0x19131e;
    if(trim<0)return tone(cast.get(221).skin,0.48+0.22*bell(u+3.4,7.7)-0.19*bell(v-39.2,2.57));
    if(trim<2.86)return light(tone(indigo,0.7+0.18*cos(0.8*u)),seam(trim-2));
    const sash=v-waist;
    if(sash> -3.32){
        if(!back&&abs(u+2.68)<3.36&&abs(sash)<2.95){
            if(abs(u+2.68)>2.04||abs(sash)>1.51)return tone(gold,0.57-0.11*sash);
        }
        return light(tone(brown,0.61-0.071*u),seam(sash-1.92)+seam(sash+2));
    }
    let c=tone([0x151223,0x323044,0x655067],0.22+0.37*bell(u+5,7.16)+0.17*bell(v-51,4.56));
    if(!back&&abs(u+2.3)<2.1&&v>50&&v<61)c=light(c,27*cos(v*1.44-abs(u+2.3)*1.34));
    return light(c,seam(r-8.95-0.14*(55-v))*0.51);
}

// The skirt swings toward the trailing foot in each step. Blend into the
// original lower folds gradually just above the knees.
const sweep=new Map([[0,[2.5,18]],[1,[3,23.5]],[2,[-5.5,21]],[3,[5.5,23]],
    [16,[5.5,21]],[17,[7,19.5]],[18,[4.5,25]],[19,[7,19.5]],[23,[6.5,19]],[24,[1.5,19]],[25,[4,19.5]]]);
// Separate outlines for the seated and reclining frames. Each includes a
// mask for the visible legs, which retain their original movement.
const drapes=new Map([
    [10,[outline(35,51, 43,44,53,36, 66,24,78,29, 91,40,81,53, 68,65,54,64, 42,64,35,51),
        (a,b)=>a>81&&b>31&&b<56]],
    [11,[outline(17,63, 32,62,44,59, 63,62,82,95, 67,111,43,101, 23,84,17,63),
        (a,b)=>b>91&&a>52]],
    [12,[outline(20,61, 38,61,48,56, 53,48,63,50, 76,77,56,92, 38,116,24,90, 18,79,20,61),
        (a,b)=>b>94&&a<51||a>62&&b>58&&b<83&&a+b>128]],
    [13,[outline(34,52, 46,56,62,58, 83,73,66,95, 69,106,56,110, 27,110,22,96, 23,75,34,52),
        (a,b)=>b>92]],
    [26,[outline(38,53, 43,45,52,36, 73,35,82,51, 87,73,75,83, 55,96,45,72, 40,64,38,53),
        (a,b)=>b>80]],
    [27,[outline(41,10, 55,1,70,6, 88,10,88,45, 77,55,56,49, 54,31,41,10),
        (a,b)=>b>45&&a>68]],
    [28,[outline(26,18, 34,5,60,12, 78,17,72,49, 60,56,52,46, 44,27,26,18),
        (a,b)=>a>58&&b>43&&a-b>3]],
    [29,[outline(75,81, 68,89,45,88, 29,82,22,55, 34,35,65,40, 80,54,75,81),
        (a,b)=>b<46&&a<69||b<52&&a>62]]
]);
function skirt(x,d,w){
    const fold=x+1.38*sin(d*0.13+0.28*x);
    const t=0.18+0.44*bell(x+4,w*0.77)+0.11*cos(fold*0.52)+0.08*bell(x-8,4.6)
        -0.28*bell(d,2.16)-0.14*bell(abs(x)-w,1.85);
    return tone(indigo,t);
}
function bathsProfile(sample,art,n,m){
    const {x,y,c,s,turned}=projection(459,n);
    const [far,near]=gestures.get(n).map(points=>arm(points,m.skin));
    const [drape,leg]=drapes.get(n)??[];
    const [drift,span]=sweep.get(n>=7&&n<=9?3:n)??[];
    return (i,j)=>{
        const a=(i+0.5)/2,b=(j+0.5)/2;
        const u=(a-x)*c-(b-y)*s,v=26+(a-x)*s+(b-y)*c,r=abs(u);
        const waist=v-65.2+0.014*min(r,11)**2;
        if(v<42&&r<14.6){
            const face=art.profile(a,b,0);
            if(face>=0)return face;
        }
        const fore=near(a,b);
        if(fore>=0)return fore;
        const rear=far(a,b);
        if(waist<3.12){
            const dress=fittedDress(u,v,n<16||turned);
            if(dress>=0)return dress;
        }
        if(drape){
            if(drape(a,b)){
                if(!drape(a-1,b)||!drape(a+1,b)||!drape(a,b-1)||!drape(a,b+1))return 0x17132c;
                return skirt(u*0.69,waist-3,19);
            }
            if(rear>=0)return rear;
            return leg(a,b)?sample(i,j):-1;
        }
        if(rear>=0)return rear;
        if(waist<3.12)return -1;
        if(v>99)return sample(i,j);
        const d=v-67,t=max(0,min(1,d/31)),z=u-drift*t,w=10.67+(span-10.67)*(1-(1-t)**1.36);
        const edge=w-abs(z),fabric=edge<0.92?0x17132c:skirt(z,d,w);
        if(n>=3&&n<=9&&u>25&&v>89)return sample(i,j);
        if((v<95||edge< -1.6)&&v<98)return edge<0?-1:fabric;
        const old=sample(i,j);
        if(old<0)return edge>0?fabric:-1;
        // Keep the old hem but remove the hand which used to cross it.
        if(n===16&&(old>>16)>(old&255)&&v<98)return fabric;
        return mix(fabric,old,(v-95)/4);
    };
}

export function denArt(source,npc,n,palette){
    const id=den.get(npc);
    if(id===861)return grod(source,n);
    const m=cast.get(npc);
    const art=civilianArt(id,n,{
        npc,townPose:true,walkShoulders:true,longHair:!!m.long,
        portrait:(u,v,back)=>head(npc,m,u,v,back),
        dyeMap:(u,v,k,back)=>townDye(id,u,v,k,back),
        dress:(...args)=>costume(npc,id,n,m,...args)
    });
    const sample=figure(source,id,n,palette,art);
    return npc===221?bathsProfile(sample,art,n,m):sample;
}
