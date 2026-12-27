// SPDX-License-Identifier: GPL-2.0-or-later
import {lordBritish} from './regalia.mjs';
import {bareFace,light,mix,outline,steel} from './portraits.mjs';
import {civilianArt,projection} from './residents.mjs';
import {townDye,townCloth} from './townsfolk.mjs';
import {figure} from './figures.mjs';

export const court=new Map([
    [23,466],[24,445],[64,464],[25,467],[65,473],
    [70,456],[71,473],[43,451],[41,456],[200,469],
    [67,452],[34,452],[68,265],[72,452],[73,265]
]);

const {abs,cos,sin,max,min,hypot,exp,tanh}=Math;
const bell=(x,r)=>exp(-((x/r)**2));
const edge=d=>24*bell(d+0.85,0.62)-33*bell(d,0.73)-10*bell(d-1.3,1.5);
const ramp=([a,b,c],t)=>t<0.52?mix(a,b,t/0.52):mix(b,c,(t-0.52)/0.48);
const pearl=[0x4c4247,0xc9bfb4,0xfffcf2],silver=[0x38353e,0x908886,0xede5db];
const chestnut=[0x291211,0x73351e,0xc67437],dark=[0x0d0b14,0x241a1d,0x50454b];
const gold=[0x552607,0xc48520,0xffeb86],red=[0x370d1b,0xab2031,0xf34e40];
const sage=[0x141a13,0x384529,0x788853],plum=[0x290d2a,0x712761,0xc565a7];
const blue=[0x101639,0x264699,0x6e9eea],russet=[0x241412,0x5d301e,0xad6030];
const hair=new Map([[24,pearl],[64,[0x38190c,0x885125,0xe4a968]],[70,chestnut],
    [43,dark],[41,dark],[200,[0x0c0c13,0x282029,0x645360]],[67,silver],
    [34,silver],[68,silver],[72,dark],[73,chestnut]]);
const women=new Set([34,41,67,70,72,200]);
const bob=outline(-13,30,-15,16,-5,15,4,12,10,17,16,22,13,34,10,39,7,37,
    7,29,3,31,1,36,0,32,0,27,-3,22,-7,26,-11,25,-11,28,-13,30);
const fall=outline(1,25,12,18,13,26,14,34,18,42,15,42,13,39,16,45,11,48,
    10,44,8,42,11,48,5,51,4,45,3,43,2,47,-2,48,4,40,3,35,6,31,1,25);
const hood=outline(-15,34,-17,23,-11,18,-5,12,2,12,11,12,15,25,19,42,15,46,
    7,47,-4,46,-13,48,-17,44,-15,40,-15,34);
const whiskers=outline(-13,34,-10,36,-5,34,-1,35,1,31,7,29,10,34,
    15,39,10,45,8,49,3,48,3,52,-1,51,-8,55,-12,51,-16,50,-17,45,-21,39,-13,34);
