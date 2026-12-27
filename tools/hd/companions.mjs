// SPDX-License-Identifier: GPL-2.0-or-later
// Local coordinates are 4x display pixels along the shoulders and spine.
// Use the crown as the origin, including on frames with a raised hand.
import {light,mix} from './portraits.mjs';

const {abs,exp,hypot,min,max,sin}=Math;
const bell=(x,w)=>exp(-((x/w)**2));
const rearOffsets=new Map([
    [721,[0,1,2,2,1,1,5,0,0,5,0]],
    [989,[0,0,0,0,0,2,5,0,0,5,0]],
    [465,[0,0,1,0,,,,0,0,4,0]],
    [487,[0,1,0,2,0,1,4,0,0,5,0]],
    [488,[0,1,0,2,0,0,4,0,0,5,0]],
    [489,[0,0,0,0,,,,0,0,3,0]],
    [490,[0,1,0,2,,,,0,0,4,0]],
    [462,[0,1,1,1,0,1,4,0,0,5,0]],
    [454,[0,1,0,0,,,,0,0,6,0]],
    [452,[0,1,0,0,,,,0,0,6,0]],
    [460,[0,0,0,0,0,0,2,0,0,3,0]],
]);
export const partyMember=id=>rearOffsets.has(id);
export function crown(id,n) {
    const avatar=id===721||id===989;
    if (n<=10) {
        const y=rearOffsets.get(id)[n];
        if (y===undefined) return;
        if (id===460) return [13,y*4+1];
        const x=id===465 && (n===1||n===3||n===7||n===8)?-4:0;
        return [x,y*4];
    }
    if (avatar && n===14) return [id===721?32:28,28];
    if (avatar && n===15) return [28,id===721?4:0];
    if (avatar && n===30) return [32,20];
    if (avatar && n===31) return [id===721?32:28,0];
    if (n<16||n>26) return;
    if (id===460) return [[16,18,20,21,22].includes(n)?5:1,13];
    if (id===452||id===454) return [n===25?8:0,0];
    if (n===21) return [0,avatar?8:4];
    if (n===24 && id!==989 && id!==489 && id!==490) return [0,4];
    return [0,0];
}

// A single bevel with a warm lower reflection, sized for a brooch or
// belt fitting. Small glints read better than a solid ring at game size.
function clasp(c,x,y,r,gem) {
    const d=hypot(x,y);
    if(d>r+0.85)return c;
    if(d>r)return 0x321915;
    if(d>r*0.54)return mix(0x86461c,0xffe190,0.49-(x+y)*0.32/r);
    return mix(gem,0xffeb9f,bell(x+0.42,0.73)*bell(y+0.46,0.64));
}

