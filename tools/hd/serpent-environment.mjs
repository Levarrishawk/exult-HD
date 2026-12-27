// SPDX-License-Identifier: GPL-2.0-or-later
import {light,mix} from './portraits.mjs';
import {bell,clamp,noise} from './husbandry.mjs';
import {relief} from './relief.mjs';
import {sampleGrid} from './magic.mjs';

const {cos,sin,hypot}=Math;

// Only the ripples are in these six frames. Keep breaks between the
// crests, and show the water through the inside of each arc.
function ripple(src,palette) {
    const grid=sampleGrid(src,palette,()=>1,()=>true);
    const phase=(src.n-12)*Math.PI/3;
    return (i,j)=>{
        const s=grid(i,j);
        if(!s)return -1;
        const x=(i+.5)/8-src.left,y=(j+.5)/8-src.above;
        const shimmer=.5+.5*cos(.86*x-.59*y+phase);
        const lip=bell((s.cover-.51)/.22);
        const a=clamp((1.48*s.cover+.35*s.halo)*(.58+.29*shimmer));
        if([0,2,3,1][(i&1)+2*(j&1)]+.5>=4*a)return -1;
        return mix(0x297e81,0xeaffec,lip*(.42+.51*shimmer)+.15*s.cover);
    };
}

function planet(src,palette) {
    const ridge=relief(src,palette),phase=src.n*Math.PI/3;
    const dx=.24*cos(phase),dy=.24*sin(phase);
    return (i,j)=>{
        const s=ridge(i,j);
        if(!s)return -1;
        const x=(i+.5)/8-src.w/2,y=(j+.5)/8-src.h/2;
        if(src.n<6) {
            const r=hypot(x,y);
            const flares=noise(.32*x+dx,.3*y+dy)-.5;
            const grain=noise(1.2*x+flares-dy,y+dx)-.5;
            const t=clamp((s.lum-90)/148+.49*flares+.31*grain-.2*(r/14)**4);
            const fire=t<.51?mix(0x7a170a,0xff8818,t/.51):mix(0xff8818,0xfffdd6,(t-.51)/.49);
            return light(fire,61*bell((r-13.31)/.33)-56*s.edge);
        }
        // Smaller bodies change position and pass one another. Their
        // outlines, shadows and occlusions follow the six original poses.
        const band=cos(3.2*y+.73*sin(1.5*x+phase)+.6*x);
        const c=light(s.color,.58*s.slope+band*clamp(s.lum/110)*12-23*s.edge);
        return mix(c,0xfff6d8,clamp((s.slope-34)/104)*clamp(s.lum/96));
    };
}

function melt(src,palette) {
    const ridge=relief(src,palette);
    return (i,j)=>{
        const s=ridge(i,j);
        if(!s)return -1;
        const x=(i+.5)/8-src.left,y=(j+.5)/8-src.above;
        const pool=noise(.18*x,.62*y)-.5;
        const ripple=sin(.28*x+1.76*y+2.5*pool);
        const shine=bell((ripple-.66)/.12)*clamp((s.lum-97)/90);
        const gold=mix(0x48210d,0xffc83c,clamp((s.lum-50)/139+.26*pool));
        const c=mix(s.color,gold,.36);
        return light(mix(c,0xfff9d6,shine*.77),.52*s.slope-22*s.edge+13*ripple);
    };
}

// Both five-frame sequences use the same hinge. Let the edge light
// travel with the fold, keeping the unlit back of the panel dark.
function panel(src,palette) {
    const ridge=relief(src,palette);
    const tint=src.n<14?0xefacff:0xffac89;
    return (i,j)=>{
        const s=ridge(i,j);
        if(!s)return -1;
        const x=(i+.5)/8-src.left,y=(j+.5)/8-src.above;
        const sheen=bell((x+.54*y+15)/5);
        const bevel=clamp(.012*s.slope+.26*s.edge);
        return light(mix(s.color,tint,.09*sheen+.4*bevel),.29*s.slope-5*s.edge);
    };
}

