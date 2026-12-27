// SPDX-License-Identifier: GPL-2.0-or-later
// The well is assembled in Exult. Keep the curb (470) separate from
// the windlass (740), which moves through twelve frames in each finish.
import {mix,light} from './portraits.mjs';

const {PI,abs,atan2,asin,cos,exp,floor,hypot,max,min,sin,sqrt,SQRT1_2:Q}=Math;
const clamp=t=>min(1,max(0,t));
const mod=(x,p)=>x-p*floor(x/p);
const bell=(d,r)=>exp(-((d/r)**2));
const ink=0x191416;
const cx=73,cy=64,opening=42;
const limestone=[0xafa49b,0xbab0a6,0xaa9f97,0xbfb5a8,0xada49f,0xb8aba0];

function band(t,gold=false) {
    const c=gold?0xbd8221:0x605953;
    return light(c,42*bell(t+0.26,0.52)+57*bell(t+0.46,0.12)
        -57*abs(t)**2-22*t);
}

function bolt(x,y,r,gold) {
    const d=hypot(x,y);
    if(d>r-1) return ink;
    return light(band(y/r,gold),-33*d/r+54*bell(hypot(x+1,y+1),1.45));
}

function chasedGold(u,v) {
    const mark=mod(v+5,17)-8.5;
    const cut=abs(mark)+abs(u*1.47);
    return light(0xb87d1c,10*cos(0.31*v)+5*sin(3.4*u+v*0.6)
        -38*bell(cut-6,0.79)+31*bell(cut-5,0.65)+26*bell(cut,2));
}

// Split each upright across the original two sprites. Evaluate the same
// bevels, grain and foot bands on both sides of the join.
function upright(x,y,gold,timber) {
    const right=x>60;
    const u=(x-y-(right?69:-61))*Q;
    const v=(x+y-(right?121:-9))*Q;
    const len=right?104:74;
    if(!right && v>50 && hypot(x-cx,y-cy)<61.5) return -1;
    const edge=min(9.3-abs(u),v+9,len-v);
    if(edge<0) return -1;
    if(edge<1.3) return ink;
    const post=gold?chasedGold(u,v):timber(0x815032,v,u,right?19:48,1.24);
    const collar=v-(right?len-11:47);
    if(abs(collar)<4.7) {
        if(abs(collar)>3.8) return ink;
        if(hypot(collar,u-2)<2.3) return bolt(u-2,collar,2.3,gold);
        return light(band(-u/8,gold),22*bell(collar+2.9,0.75)-22*bell(collar-3,0.91));
    }
    return light(post,(u<0?-35:6)+29*bell(u-1.1,1.1)+18*bell(u-6,1.1)
        -21*bell(v-10,9)-20*bell(edge-1,1.1));
}

// A joint has a recessed bed of mortar and a chipped, sunlit arris.
function joint(d) {
    return -58*bell(d,1.16)-17*bell(d,2.55)+29*bell(d-2,0.96);
}

// Lay out the capstones by angle. Carry each joint around the lip,
// then stagger the two lower courses along the projected cylinder.
function capIndex(a) {
    return 14*a/(2*PI)+0.19+0.18*sin(3*a)+0.083*cos(5*a);
}

