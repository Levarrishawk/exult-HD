// SPDX-License-Identifier: GPL-2.0-or-later
// Shamino's Castle, its two passages and the cliffs around the outer wall.
import {bell,clamp,grain,noise,oval,surface} from './husbandry.mjs';
import {light,mix} from './portraits.mjs';
import {relief} from './relief.mjs';
import {remainsBrush} from './remains.mjs';
import {townFigure} from './moonshade-residents.mjs';
import {serpentPortrait} from './monitor-residents.mjs';

const {abs,cos,hypot,min,round,sin}=Math;
const repeat=(x,p)=>x-p*round(x/p);
const cut=(d,w=.18)=>33*bell((d+.27)/w)-42*bell(d/w);

// Only 205 starts in the keep. The other two men are held offstage.
// These numbers do not refer to portraits in SI's face archive.
export const castleResidents=new Map([[203,816],[204,464],[205,805]]);
const guards=new Map([
    [203,{hair:[0x381e13,0x844022,0xca8253],moustache:true,part:4,trim:0xb56b33}],
    [204,{hair:[0x393336,0x867379,0xddccbc],beard:true,width:1.06,trim:0xb0b9c5}],
    [205,{hair:[0x16101b,0x362936,0x684735],skin:[0x4b211c,0xab6340,0xfbba78],
        strong:true,width:1.1,mark:'cheek',trim:0xe3b04a}]
]);

function armour(npc,id,m,u,v,mat,c,value,back,fallen) {
    if(mat===178)return c;
    const x=u+(back?0:2),r=abs(x);
    if(mat===118) {
        const mail=sin(1.74*x+1.1*cos(v*1.4))*sin(v*1.46);
        c=light(mix(c,0x36465e,.28*bell((value-126)/3.8)),13*mail+9*cos(.28*v));
    }
    if(fallen||v<39||v>100||r>21)return c;
    const collar=v-52+.04*r*r,strap=v-68+(npc===203?-.68:.68)*x;
    if(abs(collar)<2.2)return light(m.trim,19*cos(.8*x)-22*collar);
    if(abs(strap)<3.2&&v<81) {
        const stud=hypot(repeat(x,9),strap);
        return stud<1.28?light(m.trim,49-40*stud):light(0x51251e,12*strap);
    }
    if(abs(v-84)<3&&r<16)return light(r<3?m.trim:0x392022,15*(84-v));
    return c;
}

export function castleFigure(src,palette,npc) {
    if(castleResidents.get(npc)!==src.id)return null;
    return townFigure(src,palette,npc,guards.get(npc),
        (npc,id,m,x,y,back)=>serpentPortrait(m,x,y,back),armour);
}

// Exult resolves four samples per display pixel. Leave at least one
// open so the background always shows through the ghost or the ward.
const ranks=[0,2,3,1];
const veil=(i,j,color,alpha)=>ranks[(i&1)+2*(j&1)]<min(3,round(alpha*4))?color:-1;

function apparition(src) {
    // Beatrix has four palette transforms and no opaque paint. Keep
    // the light and dark folds separate from the wispy outer edge.
    const body=surface(src,()=>1,c=>c===254?1:c===252?.72:c===246?.18:.42);
    return (i,j)=>{
        const s=body(i,j);
        if(!s)return -1;
        const x=(i+.5)/8,y=(j+.5)/8,u=.8*x-.6*y,v=.6*x+.8*y;
        const trail=clamp((v-12)/17);
        const wave=sin(v*.59)+.6*sin(v*.95+u*.31);
        const fold=cos(2.28*u+wave+.35*noise(u,v));
        let c=mix(0x312347,0xeee1ff,clamp(s.shade+.16*s.slope+.08*fold));
        c=mix(c,0xb6daf6,.48*s.boundary+.22*trail);
        const hair=sin(4.8*u+1.8*wave+noise(x,y));
        c=light(c,12*fold+17*hair*(1-trail)+17*s.edge);
        if(src.n>=16&&src.n<=26) {
            const a=x-8.4+.32*(y-8.4),b=y-8.4+.25*(x-8.4);
            const r=hypot(a/3.18,b/3.55);
            if(r<1.3) {
                let skin=light(0xb99acc,26*oval(a,b+.5,2.2,2)-22*r);
                skin=light(skin,-104*oval(abs(a)-1.28,b+.28,.72,.49)
                    +122*oval(abs(a)-1.17,b+.34,.3,.27)-65*oval(a,b-1.39,1.06,.29));
                c=mix(c,skin,clamp(4*(1.12-r)));
            }
        }
        return veil(i,j,c,.55+.14*s.boundary+.15*s.shade-.21*trail);
    };
}

function ward(src) {
    const field=surface(src,()=>1);
    return (i,j)=>{
        const s=field(i,j);
        if(!s)return -1;
        const x=(i+.5)/8-src.left,y=(j+.5)/8-src.above;
        const ripple=sin(.75*y+.28*x+1.5*sin(x*.66));
        const arc=bell(ripple/.28);
        return veil(i,j,mix(0x12238a,0x85bcff,.61*s.edge+.36*arc),
            .44+.24*arc+.15*s.edge);
    };
}

