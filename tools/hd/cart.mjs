// SPDX-License-Identifier: GPL-2.0-or-later
// Cooperage and wheelwright's work in 4x display pixels. Each brush
// receives the shared timber and noise functions from architecture.mjs.
import {mix,light} from './portraits.mjs';

const {PI,atan2,asin,sqrt,cos,sin,hypot,abs,min,max,floor,exp,SQRT1_2:Q}=Math;
const clamp=t=>max(0,min(1,t));
const mod=(x,p)=>x-p*floor(x/p);
const bell=(d,r)=>exp(-((d/r)**2));
const ink=0x1e1410;
const iron=0x474345;
const oak=0x925734;
const groove=(q,w)=>-48*bell(q,1.04)+22*bell(q-2,0.89)-24*bell(w-q,1.35);

function rivet(c,x,y,r=1.8) {
    const d=hypot(x,y);
    if(d>r+0.8)return c;
    if(d>r)return ink;
    return light(0x97785a,48*bell(d,0.84*r)-56*(x+y)/r-34*d/r);
}

function strap(t,s,r,illumination) {
    if(abs(t)>r-0.93)return ink;
    const stain=8*sin(s*0.29)+5*sin(t*2.15+s*0.8)+4*cos(2.8*s+0.2*t);
    const c=light(iron,stain+illumination+39*bell(t+r-1.7,0.88)
        -27*bell(t-r+1.7,0.69)+15*bell(t+0.5,1.26));
    return rivet(c,mod(s+13,23)-11.5,t,min(1.82,r*0.42));
}

// The four wheel frames advance by an eighth of a turn. The original
// discs have solid planking. Raise six radial braces over the planks.
// Keep the contact patch, axle and lighting fixed as the face turns.
function wheel(x,y,n,timber) {
    const dy=y-74, dx=x-44;
    const radius=66;
    const u=dx/0.44,v=dy-0.42*u;
    const r=hypot(u,v);
    const phase=(n+1)*PI/4;
    const q=atan2(v,u)+phase;
    const sun=cos(atan2(v,u)+1.11);
    if(r>radius) {
        // The thickness of the tyre is parallel to the axle.
        const k=1+0.42**2;
        const disc=radius**2-dy*dy/k;
        if(disc<0)return -1;
        const inner=0.44*(dy*0.42/k-sqrt(disc/k));
        const t=dx-inner;
        if(t>0 || t< -12)return -1;
        const arc=asin(dy/(radius*sqrt(k)))*radius;
        const joint=mod(arc+phase*radius,PI*radius/6);
        if(t< -10.7 || t> -1 || joint<1.6)return ink;
        const gleam=54*bell(dy+36,13)-dy*0.39;
        return light(iron,gleam+16*bell(t+9.7,0.85)-17*bell(t+3.2,1.36)
            +6*sin(arc*0.63+t)+24*bell(joint-2.8,0.79));
    }
    const hub=hypot((dx-9)/0.54,dy-0.62*(dx-9));
    if(hub<13) {
        if(hub>11.6)return ink;
        if(hub>7.8)return light(0x776250,23*bell(hub-9,0.71)-3.2*dy);
        return rivet(0x302a26,dx-9,dy,3.26);
    }
    if(hypot((dx-clamp(dx/9)*9)/0.55,dy)<13)
        return light(iron,-2.2*dy+31*bell(dy+7,1.6)-28*bell(abs(dy)-12,1.3));
    if(r>60)return r>64.1?ink:light(iron,28*sun+35*bell(r-63,0.79)-24*bell(r-61,1));
    if(r>48) {
        const joint=mod(q*54,PI*54/6);
        const c=light(timber(oak,q*54,r,18,0.74),18*sun+groove(joint,PI*54/6)
            +19*bell(r-58,0.93)-39*bell(r-49,1.35));
        return rivet(c,joint-6,r-54,2.37);
    }
    const a=u*cos(phase)-v*sin(phase), b=v*cos(phase)+u*sin(phase);
    const angle=mod(q+PI/6,PI/3)-PI/6;
    const t=r*sin(angle), half=6.6-0.052*r;
    const width=abs(t)-half;
    if(width<0) {
        const brace=timber(0xb2723d,r,t,26,0.86);
        return light(brace,17*sun-35*bell(width,1.06)+22*bell(t+half-1.9,0.92)
            -29*bell(r-14,4.8));
    }
    const plank=timber(0x754121,a,b,floor(b/17),0.75);
    return light(plank,groove(mod(b,17),17)+11*sun-29*bell(width,2.6)-23*bell(r-47,3.3));
}

