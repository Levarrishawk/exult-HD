// SPDX-License-Identifier: GPL-2.0-or-later
// The red and blue pennants have two sets of six poses. Each knot gives
// the centre of the cloth, its projected half-width and fold lighting.
import {light,mix} from './portraits.mjs';

const {min,max,abs,ceil,floor,hypot,cos,sin,exp}=Math;
const clamp=t=>min(1,max(0,t));
const bell=(x,w)=>exp(-((x/w)**2));
const poses=[
    [[9,8,4,0],[24,19,7,-12],[55,30,9,-25],[88,18,10,1],[116,18,8,-10],
     [134,31,3,-34],[144,49,5,51],[165,63,7,-10],[188,61,7,-23],[219,51,6,3],
     [244,53,3,-17],[258,70,3,36],[269,74,2,3],[285,69,0.65,-35]],
    [[9,12,4,0],[20,25,6,22],[37,42,6,-15],[58,45,9,-27],[78,31,10,8],
     [100,15,9,4],[120,14,6,-24],[137,30,5,-6],[138,44,7,38],[125,61,7,45],
     [132,70,4,-13],[154,71,7,-17],[182,59,7,6],[207,61,5,-12],[225,74,4,29],
     [249,83,3,-18],[255,93,3,-28],[239,113,0.68,-7]],
    [[9,8,4,1],[19,22,6,35],[33,42,4,-20],[54,53,9,-18],[88,53,10,4],
     [127,44,9,-14],[148,53,5,-10],[151,67,7,36],[125,82,7,39],[125,95,4,-13],
     [151,106,8,-29],[174,101,8,-11],[207,84,7,10],[224,89,4,-14],[233,102,4,46],
     [220,120,4,18],[221,130,2,-29],[236,144,0.72,-19]],
    [[9,8,4,0],[32,22,8,-18],[56,34,4,-31],[70,53,6,37],[90,78,3,-29],
     [113,89,8,-24],[155,79,10,3],[177,85,5,-18],[187,101,6,39],[163,125,6,33],
     [170,138,3,-25],[192,145,5,-15],[212,139,5,14],[232,115,4,5],[249,101,0.65,-17]],
    [[9,8,4,0],[28,20,9,-21],[56,26,7,6],[84,40,5,-17],[103,65,6,35],
     [126,93,4,-32],[151,108,7,-14],[171,111,8,3],[190,108,6,-19],[199,121,4,23],
     [193,141,4,35],[204,150,3,-20],[220,147,3,1],[233,133,0.65,-14]],
    [[9,8,4,-4],[28,19,9,-8],[63,20,10,4],[96,28,9,4],[127,44,5,-25],
     [145,64,4,31],[163,95,6,35],[187,118,4,-14],[203,120,6,-11],[218,114,5,1],
     [230,120,3,-18],[224,136,3,7],[207,143,2,0],[195,141,0.75,-33]]
];

// Green harbor flags have twelve distinct outlines. The first pair
// in each row is the cloth attachment, the last is the free tip.
const harbor=[
    [[9,8],[48,26],[98,12],[128,19],[144,47],[166,58],[219,45],[239,48],[256,71],[285,52]],
    [[9,12],[44,31],[88,10],[124,17],[130,50],[146,69],[203,51],[224,68],[252,75],[269,97]],
    [[9,12],[54,48],[80,39],[111,14],[136,19],[140,43],[126,65],[143,74],[195,57],[216,77],[251,85],[233,113]],
    [[9,8],[25,47],[53,57],[113,32],[139,53],[141,67],[119,78],[143,95],[192,70],[222,79],[231,99],[253,92]],
    [[9,8],[35,41],[77,56],[124,43],[148,58],[140,72],[120,85],[145,104],[210,86],[226,102],[215,123],[230,145]],
    [[9,8],[51,45],[105,64],[152,56],[177,74],[165,87],[140,105],[155,128],[188,131],[221,108],[248,124]],
    [[9,8],[48,31],[101,82],[151,78],[181,95],[162,118],[171,132],[199,137],[233,101],[245,102]],
    [[9,8],[50,27],[87,50],[111,87],[141,101],[174,92],[193,110],[170,132],[191,149],[225,132],[218,115]],
    [[9,8],[47,22],[86,49],[121,90],[159,107],[180,102],[194,119],[186,133],[210,145],[226,126]],
    [[9,8],[56,23],[105,55],[127,83],[160,96],[190,86],[211,106],[195,127],[216,140],[237,129]],
    [[9,8],[56,20],[120,43],[145,68],[159,98],[181,116],[212,110],[224,121],[195,138]],
    [[9,8],[42,22],[75,12],[125,29],[157,58],[177,94],[199,104],[218,93],[243,112],[237,131]]
];

