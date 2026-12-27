// SPDX-License-Identifier: GPL-2.0-or-later
// Black Gate NPC 23. The velvet top is visible above the gold band from
// the map camera. Keep the different front and rear linings of shape 466.
import {light,mix,outline} from './portraits.mjs';
import {projection,profileFor} from './residents.mjs';
import {figure} from './figures.mjs';

const {abs,hypot,cos,sin,exp,max,min,round}=Math;
const bell=(d,r)=>exp(-((d/r)**2));
const ramp=([a,b,c],t)=>t<0.51?mix(a,b,t/0.51):mix(b,c,(t-0.51)/0.49);
const gold=[0x502508,0xc5831e,0xffe67b],hair=[0x351d10,0x995e26,0xebac54];
const flax=[0x32200d,0x965f29,0xeac178];
const fur=[0x51424b,0xc9bfba,0xfffbec],velvet=[0x210929,0x69206a,0xca57a9];
const tunic=[0x0f1033,0x20378b,0x5383e7];
const edge=d=>27*bell(d+0.96,0.59)-35*bell(d,0.66)-11*bell(d-1.3,1.21);
// Front view in the same oblique plane as the diadem. A slight turn
// exposes the near temple and foreshortens the far cheek and brow.
// Hair spreads below the band, then turns inward beside the jaw.
// Offset the two sides for the slight turn of his face.
const locks=outline(-13.1,20.8, -14.2,23,-15.6,28, -18.6,34,-17,38.1,
    -16.9,36.5,-16.2,35.7, -17.7,42.7,-12.6,45.6, -14.4,42.2,-13.4,40.4,
    -12.1,45.4,-8.1,46, -2,45,1,43.5, 4.1,47.6,8.9,47.8,
    6,45.1,6.7,42.7, 8.4,45.9,14.7,45.3, 11.2,44.1,11.1,41.2,
    13.7,44.2,17.5,40, 16.4,40.6,15.6,39.6, 18.9,35,15.1,27.8,
    14.3,22,12.8,20.8, 1,16,-13.1,20.8);
const nape=outline(-13.1,21, -15.5,25.5,-15.9,30.3, -19.1,35,-16.1,39.4,
    -16.3,38.1,-15.6,37, -15.6,43.4,-10,45.5, -12.4,42.6,-11.2,40.9,
    -9.2,46,-4.2,46.9, -6.4,44.9,-6.4,42.6, -4.3,47.5,1.7,48,
    0.3,46.4,0.1,44, 2.8,48.1,8.9,46.7, 6,45.5,5.2,43.2,
    9.2,46.8,14.5,43.5, 11.8,43.5,10.6,41, 15.2,42.5,17.6,36.6,
    16,38.6,15.5,38.9, 18,34.1,15.4,28.3, 14.6,22,12.9,21,
    0,16,-13.1,21);
const beard=outline(-10.7,32, -10,42,-8,45, -7,47,-5,48, -5,47,-4,46,
    -3,49,0,50, 2,49,3,47, 3,48,4,48, 8,46,9,42,
    11,39,10.5,31, 9,34,4,36, 0,35,-4,36, -8,35,-10.7,32);
function filigree(x,y,back){
    const tilt=back?-0.035:0.053;
    const u=x+0.05*(y-20),v=y-tilt*x-0.5;
    const r=abs(u),arc=0.021*u*u;
    const bottom=(back?27:24.2)-arc;
    const d=v-bottom;
    const cap=hypot(u/12.2,(v-17.8)/8.3);
    let c=-1;
    if(cap<1){
        const roll=0.24+0.53*bell(v-14,4)*bell(u+2,10)+0.14*cos(u*0.88)-0.19*cap;
        c=ramp(back?[0x490f1b,0xbe222a,0xff7061]:velvet,roll);
    }
    if(r<13.7&&d<0.62&&d>-6.45){
        c=ramp(gold,0.55+0.2*cos(0.54*u)+0.13*sin(u*1.28)-0.016*u);
        c=light(c,edge(d+5.4)+edge(d+0.8)+0.6*edge(d+3.8));
        if(d>0.04)c=0x512a12;
    }
    // Taper the side points as they turn away. The near point and the
    // central sapphire follow the face, just to the left of the midline.
    for(const [p,h,w] of [[-10.6,4.3,1.78],[-4.1,8.8,2.42],[3.3,6.4,2.1],[10.5,4.6,1.8]]){
        const a=u-p,b=v-(back?27:24.2)+0.021*p*p+5;
        if(abs(a)>w+1.1)continue;
        if((b<=0.25&&b>-h&&abs(a)<w*(0.95+0.59*b/h))||hypot(a,b+h)<1.28){
            c=ramp(gold,0.57-0.26*a+0.12*cos(b*1.93));
            c=light(c,57*bell(a+0.35,0.43)-37*bell(a-1.1,0.56));
        }
        const stone=hypot(a/(p===-4.1?2.02:1.51),(b-1.5)/1.99);
        if(stone<1.24)c=stone>0.87?light(0xdf9d26,-26*a-22*(b-1)):
            light(p===3.3&&back?0xa52633:0x193877,48*(b-1.25)+146*bell(a+0.49,0.48)*bell(b-0.85,0.48));
    }
    return c;
}

