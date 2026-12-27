// SPDX-License-Identifier: GPL-2.0-or-later
// Serpent's Fang and the Silver Seed. Usecode 0x612 creates these people
// by shape. The numbers on their portraits are not NPC.DAT identities.
import {townFigure} from './moonshade-residents.mjs';
import {serpentPortrait} from './monitor-residents.mjs';
import {light,mix} from './portraits.mjs';
import {bell,noise} from './husbandry.mjs';
import {relief} from './relief.mjs';
import {remainsBrush} from './remains.mjs';

const {abs,cos,hypot,sin}=Math;
const models=new Map([
    [945,{}], // Isstanar
    [946,{hair:[0x34241e,0x946f56,0xe1c8a9],age:true,strong:true,moustache:true,bald:true}],
    [947,{hair:[0x362013,0x885338,0xcf9060],width:1.08,strong:true,moustache:true,age:true}],
    [1015,{hair:[0x351205,0x9d3e12,0xf99a44],long:true,part:2,wave:1.4,iris:0x487044,earring:true}]
]);

function head(npc,id,m,x,y,back) {
    const u=x+(back?0:2.8),r=abs(u);
    if(id===945) {
        // The silver mask has a continuous brow, a recessed pair of
        // red lenses and a stepped jaw. No facial seams on the back.
        const v=y-25,d=hypot(u,.91*v);
        if(d>13.6||v>13.5||r>13-.39*Math.max(0,v-3))return -1;
        const steel=mix(0x21232b,0xa5a5a7,.87-.036*d-.024*(v+u));
        const gleam=117*bell((u+3)/5.1)*bell((v+7)/3.6);
        if(back)return light(steel,gleam-31*bell((v-7)/.8));
        const brow=v+.8-.19*(r-5);
        const eye=hypot(r-5,1.8*brow);
        if(eye<3.9)return eye>1.91?0x170f1b:light(0xb7081d,108*bell((r-4.5)/.7));
        const jaw=abs(v-8-.34*Math.max(0,r-4));
        const bridge=bell((r-1.6)/1.1)*bell((v-2)/3.8);
        return light(steel,gleam+51*bridge+42*bell((brow+2.4)/.9)
            -60*bell(jaw/.68)-49*bell((r-8+.4*v)/.8)*bell((v-5)/3.4)-30*bell((d-13)/1.1));
    }
    if(id===947) {
        const d=hypot(x,.99*(y-26)),arch=y-21-.052*u*u;
        if(d<14.2&&y<39&&(back||arch<0||r>10.9)) {
            const link=cos(2.3*x+1.1*sin(2.5*y))+cos(2.43*y);
            return light(0xbb7c24,23*link-2.6*x-3*(y-22)-41*bell((d-14)/1.8)
                +72*bell((arch+1)/.78));
        }
    }
    const c=serpentPortrait(m,x,y,back);
    if(c<0||back)return c;
    if(id===1015&&r<11.5) {
        const band=y-20.6+.22*u+.018*u*u;
        if(abs(band)<1.34)return light(0xf5b639,44*cos(2*band)-27*band);
    }
    if(id===946&&y>34&&r<8)return light(c,8*sin(x*2.6)-8);
    return c;
}

function costume(npc,id,m,u,v,mat,c,value,back,fallen) {
    if(mat===178)return c;
    const x=u+(back?0:3),r=abs(x),fold=sin(.41*x+.09*v+.74*sin(.16*v));
    if(fallen||v<38||v>96||r>18)return light(c,6*fold);
    if(id===945) {
        if(back)return light(mix(c,0x102ba6,.26),19*fold+6*cos(2.8*x));
        const edge=v-57+.58*r;
        if(abs(edge)<1.6)return light(0xdb9636,39*fold-24*edge);
        return light(c,14*fold+25*bell((r-9)/2.3)-13*bell((v-67)/1.5));
    }
    if(id===947) {
        const band=v-57+.38*x;
        if(abs(band)<1.2||abs(band-9)<1.1)return light(0xf5d068,18*fold-11*x/9);
        if(abs(band-4.5)<3.65)return light(0x193b9a,21*fold);
        return light(c,10*fold+19*bell((r-10)/1.2));
    }
    const collar=v-50+.6*r;
    if(abs(collar)<1.24)return light(id===946?0x658ad4:0xf5bb45,27*fold-18*collar);
    if(!back&&r<2.5&&abs(v-52)<3.2)return light(id===946?0x57b6d8:0x168852,35*(52-v));
    if(id===1015&&r>12)return light(c,6*fold);
    return light(c,16*fold+4*sin(2.3*v)*sin(1.7*x)-19*bell((v-73+.021*x*x)/1.5));
}

