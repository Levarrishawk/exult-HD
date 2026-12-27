// SPDX-License-Identifier: GPL-2.0-or-later
// Gate fittings in display pixels. All paired projections use the same
// geometry, including the clear openings in the grille and chain links.
import {light,mix} from './portraits.mjs';

const {abs,cos,sin,asin,sqrt,hypot,exp,floor,round,min,max,PI,SQRT1_2}=Math;
const mod=(x,m)=>x-m*floor(x/m);
const clamp=x=>min(1,max(0,x));
const bell=(x,r)=>exp(-((x/r)**2));

const steps=[385,386,387,973,974];
export const fittings=[
    [271],[272],[276],[277],[949],[950],[879,[16]],
    ...[...steps,426,427,428,429,430].map(id=>[id,[0]])
];

// A polished ridge and a dark return on forged iron. v runs from -1 to 1.
function steel(v,wear=0) {
    return light(0x595959,wear+64*bell(v+0.44,0.23)+19*bell(v+0.18,0.37)
        -48*clamp((abs(v)-0.62)*3.1)-24*v);
}

function bolt(color,x,y,r=2) {
    const d=hypot(x,y);
    if(d>r+1.4)return color;
    if(d>r)return 0x211713;
    return light(0x80705a,65*bell((x+y)/r+0.56,0.38)-38*(x+y)/r-32*bell(d-r,0.5));
}

// Interleave face-on and edge-on links. A hole exposes the background
// (or the drum beneath the chain), even at the smallest scale.
function links(background,u,v,shade=0) {
    const pitch=8;
    const k=round(u/pitch);
    for(const i of [k,k+(u<k*pitch?-1:1)]) {
        const a=u-i*pitch;
        const narrow=i%2!==0;
        const b=v*(narrow?2.15:1);
        const x=a-min(2.25,max(-2.25,a));
        const d=hypot(x,b);
        if(d>4.25 || d<(narrow?0.7:1.55))continue;
        const sheen=bell(d-2.96,0.65);
        return light(0x464041,shade+sheen*(70-12*b)-26*bell(d-4.2,0.63)
            -24*bell(d-1.48,0.5)+12*sin(a*0.87));
    }
    return background;
}

function grille(x,y,noise) {
    // Seven uprights run along the lift axis, spaced five source pixels
    // apart. The two cross straps sit on the front of the grille.
    const i=round((48+y-x)/20);
    const across=(x-y-48+20*i)*SQRT1_2;
    const s=(x+y-60-20*i)*SQRT1_2;
    const width=4.92*clamp((119-s)/11);
    const wear=15*(noise(x,y)-0.5)+10*(noise(x/4,y/4)-0.5);
    let color=-1;
    if(i>=0 && i<=6 && s>=-2.5 && s<119 && abs(across)<width) {
        color=steel(-across/width,wear-29*bell(s+2.5,1.6)-22*bell(s-112,4));
    }
    for(const z of [78,118]) {
        const t=x-z, along=y-z+48;
        if(abs(t)>6.6 || along< -6 || along>126)continue;
        if(abs(t)<5.5) {
            color=steel(t/5.5,wear-17-22*bell(abs(along-60)-66,2));
            if(abs(t)<2.1)color=light(0x605c57,wear+9*t);
        }
        color=bolt(color,t,mod(along+10,20)-10,2.35);
    }
    // Lift chain. The upper link continues into the overhanging housing.
    const a=(x+y-13)*SQRT1_2,b=(y-x-7)*SQRT1_2;
    if(a>=-5 && a<=85 && abs(b)<5) {
        color=links(color,a,b);
        // The other half of this joint is on the housing sprite.
        if(x<3.5 && abs(b)<2.25)color=steel(b/2.25,-21);
    }
    const ring=hypot(x-61,y-68);
    if(ring<7.6 && ring>3.6)color=steel((ring-5.6)/2,6*(68-y));
    return color;
}

