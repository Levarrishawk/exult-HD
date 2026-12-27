// SPDX-License-Identifier: GPL-2.0-or-later
// The Isle of Crypts, the northern nests and the western ice caves.
import {relief} from './relief.mjs';
import {finish} from './monitor-interiors.mjs';
import {bell,clamp,noise,surface} from './husbandry.mjs';
import {light,mix} from './portraits.mjs';

const {abs,cos,hypot,sin}=Math;
const live=(palette,c)=>({slot:c,color:palette.readUIntBE(3*c,3)});

export function cryptPeer(id,n) {
    // Magebane, including the four carried orientations.
    if(id===231&&n<5)return [559,n];
}

// Separate the marrow shadows from the pale edges of the bones. The
// remains on the cave floor have the same ivory and grey ramps as the
// moving dragon, with gaps between the ribs and the tail vertebrae.
function skeleton(src,palette) {
    const eye=src.pixels.indexOf(240);
    const ex=eye%src.w+.5,ey=Math.floor(eye/src.w)+.5;
    const bone=surface(src,c=>c===0||c===30?2:c>=224||c>=74&&c<=79?3:1,
        c=>palette[3*c+1]/235);
    return (i,j,index)=>{
        if(index>=224&&index<255)return live(palette,index);
        const s=bone(i,j);
        if(!s)return -1;
        const x=(i+.5)/8,y=(j+.5)/8;
        if(s.mat===3)return light(mix(0x2936bd,0xd5f8ff,s.shade),32*s.slope);
        const t=clamp(1.16*s.shade-.09+.13*s.slope);
        const ash=mix(0x241e27,0x9f8775,1.85*t);
        const ivory=mix(ash,0xfff7de,(t-.47)*1.92);
        const pores=16*(noise(2.6*x,3.8*y)-.5)+9*cos(x*5.4-y*1.3);
        const ridge=34*bell((t-.8)/.13)+22*s.slope-23*s.boundary;
        const c=s.mat===2?0x100e19:light(ivory,pores+ridge-34*s.edge);
        return eye<0?c:mix(c,0x75ff9f,.72*bell(hypot(x-ex,y-ey)/1.32));
    };
}

// Follow the diagonal from head to feet. Stagger the overlapping edges
// of the linen strips and leave the darker, exposed areas between them.
function mummy(src,palette) {
    const cloth=surface(src,c=>c===0?2:c>=148&&c<=162?3:1,c=>palette[3*c+1]/255);
    // The two dark sockets move with the head during the reach and fall.
    // Anchor to their row so the contour filter cannot close the slit.
    const eyes=src.pixels.indexOf(Buffer.from([0,0,128,121,0,128,126,129]));
    const ex=eyes%src.w+3,ey=Math.floor(eyes/src.w)+.5;
    return (i,j)=>{
        const s=cloth(i,j);
        if(!s)return -1;
        if(s.mat===2)return 0x160f19;
        const x=(i+.5)/8-src.left,y=(j+.5)/8-src.above;
        const u=.707*(x-y),v=.707*(x+y);
        const t=clamp(s.shade+.1*s.slope);
        const relief=21*s.slope-24*s.boundary-32*s.edge;
        if(s.mat===3) {
            const hide=mix(0x201523,0xb99977,t*1.59);
            return light(hide,relief+9*sin(4*u+.8*v)+10*(noise(u*3,v)-.5));
        }
        const fold=3.35*v+.77*sin(.82*u+.3*v)+.42*u;
        const seam=16*cos(fold)-38*bell((sin(fold)-.9)/.23);
        const thread=7*sin(13*v+u)*cos(9*u)+10*(noise(u,4*v)-.5);
        let c=light(mix(0x322937,0xfff5d8,t),relief+seam+thread);
        if(eyes>=0) {
            const dx=x+src.left-ex,dy=y+src.above-ey;
            const slit=bell((dy+.07*dx)/.47)*bell(dx/2.55);
            const socket=bell(hypot((abs(dx)-1.37)/.64,dy/.68));
            c=mix(c,0x201323,.85*slit+.93*socket);
        }
        return c;
    };
}