// The cat's muzzle and ears turn independently from the robe poses.
// In the forward walk, slot 116 marks the bridge just above the eye.
function yurel(src,palette) {
    const hair=relief(src,palette),p=src.pixels.indexOf(116);
    const front=src.n>=16&&src.n<=26&&p>=0;
    const cx=p%src.w+.5,cy=Math.floor(p/src.w)+.5;
    return (i,j,c)=>{
        const s=hair(i,j);
        if(!s)return -1;
        const x=(i+.5)/8,y=(j+.5)/8;
        if(front) {
            const a=.7071*(x-cx-y+cy)+.52,b=.7071*(x-cx+y-cy)-1.47;
            const u=abs(a),eye=hypot(u-1.13,1.48*b);
            if(eye<.9) {
                if(hypot(u-1.29,b+.18)<.17)return 0xfffaca;
                return eye>.65||abs(u-1.13)<.15?0x27160b:light(0xb8b431,-85*b);
            }
            if(u<.53-.46*abs(b-.86)&&abs(b-.86)<.42)return 0x793525;
            const muzzle=hypot(u-.57,1.44*(b-1.45));
            if(muzzle<1.09)
                return light(0xe5c690,12*sin(12*a)-64*(b-1.5)-72*bell((muzzle-1)/.19));
            if(hypot(a,b)<2.86) {
                const stripe=sin(5*u+1.3*b);
                return light(mix(s.color,0xcc721a,.45),17*stripe+12*sin(14*u+2*b)-42*bell((b+.76-.26*u)/.2));
            }
        }
        const tuft=sin(x*9.3-4*y+1.8*sin(.94*y+.4*x));
        const shade=9*tuft+7*cos(13*x+7*y)+8*(noise(3*x,2*y)-.5);
        const fur=mix(s.color,palette.readUIntBE(3*c,3),c===255?0:.21);
        return light(fur,.42*s.slope-32*s.edge+(c>=4&&c<=15||c>=139&&c<=150?shade:0));
    };
}

// Rows of overlapping scales on the green hide. The pale wing fingers,
// horns and claws have a smooth finish and keep the original openings.
function draxinar(src,palette) {
    const skin=relief(src,palette);
    const eye=src.pixels.indexOf(32);
    return (i,j,c)=>{
        const s=skin(i,j);
        if(!s)return -1;
        const x=(i+.5)/8-src.left,y=(j+.5)/8-src.above;
        if(eye>=0&&src.n>=16&&src.n<23) {
            const dx=x+src.left-eye%src.w-.5,dy=y+src.above-Math.floor(eye/src.w)-.94;
            const d=hypot(dx+.19*dy,dy*.81);
            if(d<1.04) {
                if(hypot(dx+.27,dy+.37)<.2)return 0xffe2ef;
                return d>.83||abs(dx)<.12?0x19091f:light(0xb81b73,-64*dy);
            }
        }
        const u=.91*x-.41*y,v=.41*x+.91*y+.7*sin(.27*u);
        let tone=s.color,shine=0;
        if(c>=164&&c<=177) {
            const row=Math.floor(v/1.42),a=u-1.1*(row&1);
            const dx=a-2.2*Math.round(a/2.2),dy=v-row*1.42;
            const lip=dy+.45*dx*dx;
            shine=24*bell((lip-.92)/.26)-30*bell((lip-1.28)/.19)-7*dx;
            tone=mix(tone,0x517a39,.14);
        } else if(c>=118&&c<=132) {
            shine=12*cos(2.8*u+.06*v*v)+6*cos(5*v);
        } else if(c===21) {
            tone=mix(tone,0xc01952,.34);
        }
        return light(tone,shine+.45*s.slope-26*s.edge);
    };
}

