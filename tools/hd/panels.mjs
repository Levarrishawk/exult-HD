// SPDX-License-Identifier: GPL-2.0-or-later
// Object-sized floor panels, wagon decking, cliff edges and straw roofs.
import {light,mix} from './portraits.mjs';
import {block} from './masonry.mjs';

const {min,max,abs,exp,sin,cos,hypot,floor}=Math;
const mod=(x,m)=>x-m*floor(x/m);
const bell=(x,r)=>exp(-((x/r)**2));
const sat=x=>min(1,max(0,x));
const seq=(count,start=0)=>Array.from({length:count},(_,n)=>n+start);
export const panelFrames=new Map([
    [161,seq(13)],[162,seq(9)],[189,seq(3,13)],[368,seq(4,8)],
    [369,seq(4,5)],[370,seq(7,4)],[436,[0]],[441,seq(8)],[829,seq(7)],[874,seq(32)]
]);

// The Knight's Bridge board is a set of 4 × 4 tile slabs. The large
// colour fields distinguish playable squares and the two blue margins.
function board(n,{noise}){
    const white=n===14,blue=n===15;
    const base=white?0xcec6ba:blue?0x171ac0:0x393332;
    return (x,y)=>{
        const a=min(x,y),b=min(128-x,128-y);
        const d=min(a,b);
        const u=white?128-x:x;
        const field=noise(u/32,y/34),salt=noise(u/1.6,y/1.6);
        const shade=noise(u/10,y/9);
        const drift=field*16+shade*6+salt*1.45;
        const line=sin((u+(white?-.63:.74)*y+drift)*.087);
        const vein=bell(line,.074)*sat(2.5*shade-.13);
        const lace=bell(line-.26*sin(y/7+field*3),.052);
        const lip=bell(d-2.45,1.16)*(a<b?27:-23)-27*bell(d,1.04);
        const tint=13*(field-.5)+10*(shade-.5)+8*(salt-.5);
        const face=light(base,tint+lip+4*bell(d-5,2));
        const mineral=blue?0x7782ea:white?0x856c5e:0x9e9487;
        return mix(face,mineral,(.19*vein+.10*lace)*sat((d-3)/4));
    };
}

// A projection over a dark void. The rim on an individual panel may
// stop on one, two or all four sides. Derive it from the source bevels
// so no border is drawn in the middle of a continuous walkway.
function platform(source,id,n,tools){
    const {noise,surface}=tools;
    const w=id===368||id===829?128:32,h=id===369||id===829?128:32;
    const broken=id===829&&n>=4;
    const inset=id===368&&n===8||id===369&&n===5;
    const depth=inset?4:16;
    const {pixels}=source;
    const ink=(x,y)=>pixels[y*source.w+x];
    const left=ink(0,h/8)===130,right=ink(w/4-1,h/8)===128;
    const north=ink(w/8,0)===128,south=ink(w/8,h/4-1)===130;
    const sample=surface(source,tools.palette);
    return (x,y)=>{
        const z=max(0,x-w,y-h);
        if(x<z||y<z||z>=depth)return -1;
        const a=x-z,b=y-z;
        const rough=noise(x/2.1,y/2.1);
        const quartz=noise(x/6.3,y/6.3);
        const grain=12*(rough-.5)+10*(quartz-.5)+6*(noise(x,y)-.5);
        if(z>0){
            const east=x-w>=y-h;
            const c=broken?east?0x998f89:0x776e68:east?0x343438:0x202126;
            return light(c,grain+9*bell(z-2,1.1)-11*bell(z-5.4,1.1)-9*bell(z-depth,2.1));
        }
        if(broken){
            // Keep the displacement on the top face at all four corners.
            const p=sample(min(w-2,max(2,x+1.8*(rough-.5))),min(h-2,max(2,y+1.8*(quartz-.5))));
            const crack=bell(sin((a+b*.52+quartz*6)*.12),.079)*sat((100-p.lum)*.03);
            return light(mix(p.color,0xafa8a3,.18),grain-.36*p.slope-38*crack);
        }
        const dark=min(left?a:999,south?h-b:999);
        const lit=min(north?b:999,right?w-a:999);
        const d=min(lit,dark);
        const line=sin(.25*a+.19*b+2.8*quartz+.46*rough);
        const fleck=16*bell(line,.105)*sat((rough-.57)*4);
        const bevel=(lit<dark?24:-17)*bell(d-2,1.54)-14*bell(d,1);
        return light(0x444349,grain+fleck+bevel+3*sin(.61*a+.27*b+2*quartz));
    };
}

// Original plank breaks, four source rows per board. Transform 253
// shadows the ground beneath the wheel, and remains part of Exult's pass.
function wagon(source,{timber,pin}){
    const cuts=[];
    for(let row=0;row<12;row++){
        const begin=(row*4+5)*source.w;
        const ends=[0,192];
        for(let k=1;k<47;k++)if(source.pixels[begin+k]===140)ends.push(4*k+3);
        cuts.push(ends);
    }
    return (x,y,p)=>{
        if(p===255||p===253)return -1;
        if(y<16||x>=192||y>=208)return 0x2d1a11;
        const row=floor(y/16)-1,t=mod(y,16);
        const edge=min(...cuts[row].map(c=>abs(x-c)));
        let c=timber(0x7f4924,x,t+row*19,row+61,1.32);
        c=light(c,8*sin(row*7.9)-34*bell(t-15,1.15)+17*bell(t-2.1,1.17)
            -19*bell(t,.86)-30*bell(edge,.82)+13*bell(edge-1.65,.88));
        return pin(c,edge-5,t-8,1.21);
    };
}

