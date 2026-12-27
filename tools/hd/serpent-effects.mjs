// SPDX-License-Identifier: GPL-2.0-or-later
// Serpent Isle's extra SPRITES.VGA sequences. Work at the authored
// hotspot, including the separate ember travelling southeast in 27.
import {sampleGrid} from './magic.mjs';
import {bell,clamp,noise} from './husbandry.mjs';
import {light,mix} from './portraits.mjs';

const {abs,cos,hypot,min,sin}=Math;
const visible=c=>c!==255;
const order=[0,2,3,1];
// Each output pixel resolves a 2 by 2 set of samples. Leave the parts
// between wisps open to the terrain, even above another spell.
function veil(i,j,opacity,color) {
    return order[(i&1)+2*(j&1)]+.5<4*opacity?color:-1;
}
const ramp=(lo,mid,hi,t)=>t<.5?mix(lo,mid,2*t):mix(mid,hi,2*t-1);
const ink=(palette,slot)=>({slot,color:palette.readUIntBE(3*slot,3)});
const sequence=new Map([[6,10],[26,16],[27,20],[30,17],[31,10],[32,2],[33,3],[34,3],
    [39,3],[40,4],[41,4],[42,4],[43,4],[47,27],[51,15],[54,13],[55,12],[56,16]]);

// The four strikes share most forks. The dash of white along a
// branch must stay in the same position when the script changes hue.
const bolts=[[0x3030b9,0x697fff,0xeaf8ff],[0x941439,0xff4254,0xffefc9],
    [0xd96509,0xffbc25,0xffffdc],[0x076246,0x38e878,0xe2ffda]];
// Spread each branch into a field on the source grid. The weighted
// offsets to surrounding ink point towards the centre of the branch.
// Their length goes to zero along the hot white filament, even on a
// bend where measuring only the horizontal width would fail.
function lightning(src,palette,colors) {
    const {w,h,pixels,left,above,n}=src;
    const pitch=w+2,len=(h+2)*pitch;
    const field=new Float32Array(len),dx=new Float32Array(len),dy=new Float32Array(len);
    const grid=sampleGrid(src,palette,c=>src.id===807?clamp((95-c)/7):
        c===1||c===18||c===59||c===195?1:.24,visible);
    const kernel=[];
    for(let y=-5;y<=5;y++)for(let x=-5;x<=5;x++)
        kernel.push([x,y,Math.exp(-(x*x+y*y)/4.5)/(4.5*Math.PI)]);
    for(let k=0;k<pixels.length;k++){
        if(pixels[k]===255)continue;
        const x=k%w+1,y=Math.floor(k/w)+1;
        for(const [u,v,weight] of kernel){
            const a=x+u,b=y+v;
            if(a<0||a>w+1||b<0||b>h+1)continue;
            const p=b*pitch+a;
            field[p]+=weight;
            dx[p]+=u*weight;
            dy[p]+=v*weight;
        }
    }
    return (i,j)=>{
        const u=(i+.5)/8+.5,v=(j+.5)/8+.5;
        const a=Math.floor(u),b=Math.floor(v),p=b*pitch+a;
        const f=u-a,g=v-b;
        const read=m=>(1-g)*((1-f)*m[p]+f*m[p+1])+g*((1-f)*m[p+pitch]+f*m[p+pitch+1]);
        const glow=read(field);
        if(glow<.067)return -1;
        const s=grid(i,j),x=u-left,y=v-above;
        const flow=noise(.51*x+2*n,.57*y-n)-.5;
        const crackle=noise(1.29*x-.7*y+n,1.19*y)-.5;
        const dist=hypot(read(dx)/glow+.43*flow,read(dy)/glow+.42*crackle);
        const coverage=s?.cover??0;
        const filament=bell(dist/.38)*clamp(1.6*coverage);
        const heat=clamp(.07+.25*coverage+.12*(s?.t??0)+.42*filament+.1*flow);
        const color=ramp(...colors,heat);
        const opacity=clamp(1.23*glow+.51*coverage+.09*crackle);
        return veil(i,j,opacity,mix(color,0xffffff,filament*.95));
    };
}

