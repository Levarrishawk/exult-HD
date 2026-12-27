// SPDX-License-Identifier: GPL-2.0-or-later
// Black Gate observatory, clocks, musical instruments and laboratory.
// The positions here are in original sprite pixels, sampled at 8×.
import {mix,light} from './portraits.mjs';
import {relief} from './relief.mjs';
import {gameFrames,gameBrush} from './games.mjs';

export const orreryFrames=new Map([
    [755,9],[765,12],[766,30],[958,20],[988,9],[744,1],
    [252,3],[695,3],[284,24],[177,5],[307,2],[749,32],[887,1],
    [689,2],[690,1],[691,1],[745,2],[752,2],...gameFrames
]);

const {max,min,floor,round,abs,sin,cos,hypot,exp,atan2,PI}=Math;
const sat=x=>min(1,max(0,x));
const bell=(x,w)=>exp(-((x/w)**2));
const mod=(x,w)=>x-floor(x/w)*w;
const sq=(x,y)=>x*x+y*y;

// The nine pieces are seven tiles apart. Some corners omit one tile
// of transparent margin. Subtract the true bearings before computing
// radius, grain, paving joints and the spindle that runs to the east.
export function orbitPoint({left,above},n,x,y){
    return [x+55-left+56*(n%3-1),y+55-above+56*(floor(n/3)-1)];
}
function tracks(f,n,{noise,hash,pin}){
    const [ox,oy]=orbitPoint(f,n,0,0);
    return (i,j,p)=>{
        if(p===255)return -1;
        const x=ox+(i+.5)/8,y=oy+(j+.5)/8;
        const u=x-26.5,v=y-28.5,r=hypot(u,v);
        const t=r<19.5?17:22+7*max(0,min(8,round((r-22)/7)));
        const d=r-t;
        const facing=(u+v)/(1.414*r||1);
        const f1=noise(x*.41,y*.46)-.5,f2=noise(x*2.8,y*2.8)-.5;
        const grain=16*f1+14*f2+8*(noise(6*x,6*y)-.5);
        const a=mod(x,8),b=mod(y,8);
        const edge=min(a,b,8-a,8-b);
        const stain=hash(floor(x/8),floor(y/8))-.5;
        const joint=-38*bell(edge,.21)+(min(a,b)<1?25:-21)*bell(edge-.44,.18);
        let c=light(0x8c8179,grain+stain*13+joint);
        if(abs(d)<2.54){
            const lip=1.61-d*facing*.29;
            const reveal=abs(d)-lip;
            if(reveal<.6){
                const side=d<0?1:-1;
                const glint=60*bell(reveal-.19,.15);
                const rail=light(0xa79c8c,grain*.4+glint+40*side*facing-41*bell(reveal+.31,.15));
                const slot=light(0x221f20,grain*.34+13*bell(d,.69)+12*bell(d-.31,.16));
                c=mix(slot,rail,sat((reveal+.37)*4));
                c=light(c,-51*bell(reveal-.52,.13));
            }
        }
        if(u>0&&u<77&&abs(v)<1.67){
            c=light(0x73747c,grain*.27-43*v-25*v*v+82*bell(v+.67,.34));
        }
        if(abs(u-9)<1.74&&abs(v)<4){
            c=light(0x8a826f,grain-16*(u-9)-25*abs(u-9));
            c=pin(c,3*(u-9),3*(abs(v)-2.47),1.61);
        }
        if(u<1&&u>-5&&abs(v+u)<.83)c=light(0x595452,-26*(u+v));
        if(r<2.79)c=pin(0x282019,3.2*u,3.2*v,6.31);
        return c;
    };
}

function sphere(x,y,base,texture=0){
    const r=hypot(x,y),z=Math.sqrt(max(0,1-r*r));
    const angle=max(0,.67*z-.33*x-.65*y);
    const spec=bell(hypot(x+.31,y+.54),.19);
    const lit=mix(0x100f17,base,.21+angle*.84);
    return light(lit,texture+55*spec+19*bell(r-.88,.05)*max(0,y)
        -24*bell(r-.994,.067));
}