function stair(u,v,rise,timber,pin,noise) {
    // The treads project over two posts. Keep the opening below the
    // higher steps clear instead of filling it with a solid riser.
    const z=max(0,u-109,v-39);
    if(z<=10 && u>=z+1 && v>=z+1) {
        const a=u-z,b=v-z;
        if(z>0) {
            const end=u-109>=v-39;
            const wood=end?0x744727:0x573019;
            return light(timber(wood,end?b:a,z,rise,0.65),
                -26*bell(z-9.5,1.4)+13*bell(z-1.8,0.92)-10*bell(b-38,1.7));
        }
        const edge=min(a-1,109-a,b-1,39-b);
        if(edge<0.5 && min(a,110-a)+min(b,40-b)<4.6)return -1;
        const scuff=bell(a-54,23)*bell(b-6,6);
        const wood=timber(0x834d27,a,b,51+rise,1.23);
        const chip=noise(a/2.3,rise);
        const shade=29*scuff+20*bell(b-3.2-chip,1.45)+19*bell(a-3,1)
            -38*bell(edge,1.6)-22*clamp((b-23)/15)-21*bell(a-106,2)
            -21*bell(b-2.5,1.2)*clamp((chip-0.68)*5);
        let c=light(wood,shade);
        for(const t of [10,29])c=pin(c,min(a-12,98-a),b-t,1.8);
        return c;
    }
    for(const along of [8,88]) {
        const lift=max(0,u-along-20,v-33);
        const a=u-along-lift,b=v-10-lift;
        if(lift<7 || lift>rise*16-5 || a<0 || b<0)continue;
        const edge=a>=20?b:a;
        const wood=timber(a>=20?0x59331d:0x6e3d21,lift,edge,rise+14,0.92);
        return light(wood,13*bell(edge-2.5,1.3)-29*bell(edge,1.55)
            -20*bell(lift-10,9)-28*bell(lift-rise*16+5,3.5));
    }
    return -1;
}

// Square oak pillars with a narrow, riveted shoe and a darker socket.
function upright(x,y,timber) {
    const z=max(0,x-33,y-33);
    if(min(x,y)<z+1 || z>78)return -1;
    if(!z) {
        const r=hypot(x-15,y-16);
        return light(0x97653d,10*sin(r*2.55+sin(0.5*y))-33*bell(min(x,y,34-x,34-y),2));
    }
    const t=min(x,y)-z;
    const edge=min(t-1,33-t);
    if((z>66 && z<75) || z<8) {
        const v=z>66?z-70.5:z-4;
        return bolt(steel(v/4.5,x>y?-16:-38),t-16,v,1.86);
    }
    const wood=timber(x>y?0x72452c:0x472817,z,t,x>y?64:65);
    return light(wood,17*bell(t-30,1.12)-29*bell(edge,1.45)-24*bell(z-9,5)-18*bell(z-66,5));
}

// The two oak housings flank the moving spool. Their iron collars and
// fasteners stay put through all four phases of the original animation.
function hoist(u,v,n,timber,noise) {
    let color=-1;
    const b=v-27;
    if(u>=62 && u<153 && abs(b)<15.7) {
        color=steel(b/15.7,-21);
        if(u>75 && u<131) {
            const p=u+2.2*b/15.7;
            const turn=mod(asin(b/15.7)*16+n*4,16);
            const groove=mod(p,7.6)-3.8;
            const shade=32*bell(b+6,4.8)-45*bell(abs(b)-15.7,2.7);
            color=steel(groove/3.8,shade-15+14*sin(turn*PI/8));
            color=links(color,turn,groove,shade-11);
        }
    }
    // The anchor offsets of both portcullises put the first link at
    // (135,60) in this frame. Carry it across the gap to the spool.
    if(u>106 && v>34) {
        const a=(u+v-201)*SQRT1_2,b=(u-v-75)*SQRT1_2;
        if(a>=-38 && abs(b)<5)color=links(color,a,b);
        if(v>56 && abs(b)<2.25)color=steel(b/2.25,-21);
    }
    for(const start of [1,129]) {
        const length=start===1?67:62;
        const a=u-start;
        const z=max(0,a-length,v-36);
        if(z>19 || a<z || v<z+1)continue;
        const t=a-z,q=v-z, end=a-length>=v-36;
        const side=z>0;
        const edge=min(t,length-t,q-1,36-q);
        if(!side && min(t,length-t)+min(q,37-q)<3.2)continue;
        if(!side) {
            const w=mod(q-1,17.5);
            const lip=17*bell(w-2.4,1.2)-33*bell(w-17,1.5);
            const oak=timber(0x965b35,t,w,77+floor(q/18)+start,1.1);
            color=light(oak,lip-31*bell(edge,1.6)+7*(noise(t,q)-0.5));
        } else if(end) {
            const r=hypot((q-21)*0.79,z-9.7)+0.32*cos(q*0.74);
            color=light(0x754225,10*cos(r*2.2)-26*bell(z-19,2)-25*bell(36-q,1.9));
        } else {
            color=light(timber(0x60341d,t,z,37+start),-28*bell(z-19,2.25)-10*bell(t,2));
        }
        const joint=start===1?length-t:t;
        const strap=min(joint-6,length-8-joint);
        if(abs(strap)<5.1 && (!side || !end)) {
            const plate=steel(strap/5.1,side?-32:-12);
            color=side?bolt(plate,strap,z-9,1.84):bolt(plate,strap,min(q-9,28-q),1.92);
        }
    }
    return color;
}