// Follow the fall of the hair under the crown. Group the strands
// into broad planes so they read as a single sweep at game size.
function royalHair(x,y,back){
    if(!(back?nape:locks)(x,y))return -1;
    const r=abs(x),side=x<0?-1:1;
    const d=y-(back?27:24.2)+0.021*x*x;
    const sweep=0.35*(y-24)-0.042*max(0,y-32)**2;
    const u=x-side*sweep*(back?0.23+0.047*r:1)+0.38*sin(0.38*y+0.52*x);
    const ridge=cos(1.21*u+0.33*sin(0.42*u)+0.15*y);
    const lines=0.092*cos(3.2*u+0.21*y)+0.067*cos(4.81*u+0.07*y);
    const key=back?0.345*bell(y-32+0.018*x*x+1.4*cos(0.62*u),4.7)*bell(x+4,15):
        0.36*bell(y-29.2+0.47*(r-10)+0.97*cos(0.81*u),4.7)*bell(r-11,5.2);
    const bounce=0.205*bell(y-40+0.34*r+2.1*sin(0.72*u),2.78);
    const t=0.44+key+bounce+0.089*ridge+0.091*cos(0.78*u+0.077*y)+lines
        -0.36*bell(d,2.7)-0.22*bell(r-17,2.7)-0.2*bell(y-46,3.1)
        -(back?0.07*bell(x-8,4):0.3*bell(r-6.4,2.1));
    return ramp(flax,t);
}

function royalHead(x,y,back){
    const jewel=filigree(x,y,back);
    if(jewel>=0)return jewel;
    const mane=royalHair(x,y,back);
    if(back)return mane;
    // Work outward from a single axis for the brow, nose, mouth and chin.
    // Keep both eyes legible at 4x, including the reflected view.
    const a=x+3.3+0.038*(y-26),v=y-0.025*x;
    const u=a<0?a/0.825:a/1.025,r=abs(u);
    const spot=(i,j,w,h)=>bell(u-i,w)*bell(v-j,h);
    let c=mane;
    if(v>20&&v<41&&r<10.7-0.065*(v-30)**2){
        c=ramp([0x552717,0xad613e,0xf8c490],
            0.62+0.18*spot(-3,28,6,3.8)-0.26*(r/10)**2-0.11*bell(v-36,2));
        c=light(c,-39*bell(y-24.4+0.021*x*x,1.58)-12*bell(u-8,2.2));
        const eye=r-4.62;
        const brow=v-28.98+0.27*eye-0.077*eye*eye;
        c=light(c,-48*bell(eye,3.55)*bell(v-30.1,1.72)
            +42*bell(eye-0.57,2.65)*bell(v-33.3,1.35));
        c=mix(c,0x612d13,1.42*bell(brow,0.84)*bell(eye,2.97));
        c=light(c,27*bell(brow+0.91,0.54)*bell(eye,2.41));
        c=mix(c,0xf9dcbc,1.22*bell(eye,2.18)*bell(v-31.1,0.77));
        c=mix(c,0x241819,1.67*bell(eye+(u>0?0.54:-0.13),1.17)*bell(v-31.17,0.93)
            +1.03*bell(eye,2.55)*bell(v-30.67+0.12*eye,0.53));
        c=light(c,124*bell(eye+(u>0?0.77:-0.06),0.47)*bell(v-30.92,0.41)
            -18*bell(eye,2.04)*bell(v-32.35,0.42));
        const nose=u+0.115*(v-29);
        c=light(c,55*bell(nose,0.91)*bell(v-32,3)+41*spot(-0.72,34.15,1.48,0.77)
            -39*bell(nose-1.32,1.12)*bell(v-33,2.37)-64*spot(-0.42,35.12,2.42,0.61)
            -36*spot(1.08,34.78,0.76,0.55)-27*spot(-2,34.78,0.58,0.49));
    }
    if(beard(u,v)){
        const w=u*(1+0.021*(v-38))+0.36*sin(0.67*v+0.5*u);
        const texture=0.061*cos(2.21*w)+0.034*sin(3.32*w)+0.051*cos(1.21*u-0.63*v);
        c=ramp(hair,0.32+0.39*spot(-1,44,6.4,4.66)+texture-0.13*bell(v-40,2)
            -0.14*spot(0,47,0.76,3.5)-0.13*bell(r-9,1.41));
    }
    const moustache=v-36.25-0.071*r*r;
    if(r<6.95&&abs(moustache)<1.56)
        c=ramp(hair,0.46-0.17*moustache+0.076*cos(r*2.3)-0.17*bell(u,0.66));
    if(c>=0){
        const lip=v-38.82-0.021*r*r;
        c=mix(c,0x371414,1.65*bell(lip,0.72)*bell(r,3.65));
        c=mix(c,0xe09772,1.16*bell(lip-1.02,0.69)*bell(r,2.39));
    }
    return c;
}

