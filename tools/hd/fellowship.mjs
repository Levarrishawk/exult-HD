// SPDX-License-Identifier: GPL-2.0-or-later
import {light,mix,outline,bareFace} from './portraits.mjs';
import {figure} from './figures.mjs';
import {civilianArt,projection} from './residents.mjs';
import {townDye,townCloth} from './townsfolk.mjs';
import {batlinHead,batlinRobe} from './batlin.mjs';
import {councillor} from './court.mjs';

// Each dedicated body uses one portrait, even when several actors play
// the part. In particular the two sets of four travellers have different
// NPC numbers, and the second Batlin uses 403 in place of 482.
export const storyBodies=new Map([[482,26],[403,26],[881,275],[882,276],[506,273],[805,274]]);
export const fellowship=new Map([
    [81,448],[250,318],[251,318],[167,455],[185,473],
    [202,451],[156,452],[63,452],[184,473],[246,318]
]);

const {cos,sin,exp,abs,hypot,max,min,tanh}=Math;
const bell=(x,w)=>exp(-((x/w)**2));
const ramp=([a,b,c],t)=>t<0.5?mix(a,b,t*2):mix(b,c,t*2-1);
const gold=[0x59310b,0xca8624,0xffed90],ruby=[0x380917,0xa71b26,0xff6358];
const ink=[0x130f19,0x302325,0x70585a],hazel=[0x291910,0x764727,0xce9252];
const honey=[0x502613,0xb76c29,0xffce73],sand=[0x46251a,0xb68757,0xf1d9a6];
const umber=[0x301812,0x774637,0xd08250],linen=[0x544942,0xd2c9b8,0xfff9ec];
const leaf=[0x102018,0x395434,0x95a150],violet=[0x270c31,0x7e2e64,0xda74ad];
const robes=[0x201719,0x67453a,0xb78b72],blue=[0x0c132c,0x1d337a,0x526ec3];
const hair=new Map([[275,ink],[276,ink],[273,ink],[81,honey],[250,sand],[251,ink],
    [167,hazel],[202,hazel],[156,sand],[63,[0x46302b,0xa97855,0xeac39a]],[246,umber]]);
const women=new Set([275,81,156,63]);
const curls=new Set([275,81,156,63,202]);
const fringe=outline(-13,30, -16,18,-8,15, 6,10,12,20, 15,26,12,34,
    9,40,5,37, 7,28,2,32, 0,35,-0.8,33, -1,27,-4,24,
    -6,26,-8,24, -11,29,-11,25, -12,26,-13,30);
const backCut=outline(-13,31, -15,17,-5,14, 8,11,13,20, 15,31,11,37,
    7,41,3,39, -4,42,-10,38, -13,36,-13,31);
const waves=outline(-13,27, -17,40,-12,45, -12,41,-10,40, -9,45,-7,48,
    -7,46,-5,45, -3,49,1,49, 1,48,0,46, 4,48,8,47,
    6,46,6,43, 9,46,14,44, 11,43,12,40, 16,42,16,38, 13,33,13,27, -2,24,-13,27);
const whiskers=outline(-12,35, -15,40,-11,43, -10,46,-6,45, -1,45,3,41,
    6,38,5,32, 0,36,-5,37, -10,37,-12,35);

