// SPDX-License-Identifier: GPL-2.0-or-later
// Monitor's movable furnishings, table settings and workshops.
import {architectureBrush} from './architecture.mjs';
import {relief} from './relief.mjs';
import {light,mix} from './portraits.mjs';

const {min,max,abs,cos,sin,exp,hypot,floor,atan2}=Math;
const bell=(x,r)=>exp(-((x/r)**2));
const rim=d=>24*bell(d+1,.82)-33*bell(d,.88);

// Some SI frames have moved within a shape or into another family.
// The builder verifies registration, palette flags and every source pixel.
export function interiorPeer(id,n) {
    if(id===300&&n>=6&&n<=7)return [300,n+2];
    if(id===300&&(n>=8&&n<=11||n>=16&&n<=18))return [388,n-8];
    if(id===863&&n>=16&&n<=18)return [658,n-16];
    if(id===696||id===1011) {
        if(n===3)return [id===696?363:312,0];
        if(n>=17&&n<=20)return [id,n-14];
    }
    if(id===204&&n>=4&&n<=8)return [224,n-4];
    if(id===897&&n===20)return [873,17];
    if(id===519&&n===1)return [729,0];
}

// Render the same cutlery along either table edge. Transpose the
// brush, never the frame registration. Gold has its own handles.
function setting(src,palette) {
    const {n,w,h}=src, flip=w>h, gold=n>=24;
    const kind=gold?(n&1)*2:n%4;
    const frame=kind+(n>=16&&n<24||n>=28?8:0);
    const upright=flip?{...src,w:h,h:w,pixels:src.pixels.map((_,i)=>src.pixels[(i%h)*w+floor(i/h)])}:src;
    const metal=architectureBrush(upright,frame,src.hash,388,palette);
    return (i,j)=>{
        const ink=flip?metal(j,i):metal(i,j);
        if(!gold||ink<0||((ink>>16)&255)-(ink&255)>42)return ink;
        const t=(ink>>8&255)/255;
        return t<.51?mix(0x241806,0xb8730e,1.96*t):mix(0xb8730e,0xffef8f,2*t-1);
    };
}

function platter(src) {
    const {w,h,n}=src, silver=n===9;
    return (i,j)=>{
        const x=(i+.5)*.5-2*w,y=(j+.5)*.5-2*h;
        const radius=hypot(x/(2*w),y/(2*h)),d=(1-radius)*2*w;
        if(d<.5)return -1;
        if(d<1.9)return 0x27191b;
        const angle=atan2(y,x), shine=sin(angle+.86);
        const etch=sin(angle*16+.6*cos(angle*32));
        const enamel=n===7?0x53863f:n===8?0xa32a1e:0xe6bd5e;
        const base=silver?0xafacaf:0xe7ac30;
        const band=n<9&&abs(d-5)<1.1+.51*etch;
        return light(band?enamel:base,rim(d-8)+rim(d-3)-36*shine*bell(d-6,3.5)
            +23*shine*bell(d-11,2.8)+14*sin(.21*(x+y))+42*bell(x+y+8,3));
    };
}