function paving(src,palette) {
    const ink=relief(src,palette);
    return (i,j,index)=>{
        if(index===255)return -1;
        if(index>=224)return live(palette,index);
        const s=ink(i,j),x=(i+.5)/8,y=(j+.5)/8;
        if(index===0)return 0x1c100f;
        // A flush corner of the slab has only a quarter of the kernel.
        if(!s)return palette.readUIntBE(index*3,3);
        if(index<15) {
            // Chased brass around the eight-sided well of light.
            const u=x-15.5,v=y-15.5;
            const d=Math.max(abs(u),abs(v),.707*(abs(u)+abs(v)));
            const sheen=32*bell((u+v+6)/3)+13*cos(4.8*d);
            return light(mix(s.color,0xffb515,.17),sheen+.44*s.slope);
        }
        const grit=15*(noise(x*3,y*3)-.5)+9*cos(.58*x+.23*y+noise(x,y));
        const cut=.58*s.slope+.38*(s.lum-125);
        return light(mix(s.color,0x896f62,.08),cut+grit);
    };
}

// Dark stones and a pale, frost-lined hollow. Keep the eggs separate
// so the original nest and egg combinations can be rearranged in play.
function nest(src,palette) {
    const shell=src.n>=3;
    const bed=surface(src,c=>c===0?2:c>=148?3:1,c=>palette[3*c+1]/255);
    return (i,j,index)=>{
        if(index>=224&&index<255)return live(palette,index);
        const s=bed(i,j);
        if(!s)return -1;
        if(s.mat===2)return 0x0f1221;
        const x=(i+.5)/8-src.w/2,y=(j+.5)/8-src.h/2;
        const bevel=24*s.slope-25*s.boundary-23*s.edge;
        if(shell) {
            const gleam=61*bell(hypot(x+.9,y+.75)/.69);
            const base=src.n===6?0xd5209b:mix(0x202875,0xb6dafd,s.shade*1.39);
            return light(base,gleam+bevel);
        }
        const r=hypot(x,y*1.14);
        const strand=sin(5.3*r+7*noise(.71*x,.63*y));
        const frost=mix(0x37415d,0xf5fdff,s.shade);
        const stone=mix(0x2b1e27,0xe8cdb0,s.shade);
        const chips=27*(noise(1.26*x,1.58*y)-.5)+15*(noise(3*x,3*y)-.5);
        return light(s.mat===3?stone:frost,bevel+strand*9+chips);
    };
}

function icePanel(palette) {
    return (i,j,index)=>{
        if(index===255)return -1;
        // The bands travel around a diamond. Break up the light between
        // them without changing the center or phase of any source cell.
        const u=(i+.5)/8-26,v=(j+.5)/8-12;
        const facet=sin(2.9*(u-v)+.63*cos(1.75*v));
        if((i&7)===(j&7)||facet<.66)return live(palette,index);
        return light(palette.readUIntBE(index*3,3),42*(facet-.66)+8*cos(v*4));
    };
}

export function cryptShape(src,palette) {
    const {id,n}=src;
    if(id===460||id===778&&n===7)
        return {sample:skeleton(src,palette),highColors:true,surface:'solid'};
    if(id===373)return {sample:mummy(src,palette),actor:true};
    if(id===189&&n>=16&&n<=20)return {sample:paving(src,palette),surface:n===16?'lit':'ground'};
    if(id===152&&n===18)return {sample:icePanel(palette),surface:'lit'};
    if(id===577&&n<=6)return {sample:nest(src,palette),highColors:n===6,surface:n===6?'lit':'solid'};
    if(id===845&&n===22) {
        const wall=finish(src,palette,'stone');
        return {surface:'solid',sample:(i,j,c)=>{
            if(c===255||c===0)return c===255?-1:0;
            const color=wall(i,j,c);
            return color<0?palette.readUIntBE(3*c,3):color;
        }};
    }
    if(id===209&&n===19||id===549&&n<5||id===948&&n<8&&n!==6||
        id===262&&n<4||id===640&&n<5||n===0&&[545,570,638].includes(id)) {
        const shield=id===545||id===570||id===638;
        const sample=finish(src,palette,shield?'shield':'metal');
        return {sample,highColors:id===209,surface:id===209||id===549?'lit':'solid'};
    }
    return null;
}