// Winch barrel. Project the stave joints and chain around the curved
// surface with the same angular increment. The axle remains stationary.
function winch(x,y,n,timber,pin,noise) {
    const dy=y-48;
    let color=-1;
    // The two supports are behind the barrel.
    for(const end of [0,1]) {
        const u=x-(end?111:23)-0.28*(y-55);
        if(y>38 && y<98 && abs(u)<7) {
            const leg=timber(0x714329,y,u,83+end);
            color=light(leg,15*bell(u+4,1.2)-32*bell(abs(u)-7,2)-32*bell(y-98,2));
            if(y>86 && y<94)color=bolt(steel((y-90)/4,-25),u,y-90,1.35);
        }
    }
    const crank=x-46-0.48*(y-5);
    if(y>=4 && y<=32 && abs(crank)<4.7)color=steel(crank/4.7);
    if(hypot(max(0,abs(x-46)-6),y-5)<4.15)color=steel((y-5)/4.2,-14);
    const radius=30;
    // Far cheek and the projecting edges of the two iron hoops.
    for(const a of [28,88]) {
        const d=hypot((x-a)*1.3,dy);
        if(d<35)color=light(0x452c1a,19*bell(d-32,1.4)-32*bell(d-35,1));
    }
    if(abs(dy)<radius) {
        const theta=asin(dy/radius), front=cos(theta);
        const u=x+front*13;
        if(u>=20 && u<106) {
            const a=theta*radius+n*5;
            const groove=mod(a,15);
            const shade=25*bell(dy+12,9)-16*dy/radius-29*bell(30-abs(dy),5);
            const wood=timber(0x653924,u,groove,91);
            color=light(wood,shade-39*bell(groove-1,1.2)+13*bell(groove-3,1.2));
            for(const t of [25,98]) {
                if(abs(u-t)<5.4)color=pin(steel((u-t)/5.4,shade-13),u-t,groove-7,1.52);
            }
            // Wound links alternate direction on successive wraps.
            const across=u-35+theta*1.6;
            if(across>=-4 && across<=55) {
                const i=round(across/10);
                color=links(color,a+8*i,across-i*10,shade-12);
            }
        }
    }
    const dx=(x-101)*1.42;
    const d=hypot(dx,dy);
    if(d<=33.3) {
        const grain=timber(0x82502e,y,x,21,0.7);
        color=light(grain,10*cos(d*1.71)-18*dy/radius+6*(noise(x,y)-0.5));
        if(d>24.4)color=steel((d-29)/4.5,-18-0.63*dy);
        if(d<17)color=steel((d-10)/7,-17-1.8*dy);
        if(d<9.5)color=bolt(0x31251a,dx,dy,7.5);
        for(let j=0;j<5;j++) {
            const a=(j+n/3)*PI*2/5;
            color=bolt(color,dx-28*cos(a),dy-28*sin(a),1.75);
        }
    }
    // Front grip and boss.
    if(x>102 && x<124 && abs(dy)<5.2)color=steel(dy/5.2,-19);
    const handle=x-123+dy*0.36;
    if(abs(handle)<3.9 && abs(dy)<12)color=steel(handle/4,-3);
    return bolt(color,x-123,dy,3.35);
}

export function fittingBrush(id,n,timber,noise,pin) {
    const vertical=id===271 || id===276 || id===950 || steps.includes(id);
    const rise=steps.includes(id)?steps.indexOf(id)+1:id-425;
    return (sx,sy)=>{
        const x=(sx+0.5)/2,y=(sy+0.5)/2;
        const u=vertical?y:x, v=vertical?x:y;
        if(id===271 || id===272) {
            const across=v-(id===272?4:0);
            return across<0?-1:grille(across,u,noise);
        }
        if(id===276 || id===277)return hoist(u,v,n,timber,noise);
        if(id===949 || id===950)return winch(u,v,n,timber,pin,noise);
        if(id===879)return upright(x,y,timber);
        return stair(u,v,rise,timber,pin,noise);
    };
}
