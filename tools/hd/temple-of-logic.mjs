// SPDX-License-Identifier: GPL-2.0-or-later
// The glacial approach and the Temple of Logic.
import {bell,clamp,grain,noise} from './husbandry.mjs';
import {light,mix} from './portraits.mjs';
import {relief} from './relief.mjs';
import {remainsBrush} from './remains.mjs';

const {abs,cos,hypot,min,max,sin,round}=Math;

// The four broken jail sections meet four tiles apart. Registration
// extends beyond the image in both directions, with a one-cell overlap
// on the west side. Model the break once in the common floor plane.
function breach(src,palette,frame) {
    const parts=Array.from({length:4},(_,n)=>{
        const f=frame(562,n);
        return {f,x:(n&1?0:32)-f.left,y:n<2?32-f.above:-f.above};
    });
    const left=min(...parts.map(p=>p.x)),top=min(...parts.map(p=>p.y));
    const w=max(...parts.map(p=>p.x+p.f.w))-left;
    const h=max(...parts.map(p=>p.y+p.f.h))-top;
    const pixels=Buffer.alloc(w*h,255);
    for(const {f,x,y} of parts)for(const [p,c] of f.pixels.entries())
        if(c!==255)pixels[(y-top+Math.floor(p/f.w))*w+x-left+p%f.w]=c;
    const model=relief({w,h,pixels},palette);
    const part=parts[src.n],dx=8*(part.x-left),dy=8*(part.y-top);
    return (i,j,c)=>{
        if(c===255)return -1;
        i+=dx;j+=dy;
        const s=model(i,j);
        if(!s)return palette.readUIntBE(3*c,3);
        const x=(i+.5)/8,y=(j+.5)/8;
        const rho=hypot(x-24,y-34);
        const dust=noise(x*.58,y*.58)-.5;
        const strata=sin(.81*rho+1.2*dust+.43*sin(.64*x));
        const rust=clamp(((s.color>>16)-(s.color&255)-4)/38);
        const ash=mix(0x181423,0xa6adbf,clamp(s.lum/152));
        const brick=mix(0x351a1c,0xc56839,clamp(s.lum/104));
        const base=mix(s.color,mix(ash,brick,rust),.48);
        const chip=13*bell((strata-.19)/.31)-19*bell((strata+.31)/.25);
        const pits=grain(i,j)-.5;
        return light(base,clamp(s.lum/52)*(chip+17*dust+14*pits)
            +.73*s.slope-36*s.edge-10*bell((rho-18)/5));
    };
}

// The colour is carried by the inlay itself. The two animated pads
// keep their original palette indices, including the scattered sparks.
function platform(src,palette) {
    const model=relief(src,palette);
    const ink={0:0x59c5fa,1:0xffc742,2:0x8f9aaa,5:0xe8efff,6:0xda263b}[src.n];
    return (i,j,c)=>{
        if(c===255)return -1;
        if(c>=224)return {slot:c,color:palette.readUIntBE(3*c,3)};
        const s=model(i,j);
        if(!s)return palette.readUIntBE(3*c,3);
        const x=(i+.5)/8-15.5,y=(j+.5)/8-15.5;
        const u=abs(x),v=abs(y),d=max(u,v,(u+v)*.7071);
        const chamfer=(d,r)=>34*bell((d-r+.27)/.21)-35*bell((d-r)/.24);
        const edge=chamfer(d,13.48)+chamfer(d,12.45);
        const groove=min(u,v);
        const spoke=max(u,v);
        const path=min(groove,abs(spoke-7.8+groove)*.707);
        const cut=spoke<10.75&&groove<4?chamfer(path,.86):0;
        const ring=chamfer(d,3.04)+chamfer(d,2.04);
        const reflection=bell((u-v)/.62)*bell((d-6.7)/3.75);
        const rock=mix(s.color,0x515371,.19);
        const enamel=mix(rock,ink,clamp(.4*reflection+.8*bell(d/1.43)));
        return light(enamel,ring+edge+cut+11*(grain(i,j)-.5)
            +.48*s.slope-32*s.edge-12*bell((d-14.35)/.23));
    };
}

