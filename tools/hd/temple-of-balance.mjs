// SPDX-License-Identifier: GPL-2.0-or-later
// Sunrise Isle, the Temple of Balance and the Grand Shrine.
import {bell,clamp,grain,noise} from './husbandry.mjs';
import {relief} from './relief.mjs';
import {light,mix} from './portraits.mjs';

const {abs,cos,hypot,min,sin,PI}=Math;
const live=(palette,c)=>({slot:c,color:palette.readUIntBE(3*c,3)});

// The head stays in local coordinates while the end of the coil moves.
// Once the statue breaks the fragments carry their own gold fissures.
function statue(src,palette) {
    const stone=relief(src,palette);
    const intact=src.id===743||src.n===0;
    return (i,j,c)=>{
        const s=stone(i,j);
        if(!s)return c===255?-1:palette.readUIntBE(3*c,3);
        const x=(i+.5)/8,y=(j+.5)/8;
        const a=abs(x-10.4);
        const base=mix(s.color,0x172335,.14);
        const vein=sin(x*.79-y*.48+2.1*noise(x*.26,y*.26));
        let cut=0;
        if(intact&&x<21&&y>26) {
            // Swept brows above the two garnets and a central crest.
            const eye=hypot((a-6.92)*.87,y-38.22+.18*(a-6.92));
            if(eye<1.26) {
                const fire=mix(0xff7534,0x7a0808,clamp(eye));
                return light(fire,75*bell((eye-.79)/.13)
                    +210*bell(hypot(a-7.22,y-37.91)/.21)
                    -134*bell((a-6.92)/.21)-75*bell((eye-1.15)/.13));
            }
            const arch=y-38.6+.95*a-.065*a*a;
            const cheek=y-45.8+1.3*a;
            cut=46*bell((arch+.82)/.56)-52*bell(arch/.32)
                +31*bell((cheek+.58)/.36)-44*bell(cheek/.32)
                +37*bell(a/.65)*bell((y-35)/5)-50*bell(hypot(a-1.9,y-43.7)/.47);
        } else if(intact&&s.lum>13) {
            const u=x+.27*y+.85*sin(y*.37),v=y-.34*x+.72*cos(.32*x);
            const row=Math.round(v/2.4);
            const lip=v-row*2.4-.9*abs(cos(.76*u+row*PI/2));
            cut=(14*bell((lip+.29)/.23)-18*bell(lip/.19))*clamp(s.lum/51);
        }
        if(!intact&&(s.color>>16)-(s.color&255)>35) {
            const core=clamp((s.lum-54)/132);
            return light(mix(0x773305,0xffdf73,core),s.slope*.52+17*cos(x*4-y*3));
        }
        const polish=11*bell((vein-.71)/.1)*clamp(s.lum/42);
        return light(base,cut+polish+6*(grain(i,j)-.5)+.76*s.slope+.31*(s.lum-27)-24*s.edge);
    };
}

// The lower pair's origin shifts by a pixel, putting its top row 41
// pixels below the upper pair. Sample the whole motif across both seams.
function rug(src,palette,frame) {
    const w=80,h=82,pixels=Buffer.alloc(w*h,255);
    const offset=n=>[40*(n&1),n>=6?41:0];
    for(let n=4;n<=7;n++) {
        const f=frame(332,n),[x,y]=offset(n);
        for(let j=0;j<f.h;j++)pixels.set(f.pixels.subarray(j*f.w,(j+1)*f.w),w*(j+y)+x);
    }
    const ink=relief({w,h,pixels},palette),[ox,oy]=offset(src.n);
    return (i,j)=>{
        i+=8*ox;j+=8*oy;
        const s=ink(i,j),x=(i+.5)/8,y=(j+.5)/8;
        if(!s)return palette.readUIntBE(3*pixels[(j>>3)*w+(i>>3)],3);
        const rim=min(x,w-x,y,h-y);
        const thread=7*cos(PI*x*3)*cos(PI*y*3)+4*sin(PI*y*2);
        const gold=rim<9.6;
        const base=mix(s.color,gold?0xe39d37:0x13704a,gold?.13:.17);
        const cord=sin((x+y)*PI/4)*sin((x-y)*PI/4);
        const border=28*bell((rim-1.28)/.29)-37*bell((rim-1.85)/.25)
            +25*bell((rim-8.8)/.3)-29*bell((rim-9.42)/.32);
        return light(base,.66*s.slope+thread+border+(gold?17:6)*cord);
    };
}

