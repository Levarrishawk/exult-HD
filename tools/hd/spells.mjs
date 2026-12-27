// SPDX-License-Identifier: GPL-2.0-or-later
// The first archive contains 8x8 opaque symbols. Particle origins in
// SPRITES.VGA are independent of those tiles, even for matching numbers.
import {light,mix} from './portraits.mjs';
import {relief} from './relief.mjs';
import {britannia,lettering} from './world-map.mjs';

export const spellTiles=[3,6,9,11,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82];
export const overlaySprites=new Map([[0,28],[2,3],[10,1],[11,3],[22,1]]);
const {abs,min,max,hypot,cos,sin,exp,floor}=Math;
const bell=(x,w)=>exp(-((x/w)**2));
const sat=t=>min(1,max(0,t));
const color=(p,i)=>p.readUIntBE(3*i,3);

export function spellTile(src,id,palette,fallback){
    const symbol=id<68,green=id>=81;
    // On tile 68 the high slot is painted as an opaque brown in game.
    // Do not carry the raw archive's transform slot into the flat sheet.
    const bg=symbol?0x080a12:id===68?0x653c10:color(palette,src.pixels[7]);
    const letter=lettering(src,k=>k===(green?66:id===80?78:80));
    function draw(x,y){
        const r=hypot(x-3.5,y-3.5),edge=min(x,y,8-x,8-y);
        const field=light(bg,9-2.22*y-15*bell(edge,.4));
        if(id===9){
            const core=mix(0xff3413,0xffe079,bell(r,1.1));
            const spark=hypot(abs(x-3.5)-3,abs(y-3.5)-3);
            if(spark<.51)return mix(0xffed96,0xef150a,spark*2);
            return mix(field,core,.47*bell(r,3)+sat((2.43+.18*sin(8*x+3*y)-r)*2));
        }
        if(id===6){
            const d=abs(x-3.5);
            if(y<1.77&&d<y*.42)return d<.14?0xf5f3d0:0x9d9693;
            if(y>5.36&&d<1.17&&y>5.36+d&&y<7+d)return light(0x946042,30*cos(9*(y-d)));
            return d<.38?light(0xa56f51,40*cos(6*(x-3.34))):field;
        }
        if(id===11){
            const v=min(hypot(x-2.5,max(0,y-3.7)),hypot(x-4.5,max(0,y-5.8)),hypot(x-6.5,max(0,y-3.7)));
            return mix(field,0xaca9c3,.28*bell(v,.8)+.6*bell(v,.24));
        }
        if(id===3){
            const center=y<3.35?3.5-.43*y:y<4.4?2.06+3.27*(y-3.35):5.5-.36*(y-4.4);
            const d=abs(x-center)/(y>=3.35&&y<4.4?3:1);
            return mix(mix(field,0x1422ed,1.32*bell(d,.99)),0xc0eaff,bell(d,.25));
        }
        // The original R's diagonal steps down one column at a time.
        const t=sat(((x-3.5)*2+(y-3.5)*3)/13);
        const d=id===79&&y>=3.5&&x>3?
            min(hypot(x-2.5,max(y-6.5,0)),hypot(max(0,x-5.5),y-3.5),
                hypot(x-3.5-2*t,y-3.5-3*t)):
            letter(x,y);
        const body=green?0x006420:0x0c1f95;
        const glyph=light(mix(body,green?0x6cf656:0x365cff,.54*bell(d,.22)),12-4*y);
        return mix(mix(field,0xe5c280,.79*bell(d-.46,.119)),glyph,sat((.46-d)*9));
    }
    return (i,j)=>{
        let r=0,g=0,b=0;
        for(const x of [.25,.75])for(const y of [.25,.75]){
            const c=draw((i+x)/4,(j+y)/4);
            r+=c>>16;g+=c>>8&255;b+=c&255;
        }
        return fallback(r>>2,g>>2,b>>2);
    };
}

