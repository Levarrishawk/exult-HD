// SPDX-License-Identifier: GPL-2.0-or-later
// Black Gate games, training equipment and stage sets.
import {relief} from './relief.mjs';
import {light,mix} from './portraits.mjs';

export const gameFrames=new Map([
    [194,3],[289,2],[503,32],[520,1],[725,32],[735,25],[743,9],
    [763,3],[764,29],[809,24],[814,1],[818,1],[921,2]
]);
const {min,max,hypot,atan2,PI,sin,cos,abs,exp,floor,round}=Math;
const bell=(x,r)=>exp(-((x/r)**2));
const sat=t=>max(0,min(1,t));
const mod=(x,m)=>x-floor(x/m)*m;

function wood(x,y,s,{timber,noise},base=0x79401d){
    const a=timber(base,3.8*x,4*y,15,.77);
    return light(mix(s.color,a,.41*sat(s.lum/50)),8*(noise(x*4,y*4)-.5)-.38*s.slope-26*s.edge);
}

// The order is the same on the two rows of felt and around the wheel.
// The marker at the lower left stays put as the sectors pass under it.
const virtues=[0x4145e6,0xf1df48,0xeb2537,0x26a21e,0xf28216,0x882286,0xe4dfd5,0x28242b];
function roulette(x,y,n,s,tools){
    const u=x-13.5,v=(y-11.5)*1.21;
    const r=hypot(u,v);
    if(r>13.01)return wood(x,y,s,tools);
    const angle=atan2(v,u)-n*PI/16;
    const a=mod(.5+angle*4/PI,8);
    const t=mod(a,1);
    const grain=12*(tools.noise(x*3.42,y*3.42)-.5);
    const cast=8-1.8*(u+v);
    const h=hypot(x-11.91,(y-8.97)*1.1);
    let c;
    if(h<2.39){
        const glint=bell(hypot(x-11.3-.33*cos(n*PI/2),y-8.1-.33*sin(n*PI/2)),.55);
        c=light(0xe1ab31,64*glint-27*h*h-15*(x+y-20.3));
    }else if(r<5.78){
        const lathe=23*bell(r-4.97,.29)-30*bell(r-5.48,.26);
        c=light(0x734322,lathe+5*sin(13*r)+cast-47*bell(h-2.54,.3));
    }else if(r<10.81){
        const j=min(t,1-t);
        c=light(virtues[floor(a)],grain+cast-47*bell(j,.019)
            +13*bell(j-.038,.018)-30*bell(r-5.8,.55)-12*bell(r-10.6,.29));
        const stone=hypot((x-7.8)/1.43,(y-16.91)/1.15);
        if(stone<1)c=light(c,-44-29*stone);
    }else{
        const glint=38*cos(atan2(v,u)*2+.49);
        c=light(0xb37b24,glint+cast+44*bell(r-11.3,.24)-45*bell(r-11.92,.25)-61*bell(r-12.92,.18));
    }
    return c;
}
function betting(x,y,s,tools){
    if(x<2||x>=34||y<2||y>=18)return wood(x,y,s,tools);
    const a=mod(x-2,8),b=mod(y-2,8);
    const d=min(a,b,8-a,8-b);
    const felt=11*(tools.noise(x*4.5,y*4.6)-.5)+4*sin(x*5-y*7);
    const index=floor((y-2)/8)*4+floor((x-2)/8);
    return light(virtues[index],felt+8-1.1*b-39*bell(d,.14)+14*bell(d-.34,.087));
}