// 253 is shadow in a trap cloud or blast. Distinguish grey ash from
// orange fire of the same brightness instead of heating the smoke too.
function heat(c,r,g,b) {
    if(c===253)return -.67;
    if(c>=108&&c<178)return -.18-(r+g+b)/1020;
    return .08+.55*r/255+.39*g/255;
}
function cloud(i,j,x,y,s,n) {
    const phase=n*Math.PI/5;
    const a=noise(.17*x+.8*cos(phase),.16*y+.8*sin(phase))-.5;
    const b=noise(.44*x+a,.42*y-.9*a)-.5;
    const swell=.52*a+.29*b;
    const edge=clamp(s.cover*1.28+swell);
    const m=clamp(-s.t-.06+.49*swell);
    const shade=s.slot===253 ? .11:clamp(.21+.55*m+.51*swell+.37*(1-s.cover));
    const color=ramp(0x161923,0x605c63,0xd8cfb9,shade);
    return veil(i,j,edge*(s.slot===253 ? .44:.75),color);
}
function eruption(i,j,x,y,s,n) {
    const spread=1+.075*n;
    const u=x/spread,v=y/spread;
    const drift=noise(.17*u+.18*n,.23*v-.26*n)-.5;
    const roll=noise(.43*u+drift,.58*v-1.4*drift-.18*n)-.5;
    const grit=noise(1.31*x,.97*y)-.5;
    const out=clamp(s.cover*1.35+.32*roll+.15*grit);
    if(s.t<0) {
        const smoke=ramp(0x211e28,0x75666a,0xe0c6a3,-s.t+.25*drift+.35*roll);
        return veil(i,j,(s.slot===253 ? .38:.79)*out,light(smoke,11*grit));
    }
    const t=clamp(s.t+.34*drift+.26*roll+.068*grit+.07*bell((roll-.19)/.09)-.15*(1-s.cover));
    const c=t<.72?ramp(0x290d22,0xa01d0a,0xff6810,t/.72):
        ramp(0xff6810,0xffce3a,0xfffeed,(t-.72)/.28);
    return veil(i,j,out,mix(c,s.color,.13));
}

// Unlike a normal colored sprite, the apparition is made entirely
// of XFORM commands. Reconstruct the face with partial coverage,
// keeping the eyes and mouth separate from the pale green coils.
function apparition(i,j,x,y,s) {
    const slot=s.slot;
    const line=clamp(s.cover*1.47-.15);
    const crest=bell((s.cover-.54)/.21);
    const scale=cos(4.2*x+1.3*sin(2.7*y)+1.57*y);
    const green=slot===247||slot===250;
    const base=slot===247?0x96c972:slot===250?0x427538:slot===251?0xff4c32:
        slot===254?0xffeda3:0x14121a;
    return veil(i,j,line*(green ? .71:slot===253 ? .63:.96),
        light(base,green?28*crest+11*scale:0));
}

function magicRing(i,j,x,y,s,id,n) {
    const red=id===26,ray=id===56;
    const t=clamp(s.cover+.34*s.halo);
    const shine=.72+.28*cos(.47*x+.24*y-.57*n);
    if(red&&s.slot!==251) {
        const c=mix(0xc91837,0xffd4ad,clamp(s.cover*.9+s.t*.32));
        return veil(i,j,2*t,mix(c,0xffffff,.82*bell((s.cover-.96)/.13)));
    }
    if(s.slot===251) {
        const rim=bell((s.cover-.57)/.24);
        const color=ray?mix(0xd92b1c,0xffbd68,.62*shine+.26*rim):
            mix(0xc31a3a,0xff8866,.64*rim+.18*shine);
        return veil(i,j,t*(ray ? .94:.68),color);
    }
    if(s.slot===254) {
        const color=mix(0x768dff,0xf6faff,.73*t+.28*shine);
        return veil(i,j,.68*t,color);
    }
    if(s.slot===249)return veil(i,j,.66*t,0x364cf3);
    const outer=clamp(1.7*t-.2),glint=clamp((t-.5)*1.8)*shine;
    let c=light(s.color,-20+28*outer);
    if(id===47)c=mix(0x2540ba,0xd9faff,t);
    if(id===54)c=mix(0x2e4ac3,0xaffdff,t);
    return veil(i,j,2*t,mix(c,0xfff8dd,glint*.51));
}