// The moon phase frames translate by changing their bearings. The
// short stems in the occulted poses stop at the original sprite edge.
const planets=[0x203da9,0xc27b19,0xa6192b,0x3e9638,0xe58a2e,0x862796,0xc5c5c6,0x353439,0xffdb68];
function globe(f,id,n,{noise,palette}){
    const moon=id===766||id===958,world=id===765;
    const radius=moon?3:world?8:[9,5,4,7,8,8,6,3,10][n];
    const center=!moon&&!world&&n===4?14:radius;
    const ring=id===988&&n===4;
    const sun=id===988&&n===8;
    return (x,y,p,s)=>{
        const a=(x-center)/radius,b=(y-center)/radius,r=hypot(a,b);
        const tex=noise(x*1.27,y*1.27)-.5;
        const q=noise(.61*x,.67*y)-.5;
        const mark=(x+y-28)*.7071,along=(x-y)*.7071;
        const ellipse=hypot(along/14.54,mark/7.05);
        if(ring&&abs(ellipse-1)<.217&&(mark>.15||r>.98)){
            const slot=cyclePhase(f,x,y);
            if(abs(ellipse-1)>.184)return ellipse>1.2?0x70340c:0xf5b159;
            return {slot,color:palette.readUIntBE(slot*3,3)};
        }
        if(r<=1){
            if(sun)return light(mix(0xfffbda,0xffc132,r**3),16*tex+13*q-123*bell(r-.991,.064));
            let base=moon?0xd6d4ce:world?0x1a3f93:planets[n];
            if(world){
                // Read the three rotating land masks. Refine the coast
                // without inventing a new continent as the globe turns.
                const green=s?(s.color>>8&255)-(s.color&255):0;
                const land=sat(.48+green*.019+tex*.39);
                base=mix(base,0x6f8e28,land);
            }
            const band=sin(12*b+2*q+2.1*a*a);
            return sphere(a,b,base,(moon?32:13)*tex+12*q+(moon||world?0:5*band));
        }
        const rod=x-y;
        if(x+y>2*center&&abs(rod)<.88&&!(sun&&x>19))
            return light(0x3a383a,43*bell(rod-.31,.25)-28*abs(rod));
        if(sun&&s&&x>17&&y>17)return light(s.color,-.51*s.slope-21*s.edge);
        return -1;
    };
}
// Interpolate the live palette indices on a circle. Slot 239 is adjacent
// to 232, so averaging their numeric values would reverse the animation.
function cyclePhase(f,x,y){
    let a=0,b=0;
    for(let j=max(0,floor(y)-4);j<min(f.h,floor(y)+5);j++){
        for(let i=max(0,floor(x)-4);i<min(f.w,floor(x)+5);i++){
            const p=f.pixels[j*f.w+i];
            if(p<232||p>239)continue;
            const angle=(p-232)*PI/4;
            const k=exp(-sq(x-i-.5,y-j-.5)*.71);
            a+=k*cos(angle);b+=k*sin(angle);
        }
    }
    return 232+mod(round(atan2(b,a)*4/PI),8);
}

function telescope(x,y,s,{noise,timber,pin}){
    // The brass tube points north-east. Its bright silver collar, lens
    // and the smaller, green finder have separate axes in the drawing.
    const u=(x-y)*.7071,v=(x+y-63.5)*.7071;
    const speck=10*(noise(4*x,4*y)-.5);
    let c=s.color;
    if(abs(v)<6.55&&u>-33){
        const sheen=49*bell(v+2.37,1.14)+19*bell(v+.97,.37);
        const collar=u>26||u< -25||abs(u+4)<1.56;
        const shade=speck+sheen-4.4*v-1.45*v*v;
        c=light(collar?0xa6a4a0:0xc89a5d,shade);
        for(const d of [-28,-25,-5.4,-2.4,26,29.5]){
            c=light(c,29*bell(u-d+.42,.24)-42*bell(u-d,.23));
        }
        if(u>30)c=mix(c,s.color,.76);
    }else if(v>5){
        c=mix(c,timber(0x886441,x*3,y*3,32,.81),.21);
        c=pin(c,3*(x-36),3*(y-38),3.51);
    }
    return light(mix(s.color,c,.66*sat(s.lum/69)),speck-.34*s.slope-31*s.edge);
}