function leader(npc,x,y,back){
    const palette=hair.get(npc),curled=curls.has(npc),lady=women.has(npc);
    const spot=(u,v,w,h)=>bell(x-u,w)*bell(y-v,h);
    const side=npc===81?-1:npc===63?1:-5;
    const a=x+(back?side:-side);
    const ripple=sin(0.85*y+0.67*x)+0.72*cos(x*1.16-0.7*y);
    const strand=a-3.3*tanh(0.39*a)*sin((y-18)*0.14)+0.47*sin(0.37*y+x*0.46)
        +(curled?0.93*ripple:0);
    const gloss=0.076*cos(strand*1.41)+0.046*sin(strand*3.08)+0.054*cos(0.83*strand+0.2*y);
    const sheen=spot(-2,20+0.022*x*x+1.3*gloss,12,5.5);
    const fall=spot(back?0:9,34-0.14*x,back?11:6,9);
    const h=ramp(palette,0.16+0.65*sheen+0.37*fall+gloss+(curled?0.085*ripple:0));
    let c=back?-1:bareFace(x,y,lady);
    const earring=hypot(x-2.5,1.07*(y-35.7));
    if(c>=0){
        if(npc===275||npc===276||npc===251)c=mix(c,0x521d10,npc===251?0.49:0.39);
        if(npc===246||npc===167)c=light(c,17*spot(-6,31.5,8,9));
        if(lady)c=mix(c,npc===275?0xb00934:0x9c3624,1.2*spot(-8.6,37.22,2.25,0.89));
        if(npc===202)c=mix(c,0x91471f,0.26);
        if(npc===63||npc===202||npc===250){
            const grin=y-37.6+0.13*(x+8.3)**2;
            c=mix(c,0x521f1a,bell(grin,1.2)*bell(x+8.4,3.14));
            c=mix(c,0xffe6c0,1.47*bell(grin,0.53)*bell(x+8.5,2.3));
        }
        if(npc===156){
            c=light(c,-23*spot(-7,29,3,0.76)-19*spot(-8,36.5,3.4,0.81));
            c=mix(c,0x713020,0.72*spot(-8.4,37.6,2.17,0.52));
        }
    }
    const cropped=npc===276||npc===251||npc===167||npc===250;
    const long=npc===246||npc===81;
    const curl=curled?0.58*ripple:0;
    const cut=back?backCut(x+curl,y+curl):fringe(x+curl,y+curl);
    const tail=long&&waves(x,y+(npc===81?2:0))&&(back||x>3||(x>1&&y>40)||x<-12);
    if(cut||tail){
        c=h;
        if(npc===167){
            const hairline=hypot((x+2)/8.2,(y-23.4)/9.4);
            if(hairline<1)c=ramp([0x71422b,0xc27f56,0xf5bc88],0.35+0.47*sheen-0.28*hairline);
        }
        if(npc===250)c=mix(c,0xeacda9,0.39*spot(7,28,5,9));
        if(npc===246&&y>33)c=light(c,-24*bell(x-5,2));
    }
    if(cropped&&back&&y>=39&&abs(x)<10)return -1;
    if((npc===63||npc===156||npc===275)&&y>24&&y<38+curl&&abs(x)>9.5
        &&abs(x)<14.8+curl&&!(c>=0&&x<0&&x>-12))c=h;
    if(npc===81&&y<29&&y>18&&abs(x)<13&&y<26.5+0.72*cos(x*1.5)+0.02*x*x)
        c=light(h,17+13*sin(x*1.67));
    if(npc===63&&y<23&&y>12&&hypot((x-3)/11,(y-18)/7)<1+0.06*curl)c=h;
    if(npc===275&&hypot((x-6)/8,(y-21)/7.6)<1+0.061*ripple)c=h;
    if(npc===273){
        const band=y-(back?29:25)+0.017*(x+4)**2;
        if(hypot(x/14,(y-24)/11.6)<1&&band<1.1){
            const pleat=sin(0.76*x-0.56*y)+0.4*cos(1.26*x-y);
            c=light(ramp(ruby,0.27+0.47*sheen+0.12*pleat),-41*bell(band,1)+26*bell(band+2.3,1));
        }
        const tie=x-11-0.19*(y-31)-1.14*sin(y*0.49);
        if(abs(tie)<2.85-0.09*(y-30)&&y>=27&&y<46)
            c=ramp(ruby,0.43+0.21*cos(1.61*tie)+0.11*sin(0.83*y));
    }
    if(back)return c;
    if(npc===251||npc===273){
        const t=x+8.25;
        if(npc===251&&whiskers(x,y))c=ramp(ink,0.33+0.085*ripple+0.24*spot(-6,43,5,1.9));
        const moustache=y-36.1-0.088*t*t;
        if(abs(moustache)<1.2&&abs(t)<4.8)c=ramp(palette,0.4-0.18*moustache+0.081*ripple);
        if(npc===251&&abs(t)<3.45&&abs(y-38.5+0.094*t*t)<0.86)c=0xe9bb90;
    }
    if(npc===273){
        if(c>=0&&abs(y-30+0.31*(x+6))<0.82&&x<4&&x>-13)c=0x23171c;
        if(hypot(x+10.95,y-31.1)<2.31)c=light(0x23181b,13*spot(-12,30,1.3,0.9));
        if(c>=0&&y>37&&y<39-0.09*(x+8.35)**2)c=0xffe7c8;
    }
    if((npc===273||npc===275||npc===81)&&abs(earring-1.38)<0.56)
        c=light(0xe6b54e,30*(35.6-y));
    if(npc===251&&c>=0&&y>25&&y<29.4&&abs(x+6.7)<(29.5-y)*1.02)
        c=light(0x909af5,-17*(x+6.7));
    if(npc===63&&c>=0&&abs(y-27+0.38*abs(x+6))<0.84)c=0x8286d4;
    return c;
}

