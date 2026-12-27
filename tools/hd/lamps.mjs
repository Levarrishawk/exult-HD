// SPDX-License-Identifier: GPL-2.0-or-later
// Black Gate lamp posts. Both shape numbers share one outline for each
// frame. Coordinates below are display pixels, with four samples per pixel.
import {mix,light} from './portraits.mjs';

const {abs,min,max,exp,hypot,sin,cos,sqrt,SQRT1_2}=Math;
const clamp=t=>min(1,max(0,t));
const bell=(d,r)=>exp(-((d/r)**2));
const line=0x191318;
const rose=[0x22171a,0x58392d,0xa47b66,0xe3c3aa];
const iron=[0x131319,0x343339,0x65656a,0xadaeae];
const bronze=[0x291609,0x563012,0x935221,0xd79b49];

function metal(ramp,t) {
    const v=clamp(t)*3;
    return v<1?mix(ramp[0],ramp[1],v):v<2?mix(ramp[1],ramp[2],v-1):mix(ramp[2],ramp[3],v-2);
}
function roll(r,q,ramp) {
    const t=q/r;
    const v=0.18+0.13*t+0.36*bell(t-0.3,0.43)+0.35*bell(t-0.36,0.14)
        +0.25*bell(t+0.67,0.12);
    return mix(line,metal(ramp,v),r-abs(q)-0.18);
}
function boss(x,y,r,ramp) {
    const d=hypot(x,y);
    const v=0.53+0.18*(x-y)/r-0.42*(d/r)**2+0.64*bell(hypot(x-0.29*r,y+0.34*r),r*0.48);
    return mix(line,metal(ramp,v),r-d-0.18);
}

// The reflected sky, wick and pool of fire are confined to the panes.
function glass(z,b,width,lit) {
    const t=abs(b)/width;
    const sky=0.44*bell(t-0.69+0.008*z,0.064)+0.22*bell(t-0.79+0.009*z,0.13);
    if(!lit) {
        const c=mix(0x352426,0xa58576,0.23+0.29*bell(z,7)+0.16*b/width);
        return mix(c,0xffedcd,sky);
    }
    const core=0.86*bell(z+0.4,8)*bell(t-0.44,0.49);
    const c=mix(0xd8670f,0xffcb41,0.14+0.78*bell(z,11)+0.12*b/width);
    return mix(c,0xffffed,core+sky);
}