export function environmentalShape(src,palette) {
    const {id,n}=src;
    if(id===153&&n>=12&&n<=17)return {surface:'spirit',sample:ripple(src,palette)};
    if(id===207&&n>=4&&n<=7){
        const ridge=relief(src,palette);
        return {surface:'ground',sample:(i,j)=>{
            const s=ridge(i,j);
            if(!s)return -1;
            const facet=sin(.83*i+.32*j+noise(i/13,j/9));
            return light(mix(s.color,0xb2ecff,.44),facet*22+.65*s.slope-47*s.edge);
        }};
    }
    if(id===332&&n>=9&&n<=18)return {surface:'lit',sample:panel(src,palette)};
    if(id===475&&n>=1&&n<=9) {
        // Green Wall of Lights. 240-243 are live green here, while
        // 246 is the transparent background. 475.10 belongs to the Maze.
        return {surface:'clear',highColors:true,sample:(i,j,c)=>
            c===224||c===227||c>=240&&c<=243?{slot:c,color:palette.readUIntBE(c*3,3)}:-1};
    }
    if(id===655&&n>=0&&n<30)return {surface:'lit',sample:planet(src,palette)};
    if(id===884&&n>=0&&n<4)return {surface:'solid',sample:melt(src,palette)};
    return null;
}

function foliage(src,palette) {
    // Separate the veins from the silver and blue of each leaf before
    // filtering. Otherwise the fine gold branches turn grey at 4x.
    const grid=sampleGrid(src,palette,c=>c>=7&&c<=9?1:0,()=>true);
    return (i,j)=>{
        const s=grid(i,j);
        if(!s||s.cover<.39)return -1;
        const x=(i+.5)/8,y=(j+.5)/8;
        const glint=sin(x*2.3+y*3.1+2.5*noise(x*.4,y*.41));
        const highlight=bell((glint-.69)/.19);
        const bark=noise(2.6*(x-.64*y)+sin(.75*y),.37*y)-.5;
        const lum=((s.color>>16)+2*((s.color>>8)&255)+(s.color&255))/1020;
        const l=clamp(lum*1.26+.16*glint*lum-.07);
        const leaf=l<.45?mix(0x0b1124,0x6572b4,l/.45):mix(0x6572b4,0xf4fdff,(l-.45)/.55);
        const vein=mix(0x6b3212,0xffdb64,lum+.58*bark+.24*s.t);
        const c=mix(leaf,vein,(s.t-.18)*1.74);
        const flash=clamp((lum-.31)*1.5)*highlight;
        const silver=clamp((lum-.34)*2.3)*(1-s.t);
        const sheen=mix(c,0xe3f7ff,silver*(.34+.21*glint));
        return light(mix(sheen,0xffffe8,.62*flash),-40*clamp((.77-s.cover)*3));
    };
}

// Silver Seed usecode 0x618 places the mature parts around shape
// 1023.2. An 8-pixel tile and half-tile per lift put the four
// hotspots at these offsets. Sample the entire crown, then crop.
function crown(frame,palette) {
    const parts=[[0,0],[-44,-4],[-4,-60],[-60,-60]].map(([x,y],i)=>{
        const f=frame(1023,i+2);
        return {f,x:x-f.left,y:y-f.above};
    });
    const left=Math.min(...parts.map(p=>p.x)),top=Math.min(...parts.map(p=>p.y));
    const w=Math.max(...parts.map(p=>p.x+p.f.w))-left;
    const h=Math.max(...parts.map(p=>p.y+p.f.h))-top;
    const pixels=new Uint8Array(w*h).fill(255);
    for(const part of parts){
        part.x-=left;
        part.y-=top;
        const {f,x,y}=part;
        for(let k=0;k<f.pixels.length;k++)if(f.pixels[k]!==255)
            pixels[(y+Math.floor(k/f.w))*w+x+k%f.w]=f.pixels[k];
    }
    return {parts,w,pixels,draw:foliage({pixels,w,h},palette)};
}

export function silverTree(frame,palette) {
    let tree;
    return src=>{
        if(src.id!==1023||src.n<0||src.n>5)return null;
        if(src.n<2)return {surface:'solid',sample:foliage(src,palette)};
        tree??=crown(frame,palette);
        const {parts,w,pixels,draw}=tree,part=parts[src.n-2];
        return {surface:'solid',sample:(i,j,c)=>{
            const x=i+8*part.x,y=j+8*part.y;
            if(c===255&&pixels[(y>>3)*w+(x>>3)]!==255)return -1;
            return draw(x,y);
        }};
    };
}
