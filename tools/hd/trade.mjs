// SPDX-License-Identifier: GPL-2.0-or-later
// Black Gate trade equipment. The existing world frames define every
// canvas, anchor and animation sequence, including the small held poses.
import {light,mix} from './portraits.mjs';
import {ink,mod,bell,sat,grit,rect,axis,brass,steel,rail,water} from './workshop.mjs';
import {textile} from './weaving.mjs';
import {mill} from './mill.mjs';
import {market} from './merchants.mjs';

const {abs,min,max,hypot,sin,cos,floor,atan2,PI}=Math;
const forge=[[991,2],[719,4],[741,8],[623,5],[994,5],[998,6],[916,4]];
const weaving=[[261,16],[651,4],[653,3],[654,10],[851,10],[698,9]];
const machinery=[[711,8],[830,2],[158,3],[862,4],[880,4],[917,3],[933,4],[710,1],
    [934,3],[941,3],[942,3],[951,3],[656,2],[437,1]];
const farm=[[625,5],[626,5],[620,5],[589,5],[1023,6]];
const goods=[[518,25],[803,1],[802,2],[644,8],[645,2],[646,2],[760,15],[546,16]];
// The last two 998 frames are loose particle effects.
export const tradeFrames=new Map([...forge,...weaving,...machinery,...farm,...goods]
    .map(([id,count])=>[id,Array.from({length:count},(_,i)=>i)]));
// The remaining dust frames are dark smudges, unrelated to the mills.
tradeFrames.set(224,[6,7]);

function trough(id,n,x,y,f) {
    if(id===719) [x,y]=[y,x];
    const gilded=n>=4,level=n%4;
    const w=140,h=76,z=max(0,x-w,y-h);
    if(x<z || y<z || z>=28) return -1;
    const east=x-w>y-h,u=(east?y:x)-z;
    const a=min(x,w-x),b=min(y,h-y),outer=min(a,b);
    const base=gilded?0x69686a:0x9d7967;
    const fleck=13*grit(x,y,f)+20*(f.noise(x/6,y/6)-0.5)+8*sin(x/6+y/13);
    if(z===0) {
        const lip=rect(x-11,y-11,w-22,h-22,4);
        if(lip<0) {
            if(outer<1.55) return ink;
            if(gilded && abs(lip+6)<1.75) return brass((lip+6)*0.56);
            return light(base,27+fleck+31*bell(outer-3,1.2)-35*bell(lip+1,1.6)
                -18*bell(a-b,0.63)-19*bell(a+b-13,0.63));
        }
        const depth=level?40-8*level:37;
        const wall=min(x,y);
        if(wall<depth) {
            const corner=x-y;
            return light(base,fleck-(corner>0?55:37)-19*bell(corner,1.6)-23*bell(lip,4)
                -18*bell(wall-depth,1.9));
        }
        if(level) return water(x,y,min(lip,wall-depth),f);
        return light(base,fleck-23-35*bell(lip,3)-18*bell(wall-depth,2));
    }
    const joint=min(u,(east?h:w)-u);
    if(z>26.5 || joint<1.2) return ink;
    if(gilded && (joint<7 || z>19 || z<4.5)) {
        const t=min(joint,26-z,z);
        return f.pin(brass(0.8*cos(t*0.94)),mod(u+3,16)-8,z-22,1.55);
    }
    const v=light(base,fleck+((id===719)!==east?-34:-12)+18*bell(z-3,1.2)
        -21*bell(z-5,1.4)-15*bell(z-23,2));
    return f.pin(v,joint-7,z-11,1.65);
}

function anvil(x,y,n,f) {
    const dx=x-(n?38:34),dy=y-17,dx0=x-(n?6:1);
    const a=abs(dx),b=abs(dy);
    const grain=grit(x,y,f)*14+13*(f.noise(x/3,y/3)-0.5);
    let c=-1;
    const foot=rect(x-16,y-34,60,17+n*3,4);
    if(foot>=0) {
        c=foot<1.6?ink:n?brass((y-41)/8,grain-17):steel((y-40)/7,grain-22);
        c=f.pin(c,abs(x-46)-24,y-45,2);
    }
    const waist=16+0.081*(y-38)**2;
    if(y>=25 && y<=45 && abs(x-41-0.46*(y-30))<waist)
        c=steel((x-45)/waist,grain-49+36*bell(y-43,1.47)-23*bell(y-33,3));
    const horn=11.4-(x-66)*0.288-abs(dy+0.9);
    if(x>58 && horn>0 && x<103) c=horn<1.5?ink:steel((dy+1)/max(1,horn+abs(dy+1)),grain);
    const rim=rect(dx0,y-1,66,31,6);
    if(rim>=0) {
        const nick=f.noise(x*0.32,y*0.41);
        const v=grain+17*sin((x+y)*0.094)+48*bell(rim-2.7,0.88)
            -22*bell(rim-5,0.9)-34*sat((nick-0.68)*6);
        c=rim<1.5?ink:light(n?0x625d55:0xa6a6a2,v);
        if(rect(dx0-7,y-10,6,6,1.1)>0) c=0x302b2d;
        if(n) c=light(c,33*bell(hypot(a,b)-7,1.3)-31*bell(hypot(a,b),5));
    }
    return c;
}