// Both views foreshorten the face differently. Keep the hour marks
// on the dial plane and swing the bob inside the blue window.
function clock(x,y,id,n,s,{timber,noise}){
    const tall=id===252;
    const u=tall?(x-12.5)/2.96:(x-13.47-.68*(y-12.06))/5.84;
    const v=tall?(y-13.18-.74*(x-12.5))/5.86:(y-12.06)/2.64;
    const r=hypot(u,v);
    if(r<1.11){
        const a=atan2(v,u),tick=abs(sin(a*6));
        const glint=bell(r-.97,.037);
        if(r>.848)return light(0x9d6022,45*glint-37*(u+v)-70*bell(r-1.099,.056));
        const hand=min(hypot(u+.36*sat(-u/.36),v+.22*sat(-u/.36)),
            hypot(u-.29*sat(-v/.61),v+.61*sat(-v/.61)));
        if(r<.124)return light(0xab701c,31-221*(u+v));
        if(hand<.074||r>.61&&tick<.21)return 0x473227;
        return light(0xead9bb,-31*bell(r-.81,.08)-11*v+25*bell(u+v+.63,.18));
    }
    const t=y-16,dx=x-(tall?16.38:16.85)-t*(tall?.74:.94);
    const length=tall?11.66:7.33;
    const gap=min(t,length-t,2.49-abs(dx));
    if(gap>-.45){
        const swing=[.14,-.75,1.01][n];
        const dy=t-length*.62;
        const rod=dx-(t/(length*.62))*swing;
        const a=(dx-swing)/1.24,b=dy/(tall?1.91:1.22),d=hypot(a,b);
        if(gap<.22)return light(0x502906,34*bell(gap+.25,.15)-21*dx);
        if(d<1)return light(0xd79929,68*bell(hypot(a+.28,b+.33),.33)-32*(a+b)-42*d*d);
        if(dy<0&&abs(rod)<.2)return light(0xd79c36,-111*rod);
        return light(0x142773,31*bell(dx+t*.65-2,.76)-23*bell(gap,.54));
    }
    const a=(x+y)*2.72,b=(x-y)*2.68;
    const base=timber(0x7f441b,a,b,28,.81);
    const trim=17*bell(mod(x-y+1.4,7)-.26,.2);
    return light(mix(s.color,base,.36*sat(s.lum/64)),trim+9*(noise(x*4,y*4)-.5)-.42*s.slope-31*s.edge);
}

function dial(x,y,n,s,{noise}){
    const q=noise(3*x,3*y)-.5;
    if(y>11.1){
        const d=x-y-1.08;
        return light(mix(s.color,0xaaa29b,.12),14*q+11*bell(mod(d+6,2.3)-.4,.22)-.51*s.slope-31*s.edge);
    }
    const dx=x-13.5;
    if(abs(dx)<.99&&y>.73)return light(0x9c9485,-50*dx-57*dx*dx);
    const a=atan2((y+9)*.91,dx),r=hypot((y+9)*.91,dx);
    const tick=abs(sin(a*31));
    let c=light(mix(s.color,0x93632a,.34),10*q-.34*s.slope-27*s.edge);
    if(r>14.6&&r<16.33)c=light(c,-53*bell(tick,.22)+12*bell(tick-.32,.16));
    if(n>=3&&n<=18){
        const tip=[2.5,3.5,4.5,5.5,6.5,8.5,10.5,12.5,14.5,16.5,18.5,20.5,22.5,23.5,24.5,25.5][n-3];
        const shadow=tip+(13.5-tip)*sat((y-6)*.16);
        c=light(c,-49*bell(x-shadow,.49));
    }
    return c;
}

