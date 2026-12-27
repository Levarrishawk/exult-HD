// SPDX-License-Identifier: GPL-2.0-or-later
// Iskander Ironheart, portrait 107. Shape 380 shares anatomy with 501.
// Retain every coverage sample, including the gaps in the fallen hands.
import {namedCyclops} from './giant-kin.mjs';
import {mix,light} from './portraits.mjs';
import {clamp,noise,oval} from './husbandry.mjs';

const {sin,cos,abs,hypot,exp}=Math;
const bell=(q,w)=>exp(-((q/w)**2));
const tone=(a,b,c,t)=>t<0.5?mix(a,b,t*2):mix(b,c,2*t-1);

function curls(x,y){
    const row=y*1.1+0.27*sin(2.73*x),u=x+0.54*sin(2.98*row);
    const coil=sin(5.13*u)*cos(5.37*row+1.12*sin(3.16*x));
    const t=0.26+0.122*coil+0.068*sin(8.05*x-2.28*y)+0.32*noise(2.94*u,2.22*row)
        -0.21*bell(y-2.8,0.92)+0.13*bell(y+1.25,1.41);
    return tone(0x130f15,0x543a31,0xb59276,t);
}

function face(base,x,y){
    const a=x+0.19-0.14*y,r=abs(a),v=y+0.1;
    const jaw=hypot(a/(5.14-0.098*y),(v-0.28)/5.77);
    const brow=v+1.53+0.067*a*a;
    const cheek=oval(r-2.76,v-1.61,1.79,1.22);
    const arch=bell(brow,0.52)*bell(a,3.9);
    const lip=v-3.42-0.019*a*a+0.024*a;
    let c=tone(0x4e3125,0xba906b,0xffedbb,0.2+0.38*bell(a+0.81,4.43)
        +0.21*cheek+0.23*oval(a,v-4.42,1.9,0.71)+0.19*arch-0.29*jaw**3);
    c=light(c,30*oval(a+1.39,v+2.65,2.32,1.41)-33*bell(brow+0.59,0.18)*bell(a,3.67)
        -27*oval(a-0.4,v+2.25,0.29,0.76)+15*bell(brow+0.83,0.22)*bell(a,4.12)
        -59*oval(a,v,3.26,1.31)+28*cheek-21*oval(r-2.85,v-2.53,0.44,0.83));
    // One deep-set eye. The top lid masks the upper iris in both
    // projections. The off-center highlight follows the source light.
    const lid=v-0.083*a*a+0.05*a;
    const socket=hypot(a/2.03,lid/0.84);
    if(socket<1.28){
        const ir=hypot(a+0.18,v-0.07);
        const ring=bell(ir-0.76,0.19);
        const iris=light(mix(0x3f123e,0xc339bd,ring+0.18*v),12*sin(12.24*a+6.1*v));
        let eye=mix(0xfff3d3,0x9b6669,0.41*socket**2-0.25*v);
        eye=mix(eye,iris,clamp((1.07-ir)*7.8));
        eye=mix(eye,0x130a17,clamp((0.58-ir)*8));
        eye=mix(eye,0xfffff3,1.58*oval(a+0.56,v+0.32,0.26,0.23));
        eye=mix(eye,0x391924,clamp((socket-0.91)*8.44));
        c=mix(c,eye,clamp((1.28-socket)*6.65));
    }
    if(v>0.78){
        const nostril=oval(r-0.92,v-2.19,0.49,0.24);
        c=light(c,63*oval(a+0.18,v-1.87,1.26,0.54)-117*nostril
            -74*oval(a,v-2.51,1.24,0.23)+25*oval(a+0.2,v-1.13,0.38,0.62)
            -42*oval(r-1.28,v-1.86,0.31,0.54)
            -29*bell(lid-1.01,0.167)*bell(r-1.32,1.19)+26*oval(a,v-3.72,1.58,0.24)
            -36*oval(a,v-4.04,1.55,0.19)-41*oval(r-2.33,lip,0.31,0.42));
        c=mix(c,0x492521,1.4*bell(lip,0.18)*bell(a,2.17));
    }
    c=light(c,12*(noise(4.43*x,4.21*y)-0.5));
    return mix(base,c,clamp((1.18-jaw)*4.9));
}

export function iskander(src,n){
    return namedCyclops(src,n,(old,x,y,hair,cloth,front)=>{
        const l=((old>>16)*3+(old>>8&255)*5+(old&255))/2295;
        const skin=tone(0x2b181b,0xb17c54,0xffeac4,clamp(l*1.08));
        let c=mix(old,skin,0.68);
        if(cloth){
            const thread=sin(3.43*x+0.62*y)+0.47*cos(5.84*y-0.97*x);
            c=light(mix(c,tone(0x241b1a,0x72523f,0xc3a784,l),0.36),7*thread);
        }
        if(hair)c=mix(c,curls(x,y),0.72);
        if(front){
            const dx=x-10.06,dy=y-17.28;
            const u=0.91*dx-0.33*dy,v=0.86*dy+0.5*dx;
            const cap=hypot((u-0.63)/4.56,(v+5.83)/3.58);
            if(cap<1.17&&v< -2.52+0.22*sin(3.67*u)+0.053*u*u){
                const trim=clamp((1.1-cap+0.057*cos(4*u+v))*6.31);
                c=mix(c,curls(u,v+6.35),trim);
            }
            if(abs(u)<6.74&&v> -3.13&&v<7.1)c=mix(c,face(c,u,v),clamp((v+3.13)*2.79));
        }
        return c;
    });
}
