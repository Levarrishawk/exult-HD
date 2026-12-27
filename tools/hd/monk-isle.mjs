// SPDX-License-Identifier: GPL-2.0-or-later
// Monk Isle and the passages reached from the island's northern ruins.
import {architectureBrush} from './architecture.mjs';
import {slopingDrawbridge} from './fawn.mjs';
import {finish} from './monitor-interiors.mjs';
import {relief} from './relief.mjs';
import {light,mix} from './portraits.mjs';
import {bell,clamp,grain,noise} from './husbandry.mjs';

const {abs,cos,sin,min,max,hypot}=Math;
export function monkPeer(id,n) {
    if(id===220&&n===5)return [216,0];
    if(id===161&&(n===13||n===14))return [161,n===13?6:11];
    if(id===738&&(n===6||n===7))return [279,n===6?0:3];
}

// Three sets of eight frames. Register the casting to its moving axis,
// leaving the wooden yoke and the two straps in the source silhouette.
const axes=[[10,5,20,14],[12,9,22,7],[11,15,19,6],[12,9,22,7],
    [10,5,20,14],[10,4,16,18],[8,4,8,21],[10,4,16,18]];
function bronze(src,palette) {
    const read=relief(src,palette);
    const [x0,y0,x1,y1]=axes[src.n%8];
    const len=hypot(x1-x0,y1-y0),a=(x1-x0)/len,b=(y1-y0)/len;
    return (i,j)=>{
        const s=read(i,j);
        if(!s)return -1;
        const x=(i+.5)/8-x0,y=(j+.5)/8-y0;
        const v=x*a+y*b,u=(x*b-y*a)/(4.2+2.6*clamp(v/len)**3);
        const patina=grain(i>>1,j>>1)-.5;
        if(v<.15||abs(u)>1.25) {
            const line=sin(6*y+1.6*sin(x*.74));
            return light(s.color,9*line+10*patina+.57*s.slope-23*s.edge);
        }
        const lip=v-len+.96*u*u;
        const ring=32*bell((lip+.68)/.23)-37*bell((lip+1.15)/.27)
            +26*bell((lip+1.76)/.18)-23*bell((v-2)/.23);
        const glint=56*bell((u+.36)/.17)+23*bell((u-.69)/.1)-24*bell((u-.17)/.33);
        const cast=mix(0x462515,0xf2bc61,clamp((s.lum-32)/184));
        return light(mix(cast,s.color,.43),ring+glint+9*patina+.41*s.slope-44*s.edge);
    };
}

// Resolve the individual crosses of red pigment as berries. All four
// harvest states share the same leaf veins, even when the fruit moves.
function orchard(src,palette) {
    const {pixels,w}=src,read=relief(src,palette),fruit=[];
    for(const [k,c] of pixels.entries())if(c===24&&pixels[k+2*w]===27)
        fruit.push([k%w+.5,Math.floor(k/w)+1.5]);
    return (i,j)=>{
        const s=read(i,j);
        if(!s)return -1;
        const x=(i+.5)/8,y=(j+.5)/8;
        for(const [u,v] of fruit) {
            const dx=x-u,dy=y-v,r=hypot(dx,dy*.95);
            if(r>1.56)continue;
            const shine=bell(hypot(dx+.45,dy+.59)/.28);
            return light(mix(0x5b0b20,0xdc242a,clamp(1.23-r*.41-.29*dy-.22*dx)),
                124*shine-63*bell((r-1.53)/.15));
        }
        const u=x-w*.45,v=y-14;
        const row=hypot(.92*u,v)+1.7*noise(x*.38,y*.32);
        const vein=sin(2.72*row+.6*sin(u*1.61));
        const green=mix(0x202612,0xb7b940,clamp((s.lum-9)/132));
        // Project short pointed leaves along each side of the stem.
        const a=.8*x+.51*y,b=.8*y-.51*x,stem=Math.floor(a/3);
        const dx=a-3*stem-1.5,dy=(b+40+3*grain(stem,0))%4-2;
        const leaf=abs(dx+.25*dy)+.63*abs(dy);
        const ribs=leaf<1.42?17*(dx<-.25*dy?1:-.55)+24*bell((dx+.25*dy)/.18):-17;
        return light(green,.49*s.slope-29*s.edge+8*vein+ribs+28*(noise(.93*x,1.17*y)-.5));
    };
}

