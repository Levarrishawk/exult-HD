// SPDX-License-Identifier: GPL-2.0-or-later
// The approaches, fortifications and public buildings of Monitor.
import {architectureBrush} from './architecture.mjs';
import {fountainCycle} from './fountain.mjs';
import {coastTints} from './coast.mjs';
import {cliffBrush,stoneBrush} from './mountains.mjs';
import {wilderness} from './wilderness.mjs';
import {relief} from './relief.mjs';
import {light,mix} from './portraits.mjs';

const {min,max,abs,sin,cos,hypot,floor,exp}=Math;
const bell=(d,r)=>exp(-((d/r)**2));
const mod=(a,b)=>a-b*floor(a/b);
const sat=t=>min(1,max(0,t));

// Candidates only. The builder still checks the entire frame against
// both installations, including the origin, before copying any image.
export function monitorPeer(id,n) {
    if (id===256 && n<3) return [253,n];
    if (id===777 && n<3) return [687,n];
    if (id===484 && (n===4 || n===5)) return [869,n===4?9:13];
    if (id===290 && n===3) return [290,2];
    if (id===290 && n>=4 && n<=6) return [372,n-4];
    if (id===291 && (n===4 || n===5)) return [322,n-4];
    if (id===368 && n>=2 && n<=27 && n!==6) return [368,n+(n<10?1:2)];
    if (id===369 && (n>=5 && n<=7 || n>=21 && n<=24)) return [369,n+1];
}

function grit(x,y) {
    let z=Math.imul(floor(x),374761393)+Math.imul(floor(y),668265263);
    z=Math.imul(z^(z>>>13),1274126177);
    return ((z^(z>>>16))>>>0)/4294967296-.5;
}

// The gate arch is cut out of a four-tile ashlar wall. Each half has a
// different bounding box. Trace the intrados along the *visible* columns,
// then dress the stones around that curve. Never fill in the passage.
function arch(src,palette) {
    const {id,n,w,h,pixels}=src, vertical=id===213;
    const length=vertical?h:w, depth=vertical?w:h;
    const wall=architectureBrush(src,0,src.hash,vertical?348:253,palette);
    const contour=Array.from({length},(_,a)=>{
        for (let b=depth-1;b>=0;--b)
            if (pixels[vertical?a*w+b:b*w+a]!==255) return b+1;
        return 0;
    });
    const lip=i=>contour[max(0,min(length-1,i))];
    const outline=i=>(lip(i-1)+2*lip(i)+lip(i+1));
    const surface=relief(src,palette);
    return (i,j)=>{
        const s=surface(i,j);
        if (!s) return -1;
        const u=((vertical?j:i)+.5)*.5,v=((vertical?i:j)+.5)*.5;
        const k=floor(u/4-.5), f=u/4-.5-k;
        const edge=outline(k)*(1-f)+outline(k+1)*f;
        const d=edge-v, grain=grit(u,v);
        const c=wall(i,j);
        const base=c<0?s.color:c;
        if (d>13 || v<30) return light(base,-18*s.edge);
        // Taper the mortar joints toward the arch opening.
        const cut=mod(u+(n%2?-1:1)*d*.47,18);
        const mortar=min(cut,18-cut);
        const face=light(vertical?0x736961:0x564e4b,20*grain+6*sin(u*.28)+
            19*bell(d-9,1.4)-32*bell(d-11,1)-30*bell(mortar,.94)+
            17*bell(cut-2,1)-44*bell(d-1,2.5)-32*s.edge);
        return mix(base,face,sat((13-d)*.9)*sat((v-30)*.5));
    };
}

