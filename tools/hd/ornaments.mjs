// SPDX-License-Identifier: GPL-2.0-or-later
// Columns, stepped bases and lecterns. One design pixel is two samples.
import {light,mix} from './portraits.mjs';
import {sculpture} from './sculpture.mjs';

export const ornamentFrames=new Map([
    [687,5],[913,6],[920,5],[544,10],[718,6],[724,1],
    [508,3],[512,3],[854,22],[486,6],[906,4],[945,2]
]);

const {min,max,abs,hypot,exp,sin,cos,sqrt,floor}=Math;
const bell=(x,s)=>exp(-x*x/(s*s));
const mod=(x,m)=>x-m*floor(x/m);
const stoneEdge=0x302b2c;

function marble(c,x,y,f) {
    const vein=0.19*x+0.092*y+2.1*f.noise(x/22,y/20)+0.4*sin(y*0.26)+0.24*f.noise(x/3,y/3);
    const fleck=f.hash(floor(x),floor(y))-0.5;
    return light(c,14*fleck+20*(f.noise(x/6,y/6)-0.5)+9*sin(vein)
        -19*bell(mod(vein,6.28)-2.76,0.11)+7*bell(mod(vein,6.28)-2.94,0.16));
}
function bevel(d) {
    return -49*bell(d-1,1.06)+31*bell(d-3.5,1.24)-27*bell(d-5.5,0.98)+12*bell(d-7,0.71);
}
function brass(t,d) {
    return light(0xc58a38,53*cos(0.12*t)-70*bell(d-2.9,0.75)+38*bell(d+1.3,0.81)+9*sin(t*0.8));
}

// A round top seen from above is a circle. Its profile, along the
// southeast lift axis, extends to the front tangent of that circle.
function roundColumn(x,y,f) {
    const a=(x-y)*0.707107,z=(x+y-52)*0.707107;
    const r=hypot(x-26,y-26),b=hypot(x-107,y-107);
    const d=abs(a);
    const top=z-sqrt(max(0,25*25-d*d));
    const base=z-112-sqrt(max(0,23*23-d*d));
    if(r<25.6) {
        if(r>24.3) return stoneEdge;
        return marble(light(0xb1aba3,bevel(25-r)-0.42*(z+a)-9*bell(r-16,0.68)),x,y,f);
    }
    if(d<25 && top>=0 && top<7.2)
        return marble(light(0x79736e,bevel(top+1)-0.96*a),x,y,f);
    const rim=z-sqrt(max(0,21*21-d*d))-14;
    if(d<21 && rim<4 && z>10) return brass(a,rim);
    if(d<14.8 && z>0 && z<110+sqrt(222-a*a)) {
        const collar=min(rim-5,110+sqrt(222-a*a)-z);
        if(collar<4.3) return brass(a,collar-1.4);
        if(d>13.7) return stoneEdge;
        const fret=cos(a*1.08);
        const luminosity=36*bell(a+5.8,4.6)-25*(d/14)**2+6*fret-15*bell(fret+1,0.34)
            -26*bell(collar-6,2.7)+8*bell(collar-8,1.16);
        return marble(light(0x49474b,luminosity),a,z,f);
    }
    if(d<20 && z>95 && base<0 && z<113+sqrt(400-a*a))
        return brass(a,0.5*(z-110-sqrt(400-a*a)));
    if(b<25.6) return marble(light(0x96918a,bevel(25.6-b)-0.5*a),x,y,f);
    if(d<23 && base>=0 && base<6.6) return marble(light(0x686360,bevel(base)-0.74*a),x,y,f);
    return -1;
}

function pilaster(s,x,y,id,n,f) {
    const full=id===687;
    const red=full?n===3:n===2||n===3;
    if(!full && !red) {
        // A column built into a wall may show only the capital and
        // a sliver of the foot. Leave both parts on their own masks.
        const u=x-y,z=(x+y)*0.5;
        const a=u-22;
        const round=hypot((x-27)*0.84,y-3);
        const cap=n===5?100:round;
        const foot=hypot(x-107,y-82);
        if(cap<24 || foot<24) {
            const d=min(cap,foot);
            return marble(light(0xaaa29b,bevel(24-d)-0.64*a-16*s.edge),x,y,f);
        }
        if(cap<32 || foot<30) return brass(a,min(cap,foot)-28);
        const shade=39*bell(a-7,5)-21*bell(a+12,3)+9*cos(a*0.92);
        return marble(light(0x49464a,shade-18*s.edge+5*sin(z/9)),a,z,f);
    }
    // Project a stack of mouldings along the lift axis. The front
    // and side edges of each collar meet at the same depth.
    const large=full && n<2;
    const w=large?(n?76:71):42,h=full?w:22;
    const length=large?(n?76:77):78;
    const z=max(x-w,y-h);
    const a=min(x-z,y-z);
    const side=x-w>y-h;
    const stone=large?(n?0xc8bcb0:0x887a70):0xb5aea8;
    if(z<0) {
        const d=min(x,y,-z);
        return marble(light(stone,bevel(d)-17*bell(d-10,0.86)+11*bell(d-11.5,1)),x,y,f);
    }
    const t=min(z,length-z),u=side?y-z:x-z;
    const width=side?h:w;
    if(t<7.7 || a<3.1) {
        const d=a<3.1?min(abs(x-length),abs(y-length),length-z):t;
        return marble(light(stone,bevel(d)-33+(side?11:-16)-17*s.edge),x,y,f);
    }
    if(t<11 && !large) return brass(u,t-10);
    let c=large?stone:red?0x871526:0x3b3840;
    const k=min(u,width-u),b=min(t-10,k-4);
    let shade=(side?0:-29)-31*bell(k-1,2.1)+23*bell(k-4,1.38)-26*bell(t-10,2.8);
    if(large) {
        if(n===1) shade+=bevel(b-6)-25*bell(b-11,2.47)-12;
        else shade+=14*cos(u*0.72)-19*bell(mod(u,8.74)-4.35,1.47);
    } else {
        shade+=24*bell(u-0.54*width,0.21*width)+10*bell(k-6,1.04);
    }
    return marble(light(c,shade-20*s.edge),u,z,f);
}

