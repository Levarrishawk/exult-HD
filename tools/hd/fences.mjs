// SPDX-License-Identifier: GPL-2.0-or-later
// Timber fences, rope barriers and their shared uprights. All measurements
// are in 4x display pixels, before the renderer resolves the coverage mask.
import {mix,light} from './portraits.mjs';

const {abs,cos,sin,hypot,min,max,exp,sqrt,SQRT1_2}=Math;
const clamp=t=>min(1,max(0,t));
const bell=(x,w)=>exp(-((x/w)**2));

// The other short spans and the first five post frames are low walls.
const shortFrames=[0,1,2,4,5,6,7];
export const fences=[
    [378,shortFrames],[538,shortFrames],[421],[422],[420,[5,6,7,8,9,10,11]],[713]
];

// Split oak, black stain, honey, weathered grey. End grain catches the sky.
const finish=[0x68422e,0x383539,0x9f611f,0x6d635b];
const endGrain=[0x9c6a49,0x645f5b,0xc29046,0x998c7c];
const cord=[0x95704a,0xb12224,0x28459c];

function cutFace(x,y,r,k,noise) {
    const d=hypot(x,y);
    const ring=hypot(x+1.8,y-0.8)+1.02*noise(x*0.25,y*0.25)+0.45*cos(x*0.7+y*0.4);
    const check=abs(y+0.46*x+0.6*sin(x*1.23));
    const split=clamp((x-1)/4)*bell(check,0.68)
        +clamp((-y-5)/5)*bell(x-1.4+0.23*y,0.6);
    const value=10*sin(2.14*ring)+5*cos(3.9*ring)-31*bell(ring,2)
        +26*(noise(x,y)-0.5)-91*split-(x+y)*0.86
        +31*bell(r-d-2.5,0.64)-68*clamp((d-r+2.1)/1.6);
    return light(endGrain[k],value);
}

// Across is perpendicular to the projected lift direction. The visible
// edge of each band curves around the log towards the viewer.
function post(x,y,k,timber,noise,pin) {
    const a=(x+y-28)*SQRT1_2, b=(x-y)*SQRT1_2;
    const r=13.3+0.34*sin(b*0.7)+0.28*cos(b*1.4);
    const h=sqrt(max(0,r*r-b*b)), t=a-h;
    if(abs(b)>r || a < -h || t>50.4) return -1;
    if(t<0) return cutFace(x-14,y-14,r,k,noise);
    const shine=bell(b-5.7,4.7);
    const shade=26*shine+1.28*b-23*bell(t,2.5)-34*clamp((t-30)/18)
        -43*clamp((abs(b)-r+3.8)/3)-34*bell(t-50.4,1.7);
    // One narrow wrought hoop just below the sawn end.
    if(t>2.5 && t<8.2) {
        const iron=mix(0x231b17,0xa69880,0.22+0.59*shine+0.012*b);
        const v=29*bell(t-3.8,0.52)-34*bell(t-7.6,1)-21*bell(t-2.65,0.62);
        return pin(light(iron,v+7*(noise(a,b)-0.5)),b+2.5,t-5.1,1.16);
    }
    const wood=timber(finish[k],a,b,17+k,1.15);
    return light(wood,shade-22*bell(t-8.4,1.3)-19*bell(b+6+0.3*cos(a/4),0.65));
}

function stake(x,y,k,timber) {
    const a=(x+y-16)*SQRT1_2, b=(x-y)*SQRT1_2;
    const d=hypot(x-8,y-8);
    const metal=(b,t)=>light(mix(0x553014,0xe6a339,0.44+0.45*bell(b-1,4.6)),
        69*bell(b-2.7,1.15)-37*bell(t,1.3));
    if(d<7.55) {
        if(!k) return light(0xb4875a,12*sin(3*d)-59*clamp(d-6.3)-3*a);
        return light(metal(b,8-d),55*bell(a+3,2.2)-4*a-45*clamp(d-6));
    }
    const t=a-sqrt(max(0,37-b*b));
    if(abs(b)>6 || t<0 || t>45) return -1;
    if(k && (t<5.5 || t>38))return metal(b,min(t,abs(t-5.5),abs(t-38),45-t));
    const base=k?cord[k]:timber(0x956345,a,b,16);
    return light(base,24*bell(b-2,1.64)-34*clamp((abs(b)-3)/3)-34*bell(t,2)-20*bell(t-45,4));
}

function swag(u,v,k) {
    const t=u/84;
    const offset=v-4.25-42*t*(1-t);
    const twist=cos(1.32*u+offset*0.75);
    const edge=4.1+0.38*twist-abs(offset);
    if(edge<0)return -1;
    const glint=bell(offset+1.32,1.3);
    const color=mix(cord[k],0xf4c896,glint*(k?0.16:0.25));
    return light(color,(k?10:16)*twist-52*clamp(1.55-edge)-7*offset-24*bell(min(u,84-u),5));
}

// u follows the span in either projection. Posts are 96 or 160 pixels
// apart. Each attachment shifts along the rail with its height (u-v).
// A negative cut means that the grain has split off the end of this piece.
function rail(u,v,span,k,board,cut,timber,noise,pin) {
    const top=board===0?1.35:25.8;
    const j=u-v;
    const joint=min(j+8,span-29-j);
    if(joint<0 || cut<0)return -1;
    const t=v-top+0.35*sin(u*0.106+board)+0.54*(noise(u*0.19,board)-0.5);
    if(t<0 || t>16.75)return -1;
    const lip=4.62+0.31*cos(u*0.15+board)+0.67*(noise(u*0.28,v)-0.5);
    const wear=0.72+0.44*noise(u*0.068,t*0.25+board);
    const grain=timber(finish[k],u,t,board+4*k+22,1.12);
    const shade=32*clamp(lip-t)+35*bell(t-lip,0.73)*wear-16*bell(t-lip-1.42,0.64)
        -44*clamp(1.56-t)-32*clamp((t-12)/4)-24*bell(t-16.5,0.8)
        -47*bell(max(0,joint-4),7.2)-6*board;
    let color=light(grain,shade);
    if(cut<10) {
        const chips=light(endGrain[k],22*sin(t*2.45)-44*bell(cut,1));
        return mix(color,chips,clamp((6-cut)/4));
    }
    // Square shoulders meet the post. Keep the pegs off the broken ends.
    const peg=min(u-top-16,span-32-u+top);
    return pin(color,peg,t-9.8,1.66);
}