function forskis(x,y,back){
    const r=abs(x),d=y+0.019*x*x;
    const horn=y-23+0.21*(r-10)**2;
    if(r>9&&r<15.7&&abs(horn)<(17.7-r)*0.57)
        return light(ramp(gold,0.54-0.19*horn),18*sin(3*r));
    if(hypot(x/12.72,(y-27)/13.7)>1&&!(r<7&&y>31&&y<43-0.086*x*x))return -1;
    const skin=[0x410c19,0xb71424,0xff6951];
    const ridge=0.37+0.45*bell(x+3.1,9)*bell(y-20+0.031*x*x,4)-0.19*bell(d-39,3);
    if(back)return ramp(skin,ridge+0.13*cos(0.53*x)*bell(y-33,7.4));
    const a=x+3.4,u=abs(a),eye=y-30+0.42*(u-5);
    const socket=hypot((u-5)/3.5,eye/1.83);
    if(socket<1.19)return socket>0.67||abs(u-5)<0.69?0x3c0915:light(0xffb538,46*eye);
    const mouth=y-37.3-0.07*u*u;
    if(abs(u-4)<0.86&&mouth>0&&mouth<2.94)return light(0xffe4bc,-27*mouth);
    if(abs(mouth)<0.86&&u<5.6)return 0x330914;
    return ramp(skin,ridge+0.25*bell(u-7,3)*bell(eye-4,1.64)+0.31*bell(eye+2.9,1.4)
        +0.22*bell(a,1.97)-0.39*bell(u-1.87,1.09)*bell(y-34,1));
}

function garment(npc,id,u,v,mat,base,value,back,turned,weight){
    let c=base;
    const x=u+(back?0:3.2),r=abs(x),pleat=u+1.34*sin(0.26*u+0.091*v);
    const weave=3.9*sin(2.44*v)*cos(2.29*u+0.21*v)+6.6*cos(0.69*pleat);
    if(npc===26){
        c=batlinRobe(u,v,mat,base,value,back,turned,weight);
    }else if(id===805){
        if(mat===16)c=ramp([0x420818,0xb11929,0xff6044],(31-value)/11.8);
        if(mat===31)c=ramp(hazel,(45.2-value)/9.1);
        if(mat===1)c=ramp(gold,(15-value)/10);
        c=light(c,4.7*sin(u*1.54+v*0.64)-28*max(0,1.8-weight));
    }else{
        if(id===451||id===452||id===455)c=townCloth(id,u,v,mat,base,value,back,turned,weight);
        if(mat===102)c=light(ramp(robes,(118-value)/8.66),weave);
        if(mat===74)c=light(ramp(blue,(87.8-value)/10),weave);
        if(mat===16)c=light(ramp(ruby,(30-value)/10.2),weave);
        if(id===881&&mat===1)c=ramp(ink,(14-value)/12);
        if((npc===275||npc===276||npc===251)&&mat===178)c=mix(c,0x4c1a10,0.36);
        if(npc===167&&mat===31)c=light(ramp(leaf,(46.2-value)/9.6),weave);
        if(npc===202&&mat===74)c=light(ramp(leaf,(87.6-value)/10),weave);
        if(npc===273&&mat===118)c=mix(c,0x191824,0.37);
        if(!turned&&mat!==178&&v>30&&v<65&&r<18){
            const mantle=npc===251?linen:npc===81?honey:npc===275||npc===63?violet:
                npc===276||npc===167||npc===156||npc===202?leaf:npc===246?hazel:npc===250?ruby:ink;
            const rim=v-(back?51:55)+(back?0.031*r*r:0.64*r);
            if(rim<2.51){
                c=ramp(mantle,0.51+0.16*cos(0.48*u)+0.17*bell(rim+2,2));
                if(!back&&r<11&&v<52-0.77*r)c=ramp(linen,0.41+0.34*bell(v-48,3.4));
                if(abs(rim)<0.91)c=light(npc===81?0xf9be4b:0x59332b,-32*rim);
            }
        }
        if(!turned&&mat===102&&r<17&&v>53){
            const seam=back?v-62+0.044*u*u:x-0.71*sin(v*0.16);
            c=light(c,-31*bell(seam,1.26)+17*bell(seam-1.73,1.16));
            const belt=v-72+0.012*x*x;
            if(abs(belt)<1.6)c=light(0x67432e,13*cos(x*2.3)-25*belt);
        }
    }
    return npc===246?c:medallion(c,u,v,mat,back,turned);
}