function plinth(x,y,n,f) {
    // Stepped top, skirt and lower slab. The moss and dark stains
    // distinguish the worn, overgrown and marked versions of this base.
    const a=min(x,y),b=max(x,y),k=abs(x-y);
    const lip=min(a,67-b);
    const lower=min(a-4,107-b);
    if(lip<0 && lower<0) return -1;
    let value=0;
    if(lip>=0) value=bevel(lip)-21*bell(lip-11,1.16)+11*bell(lip-13,1.14)
        +12*bell(lip-19,1.6)-12*bell(lip-17,1.15);
    else if(k<65 && b<84) value=bevel(b-67)-48+22*bell(b-79,1.6);
    else value=bevel(lower)-16-23*bell(lower-10,1.62)-12*bell(b-86,2.74);
    let c=marble(light(n===1?0x656165:0x908d88,value),x,y,f);
    const moss=f.noise(x/16,y/15)+0.64*f.noise(x/5,y/5)+0.29*f.hash(floor(x),floor(y));
    if(n===3||n===5) c=mix(c,light(0x4e562a,value*0.56+31*(moss-1)),moss-(n===3?0.22:0.74));
    if(n===2||n===4) {
        const line=abs(0.47*y-x+21+6*sin(y*0.18));
        const stain=0.91*bell(line,11)+0.8*bell(hypot(x-36,y-34),31);
        c=mix(c,light(0x711622,value*0.53+17*(moss-1)),stain+moss-1.13-(n===4?0.45:0));
    }
    return c;
}

function lectern(x,y,open,f) {
    const w=open?43:31,tilt=open?0.29:-0.46;
    const top=y-(open?1:14)-tilt*x;
    const lip=min(x-1,w-x,top,63-top);
    if(lip>=0){
        const wood=f.timber(0xb16b32,y,x,2);
        if(lip<1.4) return 0x32190f;
        if(abs(lip-5.7)<0.7) return brass(y,0);
        const stud=min(hypot(x-4,top-4),hypot(w-x-3,top-4),
            hypot(x-4,top-59),hypot(w-x-3,top-59));
        if(stud<1.48) return light(0xebbd62,-36*stud);
        return light(wood,bevel(lip)+14*bell(x-w+9,1)-21*bell(x-w+11,1.14));
    }
    const v=x-w,u=y-v;
    if(v>0 && v<(open?36:40) && u>=(open?11:1) && u<71) {
        const edge=min(v,(open?36:40)-v,u-10,71-u);
        if(open && edge>5.5 && v>11) return -1;
        const wood=f.timber(0x72381e,u,v,4);
        if(edge<1.62) return 0x321a13;
        if(edge<3.3) return light(wood,21);
        if(!open && abs(edge-7)<1) return brass(u,1.8);
        if(!open && abs(abs(u-40)*0.56+abs(v-20)-6)<1.1) return 0xbf853e;
        return light(wood,bevel(edge-4)-17*bell(v-6,3.45));
    }
    if(!open && x>=w && y>4 && y<111 && y-x<41 && y>x-w && x<71)
        return light(f.timber(0x683117,x,y,5),-16);
    const base=y-x;
    const d=min(base-36,76-base,y-60,111-y);
    if(d>0 && x>0 && x<78 && y<x+77 && (x<w || y>99 || !open))
        return light(f.timber(0x67371e,y,x,5),bevel(d)-18*bell(y-78,4));
    return -1;
}

export function ornament(source,id,n,palette,f) {
    if(id===697) return (i,j)=>lectern(((n<2?i:j)+0.5)/2,((n<2?j:i)+0.5)/2,n%2,f);
    if(id===718) return (i,j)=>plinth((i+0.5)/2,(j+0.5)/2,n,f);
    if(id===687 && n===2) return (i,j)=>roundColumn((i+0.5)/2,(j+0.5)/2,f);
    if(id===687 || id===913 || id===920) {
        const surface=f.surface(source,palette);
        return (i,j)=>{
            const x=(i+0.5)/2,y=(j+0.5)/2,s=surface(x,y);
            return s ? pilaster(s,id===913?y:x,id===913?x:y,id,n,f) : -1;
        };
    }
    return sculpture(source,id,n,palette,f,marble);
}