// Standing barrel. Model the swelling of the staves between the hoops
// in the projected axis so the outline and rings share the same curve.
function barrel(x,y,open,timber) {
    const dx=x-26,dy=y-25;
    const t=(dx-dy)*Q,s=(dx+dy)*Q;
    const r=hypot(t,s), rim=23.4, length=43.5;
    const a=atan2(t,s);
    if(r<=rim){
        if(r>22.2)return ink;
        if(r>=17.7) {
            const cut=mod(a*20,PI*40/16);
            return light(0xc78a50,groove(cut,PI*40/16)+21*bell(r-20.4,0.84)
                -39*bell(r-18,0.68)-13*cos(a));
        }
        if(open) {
            const d=s+sqrt(max(0,17.7**2-t*t));
            const arc=asin(t/17.7)*17.7;
            const wood=timber(0x7a4525,d,arc,floor(arc/7),0.65);
            const c=light(wood,groove(mod(arc,7),7)-38*bell(d,2));
            return mix(c,0x1e100c,clamp((d+4)/25));
        }
        const wood=timber(0xba723b,s,t,floor((t+14)/9));
        const lid=light(wood,groove(mod(t+14,9),9)-36*bell(r-17,1.49));
        const plug=hypot(t-8,s+5);
        if(plug>3.2)return lid;
        return plug>2.35?0x552c19:light(0xb27748,-4*(s+5));
    }
    const bulge=2.45*sin(PI*clamp(s/length));
    const reach=hypot(s-clamp(s/length)*length,t);
    if(reach>rim+bulge)return -1;
    if(reach>rim+bulge-1.4)return ink;
    const arc=asin(max(-1,min(1,t/(rim+bulge))));
    const side=arc*24;
    const depth=s-sqrt(max(0,(rim+bulge)**2-t*t));
    const hoop=depth-(depth<22?8:35);
    const lit=cos(arc-0.61);
    if(abs(hoop)<3.95)return strap(hoop,side,3.95,41*lit-13);
    const plank=floor(side/(PI*3));
    const wood=timber(mix(0x5f321b,0xc47836,lit),depth,side,plank+50,0.92);
    return light(wood,groove(mod(side,PI*3),PI*3)-30*bell(abs(hoop)-4,1.38)
        +7*sin(plank*7)-30*bell(depth-length,3.2));
}

function tap(x,y) {
    const ring=hypot((x-181)*1.33,y-85);
    if(ring<12 && x<184) {
        if(ring>10.5)return ink;
        return light(0x805735,35*bell(ring-7,1.2)-2.9*(y-85));
    }
    // Rounded valve handle and spindle.
    const grip=hypot(x-192-20*clamp((x-192)/20),y-67);
    if(grip<4){
        if(grip>2.92)return ink;
        return light(0xad7143,48*bell(y-65.7,0.88)-8*(y-67));
    }
    if(abs(x-202)<5 && y>=70 && y<81) {
        if(abs(x-202)>4)return ink;
        return light(0x8c6333,57*bell(x-201,1.53));
    }
    const tip=hypot((x-219)*0.75,(y-99)*1.75);
    if(tip<5.35)return tip<3.45?0x201713:0x88603a;
    if(x<181 || x>226)return -1;
    const d=x<213?abs(y-85):y<90?abs(hypot(x-213,y-90)-5):abs(x-219);
    if(d>7 || y>99 || (x<213 && y>92))return -1;
    if(d>5.75)return ink;
    if(x>212 && y>91)return light(0x67452c,75*bell(x-217,1.42)
        -24*bell(x-214,0.74)+28*bell(y-96,0.87));
    const arch=hypot(x-212,y-91);
    const shine=x<212?bell(y-82,1.31):bell(arch-9,1.47);
    return light(0x805833,54*shine-4*(y-84)-42*bell(x-187,1.05)
        -45*bell(x-208,0.84)+31*bell(x-210,1.11));
}