// Rough, tawny blocks with chipped edges, half-open windows and breaches.
// The carved outlines, the cracks across each cap and surviving corners
// come from the SI frame. Carry their slopes down into the stone.
const masonry=new Map([
    [176,[0,1,2,3,4,5,6,7]], [218,[0,1,2,3,4,5,6,7,10]],
    [253,[0,1,2,3,4,5,6,7,8,9,10]], [273,[3,4,7]], [308,[3,4,7]],
    [344,[3,4,5,6,7,8,9,10,13,15,16,17,18]], [348,[3,4,5,6,7,8,9,10,13,14,15,17,18]],
    [353,[0,1]], [362,[3,4,5,6,7,8,11,12,13]], [420,[13]], [425,[9]],
    [385,[2]], [386,[2]], [426,[8]], [427,[8]], [428,[8]], [429,[8]], [430,[8]], [441,[20,21]],
    [463,[0,1,2,3,4,5,6,7,8,9]], [513,[2]], [687,[4,5]], [746,[0,1,2,3]],
    [748,[0,1,2,3,4,5,6,7,8,9]], [765,[0,1,2]], [770,[2]], [774,[0,1,2,3,4,5]],
    [777,[3,5,6,7,8,9,10,11,12,15,16,17]], [852,[5]], [896,[5]], [909,[20]],
    [1016,[12,13,14,15]]
]);
export function carved(src,palette,wall=[176,218,253,273,308,344,348,353,362,748,765,770,774].includes(src.id)) {
    const sample=relief(src,palette);
    return (i,j)=>{
        const s=sample(i,j);
        if (!s) return -1;
        const x=(i+.5)/2,y=(j+.5)/2;
        const a=grit(x,y), b=grit(x/2,y/2);
        const vein=sin(.19*x-.23*y+1.65*sin(.12*y)+.6*b);
        const chisel=cos(1.72*x-.83*y+vein);
        const fleck=max(0,a-.34)*max(0,b+.2)*325;
        let weather=22*a+14*b+5*vein+3*chisel-fleck;
        if (wall) {
            // The bed joints continue around the end returns at the
            // same lift. The head joints step back on alternate courses.
            const u=(src.left+1)*4-x,v=(src.above+1)*4-y,z=min(u,v);
            const drift=.65*vein+.81*b+.48*a;
            if (z>0 && z<80) {
                const row=floor(z/20), t=mod(z+.36*drift,20);
                const q=mod(abs(u-v)+18*(row%2)+drift,39);
                const joint=min(t,20-t,q,39-q);
                weather+=24*bell(t-18,1)-31*bell(joint,.98)+19*bell(q-2,1.14);
                weather+=11*bell(z-6,.91)-29*bell(z-8,1.35)-22*bell(z-77,1.51);
            } else if (z>=80) {
                const line=mod(abs(u-v)+drift,32);
                weather+=19*bell(line-2,1)-31*bell(min(line,32-line),1);
            }
        }
        return light(s.color,weather*sat(s.lum/57)-.39*s.slope-29*s.edge);
    };
}

// Paired knight effigies beside the garden. Work in the original 38 x 35
// plane, reflecting the second facing across the diagonal.
function sentinel(src) {
    const transpose=src.n===1;
    return (i,j)=>{
        const x=((transpose?j:i)+.5)/8,y=((transpose?i:j)+.5)/8;
        let value=-1;
        function dome(cx,cy,w,h,level,tilt=0) {
            const u=(x-cx)/w,v=(y-cy-tilt*(x-cx))/h;
            const d=1-u*u-v*v;
            if (d>=0) value=level+83*Math.sqrt(d)-38*u-22*v-33*bell(d,.09);
        }
        function stroke(ax,ay,bx,by,r,level) {
            const dx=bx-ax,dy=by-ay;
            const t=sat(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy));
            const p=x-ax-t*dx,q=y-ay-t*dy,d=hypot(p,q)/r;
            if (d<=1) value=level-57*d*d-27*(p+q)/r-42*bell(d-1,.11);
        }
        // The cloak drops behind the torso and the two greaves.
        dome(17.8,20,10.7,11.4,5,.18);
        const rho=hypot((x-17.8)/10.7,(y-20-.18*(x-17.8))/11.4);
        if (value>=0) value+=43*bell(rho-.88,.037)+14*sin(x*2.3-y*.71);
        for (let k=0;k<2;++k) {
            const dx=k*6;
            stroke(23+dx,24,29+dx,31,1.78,110);
            stroke(23+dx,24,29+dx,31,1.24,152);
            dome(30+dx,32.3,1.66,2.58,68,.33);
            stroke(28.5+dx,30.4,31+dx,29.9,.43,174);
        }
        dome(23.6,20.9,6.1,6.6,51,-.37);
        for (let k=0;k<3;++k) {
            stroke(17+k*1.3,22.3+k*1.8,26.4+k*1.3,15.7+k*1.8,1.39,144-k*18);
        }
        dome(18.2,14.2,8,6.8,94,-.51);
        stroke(14.2,19.4,22.6,11.7,.79,119);
        stroke(14.4,19.1,22.5,11.6,.35,220);
        // Swept crest, ridged helm and a recessed visor.
        for (let k=0;k<5;++k) {
            const d=k*.92;
            stroke(10+d,1.67+.12*k,12+d,6.6+.31*k,1.21,153-k*11);
            stroke(11+d,1.7+.12*k,16+d,3.82+.62*k,.99,168-k*7);
        }
        dome(19.1,6.6,3.14,1.8,81,.49);
        dome(11.1,10.6,5.19,5.84,114,-.21);
        stroke(10.4,5.1,14.1,8.4,.67,183);
        stroke(6.7,10.1,13.9,11.5,.9,30);
        stroke(6.8,9.52,14.1,10.94,.42,218);
        stroke(8.9,10.53,10.1,14.4,.59,187);
        for (let k=0;k<4;++k) stroke(10.7+k*.86,12.5,11+k*.86,13.6,.21,45);
        // Pauldrons, gauntlets and the blade across the foot of the plinth.
        dome(5.1,12.1,2.05,2.94,82,-.38);
        stroke(5.2,13.2,8.8,18.1,1.27,116);
        dome(9.3,22.9,5.7,7.4,77,.33);
        const ring=hypot((x-9.3)/5.7,(y-22.9-.33*(x-9.3))/7.4);
        if (ring<1) value+=40*bell(ring-.83,.052)-32*bell(ring-.74,.049);
        dome(9.3,22.9,1.91,2.27,103,.33);
        dome(23.7,14.8,4.36,3.28,107,.44);
        stroke(20.2,14.55,26.6,17.7,.62,178);
        stroke(25.9,17.1,28.7,21.3,1.85,123);
        stroke(28.4,21.7,22.4,24,1.66,148);
        if (x<18 && abs(y-24)<min(1.12,x*.39))
            value=(y<24?212:87)+36*bell(y-24,.17)-27*bell(y-23.39,.16);
        stroke(17.2,20.44,17.2,27.1,.72,149);
        stroke(18.2,24,24.8,24,.86,85);
        dome(25,24,1.11,1.17,89);
        for (let k=0;k<4;++k) stroke(19.5+k,23.1,19.7+k,25.2,.68,167-k*9);
        if (value===-1) return -1;
        const streak=sin(.89*x-.64*y+sin(y*.55));
        return light(0x797a7c,value-120+6*streak+14*grit(4*x,4*y)+(transpose?-6:0));
    };
}