function sparks(i,j,s,id) {
    const t=clamp(s.cover+.24*s.halo);
    if(id===32) {
        // The two highest reds are transform commands in this
        // archive. They are regular cycling reds on world shot 397.
        return veil(i,j,t,mix(0x9b1b23,0xffb32b,clamp((238-s.slot)/6)));
    }
    if(id===34)return veil(i,j,1.64*t,ramp(0x164e39,0x46dc32,0xe7ff93,t));
    const core=bell((s.cover-1)/.22);
    const c=mix(ramp(0xcf5716,0xffcc45,0xffffdf,t),s.color,.24);
    return veil(i,j,1.75*t,mix(c,0xffffff,core));
}

// SI uses the sprite painter for rain and fog as well as snow and
// magical sparkles. Basicdrop in effects.cc reverses at each end of
// these ranges. Snow drifts by changing the frame origin, so keep
// the crystal near its source pixel at the corner of the 5x5 box.
export function weatherParticle(id,n) {
    return id===0&&(n>=3&&n<=7||n>=13&&n<=27);
}
function particle(src) {
    const n=src.n;
    return {surface:'solid',sample:(i,j)=>{
        const x=(i+.5)/8,y=(j+.5)/8;
        if(n<=7) {
            // The last frame has extra space to draw out the streak
            // along the engine's (+6,+6) direction of travel.
            const u=x-src.left-.5,v=y-src.above-.5;
            const fall=(u+v)*.707,cross=(u-v)*.707;
            const tail=n===7?3.7:.68;
            if(fall< -tail||fall>.48)return -1;
            const strength=bell(cross/.2)*clamp(1+fall/tail);
            const c=mix(0x6789bd,0xecffff,clamp(.14*(n-3)+.65*strength));
            return veil(i,j,1.45*strength,c);
        }
        if(n<=20) {
            const u=x-.84,v=y-.84,r=hypot(u,v);
            if(r>.84)return -1;
            const spoke=cos(6*Math.atan2(v,u)-n*1.5);
            const ice=bell(r/.45)+.72*bell((spoke-1)/.42)*bell(r/.86);
            const c=mix(0x8db8e2,0xffffff,.3+.61*ice+.18*cos((n-13)*Math.PI/4));
            return veil(i,j,ice,c);
        }
        const u=abs(x-.5),v=abs(y-.5),phase=(27-n)/6;
        const glow=clamp(bell(hypot(u,v)/.31)+bell(min(u,v)/.13)*.69);
        return veil(i,j,(.28+phase)*glow,mix(0x81879b,0xfff8dc,.9*phase+.18*glow));
    }};
}

export function serpentEffect(src,palette) {
    const {id,n,left,above}=src;
    if(weatherParticle(id,n))return particle(src);
    // 35 contains isolated fragments of unrelated animations in
    // the release archive. Do not turn them into extra spell frames.
    if(!sequence.has(id)||n<0||n>=sequence.get(id))return null;
    if(id>=40&&id<=43)return {surface:'lit',sample:lightning(src,palette,bolts[id-40])};
    const blast=id===27||id===30||id===31;
    const grid=sampleGrid(src,palette,blast||id===6?heat:(c,r,g,b)=>(r+2*g+b)/1020,visible);
    const wash=src.pixels.some(c=>c>=238&&c<255);
    return {surface:wash?'spirit':'lit',sample:(i,j,c)=>{
        const s=grid(i,j);
        if(!s)return -1;
        const x=(i+.5)/8-left,y=(j+.5)/8-above;
        if(blast)return eruption(i,j,x,y,s,n);
        if(id===6)return cloud(i,j,x,y,s,n);
        if(id===39)return apparition(i,j,x,y,s);
        if(c>=224&&c<238&&s.cover>.48)return ink(palette,c);
        if(id===32||id===33||id===34||id===51)return sparks(i,j,s,id);
        return magicRing(i,j,x,y,s,id,n);
    }};
}

export function serpentShot(src,palette) {
    const {id,n}=src;
    if(id!==397&&id!==807)return null;
    if(n<0||n>=24||n>(id===397?0:4)&&n<8)return null;
    if(id===807)return {surface:'lit',sample:lightning(src,palette,[0x5d126c,0xcd43ee,0xffddff])};
    const grid=sampleGrid(src,palette,()=>1,visible);
    return {surface:'lit',sample:(i,j,c)=>{
        const s=grid(i,j);
        if(!s)return -1;
        if(c>=232&&c<=239&&s.cover>.47)return ink(palette,c);
        return veil(i,j,1.5*s.cover,ramp(0xab2412,0xff790d,0xffed89,s.cover));
    }};
}