// Retain the ink drawing under the lid, handles, and articulated parts.
// Apply a stable texture in object coordinates, independent of frame time.
export function finish(src,palette,material) {
    const {w,h,id,n}=src, surface=relief(src,palette);
    return (i,j,index)=>{
        if(index>=224&&index<255)return {slot:index,color:palette.readUIntBE(3*index,3)};
        const s=surface(i,j);
        if(!s)return -1;
        const {lum,color,edge,slope}=s;
        const x=(i+.5)*.5,y=(j+.5)*.5;
        const grain=sin(floor(x)*76.157+floor(y)*51.89)*cos(floor(x)*1.37-floor(y)*8.23);
        const shade=.36*slope-32*edge+8*grain;
        if(lum<13)return light(color,shade*.37);
        if(material==='fur') {
            const r=x-2*w, along=y/(4*h);
            const t=r-.34*r*along+1.2*sin(.085*y+.13*x)+.6*sin(y*.33);
            const locks=sin(2.39*t+1.9*sin(.24*t))*cos(.32*y+.41*t);
            const sheen=bell(r,.84*w)*sin(.079*y+.35*cos(.14*x));
            return light(color,shade+15*locks+13*sheen+9*sin(t*3.74+.14*y)-11*bell(r,2.8));
        }
        if(material==='cloth') {
            const fold=x+.19*y+2.3*sin(.048*y+.23*x);
            return light(color,shade+9*cos(fold*.41)+5*cos(x*2.6)*sin(y*2.6));
        }
        if(material==='stone') {
            const u=x+2*sin(.22*y)+2*sin(.16*x+y*.09);
            return light(color,shade+8*grain+6*cos(.34*u+.07*y)+4*cos(u*.97-.28*y));
        }
        if(material==='target') {
            // Keep the three different sets of embedded darts in front.
            const a=(x-30)*1.94,b=y-114,r=hypot(a,b);
            if(r<28&&!(n>0&&index>=118&&index<=133)) {
                const ring=min(abs(r-6),abs(r-15),abs(r-24));
                const ink=ring<1.7?0xffe6bd:0xbd1825;
                return light(ink,rim(ring-1.85)+11*grain+5*sin(x*2)-.43*b);
            }
        }
        if(material==='shield') {
            const green=(color>>8&255)>(color>>16)+8;
            const glint=x+.65*y-1.94*w;
            return light(mix(color,green?0x126032:0x9ca6ae,.27),shade+45*bell(glint,4)
                +14*bell(glint-8,1.7)-15*bell(glint+9,3)+4*cos(y*2.8));
        }
        if(material==='wood'||material==='target'||material==='clock') {
            const u=(id===695&&n>=6||id===416)?y:x, v=x+y-u;
            const grainline=v+2.6*sin(.048*u+.17*v)+sin(.18*u);
            const grain=sin(grainline*1.72)+.62*sin(grainline*2.46+.24*u);
            if(material==='clock'&&index<15)
                return light(mix(color,0xaa651e,.22),shade+29*bell(x-y,6)+9*cos(.7*(x+y)));
            return light(color,shade+7*grain+8*sin(grainline*.54));
        }
        if(material==='metal'||material==='glass') {
            const line=x+.65*y+.11*w*sin(y*.12);
            const sheen=bell(sin(line*.086),.27);
            return light(color,shade+(material==='glass'?42:27)*sheen+7*cos(x*.56));
        }
        return light(color,shade);
    };
}

// Only the reviewed SI variants. In particular 696.21 is a registration
// rectangle, and the later cloak masks are not wearable artwork.
const materials=new Map([
    ['fur',[977, [696,4,5],[1011,4,5]]],
    ['cloth',[[227,0,4],[1011,21,22],569,801]],
    ['stone',[[696,6,6],[1011,6,6],[1018,3,3],1007,1019]],
    ['wood',[[416,1,1],522,800,897,690,286,278,803]],
    ['metal',[285,626,623,693,787,1005,1010]],
    ['glass',[616,914,955,519]],
    ['target',[976]],['shield',[729]],['clock',[695]],
    ['paint',[642,507,224]]
]);

// Older BG packs sampled these surfaces at twice the intended scale,
// leaving only the top-left quarter painted. Always use the fixed brush.
export function repaintFurniture(id,n) {
    return (id===333||id===1002)&&n<3 || id===964&&n<11 ||
        id===847&&n<16&&![0,1,2,6,9,12].includes(n) ||
        id===897&&(n<2||n===16) || (id===696||id===1011)&&n===1;
}

export function interiorShape(src,palette) {
    const {id,n,hash}=src;
    const solid=sample=>({sample,surface:'solid'});
    const paint=(shape=id,frame=n)=>architectureBrush(src,frame,hash,shape,palette);
    if(repaintFurniture(id,n))return solid(paint(id,id===897&&n===16?0:n));
    if(id===300&&n>=8&&n<32)return solid(setting(src,palette));
    if(id===717&&n>=6&&n<=10)return solid(platter(src));
    if(id===717&&n<6||id===377&&n<32||id===434&&n===0||
       (id===522||id===800)&&n<2||id===873&&n<32||
       id===507&&n===1)return solid(paint());
    if(id===819&&n<4)return solid(paint(id,n%2));
    if(id===283&&n<3||id===407&&n<2||id===1018&&n<3) {
        // SI uses warm grey writing pads, a blue inset and a stone
        // serving table. Keep the joinery around the inlaid panels.
        const furniture=paint(id,min(n,1));
        return solid((i,j)=>{
            const c=furniture(i,j);
            if(c<0)return -1;
            const r=c>>16,g=c>>8&255,b=c&255;
            if(id===1018) {
                if(n===1)return light(0x494545,(r-111)*.72);
                if(n===2)return light(0xb28638,r-111+6*cos(i*1.4)*cos(j*1.4));
                return c;
            }
            if(g>r+8&&g>b+6)
                return light(n===2?0x263565:0x796457,(g-78)*.93+5*cos(.18*(i+j)));
            return c;
        });
    }
    for(const [material,variants] of materials) {
        if(variants.some(v=>Array.isArray(v)?v[0]===id&&n>=v[1]&&n<=v[2]:v===id))
            return {sample:finish(src,palette,material),surface:id===224?'ground':'solid',highColors:true};
    }
    return null;
}