// Sampled opacity keeps the detail behind the original transform spans.
// Each 2x2 sample group resolves to one screen pixel.
const cover=(i,j,opacity,c)=>{
    const rank=(i&1)+2*((i^j)&1);
    return rank+.5<opacity*4?c:-1;
};

function cloud(src){
    const mask=relief(src,Buffer.alloc(768));
    return (i,j)=>{
        const s=mask(i,j);
        if(!s)return -1;
        const x=i/8,y=j/8;
        const fold=.5+.25*sin(.075*x+.091*y)+.25*cos(.145*x-.125*y);
        return cover(i,j,(.236+.069*fold)*(1-s.edge),light(0x070913,12*(1-fold)));
    };
}

function lens(i,j){
    const x=(i+.5)/8-160.5,y=(j+.5)/8-100.5,d=hypot(x,y);
    // The light centre and narrow rim are palette transforms in Classic.
    // Leave the opening unpainted so scenery and movement remain visible.
    if(d<16.18)return cover(i,j,.25,0xffbed9);
    if(d<17.54)return cover(i,j,.5,0xffe5ec);
    if(d<97.5)return -1;
    if(d<113.1)return cover(i,j,.25,0x09091a);
    const ramp=sat((183-d)/65),bead=bell(d-116,1.05);
    const c=light(mix(0x050509,0x74727a,ramp),8*bead-7*bell(d-118,1.17)
        +1.65*sin(.61*d+.03*y)-.052*(x+y));
    return cover(i,j,.25+.75*sat((d-113.1)/5.1),c);
}

function weather(src,n,palette){
    const {w,h,pixels}=src;
    const sample=relief(src,palette);
    return (i,j,k)=>{
        const x=(i+.5)/8,y=(j+.5)/8;
        if(n<3){
            const u=abs(x-3.5),v=abs(y-3.5),r=hypot(u,v);
            const arm=min(u,v),diagonal=abs(u-v);
            const edge=max(u,v);
            const axis=bell(arm,.14+.52*bell(edge,1.72));
            const rays=bell(diagonal,.28+.21*bell(edge,2));
            const flame=n===0?0xff3109:n===1?0x16e839:0x1644ff;
            const t=max(axis,n===1?0:rays*(n===0?1:.9),bell(r,1.49));
            if(t<.126||r>(n===0?4.67:3.52))return -1;
            const c=mix(light(flame,56*t-19*r),0xfff6c5,bell(r,.95)*1.24);
            if(k===236&&t>.48)return {slot:236,color:color(palette,236)};
            return c;
        }
        if(n>=7&&n<=12){
            const s=sample(i,j);
            if(!s)return -1;
            const glint=bell(x-.42*w,.26*w)*bell(y-.31*h,.31*h);
            return light(s.color,.29*s.slope+27*glint-34*s.edge);
        }
        // Several cel origins are offset to make a single flake drift.
        // Do not centre the artwork in its transparent 5x5 storage box.
        if(k===255)return -1;
        const u=x%1-.5,v=y%1-.5;
        const d=n<=6?hypot((u+.57*v)*1.53,v*.76):hypot(u,v);
        if(d>.533)return -1;
        return light(color(palette,k),31-72*d-19*(u+v));
    };
}

function splash(src,palette){
    const sample=relief(src,palette);
    return (i,j)=>{
        const s=sample(i,j);
        if(!s)return -1;
        const c=mix(0x550617,0xeb2530,((s.color>>16)-125)/115);
        return light(c,.31*s.slope-33*s.edge+14*bell(s.slope-35,16));
    };
}

export function overlayArt(src,id,n,palette){
    if(id===0)return weather(src,n,palette);
    if(id===2)return cloud(src);
    if(id===10)return lens;
    if(id===11)return splash(src,palette);
    if(id===22)return britannia(src,palette);
    throw Error('Unknown overlay '+id);
}