// The library lens has three different glass outlines. The moving
// highlight is confined to its blue surface, clear of the metal handle.
const glasses=[[[3,4.5,2.44,3.85],[11,4.5,2.44,3.85]],
    [[4.5,4.5,3.92,3.84],[12,4.5,2.56,3.72]],[[8.7,4.5,8.18,3.83],[15,4.5,2.39,3.65]]];
function lens(src,palette) {
    const read=relief(src,palette);
    return (i,j)=>{
        const s=read(i,j);
        if(!s)return -1;
        const x=(i+.5)/8,y=(j+.5)/8,t=x+.74*y-src.w*.48;
        const base=.48*s.slope-32*s.edge;
        for(const [u,v,w,h] of glasses[src.n]) {
            const a=(x-u)/w,b=(y-v)/h;
            const d=src.n===2&&w>4?max(abs(a),abs(b)):hypot(a,b);
            if(d>1)continue;
            const gleam=bell((a+.53*b+.31)/.105)+.49*bell((a+.53*b+.07)/.048);
            const rim=bell((d-.91)/.046);
            const glass=mix(0x2546ab,0x9ae8ff,clamp(.71-.41*b-.51*d));
            const c=d>.81?mix(0x503221,0xf5d187,clamp(1.08-d-.48*b+rim)):glass;
            return light(mix(c,s.color,.28),93*gleam+base-45*bell((d-.79)/.04));
        }
        const grip=x-y+2-src.n*2.5;
        return light(s.color,base+21*bell((t-5)/.45)+32*bell((grip-1.2)/.46));
    };
}

function manuscript(src,palette) {
    const read=relief(src,palette);
    return (i,j,c)=>{
        if(c>=224&&c<255)return {slot:c,color:palette.readUIntBE(3*c,3)};
        const s=read(i,j);
        if(!s)return -1;
        const x=(i+.5)/8,y=(j+.5)/8;
        const shade=.53*s.slope-36*s.edge+15*(grain(i>>1,j>>1)-.5);
        if(src.id===707) {
            const t=src.n===4?x-y:src.n===5?x+y:x;
            return light(s.color,shade+9*cos(4*t)+7*sin(2*t+.42*y));
        }
        const flat=src.n<5;
        const d=flat?min(x-1.4,8.3-x,y-1.4,8.3-y):min(x-1.4,5.8-x,y-x*.45-1,10-y+x*.45);
        if(abs(d)<.21)return light(0xc69938,shade+30*cos(2.3*(x+y)));
        if(flat&&d>.1) {
            const spine=4.77+.82*sin(1.37*y+.52);
            const mark=abs(x-spine);
            const gilt=hypot(x-5.37,y-2.45)<.51||y>2.4&&y<7.32&&mark<.29;
            const leather=palette.readUIntBE(3*src.pixels[2*src.w+3],3);
            return light(gilt?0xffdf89:leather,shade*.61+11*bell((d-.55)/.21)+7*sin(2.1*x+.8*y));
        }
        if(!flat&&x<4.28&&x>1.6&&y>2&&y<8.6)
            return light(0xe1ba85,shade+14*sin(11*y+.48*x));
        return light(s.color,shade+7*sin(5.1*y));
    };
}

