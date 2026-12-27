// SPDX-License-Identifier: GPL-2.0-or-later
// Furnace, the lava crossings and the Test of Purity.
import {light,mix} from './portraits.mjs';
import {bell,clamp,grain,noise} from './husbandry.mjs';
import {relief} from './relief.mjs';
import {remainsBrush} from './remains.mjs';
import {alternateArt} from './alternates.mjs';
import {winged} from './terfin-vesper.mjs';
import {troll} from './giant-kin.mjs';
import {townFigure} from './moonshade-residents.mjs';
import {serpentPortrait} from './monitor-residents.mjs';

const {abs,cos,hypot,max,min,round,sin}=Math;
const period=(x,w)=>x-w*round(x/w);
const score=(x,w=.19)=>30*bell((x+.31)/w)-44*bell(x/w);

const watch=new Map([
    [85,{enamel:0xa86338,pins:1}],[87,{enamel:0x2c8c91,pins:2}],
    [92,{enamel:0xc69938,pins:3}],[93,{enamel:0x695692,pins:4}]
]);
const thieves=new Map([
    [176,{hair:[0x2a180e,0x683917,0xaf6c3b],beard:true,trim:0x759780}],
    [177,{hair:[0x181417,0x393039,0x807673],part:4,trim:0xc98337}],
    [183,{hair:[0x471f0f,0xa94827,0xe18949],moustache:true,trim:0x974354}]
]);
export const furnaceResidents=new Map([
    ...Array.from(watch.keys(),npc=>[npc,747]),[170,480],[176,462],[177,816],[183,720],[259,533]
]);

// The green eyes, pale swept horns and high gold points follow face 170.
// The crown follows the head through the rise and fall of the wings.
const king={skin:[0x360615,0xba0e24,0xff635b],eye:0x77983a,horn:.79,size:.55,
    hornColor:[0x281419,0x966d58,0xffe8c7],trim:[0x512208,0xc87613,0xffec83],fang:1.2};
function zhelkas(src,palette) {
    const n=src.n;
    const frontY=n===16?63:n===17?51:n>=18&&n<=22?47:n>=23&&n<=25?43:undefined;
    const paint=winged(src,170,473,n,palette,king,frontY);
    if(frontY===undefined&&n>6&&n!==11&&n!==12)return paint;
    const cx=frontY!==undefined?55:n===12?60:56;
    const cy=frontY??(n===12?57:n===11?49:41);
    return (i,j)=>{
        const c=paint(i,j);
        if(c===-1)return c;
        const x=(i-.5)/2-cx,y=(j-.5)/2-cy+9+.011*x*x;
        const tip=abs(period(x,5.6));
        if(abs(x)>13.6||y>1.6||y<min(-2.3,tip*2.7-7))return c;
        const gleam=bell((x+5.3+.3*y)/2)+.6*bell((x-8)/1.3);
        return light(0xcc8717,89*gleam-22*y-54*bell(y-1)+32*cos(2.1*x));
    };
}

function keyBearer(src) {
    const paint=troll(src,src.n);
    return (i,j,c)=>{
        const rgb=paint(i,j);
        if(rgb<0)return rgb;
        if(c>=178&&c<=191)return mix(rgb,0x8b6044,.23);
        if(c>=148&&c<=162)return mix(rgb,0xe2caa0,.28);
        if(c<1||c>14)return rgb;
        const u=(i-j)/8,v=(i+j)/8;
        const rivet=hypot(period(u,3.5),period(v,4.8));
        return rivet<.48?light(0xecad45,64-185*rivet):light(mix(rgb,0x43312c,.51),10*sin(5*u+.6*v));
    };
}

function thiefCoat(npc,id,m,u,v,material,c,value,back,fallen) {
    if(material===178||fallen||abs(u)>20||v<39||v>98)return c;
    const diagonal=v-63+(npc===177?.66:-.66)*u;
    if(abs(diagonal)<3.4) {
        const stud=hypot(period(u,8.4),diagonal);
        return stud<1.2?light(0xe4ad63,52-44*stud):light(0x45251b,14*diagonal);
    }
    const collar=v-53+.032*u*u;
    if(abs(collar)<3.7||abs(v-86)<2.7)return light(m.trim,22*cos(.65*u)-6*period(v,5));
    return material===118?light(c,11*sin(1.9*u)*cos(1.6*v)):c;
}