// Sample a Catmull-Rom spline so its centre passes through each fold.
// The second half of the loop has small variations in billow and twist.
function knots(n,green) {
    const points=green?harbor[n].map(([x,y],i,all)=>{
        const t=i/(all.length-1);
        const fold=cos(i*1.45+n*0.52);
        const r=i===0?4:i===all.length-1?0.65:(9+2.4*fold)*(1-0.84*t*t);
        return [x,y,r,13*fold+(i===4?30:-8)];
    }):poses[n%6].map(([x,y,r,c],i,all)=>{
        if(n<6 || !i || i===all.length-1)return [x,y,r,c];
        const f=sin(i*1.43+n);
        return [x+1.4*f,y+2.3*cos(i*1.88+n),r*(1+0.13*f),c+7*f];
    });
    const line=[points[0]];
    for(let i=0;i<points.length-1;i++) {
        const a=points[max(0,i-1)],b=points[i],c=points[i+1],d=points[min(i+2,points.length-1)];
        for(let j=1;j<=10;j++) {
            const t=j/10;
            line.push(b.map((v,k)=>v+0.5*t*(c[k]-a[k]+t*(2*a[k]-5*v+4*c[k]-d[k]
                +t*(3*(v-c[k])+d[k]-a[k])))));
        }
    }
    return line;
}

export function pennant(source,n,noise,id=232) {
    const w=source.w*8,h=source.h*8;
    const out=new Int32Array(w*h).fill(-1);
    const distance=new Float32Array(w*h).fill(Infinity);
    const path=knots(n,id===248);
    const [shadow,sun]=id===222?[0x090d3b,0x3342d9]:id===248?[0x242709,0xa3a326]:[0x420915,0xc51b23];
    const phase=(n%6)*0.72;
    let along=0;
    for(let j=1;j<path.length;j++) {
        const [ax,ay,r0,c0]=path[j-1],[bx,by,r1,c1]=path[j];
        const dx=bx-ax,dy=by-ay,len=hypot(dx,dy);
        const pad=max(r0,r1)+0.5;
        const l=max(0,floor(2*(min(ax,bx)-pad))), r=min(w,ceil(2*(max(ax,bx)+pad)));
        const top=max(0,floor(2*(min(ay,by)-pad))), bottom=min(h,ceil(2*(max(ay,by)+pad)));
        for(let y=top;y<bottom;y++)for(let x=l;x<r;x++) {
            const u=(x+0.5)/2-ax,v=(y+0.5)/2-ay;
            const t=clamp((u*dx+v*dy)/(len*len));
            const s=along+t*len;
            const wave=sin(s*0.052+phase);
            const radius=(r0+t*(r1-r0))*(0.78+0.21*abs(wave)+0.16*bell(s-29,20));
            const idx=y*w+x;
            const d=hypot(u-t*dx,v-t*dy);
            if(d>=radius || d>=distance[idx])continue;
            distance[idx]=d;
            const f=(v*dx-u*dy)/(len*radius);
            const edge=radius-d;
            const fold=c0+t*(c1-c0);
            // A crease turns diagonally across the cloth. Alternate
            // the sunlit face and the underside at the folds.
            const bend=sin(0.052*s+phase+0.44*f+0.13*cos(0.21*s));
            const dye=mix(shadow,sun,0.45+fold/96+0.26*bend);
            const mark=f+0.37*sin(0.061*s+phase);
            const fabric=light(dye,14*bell(mark-0.19,0.21)-10*bell(mark+0.18,0.21)
                +15*bell(bend-0.32,0.22)-17*bell(bend+0.05,0.17)
                +17*(noise(s*1.3,f*8)-0.5)-27*clamp(1.22-edge));
            // A narrow woven selvedge and a brass binding at the staff.
            const trim=bell(edge-1.48,0.43)*clamp((radius-2.2)/3.7);
            out[idx]=mix(fabric,0xd38641,trim*(0.48+0.18*sin(s*2)));
        }
        along+=len;
    }
    return (x,y)=>{
        const dx=(x+0.5)/2-9,dy=(y+0.5)/2-source.above*4+240;
        const d=hypot(dx,dy);
        if(d<6.6)return light(0xa16a31,85*bell(hypot(dx+2,dy+2),2.7)
            -14*(dx+dy)/2-65*clamp((d-4.35)/1.9));
        return out[y*w+x];
    };
}
