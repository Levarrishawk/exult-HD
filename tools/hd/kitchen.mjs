// SPDX-License-Identifier: GPL-2.0-or-later
import {light,mix} from './portraits.mjs';

const {abs,min,max,floor,hypot,sqrt,cos,sin,atan2,exp}=Math;
const sat=v=>min(1,max(0,v));
const bell=(v,r)=>exp(-((v/r)**2));
const mod=(v,p)=>v-p*floor(v/p);
const edge=0x201719;
const iron=(q,v=0)=>light(0x534e50,23*cos(q*3.8)+44*bell(q+0.41,0.22)+v);
const grit=(x,y,f)=>f.hash(floor(x),floor(y))-0.5;

function liquid(x,y,r,n,f,bucket) {
    const d=hypot(x,y);
    if(!n) return light(0x271c1b,0.6*(x+y)-13*bell(r-d,4)+6*grit(x,y,f));
    const bubble=hypot(mod(x+2*sin(y/7),10)-5,mod(y,12)-6);
    const wave=sin(y*0.94+1.4*sin(0.54*x))+0.7*cos(x*0.78-y*0.59);
    const v=8*wave-32*bell(r-d,2.8)+13*grit(x,y,f);
    if(n===1 && !bucket) {
        const c=light(0x397fc1,v-0.7*(x+y)+24*bell(r-d-5,1.2));
        if(wave>1.24 && r-d>2.7) return {slot:224+mod(floor(0.28*y+0.1*x),8),color:0x9bd7fd};
        return c;
    }
    const tone=bucket?[0,0x8cafc6,0x991d1e,0x731570,0x99501b,0x99501b][n]:
        [0,0,0xb66841,0x829126,0x91198a][n];
    const herb=f.noise(x*0.28,y*0.25);
    const base=!bucket && (n===2 || n===3) && herb>0.71?
        mix(0x4d5922,0xeaa452,(herb-0.71)*7):tone;
    const foam=bucket && n<4?0:31*bell(bubble-1.7,0.5)-22*bell(bubble,1.5);
    return light(base,v*0.64+foam
        +54*bell(r-d-3,0.91)*bell(x+y+0.76*r,0.5*r));
}

// The mouth is circular in Exult's map plane. Project the belly and
// legs along the same lift axis used by the furniture and stove.
function pot(x,y,n,f,bucket) {
    const small=!bucket && n===5;
    const r=bucket?17.6:small?32:37;
    const a=x-r-1,b=y-r-1,q=(a-b)*0.7071/r;
    const depth=bucket?11:small?23:19;
    const d=hypot(a,b),z=sat((a+b)*0.5/depth);
    const base=bucket?0xa06032:small?0x787575:0x514038;
    if(bucket) {
        const bail=abs(hypot(a-1,b-1)-18.3);
        if(a+b>0 && bail<1.65) return bail>1?edge:iron(q,33-39*bail);
        if(hypot(abs(q)-1,(a+b-2)/26)<0.18) return iron(q,35);
    }
    if(d<r) {
        const lip=r-d;
        if(lip<1.46) return edge;
        if(lip<(bucket?4:5.4)) {
            const color=bucket?base:0x827066;
            return light(color,33*bell(lip-2.4,0.71)-16*bell(lip-4,0.61)
                -0.66*(a+b)+10*grit(x,y,f));
        }
        const l=r-(bucket?4:5.4);
        if(hypot(a-2.3,b-2.3)>l) return light(0x2b201e,12*grit(x,y,f));
        return liquid(a-2.3,b-2.3,l,small?0:n,f,bucket);
    }
    const dist=hypot(a-z*depth,b-z*depth);
    const radius=r*(bucket?1-0.08*z:1+0.035*sin(z*3.14)-0.13*z*z);
    if(!bucket && !small) {
        for(const [p,q] of [[52,52],[4,53],[53,4]]) {
            const [u,v,l]=axis(a,b,p,q,p-16,q-16);
            const width=5.8+1.8*bell(v-1,2.2)+1.4*bell(v-l+3,2);
            const foot=hypot(u,max(0,-v,v-l));
            if(foot<width) {
                if(foot>width-1.2) return edge;
                const c=iron(u/width,-28+15*bell(v-2,1.1)+10*grit(x,y,f));
                return f.pin(c,u,v-l+2,2.1);
            }
        }
    }
    if(dist>radius) return -1;
    if(dist>radius-1.5) return edge;
    const v=(a+b)*0.7071-sqrt(max(0,r*r-((a-b)*0.7071)**2));
    const grain=13*grit(x,y,f), rim=36*bell(v-1.4,1.1)-23*bell(v-3,1.3);
    const u=Math.asin(min(1,max(-1,q)))*r;
    const hoop=bucket?min(abs(v-5),abs(dist-radius+4)):abs(v-6);
    if((bucket || small) && hoop<1.8) return iron(q,grain-22*hoop);
    if(bucket) return light(f.timber(base,v,u,12),rim-22*z+18*cos(q*3)
        -42*bell(mod(u,8)-4,0.64)+18*bell(mod(u,8)-5,0.54));
    const c=light(base,grain+rim-32*sat((d-r)/26)+18*cos(q*4.7)+29*bell(q+0.59,0.22));
    const loop=hypot(u,v-9);
    if(small && abs(loop-5.2)<2.6) return iron((loop-5.2)/2);
    return f.pin(c,abs(u)-31,v-7,2.35);
}

