// SPDX-License-Identifier: GPL-2.0-or-later
import {light,mix} from './portraits.mjs';
import {surface,noise,clamp,oval,bell} from './husbandry.mjs';
const {hypot,abs,floor,sin,min}=Math;

// The skull breaks away from the neck in slots 11–13. In the last
// pose both directions share the same pile of bones.
const scatter={6:[0,3],12:[12,8],13:[9,17],21:[0,1],28:[11,8],29:[9,17]};

function ivory(s,x,y) {
    const t=clamp((132.4-s.shade)/14.7);
    let c=mix(mix(0x392f30,0xb0a287,t*1.52),0xfff7dc,(t-0.63)*2.62);
    const pitting=18*(noise(x*3.9,y*3.9)-0.51)+13*(noise(x*1.3,y*1.3)-0.5);
    return light(c,pitting-23*s.slope-23*s.boundary);
}

// The near orbit is a little lower and wider. Pitch the jaw away from
// the front of the cranium to match the high diagonal camera.
function skull(c,x,y,front) {
    const crown=hypot((x-4.76)/3.36,(y-3.31)/3.04);
    if(crown<1.13) {
        const seam=x-5.57+0.36*y+0.32*sin(6*y);
        c=light(c,22*oval(x-3.31,y-2.31,1.76,1.28)-23*bell((crown-0.94)/0.18)
            -20*bell(seam/0.13)*bell((y-1.62)/1.3));
    }
    if(!front) return c;
    const u=x-4.09+0.22*(y-5.47),v=y-5.28+0.19*(x-4.1);
    if(abs(u)>3.1 || abs(v)>3.32) return c;
    const face=mix(0x74604d,0xf7e4bd,clamp(0.72-0.15*v-0.1*u));
    c=mix(c,face,clamp(4.8-4*hypot(u/2.47,v/2.68)));
    const r=hypot((u-(u<0?-1.04:1.18))/(u<0?0.79:0.96),v/0.83);
    if(r<1.07) return mix(0x140f13,0x4a3528,clamp(v+0.36)*r);
    c=light(c,44*oval(abs(u)-1.2,v+0.94,0.82,0.29)-43*bell((r-1.11)/0.18));
    if(v>0.42 && v<1.47 && abs(u)<0.47*(v-0.34)) return 0x32211b;
    if(v>1.61 && v<2.65 && abs(u)<1.34) {
        const line=v-2.1+0.13*u*u;
        const gaps=sin(7.27*u);
        c=light(c,29-93*bell(line/0.13)-62*bell(gaps/0.39));
    }
    return c;
}

// The chest stays attached to the shoulder until the first scattered
// pose. Bend the arcs around its center line rather than striping limbs.
function ribs(c,x,y,front) {
    const u=x-0.69*y,v=y+0.17*x;
    const d=hypot(u/4.04,v/2.57);
    if(d>1.17) return c;
    const distance=abs(u);
    const row=v-0.16*distance+0.104*u*u;
    const phase=row-1.24*Math.round(row/1.24);
    const taper=clamp((1.17-d)*3.72);
    let ivoryArc=mix(0x3c3230,0xe1d5b5,bell(phase/0.386));
    ivoryArc=light(ivoryArc,22*bell((phase+0.14)/0.15)-5.8*u);
    const center=front?0.43:0.62;
    const ridge=light(0xd0c4aa,-35*bell((phase-0.46)/0.18)-27*u);
    return mix(c,mix(ivoryArc,ridge,clamp((center-distance)*3.6)),taper);
}

export function skeleton(src,n) {
    const [hx,hy]=scatter[n]??[0,0];
    const sample=surface(src,c=>c?1:4,c=>c===15?116.8:c>=134?119:c);
    return (i,j)=>{
        const s=sample(i,j);
        if(!s) return -1;
        const x=(i+0.5)/8-hx,y=(j+0.5)/8-hy;
        const c=s.mat===4?light(0x19161c,8*s.boundary):ivory(s,x,y);
        if(x<9&&y<=9&&x>0&&y>0) return skull(c,x,y,n>=16&&n!==29);
        if(n%16>10 || s.mat===4) return c;
        if(n<16) return ribs(c,x-10.89,y-9.78,false);
        return ribs(c,x-(n===16||n===26?10.33:9.51),y-10.71,true);
    };
}