function keyRing(src,palette) {
    const metal=relief(src,palette);
    return (i,j,c)=>{
        if(c===255)return -1;
        const base=palette.readUIntBE(3*c,3);
        if(c===234)return {slot:c,color:base};
        const s=metal(i,j),t=(i+j)/8;
        const glint=56*bell((t-6)/.69)+39*bell((t-16)/.77);
        return light(mix(s?.color??base,base,.47),glint+.34*(s?.slope??0)-19*(s?.edge??0));
    };
}

// The outer pedestals carry the four orb triggers. The seed itself
// rests on a pale stone pedestal inside the barred chamber.
function pedestal(src,palette) {
    const metal=src.n===5,rock=relief(src,palette);
    return (i,j,c)=>{
        if(c===255)return -1;
        const s=rock(i,j),x=(i+.5)/8,y=(j+.5)/8;
        const u=Math.max(x,y),v=Math.min(x,y),t=Math.min(v,16.8-u);
        const b=u<=16.8?0:u<=20.7&&v>=u-16.8?1:2;
        const d=b===0?t:b===1?Math.min(20.7-u,v-u+16.8):Math.min(v-1,26.8-u);
        const grain=11*(noise(3*x,3*y)-.5)+8*sin(.41*y+cos(.29*x));
        const vein=bell((x-.37*y+2.2*sin(y*.63)+sin(y*1.6)-5.7)/.13);
        const edge=bell((d-1.31)/.31)-.88*bell((d-1.79)/.39);
        const base=metal?[0xd69527,0x743a16,0xa4601b]:[0xb39883,0x6c5142,0x907260];
        let color=mix(base[b],s?.color??base[b],metal?.38:.24);
        const shine=metal?52*bell((x+.71*y-11)/2.7)+39*edge:-24*vein+20*edge;
        if(b===0&&metal) {
            const r=hypot(x-8.5,y-8.5);
            color=light(color,40*bell((r-5.7)/.3)-45*bell((r-5.2)/.53)-29*bell(r/4));
        }
        return light(color,grain+shine+.21*(s?.slope??0)-81*bell(d/.73)-4*b*(x>y?2:0));
    };
}

// Slots above 239 on the seed and the red and yellow orbs are cycling
// light. Keep these indices live in the indexed plane, including the halo.
function relic(src,palette) {
    const orb=relief(src,palette),seed=src.id===649;
    const colors=[0xe11e28,0x982b9b,0x365cdf,0xebaa24];
    return (i,j,c)=>{
        if(c===255)return -1;
        const base=palette.readUIntBE(c*3,3);
        if(c>=224)return {slot:c,color:base};
        const x=(i+.5)/8-5.5,y=(j+.5)/8-5.5;
        const r=hypot(x,y),s=orb(i,j);
        if(seed) {
            const silver=mix(0x434156,0xf6f5ed,.94-.085*r+.15*x-.12*y);
            return light(mix(silver,s?.color??base,.39),69*bell((x-y-2)/.72)
                -94*bell((r-3.08)/.49)-34*bell((x+.31*y+.53)/.29));
        }
        if(src.n===12)return light(s?.color??base,10*cos(3*x+sin(y))+.41*(s?.slope??0)-25*bell(r/2.2));
        const lens=bell(hypot(x-1.9,y+2.24)/1.14),ring=bell((r-4.31)/.42);
        const glow=bell(hypot(x+1.67,y-1.76)/1.97);
        const color=mix(s?.color??base,colors[src.n-8],.27);
        return light(color,143*lens+31*ring+43*glow-21*bell((r-3.82)/.63)-82*bell((r-5.2)/.54));
    };
}

export function fangShape(src,palette) {
    const {id,n}=src;
    if(id===718&&(n===5||n===10))return {surface:'solid',sample:pedestal(src,palette)};
    if(id===450&&n>=8&&n<=12||id===649&&n===12)
        return {surface:'solid',sample:relic(src,palette),highColors:true};
    if(models.has(id))return {sample:townFigure(src,palette,undefined,models.get(id),head,costume),actor:true};
    if(id===957)return {sample:yurel(src,palette),actor:true};
    if(id===978)return {sample:draxinar(src,palette)};
    if(id===485&&n===0)return {surface:'solid',sample:keyRing(src,palette)};
    if(id===402&&[26,27,29,30].includes(n)||id===778&&n===9)
        return {surface:'spirit',sample:remainsBrush(src,id,n,palette,noise)};
    return null;
}