function head(npc,x,y,back){
    const dye=hair.get(npc),lady=women.has(npc);
    const spot=(u,v,w,h)=>bell(x-u,w)*bell(y-v,h);
    const dx=x+(back?-1:5),t=dx-3.9*tanh(dx*0.33)*sin((y-17)*0.16)+0.62*sin(0.32*x+0.46*y);
    const curl=sin(1.63*x+1.6*cos(y*1.25))*cos(1.37*y);
    const strands=npc===70||npc===73?0.17*curl+0.07*cos(t):0.12*cos(t*1.45)+0.069*sin(2.88*t)+0.04*sin(t*0.73);
    const shine=spot(-2,20+0.025*x*x+1.63*strands,12,5.4);
    const side=spot(back?0:9,34,back?12:5,13);
    const h=ramp(dye,0.14+0.76*shine+0.35*side+strands);
    const dome=hypot(x/13,(y-26)/12.8);
    let c=back?-1:bareFace(x,y,lady);
    if(c>=0){
        if(npc===200)c=mix(c,0x4e1e12,0.52);
        if([24,68,34,67].includes(npc))c=light(c,14-19*spot(-3.9,33,1.7,0.71));
        if(lady)c=mix(c,npc===200?0xb72324:0xaa3430,1.27*spot(-8.4,37.4,2.03,0.84));
        if(npc===72||npc===70||npc===67){
            const d=y-37.9+0.16*(x+8.7)**2;
            c=mix(c,0x571917,1.14*bell(d,1.11)*bell(x+8,3.1));
            c=mix(c,0xffdeb7,0.92*bell(d+0.22,0.52)*bell(x+8,2.6));
        }
    }
    if(npc===24){
        const rim=max(x-1.7+0.029*(y-32)**2,22-y+0.036*(x+6)**2);
        if(back||y<34.5||x>1||x<-12){
            if(hood(x,y)&&!(!back&&rim<0&&x>-12.5)&&!(!back&&y>34.5-0.023*(x-3)**2&&x<10)){
                const fold=0.41+0.53*shine+0.17*side+0.055*cos(x*0.74-y*0.15);
                const clasp=hypot(x+5,1.17*(y-18.1));
                if(!back&&clasp<2.94)return clasp>2.24?light(0xe3a444,-15*(y-18)):ramp(red,0.55-0.19*(x+5));
                if(!back&&rim<1.54)return ramp(pearl,0.57+0.23*curl);
                return light(ramp(sage,fold),edge(back?y-41+0.02*x*x:rim-2.46));
            }
        }
        if(!back&&whiskers(x*1.1,y+1.5)){
            const lip=y-37.8+0.08*(x+8.7)**2;
            let b=ramp(pearl,0.58+0.24*spot(-4,44,12,6)+0.073*curl+0.085*cos(x*1.43+0.28*y));
            b=mix(b,0x542518,1.28*bell(lip,1.01)*bell(x+8,3.5));
            return light(b,edge(y-36-0.1*(x+8)**2)*bell(x+8,5));
        }
        if(!back&&c>=0){
            c=mix(c,0xf5efe1,1.15*spot(-7,28.95,3.51,0.7));
            c=light(c,-23*spot(-7.1,31.12,2,0.67));
        }
        return c;
    }
    if(npc===64){
        const helm=steel(x,y,back);
        if(helm>=0){
            const trim=y-(back?30-0.014*x*x:22+0.019*(x+6)**2);
            if(abs(trim)<0.95)return light(0xc29645,-39*trim);
            if(!back&&hypot(x+5.9,y-20)<1.67)return 0xa72426;
            return light(helm,edge(trim+1.2)+edge(trim-1.24));
        }
        if(back)return -1;
        if(y<29&&dome<1)return h;
    }
    const long=lady&&![34,67].includes(npc);
    const nape=back&&(dome<1||y>22&&y<(long?48:38)+1.37*sin(1.46*x)&&abs(x)<12.8+1.14*sin(y*0.43));
    if(npc===67&&hood(x,y)){
        const hem=max(x-1+0.039*(y-34)**2,22-y+0.04*(x+5)**2);
        if(back||hem>0||x<-12.2)return light(ramp(pearl,0.63+0.31*shine+0.092*cos(0.72*x+0.18*y)),
            edge(back?y-41+0.027*x*x:hem-2.24));
    }
    if(npc===68||npc===70||npc===72){
        const band=y-(back?29:22)+0.026*(x+(back?0:4))**2;
        if(abs(x)<14.3&&dome<1.095&&band<1.2){
            if(npc===70){
                const weave=cos(1.33*(x+y))+sin(1.49*(x-y));
                return band<-2.4?ramp([0x3b2823,0x947563,0xdbc3ab],0.28+0.36*shine+0.14*weave):
                    light(0x9ba4dd,-22*band+edge(band-0.47));
            }
            if(npc===68)return light(ramp(red,0.31+0.48*shine+0.11*sin(x*0.59)),
                edge(band+3.4)+edge(band-0.55)+36*bell(band+1.7,0.62));
            if(band>-4.2)return ramp(pearl,0.81+0.15*cos(x*1.8)-0.024*band);
            if(band>-6.7&&sin(x*1.23)>-0.5)return 0xf8eacb;
        }
    }
    if(npc===43||npc===68){
        if(back&&nape)return h;
        if(!back&&dome<1){
            const line=npc===43?20.2+0.045*x*x:17.8+0.031*x*x;
            if(y<line||x>5&&y<33)return h;
            if(y<28&&c<0)return ramp([0x552818,0xb06b42,0xecaf83],0.42+0.42*shine);
        }
    }else if(npc!==64&&(back?nape:bob(x,y)||long&&fall(x,y)))return h;
    if(back)return -1;
    if([43,64].includes(npc)){
        const d=y-36.61-0.066*(x+8.22)**2;
        if(abs(d)<1.51&&abs(x+8.1)<4.87)return ramp(dye,0.27-0.09*d+0.12*cos(x*1.88));
    }
    if(npc===68||npc===67){
        const lens=hypot((x+7.4)*0.81,y-31.59);
        if(abs(lens-2.83)<0.56||y>30.3&&y<31.05&&x>-4.31&&x<4.57)return light(0xad8054,21*(32.2-y));
        if(lens<2.36&&c>=0)c=mix(c,0xbad5ef,0.13);
    }
    if(npc===41||npc===200){
        const pearl=hypot(x-1.7,y-35.6);
        if(pearl<1.15)return npc===41?0xf2c769:0xf6e0c6;
    }
    return c;
}