export function furnaceFigure(src,palette,npc) {
    if(furnaceResidents.get(npc)!==src.id)return null;
    if(npc===170)return zhelkas(src,palette);
    if(npc===259)return keyBearer(src);
    if(watch.has(npc))return townFigure(src,palette,npc,watch.get(npc));
    return townFigure(src,palette,npc,thieves.get(npc),
        (npc,id,m,x,y,back)=>serpentPortrait(m,x,y,back),thiefCoat);
}

// The portal cycles six drawings, each with a fixed, slanted outer rim.
// Preserve the original bands and the tile underneath the open corners.
function portal(src,palette) {
    const sample=relief(src,palette);
    return (i,j,c)=>{
        if(c===255)return -1;
        const x=(i+.5)/8,y=(j+.5)/8;
        const u=x-y-14,v=y-12;
        const r=max(abs(u)/14,abs(v)/12);
        const p=6*r+src.n/6,edge=period(p,1);
        const glow=bell((r-.87)/.12)+.68*bell(r/.28);
        const hue=mix(sample(i,j)?.color??palette.readUIntBE(3*c,3),0xffc574,.26*glow);
        return light(hue,16*sin(6.283*p)+35*bell((edge+.12)/.11)
            -23*bell(edge/.09)+10*cos(.89*u+1.2*v)+15*glow);
    };
}

const cliffs=new Map([[774,12],[158,6],[353,3],[765,3]]);
export function repaintFurnace(id,n) {
    return n>=0&&(id===212&&n<6||id===463&&n<10||id===671&&n<18||
        id===544&&[10,11,14].includes(n)||id===812&&n<3);
}

function materials(src,palette) {
    const sample=relief(src,palette),{id,left,above}=src;
    return (i,j,c)=>{
        if(c===255)return -1;
        const s=sample(i,j);
        if(!s)return palette.readUIntBE(c*3,3);
        const x=(i+.5)/8-left,y=(j+.5)/8-above;
        const u=x-y,v=x+y,grit=grain(i,j)-.5;
        let rgb=s.color,d=9*grit;
        if(cliffs.has(id)) {
            // Keep the black cave cutaway flush with the adjacent mask.
            if(!c)return 0;
            const seam=period(y-.46*x+2.1*noise(.19*x,.11*y),4.5);
            d+=score(seam,.29)+24*(noise(x*.7,y*.6)-.5);
            rgb=mix(rgb,0x62657d,.16*bell((seam-.52)/.75));
        } else if(id===508||id===271) {
            if(c>0&&c<15) {
                const flash=bell(period(u+.18*v,4.1)/.44);
                rgb=mix(rgb,0xf2b332,.22+.22*flash);
                d+=54*flash+18*sin(2.8*u);
            } else if(c>=200&&c<=206)d+=29*sin(3.2*v)+14*cos(4*x);
            else if(c)d+=15*cos(3.5*x);
        } else if(id===671) {
            if(c) {
                const gill=sin(4.7*u+.68*v+noise(x,y));
                const spot=bell((noise(.9*x,1.1*y)-.88)/.09);
                d+=14*gill+24*spot;
                rgb=mix(rgb,0xe5b770,.1+.17*spot);
            }
        } else {
            // Ground joints repeat at divisors of a tile. The facing of
            // each raised span has a second run of staggered blocks.
            const rough=noise(x*.5,y*.5)-.5;
            if(id===463) {
                const run=period(y,8);
                d+=.49*score(run)+.37*score(period(x+4*round(y/8),8))+15*rough;
            } else if(id===212) {
                const course=period(y,4);
                d+=.61*score(course)+.5*score(period(u+4*round(y/4),8));
                rgb=mix(rgb,0x913d20,.17*clamp(1+y/12));
            } else if(id===812) {
                d+=.68*score(period(u,6))+15*cos(1.15*v);
                if(c)rgb=mix(rgb,0x484357,.21);
            } else d+=score(period(x-.44*y+.7*rough,6),.26)+26*rough;
            d+=14*(noise(u*.16,v*.19)-.5);
        }
        return light(rgb,d+.59*s.slope-28*s.edge);
    };
}

export function furnaceShape(src,palette) {
    const {id,n}=src;
    if(id===480&&n===0)return {sample:alternateArt(src,id,n,palette),surface:'solid'};
    if(id===892&&n===5)return {sample:remainsBrush(src,id,n,palette,noise),surface:'spirit'};
    if(id===864&&n>=0&&n<6)return {sample:portal(src,palette),surface:'solid'};
    if(id===508&&n>=0&&n<5||id===271&&n===1||cliffs.get(id)===n||repaintFurnace(id,n))
        return {sample:materials(src,palette),surface:'solid'};
    return null;
}