function curb(x,y,gold,noise,timber) {
    const dx=x-cx,dy=y-cy;
    const t=(dx-dy)*Q,s=(dx+dy)*Q;
    const r=hypot(t,s);
    const grain=noise(x*1.15,y*1.15)-0.5;
    const pit=noise(x/2.1,y/2.1)-0.5;
    const drift=noise(x/11,y/11)-0.5;
    const chip=clamp(6*(pit-0.23));
    const radius=61.5+1.25*drift-0.8*chip;
    const outer=radius-r;
    const inner=r-opening+1.35*drift+0.74*chip;
    const depth=s-sqrt(max(0,radius*radius-t*t));
    const bottom=gold?46.5:43;
    const dist=hypot(t,s-clamp(s/bottom)*bottom);
    const outline=radius-dist;
    if(x<30 || x>=129 || y>=78) {
        const post=upright(x,y,gold,timber);
        if(post!==-1) return post;
    }
    if(outline<0) return -1;
    if(outline<1.45) return 0x211d1c;

    const a=atan2(t,s);
    const course=depth<=8.2?0:depth<25?1:2;
    const fleck=noise(x/4.7+5,y/4.7)-0.5;
    const relief=34*grain+28*pit+53*drift-29*chip+30*fleck;
    const wobble=1.19*pit+0.64*grain+1.26*drift+1.63*fleck;
    if(inner<0) {
        // Behind the coping, courses recede into the shaft. The near
        // wall occludes all but a sliver of the water at the bottom.
        const drop=s+sqrt(max(0,opening**2-t*t));
        const q=asin(max(-1,min(1,t/opening)));
        const k=mod(drop+1+wobble,15);
        const seam=mod(q*opening+11*floor((drop+1)/15)+wobble,24);
        const value=relief*0.45-23*bell(min(k,15-k),1.32)
            -21*bell(min(seam,24-seam),1.25)+8*bell(k-3,1.4);
        const fade=clamp((drop-3)/54);
        const shadow=light(0x514e4e,value-24*bell(inner+1,2.8)-14*abs(t)/opening);
        let col=mix(shadow,0x0e1015,fade);
        if(drop>60) {
            const glint=bell(s-26-1.3*sin(t*0.44),0.7)*bell(t+5,8);
            col=light(0x11171b,glint*33+5*drift);
        }
        return col;
    }

    const face=outer>=0;
    const arc=asin(max(-1,min(1,t/radius)));
    const theta=face?a:arc;
    const stone=course===0 ? capIndex(theta)
        :arc*radius/25+course*0.47+sin(arc*7)*0.13;
    const block=floor(stone+0.5);
    const gap=(stone-block)*(face?r*2*PI/14:26)+wobble;
    const worn=clamp((3.5-min(abs(gap),abs(outer),abs(inner)))/2.8);
    const chips=worn*(37*fleck+19*grain-28*chip);
    const color=limestone[mod(block*5+course,limestone.length)];
    const base=gold?mix(color,0x78797c,0.74):color;
    if(face) {
        const shade=13*sin(theta-0.7)-29*bell(inner,1.4)+24*bell(inner-2.6,1.15)
            +21*bell(outer-2.6,1.3)-24*bell(outer,1.18);
        const grime=clamp(0.4+drift*1.7)*bell(inner-2,3.8);
        const cap=light(base,shade+joint(gap)+relief+chips-22*grime);
        // A soft occlusion under the shaft and under each bearing.
        return light(cap,-29*bell(y-35,10)*clamp((103-x)/11)
            -30*bell(t-49,8)-21*bell(t+44,8));
    }
    if(gold && depth>=40) {
        const q=depth-43;
        return abs(q)>2.4?ink:light(band(q/3,true),18*sin(arc*7));
    }
    const seam=depth-(depth<16?8.2:25)+wobble+0.92*sin(7*arc);
    const foot=clamp((depth-32)/10);
    const shade=0.51+0.19*t/radius-0.23*foot;
    const b=mix(0x251f21,base,shade);
    const chisel=joint(gap)+joint(seam)+14*bell(depth-1.7,1.1);
    const side=light(b,relief*0.97+0.76*chisel+chips-20*bell(seam-2,2.3)
        -20*bell(depth-11,3.7)-15*bell(t-49,10));
    const moss=clamp(0.33+drift+fleck+0.49*pit)*clamp(foot+0.42*bell(seam-2,2.5));
    return mix(side,light(0x464627,29*grain+65*pit),0.82*moss);
}

// The center of the projecting grip follows the original four poses.
const handles=[[-21,61],[-70,69],[-70,6],[-32,-18]];
const positions=[0,0,1,2,3,0,1,0,3,2,1,0];

function crank(x,y,pose,gold) {
    const [gx,gy]=handles[pose];
    const dx=gx+48,dy=gy-26;
    const u=x+48,v=y-26;
    const a=clamp((u*dx+v*dy)/(dx*dx+dy*dy));
    const radius=hypot(u-a*dx,v-a*dy);
    const grip=hypot(x-gx+clamp((gx-x)/15)*15,y-gy);
    if(grip<4.8) {
        if(grip>3.75) return ink;
        if(abs(x-gx+13)<1.6 || abs(x-gx+2)<1.6) return band((y-gy)/4,gold);
        return light(0x593622,42*bell(y-gy+1.6,1.1)-8*(y-gy));
    }
    if(hypot(x-gx,y-gy)<5) return bolt(x-gx,y-gy,5,gold);
    if(hypot(u,v)<6.4) return bolt(u,v,6.4,gold);
    if(radius<3.6) {
        const t=(u*dy-v*dx)/hypot(dx,dy);
        return radius>2.7?ink:band(t/3);
    }
    return -1;
}

// Several parallel turns around the barrel, with finer, opposing
// twists in the hemp. The gilt well uses dark metal instead.
function rope(u,v,gold) {
    const twist=mod(v*1.21+u*0.63,4.7);
    const base=gold?0x696666:0xb4824b;
    return light(base,27*bell(twist-1,0.8)-44*bell(twist-3.1,0.87)
        -63*u*u-20*u);
}

