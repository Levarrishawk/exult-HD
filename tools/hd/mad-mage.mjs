// SPDX-License-Identifier: GPL-2.0-or-later
// Erstam's laboratory, the western chambers and the northern island.
import {townFigure} from './moonshade-residents.mjs';
import {serpentPortrait} from './monitor-residents.mjs';
import {light,mix} from './portraits.mjs';
import {bell,noise} from './husbandry.mjs';
import {relief} from './relief.mjs';
import {remainsBrush} from './remains.mjs';

const {abs,cos,hypot,sin}=Math;
export const mageResidents=new Map([[34,815],[35,226],[36,304]]);
const people=new Map([
    [34,{hair:[0x391607,0x8d3918,0xcb8651],strong:true,beard:true,moustache:true,iris:0x437589}],
    [35,{hair:[0x575055,0xccc6be,0xfffae8],long:true,beard:true,age:true,bald:true,wave:1.3}],
    [36,{hair:[0x3c1a0b,0x673019,0xab5628],width:1.09,bald:true,strong:true,iris:0x683714}]
]);

function head(npc,id,m,x,y,back) {
    const c=serpentPortrait(m,x,y,back);
    if(c<0||back)return c;
    if(npc===35&&y>35)return light(c,14*cos(2.4*x+.16*y));
    if(npc===34&&y<23)return light(c,9*sin(1.7*x+.38*y));
    return c;
}

function dress(npc,id,m,u,v,mat,c,value,back,fallen) {
    if(mat===178)return c;
    const x=u+(back?0:3),r=abs(x),fold=sin(.47*x+.07*v+sin(v*.16));
    if(fallen||v<38||v>95||r>18)return light(c,5*fold);
    if(npc===35) {
        // Ochre braid around the red robe and a dark enamel clasp.
        const band=v-54+.55*r;
        if(abs(band)<1.8)return light(0xe0ae55,31*fold-17*band+18*sin(r*2));
        if(!back&&hypot(x,v-56)<3)return light(0x254289,44*(55-v));
        return light(c,16*fold-18*bell((v-72+.018*x*x)/1.5));
    }
    if(id===304) {
        const sash=v-70+.16*x;
        if(abs(sash)<2.4)return light(0x743412,19*fold-9*sash);
        return light(mix(c,0x163174,.12),14*fold);
    }
    // Stitched seam on Boydon's jerkin follows the torso through a turn.
    const seam=x-.12*(v-52);
    if(!back&&abs(seam)<1.3&&v<63)return light(0x663d28,38*cos(v*1.64));
    return light(mix(c,npc===34?0xe8c995:0x807976,.11),12*fold+5*sin(2.2*v));
}

export function mageFigure(src,palette,npc) {
    if(mageResidents.get(npc)!==src.id)return null;
    return townFigure(src,palette,npc,people.get(npc),head,dress);
}

// Retain the narrowest features (notably the individual 3x5 teeth)
// and the exact transparent cells of the moveable inventory layers.
function material(src,palette,paint) {
    const model=relief(src,palette);
    const exact=src.id===56||src.id===57||src.id===559;
    return (i,j,c)=>{
        if(exact&&c===255)return -1;
        if(c>=224&&c<255)return {slot:c,color:palette.readUIntBE(3*c,3)};
        const s=model(i,j);
        if(!s)return exact?palette.readUIntBE(3*c,3):-1;
        return paint((i+.5)/8,(j+.5)/8,c,s.color,s);
    };
}

// GUMPS 56 has the open sockets and the red checkmark strip. GUMPS 57
// contains separately clickable ivory, gold and stone teeth.
export function jawboneLayer(src,palette) {
    const tooth=src.id===57||src.id===559,large=src.id===56||src.id===57;
    return material(src,palette,(x,y,c,color,s)=>{
        if(src.id===56&&y>=67&&y<109&&c>=18&&c<=27) {
            const d=Math.min(x,138-x,y-67,109-y);
            const seam=bell((d-3.7)/.22)*(.5+.5*cos(2.7*(x+y)));
            const leather=16*(noise(x*3,y*3)-.5)+5*sin(.42*y+.26*cos(x*.31));
            const dye=mix(0x5c0b10,0xb01c27,.89-.018*Math.abs(y-84));
            const rim=55*bell((d-1.54)/.38)-51*bell((d-2.45)/.4);
            return light(mix(dye,0xffc679,.72*seam),rim+leather-48*bell(d/.75));
        }
        const u=large?x:x*4,v=large?y:y*4;
        const grain=sin(.88*u+.31*v+1.6*cos(.26*v));
        const ridge=bell((u-.36*v-4.8)/1.6);
        const enamel=bell((u-.3*v-5.1+.06*(v-7)**2)/.39);
        const shine=tooth?43*ridge+9*grain+68*enamel:7*grain+7*sin(.32*u-.53*v);
        const pores=large?16*(noise(3*u,3*v)-.5):0;
        return light(color,shine+.66*s.slope-42*s.edge+pores+10*(noise(u,v)-.5));
    });
}