// Local coordinates along a utensil, from its working end to the grip.
// This keeps the width of the steel and the handle in both orientations.
function axis(x,y,ax,ay,bx,by) {
    const dx=bx-ax,dy=by-ay,l=hypot(dx,dy);
    return [(dy*(x-ax)-dx*(y-ay))/l,(dx*(x-ax)+dy*(y-ay))/l,l];
}
function handle(a,b,l,w,f,metal=false) {
    if(hypot(a,max(0,-b,b-l))>w) return -1;
    if(abs(a)>w-1.1 || b>l+w-1 || b<1-w) return edge;
    if(metal) return iron(a/w,21);
    if(b<3 || b>l-1.6) return light(0xb28042,-11*a);
    return light(f.timber(0x854222,b,a,11),16*cos(3*a/w+0.7));
}

function utensil(id,n,x,y,f) {
    const type=id===300?n>>1:n<8?5:n<10?6:n===10?7:8;
    const ends=id===300?[
        [10,11,10,48],[37,10,4,44],[13,12,22,40],[13,12,44,36],
        [10,13,10,44],[34,10,4,40],[18,13,18,44],[33,13,4,44],
        [8,13,8,44],[11,11,40,40]
    ][n]:({6:[10,10,10,48],7:[9,9,36,36],8:[10,3,10,49],9:[4,4,44,44],
        10:[80,76,5,5],15:[52,50,4,4]})[n];
    const [a,b,l]=axis(x,y,...ends);
    const u=abs(a),grain=9*grit(x,y,f);
    let c=handle(a,b,l,type===7?4.1:3.2,f,type===5);
    if(type===6) {
        if(b>6 && b<l-6 && u<8.5) {
            if(u>7 || min(b-6,l-6-b)<1) return edge;
            return light(f.timber(0xd1a16a,b,a,4),21*cos(a/3+0.43)-17*bell(min(b,l-b)-9,1));
        }
    } else if(type===7) {
        const d=min(22-u,20-abs(b),38-u-abs(b));
        if(d>0) {
            if(d<1.6) return edge;
            c=light(f.timber(0xc48a60,b,a,14),33*bell(d-3,1.2)-28*bell(d-6,1.4));
            return f.pin(c,u-16,b-15,1.45);
        }
    } else if(type===8) {
        // Wooden butter churn and the dasher projecting from its lid.
        const lid=hypot(a,(b-18)*1.8);
        if(lid<14) {
            if(u<3 && b>=16) return c;
            return lid>12.6?edge:light(f.timber(0xc88237,a,b,5),-33*bell(lid-9,1.1));
        }
        if(u<14 && b<18 && b>-16-0.5*sqrt(196-a*a)) {
            if(u>12.8) return edge;
            if(min(abs(b-10),abs(b+13))<2.1) return iron(a/14);
            return light(f.timber(0xab5829,b,a,31),grain+23*cos(a*0.22)-28*bell(mod(a,6)-3,0.7));
        }
    } else if(type===0 || type===2 || type===5) {
        const wood=type===2, scoop=type===5;
        const radius=hypot(a/(scoop?8.9:9.6),b/(wood?12.1:9.6));
        if(radius<1) {
            if(radius>0.86) return edge;
            c=wood?f.timber(0xc18b38,b,a,4):scoop?0x625e5e:0xaaa7a4;
            return light(c,grain+4*(a+b)+49*bell(radius-0.71,0.086)-25*bell(radius,0.5));
        }
    } else if(type===3) {
        const d=min(10-u,11-abs(b),16-abs(b)-u);
        if(d>0) {
            if(d<1.4) return edge;
            if(abs(b)<6 && abs(mod(a+2.6,5.2)-2.6)<1.22) return -1;
            return light(0xaea9a6,grain+26*cos(a/4)+33*bell(d-2.1,0.8));
        }
    } else {
        const v=type===1?min(12-abs(a+1),11-abs(b)):min(6-u,b+11,16-b,b-a+9);
        if(v>0) return v<1.4?edge:light(0xaba8a6,grain+33*sin(a*0.42+b*0.16)
            +35*bell(v-2.3,0.94));
    }
    return c;
}

