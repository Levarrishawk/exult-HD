// SPDX-License-Identifier: GPL-2.0-or-later
import {light,mix} from './portraits.mjs';
import {ink,bell,mod,sat,grit,rect,rail,steel,brass} from './workshop.mjs';
const {abs,sin,cos,hypot,atan2,PI,min,max,floor}=Math;

function millstone(n,x,y,f) {
    // Cut the face in rotating stone coordinates so the quartz specks,
    // furrows and small chips travel with the runner, never the hopper.
    const a=x-71,b=y-69,r=hypot(a,b),phase=PI*n/32;
    const u=a*cos(phase)-b*sin(phase),v=b*cos(phase)+a*sin(phase);
    const polar=atan2(v,u), groove=mod((polar+0.0043*r)*8/PI,1);
    const grain=grit(u,v,f)*21+22*(f.noise(u/4,v/4)-0.5)+20*(f.noise(u/16,v/16)-0.5);
    let c=-1;
    const z=max(0,x-130,y-162);
    if(z<30 && x>=z && y>16+z) {
        const east=x-130>y-162;
        const t=east?y-z:x-z;
        c=f.timber(z?0x62381d:0x90582d,t,z || y,22);
        if(z) c=light(c,-23*bell(z-2,2)+16*bell(z-7,1.6)-15*bell(z-26,1.4));
        if(z>=28 || t<2 || y-z<18) c=ink;
        if(east) c=f.pin(c,mod(t,37)-19,z-14,2.4);
    }
    if(hypot(a-5,b-8)<68) c=light(0x4a4141,grain+6*cos(r));
    if(r<68) {
        const cut=-31*bell(groove-0.52,0.044)+17*bell(groove-0.59,0.04)
            -14*bell(mod(groove*4,1)-0.5,0.13);
        c=light(0x898481,grain+cut*sat((r-17)/13)+3*cos(r*2.9)-0.14*(a+b)
            +18*bell(r-64,1.44)-28*bell(r-66,1.35));
        if(r>66.6 || r<20) c=ink;
        if(r<18) c=steel(r/10-1,-22);
        if(r<13) c=f.timber(0x764324,u,v,19);
        if(r<6) c=brass(b/7,-28);
    }
    c=rail(c,x,y,1,145,132,145,17,f,3,0x945425);
    for(const k of [8,122]) c=f.pin(c,x-k,y-145,2.3);
    const slot=rect(x-79,y-143,25,19,2);
    if(slot>=0) c=slot<2?ink:light(0x43322a,-13*bell(slot-5,2));
    return c;
}

// Both mills place the bottom sprite five tiles below the top sprite.
// Each pair shares a lifted hub, even though the PNG offsets differ.
// The sawmill runs its animation in the opposite order and starts on
// the third phase. Clip both halves at the same water line.
function paddleWheel(id,n,x,y,f,source) {
    const bottom=id===941 || id===934;
    const phase=id===934 || id===951?2-n:n;
    const a=x-4*source.left+60,b=y-4*source.above+40+(bottom?160:0);
    const turn=phase*PI/12;
    const radius=123;
    let c=-1;
    if(a>76) return c;
    for(const rear of [true,false]) {
        if(!rear && a>=-63 && a<=0 && abs(b)<10)
            c=abs(b)>8.5?ink:light(f.timber(0x80431e,a,b,27),-3*b+18*bell(b+5,1));
        const dx=a+(rear?63:0),dy=(b-0.60*dx)*0.69;
        const r=hypot(dx,dy),angle=atan2(dy,dx)-turn;
        if(rear) {
            // Individual buckets connect the inner and outer rims.
            for(let k=0;k<8;k++) {
                const phi=k*PI/4+turn,px=113*cos(phi),py=0.60*px+164*sin(phi);
                if(px>66 || abs(b-py)>11 || abs(a-px+32)>32) continue;
                const u=a-px+64,v=b-py+11;
                const d=min(u,65-u,v,22-v);
                c=d<1.6?ink:light(f.timber(0x8f5024,u,v,17+k),32*bell(v-3,1.2)-22*bell(v-18,2));
                c=f.pin(c,min(u,65-u)-14,v-10,2);
            }
        }
        if(a>60 || r>radius) continue;
        const spoke=sin(4*angle)*r/4;
        const tone=rear?0x613419:0x945126;
        if(abs(spoke)<5.2)
            c=abs(spoke)>3.9?ink:light(f.timber(tone,r,spoke,5),-5*spoke+27*bell(spoke+2.8,1));
        if(r>101) {
            const t=mod(8*angle/PI+0.49,1),rim=min(radius-r,r-101);
            const v=24*bell(rim-3,1.22)-34*bell(t-0.98,0.038)-18*bell(r-115,1.2)
                -15*sat((a-20)/40)+9*sin(atan2(dy,dx));
            c=rim<1.45?ink:light(f.timber(tone,t*44,r,10,0.9),v);
            c=f.pin(c,44*(t-0.49),r-111,2.2);
            if(r>116 && r<121.5) c=steel((r-118)/2.6,-41+(rear?-12:0));
        }
        if(r<19) {
            c=r>17?ink:r>12?steel((r-15)/3,-24):brass(dy/13,-23);
            c=f.pin(c,dx,dy,5);
        }
    }
    if(a>37) {
        // Short spray at the wet rim and the exposed ends of the spokes.
        // The two halves share absolute coordinates, including the drops.
        const atRim=hypot(55,(b-33)*0.69);
        const spokeAngle=atan2((b-33)*0.69,55)-turn;
        const splash=abs(sin(4*spokeAngle))*atRim/4;
        if(abs(atRim-111)<8 || (atRim<102 && splash<7)) {
            const side=a-58+3*sin(b/3+phase);
            const foam=f.noise(a/2.6,b/2.3+phase*5);
            if(abs(side)<6+5*sin(b*0.48) && foam>0.39) {
                const v=mod(floor(b/4+side/3),8);
                if(v<3) return {slot:224+v+phase,color:0x81bbdd};
                return light(0x4590b2,51*foam-7);
            }
        }
    }
    return c;
}