// Frames 0 and 2 have SI-specific registration. Frame 3 shares the
// sloping leaf's pixels. Frame 4 is the iron-faced bridge in the moat.
function drawbridge(src,palette) {
    if(src.n===3)return slopingDrawbridge(src,palette);
    if(src.n!==4)return architectureBrush(src,0,src.hash,870,palette);
    const read=relief(src,palette);
    return (i,j)=>{
        const s=read(i,j);
        if(!s)return -1;
        const x=(i+.5)/8,y=(j+.5)/8;
        const grainLine=x+.21*sin(.18*y+.72*x)+noise(x,.09*y);
        const weather=16*(noise(.48*x,.62*y)-.5)+11*(grain(i>>1,j>>1)-.5);
        const shade=weather+.38*s.slope-40*s.edge;
        if(x<1||x>=32||y<1||y>=63)return light(s.color,shade);
        const pin=hypot(min(abs(x-3.5),abs(x-29.5)),y%4-2.4);
        if(pin<1.07)return light(0x695446,shade+69*bell((pin-.48)/.21)-34*pin);
        if(abs(x-17)<7.5) {
            const d=abs(x-17);
            return light(mix(0x494653,s.color,.32),shade+32*bell((d-6.9)/.24)
                +13*cos(.84*x)+8*sin(5.1*x+.02*y)-33*bell((d-7.4)/.2));
        }
        return light(mix(0x754219,s.color,.58),shade+12*sin(6*grainLine)+7*cos(11*grainLine));
    };
}

function masonry(src,palette) {
    const read=relief(src,palette);
    return (i,j)=>{
        const s=read(i,j);
        if(!s)return -1;
        const x=i/8,y=j/8;
        const marble=sin(1.32*x-.82*y+2.4*noise(x*.24,y*.22));
        const pits=16*(grain(i>>1,j>>1)-.5)+13*(noise(x*.81,y*.75)-.5);
        const vein=9*bell((marble-.16)/.16)-16*bell(marble/.11);
        return light(s.color,.69*s.slope-44*s.edge+pits+vein);
    };
}

// The chapel ankh is almost edge-on. Project the opening separately
// from the crossbar so neither the dark wall nor the stem fills it in.
function ankh(src,palette) {
    const stone=masonry(src,palette);
    const bevel=(d,u)=>light(0xb89d87,49*bell((d-.67)/.26)
        -88*bell(d/.38)-23*u+9*sin(4.6*u));
    return (i,j)=>{
        const x=(i+.5)/8,y=(j+.5)/8,v=y-11.4,u=x-11.1-.96*v;
        const q=hypot((u+.31*v-.77)/4.1,(v+5.57)/5.06);
        const loop=min((1-q)*4.1,(q-.46)*4.1);
        const bar=min(8.25-abs(x-11.1),1.45+.043*(x-11.1)**2-abs(v));
        const post=min(2.15-abs(u),v+2.1,11.4-v);
        const edge=max(loop,bar,post);
        if(edge>-.26) {
            if(edge<0)return 0x291d1b;
            const side=edge===bar?v:edge===post?-u:.67*v+4;
            return light(bevel(edge,side),16*(grain(i>>1,j>>1)-.5));
        }
        if(y<17.3||x<13.8)return -1;
        const base=stone(i,j);
        if(base<0)return base;
        const lip=y-24-clamp((x-27)/5)*5;
        return light(base,38*bell((lip+.5)/.31)-32*bell(lip/.36)
            -39*bell(hypot(x-22,2*(y-22.3))/3.8));
    };
}

export function monkShape(src,palette) {
    const {id,n}=src;
    const solid=sample=>({sample,surface:'solid'});
    if(id===759&&n<24)return solid(bronze(src,palette));
    if(id===998&&n===3)return solid(ankh(src,palette));
    if(id===1021&&n<4)return solid(orchard(src,palette));
    if(id===505&&n<3)return solid(lens(src,palette));
    if(id===705&&n<10||id===707&&n<7)return solid(manuscript(src,palette));
    if(id===870&&[0,2,3,4].includes(n))return solid(drawbridge(src,palette));
    if(id===161&&n>=13&&n<=15)return {sample:finish(src,palette,'fur'),surface:'roof'};
    if(id===306&&n===9)return {sample:finish(src,palette,'wood')};
    if(id===155&&[0,1,4,5,6,8].includes(n)||id===220&&n===5||
        id===369&&[25,27,28].includes(n)||id===370&&[11,13,17,18,19].includes(n)||
        id===418&&n<=7&&n!==3||id===738&&n>=1&&n<=7||
        id===854&&(n===16||n===18)||id===869&&n===15)
        return solid(masonry(src,palette));
    return null;
}