// Recessed seams, the narrow lit lip and a soft shadow below the hem.
const binding=d=>22*bell(d+1.2,0.68)-40*bell(d,0.75)-14*bell(d-1.4,1.8);
export function dress(id,n,x,y,mat,c) {
    const back=n<16, avatar=id===721||id===989, boy=id===489;
    const metal=mat===118 && (avatar||id===488||id===462);
    if(boy) {x/=0.79;y/=0.79;}
    // A sleeved arm can swing in front of the chest. Carry the glint
    // around the sleeve and never paint a belt or baldric on the plate.
    if(metal) {
        const k=abs(x)-14+0.14*(y-53);
        const rim=y-57+0.043*k*k;
        const guard=bell(k,7.8)*bell(y-54,11);
        const edge=bell(y-90,9)*bell(abs(x)-8,6);
        const cuff=y-74+0.05*(abs(x)-15)**2;
        c=light(c,guard*(1.6*binding(rim)+26*bell(rim+2,0.57))
            +1.8*binding(cuff)*bell(abs(x)-16,5.2)
            +edge*1.8*binding(y-91+0.055*(abs(x)-8)**2));
        if(!back && y<55 && y>40 && abs(x-12)<6 && n<=18)
            c=clasp(c,x-(n===17?14:n===18?9:12),y-49,1.2,0x593519);
        return c;
    }
    if(avatar && mat===16) {
        if(back) {
            const t=(x+0.5)/(0.57+y*0.006);
            const ripple=y-84+0.016*x*x+1.2*sin(t*0.34);
            const folds=18*bell(t+12,3.4)-29*bell(t+7,2.5)+20*bell(t-0.7,4.4)
                -19*bell(t-6.6,2.3)+10*bell(t-11,3);
            c=light(c,folds*bell(y-66,32)+binding(ripple)*bell(x,18));
            if(abs(ripple+2)<0.55)c=mix(c,0xd98643,0.52);
            return c;
        }
        c=light(c,binding(y-49+0.019*x*x-0.32*x));
    }
    const lean=n===17?2:n===18?-2:0;
    const u=x-lean, bias=back?0:0.21, v=y-bias*u;
    if(avatar && mat===31 && abs(u)<15) {
        const lapel=u+6+0.27*(v-54);
        c=light(c,0.55*binding(lapel)*bell(v-54,10)+binding(v-50+0.014*u*u)
            +binding(v-78+0.023*u*u));
        // A small ankh suspended under the cloak. An arm crossing the
        // chest hides it naturally because it only touches ochre cloth.
        if(!back && v>48 && v<65){
            const h=v-54, a=lapel-0.5;
            const d=min(abs(hypot(a,h*0.82)-1.7),
                hypot(a,max(0,2-h,h-8)),hypot(max(0,abs(a)-3.4),h-3.2));
            if(d<1.16)c=mix(c,0x381809,0.68);
            if(d<0.57)c=mix(0xd29335,0xffed9d,bell(a+0.4,1.1));
        }
    }
    if (avatar && !back && (mat===16||mat===31))
        c=clasp(c,u-7.7,v-45.2,2.28,0x711117);
    if(id===465 && mat===134) {
        const boot=y-99+0.14*x+0.027*(abs(x)-8)**2;
        c=mix(c,0x301b13,0.29*bell(y-82,20)+0.49*min(1,max(0,(boot+1)/2)));
        c=light(c,binding(boot)+binding(boot-4)*0.66);
    }
    if(abs(u)>20||y<34||y>105)return c;
    const bard=id===465, ranger=id===487||id===460, knight=id===488, healer=id===490;
    if(id===462) {
        if(mat===134) {
            const edge=v-49+0.036*(u+4)**2;
            c=mix(c,0xd3ba8a,0.30);
            c=light(c,binding(edge)+binding(v-65+0.018*u*u)
                +13*bell(u+7,3)-21*bell(u-5,2.7));
            if(!back)c=clasp(c,u+5,v-49,2.35,0x9b2422);
        }
        if(mat===16 && !back)c=clasp(c,u+4,v-69,2.45,0x572019);
        return c;
    }
    if(id===452||id===454) {
        const julia=id===454;
        if(mat===148) {
            const lace=v-50+0.042*(u+3)**2;
            c=mix(c,0xffefdc,0.18+0.18*bell(lace,3));
            c=light(c,binding(lace)+0.68*binding(lace-3)+12*bell(u-2,3));
        }
        if(julia && mat===178 && v>46 && v<69 && abs(u)<13) {
            const seam=u+4-0.13*(v-56);
            c=mix(c,0x401c18,0.45);
            c=light(c,binding(seam));
            if(!back) for(let j=0;j<3;j++) c=clasp(c,seam-2,v-52-4*j,1.14,0xae652c);
        }
        if((julia?mat===31:mat===102||mat===209) && v>60) {
            const d=(u+3)/(1+0.017*(v-64));
            c=light(c,binding(v-66+0.014*u*u)+18*bell(d-1.8,2.5)-26*bell(d+2,1.5)
                +12*bell(d+6,2.5)-17*bell(d-6,2));
        }
        return c;
    }
    if((bard||knight||ranger||healer) && mat===178 && y<62) {
        // A fitted leather cowl, with a rolled edge over the tunic.
        const hem=v-(back?53:55)+0.024*(u+3)**2;
        const deep=bard?0x69260f:ranger?0x663215:knight?0x762a13:0x633121;
        c=mix(c,deep,0.24+0.19*bell(hem-1,1.7));
        c=light(c,binding(hem)+0.76*binding(hem+4)+13*bell(hem+2,1.2));
        if(!back && abs(u)<13 && !healer)
            c=clasp(c,u+5,v-51,2.02,ranger?0x264b31:knight?0x991d22:0x50675a);
    }
    const textile=bard?(mat===134||mat===102):ranger?mat===59:knight?mat===16:
        boy?(mat===1||mat===134):healer&&mat===102;
    if(!textile || abs(u)>16||v<41)return c;
    const line=u-0.16*(y-58)+4;
    const fold=0.16*(v-68);
    if(ranger)c=mix(c,0x325622,0.25);
    if(healer)c=mix(c,0x493735,0.19);
    c=light(c,binding(line)*bell(v-58,11)
        +(13*bell(u-5-fold,2.3)-20*bell(u-2-fold,1.6)-15*bell(u+7+fold,1.8))*bell(y-81,15));
    const hem=v-(healer||bard?91:boy?69:79)+0.021*u*u;
    if(abs(hem)<4)c=light(c,binding(hem));
    if((healer||ranger||knight) && abs(hem+2)<0.63)c=mix(c,healer?0xb3a377:0xf9bf63,0.72);
    const belt=v-(boy?62:67)+0.021*u*u;
    if(abs(belt)<3.05){
        c=mix(0x291915,0x92542b,bell(belt+1.2,1.6));
        if(!back)c=clasp(c,u+3.8,belt,2.2,0x553321);
    } else if(!back&&v<65&&(bard||ranger||boy)){
        const l=u-9+1.12*(v-48);
        if(abs(l)<2.65)c=mix(0x391f12,0xb67b44,bell(l+0.72,1.24));
    }
    return c;
}

