// SPDX-License-Identifier: GPL-2.0-or-later
// Great Northern Forest, including the silverleaf grove on the west coast.
import {light,mix} from './portraits.mjs';
import {bell,clamp,eye,finish,nap,noise,oval,surface} from './husbandry.mjs';
import {relief} from './relief.mjs';
import {wilderness} from './wilderness.mjs';
import {trialCreature} from './trial-creatures.mjs';
import {townFigure} from './moonshade-residents.mjs';
import {serpentPortrait} from './monitor-residents.mjs';

const {abs,cos,hypot,round,sin}=Math;
const period=(x,w)=>x-w*round(x/w);
const people=new Map([
    [155,{hair:[0x3c120b,0x994320,0xe88c52],long:true,part:3,wave:1.4,iris:0x477456,lip:0xa04942}],
    [156,{hair:[0x3b1907,0x875122,0xcd8a43],long:true,beard:true,strong:true,mark:'brow',iris:0x647ea5}],
    [157,{hair:[0x241712,0x513023,0xa76c42],part:-4,moustache:true,trim:0x9d3022}],
    [158,{hair:[0x1a1618,0x464047,0x949096],helm:true,beard:true,trim:0x9a2852}],
    [159,{hair:[0x493b38,0x99918b,0xf1e3d3],part:-5,age:true,beard:true,iris:0x63833e}]
]);
export const forestResidents=new Map([
    [155,742],[156,816],[157,462],[158,720],[159,581],[269,874],[276,447]
]);

function costume(npc,id,m,x,y,mat,rgb,value,back,fallen) {
    if(fallen||abs(x)>20||y<39||y>99)return rgb;
    const r=abs(x),neck=y-54+.033*x*x;
    if(npc===155) {
        // Beryl wears an amethyst on a fine chain above the white skirt.
        const d=hypot(x,(y-57)*.72);
        if(mat===178&&r>12)return rgb;
        if(!back&&d<3.7) {
            if(d>3.05)return light(0xefbc60,-12*x);
            return light(0xaf278e,94*bell((x+1.2)/.6)+43*cos(1.8*d)-11*x);
        }
        if(abs(neck)<1.25)return light(0xdda448,27*cos(1.5*x));
        if(y>49&&y<75&&r<13)return light(mix(rgb,0x69233d,.75),11*cos(x*.94+.08*y));
        return y>73?light(rgb,9*cos(x*1.25+.05*y)):rgb;
    }
    if(mat===178)return rgb;
    if(npc===159) {
        const seam=back?neck:y-63+.91*r;
        if(abs(seam)<2.7)return light(0xc79d48,26*cos(1.4*x)-13*seam);
        if(mat===59||mat===163)return light(mix(rgb,0x285942,.32),12*sin(.83*x+.13*y));
        return rgb;
    }
    if(npc===156) {
        if(!back&&abs(y-59+.48*r)<4.4)return light(0xd79125,68*bell(x/5)-10*(y-59+.48*r));
        if(y<62||mat===118) {
            const row=round(y/3.8);
            const ring=hypot(period(x+2*row,4),period(y,3.8));
            return light(mix(rgb,0x646374,.67),48*bell((ring-1.3)/.41)-35*bell(ring));
        }
        return rgb;
    }
    const belt=y-73+(npc===157?.6:-.6)*x;
    if(abs(belt)<3.5) {
        const pin=hypot(period(x,7),belt);
        return pin<1.2?light(0xe3b35e,47-43*pin):light(0x472315,11*belt);
    }
    if(abs(neck)<3.5||abs(y-86)<2.7)return light(m.trim,27*cos(1.4*x)-4*period(y,5));
    return rgb;
}

// Nose centres in the trimmed south-facing frames. The two lunges
// lengthen the jaw. Rear and fallen poses keep their own source markings.
const noses=new Map([[16,[4.2,27.3]],[17,[4.2,28.3]],[18,[4.2,27.3]],[19,[4.2,28.3]],
    [23,[5.4,32.4]],[24,[4.5,32.3]],[25,[4.2,28.3]]]);

function hound(src,personal) {
    const {n,w,h}=src,head=noses.get(n);
    const read=surface(src,c=>!c?2:c>=119&&c<=132||c>=149&&c<=160?3:1,
        c=>c>=149&&c<=160?(161-c)/12:c>=119&&c<=132?(133-c)/14:
            c>=182&&c<=191?(192-c)/10:c>=141&&c<=147?(148-c)/8:c>=41&&c<=46?(47-c)/7:.32);
    return (i,j)=>{
        const s=read(i,j);
        if(!s)return -1;
        const x=(i+.5)/8,y=(j+.5)/8;
        const a=x-(head?.[0]??w*.47),b=(head?.[1]??h*.51)-y;
        const u=.94*a-.34*b,v=.34*a+.94*b;
        const fur=nap(u+.2*sin(.65*v),v);
        const t=clamp(s.shade);
        let c=s.mat===2?0x231613:s.mat===3?mix(0x58504e,0xfff8eb,t):
            mix(0x301812,personal?0xb55b21:0x9c5426,t);
        if(s.mat!==2)c=light(c,1.45*fur-13*s.boundary);
        if(head&&abs(u)<6&&v> -2&&v<10) {
            // Portrait 279 has a broad white blaze between the eyes,
            // dark pendant ears and a double-lobed muzzle.
            const cheek=oval(abs(u)-.95,v-.58,1.85,1.47);
            const blaze=oval(u+.18,v-3.8,personal?1.39:.96,4.3);
            c=mix(c,light(0xfff8e9,fur-8*abs(u)),clamp(1.45*cheek+1.35*blaze));
            c=mix(c,light(0x241717,fur),.89*oval(abs(u)-3.57,v-3.5,1.31,3.07));
            c=light(c,36*oval(abs(u)-1.8,v-4.5,1,.45)-43*oval(abs(u)-1.8,v-3.2,1.32,1));
            c=eye(c,u-1.79,v-3.16,.88,0xab6326);
            c=eye(c,u+1.55,v-3.04,.75,0xb1732a);
            if(hypot(u/1.26,v/.87)<1)c=light(0x1c1518,80*oval(u+.38,v-.32,.62,.29));
            if((n===23||n===24)&&hypot((u-.15)/.82,(v+1.32)/.89)<1)
                c=light(0xbc243c,26*sin(4*u));
        }
        return finish(c,s);
    };
}