function hammer(n,x,y,f) {
    let u,v,l;
    if(n<2) [v,u,l]=axis(x,y,19,18,58,55);
    else {
        if(n===3) [x,y]=[y,28-x];
        if(n===4) y=28-y;
        u=x-18; v=y-10; l=20;
    }
    const a=abs(u),w=n<2?18:17;
    let c=rail(-1,v,u,-3,0,l,0,3.9,f,10);
    if(n<2 && v>24 && v<l-3 && a<5) {
        c=a>3.9?ink:light(n?0x61331d:0x72422a,17*cos(u*0.8)-25*bell(mod(v-u*0.45,5)-2,0.83));
        if(v<27 || v>l-6) c=brass(u/5,-14);
    }
    const d=min(w-a,(a>w-7?8.7:6.4)-abs(v));
    if(d>0) {
        c=d<1.3?ink:steel(v/7,10*grit(x,y,f)-27*bell(a-w+7,1.4)+21*bell(d-2.4,1));
        c=f.pin(c,u,v,2.23);
    }
    return c;
}

function tongs(n,x,y) {
    if(n===3) [x,y]=[y,40-x];
    const h=n?40:52;
    if(n===4) y=h-y;
    const t=y/(n?17:21),a=abs(x-10);
    const u=a-(t>1?5.4*sat((t-1)*2.7):5.7*sin(PI*(0.18+0.82*t)));
    const r=hypot(a,y-(n?17:21));
    if(r<4.3) return r<2.7?brass((x-10)/3):ink;
    if(abs(u)>2.84 || y<1.1 || y>h-1) return -1;
    return abs(u)>1.72 || y>h-2?ink:steel(u/2,-15);
}

function shoe(n,x,y) {
    if(n===1) [x,y]=[y,x];
    if(n===2) [x,y]=[y,20-x];
    if(n===4) y=20-y;
    const a=x-12,b=y-9;
    const d=hypot(a,b>0?b:b*0.29)-7.5;
    if(y<1.2 || abs(d)>3.32) return -1;
    if(abs(d)>2.35) return ink;
    const t=atan2(b,abs(a));
    if(abs(d)<0.81 && abs(mod(t+0.3,0.67)-0.36)<0.113) return 0x241e1b;
    return n===5?light(0xed5a27,55*cos(d)):steel(d/2,-19);
}

function ironRod(c,x,y,x1,y1,x2,y2,w) {
    const [u,v,l]=axis(x,y,x1,y1,x2,y2);
    const r=hypot(v,max(-u,u-l,0));
    if(r>w) return c;
    return r>w-1.1?ink:steel(v/w,-20);
}

function heldTool(id,n,x,y,w,h,f) {
    if(n===3) [x,y,h]=[y,w-x,w];
    if(n===4) y=h-y;
    const rake=id===620,hoe=id===626,spade=id===625;
    const root=rake?(n===2?34:46):hoe?26:spade?(n===3?10:30):18;
    const end=spade?57:rake?33:hoe?35:67;
    let c=rail(-1,x,y,root,end,root,h+1,4.2,f,4,0xad6e39);
    const base=rake?(n===2?41:37):hoe?15:spade?17:18;
    c=ironRod(c,x,y,root,end+4,base,end-13,4.1);
    c=ironRod(c,x,y,base,end-13,base,rake?11:hoe?10:37,4);
    if(rake) {
        const t=mod(x,8)-4;
        if(y>1 && y<10 && x>2 && x<78 && abs(t)<2.33) c=steel(t*0.47,-23);
        if(rect(x-2,y-8,76,7,1.5)>0) c=steel((y-11)/3,-14);
    } else if(hoe) {
        const d=min(y-2,15-y,x+0.75*y-11,51-x-0.72*y);
        if(d>=0) c=d<1.5?ink:steel((y-9)/6,18*bell(d-3,0.84));
    } else if(spade) {
        const a=x-21+(y-19)*0.29;
        const d=min(14-abs(a),y-1-a*a*0.054,38-y);
        if(d>0) c=d<1.5?ink:steel(a/14,17*bell(d-2,1.1)-16*bell(a,1.5)+7*grit(x,y,f));
    } else {
        const dir=n===4?-1:1;
        for(let j=-1;j<=1;j++){
            const a=base+dir*j*10;
            c=ironRod(c,x,y,base,44,a+dir*5,34-j*4,3.3);
            c=ironRod(c,x,y,a+dir*5,34-j*4,a-dir*4,10-j*4,2.7);
        }
    }
    return c;
}