// Iolo's sleeve shares its dyes with the coat. Follow shoulder, elbow
// and hand in source pixels, before any of Exult's reflected views.
const sleeves={
    0:[15.5,8.8,19,12.1,23.7,11.6], 2:[14.6,9,20.1,8,19.6,2.9],
    3:[13.9,8,19,6.2,15.8,1.6], 7:[13.7,7.8,16,7,11.9,3.1],
    8:[14,8.6,17.8,11.5,20.8,8.5], 9:[14.9,10.7,12.7,5.7,6,2],
    10:[15.3,8.5,17.7,11,21,10.1],
    16:[15.4,7.6,18.1,11.3,17.2,15.3], 17:[14.9,6.8,18.1,6.6,21.1,9.2],
    18:[14.1,8.2,16,12.2,11.3,16], 19:[14.1,8.2,16,12.2,11.3,16],
    23:[15.8,10.8,10,10.4,5.9,13.3], 24:[10.4,10.7,16.4,9.8,21,3.3],
    25:[12.6,10,11.8,14.4,7,18.9], 26:[15.7,7.9,17.4,11.4,16,16]
};
export function sleeve(n,x,y,cloth) {
    const pose=sleeves[n];
    if(!pose)return cloth;
    const [a,b,c,d,e,f]=pose;
    const arm=(a-c)*(x-c)+(b-d)*(y-d);
    const fore=(x-c)*(e-c)+(y-d)*(f-d);
    const upper=arm*hypot(e-c,f-d)>fore*hypot(c-a,d-b);
    const dx=upper?c-a:e-c, dy=upper?d-b:f-d;
    const length=hypot(dx,dy);
    const t=((x-c)*dx+(y-d)*dy)/length;
    const side=((y-d)*dx-(x-c)*dy)/length;
    const r=hypot(side,upper?max(0,-t-length,t):max(0,-t,t-length));
    const palm=fore/hypot(e-c,f-d)-hypot(e-c,f-d);
    const across=((y-f)*(e-c)-(x-e)*(f-d))/hypot(e-c,f-d);
    const hand=min(hypot(palm*0.84,across*1.14),
        hypot(palm+0.22,(across+0.87)*1.25)+0.64);
    const radius=upper?1.57:1.47-0.39*min(1,t/length);
    if(r>radius+0.72 && hand>1.72)return cloth;
    const shadow=mix(cloth,0x22110b,0.55*bell(r-radius,0.52));
    const cuff=t-length+1.68;
    const lit=bell(side+0.56,1.12);
    let color=mix(0x422316,0xb77948,lit*(upper?0.80:0.89));
    color=light(color,9*bell(t-0.22,0.52)-23*bell(t+0.63+0.24*side,0.28)
        +11*bell(t+1.12+0.24*side,0.41)-8*bell(t+1.77+0.08*side,0.39));
    if(!upper && abs(cuff)<0.79) {
        color=mix(0x2b1711,0x7e3d1a,lit);
        if(abs(cuff)>0.49)color=light(color,36*lit);
        if(hypot(cuff,side+0.26)<0.24)color=0xe6b667;
    }
    color=mix(shadow,color,(radius-r)*2.2);
    if(hand<1.55) {
        const skin=mix(0x66351e,0xd29164,bell(x-e+0.47,1.23)*bell(y-f+0.5,1.28));
        const creases=-27*bell(across+0.54,0.11)*bell(palm+0.2,0.52)
            -19*bell(palm-0.48,0.13)*bell(across-0.5,0.54);
        color=mix(color,light(skin,creases),(1.32-hand)*3.6);
    }
    return mix(cloth,color,min(1,(hypot(x-a,y-b)+0.25)*0.47)*(n===2||n===3?0.54:0.90));
}