// Project the gold-panelled doors into a common local plane. The lock
// changes in each state. The magical seal must still rotate its blue inks.
function door(src,palette) {
    const surface=relief(src,palette);
    return (i,j,c)=>{
        if (c>=224 && c<255) return {slot:c,color:palette.readUIntBE(3*c,3)};
        const s=surface(i,j);
        if (!s) return -1;
        const x=(i+.5)*.5,y=(j+.5)*.5;
        const across=src.id===270 || src.id===432;
        const u=across?x-y:y-x, v=across?y:x;
        const grain=grit(u,v);
        if (u<0 || u>128 || v<21 || s.lum<36)
            return light(s.color,12*grain-.26*s.slope-21*s.edge);
        const t=v-21;
        const edge=min(u,128-u,abs(u-64),t,80-t);
        const e=abs(edge-5);
        const rivet=hypot(mod(u+4,8)-4,mod(t+4,8)-4);
        const shine=sin(.046*u+.023*t)+.47*cos(.26*t);
        const raised=52*bell(edge-6,1.1)-42*bell(edge-8,1.3)-29*bell(edge-2,1);
        const gold=light(0xa7691b,17*shine+raised+14*grain+
            37*bell(e,1.8)*bell(rivet-2,1.1)+5*sin(u*1.2+shine));
        const lock=src.n%4===0?0:bell(u-62,11)*bell(t-40,13);
        return light(mix(gold,s.color,.25+.75*lock),-38*s.edge-.19*s.slope);
    };
}

function cloth(src,palette) {
    const surface=relief(src,palette);
    return (i,j)=>{
        const s=surface(i,j);
        if (!s) return -1;
        const x=(i+.5)/2,y=(j+.5)/2;
        const across=src.id===849 || src.id===868 && src.n===4;
        const u=across?x-y:y-x, v=across?y:x;
        const fold=sin(.2*u+.38*sin(.09*v));
        const thread=4*sin(3*u+.3*v)+4*cos(3*v+fold)+9*grit(x,y);
        if (src.id!==868) {
            // A silver diagonal device repeats down the green hangings.
            // Fold the embroidery with the fabric, then bind the hem.
            const a=mod(u+.86*fold+1,28)-14,b=mod(v+1,26)-13;
            const cord=abs(b-.52*a);
            const knot=abs(abs(a)*.72+abs(b)-4);
            const seam=min(cord+.36*max(0,abs(a)-9),knot);
            const edge=min(u+2,108-u,v,84-v);
            const sheen=18*fold+thread-32*s.edge-.21*s.slope;
            if (edge<.8) return light(0x17251b,sheen);
            if (edge<3.5) return light(0xb49249,sheen+48*bell(edge-1.7,.55));
            const dye=mix(0x0d4223,0x347634,sat(s.lum/141));
            return light(mix(dye,0xe9e8d8,sat((1.65-seam)*2)),sheen-16*bell(seam-1.9,.62));
        }
        const white=sat((s.lum-131)/49);
        const cloth=mix(0x164724,0x53a043,s.lum/151);
        const dye=mix(cloth,0xf3ebcb,white);
        return light(mix(s.color,dye,.6*sat(s.lum/50)),thread+13*fold-20*s.edge-.21*s.slope);
    };
}