function instrument(x,y,id,n,p,s,tools){
    const {pin,noise,timber}=tools;
    const grain=11*(noise(x*3.9,y*3.9)-.5);
    if(id===689){
        const a=n?y:x,b=n?x:y;
        // Two octaves of alternating pale keys and raised accidentals.
        const key=n?b-21:b-20.6;
        if(a>4&&a<24&&key>=0&&key<4.52){
            const t=(a-4)*14/20,u=mod(t,1);
            const dark=![0,3].includes(mod(round(t),7));
            if(dark&&abs(t-round(t))<.166&&key<2.77)
                return light(0x201814,24*bell(t-round(t)+.096,.049)+15*bell(key-2.43,.12));
            return light(0xe5cfaa,grain-85*bell(min(u,1-u),.072)-29*bell(key,.61)-26*bell(key-4.4,.26));
        }
        if(a>6&&a<22.43&&b>4.3+.19*(a-6)&&b<13.85){
            const string=mod(a+.015*b,.919);
            return light(0x4b301d,grain+24*bell(string-.61,.084)+86*bell(string-.33,.104)
                +7*sin(b*4.84)-22*bell(b-13.61,.35));
        }
        if(p===104||p===107){
            return light(0xe8c8a8,grain-40*bell(mod(b,.69)-.3,.092));
        }
        const c=timber(0x3f2518,4*a,4*b,31);
        return light(mix(s.color,c,.31),grain-.38*s.slope-26*s.edge);
    }
    if(id===690){
        if(x>2.59&&x<24.14&&y<9.62){
            const k=floor(x/3),d=x-3*k;
            if(k>0&&d<2.39){
                let c=light(0xbeb7ac,grain+41*bell(d-.56,.35)-41*bell(d-2.21,.22)-43*bell(y-1.04,.33));
                return pin(c,4*(d-1.12),4*(y-2.9),.79);
            }
        }
        return light(mix(s.color,timber(0x854f26,x*3.67,y*4,44),.34),grain-31*s.edge);
    }
    if(id===745||id===691){
        const small=id===691,u=id===745&&n?y:x,v=id===745&&n?x:y;
        const start=small?3.5:5.47;
        const span=small?4.8:20.1;
        const t=(u-start)/span;
        const inside=small?v>4.68&&v<9.36:
            v>2.89+abs(t-.43)*3.3&&v<13.06-abs(t-.51)*16.3;
        if(t>-.02&&t<1.02&&inside){
            const d=mod(t*(small?4:14)+.5,1)-.5;
            if(abs(d)>.137)return -1;
            return light(0xe2cf9c,grain-216*d+15*sin(v*.97));
        }
        const patina=9*sin(2.4*u-1.67*v);
        const edge=min(abs(u-v-1.32),abs(u+v-29.14));
        let c=light(mix(s.color,0xd59b28,.41*sat(s.lum/57)),grain+patina-.48*s.slope-30*s.edge);
        if(!small){
            c=light(c,39*bell(edge-.89,.24)-32*bell(edge-1.32,.19));
            for(const [px,py] of [[3.16,2.66],[28.7,3.37]]){
                const a=u-px,b=v-py,r=hypot(a,b);
                if(r<2.28)c=light(0xe7af36,-22*(a+b)-18*r*r+48*bell(r-1.72,.19));
            }
            const base=v-15.71;
            if(u>=12&&u<23&&abs(base)<1.52)c=light(c,25*bell(base,.27)-42*bell(base-.46,.26));
        }
        return c;
    }
    const c=timber(0x874920,x*3.24,y*4.25,11);
    if(n&&y>6&&y<10&&x>4&&x<12){
        const comb=mod(x,1);
        return light(0x4d4890,91*bell(comb-.48,.12)+15*bell(y-7,.22));
    }
    return light(mix(s.color,c,.29),grain-.37*s.slope-21*s.edge);
}