function windrunner(src,palette) {
    const paint=trialCreature(src,palette);
    return (i,j)=>{
        const c=paint(i,j);
        if(c<0)return c;
        // A silver mantle with a dark dorsal stripe. Preserve the wolf's
        // amber eyes, tongue and nose underneath the moving ears.
        const x=(i+.5)/8-src.w*.5,y=(j+.5)/8-src.h*.5;
        const grey=((c>>16)+(c>>8&255)+(c&255))/3;
        if(grey<36||(c>>16)-(c&255)>59)return c;
        const ridge=oval(x+.17*y,y,2.1,7.8);
        return light(mix(c,0xb7d0dc,.26),19-49*ridge+7*sin(4*x+.5*y));
    };
}

export function forestFigure(src,palette,npc) {
    if(forestResidents.get(npc)!==src.id)return null;
    if(npc===269)return hound(src,true);
    if(npc===276)return windrunner(src,palette);
    return townFigure(src,palette,npc,people.get(npc),
        (npc,id,m,x,y,back)=>serpentPortrait(m,x,y,back),costume);
}

// The last silverleaf canopy and the blue-leaved companion tree have
// no Black Gate equivalent. Use the same fine leaves on both halves.
const trees=new Map([[674,6],[932,3],[683,1]]);
const fallen=new Map([[309,3],[315,5],[313,7],[297,1]]);
export function repaintForest(id,n) {
    return n>=0&&(n<trees.get(id)||n<fallen.get(id)||id===673&&n<=5||
        id===323&&n<4||id===693&&n<6);
}

function canopy(src,palette) {
    const paint=wilderness(src,src.id,src.n,src.hash,palette);
    return (i,j)=>{
        const c=paint(i,j);
        if(c<0)return c;
        const x=(i+.5)/8-src.left,y=(j+.5)/8-src.above;
        const u=x-y,v=x+y;
        if((c&255)>(c>>16)+22) {
            const tip=bell((noise(u*.76,v*.42)-.8)/.14);
            return light(mix(c,0xb5e9ff,.08+.22*tip),16*tip+7*sin(3*u+v));
        }
        if((c>>8&255)>(c>>16)+16)return c;
        const seam=period(u+2.8*noise(u*.21,v*.09),2.7);
        return light(c,16*bell((seam+.36)/.31)-23*bell(seam/.24)+8*sin(2*u+.34*v));
    };
}

function understory(src,palette) {
    const {id,n,left,above}=src,sample=relief(src,palette);
    return (i,j,index)=>{
        if(index===255)return -1;
        const s=sample(i,j);
        if(!s)return palette.readUIntBE(3*index,3);
        const x=(i+.5)/8-left,y=(j+.5)/8-above;
        let c=s.color,d=.55*s.slope-25*s.edge;
        if(id===693) {
            // Panpipes, small pipes and the two silver whistles.
            const glint=bell(period(x-y,3.4)/.45);
            if(index)c=mix(c,n<4?0xe39037:0xd3e7ef,.24);
            d+=47*glint+19*sin(4.3*(n<4?x:x+y));
        } else if(id===673||id===323) {
            const vein=period(x+.29*y+1.7*noise(x*.25,y*.14),2.3);
            d+=24*bell((vein-.42)/.31)-19*bell(vein/.23)+13*sin(3.7*x+.37*y);
            if(index>=59&&index<73)c=mix(c,0x86ab45,.22);
        } else {
            const u=id===309?y:id===315?x:x-y,v=id===309?x:y;
            const split=period(u+3.5*noise(u*.27,v*.13),3.1);
            const moss=bell((noise(.42*x,.56*y)-.82)/.17);
            d+=24*bell((split+.43)/.29)-39*bell(split/.22)+1.3*nap(u,v);
            if(index)c=mix(c,0x77833f,.35*moss);
        }
        return light(c,d);
    };
}

export function forestShape(src,palette) {
    const {id,n}=src;
    if(id===874&&n>=0&&n<32&&((n&15)===13||noses.has((n&15)+16)))
        return {sample:hound(src,false),actor:true};
    if(!repaintForest(id,n))return null;
    if(trees.has(id))return {sample:canopy(src,palette),surface:'solid'};
    return {sample:understory(src,palette),surface:id===297||id===693?'solid':undefined};
}