// Broken rails retain the original openings and fallen sections. Each
// strand ends at a different length so the torn grain catches the light.
function damaged(u,v,id,n,timber,noise,pin) {
    const vertical=id===422;
    const k=(vertical?[2,3,0]:[0,1,0,2,3])[n-4];
    const low=v>22;
    const splinters=9*(noise(v*0.73,n)-0.5)+3.7*sin(v*1.9);
    const gap=(l,r)=>max(l-u+splinters,u-r-splinters*0.83);
    const plank=(v,b,cut=Infinity)=>rail(u,v,160,k,b,cut,timber,noise,pin);
    if(!vertical && n===4) {
        if(v>26)return plank(v,1,gap(72,102+1.3*(v-25)));
        const sag=bell(u-74,24);
        return plank(v-7.5*sag,0);
    }
    if(!vertical && n===6)return low?plank(v,1):plank(v,0,gap(61-1.26*v,76+0.66*v));
    if(!vertical && n===7)return low?plank(v,1,gap(79,136)):plank(v,0);
    if(vertical && n===4)return low?plank(v,1):plank(v,0,gap(45,93+0.55*v));
    if(vertical && n===6) {
        const bend=24*max(0,1-abs(u-91)/66);
        return low?plank(v-bend,1):plank(v,0);
    }
    if(vertical) {
        if(!low)return plank(v,0,gap(56,83));
        const end=plank(v,1,u-128+splinters);
        if(end>=0)return end;
        return plank(v-0.27*max(0,u-62),1,118-u+splinters);
    }
    // Two fallen planks cross the intact lower rail in opposite directions.
    const falling=n===5;
    const start=falling?15:136;
    const run=(u-start)*(falling?1:-1);
    const t=(v-run*0.51)*0.89;
    if(run>=0 && run<92+splinters && t>0 && t<16) {
        const wood=timber(finish[k],run*1.12,t,34);
        return light(wood,30*bell(t-3.8,1.25)-43*clamp(1.7-t)-31*clamp((t-12)/3));
    }
    if(low) {
        const lower=plank(v,1);
        return lower<0?-1:light(lower,-34*bell(t-15,5));
    }
    return plank(v,0,falling?gap(27,119):gap(34,125));
}

// Slender garden stakes share frames with the taller sign supports.
// Draw the leaves in lift coordinates so they wind around the stake.
function leaves(a,b,foot) {
    const s=foot?a-102:a-17;
    if(s < -6 || s>(foot?24:86)) return -1;
    const i=Math.round(s/8);
    const side=i%2===0?1:-1;
    const dx=s-8*i, dy=b*side;
    const size=foot?16:12;
    const t=dy/size;
    const v=dx+4*t+1.3*sin(t*3+i);
    if(t>0 && t<1 && abs(v)<3.65*sin(t*3.14)**0.71)
        return light(i%3===0?0x596926:0x778534,14*side-6*v+26*bell(v,0.6)-19*t);
    if(!foot && abs(b-4*sin(s*0.25))<1.35)return 0x4e5421;
    return -1;
}

function pole(x,y,n,timber) {
    const slim=n>=2 && n<=5, pale=n===3 || n===5;
    const a=(x+y)*SQRT1_2, b=(x-y-(slim?0:2))*SQRT1_2;
    if(n===0 || n===2 || n===3) {
        const leaf=leaves(a,b,n===0);
        if(leaf>=0)return leaf;
    }
    const r=slim?3.7:6.9, reach=slim?112:n===6?117.8:131.7;
    const d=hypot(b,max(0,(slim?6.7:12.4)-a,a-reach));
    if(d>r)return -1;
    const shade=20*bell(b-r*0.33,1.46)-39*clamp((d-r+2.4)/2)-22*bell(a-reach,6);
    const wood=timber(pale?0xc2b8a3:slim?0x73462b:0x86583a,a,b,80,0.84);
    if(slim)return light(wood,shade);
    const band=a-sqrt(r*r-b*b);
    if((band>9 && band<14) || (band>104 && band<109))
        return light(0x4d4135,shade+26*bell((band-9)%95-1,1));
    return light(wood,shade-25*bell(band-14,1.4)-20*bell(band-109,1.7));
}

export function fenceBrush(id,n,timber,noise,pin) {
    const vertical=id===422 || id===538;
    const short=id===378 || id===538;
    return (sx,sy)=>{
        const x=(sx+0.5)*0.5, y=(sy+0.5)*0.5;
        if(id===713)return pole(x,y,n,timber);
        if(id===420) {
            if(n>=8 && n<=10)return stake(x,y,n-8,timber);
            return post(x,y,n===11?3:n-5,timber,noise,pin);
        }
        const u=vertical?y:x, v=vertical?x:y;
        if(short && n>=4 && n<=6)return swag(u,v,n-4);
        if(!short && n>=4)return damaged(u,v,id,n,timber,noise,pin);
        return rail(u,v,short?96:160,n===7?3:n,v>22?1:0,Infinity,timber,noise,pin);
    };
}