// A single set of narrow sign-painted numerals for the reels, the
// stakes on the felt, and the four coloured lanes of the Rat Race.
const figures=[
    [],[[.23,.82,1,0,1,3],[.28,3,1.72,3]],
    [[.08,.72,.29,.19,.92,0,1.56,.11,1.85,.61,1.67,1.27,.11,3,1.88,3]],
    [[.1,.24,.84,0,1.54,.14,1.81,.74,1.53,1.36,.75,1.47,1.56,1.62,1.88,2.14,1.68,2.73,1.01,3,.11,2.77]],
    [[1.49,3,1.49,0,.06,2.04,1.97,2.04]],
    [[1.82,0,.25,0,.11,1.45,1,1.25,1.68,1.44,1.9,2,1.74,2.65,1,3,.1,2.79]],
    [[1.73,.24,1.19,0,.51,.28,.09,1.38,.16,2.38,.6,2.94,1.3,3,1.85,2.59,1.85,1.74,1.38,1.29,.74,1.27,.17,1.72]],
    [[.06,.13,1.94,.13,.65,3]],
    [[1,1.44,.3,1.1,.18,.44,.52,0,1.44,0,1.82,.44,1.7,1.1,1,1.44,.21,1.84,.11,2.41,.55,3,1.44,3,1.88,2.42,1.74,1.81,1,1.44]],
    [[.31,2.83,1,3,1.65,2.51,1.87,1.45,1.7,.47,1.17,0,.51,.07,.12,.55,.15,1.28,.56,1.69,1.25,1.67,1.83,1.27]]
];
function ink(n,x,y,scale){
    const u=x/scale+1,v=y/scale+1.5;
    if(u<-.24||v<-.24||u>2.24||v>3.24)return false;
    for(const path of figures[n])for(let j=0;j+3<path.length;j+=2){
        const a=path[j],b=path[j+1],dx=path[j+2]-a,dy=path[j+3]-b;
        const t=sat(((u-a)*dx+(v-b)*dy)/(dx*dx+dy*dy));
        if(hypot(u-a-dx*t,v-b-dy*t)<.186)return true;
    }
    return false;
}
function reels(x,y,s,n){
    const a=(x-9.5)/7.78,b=(y-7.5)/6.96;
    const r=hypot(a,b);
    if(r>=.996)return light(s.color,-24*s.edge-.32*s.slope);
    const spoke=atan2(b,a);
    const lathe=5*sin(r*49);
    let c=light(0x544e4b,lathe+15*sin(spoke*2+.81)-11*b-9*a-30*bell(r-.96,.035)+27*bell(r-.88,.042));
    if(r<.173)c=light(0xa28b62,-161*(a+b)-43*bell(r-.15,.03));
    if(r>.21&&a>-.4&&abs(sin(spoke-PI*.33))<.071)c=light(c,-23);
    const edge=7.3+2.96*b*b;
    if(x<edge&&abs(b)<.94){
        // The first and last steps of a turn are shorter in the archive.
        const advance=[0,1,3,5,7,9,10,11][n%8];
        const k=round((y-6.5+advance)/12);
        const digit=mod(floor(n/8)+k,3)+1;
        const dy=y-6.5+advance-12*k;
        const pip=ink(digit,x-3.94-2.61*b*b,dy,1.31);
        const paper=pip?[0,0xb62622,0x283bb1,0xdd6817][digit]:0xeee0c5;
        c=light(paper,-69*b*b+17*bell(b+.4,.18)-43*bell(x-edge,.27)-87*bell(abs(dy)-6,.34));
    }
    return c;
}

const bets=[[9],[7,8],[2,2,2],[],[1,2,3],[4,5],[3]];
function table(x,y,s,p,tools){
    const grain=12*(tools.noise(x*4.89,y*3.37)-.5);
    if(x>=1&&x<56.9&&y>=1&&y<23){
        const col=floor((x-.5)/8),a=x-4.5-8*col;
        const digits=bets[col];
        if(abs(a)>3.57||digits.length===2&&abs(y-11.5)<.41)
            return light(0x95451f,grain+32*bell(abs(a)-3.71,.13));
        const felt=light(0x174e16,grain+4*sin(x*5.7-y*4.1));
        if(col===3)return p===5?light(0xebbf3f,grain):felt;
        const d=digits.length;
        const j=d===1?0:d===2?(y<11.5?0:1):min(2,floor(y/7.5));
        const cy=d===1?11.5:d===2?6.74+9.49*j:5.45+5.77*j;
        return ink(digits[j],a,y-cy,d===3?1.19:1.57)?light(0xf1cb64,grain):felt;
    }
    return wood(x,y,s,tools);
}

function lanes(x,y,s,n,tools){
    const t=mod(y,8);
    let c=wood(x,y,s,tools);
    if(y<33){
        c=light(c,24*bell(t-1.33,.23)-29*bell(t-.83,.23));
        if(n===0&&x>1&&x<6.42&&y<32){
            c=tools.timber(0x89532c,4*x,4*y,7);
            const lane=floor(y/8);
            if(ink(lane+1,x-3.6,t-4.47,1.37))c=[0x384cca,0xdf3130,0xe99032,0x63af34][lane];
        }
    }
    return c;
}