function cog(x,y,n,f) {
    const a=x-53,b=y-53,r=hypot(a,b),ang=atan2(b,a)+n*PI/20;
    const d=mod(ang*10/PI+0.5,1)-0.5;
    const tooth=54-8*sat(7*(abs(d)-0.21));
    if(r>tooth) return hypot(a-5,b-6)<50?0x512f1b:-1;
    if(r>tooth-1.42) return ink;
    const c=f.timber(0x9a5c2b,r,d*14,8);
    if(r>21) return light(c,27*bell(r-tooth+3,1.36)-29*bell(r-38,1)
        +22*bell(d+0.29,0.13)-28*bell(d-0.32,0.23)-10*bell(r-23,2));
    if(r>15) return steel((r-18)/3,-32);
    return f.pin(c,a,b,6.4);
}

function wagon(x,y,f) {
    const a=x-88,b=(y-41-0.16*a)*2.16;
    const r=hypot(a,b),angle=atan2(b,a);
    const d=r*sin(angle*5)/5;
    if(r>84) return -1;
    if(r>77) return r>=82?ink:steel((r-79)/3,-37);
    if(r>64) return light(f.timber(0x7e4523,angle*40,r,27),25*bell(r-75,1)-14*bell(sin(angle*5),0.085));
    if(r<16) return r>13?ink:f.pin(brass(b/15,-27),a,b,5);
    if(abs(d)<5) return abs(d)>3.5?ink:light(0x92582c,-6*d);
    return -1;
}

function press(n,x,y,s,f) {
    if(n===1) {
        const a=x-64,b=y-63,r=hypot(a,b),z=sat((a+b)/66);
        if(r<61) {
            if(r>59) return ink;
            if(r>53) return f.timber(0xc59058,r,atan2(a,b)*22,1);
            const d=hypot(a-12,b-12);
            if(d>52) return light(0x542325,-20*sin(atan2(a,b)*16));
            const wave=sin(a*0.21+b*0.45)+0.44*sin(a*0.57-b*0.23);
            return light(0x8a2c65,12*wave+0.53*(a+b)+28*bell(wave-1.3,0.12)+11*grit(x,y,f));
        }
        const side=hypot(a-33*z,b-33*z),u=(a-b)*0.71;
        if(side>61) return -1;
        if(side>59) return ink;
        if(min(abs(r-69),abs(56-side))<3) return steel(u/60,-28);
        return light(f.timber(0x9c572f,r,u,12),-27*bell(mod(u,14)-7,0.91)-23*z);
    }
    if(!s) return -1;
    const a=x-33,b=y-22,d=hypot(a,b);
    let c=f.timber(mix(s.color,0x985329,0.37),x-y,y,23);
    if(d<21 && (d>16 || abs(a)<2 || abs(b)<2)) return steel((d-18)/3,-23);
    if(abs((s.color>>>16)-(s.color&255))<18) c=steel((s.lum-115)/60,(s.lum-100)*0.52-17);
    c=f.pin(c,x-73,y-65,3.5);
    return mix(c,ink,max(s.edge,sat((33-s.lum)/27)));
}

function sawmill(n,x,y,s,f) {
    if(!s) return -1;
    if(n===0 && y>9 && y<61 && x>13 && x<36) {
        const v=(y-34)/26;
        const d=x-32+15*(1-v*v);
        if(d<0) return d>-2?ink:f.timber(0x8a5133,y,x,13);
        if(d<2.4+1.1*cos(y*1.5)) return {slot:224+mod(floor(y/4),8),color:0x94b6c7};
        return light(0x8b8e91,34*sin(0.19*y+0.45*x)+19*bell(x-29,1.8));
    }
    const t=n===0?x:y;
    const base=f.timber(mix(s.color,0x8b4b26,0.44),n===0?y:x,t,2+n);
    const v=mod(t-3,15);
    let c=light(base,27*bell(v-2,1)-28*bell(v,0.79));
    if(n===0 && ((s.color>>>16)-(s.color&255))<12) c=steel((x-28)/8,-21);
    return mix(c,ink,max(s.edge,sat((27-s.lum)/24)));
}
export function mill(id,n,x,y,s,f,source) {
    if(id===711) return millstone(n,x,y,f);
    if(id===830) return cog(x,y,n,f);
    if(id===437) return wagon(x,y,f);
    if([934,941,942,951].includes(id)) return paddleWheel(id,n,x,y,f,source);
    if(id===933) return sawmill(n,x,y,s,f);
    if(id===656) return press(n,x,y,s,f);
    if(!s) return -1;
    if(id===710) {
        if(y>36 && y<53 && x>6 && x<91)
            return y>49 && mod(x,6)<3?-1:steel((y-44)/9);
        return mix(f.timber(0x995127,x,y,9),ink,s.edge);
    }
    const side=id===862, diag=id===917;
    const u=side?y:x,v=diag?(y-x)*0.7071:side?x:y;
    const base=diag && n===0?0x7b4925:id===158?0xb1845b:0x864919;
    const wood=f.timber(base,u,v,n+11);
    const metal=diag && n>0 && abs(x-y)<6;
    const c=metal?steel((x-y)/6,-22):light(wood,0.47*(s.lum-86)+23*bell(v-7,2.2));
    return mix(c,ink,max(s.edge,sat((32-s.lum)/29)));
}