// The eaves can overhang the next square. Keep the full four-tile
// interior solid. Align the courses to that square, not the outer fringe.
function thatch(source,id,n,tools){
    const {noise,hash,surface,palette}=tools;
    const sample=surface(source,palette);
    const dx=(source.left-31)*4,dy=(source.above-31)*4;
    const top=id===161&&[0,1,2,3,4,5,6,12].includes(n)||id===162&&n===5;
    const bottom=id===161&&[9,10,11].includes(n)||id===162&&n===0;
    const left=id===162&&n<=5||id===161&&n<=1;
    const right=id===161&&n>=6&&n<=9;
    return (x,y)=>{
        const u=x-dx,v=y-dy;
        const inside=u>=0&&u<128&&v>=0&&v<128;
        const grain=noise(x/.95,y/.95);
        const s=sample(x,y);
        if(!inside&&!s)return -1;
        const horiz=top?v:bottom?128-v:250;
        const vert=left?u:right?128-u:250;
        const turned=vert<horiz||!left&&!right&&!top&&!bottom&&n===7;
        const run=turned?v:u;
        const depth=min(vert,horiz)<250?min(vert,horiz):turned?u:v;
        const row=mod(depth+1024,128);
        const bundle=noise(run/14,depth/20);
        const tuft=noise(run/3.1,depth/12);
        const bent=run+1.6*sin(row*.079+run*.072)+.79*tuft+grain*.39;
        const k=floor(bent/1.83);
        const height=depth+4.4*(bundle-.5)+3.6*(tuft-.5)+2.5*(hash(k,36)-.5);
        const layer=mod(height+2,16);
        const fibre=mod(bent,1.83);
        const straw=hash(k,31+floor((height+2)/16));
        const dim=top&&!turned?3:turned&&right?-9:-3;
        const value=(s?.lum??104);
        const base=light(0x996231,(value-101)*.69+dim);
        const tip=18*bell(layer-2,1.14)-26*bell(layer-15.25,1.68);
        const stalk=(straw-.5)*32+16*bell(fibre-.46,.42)-13*bell(fibre-1.51,.51);
        const weather=14*(grain-.5)+18*(bundle-.5)-9*bell(depth,5.2);
        const flare=22*bell(abs(vert-horiz),2.7)*Number(vert<250&&horiz<250);
        return light(base,tip+stalk+weather+flare);
    };
}

// Crevices between rocky projections in the cavern are solid black.
// A shared perturbation fades toward the edges to retain the broken
// contour across neighbouring panels, including overhanging spurs.
function precipice(source,{surface,palette,noise}){
    const sample=surface(source,palette);
    return (x,y,p)=>{
        const edge=min(x,y,128-x,128-y);
        const vein=noise(x/7,y/4),grit=noise(x/1.7,y/1.8);
        const z=sat(edge/7);
        const a=x+(2.7*vein+1.21*grit-1.96)*z;
        const b=y+(2.8*noise(x/3,y/6)+grit-1.9)*z;
        const s=sample(min(126,max(2,a)),min(126,max(2,b)));
        if(s.lum<9||p===0&&edge<1)return 0;
        const seam=sin(.36*(x-y)+3.4*vein+.75*grit);
        const strata=bell(seam,.18);
        const grain=18*(grit-.5)+25*(vein-.5)+13*(noise(x,y)-.5);
        const lip=8*bell(seam-.35,.25)-17*strata;
        const c=mix(s.color,0x875334,.19);
        return light(c,(grain+lip-.55*s.slope)*sat(s.lum/45)-12*sat(1-s.lum/35));
    };
}

function ledge(source,n,{noise,surface,palette}){
    const sample=surface(source,palette);
    const left=(source.left-11)*4,above=(source.above-27)*4;
    return (x,y)=>{
        const s=sample(x,y);
        if(!s)return -1;
        const u=x-left,v=y-above;
        const z=max(0,u-32,v-96);
        const face=z>0;
        const a=face?(u-32>=v-96?v-z:u-z):u;
        const b=face?z:v;
        const length=face&&u-32>=v-96?96:32;
        const shade=face?(u-32>=v-96?-31:-59):-4;
        const stone=block(noise,0x998d82,max(0,a),max(0,b),length,face?16:96,17+n,shade);
        return light(mix(stone,s.color,.39),-s.slope*.18-31*s.edge);
    };
}

export function panelBrush(source,id,n,palette,brushes){
    const tools={...brushes,palette};
    let draw;
    if(id===189)draw=board(n,tools);
    else if(id===436)draw=wagon(source,tools);
    else if(id===441)draw=ledge(source,n,tools);
    else if(id===874)draw=precipice(source,tools);
    else if(id===161||id===162)draw=thatch(source,id,n,tools);
    else draw=platform(source,id,n,tools);
    return (i,j,p)=>draw(i*.5+.25,j*.5+.25,p);
}