function mixing(n,x,y,f) {
    const tray=n===11,pan=n===5;
    const r=tray?27:pan?15:17;
    const a=x-(tray?35:pan?24:20),b=y-(tray?25:18),d=hypot(a,b*(tray?1.2:1));
    const base=tray?0xb07b5a:pan?0x504849:0x955637;
    let c=-1;
    if(pan) c=handle(b,a-11,23,4.1,f,true);
    if(tray && abs(hypot(abs(a)-27,b)-6)<2.5) c=0x725043;
    if(hypot(a-3,b-4)<r && !tray) c=light(base,-36-3*(b-10));
    if(d<r) {
        if(d>r-1.34) c=edge;
        else if(d>r-4) c=light(base,46-1.3*(a+b)+7*sin(2*d));
        else if(n===4 && hypot(a-1.8,b-2)<r-3)
            c=light(0xe3bc81,21*cos(0.67*d-atan2(b,a))+17*grit(x,y,f));
        else c=light(base,2*(a+b)-27+24*bell(d-r+6,2)+14*grit(x,y,f));
    }
    if(n===4) {
        const [u,v,l]=axis(x,y,23,20,44,4);
        const spoon=handle(u,v,l,3.6,f);
        if(spoon!==-1) return spoon;
    }
    return c;
}

function sack(x,y,n,wheat,f) {
    const a=x-(wheat?54:n?38:34),b=y-(wheat?38:24);
    const u=wheat?a-0.21*b:a-0.95*b;
    const w=wheat?42:21, h=wheat?30:19;
    const dx=abs(u)/w,dy=abs(b)/h;
    const d=(1-(dx**4+dy**4)**0.25)*h+1.35*(f.noise(x/5,y/6)-0.5);
    const weave=5*cos(u*3)*cos(b*3)+5*sin(u*1.77)+9*grit(x,y,f);
    const seam=abs(u+0.61*w-1.6*sin(b*0.22));
    const tone=wheat?0xa47253:0xc19261;
    const fold=sin(u*0.36+0.24*b)*17*dy+11*cos(0.62*b+u*0.36)*dx;
    const corner=hypot((abs(u)-w+4)*0.94,abs(b)-h+4);
    if(!wheat && !n) {
        const mouth=hypot((x-20)*0.88,(y-13)*1.58)+1.2*sin(x*0.48);
        if(mouth<17) {
            if(mouth>15) return 0x573622;
            if(mouth>12) return light(0xd2af7c,weave-2*(y-14));
            return light(0xf5e2bc,weave+14*f.noise(x/4,y/3)-47*bell(mouth-12,2));
        }
    }
    if(wheat && corner<7.1) return corner>5.8?edge:light(tone,weave+fold-11);
    if(d<0) return -1;
    if(d<1.2) return 0x40271a;
    return light(tone,weave+fold-26*dx**2-25*dy**2-0.8*(b+u)+27*bell(d-3,1.5)
        -24*bell(seam,1.1)+22*bell(seam-1.6,0.7)*(sin(b*1.5)>0?1:0));
}

function dough(x,y,n,f) {
    const a=x-[32,22,14][n],b=y-[28,20,12][n];
    const r=[21,19,11][n];
    const m=f.noise(x/4,y/4),g=grit(x,y,f);
    const d=hypot(a,b*(n===1?1.1:1.04))+(m-0.5)*(n?2.9:13);
    if(!n) {
        if((d>r+0.8 && !(d<r+4 && g>0.36)) || abs(b)>26.5) return -1;
        return light(0xede1c6,21*g-34*bell(d-r,2.4)+15*m-0.73*(a+b));
    }
    if(d>r) return -1;
    return light(0xf6d699,14*g+12*m-33*(d/r)**3-1.25*(a+b)
        -88*bell(d-r,1.5)+16*bell(d-r+3,1.2));
}