function dress(npc,id,u,v,mat,base,value,back,turned,weight){
    const r=abs(u),grain=sin(1.73*u+0.14*v)*cos(1.45*v);
    const rim=min(1,max(0,(1.74-weight)*1.44));
    const neck=v-(back?49-0.023*u*u:52-0.47*abs(u+2));
    let c=townCloth(id,u,v,mat,base,value,back,turned,weight);
    if(npc===24){
        if(mat===102||mat===31||mat===134){
            const fold=cos(u*(0.81-0.003*v)+sin(0.12*v+0.3*u));
            c=ramp(sage,mat===102?(118-value)/11:0.37);
            c=light(c,8*fold+3*grain-21*bell(u,10)*bell(v-47,8));
            if(!turned&&v>45&&v<116&&r<15){
                const seam=back?neck:abs(u+2)-1.4;
                c=light(c,edge(seam)+edge(seam-2.6));
                if(abs(seam)<0.78)c=ramp(gold,0.48+0.17*grain);
                if(abs(v-74+0.018*u*u)<1.63)c=light(0x694525,23*sin(1.8*u));
            }
        }
        if(mat===178&&v>90)c=mix(c,0x40221b,0.74);
    }else if(npc===64){
        if(mat===118){
            const ridge=cos(0.62*u+0.15*v);
            c=mix(base,0x485575,0.23*bell(value-126,3.3));
            c=light(c,14*ridge+22*bell(value-121,0.81)-22*bell(value-125,1.51));
            if(!turned&&v>48&&r>11&&v<86)c=light(c,edge(v-58+0.065*(r-17)**2)+edge(v-72));
        }
        if(mat===16||mat===1){
            c=ramp(mat===1?gold:red,(mat===1?14-value:30-value)/11.2);
            c=light(c,4*grain+8*sin(u*0.52+0.09*v)+edge(v-73+0.017*u*u));
        }
        if(v<56&&r<14)c=light(c,edge(neck)+edge(neck+3.3));
    }else if(id===265){
        if(mat===178&&v<57&&r<20){
            c=ramp(npc===68?plum:russet,0.46+0.014*u+0.11*cos(0.57*u));
            if(abs(neck)<3.51&&r<16)c=ramp(npc===68?pearl:gold,0.74-0.06*neck+0.12*sin(1.93*u));
            c=light(c,edge(neck-3.2));
        }
        if(mat===16)c=mix(c,ramp(npc===68?plum:russet,(30-value)/9),0.74);
        if(mat===102&&r>10&&v<81)c=light(c,edge(v-70)+4*grain);
    }else if(id===452){
        if(mat===148){
            c=mix(c,ramp(npc===67?pearl:npc===34?plum:sage,(162-value)/14),0.84);
            if(abs(neck)<2.25&&r<14)c=ramp(npc===34?gold:pearl,0.73-0.12*neck);
            c=light(c,edge(neck-2.2)+edge(neck+2.1));
        }
        if(mat===102){
            if(npc===34)c=mix(c,ramp(plum,(117-value)/13.1),0.56);
            if(!back&&npc!==34&&r<11+0.11*(v-73)&&v>71&&v<116){
                c=ramp(pearl,0.72+0.093*cos(u*0.78)-0.2*bell(v-72,3.7));
                c=light(c,edge(v-111+0.014*u*u)+4*grain);
            }
        }
    }else{
        if(npc===43&&mat===74)c=mix(c,ramp(sage,(87-value)/11),0.88);
        if(npc===70&&mat===74)c=mix(c,ramp(sage,(87-value)/11),0.72);
        if(npc===200&&mat===88)c=mix(c,ramp([0x33182c,0x8a425e,0xd89297],(102-value)/11),0.57);
        if(v<60&&r<16&&abs(neck)<3.13&&mat!==178){
            const trim=npc===70?pearl:gold;
            c=light(ramp(trim,0.71-0.08*neck+0.12*sin(u*2.18)),edge(neck+2.45));
        }
        if(npc===41&&!back&&v>47&&v<64&&r<12){
            const d=v-60+0.049*(u+1)**2;
            if(abs(d)<1.35)c=light(0xe4b04b,35*cos(u*1.85)-27*d);
        }
        if(npc===200&&mat===178)c=mix(c,0x4e1e12,0.52);
    }
    return mix(c,0x1e1419,rim*rim*0.21);
}