// The brass flare and iron foot share the same registration in all six
// states. Preserve the stone and the light that travels through the horn.
function machine(src,palette) {
    return material(src,palette,(x,y,c,color,s)=>{
        const r=hypot(x-13.15,y-13.3);
        const rim=52*bell((r-11.93)/.38)-43*bell((r-12.58)/.37);
        const grain=7*(noise(4*x,4*y)-.5);
        if(r<13.1) {
            const rings=6*sin(4.5*r)+4*cos(9*r);
            return light(color,rim+rings+grain+.52*s.slope-24*s.edge);
        }
        const u=x+.76*y,v=y-.8*x;
        const band=bell((u-58.4)/.55)-.72*bell((u-59.3)/.63);
        const rivet=hypot((x-1.25*y+29)%5,v-21);
        const metal=y>45&&v>18;
        const shine=metal?36*bell((v-27)/1.1)+47*bell(rivet/.66):
            28*band+17*bell((v+8)/2.4)+5*sin(3*v);
        return light(color,grain+shine+.49*s.slope-42*s.edge);
    });
}

function phoenix(src,palette) {
    return material(src,palette,(x,y,c,color,s)=>{
        const u=x-src.w/2;
        const tips=sin(3.4*abs(u)+1.8*y+.46*sin(y));
        return light(color,21*tips+41*bell(u/1.6)+.48*s.slope-32*s.edge);
    });
}

const equipment=new Set([419,452,476,490,542,547,548,551,573,635,663,677,836,926]);
function treasure(src,palette) {
    return material(src,palette,(x,y,c,color,s)=>{
        const weave=src.id===677;
        const streak=bell((x+.45*y-.55*src.w)/1.16);
        const sheen=weave?6*cos(5*x)*sin(5*y):46*streak+6*cos(2.8*x+1.1*y);
        return light(color,sheen+.54*s.slope-42*s.edge+5*(noise(x,y)-.5));
    });
}

function carving(src,palette) {
    return material(src,palette,(x,y,c,color,s)=>{
        const vein=bell((y-.81*x+sin(.72*x)+2*sin(.33*y)-6)/.16);
        return light(color,18*(noise(2*x,2*y)-.5)+5*cos(.65*x-.42*y)
            -22*vein+.55*s.slope-32*s.edge);
    });
}

export function mageShape(src,palette) {
    const {id,n}=src;
    if(id===815)return {actor:true,sample:townFigure(src,palette,undefined,
        {hair:[0x351e12,0x73462c,0xc39162],strong:true,moustache:true},head,dress)};
    if(id===789)return {surface:'solid',sample:machine(src,palette)};
    if(id===555||id===559)return {surface:'solid',sample:jawboneLayer(src,palette)};
    if(id===702)return {sample:phoenix(src,palette)};
    if(id===998&&(n===10||n===11)||id===152&&n===14)return {surface:'solid',sample:carving(src,palette)};
    if(id===794&&n!==24||id===892&&n===20)
        return {surface:id===794?'solid':'spirit',sample:remainsBrush(src,id,n,palette,noise)};
    // 677.2 is a magenta registration block with only a sliver of art.
    if(equipment.has(id)&&(id!==542||n===1||n===2)&&(id!==677||n<2))
        return {surface:'solid',sample:treasure(src,palette),highColors:true};
    // The western encounter eggs use two additional skin variants.
    if(id===933||id===938)return {sample:material(src,palette,(x,y,c,color,s)=>
        light(color,.39*s.slope-32*s.edge+4*sin(2.7*x+.41*y)))};
    return null;
}
