// SPDX-License-Identifier: GPL-2.0-or-later
// Serpent Isle's ice dragon caves and the floes around the two entrances.
import {light,mix} from './portraits.mjs';
import {bell,clamp,grain,noise,surface} from './husbandry.mjs';
import {ramp,scales,slit} from './wyrm-hide.mjs';
import {iceRamp,iceRelief} from './serpent-terrain.mjs';
import {relief} from './relief.mjs';
import {remainsBrush} from './remains.mjs';

const {abs,min,round,sin}=Math;
const frost=[0x102148,0x508dcb,0xe8fdff];
const horn=[0x383650,0xb5b7cf,0xfffaeb];

// The diagonal fills and cutaways interleaved with the ice faces must
// stay flat. Select the detailed wall pieces used in the northern caves.
const walls=new Map([[279,[6]],[390,[15,16,17]],[531,[8,9]],[924,[6,7]],
    [925,[6,7]],[928,[6]],[694,[2,4]]]);
export function repaintIceCaves(id,n) {
    if(n<0)return false;
    if(id===798)return n<32&&(n%16<=6||n%16===13);
    if(id===892)return n===7;
    if(id===234)return n<24;
    if(id===235)return n<=22&&n!==9&&n!==20&&n!==21;
    if(id===331)return n>=13&&n<=15;
    if(id===437)return n>=8&&n<=11;
    if(id===444||id===448||id===466)return n<12&&(id!==466||n!==6);
    return walls.get(id)?.includes(n)??false;
}

// The young have no wings. Their head stays still through the lunge,
// while the legs and curled tail move independently. Use the red eye
// cells for registration, including the two side-on, prone frames.
function hatchling(src) {
    const {w,n,pixels,left,above}=src;
    const front=n>=16,profile=n%16===13;
    const eye=pixels.indexOf(profile||front?24:21,front||profile?0:2*w);
    const ex=eye%w+.5,ey=Math.floor(eye/w)+(front||profile ? .5 : .91);
    const sample=surface(src,c=>c===0||c===71||c===72?2:c===15||c>=118?3:c<31?4:1);
    return (i,j)=>{
        const s=sample(i,j);
        if(!s)return -1;
        const x=(i+.5)/8,y=(j+.5)/8,dx=x-ex,dy=y-ey;
        const u=x-left,v=y-above;
        const t=clamp((86-s.shade)/13);
        let c=0x091632;
        if(s.mat===1) {
            const a=front ? .86*u+.5*v : .94*u-.33*v;
            const b=front ? .86*v-.5*u : .94*v+.33*u;
            const flash=bell((t-.83)/.15);
            c=light(ramp(frost,t),.84*scales(1.47*a,1.47*b)+17*flash);
        } else if(s.mat===3) {
            const h=s.shade<73?1:clamp((164-s.shade)/46);
            c=light(ramp(horn,h),14*sin(x*3.5-y));
        } else if(s.mat===4)c=0xb62f23;
        else c=mix(c,0x284c88,.48*noise(.72*u,.59*v));
        c=light(c,20*s.slope-12*s.boundary);
        if(s.cover>.54) {
            c=slit(c,dx,dy,.87,.68);
            if(front&&!profile) {
                c=slit(c,dx+3.36,dy,.73,.64);
                const nostril=abs(dx+1.52)-.79;
                c=mix(c,0x101934,.86*bell(nostril/.25)*bell((dy-2.3)/.31));
            }
        }
        return mix(c,0x08132b,.83*s.edge);
    };
}

function glacierPalette(palette) {
    const tones=Buffer.from(palette);
    for(let n=0;n<iceRamp.length;n++)tones.writeUIntBE(iceRamp[n],(n===0?15:72+n)*3,3);
    return tones;
}