// Six successive blue poses share a carved face and a moving tail.
function guardian(src,palette) {
    const model=relief(src,palette);
    return (i,j,c)=>{
        if(c===255)return -1;
        const s=model(i,j);
        if(!s)return palette.readUIntBE(3*c,3);
        const x=(i+.5)/8,y=(j+.5)/8;
        if(y>46&&x<25)return light(s.color,.47*s.slope-25*s.edge);
        const base=mix(s.color,mix(0x102577,0xc5edff,clamp(s.lum/174)),.44);
        let etch;
        if(x<24&&y>23) {
            const u=x-16,v=y-30.75+.27*u;
            const eye=hypot(u*.78,v);
            if(eye<1.44) {
                const iris=mix(0x082044,0x48e6ff,clamp(6*(abs(u)-.17)));
                return light(iris,180*bell(hypot(u+.5,v+.53)/.3)
                    +37*bell((eye-1)/.15)-108*bell((eye-1.4)/.18));
            }
            const brow=v+.24*u-.1*u*u+1.56;
            const lip=y-36-.06*x+.48*sin(.34*x);
            const snout=hypot(x-4.15,y-32.7);
            etch=43*bell((brow+.55)/.34)-49*bell(brow/.29)
                +41*bell((lip+.48)/.32)-66*bell(lip/.26)
                +32*bell((snout-.91)/.25)-55*bell(snout/.63);
        } else {
            const u=x+.24*y+1.4*cos(y*.28),v=y-.26*x+1.2*sin(x*.18);
            const row=round(v/2.4);
            const arc=v-row*2.4+.8*cos(1.44*u+Math.PI*row);
            etch=23*bell((arc+.34)/.2)-30*bell(arc/.2);
        }
        return light(base,etch+.56*s.slope-38*s.edge+6*sin(.85*x+.26*y));
    };
}

// A second relief pass models only the gold. This keeps each different
// letter legible even at the edge of the dark tablet.
function rune(src,palette) {
    const model=relief(src,palette);
    const gilt=relief({...src,pixels:src.pixels.map(c=>c>0&&c<15?15:0)},palette);
    return (i,j,c)=>{
        if(c===255)return -1;
        const s=model(i,j);
        if(!s)return palette.readUIntBE(3*c,3);
        const x=(i+.5)/8-7,y=(j+.5)/8-8;
        if(src.n===2) {
            const r=hypot(x+3.5,y+4);
            return light(mix(s.color,0x1b5eda,.37),.39*s.slope-54*s.edge
                +92*bell(hypot(x+4.7,y+5.56)/.6)-45*bell((r-3.12)/.32)
                +21*bell((r-2.56)/.27));
        }
        const a=gilt(i,j);
        const d=max(abs(x),abs(y)-1,.707*(abs(x)+abs(y)-1));
        const metal=mix(0xbf680e,0xffef8f,clamp(.39+.002*a.slope+.25*cos(x*.69+y*.87)));
        const stone=mix(0x292533,0x757887,clamp(.33-.04*y+.09*sin(x*3-y)));
        const weight=clamp((a.lum-57)/109);
        const border=38*bell((d-5.88)/.23)-35*bell((d-5.3)/.29);
        return light(mix(stone,metal,weight),border+.16*s.slope-51*s.edge
            -27*bell((a.lum-51)/29)+9*(grain(i,j)-.5));
    };
}