// The alembic has translucent coils (252 and 254), including five
// poses of bubbles inside the globe. Compose fine highlights over the
// untouched room using the same coverage mode as the cobwebs.
function alembic(x,y,p,s){
    const dx=x-22.63,dy=y-21.52;
    const r=hypot(dx,dy*1.11),glint=bell(dx+9.87,.89)*bell(dy+3.21,4.36);
    let c=-1;
    if(r<14.06){
        const edge=abs(r-12.46);
        if(edge<1.54){
            const flash=94*bell(r-12.4,.41)+64*bell(r-11.51,.22);
            c=light(0x697272,flash-43*edge*edge-2.6*(dx+dy)+86*glint);
        }else if(r<10.95){
            const v=dy-.73;
            const q=hypot(dx,v);
            const turn=atan2(v,dx);
            const line=mod(q-.51*turn,3.15);
            if(line<.32&&q>1.42&&q<8.72)c=light(0xb4b9ac,28*cos(turn)-13*q/8);
            const fleck=hypot(x-floor(x)-.5,y-floor(y)-.5);
            if(p===252&&fleck<.42)c=light(0xffe8b9,12-85*fleck);
            if(glint>.54)c=0xf2f2db;
        }
    }
    if(y<8.07&&x>22&&x<40){
        const a=mod(x-23,4)-1.94;
        const edge=abs(hypot(a*.97,(y-3.91)*.5)-1.63);
        if(edge<.79)c=light(0xaaa191,-68*edge+44*bell(edge-.28,.17)-28*a);
    }else if(y<19.12&&x>14.4&&x<26&&y<21.6-.49*(x-14)){
        const u=19.28-x+.055*(y-13)**2;
        if(abs(u)<2.05)c=light(0xbab8a9,64*bell(u-.74,.23)-31*u*u);
    }
    if(c<0&&s&&r>12.5)return light(s.color,-.34*s.slope-21*s.edge);
    return c;
}

function laboratory(x,y,p,s,id,n,f,tools){
    const {noise,timber,palette}=tools;
    const grain=10*(noise(4*x,4*y)-.5);
    if(id===307){
        if(n===1&&hypot((x-8.38)/3.73,(y-8.45)/3.36)<1){
            const slot=cyclePhase(f,x,y);
            return {slot,color:palette.readUIntBE(slot*3,3)};
        }
        return light(s.color,grain-.4*s.slope-26*s.edge);
    }

    if(id===887){
        const u=x-y-1.21,k=round(u/4),dx=u-k*4;
        if(k>=0&&k<5&&y<5.12&&abs(dx)<1.53){
            const lip=hypot((dx+y-1.8)/1.35,(y-1.8)/.92);
            if(lip<1.1)return light(0x444349,142*bell(lip-.87,.21)-27*dx);
            const shine=80*bell(dx+.45,.33)-33*bell(dx-.66,.28);
            return light(0xc5c9c9,shine+grain-91*(dx/1.52)**2);
        }
        if(y>5.12)return light(mix(s.color,timber(0x804222,4*x,4*y,7),.37),
            grain-24*s.edge+21*bell(y-5.44,.16)-32*bell(y-5.94,.17));
        return light(s.color,-.34*s.slope-24*s.edge);
    }
    const colors=[0x8697da,0xb42018,0x53b319,0xa045bd,0xec8b28];
    const tint=colors[floor(n/6)];
    const horizontal=n%6!==1&&n%6!==4;
    const u=horizontal?x:y,v=horizontal?y:x;
    const glass=s.color;
    const r=glass>>16,g=glass>>8&255,b=glass&255;
    const saturation=max(r,g,b)-min(r,g,b);
    const body=mix(glass,tint??0xa7a1a1,sat(saturation/62)*.3);
    const spec=bell(mod(u-.69*v,6.38)-2.69,.27);
    return light(body,grain+44*spec-18*bell(v-2.6,.19)-.38*s.slope-29*s.edge);
}

export function orreryBrush(source,id,n,tools){
    const {palette}=tools;
    if(gameFrames.has(id))return gameBrush(source,id,n,tools);
    if(id===755)return tracks(source,n,tools);
    const sphereArt=[765,766,958,988].includes(id)?globe(source,id,n,tools):null;
    // Use the clear areas for the animated bubbles instead of opaque brass.
    const material=id===177?{...source,pixels:source.pixels.map(p=>p>=240?255:p)}:source;
    const sample=relief(material,palette);
    return (i,j,p)=>{
        const x=(i+.5)/8,y=(j+.5)/8;
        const s=sample(i,j);
        if(id===177)return alembic(x,y,p,s);
        if(sphereArt)return sphereArt(x,y,p,s);
        if(!s)return -1;
        if(id===744)return telescope(x,y,s,tools);
        if(id===252||id===695)return clock(x,y,id,n,s,tools);
        if(id===284)return dial(x,y,n,s,tools);
        if([307,749,887].includes(id))return laboratory(x,y,p,s,id,n,source,tools);
        return instrument(x,y,id,n,p,s,tools);
    };
}