// Follow the diagonal joints in the cavern sprites. Keep the snow
// pads level at the edges of the mountain panels and do not paint
// across a transparent channel or a moving water index.
function glacier(src,palette) {
    const {id,left,above,w,h}=src;
    const shelf=id===234,drift=id===235||id===237,wall=walls.has(id);
    const ice=iceRelief(src,palette);
    // Smooth the continuous snow ramp separately from the live sea.
    const tones=glacierPalette(palette);
    const read=relief(shelf?{...src,pixels:src.pixels.map(p=>p>=224?255:p)}:src,tones);
    return (i,j,slot)=>{
        if(slot>=192)return ice(i,j,slot);
        const s=read(i,j);
        if(!s)return tones.readUIntBE(3*slot,3);
        const c=shelf?mix(s.color,ice(i,j,slot),clamp((189-s.lum)/66)):s.color;
        const x=(i+.5)/8,y=(j+.5)/8;
        const u=x-left-(y-above),v=x-left+y-above;
        const rim=clamp(min(x,y,w-x,h-y)/2);
        const depth=clamp((240-s.lum)/154);
        const frost=noise(.29*u,.16*v),grit=grain(i,j)-.5;
        const wind=sin(1.35*u+.23*v+4*frost+noise(.73*u,.42*v));
        if(drift) {
            const curl=bell((wind-.65)/.29)-.86*bell((wind-.94)/.17);
            return light(mix(c,0xc3e6ff,.13*depth),rim*(13*curl+14*grit+12*(frost-.5))+.34*s.slope);
        }
        const layer=wall?u:v+.34*u;
        const fault=noise(.094*u,.081*v);
        const split=layer+10*fault+1.32*frost+.24*noise(.95*u,1.2*v);
        const d=split-15*round(split/15);
        const crack=bell((d+.38)/.21)-1.15*bell(d/.26);
        const glint=(.22+.78*noise(.47*u,.26*v))*bell((d+.57)/.15);
        const fracture=clamp(2.7*noise(.14*v,.09*u)-.76)*(shelf?clamp(2-2.1*depth):1);
        const facet=clamp(.5+.32*d)-.5;
        const cold=wall ? .39 : shelf ? .27 : .16;
        const base=mix(c,0x317fa6,cold*depth*(.45+.55*frost));
        const bevel=wall?38:25;
        return light(base,rim*(((bevel*crack+41*glint)*fracture+17*facet)*(.25+.75*depth)
            +17*(frost-.5)+9*grit+4*wind)+.34*s.slope);
    };
}

function boulder(src,palette) {
    const tones=glacierPalette(palette);
    const read=relief(src,tones);
    return (i,j,slot)=>{
        if(slot===255)return -1;
        const s=read(i,j);
        if(!s)return tones.readUIntBE(slot*3,3);
        const x=i/8,y=j/8;
        const d=x-y*.43+noise(x*.67,y*.5)*1.65-src.w*.32;
        const vein=bell((d+.42)/.29)-bell(d/.3);
        const snow=clamp(((s.color&255)-(s.color>>16))/44);
        return light(mix(s.color,0xb6e8ff,.39*snow),
            .7*s.slope-22*s.edge+29*vein+18*(noise(x*2,y*2)-.5));
    };
}

// Stacked mountain panels have no exposed base along their rectangular
// joins. Only standalone cave walls and doors should cast contact shadows.
const mountain=new Set([168,236,237,295,316,436,437,444,448,466,477,504]);
export function iceFieldShape(src,palette) {
    const {id}=src;
    const paint=mountain.has(id)?glacier:iceRelief;
    return {sample:paint(src,palette),surface:mountain.has(id)||id===234||id===235?'ground':'solid'};
}

export function iceCaveShape(src,palette) {
    const {id,n}=src;
    if(!repaintIceCaves(id,n))return null;
    if(id===798)return {sample:hatchling(src),actor:true};
    if(id===892)return {sample:remainsBrush(src,id,n,palette,noise),surface:'spirit'};
    if(id===331)return {sample:boulder(src,palette),surface:'solid'};
    return {sample:glacier(src,palette),surface:walls.has(id)?'solid':'ground'};
}