// The city light has a small rounded button above a broad bell and
// a pair of low windows. Only the ladder bar turns between views.
function city(z,b,x,y,lit) {
    const d=abs(b);
    let c=-1;
    const q=74-y,a=abs(x-74);
    if(a<55 && abs(q)<4.6) {
        c=roll(4.6,q,rose);
        if(lit)c=mix(c,0xffac22,0.56*bell(a-33,13)*bell(q,2.4));
    }
    if(abs(a-53)<7.4) {
        const r=7.6+0.92*cos((a-53)*0.6);
        if(abs(q)<r)c=roll(r,q,rose);
        if(a>54 && hypot(a-54,q)<6.75)c=boss(a-54,-q,6.75,rose);
    }
    if(z>78 && z<218.4 && d<5.85) {
        c=light(roll(5.85,b,rose),11*bell(z-146,36)+3*cos(z*0.3+b));
    }
    if(abs(z-216)<4.8 && d<10.2) {
        const u=z-216-1.4*sqrt(max(0,1-(b/10.2)**2));
        if(abs(u)<4.1)c=light(roll(10.2,b,rose),11*bell(u+2,0.7)-38*bell(u-3,1));
    }
    // The shaft and the cap stay on the same projected vertical. At this
    // viewing angle a circular rim projects to a wide ellipse. Follow its
    // near half all the way to the tangent on either side of the cylinder.
    const tilt=0.705;
    const rim=r=>tilt*sqrt(max(0,r*r-b*b));
    const radius=20.75;
    const wall=z-rim(radius);
    // Short neck behind the cup. Draw the cup over it so the rim passes
    // in front of the socket and the two ends of the ladder bar.
    if(z>77 && z<98+rim(8.1) && d<8.1) {
        const neck=z-rim(8.1);
        c=light(roll(8.1,b,rose),-24*bell(neck-89,3)+16*bell(neck-95,0.9));
    }
    if(d<radius && z>34 && wall<79) {
        const side=b/radius, near=sqrt(1-side*side);
        const glint=bell(side-0.48,0.32)+0.54*bell(side+0.63,0.24);
        const base=0.14+0.18*near+0.11*side+0.34*glint;
        c=metal(rose,base);
        // Keep the two panes inset. Their top and bottom edges follow
        // the hoop. The outer posts are foreshortened toward the sides.
        const u=wall-60.5;
        const inside=min(d-1.85,16.7-d,9.65-abs(u));
        if(inside>0) {
            const reflect=bell(d-10.4+u*0.15,1.5)+0.25*bell(d-13.7,0.6);
            const core=bell(u+0.9,8.1)*bell(d-8,5.8);
            c=lit ? mix(0xd16d18,0xffda57,0.22+0.86*core)
                  : mix(0x302326,0x947364,0.23+0.51*core+0.2*side);
            c=mix(c,lit?0xfffee2:0xe7d3be,lit?0.94*core+0.22*reflect:0.39*reflect);
            c=light(c,-47*bell(inside,1.26)-17*bell(u+9,2.5)
                +14*bell(u-8,0.7)*near-15*bell(d-16,2.3));
        } else if(wall<70.2) {
            const rib=d<5?b:b-Math.sign(b)*18.7;
            c=light(roll(2.35,rib,rose),lit?14:-6);
        } else {
            // The rounded bottom of the lantern is a continuous bronze
            // ring. The highlight travels around the front of the bowl.
            const t=wall-70.2;
            c=metal(rose,base+0.24*bell(t-2.85,1.45)-0.12*bell(t-6.6,1.95));
            c=light(c,25*bell(t-1.2,0.66)-32*bell(t-0.24,0.65)-46*bell(t-8,1.1)
                +16*bell(t-5.4,0.65)*near-13*bell(t-6.2,0.68));
            if(lit)c=mix(c,0xff992c,0.43*bell(t-1.2,1.75)*bell(d-9,6));
        }
        if(d>radius-1.32 || wall>77.5)c=line;
    }
    // Broad spun shade with a rolled lower edge. Project each band
    // with its own radius so it wraps the glass, even at the sides.
    const hood=26.3,hem=z-rim(hood);
    const crown=39.5-24.9*sqrt(max(0,1-(b/hood)**2));
    if(d<hood && z>=crown && hem<=48.4) {
        const side=b/hood;
        const sheen=bell(b-10+0.12*(z-33),10);
        const l=0.35+0.18*side+0.32*sheen+0.11*bell(z-26,8);
        c=metal(rose,l-0.19*bell(z-crown,2.6)-0.23*bell(hem-42,5));
        c=light(c,8*bell(b+15,2.1)+2.4*sin(3.1*b+0.09*z)
            -27*bell(hypot(z-19,b)-12.6,2.5)+10*bell(hem-39,0.84));
        if(hem>41.6) {
            c=metal(rose,0.14+0.13*side+0.35*sheen+0.16*bell(hem-43.7,1.3));
            c=light(c,20*bell(hem-43,0.69)-30*bell(hem-46,1.26));
        }
        if(z-crown<1.14 || d>hood-1.37 || hem>46.86)c=line;
    }
    const knob=hypot(z-18.2,b);
    if(knob<12.1)c=boss(b,z-18.2,12.1,rose);
    if(d<12.25 && z>=18 && z<=21.8+rim(12.25)) {
        const base=z-rim(12.25);
        if(base>16.5) {
            c=light(roll(12.25,b,rose),-20*bell(base-21,1.24));
            if(lit&&abs(b)<9.5 && abs(base-19)<1.25 && abs(cos(0.39*b))>0.54)c=0xffda75;
        }
    }
    return c<0?c:light(c,wear(z,b));
}

function wear(z,b) {
    return 2.2*sin(0.62*z+0.93*b)+2.4*sin(z*3.42+1.32*b)*cos(2.4*b-0.36*z)
        +3.1*sin(z*0.44+sin(0.75*b))*cos(1.7*b);
}