function drum(x,y,pose,gold,timber) {
    const d=y-26;
    const roll=abs(d);
    const collar=min(abs(x+35),abs(x-93));
    if(x<-51 || x>100) return -1;
    if(collar<6.1 && roll<15.6) {
        if(collar>5.2 || roll>14.4) return ink;
        const rivet=mod(d+5,10)-5;
        if(hypot(collar,rivet)<2.18) return bolt(collar,rivet,2.18,true);
        return light(band(d/15,gold),-27*bell(collar-3.7,0.84));
    }
    if(x<-40 || x>97) {
        if(roll<6.8) return roll>5.5?ink:band(d/6);
        return -1;
    }
    // The handle turns the wood and the rope fibers together. Highlights
    // stay on the sunlit side of the cylinder.
    const rotation=pose*PI/2;
    const turn=x-0.23*d-4.3;
    if(turn>=0 && turn<31.5 && roll<16.3) {
        const k=mod(turn,5.25)-2.625;
        if(roll>15.1-0.27*k*k) return ink;
        const coil=rope(k/2.65,d+rotation*16,gold);
        return light(coil,-0.28*d*d-2.5*d+38*bell(d+7,3.1));
    }
    if(roll>13) return -1;
    if(roll>11.7) return ink;
    const sy=asin(d/13)*13;
    const wood=gold?chasedGold(sy,x):timber(0x8e532d,x,sy-rotation*13,36,1.15);
    const shine=gold?64:36;
    const shade=shine*bell(d+7.8,1.8)+13*bell(d+3,3.6)-3.9*d-0.26*d*d
        -29*bell(collar-6,2.2)-28*bell(turn-32,2.1);
    return light(wood,shade);
}

// The bucket translates down-right in the same projection as the posts.
// Clip it in the plane of the mouth as it passes below the stone rim.
function pail(x,y,lower,full,timber) {
    if(lower && hypot(x-cx,y-cy)>opening-0.7) return -1;
    const shift=lower?20:0;
    const u=(x-y)*Q, v=(x+y-118-2*shift)*Q;
    const a=abs(u),r=hypot(u,v);
    const bail=hypot(u,v+2);
    if(v<-2 && abs(bail-22)<2.1) {
        return abs(bail-22)>1.35?ink:band((bail-22)/1.6);
    }
    if(hypot(a-18,v)<3.25) return bolt(a-18,v,3.25,true);
    if(r<19) {
        if(r>=17.7) return ink;
        if(r>14.8) return band((r-16.2)/1.9);
        if(full && v>-8) {
            const glint=bell(v-3+sin(u*0.45),1)*bell(u-1,7);
            const reflection=bell(v+3+0.7*sin(u*0.65),0.74)*bell(u+6,3);
            return light(0x344950,66*glint+54*reflection+0.85*v-23*bell(r-14,1.5));
        }
        return light(0x361d12,6*sin(atan2(u,v)*10)-0.9*v-15*bell(r,7));
    }
    if(a>19 || v<0) return -1;
    const lip=sqrt(19**2-u*u);
    const depth=v-lip;
    if(depth>19 || depth<0) return -1;
    if(a>17.9 || depth>17.7) return ink;
    const hoop=abs(depth-9)-5.5;
    if(abs(hoop)<2) return abs(hoop)>1.38?ink:band(hoop/1.65);
    const board=mod(u+18,6);
    const c=timber(0x9f562c,v,u,6,0.62);
    return light(c,1.32*u-0.11*u*u-46*bell(board,0.85)-21*bell(6-board,0.72));
}

function mechanism(x,y,n,gold,timber) {
    if(x<-8) {
        const handle=crank(x,y,positions[n],gold);
        if(handle!==-1) return handle;
    }
    const axle=drum(x,y,positions[n],gold,timber);
    if(axle!==-1) return axle;
    const support=upright(x,y,gold,timber);
    if(support!==-1) return support;
    if(y<31 || x<25) return -1;
    const stage=min(n,12-n);
    if(stage===0) {
        const d=hypot(x-55,y-54);
        if(d<7.5 && d>3.3 && (x>=51 || y>=53))
            return abs(d-5.4)>1.5?ink:band((d-5.4)/1.7);
    } else if(stage<3) {
        const c=pail(x,y,stage===2,n>6,timber);
        if(c!==-1) return stage===2?mix(c,0x171518,0.22):c;
    }
    const t=(x-y-4)*Q;
    const reach=stage===0?49:stage===1?42:stage===2?63:95;
    if(abs(t)>3.2 || y>reach) return -1;
    if(abs(t)>2.47) return ink;
    return light(rope(t/2.7,y*1.41+positions[n]*2,gold),-39*clamp((y-69)/24));
}

export function well(source,n,id,timber,noise) {
    // The windlass sits one tile east, one north and two lifts up.
    // Register both shapes in display pixels relative to the curb.
    const base=id===470;
    const ox=4*(37-source.left);
    const oy=4*((base?35:19)-source.above);
    return (sx,sy)=>{
        const x=ox+(sx+0.5)/2, y=oy+(sy+0.5)/2;
        return base?curb(x,y,n===1,noise,timber):mechanism(x,y,n%12,n>=12,timber);
    };
}
