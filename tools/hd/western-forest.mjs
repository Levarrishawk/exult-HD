// SPDX-License-Identifier: GPL-2.0-or-later
// Western Forest, from the standing stones to the ruins above the south shore.
import {light,mix} from './portraits.mjs';
import {bell,clamp,grain,noise} from './husbandry.mjs';
import {relief} from './relief.mjs';
import {wilderness} from './wilderness.mjs';

const {abs,atan2,cos,hypot,round,sin}=Math;
const repeat=(x,w)=>x-w*round(x/w);
const groove=(x,r)=>27*bell((x+.32)/r)-38*bell(x/r);

// Only the six broken sections in each orientation and the first thirteen
// rock drawings occur along these routes. Leave the other variants alone.
const trees=new Map([[181,1],[185,5],[310,8]]);
const stone=new Map([[331,13],[634,4],[967,6],[1006,6]]);
const caps=new Map([[960,6],[993,11]]);
export function repaintWesternForest(id,n) {
    return n>=0&&(n<trees.get(id)||id===325&&(n===2||n===3)||n<stone.get(id)||
        n<caps.get(id)||id===286&&n<4||id===690&&n<3);
}

function boughs(src,palette) {
    const {id,n,hash,left,above}=src;
    // The three additional SI broadleaf poses use the same leaf and wood
    // ramps as the first five. Keep the original forks and exposed roots.
    const draw=wilderness(src,id,n,hash,palette);
    const bare=id===185||id===325;
    return (i,j)=>{
        const c=draw(i,j);
        if(c<0)return c;
        const x=(i+.5)/8-left,y=(j+.5)/8-above;
        const u=x-y,v=x+y;
        const lit=noise(.16*x,.19*y);
        const red=c>>16,green=c>>8&255,blue=c&255;
        const leaf=!bare&&green>blue+9&&(green>=red*.93||n===4&&red>green*1.45);
        if(leaf) {
            const edge=repeat(u+.37*v+2.3*noise(.34*u,.5*v),2.7);
            const tip=bell((edge+.42)/.29);
            const sun=clamp((lit-.47)*2.6);
            const tint=red>green*1.34?0xe6972b:green<95?0x22452a:0xb3bd59;
            const base=mix(c,tint,.16+.11*sun);
            return light(base,(13+19*sun)*tip-14*bell(edge/.28)+21*(lit-.53));
        }
        const split=repeat(u+6.4*noise(.21*u,.092*v)+.34*noise(1.2*u,.6*v),4.7);
        const moss=clamp((noise(x*.63,y*.51)+lit*.6-1.02)*3.9);
        const side=clamp((green-23)/66)*clamp((178-green)/70);
        const bark=mix(c,0x7f883e,moss*side*(bare?.62:.36));
        return light(bark,.45*groove(split,.21)+8*(grain(i,j)-.5));
    };
}

// The lichens stay on the shaded sides of boulders and on the lower
// courses of the two wall orientations. Keep the gaps between fragments.
function masonry(src,palette) {
    const {id,left,above}=src,read=relief(src,palette);
    return (i,j,c)=>{
        if(c===255)return -1;
        const s=read(i,j);
        if(!s)return palette.readUIntBE(c*3,3);
        const x=(i+.5)/8-left,y=(j+.5)/8-above;
        const u=x-y,v=x+y;
        const grainy=noise(1.4*u,1.7*v)-.5;
        const rough=noise(.38*x,.42*y)-.5;
        let d=19*grainy+28*rough+.61*s.slope-18*s.edge;
        let base=s.color;
        if(id===634||id===331) {
            const fault=u+.14*v+3.7*noise(.23*u,.15*v)+.35*grainy;
            const quartzy=bell((fault+3.5)/.31);
            const seam=v+.68*u+2.6*rough;
            const crack=repeat(seam+4.7*noise(.08*x,.12*y),13.4);
            d+=.81*groove(crack,.29)*noise(.2*u,.23*v)+25*quartzy;
            if(id===634) {
                const plane=clamp(.51-.21*u+.3*rough);
                base=mix(base,mix(0x57536a,0xb7a497,plane),.16);
                d+=34*(plane-.56)+.85*groove(fault,.43);
            }
        } else {
            // Height and run are measured from the original hot spot.
            const run=id===967?u:-u;
            const z=(id===967?y:x)+.36*rough;
            const joint=repeat(run+5*round(z/4.5)+.83*rough,10);
            const bed=repeat(z,4.5);
            d+=.75*groove(bed,.23)+.62*groove(joint,.31);
            d+=17*(noise(.08*run,round(z/4.5))-.5);
        }
        const islands=noise(x*.39,y*.35)+.42*noise(2*x,2*y);
        const moss=clamp((islands-.9)*4)*clamp((s.lum-23)/45);
        const weather=id===331?.32:clamp(1+.027*v)*.67;
        return light(mix(base,0x808944,moss*weather),d);
    };
}