// Each material below has a reviewed source frame. Keep other variants
// on the existing Black Gate match or SI brush.
const detail=new Map([
    // Leave the chapel effigies (854:22/23) paired with the living suits in Fiend's Domain.
    [222,[3,5]],[293,[7]],[849,[7]],[687,[2]],[854,[10]],
    [292,[27,31]],[522,[0]],[868,[2,3]],[955,[4]],
    [256,[0]],[273,[0]],[308,[0]],[344,[0]],[348,[0]],[362,[0]]
]);
export function repaintCastle(id,n) {
    return detail.get(id)?.includes(n)||((id===395||id===396)&&n>=0&&n<8);
}

function fittings(src,palette) {
    const {id,left,above}=src,model=relief(src,palette);
    return (i,j,c)=>{
        if(c===255)return -1;
        const s=model(i,j);
        if(!s)return palette.readUIntBE(3*c,3);
        const x=(i+.5)/8-left,y=(j+.5)/8-above;
        const grit=grain(i,j)-.5,pit=noise(.62*x,.74*y)-.5;
        let rgb=s.color,d=8*grit;
        if(id===395||id===396) {
            // Follow the ledges around the valley. A broken contour
            // picks out the fissures without drawing a second wall.
            const drift=2.7*noise(x*.13,y*.16)+.8*pit;
            const ledge=repeat(y+(id===395?.38:-.38)*x+drift,5.6);
            const split=repeat(x+.42*y+.69*drift,11.2);
            d+=cut(ledge,.28)+.65*cut(split,.24)+25*pit;
            if(c<164)rgb=mix(rgb,0xa8bfd9,.13*bell((ledge+.44)/.8));
        } else if(id===222||id===293||id===849) {
            const u=id===293?y-x:x-y;
            d+=7*sin(6.1*u)+6*cos(5.2*(x+y))+14*sin(.94*u+.17*y);
            if(c>=73&&c<=87)rgb=mix(rgb,0x265588,.21);
            if(c>0&&c<14)d+=31*bell(repeat(x+y,2.6)/.34);
        } else if(id===687||id===854) {
            const u=x-y;
            d+=12*cos(1.32*u)+19*pit;
            if(id===687)d+=cut(repeat(u,6.1))+.54*cut(repeat(y,9));
            else d+=.48*cut(repeat(x+.37*y+.35*pit,4.5));
        } else if(id===868||id===955) {
            d+=.6*cut(repeat(x-y,3.2))+21*bell(repeat(x+y,3.7)/.35);
            if(c>0&&c<=12)rgb=mix(rgb,0xf5c45c,.38);
        } else if(id===522||id===292) {
            const iron=c>=118&&c<=133;
            const u=x-.44*y;
            d+=iron?22*sin(2.4*u):12*sin(3.2*u+1.6*pit)+12*pit;
            if(id===522&&iron)rgb=mix(rgb,0xb99b6c,.32);
        } else {
            const rise=y+.38*pit,course=round(rise/5.25);
            const seam=repeat(x+.33*y+course*5.5+.47*pit,11);
            const joint=rise-5.25*course;
            d+=.72*cut(joint)+.55*cut(seam)+19*pit;
            rgb=mix(rgb,0x415039,.33*bell(joint/.8)*noise(x*.28,y*.25));
        }
        return light(rgb,d+.66*s.slope-26*s.edge);
    };
}

export function castleShape(src,palette) {
    const {id,n}=src;
    if(id===482)return {sample:apparition(src),surface:'spirit'};
    if(id===301&&n>=0&&n<=15)return {sample:ward(src),surface:'spirit'};
    if(id===414&&n===21||id===892&&n===4)
        return {surface:'spirit',sample:remainsBrush(src,id,n,palette,noise)};
    if(repaintCastle(id,n))return {sample:fittings(src,palette),surface:'solid'};
    return null;
}

// Preserve the lettering, hatch marks, room numbers and stair symbols
// from the player's chart. Only the parchment receives the worn edge.
export function castleChart(src,palette) {
    if(src.id!==60||src.n!==0)return null;
    const {w,h}=src;
    return {surface:'solid',sample:(i,j,c)=>{
        if(c===255)return -1;
        const x=(i+.5)/8,y=(j+.5)/8;
        const thread=9*(noise(.55*x,4.1*y)-.5)+7*(noise(4*x,.7*y)-.5);
        const ink=palette.readUIntBE(3*c,3);
        if(c!==139)return light(ink,.36*thread);
        const rim=min(x,y,w-x,h-y);
        const stain=15*(noise(.12*x,.12*y)-.5)+16*(noise(.041*x,.062*y)-.5);
        return light(mix(ink,0xe8c787,.39),thread+stain-32*bell(rim/3.8));
    }};
}