// The small blue V in the dialogue portraits rests on the collar.
export function medallion(c,u,v,mat,back,turned){
    const x=u+(back?0:3.2),r=abs(x);
    if(!turned&&!back&&mat!==178&&v>45&&v<64&&r<14){
        const chain=v-56.8+0.68*r;
        if(abs(chain)<0.79)c=light(0xc9a564,-34*chain+22*cos(2.63*x));
        const triangle=max(v-61+1.31*r,55-v);
        if(triangle<0.71)c=triangle>-0.64?light(0xe1ded2,18*sin(x*2.4)):
            light(0x3755aa,91*bell(x+0.7,0.93)*bell(v-56.5,1));
    }
    return c;
}

export function fellowshipArt(source,id,npc,n,palette){
    if(id===473)return councillor(source,npc,n,palette);
    const art=civilianArt(id,n,{
        npc,townPose:true,longHair:women.has(npc)&&id!==448,
        portrait:npc===26?batlinHead:id===805?forskis:(x,y,back)=>leader(npc,x,y,back),
        dyeMap:(u,v,k,back,turned)=>{
            if(id===805&&k===186)return 25;
            if(id===881&&turned&&v<61&&abs(u)<18&&k!==0)return 26;
            if(npc===26&&v<56&&abs(u)<20&&k>=178&&k<=191)return 113;
            if(id===881&&v<68&&abs(u)<19&&(k>=1&&k<15||k>=134&&k<=147))return 26;
            if(id===882&&v<58&&abs(u)<17&&k>148&&k<=162)return 26;
            return townDye(id,u,v,k,back);
        },
        dress:(...args)=>garment(npc,id,...args)
    });
    if(n===29&&[403,482,448,506,805,881,882].includes(id)){
        // These source frames extend the arms alongside the head.
        // Curve the edge of each shoulder into the surviving sleeve.
        const sample=art.profile,{x,y}=projection(id,n);
        art.profile=(a,b,coverage)=>{
            const r=abs(a-x);
            if(r<=13)return sample(a,b,coverage);
            const ink=sample(a,b,0);
            if(ink!==undefined||coverage<0.575)return ink;
            const edge=b-y+8-0.13*(r-13)**2;
            if(edge>0)return -1;
            if(edge>-0.88)return 0x24191c;
        };
    }
    if(id===506&&(n===1||n===5)){
        // In these two frames the tip above the cuff occupies only
        // diagonal samples. Restore a continuous curve at display size.
        const sample=art.profile;
        art.profile=(a,b,coverage)=>{
            if(a>40&&b<16){
                const x=a-(n===1?48:49),y=b-(n===1?15:13);
                const arc=hypot(x,y)-(n===1?5:6);
                if(abs(arc)<1.52&&(x<=0||y<0.38*x))
                    return light(0x8a8c98,-59*arc-8*y);
                if(b<=11.5)return -1;
            }
            return sample(a,b,coverage);
        };
    }
    if((id===482||id===403)&&n<27&&n%16<11){
        const sample=art.profile,{x,y,s,c}=projection(id,n);
        art.profile=(a,b,coverage)=>{
            const u=(a-x)*c-(b-y)*s,v=(a-x)*s+(b-y)*c+26;
            if(abs(u)>14&&v<54&&[0,2,10,16,18,26].includes(n)){
                const curve=38+0.035*(abs(u)-9)**2;
                if(v<curve)return -1;
                if(v<curve+1&&coverage>=0.575)return 0x291916;
                return;
            }
            return sample(a,b,coverage);
        };
    }
    return figure(source,id,n,palette,art);
}