function farmTool(id,n,x,y,f,source) {
    const rake=id===620,hoe=id===626,spade=id===625;
    if(n>=2) return heldTool(id,n,x,y,4*source.w,4*source.h,f);
    if(n===1) {
        // Preserve the hand opening between the two original runs.
        if(x>=(rake?45:56) && x<(rake?54:66)) return -1;
        if(spade) [x,y]=[4*source.h-y,1.05*x+1];
        else {
            x=4*source.w-x;
            if(rake) [x,y]=[y,x];
        }
    }
    const len=rake?98:hoe?105:spade?124:101;
    const [u,v,l]=axis(x,y,...(rake?[131,4,58,77]:[4,len, len-29,35]));
    let c=rail(-1,u,v,0,0,l,0,4.1,f,7,0xb0784b);
    if(rake) {
        c=rail(c,x,y,62,74,37,85,3.8,f,9,0x737074);
        if(rect(x-1,y-82,77,7,2)>=0) return steel((y-85)/3,-17);
        const root=x-0.54*(y-88),d=mod(root,8)-4;
        if(root>0 && root<79 && y>86 && y<102 && abs(d)<2.45)
            return abs(d)<1.32?steel(d/1.4,-13):ink;
        return c;
    }
    if(hoe) {
        c=rail(c,x,y,75,38,82,17,3.9,f,12,0x6f6361);
        const d=min(x-80,103-x,y-2,0.94*(x-78)+28-y,y+0.75*(x-82)-13);
        return d<0?c:d<1.35?ink:steel((x-92)/12,22*bell(d-2.3,0.9));
    }
    const a=u-l;
    if(spade) {
        const d=min(14-abs(v),a+4,44-a-0.057*v*v);
        if(d>0) return d<1.4?ink:steel(v/14,13*grit(x,y,f)+27*bell(d-2.3,1.1)-19*bell(v,2.5));
        return c;
    }
    if(a>-2 && a<5 && abs(v)<15) return steel((a-2.5)/3);
    const prong=mod(v+4,8)-4;
    if(a>=4 && a<31 && abs(v)<13 && abs(prong)<2.2-0.031*a)
        return steel(prong/2,-19);
    return c;
}

function straw(s,x,y,f) {
    if(!s) return -1;
    const g=f.noise(x/13,y/11);
    const a=x*0.62+y+4*sin(x/8+y/17)+3*g;
    const b=y*0.67-x+6*cos(y/7+x*0.1)+3*g;
    const l=mod(a,4.6),m=mod(b,5.7);
    const fiber=bell(l-2.3,0.64)-bell(l-1.2,0.56)+0.64*(bell(m-2,0.63)-bell(m-1.2,0.68));
    const tuft=f.noise(x/5,y/7),p=mod(x*(0.8-tuft)+y+g*18,7);
    const v=14*fiber+22*grit(x,y,f)+32*(g-0.5)+35*(tuft-0.5)
        +29*bell(p-2,0.61)-33*bell(p-1,0.63);
    return mix(light(mix(0x573414,0xf2c64f,s.lum/207),v),ink,0.75*s.edge);
}

function dust(n,x,y,f) {
    const a=x-35,b=y-33;
    const grain=grit(x,y,f),lump=f.noise(x/8,y/7),r=hypot(a,b);
    const lip=29-r+20*(lump-0.5)+11*grain;
    if(lip<0 && (lip<-6 || grain<0.31)) return -1;
    if(n===7) {
        const shaving=mod(x+y*0.6+5*sin(y/6)+4*lump,6);
        return light(0xd2a46b,38*grain+28*bell(shaving-2,0.8)-23*bell(shaving-1,0.45)
            +16*lump-19*sat((5-lip)/6));
    }
    return light(0xefe5cb,21*grain+16*(lump-0.5)-24*sat((6-lip)/7)-0.37*(a+b));
}

export function trade(source,id,n,palette,f) {
    const sample=f.surface(source,palette);
    const group=[weaving,machinery,goods].find(list=>list.some(([shape])=>shape===id));
    const draw=group===weaving?textile:group===machinery?mill:group===goods?market:null;
    return (i,j,slot)=>{
        const x=(i+0.5)/2,y=(j+0.5)/2;
        if(id===719 || id===741) return trough(id,n,x,y,f);
        if(id===991) return anvil(x,y,n,f);
        if(id===623) return hammer(n,x,y,f);
        if(id===994) return tongs(n,x,y);
        if(id===998) return shoe(n,x,y);
        if(id===224) return dust(n,x,y,f);
        if(farm.some(([shape])=>shape===id) && id!==1023) return farmTool(id,n,x,y,f,source);
        const s=sample(x,y);
        if(draw) return draw(id,n,x,y,s,f,source,slot);
        if(id===1023) return straw(s,x,y,f);
        if(id===916) return s?mix(light(s.color,31*grit(x,y,f)+s.slope*0.18),ink,s.edge):-1;
        throw new Error('Unmapped trade shape '+id);
    };
}