// The other twelve forms share a square projecting hood. The second
// roof in each pair has a raised square vent with six points of light.
function square(x,y,z,b,ramp,vent,lit) {
    const d=abs(b),top=max(x,y),tail=min(x,y);
    if(top<1 || tail<1)return -1;
    let c=-1;
    if(top<75 && z>53 && d<24.8 && tail>34) {
        const rib=min(abs(d-2.25),abs(top-71.8));
        c=metal(ramp,0.28+0.20*b/24+0.27*bell(z-94,6));
        if(d<20 && d>2.85 && z<94-0.15*d && top<71.5) {
            c=glass(z-80+0.22*d,b,20,lit);
            c=light(c,-69*bell(min(71.5-top,94-0.15*d-z,20-d,d-2.85),1.3));
        }
        if(rib<1.25)c=light(roll(2.4,rib,ramp),-17);
        if(d<2.85)c=roll(2.85,b,ramp);
        if(top>73.5)c=line;
    }
    const eave=54.1+0.17*max(0,tail-24);
    if(top<eave && tail>=2+0.07*(top-8)) {
        const h=eave-top;
        const facet=b>0?0.63:0.39;
        c=metal(ramp,facet+0.14*bell(top-11,7)-0.22*bell(h-7,5)
            +0.06*cos(tail*0.39+0.38*sin(top*0.12)));
        c=light(c,3.5*sin(1.34*top+0.15*tail)+2.5*cos(1.82*tail));
        if(d<3.3)c=roll(3.3,b,ramp);
        if(h<5.3)c=light(roll(3.2,h-2.45,ramp),-26*bell(h,1));
        if(tail<3.5+0.07*(top-8))c=line;
    }
    if(vent && top<36.4 && tail>1.2) {
        const edge=top-30;
        if(edge>0) {
            c=roll(3.55,edge-2.9,ramp);
            if(lit && abs(edge-3)<1.84 && abs(tail-16)<11 && cos(tail*0.785)>-0.26)
                c=mix(0xffab26,0xffffce,bell(edge-3,1.45));
        } else {
            const rim=min(tail-1.2,-edge);
            c=metal(ramp,0.52+0.23*(b/21)+0.19*bell(top-9,6)-0.22*bell(d,2));
            if(rim<4.2)c=light(roll(2.8,rim-1.8,ramp),tail<5?12:-20);
        }
    } else if(!vent && top<13.9 && tail>1.4) {
        c=metal(ramp,0.48+0.28*b/9-0.32*bell(d,1.9)+0.22*bell(top-4,2));
        if(top>12.6||tail<2.7)c=line;
    }
    return c;
}

// Trace a living or dormant vine around the post. Each fork meets
// the winding stem and the same leaves stay put when the light changes.
function vine(z,b,c,green) {
    const t=(z-97)*0.156, center=6.4*sin(t), q=b-center;
    if(z>96 && z<207 && abs(q)<2.1 && (c===-1 || cos(t)>0))
        c=light(roll(2.1,q,bronze),-22);
    for(let j=0;j<10;j++) {
        const start=101+10.4*j,v=z-start;
        if(abs(v)>20)continue;
        const side=j%2?1:-1, root=6.4*sin((start-97)*0.156);
        const u=(b-root)*side;
        const mid=0.017*u*u-0.76*u;
        const len=11+3*cos(4*j)-side*root;
        if(u>=0 && u<len && abs(v-mid)<1.32 && (c===-1 || u>7 || cos(t)>0))
            c=light(roll(1.32,v-mid,rose),-14);
        if(!green)continue;
        for(const f of [-1,1]) {
            const dx=(u-(len-4.4))/6.2, dy=(v-mid+f*3.6)/7.6, a=abs(dx+0.38*dy*f);
            const rim=1-(a**1.39+dy*dy+0.19*cos(7*dy)*a);
            if(rim<0 || abs(b)<4 && cos(t)<-0.35)continue;
            c=mix(0x0c1c0b,0x406922,0.12+0.65*rim+0.19*dx-0.1*dy);
            c=light(c,27*bell(a,0.087)-19*bell(rim,0.15)+6*cos(9*dy-5*a));
        }
    }
    return c;
}
export function streetLamp(source,n,lit) {
    if(n<0 || n>=14 || source.w!==(n<2?41:n<6?40:39) || source.h!==(n<2?41:39))
        throw new Error('Unexpected street lamp dimensions or orientation');
    const ramp=n%4>=2?iron:bronze;
    return (sx,sy)=>{
        const x=(sx+0.5)/2,y=(sy+0.5)/2;
        const z=(x+y)*SQRT1_2,b=(x-y)*SQRT1_2;
        if(n<2)return city(z,b,n===0?x:y,n===0?y:x,lit);
        let c=-1;
        if(z>96 && z<215 && abs(b)<6.25 && max(x,y)<154.4)c=roll(6.25,b,ramp);
        if(z>80 && abs(b)<27 && (n<6 || n>=10))c=vine(z,b,c,n<6);
        if(z<107) {
            const head=square(x,y,z,b,ramp,n%2,lit);
            if(head!==-1)c=head;
        }
        return c<0?c:light(c,wear(z,b));
    };
}
