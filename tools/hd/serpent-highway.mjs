// SPDX-License-Identifier: GPL-2.0-or-later
// The causeways have a limestone cap, a ragged earthen underside and
// open sky. Keep each in its own palette ramp, including at the diagonal
// cuts where the straight and stepped paths meet.
import {mask} from './dirt.mjs';
import {bell,grain,noise} from './husbandry.mjs';
import {light,mix} from './portraits.mjs';
import {relief} from './relief.mjs';

const {cos,hypot,min,max,round,sin}=Math;
const tone=(v,lo,hi)=>max(lo,min(hi,round(v)));
const cuts=new Set([0,2,10,11,24]);
const edges=new Set([0,1,2,3,4,5,8,16,17,18,19,24]);

export function highwayTile({pixels},id,n) {
    if(!(id===40&&cuts.has(n)||id===76&&edges.has(n)))return null;
    const grey=id===40&&(n===0||n===2);
    const dirt=c=>c>=142&&c<=147;
    const earth=mask(pixels,dirt),stain=mask(pixels,c=>dirt(c)?c:145);
    const cover=mask(pixels,c=>c!==0);
    const [lo,hi]=grey?[118,133]:[209,223];
    const stone=mask(pixels,c=>c>=lo&&c<=hi?c:hi-4);
    return {tiles:8,sample:(x,y,c)=>{
        const u=x&31,v=y&31,k=32*v+u;
        // Straight chiselled diagonals, then the broken corner stones.
        let edge=cover[k]-.5;
        if(id===40&&n===0)edge=(u-v+2)/4;
        if(id===40&&n===2)edge=(u+v-29)/4;
        if(id===40&&n===24||id===76&&n===0)edge=(v-u+2)/4;
        if(edge<0)return 0;
        const grit=grain(x,y)-.5,rough=noise(x*.19,y*.19)-.5;
        const lip=earth[k]+.34*rough+.13*grit;
        if(lip>.5)return tone(stain[k]+1.4*rough+grit+1.1*bell((lip-.52)/.16),141,147);
        const mortar=1.8*bell((lip-.41)/.11)-1.1*bell((lip-.16)/.12);
        const level=c>=lo&&c<=hi?stone[k]*.84+.16*c:stone[k];
        return tone(level+grit+.81*rough+mortar+1.8*bell(edge/.22),lo,hi);
    }};
}

// Reflect the two east-facing lamps onto the two north-facing profiles.
// A luminous glass bead rests in a fork at the tip of each curved stem.
function lamp(src,palette) {
    const model=relief(src,palette),near=src.n%4===0;
    const cx=near?9.6:7.7,cy=7.75;
    return (i,j)=>{
        const s=model(i,j);
        if(!s)return -1;
        const x=((src.n<4?i:j)+.5)/8,y=((src.n<4?j:i)+.5)/8;
        const u=x-cx,v=y-cy,r=hypot(u,v);
        const p=near?.39*(x-14)+14+.009*(x-18)**2:
            21+6*Math.tanh((x-22)*.23)+.43*(x-23);
        const sheen=bell((y-p+1.5)/.59);
        if(r<7.78&&s.lum>130) {
            const crescent=hypot(u+1.55,v+1.68);
            const core=mix(0xffba48,0xfff9df,1.26-.092*r+.036*(u+v));
            const glass=mix(s.color,core,.81);
            return light(glass,56*bell(crescent/2.7)+37*bell((crescent-4.71)/.47)
                -67*bell((r-7.24)/.61)+23*bell((r-6.47)/.44));
        }
        const d=hypot((x-40)*.79,(y-35)*1.29);
        const collar=40*bell((d-5.62)/.36)-36*bell((d-6.23)/.39);
        const bronze=mix(s.color,0xb57e46,.16+.23*bell(r/13));
        const polish=x>29&&y>28?collar:42*sheen+8*cos(x*2.2-y*1.5);
        return light(bronze,.53*s.slope+polish+38*bell((r-9)/3.5)
            -49*s.edge+7*(noise(x*3,y*3)-.5));
    };
}

// The two scale pans and weights have different origins as the beam
// moves. Follow the original metal highlights through all six frames.
function balance(src,palette) {
    const model=relief(src,palette);
    return (i,j)=>{
        const s=model(i,j);
        if(!s)return -1;
        const x=(i+.5)/8,y=(j+.5)/8,axis=x-y;
        const gold=(s.color>>16)-(s.color&255)>26;
        const streak=bell((x+.61*y-.57*src.w)/1.37);
        const metal=mix(s.color,gold?0xe99a2e:0xabb6c5,.14);
        return light(metal,59*streak+12*cos(2.3*axis)+.66*s.slope-51*s.edge);
    };
}

function fitting(src,palette) {
    const sample=relief(src,palette);
    return (i,j,c)=>{
        if(c>=224&&c<255)return {slot:c,color:palette.readUIntBE(c*3,3)};
        const s=sample(i,j);
        if(!s)return -1;
        const x=(i+.5)/8,y=(j+.5)/8;
        if(src.id===186||src.id===178) {
            const weave=7*cos(4.8*x)*cos(4.8*y)+5*sin(6.5*y);
            const rim=min(x,src.w-x,y,src.h-y);
            return light(s.color,weave+.57*s.slope-32*s.edge
                +18*bell((rim-1.32)/.21)*cos(3*(x+y))-15*bell((rim-1.73)/.26));
        }
        if(src.id===209)return light(s.color,49*bell((x+.27*y-3)/.62)+.47*s.slope-38*s.edge);
        // Retain opaque black cutaways beneath the wall stones.
        if(s.lum<3)return 0;
        const groove=bell((x-y+1.7*sin(.35*x)-4)/.23);
        return light(s.color,14*(noise(x*2.5,y*2.5)-.5)+.61*s.slope
            +7*cos(.43*x-.52*y)-18*groove-34*s.edge);
    };
}

export function highwayShape(src,palette) {
    const {id,n}=src;
    if(id===526&&[0,1,4,5].includes(n))return {sample:lamp(src,palette),surface:'lit'};
    if(id===610&&n<6)return {sample:balance(src,palette),surface:'solid'};
    if(id===774&&[8,9,16].includes(n)||id===765&&n===4||id===901&&n===8||
        id===186&&n===13||id===209&&(n===15||n===17)||id===178&&n===1)
        return {sample:fitting(src,palette),surface:'solid'};
    return null;
}