// The bells, hands and three juggling balls have independent outlines.
// Keep the original hat silhouette and follow the face under its brim.
function fool(source,n,palette){
    const front=n>=16&&(n<=26||n>=30);
    const dx=n===30?12:0,dy=[17,18,23,25,31].includes(n)?-4:0;
    return figure(source,467,n,palette,{
        dye(a,b,k){return k===250?25:k===15?118:k},
        profile(a,b,covered){
            if(!front||covered<0.63)return;
            const x=a-dx-33,y=b-dy-39,u=(x-y)*Math.SQRT1_2,v=(x+y)*Math.SQRT1_2+26;
            const band=v-24-0.025*(u+3)**2;
            if(band<-4.5||v>44||abs(u)>14)return;
            if(band<1.21)return light(ramp(gold,0.71+0.22*cos(0.63*u)),edge(band)+edge(band+3.6));
            if(u>3&&v<38&&u<11.5+sin(v*0.67))
                return light(ramp(gold,0.6+0.17*cos(1.4*u+sin(v*0.46))),edge(u-4));
            if(hypot(u+8.67,v-39.7)<1.98)return light(0xdb4751,21*(40-v));
            const c=bareFace(u,v,false);
            if(c>=0){
                const tongue=hypot((u+9.4)/2.11,(v-39.1)/2.63);
                if(tongue<1)return light(0xe45664,18*(39-v));
                if(abs(v-36.6-0.071*(u+8)**2)<1.21&&abs(u+8)<4.7)return 0xbf7a22;
                return light(c,7-20*bell(v-25,2.21));
            }
        },
        costume(a,b,mat,base,value,weight){
            let c=base;
            const d=cos(0.25*a-0.31*b+1.2*sin(0.17*b));
            if(mat===59)c=ramp([0x09210b,0x23722a,0x8add32],(73-value)/12.3);
            if(mat===16)c=ramp(red,(30-value)/11);
            if(mat===1)c=light(ramp(gold,(14-value)/11.6),17*cos(a*1.06+0.79*b));
            if(mat===59)c=light(c,7*sin(a*1.8)*sin(b*1.79)+14*bell(value-63,0.89));
            if(mat===118)c=mix(base,0x302438,0.4);
            if(mat===88||mat===74)c=light(c,28*bell(value-(mat===88?91:78),0.91));
            return light(c,8*d-32*max(0,1.55-weight));
        }
    });
}