function ice(src,palette) {
    const model=relief(src,palette);
    return (i,j,c)=>{
        if(c===255)return -1;
        const s=model(i,j);
        if(!s)return palette.readUIntBE(3*c,3);
        const x=(i+.5)/8,y=(j+.5)/8;
        const u=x-y,v=x+y;
        const fleck=grain(i,j)-.5;
        const vein=noise(u*.8,v*.12)-.5;
        const blue=mix(0x10449c,0xdef8ff,clamp(s.lum/203));
        const ice=mix(s.color,blue,.45);
        const facet=abs(u+4.8+.82*vein);
        const frost=sin(.97*u+.31*y+vein);
        return light(ice,44*bell((facet-.55)/.49)-18*bell((facet-1.32)/.32)
            +23*bell((frost-.87)/.14)+17*vein+9*fleck+.56*s.slope-38*s.edge);
    };
}

// Ethicality, Discipline and Logic share the same stonework. The
// empty basin has no stream and starts 14 pixels closer to its rim.
export function templeCarving(src,palette) {
    const model=relief(src,palette);
    return (i,j,c)=>{
        if(c===255)return -1;
        const s=model(i,j);
        if(!s)return palette.readUIntBE(3*c,3);
        const x=(i+.5)/8,y=(j+.5)/8;
        const grainLine=sin(x*.67-y*.87+1.8*noise(x*.35,y*.35));
        let base=mix(s.color,0x91859a,.18);
        let v=12*bell((grainLine-.33)/.18)+9*(grain(i,j)-.5);
        if(src.id===714) {
            // The stream enters from the left and meets the trough.
            if(src.n!==6&&x<26&&y<19) {
                const flow=y-.65*x-1.24;
                if(x<15||abs(flow)<2)
                    return light(mix(s.color,0x95daff,.68),32*cos(2.52*x)+27*bell(flow/.32));
            }
            if(src.n===2&&x>19&&x<32&&y>15&&y<58) {
                const edge=min(x-19,32-x,58-y);
                const ripple=hypot((x-25)*1.42,y-16);
                base=mix(base,0x326c97,.49*clamp(edge));
                v+=24*cos(ripple*2.14)*bell(ripple/17)+8*sin(y*1.96+.5*x);
            } else if(src.n===0&&x>18&&x<32&&y>12&&y<60) {
                const edge=clamp(min(x-18,32-x,y-12,60-y));
                const ripple=hypot((x-24)*1.72,y-16);
                base=mix(base,0x3079a0,.48*edge);
                v+=edge*(24*cos(2.3*ripple)*bell(ripple/20)+8*sin(1.8*y+.4*x));
            } else if(src.n===3&&x>18&&x<33&&y>15&&y<60&&c>=115&&c<=133) {
                base=mix(base,0x3273a4,.52);
                v+=24*cos(hypot(1.65*(x-25),y-16)*2.35)+6*sin(4*x);
            }
        } else if(src.id===746) {
            v+=18*bell((x-y)/.39)-17*bell((x-y-.58)/.29);
        } else {
            const cut=y+.52*x+.28*sin(x*1.2);
            const scale=cut-2.1*round(cut/2.1);
            if(x<src.w*.73)v+=18*bell((scale+.38)/.23)-22*bell(scale/.2);
        }
        return light(base,v+.65*s.slope-41*s.edge);
    };
}

export function logicShape(src,palette,frame) {
    const {id,n}=src;
    const solid=sample=>({surface:'solid',sample});
    if(id===562&&n>=0&&n<4)return solid(breach(src,palette,frame));
    if(id===400&&n===6)return {surface:'spirit',sample:remainsBrush(src,id,n,palette,noise)};
    if(id===233&&[0,1,2,5,6].includes(n))
        return {surface:'solid',highColors:n===1,sample:platform(src,palette)};
    if(id===305&&n>=6&&n<=11)return solid(guardian(src,palette));
    if(id===330&&[2,21,23,24,25].includes(n))return solid(rune(src,palette));
    if(id===755&&n===12)return solid(ice(src,palette));
    if(id===714&&n===3||id===746&&n===0||id===412&&n===1||id===854&&n===18)
        return solid(templeCarving(src,palette));
    return null;
}