function race(x,y,f,s,p,tools){
    const u=x-f.left,v=y-f.above;
    if(v>=-1){
        const grain=tools.timber(0x8b511e,u*4,v*4,47);
        return light(grain,28*bell(v+.61,.22)-29*bell(v-.81,.21));
    }
    // Long and short running poses share the same finish on the lane.
    const coat=tools.noise(2.46*u,4*v+.46*u);
    const fur=23*(coat-.5)+7*sin(v*11+u*.75);
    const ear=p>=16&&p<=30;
    return light(s.color,fur+(ear?12:0)-.41*s.slope-24*s.edge);
}

function theatre(x,y,s,id,n,p,tools){
    const field=tools.noise(3.17*x,y*3.09)-.5;
    const a=x-y;
    if(id===289){
        // The scenery is painted on fabric in the plane of the stage.
        const thread=4*cos(y*9)+8*field;
        if(n===1&&y>3&&y<9&&a>38.7-4*y&&a<38){
            const row=floor(y/1.52),tile=mod(a+1.33*(row%2),2.66);
            const h=mod(y,1.52)-.13*cos(tile*2.36);
            return light(mix(s.color,0x961817,.49),thread+14*cos(tile*2.36)
                +19*bell(h-1.12,.13)-38*bell(h-1.39,.14));
        }
        if(n===1&&a>5.51&&a<26.5&&y>11.47&&y<21.45){
            const dx=mod(a-5.51,10.5),dy=mod(y-11.47,5);
            const d=min(dx,10.5-dx,dy,5-dy);
            if(d<.58)return light(0x896249,thread+31*bell(d-.37,.12)-52*bell(d-.54,.1));
            const shine=bell(mod(dx+dy*1.43,10.5)-3,.56);
            return light(mix(s.color,0x151c88,.61),thread+28*shine-41*bell(d-.66,.26));
        }
        if(!n&&p>=64&&p<=71){
            const leaf=tools.noise(x*1.57,y*2.51)-.5;
            return light(mix(s.color,0x448023,.24),thread+54*leaf+23*bell(leaf-.21,.08));
        }
        return light(s.color,thread-.3*s.slope-18*s.edge);
    }
    const u=a+8;
    if(p>0&&p<15){
        const rim=min(abs(y-8),abs(y-22),abs(u-4),abs(u-46));
        const beading=bell(y-2.09,.63)+bell(y-7.34,.52);
        const gems=bell(hypot(mod(x-1,3.6)-1.8,y-4.69),.7);
        const gold=beading*(23+11*sin(x*5))+gems*33-24*bell(y-6.66,.17);
        return light(mix(s.color,0xba8020,.18),gold+field*13+26*bell(rim-.43,.19)
            -23*bell(rim,.2)-16*s.edge);
    }
    if(p>=20&&p<=28&&y<22){
        const fold=sin(2.3*u+.57*y);
        return light(s.color,19*fold+17*bell(fold-.91,.16)+field*9-.31*s.slope);
    }
    return light(s.color,field*11-.35*s.slope-22*s.edge);
}

function tester(x,y,n,s,tools){
    const t=x+y,rail=x-y;
    const d=hypot((x-8.16)/6.42,(y-6.51)/5.01);
    const k=50-5*n;
    const slug=hypot((x-k)/2.02,(y-k-.5)/1.61);
    if(slug<1.14)return light(0xe37d25,49*bell(slug,.52)-64*slug**3-21*(x-k));
    if(d<1){
        const gleam=62*bell(d-.58,.081);
        return light(0x737478,gleam-17*(x+y-14.67)-51*bell(d-.91,.12));
    }
    if(t<102&&t>20&&abs(rail)<3.28){
        const mark=mod(t,5);
        const shine=52*bell(rail-1.15,.33)-39*bell(rail-1.76,.22);
        const scale=rail<-.97?36*bell(mark-2,.36):0;
        return light(rail<0?0x8b5727:0xb3a289,shine+scale-8*rail*rail);
    }
    return wood(x,y,s,tools);
}