function bakeware(id,n,x,y,f) {
    if(id===863 && n===1) {
        const d=min(x,y,48-x,40-y,41-hypot(x-24,y-20));
        return d<1.2?edge:light(0xaba198,12*grit(x,y,f)+38*bell(d-2,1)-31*bell(d-4,1.4)
            +10*cos((x+y)*0.17));
    }
    if(id===658) return dough(x,y,n,f);
    if(id===677 || [0,13,14].includes(n)) return sack(x,y,n,id===677,f);
    if(n===2) {
        const a=x-14,b=y-14,d=hypot(a,b);
        const u=(a-b)*0.7071,v=(a+b)*0.7071;
        if(d<12.5) {
            if(d>11) return edge;
            return d>8.8?light(0xe4dfd5,-2*(a+b)):light(0x423c39,2.2*(a+b));
        }
        const r=10.3+5*bell(v-22,9);
        if(abs(u)>r || v<0 || v>36) return abs(hypot(u-13,v-13)-8)<1.86?0x918c86:-1;
        if(abs(u)>r-1.5 || v>34) return edge;
        return light(0xb3b0ac,-3*u-37*(u/r)**2+53*bell(u+5,2.6)-41*bell(v-12,2.6)
            -29*bell(v-31,1.5)+11*grit(x,y,f));
    }
    const a=x-28,b=y-22,d=hypot(a,b*1.15);
    const [u,v,l]=axis(x,y,9,7,37,32);
    const band=handle(u,v,l,3.65,f);
    if(band!==-1) return abs(u)>2.5?edge:light(0xc28731,-16*u);
    if(d<18) {
        if(d>16.5) return edge;
        if(d<13) return light(0x512a13,1.4*(a+b)+6*grit(x,y,f));
        return light(0xca8e37,-1.5*(a+b)+24*bell(d-15,0.84));
    }
    const side=hypot(a-3,b-6);
    if(side>17) return -1;
    return side>15.5?edge:light(0x88511b,19*sin(a*0.7)+22*bell(d-19,1.3));
}

function wateringCan(x,y,f) {
    const blue=0x254fb3;
    const [u,v,l]=axis(x,y,9,14,37,27);
    const spout=hypot(x-9,(y-13)*0.68);
    if(spout<8) return spout>6.8?edge:light(blue,26-u*4+18*grit(x,y,f));
    if(abs(u)<3+v*0.14 && v>0 && v<l) return abs(u)>2+v*0.14?edge:light(blue,6*u);
    const a=x-42,b=y-16,d=hypot(a,b);
    if(d<15) {
        if(d>13.7) return edge;
        if(d<9.5) return light(0x14235d,1.7*(a+b));
        return light(blue,39*bell(d-12.5,1)-2*(a+b));
    }
    const z=sat((a+b)/24),r=hypot(a-12*z,b-12*z);
    if(r<15) return r>13.6?edge:light(blue,52*bell(a-b+6,4)-41*z+13*grit(x,y,f));
    const loop=abs(hypot(x-62,y-14)-10.5);
    if(loop<3.2) return loop>2?edge:light(blue,48-24*loop);
    return -1;
}

function bellows(n,x,y,s,f) {
    if(!s) return -1;
    const stage=n%3, brass=n>=3;
    const a=[0.82,0.43,0][stage],u=x*cos(a)-y*sin(a),v=x*sin(a)+y*cos(a);
    const lightness=s.lum/190;
    const heel=[89,68,45][stage],toe=[19,26,47][stage];
    const face=y<heel-6 && v<[77,62,34][stage];
    const metal=brass?0xa9813e:0xb15d2c;
    let c=face?f.timber(metal,u,v,33):f.timber(metal,x,y,8);
    if(!face && x>23 && x<70 && y<heel-8) {
        const folds=(heel-y)/(x-11);
        c=light(brass?0x5c5756:0x683120,22*cos(21*folds)+6*sin(x*0.7)+13*grit(x,y,f));
    }
    if(x<toe-4 && x<19) c=iron((y-heel+17)/9);
    if(brass && face && x<57) c=iron(0.6*sin(v/8));
    c=light(c,81*(lightness-0.59)+16*bell(v-[74,60,34][stage],2));
    c=f.pin(c,x-24,y-heel+12,2.6);
    c=f.pin(c,x-64,y-heel+5,1.65);
    return mix(c,edge,max(s.edge,sat((40-s.lum)/35)));
}

export function kitchen(id,n,x,y,s,f) {
    if(id===944) {
        const a=x-(n?35:42),b=y-18,d=hypot(a,b);
        const [u,v,l]=n?axis(x,y,22,27,5,43):axis(x,y,27,20,5,20);
        let c=handle(u,v,l,4.4,f,true);
        if(hypot(a-3,b-3)<18) c=iron((a-b)/20,-24);
        if(d<18) {
            const rim=18-d;
            c=rim<1.4?edge:rim<3.6?light(0xa09e96,-1.32*(a+b)+33*bell(rim-2.3,0.7)):
                light(0x464347,1.24*(a+b)+27*bell(d-12,1.8)+9*grit(x,y,f)+4*sin(d*3));
            c=f.pin(c,a+(n?10:13),b-(n?7:1),1.33);
        }
        return c;
    }
    if(id===995 || (id===810 && n!==6)) return pot(x,y,n,f,id===810);
    if(id===431) return bellows(n,x,y,s,f);
    if(id===810) return wateringCan(x,y,f);
    if(id===300 || (id===863 && [6,7,8,9,10,15].includes(n))) return utensil(id,n,x,y,f);
    if(id===863 && [3,4,5,11].includes(n)) return mixing(n,x,y,f);
    return bakeware(id,n,x,y,f);
}