// The winged councillors turn their heads toward the viewer. Their
// brow and eye positions stay fixed relative to the original headband.
export function councillor(source,npc,n,palette){
    const wislem=npc===65,front=n>=16&&n<=22;
    const quan=npc===185,runeb=npc===184;
    const skin=quan?[0x370911,0xab1528,0xff6641]:runeb?[0x27071a,0x881232,0xed453b]:
        wislem?[0x380913,0xa91921,0xff6340]:[0x2b0614,0x8a1021,0xe83f38];
    return figure(source,473,n,palette,{
        dye(a,b,k){return k===15?118:k},
        profile(a,b,covered){
            if(!front||covered<0.61)return;
            const x=a-55,y=b-(n===17?57:53),r=abs(x);
            if(y<-21||y>16.5-0.094*x*x*bell(y-17,5)||r>15.92-0.56*max(0,y-1))return;
            const q=y+0.014*x*x;
            if(q<-6&&r<15){
                if(quan||runeb){
                    const h=y+(quan?9:12)+(quan?0.071:0.21)*(r-9)**2;
                    const w=(16-r)*(quan?0.39:0.56);
                    if(r>8&&abs(h)<w)return light(quan?0xc77333:0xf6c56a,-27*h+11*cos(3.1*r));
                    return ramp(skin,0.31+0.58*bell(x+3,9)*bell(q+13,5)-0.15*bell(q+6,2));
                }
                if(wislem){
                    const horn=y+11+0.086*(r-8)**2;
                    if(r>8&&abs(horn)<(16-r)*0.35)return light(0xed9a48,18-28*horn);
                    return ramp(skin,0.39+0.55*bell(x,9)*bell(q+12,4.8)-0.18*bell(q+6,1.35));
                }
                const d=q+10;
                if(abs(d)<2.27)return light(ramp(gold,0.67+0.19*cos(x*0.56)),edge(d-1.32)+edge(d+1.72));
                if(abs(x)<2&&d<-3.08)return 0xffda71;
            }
            const eye=y-0.45+0.33*(r-7);
            const socket=hypot((r-7)/4.1,eye/2.68);
            if(socket<1.2){
                if(socket>0.73)return light(0x340814,9*eye);
                if(abs(r-7.1)<0.59)return 0x201114;
                return light(quan?0xb66c24:runeb?0x53c941:wislem?0xe8941d:0x73aa37,
                    13*eye+102*bell(r-8.1,0.68)*bell(eye+0.61,0.68));
            }
            const bite=y-9.3-0.032*x*x;
            if(abs(r-5.5)<1.33-0.25*bite&&bite>-0.51&&bite<3.9)return light(0xf3ca8d,-29*bite-32*abs(r-5.4));
            if(abs(bite)<1.29&&r<7.3)return bite<0&&r<4?0xab7058:0x380915;
            const plane=0.31+0.34*bell(r-10,4.2)*bell(eye-4,2.14)+0.24*bell(x,2.8)
                +0.23*bell(eye+3.8,1.1)+0.21*bell(y-13,2.31)*bell(x,5.64);
            return light(ramp(skin,plane),edge(eye+3.1)-63*bell(r-2.2,1.14)*bell(y-5.3,1.47));
        },
        costume(a,b,mat,base,value,weight){
            const x=a*0.85-b*0.526,y=a*0.526+b*0.85;
            const fold=cos(0.37*x+0.084*y+1.85*sin(0.067*y));
            let c=base;
            if(mat===16){
                c=ramp(skin,(30.7-value)/10.8);
                c=light(c,15*bell(value-23.1,0.85)-22*bell(value-26.47,0.72));
            }
            if(mat===1)c=ramp(wislem?gold:[0x552109,0xcd932e,0xffedaa],(14.6-value)/11.2);
            if(mat===148||mat===118)c=mix(c,0xe9c6a2,0.18);
            return light(c,9*fold+3.4*sin(x*2.4)*cos(1.41*y)-33*max(0,1.5-weight));
        }
    });
}

export function courtArt(source,npc,n,palette){
    const id=court.get(npc);
    if(npc===23)return lordBritish(source,n,palette);
    if(npc===25)return fool(source,n,palette);
    if(id===473)return councillor(source,npc,n,palette);
    const art=civilianArt(id,n,{
        npc,townPose:true,longHair:women.has(npc),
        portrait:(x,y,back)=>head(npc,x,y,back),
        dyeMap:(u,v,k,back)=>{
            if(npc===24&&k===0&&v>42&&v<93&&abs(u)<12)return 115;
            return townDye(id,u,v,k,back);
        },
        dress:(...args)=>dress(npc,id,...args)
    });
    if(npc===24){
        const sample=art.profile,{x,y,s,c,turned}=projection(id,n);
        art.profile=(a,b,covered)=>{
            const u=(a-x)*c-(b-y)*s,v=(a-x)*s+(b-y)*c+26;
            if(!turned&&n%16<14&&abs(u)>17&&covered>0.574){
                if(u>0&&[1,3,7,9,24].includes(n)||u<0&&[19,23,25].includes(n))return;
                const line=39+0.33*abs(u)+0.081*max(0,abs(u)-16)**2;
                if(v<line)return -1;
                if(v<line+1)return 0x191a15;
            }
            return sample(a,b,covered);
        };
    }
    return figure(source,id,n,palette,art);
}