// Recover the arrows by aligning each frame to the unhit target at its
// original hotspot. Overhanging flights can change either bearing.
function target(f,tools){
    const {unhit,w,h,left,above}=f;
    const ox=left-unhit.left,oy=above-unhit.above;
    const arrows=f.pixels.map((p,k)=>{
        const x=k%w-ox,y=floor(k/w)-oy;
        return x>=0&&y>=0&&x<unhit.w&&y<unhit.h&&p===unhit.pixels[y*unhit.w+x]?255:p;
    });
    const flight=relief({pixels:arrows,w,h},tools.palette);
    const blank=relief(unhit,tools.palette);
    return (i,j)=>{
        const arrow=flight(i,j);
        const x=(i+.5)/8-ox,y=(j+.5)/8-oy;
        if(arrow)return light(arrow.color,-.32*arrow.slope-26*arrow.edge);
        const dx=(x-15.27)/7.49,dy=(y-15.85)/15.42;
        const r=hypot(dx,dy);
        const straw=12*(tools.noise(x*4.7,y*3.8)-.5)+6*sin(r*116);
        if(r<1.02){
            const rings=min(abs(r-.25),abs(r-.639));
            const white=sat((.103-rings)*61);
            const face=mix(0xbc1723,0xf4eae0,white);
            return light(face,straw+11-9*dy-13*dx-56*bell(r-.987,.04));
        }
        if(x<0||x>=unhit.w||y<0||y>=unhit.h)return -1;
        const s=blank(i-8*ox,j-8*oy);
        if(!s)return -1;
        if(y>31.1)return wood(x,y,s,tools,0x723624);
        const weave=11*sin(y*6.3+3*tools.noise(x,y));
        return light(mix(s.color,0xc28a32,.29),straw+weave+18*dy-29*s.edge);
    };
}
function chess(x,y,n,s,tools){
    if(n===2){
        const face=tools.timber(0xc68a26,x*4.1,y*3.9,32);
        const side=max(0,x-16.85),v=y-side;
        const a=x-max(0,y-8.8);
        const hinge=min(abs(a-3.21),abs(a-14.84));
        const edge=min(abs(v-9.53),abs(v-11.81),abs(v-13.9));
        const strip=hinge<.65&&v<9.53?25-62*bell(hinge-.54,.13):0;
        const stud=70*bell(hypot(hinge,v-7.72),.31);
        const lock=hypot(a-8.88,v-10.01);
        if(lock<1.33)return light(0xaf7526,28*(19.1-a-v)-83*bell(lock,.41)-69*bell(lock-1.16,.19));
        return light(mix(s.color,face,.17),strip+stud+25*bell(edge-.31,.14)
            -42*bell(edge,.19)-.28*s.slope-19*s.edge);
    }
    const salt=tools.noise(x*3.38,y*3.32)-.5;
    const quartz=tools.noise(x*.77,y*.67)-.5;
    const line=sin(.48*x+.35*y+1.69*quartz);
    const vein=bell(line,.105)*sat(2.1*quartz);
    const tone=n?0x585664:0xb3b0ab;
    const c=mix(s.color,tone,.21*sat(s.lum/51));
    return light(c,14*salt+13*quartz-22*vein-.51*s.slope-26*s.edge+21*bell(s.lum-152,16));
}

export function gameBrush(source,id,n,tools){
    if(id===735)return target(source,tools);
    const sample=relief(source,tools.palette);
    return (i,j,p)=>{
        const x=(i+.5)/8,y=(j+.5)/8;
        const s=sample(i,j);
        if(!s)return -1;
        switch(id){
        case 194:return chess(x,y,n,s,tools);
        case 289:case 503:return theatre(x,y,s,id,n,p,tools);
        case 520:return betting(x,y,s,tools);
        case 725:return roulette(x,y,n,s,tools);
        case 743:return tester(x,y,n,s,tools);
        case 763:return lanes(x,y,s,n,tools);
        case 764:return race(x,y,source,s,p,tools);
        case 809:return reels(x,y,s,n);
        case 814:return table(x,y,s,p,tools);
        case 921:{
            const r=hypot(x-2,y-2);
            return light(n?0xcf232c:0x273eb1,-15*r*r+69*bell(hypot(x-1.36,y-1.33),.58));
        }
        default:return wood(x,y,s,tools);
        }
    };
}