// Large tapped casks are two distinct shapes. The upright projection
// includes a timber cradle and shows the shaded end of the cask.
function cask(x,y,stand,timber) {
    const dy=y-73;
    const u=(x-157-0.16*dy)/0.62;
    const r=hypot(u,dy);
    if(x>168){
        const metal=tap(x,y);
        if(metal!==-1)return metal;
    }
    if(r<=68) {
        if(r>66.4)return ink;
        const angle=atan2(u,dy);
        const cut=mod(angle*61,PI*122/20);
        if(r>57) return light(stand?0xb76d34:0xce8d4b,
            groove(cut,PI*122/20)-43*bell(r-58,0.99)+28*bell(r-64,1.2)+17*sin(angle));
        const v=(u-dy)*Q;
        const wood=timber(stand?0x8e4d27:0xbf7034,(u+dy)*Q,v,floor(v/17)+32,1.06);
        const c=light(wood,groove(mod(v,17),17)-45*bell(r-56,3.1)+11*sin(floor(v/17)*3.8));
        return rivet(c,mod(v,17)-8.5,r-51,1.82);
    }
    const width=68+4.2*sin(PI*clamp((x-48)/107));
    const back=48+0.16*dy-0.62*sqrt(max(0,68**2-dy**2));
    const end=157+0.16*dy;
    if(x>=back && x<=end && abs(dy)<width){
        const arc=asin(dy/width);
        const across=arc*68;
        const along=x-back;
        if(along<1.8 || abs(dy)>width-1.68)return ink;
        const t=along-(along<54?16:98);
        const shine=cos(arc+0.24);
        if(abs(t)<6.5)return strap(t,across,6.5,70*shine-24);
        const index=floor(across/20);
        const base=mix(0x512715,0xc77c3f,shine);
        const wood=timber(base,along,across,index+60,1.23);
        const seam=mod(across,20);
        const patina=7*sin(along*0.049+index*17)+5*cos(0.81*across)
            +8*sin(index*13)-21*bell(seam-1.2,1.8);
        return light(wood,groove(seam,20)+patina
            -37*bell(abs(t)-7,1.95)+16*bell(arc+0.39,0.36));
    }
    if(!stand)return -1;
    if(x<78 || x>222 || y<46 || y>177 || x-y< -77 || x-y>130)return -1;
    const cap=x>197;
    const along=cap?y:x, across=cap?x:y;
    const plank=timber(cap?0x804628:0x62331a,along,across,18+floor(across/18));
    const d=min(222-x,177-y,77+x-y,130-x+y);
    if(d<2.3)return ink;
    return rivet(light(plank,groove(mod(across,18),18)+25*bell(d-4,1.7)
        -27*bell(r-68,12)),x-210,y-157,3);
}

// Both the small and large casks have dedicated continuous outlines.
// Standard frames have two samples along each display axis.
export function roundProp(id,n,timber) {
    return (sx,sy)=>{
        const x=(sx+0.5)/2,y=(sy+0.5)/2;
        if(id===774)return wheel(x,y,n,timber);
        if(id===819)return barrel(x,y,n===1,timber);
        return id===258?cask(y,x,true,timber):cask(x,y,false,timber);
    };
}

// Register the bed to the tile anchors. The grain and plank seams must
// continue across the overlapping edges of adjacent cart components.
const joints=[-120,-97,-74,-54,-30,-8,12,34,59,78,98];
function bed(x,y,source,id,n,timber) {
    const end=id===660;
    const right=n%4<=1;
    const u=x-source.left*4+(right?96:0);
    const v=y-source.above*4+(end?-128:n<4?128:0);
    const up=n%4===0||n%4===3;
    const beam=end && (up?y<26:y>=29);
    const outer=min(u+(end?116:108),96-u);
    if(outer<1.6 || (end && (up?y:source.h*4-y)<1.9))return ink;
    if(beam){
        const t=up?y:source.h*4-y;
        const wood=timber(0xaf7647,u,t,62,0.92);
        const k=min(abs(u-71),abs(u+88));
        if(k<5)return strap(k,mod(t,26)-1,5,14);
        return light(wood,23*bell(t-5,1.2)-41*bell(t-2,1.6)-34*bell(t-24,1.93));
    }
    let index=0;
    while(index<joints.length-2 && u>=joints[index+1])index++;
    const s=u-joints[index],width=joints[index+1]-joints[index];
    // Stretch the growth rings differently on each board. Adjacent
    // pieces of the same board must share the same phase.
    const a=v*(0.66+0.23*sin(index*9.28))+37*index;
    const plank=timber(0xa56b40,a,s,index+19,1.11);
    const foot=n<4&&!end;
    const cross=foot?120-v:end?v+150:500;
    const shade=12*sin(2.25*index)-26*bell(abs(u+6)-85,14)
        +6*sin(0.067*v+index*11)+4*cos(v*0.31+0.57*s)-21*bell(outer-2,2);
    if(foot && v>116) {
        const d=v-116;
        if(d>9.6)return ink;
        return rivet(light(timber(0x784727,u,v,35),25*bell(d-2,1.04)-33*bell(d,1.1)),
            s-10,d-5,1.32);
    }
    const split=bell(s-6.9-0.43*sin(v*0.24),0.68)*bell(mod(v+index*71,153)-40,14);
    const scuff=sin(2.3*u+0.07*v)*bell(v+12*sin(u*0.3),43)*bell(u+3,37);
    let c=light(plank,groove(s,width)+shade-22*bell(cross,4)-37*split+9*scuff);
    if(foot||end)c=rivet(c,s-width/2,cross-11,1.46);
    return c;
}