function masonry(src,palette) {
    const stone=relief(src,palette);
    return (i,j,c)=>{
        const s=stone(i,j);
        if(!s)return c===255?-1:palette.readUIntBE(3*c,3);
        if(c===0)return 0;
        const x=(i+.5)/8,y=(j+.5)/8;
        const rough=12*(noise(x*2,y*2)-.5)+7*(grain(i,j)-.5);
        const bevel=bell((x-y+.8*sin(.37*x)-5)/.25);
        let tooling=-16*bevel;
        if(src.id===687) {
            const lip=min(x,y,16-x,16-y);
            const flute=cos(1.86*(x-y));
            tooling=lip>0?26*bell((lip-1.5)/.25)-34*bell((lip-2)/.23):13*flute;
        }
        return light(s.color,.66*s.slope+rough+tooling-37*s.edge);
    };
}

function relic(src,palette) {
    const metal=relief(src,palette);
    return (i,j,c)=>{
        const x=(i+.5)/8,y=(j+.5)/8;
        if(src.id===710&&src.n<=1&&x+y<31) {
            if(x+y>=28) {
                if(abs(x-y)>(x+y-28)*.37+2.28)return -1;
                return light(0xad7928,76*cos((x+y-29.1)*2.45)+32*sin(x-y));
            }
            // Follow the shallow wave of the blade, tapering at the tip.
            const t=(x+y)*.5;
            const cross=(x-y)*.707+.43*sin((t-2)*PI/2);
            const width=min(1.45,.28+t*.49);
            if(abs(cross)>width)return -1;
            const bevel=abs(cross)/width;
            const bronze=mix(0x815b39,0xeac77b,t/16);
            return light(bronze,-103*bell((bevel-.94)/.17)+68*bell((cross-.49)/.29)
                -49*bell((cross+.39)/.19)+27*cos(.95*t));
        }
        if(src.id===887) {
            const r=hypot(x-2.5,y-2.5);
            if(r>(src.n?2.25:2.44))return -1;
            if(r<.84)return 0x18151b;
            const silver=mix(0x565359,0xe5e1dc,clamp(1.38-y*.35));
            return light(silver,64*bell((r-1.61)/.23)-65*bell((r-1)/.21)
                -84*bell((r-2.25)/.23)+75*bell(hypot(x-1.6,y-1.2)/.48));
        }
        // These inventory shapes are opaque. Their upper palette slots
        // really are glints, even the pinks used on the fire cube.
        if(c>=224&&c<255)return live(palette,c);
        const s=metal(i,j);
        if(!s)return c===255?-1:palette.readUIntBE(3*c,3);
        const warm=(s.color>>16)-(s.color&255)>25;
        const gloss=bell((x+.63*y-.55*src.w)/.76);
        const edge=.54*s.slope-41*s.edge;
        if(src.id===710) {
            const across=src.n<2?x-y:src.n===3?y:x;
            const gilded=mix(s.color,0xffc54e,.13);
            return light(gilded,edge+13*sin(3.6*across)+59*gloss+29*bell((x+y-19)/1.4));
        }
        if(src.n===1||src.n===2||src.n===5||src.n===20) {
            const facet=cos((x-y)*1.35)+cos((x+y)*1.27);
            return light(s.color,edge+58*gloss+19*facet);
        }
        if(src.n>=21) {
            const wax=mix(s.color,src.n===21?0x211b25:0xd23920,.14);
            return light(wax,edge+33*bell((x-1.47)/.42)-17*bell((x-2.6)/.36));
        }
        return light(s.color,edge+gloss*(warm?62:42)+9*cos(3.72*(x-y)));
    };
}

export function balanceShape(src,palette,frame) {
    const {id,n}=src;
    if(id===615&&n>=1&&n<=9) {
        // 246 is a translucent transformation between the two sets of
        // bands. The resting frame is entirely made of this command.
        return {surface:'clear',sample:(i,j,c)=>{
            // Successive rows step right one pixel. Shear the sampling
            // grid to meet the next panel 32 pixels along the wall.
            const u=Math.floor((i-j+4)/8);
            if(u<0||u>=32||c===246)return -1;
            const row=j>>3,slot=src.pixels[row*src.w+row+u];
            return slot>=224&&slot<240?live(palette,slot):-1;
        }};
    }
    if(id===743&&n<12||id===881&&n<8)
        return {surface:'solid',sample:statue(src,palette)};
    if(id===332&&n>=4&&n<=7)return {surface:'ground',sample:rug(src,palette,frame)};
    if(id===687&&n===12||id===441&&n===14||id===829&&(n===2||n===3))
        return {surface:'solid',sample:masonry(src,palette)};

    if(id===710&&n<5||id===887&&n<2||id===209&&[1,2,4,5,7,8,18,20,21,22,23].includes(n)) {
        const lit=id===209&&[1,2,5,18,20,23].includes(n);
        return {surface:lit?'lit':'solid',highColors:id===209,sample:relic(src,palette)};
    }
    return null;
}