// Shading follows the ribs out from the crown. Each of the live pixels
// retains all 64 samples of its palette index, even inside a bright spot.
function mushroom(src,palette) {
    const {w,h,id,pixels}=src,read=relief(src,palette);
    const big=id===960;
    const lights=[];
    for(const [p,c] of pixels.entries())if(c>=224&&c<255)
        lights.push([p%w+.5,Math.floor(p/w)+.5,palette.readUIntBE(3*c,3)]);
    return (i,j,c)=>{
        if(c===255)return -1;
        if(c>=224)return {slot:c,color:palette.readUIntBE(3*c,3)};
        const s=read(i,j);
        if(!s)return palette.readUIntBE(3*c,3);
        const x=(i+.5)/8,y=(j+.5)/8;
        const u=(x-w*.52)/(w*.49),v=(y-h*.49)/(h*.48);
        const r=hypot(u,v);
        const a=atan2(v+.08,u+.06);
        const ribs=(big?39:23)*a+1.6*r+.47*sin(8*a);
        const cap=clamp((r-.14)*2.4);
        const ring=r+.017*sin(13*a)+.014*cos(9*a);
        const fleck=noise(1.69*x,1.81*y);
        let d=12*(fleck-.5)+.64*s.slope-19*s.edge;
        d+=cap*(8*cos(ribs)+4*sin(2.1*ribs))+26*bell((ring-.78)/.046)
            -31*bell((ring-.88)/.044)+27*bell(hypot(u+.19,v+.41)/.33);
        let rgb=s.color;
        for(const [ax,ay,color] of lights) {
            const dist=hypot(x-ax,y-ay);
            if(dist>5)continue;
            const halo=bell(dist/(big?2.5:1.7));
            rgb=mix(rgb,color,.36*halo);
            d+=33*halo+17*bell((dist-1.4)/.33);
        }
        const pores=clamp((fleck-.83)*6);
        return light(rgb,d+23*pores*cap);
    };
}

function instruments(src,palette) {
    const read=relief(src,palette),{id,n,w,h}=src;
    return (i,j,c)=>{
        if(c===255)return -1;
        const s=read(i,j);
        if(!s)return palette.readUIntBE(c*3,3);
        const x=(i+.5)/8-w*.5,y=(j+.5)/8-h*.5;
        const u=x-y,v=x+y;
        let rgb=s.color,d=.73*s.slope-21*s.edge;
        if(id===286&&n===0) {
            const skin=hypot(u*.115,(v+4.9)*.146);
            d+=29*bell((skin-.83)/.09)-42*bell((skin-.97)/.08);
            if(skin>1&&v>-.6) {
                const lace=abs(repeat(u,4.9))-.26*(v+.3);
                d+=.69*groove(lace,.27)+9*cos(3*u);
            }
        } else if(id===690) {
            const bone=repeat((n===2?y:x)+.29*v,2.85);
            if(s.lum>80)rgb=mix(rgb,0xe1c796,.21);
            d+=.8*groove(bone,.29)+18*cos(v*1.7);
        } else d+=17*cos(2.9*u)+15*sin(3.1*v);
        return light(rgb,d);
    };
}

export function westernForestShape(src,palette) {
    const {id,n}=src;
    if(!repaintWesternForest(id,n))return null;
    if(caps.has(id))return {sample:mushroom(src,palette),surface:'solid',highColors:true};
    const brush=stone.has(id)?masonry:id===286||id===690?instruments:boughs;
    return {sample:brush(src,palette),surface:'solid'};
}