function railing(x,y,source,timber) {
    const far=source.w===16;
    const u=x-(far?16:8);
    const t=mod(y-4*source.above-x+128+5,128)-5;
    const brace=t<12 && u<36;
    if(brace) {
        const q=t-3.5;
        const c=light(timber(0x84512b,x,q,56),24*bell(q+4,1.2)-32*bell(q+7.1,1.35)
            -33*bell(q-6,1.2));
        return rivet(c,mod(u+10,20)-10,q,2.05);
    }
    if(u>28){
        return light(timber(0xad7549,y-source.above*4,u,65),-42*bell(u-28,2)+21*bell(u-33,1.43));
    }
    const q=mod(u+10,20)-10;
    if(abs(q)>7.2)return ink;
    const wood=timber(0x744423,y-source.above*4,q,floor(u/20)+36);
    const along=t>115?t-128:t;
    if(abs(along+q-20)<4.8)return strap(along+q-20,q+3,4.8,17-q*4);
    return light(wood,23*bell(q+3.6,1.25)-q*3.7-28*bell(abs(q)-7,1.1));
}

function drawbar(x,y,n,c,source,original,timber) {
    const flipped=[1,2,5,6,9,10,13,14].includes(n);
    const v=y-(flipped?source.h*4-10:10);
    // Retain the leather harness near the end of its two special frames.
    if((c>=180 && c<=191) || ((n===7||n===12) && x<42))return original;
    if(abs(v)>9.6) return light(original,8*sin(x*0.71));
    const u=x-source.left*4;
    const clampPos=mod(u+33,54)-27;
    if(abs(clampPos)<5.7)return strap(clampPos,v+6,5.7,16-3*v);
    const wood=timber(0x83512e,u,v,82);
    return light(wood,26*bell(v+4,1.2)-4*v-33*bell(abs(v)-8.7,0.82));
}

// Cart seats are separate furniture objects. Protect openings under
// the seat and use the original shading to distinguish rails and legs.
function chair(x,y,n,s,timber) {
    const across=n%2===0;
    const a=across?x:y, b=across?y:x;
    const leg=s.lum<77;
    const along=leg?(a+b)*Q:a,side=leg?(b-a)*Q:b;
    const board=floor(side/13);
    const base=mix(leg?0x4b2817:0x9b5c31,s.color,0.33);
    const wood=timber(base,along,side,board+9,0.91);
    const seam=leg?0:groove(mod(side,13),13)*0.68;
    const c=light(wood,seam+max(-24,min(22,-0.29*s.slope)));
    if(leg)return c;
    return rivet(c,mod(a+6,46)-22,mod(b,26)-7,1.39);
}

export function carriage(s,x,y,source,id,n,c,timber) {
    if(id===652 || id===660)return bed(x,y,source,id,n,timber);
    if(id===773)return railing(x,y,source,timber);
    if(id===757)return drawbar(x,y,n,c,source,s.color,timber);
    if(id===292)return chair(x,y,n,s,timber);
    const top=n===0?14:30;
    const k=hypot(x-22,y-top);
    if(n<2 && k<14){
        if(k>12.5)return ink;
        if(k>8.8)return light(iron,39*bell(k-10,1.16)+top-y);
        return rivet(timber(0x95572e,y,x,39),x-22,y-top,2.86);
    }
    return light(timber(0x603518,x+y,x-y,41),s.lum*0.21-14);
}