// The gold circlet falls separately from the red-robed liche. Follow
// the original gold pixels, even in the last three positions.
function regalia({w,pixels}) {
    let x=w,y=pixels.length;
    for(let k=0;k<pixels.length;k++) if(pixels[k]>0&&pixels[k]<=10) {
        x=min(x,k%w);y=min(y,floor(k/w));
    }
    return [x,y];
}
function crown(s,u,v) {
    const jewel=hypot((u-3.56)/1.33,(v-3.29)/1.62);
    if(jewel<0.97) {
        const c=mix(0x4f0817,0xe12a30,clamp(0.76-0.22*v+0.16*u));
        return light(c,136*oval(u-3.2,v-2.89,0.26,0.28)+41*bell((jewel-0.73)/0.13));
    }
    const band=v+0.47*u;
    let c=mix(0x613210,0xf0af28,clamp(0.86-0.27*s.slope-0.56*s.boundary));
    return light(c,63*bell((band-6.65)/0.23)-53*bell((band-7.34)/0.2)
        +72*oval(u-2.5,v-4.7,0.43,0.47)+15*sin(6*u));
}

const hoodAt={16:0,17:0,18:0,19:0,23:1,24:6,25:1,26:0};
function hood(c,x,y) {
    const u=x-3.71+0.19*(y-5.74),v=y-5.68+0.23*(x-3.71);
    const r=hypot(u/2.65,v/2.79);
    if(r>1.44) return c;
    if(r>0.91) return light(c,34*bell((r-1.14)/0.115)-21*bell((r-0.94)/0.11));
    const ember=oval(abs(u)-0.95,v+0.12+abs(u)*0.22,0.49,0.21);
    c=mix(0x0b090f,0x544556,0.47*bell((v-1.2)/0.73));
    c=light(c,17*oval(u,v-0.61,0.27,0.64)-13*oval(abs(u)-0.89,v,0.69,0.54));
    return mix(c,0xff7953,clamp(1.44*ember));
}

// Aram-Dol's casting poses expose the skull. The raised hand sometimes
// extends above the head, so the top of the frame isn't a stable anchor.
const bareSkull={7:5,8:0,9:5,23:0,24:1,25:0};
export function liche(src,n,id) {
    const red=id===354||id===981;
    const bare=id===981?bareSkull[n]:undefined;
    const [cx,cy]=bare!==undefined?[0,bare]:red?regalia(src):[hoodAt[n]??0,0];
    const sample=surface(src,c=>{
        if(!c) return 4;
        if(red && c<=10) return 5;
        if(c===15 || (c>=118 && c<=(red?133:123))) return 3;
        return 1;
    },c=>c===15?116.8:c===159||c===160||c===162?131:c>=184?28:
        !red && (c<118||c===133)?132:c);
    return (i,j)=>{
        const s=sample(i,j);
        if(!s) return -1;
        const x=(i+0.5)/8-cx,y=(j+0.5)/8-cy;
        const u=0.79*x-0.61*y,v=0.61*x+0.79*y;
        const fold=u+0.6*sin(v*0.31+u*0.23)+0.28*noise(u*0.7,v*0.15);
        const weave=13*(noise(5*u,4*v)-0.5);
        let c;
        if(s.mat===5 || (red && bare===undefined && hypot((x-3.5)/1.13,y-3.5)<1.65))
            c=crown(s,x,y);
        else if(s.mat===4) c=light(0x140d16,8*s.boundary);
        else if(s.mat===3) c=ivory(s,x,y);
        else {
            const t=clamp(red?(29.8-s.shade)/9.4:(132.45-s.shade)/8.94);
            const raised=bell((noise(0.61*fold,v*0.069)-0.69)/0.146);
            c=red?mix(mix(0x380b1b,0x9f1528,t*1.75),0xf05044,(t-0.58)*2.12)
                 :mix(mix(0x18131e,0x43394d,t*1.73),0x8a8390,(t-0.57)*2.12);
            c=light(c,20*raised+weave-17*s.slope-16*s.boundary);
        }
        if(!red && hoodAt[n]!==undefined) c=hood(c,x,y);
        if(bare!==undefined) {
            c=skull(c,x,y,n>=16);
            if(n>=16) {
                const u=x-4.09+0.22*(y-5.47),v=y-5.28+0.19*(x-4.1);
                c=mix(c,0xff5029,oval(abs(u)-1.1,v,0.32,0.23));
            }
        } else if(red && n>=16 && n<27) {
            const a=x-4.09+0.21*(y-7.4),b=y-7.43+0.26*(x-4);
            if(abs(a)<2.54 && b>-1.34 && b<2.41 && b>0.37*a-1.16 && s.mat!==5) {
                const ring=hypot((abs(a)-1.15)/0.79,b/0.65);
                if(ring<1) c=mix(0x240c17,0xe43123,oval(abs(a)-1.14,b,0.27,0.2));
                else if(hypot(a*1.25,b-0.75)<0.39) c=0x351516;
                else if(abs(a)<1.46 && b>1.23 && b<1.88)
                    c=light(c,14-77*bell((b-1.56)/0.12)-46*bell(sin(7*a)/0.38));
            }
        }
        return c;
    };
}