function cloth(u,v,mat,base,value,back,turned,weight){
    const r=abs(u),wave=u*(0.84-0.0039*v)+1.23*sin(v*0.072+0.19*u);
    const pile=sin(u*2.3+v)*cos(v*2.42-u);
    let c=base;
    if(mat===88){
        const fold=cos(0.65*wave)+0.54*sin(0.24*u-0.09*v);
        c=ramp(velvet,(101-value)/11.4);
        c=light(c,7*fold+4*pile+3*sin(0.21*v+0.19*u));
        if(back&&!turned&&r<20){
            const band=v-59+0.024*u*u;
            c=light(c,edge(band)-12*bell(band-1.5,1.3));
            if(abs(band)<0.78)c=light(0xc48730,28*cos(u*2.06)+6*pile);
        }
    }else if(mat===74){
        c=ramp(tunic,(87-value)/11.8);
        c=light(c,8*cos(0.71*wave)+4*sin(0.29*u+0.22*v));
    }else if(mat===1){
        c=ramp(gold,(13-value)/10.8);
        c=light(c,13*sin(v*1.71+u*1.6)+9*pile);
    }else if(mat===118||mat===148){
        const t=mat===118?(133-value)/14:(162-value)/13;
        c=light(ramp(fur,t),8*pile+6*sin(1.6*u+0.49*v));
        if(v>80&&mat===118&&t<0.58)c=mix(c,0x2c3042,0.43);
    }
    // An ermine collar with a scalloped edge. Keep it behind moving
    // hands, and place the small dark tips in the fur, away from the gold.
    if(!turned&&v<61&&r<21&&mat!==178){
        const d=v-(back?54-0.022*u*u:57-0.53*abs(u+3))+0.61*cos(1.36*u);
        if(d<=1.14){
            const t=0.76+0.083*sin(0.7*u)+0.081*pile+0.08*cos(v*1.1)-0.28*bell(d+9,3);
            c=light(ramp(fur,t),edge(d-0.35)-31*bell(u,12)*bell(v-43,6));
            const spot=u-round(u/7)*7;
            if(hypot(spot*1.44,d+3.8)<1.48&&r<16)c=0x42303b;
            if(d>-0.35)c=light(0xb17a25,19*pile);
        }
    }
    if(!back&&v>48&&v<81&&r<17&&mat!==178){
        const chain=v-61+0.49*abs(u+3.1);
        if(abs(chain)<1.53)c=light(0xe7af44,31*cos(u*2.1)-39*chain);
        const stone=hypot(u+3.1,(v-61.7)*0.81);
        if(stone<3.37)c=stone>2.12?light(0xeab44c,22*(61.37-v)):
            light(0x253e93,15*(v-61.7)+146*bell(u+3.71,0.68)*bell(v-60.9,0.69));
        if(mat===74&&v>65){
            const d=v-76+0.012*u*u;
            if(abs(d)<2.35)c=light(0x51271c,edge(d-1.6));
        }
    }
    const rim=min(1,max(0,(1.67-weight)*1.54));
    return mix(c,0x24111c,rim*rim*(mat===178?0.53:0.26));
}

export function lordBritish(source,n,palette,pose=projection(466,n)){
    const {x,y,s,c,turned}=pose,back=turned||n<16;
    const across=(a,b)=>(a-x)*c-(b-y)*s;
    const down=(a,b)=>(a-x)*s+(b-y)*c+26;
    const head=profileFor(23,back,royalHead);
    return figure(source,466,n,palette,{
        dye(a,b,k){
            const u=across(a,b),v=down(a,b);
            if(k===15)return 118;
            if(v<50&&abs(u)<14&&v>31)return 121;
            return k;
        },
        profile(a,b,covered){
            const u=across(a,b),v=down(a,b);
            if(v>56)return;
            const ink=head(u,v);
            if(ink>=0)return ink;
            if(covered<0.575)return;
            if(turned&&abs(u)>18&&v>30)return;
            if(n===1&&a>36&&b>6)return;
            if([2,3,7,8,9,24].includes(n)&&u>20)return;
            if([19,23,25].includes(n)&&u<-15&&v>29)return;
            const neck=turned?34:36+min(8,0.012*u*u);
            if(v<neck)return -1;
            if(v<neck+0.92)return 0x2b1a22;
        },
        costume(a,b,mat,color,value,weight){
            return cloth(across(a,b),down(a,b),mat,color,value,back,turned,weight);
        }
    });
}