// Floor coverings are red and gold whole rugs, or four fitted panels.
// The panels share their weave across the two internal edges.
function rug(src,palette) {
    const sample=relief(src,palette);
    return (i,j)=>{
        const s=sample(i,j);
        if (!s) return -1;
        const u=(i+.5)/2,v=(j+.5)/2;
        const across=((floor(u/4)+floor(v/4))&1)===1;
        const fibre=cos((across?u:v)*Math.PI*.5);
        const rib=sin((across?v:u)*Math.PI);
        const lightness=10*fibre+4*rib+12*grit(u,v)-.17*s.slope;
        return light(s.color,lightness-18*s.edge);
    };
}

// The fountain has three sets of six frames. Keep a fixed stone rim,
// animate the jets in phase with the source, and retain the altered pools.
function pool(src,palette) {
    const n=src.n%6, jets=fountainCycle(src,n,6);
    if (src.n<6) return {sample:jets,tint:true};
    const red=src.n>=12;
    return {surface:'solid',sample:(i,j,c)=>{
        if (c===255) return -1;
        const ink=jets(i>>1,j>>1);
        if (ink>=224 && !red) return {slot:ink,color:palette.readUIntBE(3*ink,3)};
        if (ink>=118 && ink<=133) return palette.readUIntBE(3*ink,3);
        const t=ink>=224?1:sat((87-ink)/14);
        return red?mix(0x720411,0xffbdaf,t):mix(coastTints.get(ink),0x76a334,.37);
    }};
}

export function monitorShape(src,palette) {
    const {id,n,hash}=src;
    const solid=sample=>({surface:'solid',sample});
    const paint=(shape,frame,origin=src)=>solid(architectureBrush(origin,frame,hash,shape,palette));
    // Rock and windblown branches along the perimeter.
    if (id===195 && n===0) return solid(cliffBrush(src,id,n,hash,palette));
    if (id===331 && n===12) return solid(stoneBrush(src,id,n,hash,palette));
    if (id===310 && n===7) return solid(wilderness(src,id,n,hash,palette));
    // BG's quay stones carry a translucency flag absent from the SI
    // paving. Repaint from SI, including its one-pixel offset on the
    // vertical strips. Shape 1014 omits BG's third variant.
    if (id===1014 && n<18) return paint(id,n<2?n:n+1);
    if (id===1016 && n<12) return paint(id,n);
    if (id===369 && n>=8 && n<=20) return paint(id,n+1,{...src,left:src.left-1});
    if (id===362 && n===0) return paint(id,n,{...src,above:src.above+1});
    if (id===852 && (n===1 || n===4) || id===896 && (n===1 || n===6))
        return paint(id,n===6?0:n);
    if (id===212 && (n===16 || n===17) || id===213 && (n===14 || n===15))
        return solid(arch(src,palette));
    // The last stone across the opening is a separate object at lift 4.
    // Only these two caps belong to the arches in the mountain families.
    if (id===931 && n===4 || id===959 && n===3) return solid(carved(src,palette));
    if (masonry.get(id)?.includes(n)) return solid(carved(src,palette));
    if (id===998 && n<2) return solid(sentinel(src));
    if ((id===270 || id===376) && n>=20 && n<24 ||
        (id===432 || id===433) && n>=12 && n<16) return solid(door(src,palette));
    if ((id===270 || id===376) && n>=4 && n<=7)
        return {...paint(id,n),highColors:n===7};
    if ((id===290 || id===291) && n<4) return paint(id,2);
    if ((id===290 || id===291) && n>=6 && n<=7) return paint(id===290?372:322,2);
    if ((id===849 || id===293) && n===10 || id===868 && (n===4 || n===5))
        return solid(cloth(src,palette));
    if (id===188 && n===0 || id===483 && n===1 || id===413 && n<4)
        return {surface:'ground',sample:rug(src,palette)};
    if (id===361 && n<=12 && n!==7) return paint(id,n);
    if (id===338 && (n===4 || n===5)) {
        const iron=carved(src,palette);
        return {surface:'lit',highColors:true,sample:(i,j,c)=>
            c>=224 && c<255 ? {slot:c,color:palette.readUIntBE(3*c,3)} : iron(i,j)};
    }
    if (id===810 && n<6) return paint(id,n);
    if (id===326 && n<18) return pool(src,palette);
    // SI stacks the curb and winch at one map location. Place each part
    // inside its own frame before Exult applies its SI origin and lift.
    if (id===470 && n===0) return paint(id,0,{...src,left:37});
    if (id===470 && n<=7)
        return paint(740,[0,0,1,2,3,8,7,11][n],{...src,left:src.left+3,above:src.above-9});
    return null;
}
