// SPDX-License-Identifier: GPL-2.0-or-later
// Black Gate trade signs. Draw in the plane of the shop front and
// project onto the supersampled sprite before Exult composites it.
import {mix,light} from './portraits.mjs';

const {min,max,abs,sin,cos,hypot,ceil,floor,exp}=Math;
const iron=0x1b191b,edge=0x170f0d,brass=0xc79146,gilt=0xffdf8e;
const clamp=t=>max(0,min(1,t));
const bell=(x,r)=>exp(-((x/r)**2));

// A contour uses pairs of coordinates, with Q and C for curved segments.
// Work on the actual sample lattice. Thin chains and through-holes then
// keep exactly the same coverage in the indexed and full-color versions.
function drawing(source,id,n) {
    const swap=id===361;
    const w=(swap?source.h:source.w)*8,h=(swap?source.w:source.h)*8;
    const pixels=new Int32Array(w*h).fill(-1);
    const scale=n===11?0.69:n===10?0.91:1;
    // Reserve room for the projecting ends of the silhouette. The long
    // drops still meet the bracket at its original angle and height.
    const shift=y=>{
        if(n===12)return 0;
        if(n===11)return y-24;
        if(n===10)return y-22;
        const tilt=n===7?0.28:n===8||n===9?0.16:0;
        return y-tilt*max(0,y-8);
    };
    const dy=n===11?15:n===10?4:0;
    function plot(l,t,r,b,brush) {
        const row=max(0,floor((dy+t*scale)*2)),end=min(h,ceil((dy+b*scale)*2));
        for(let j=row;j<end;j++) {
            const y=(j+0.5)/2;
            const v=(y-dy)/scale, x0=shift(y);
            const a=max(0,floor((x0+l*scale)*2)),z=min(w,ceil((x0+r*scale)*2));
            for(let i=a;i<z;i++) {
                const u=((i+0.5)/2-x0)/scale;
                const c=brush(u,v);
                if(c!==undefined) pixels[j*w+i]=c;
            }
        }
    }
    const ink=(color,x,y,d)=>typeof color==='function'?color(x,y,d):color;
    function path(spec,fill,stroke,width=1) {
        const data=typeof spec==='string'?spec.replace(/([QC])/g,' $1 ').trim().split(/\s+/)
            .map(s=>s==='C'||s==='Q'?s:Number(s)):spec;
        if(data.some(Number.isNaN)) throw Error('Invalid sign contour '+spec);
        const pts=[[data[0],data[1]]];
        for(let i=2;i<data.length;) {
            const [x,y]=pts[pts.length-1];
            const op=data[i++];
            if(op!=='Q' && op!=='C') {pts.push([op,data[i++]]);continue}
            const a=data[i++],b=data[i++],c=data[i++],d=data[i++];
            const e=op==='C'?data[i++]:0,f=op==='C'?data[i++]:0;
            for(let s=1;s<=12;s++){
                const t=s/12,k=1-t;
                pts.push(op==='Q'?[x*k*k+2*a*t*k+c*t*t,y*k*k+2*b*t*k+d*t*t]:
                    [x*k**3+3*a*t*k*k+3*c*t*t*k+e*t**3,y*k**3+3*b*t*k*k+3*d*t*t*k+f*t**3]);
            }
        }
        if(fill!==null) {
            pts.push(pts[0]);
            const ys=pts.map(p=>p[1]);
            const j0=max(0,floor((min(...ys)*scale+dy)*2)),j1=min(h,ceil((max(...ys)*scale+dy)*2));
            for(let j=j0;j<j1;j++) {
                const y=(j+0.5)/2,v=(y-dy)/scale,x0=shift(y);
                const cuts=[];
                for(let k=1;k<pts.length;k++){
                    const [a,b]=pts[k-1],[c,d]=pts[k];
                    if((b>v)!==(d>v))cuts.push(a+(c-a)*(v-b)/(d-b));
                }
                cuts.sort((a,b)=>a-b);
                for(let k=0;k<cuts.length;k+=2){
                    const first=max(0,ceil((x0+cuts[k]*scale)*2-0.5));
                    const end=min(w,ceil((x0+cuts[k+1]*scale)*2-0.5));
                    for(let i=first;i<end;i++)pixels[j*w+i]=ink(fill,((i+0.5)/2-x0)/scale,v);
                }
            }
        }
        if(stroke===undefined) return;
        const radius=width/2;
        for(let k=1;k<pts.length;k++) {
            const [a,b]=pts[k-1],[c,d]=pts[k];
            const vx=c-a,vy=d-b,den=vx*vx+vy*vy;
            if(!den) continue;
            plot(min(a,c)-radius,min(b,d)-radius,max(a,c)+radius,max(b,d)+radius,(x,y)=>{
                const t=clamp(((x-a)*vx+(y-b)*vy)/den);
                if((a+t*vx-x)**2+(b+t*vy-y)**2<=radius**2) return ink(stroke,x,y);
            });
        }
    }
    function oval(x,y,rx,ry,fill,stroke,width=1) {
        plot(x-rx-width,y-ry-width,x+rx+width,y+ry+width,(a,b)=>{
            const d=hypot((a-x)/rx,(b-y)/ry);
            if(stroke!==undefined && abs(d-1)*min(rx,ry)<=width/2) return ink(stroke,a,b,d);
            if(d<=1 && fill!==null) return ink(fill,a,b,d);
        });
    }
    const line=(pts,size,c)=>path(pts,null,c,size);
    const box=(l,t,r,b,c)=>path([l,t,r,t,r,b,l,b],c);
    const stud=(x,y,r=2.5)=>oval(x,y,r,r,(a,b,d)=>light(brass,76-123*d-44*(b-y)/r),edge,1);
    // Light catches the top lip of raised metal and recesses the
    // underside. Keep the original through-holes completely clear.
    const sample=(i,j)=>{
        const x=swap?j:i,y=swap?i:j;
        const k=y*w+x,c=pixels[k];
        if(c===-1)return -1;
        const luma=c=>c===-1?0:((c>>16)+2*(c>>8&255)+(c&255))*0.25;
        const before=y>=3?luma(pixels[k-3*w]):0,after=y+3<h?luma(pixels[k+3*w]):0;
        const l=x>=2?luma(pixels[k-2]):0,r=x+2<w?luma(pixels[k+2]):0;
        const rim=max(-28,min(31,0.21*(after-before)+0.14*(r-l)));
        const grain=sin(1.87*x+1.49*y+3.2*sin(x*0.74-y*0.5))+cos(2.41*x-y*0.38);
        const worn=sin(0.21*x+0.33*y)+cos(0.69*x)*sin(0.93*y);
        const painted=n>=1&&n<=4;
        return light(c,rim+(painted?5:3.5)*grain+(painted?6:4)*worn);
    };
    return {path,line,oval,box,stud,sample};
}

function bracket(p,length) {
    const {line,oval,stud}=p;
    line([1.5,5,1.5,33],6.8,iron);
    line([1,5,1,30],2.3,0x786755);
    const curl='1 28 C7 11 15 8 20 12 C26 17 17 22 16 16';
    line(curl,5,iron);
    line(curl,1.5,0x877360);
    line('2 24 Q13 23 24 5',3.9,iron);
    line([1,4.2,length,4.2],7.2,iron);
    line([1,3,length,3],2.6,0x675f58);
    line([6,2,length-3,2],1,0xa59a82);
    for(const a of [4,length-7]){
        line([a,1.4,a,6.8],4.1,edge);
        line([a,1.7,a,6.3],2.2,brass);
    }
    oval(length,4,3.6,3.6,0x514f4e,iron,1.5);
    stud(length,3.8,2.1);
    stud(1,27,2.1);
}

function hang(p,x,y) {
    p.line([x,5,x,y],3.8,iron);
    p.line([x-0.45,6,x-0.45,y],1.3,0xc4a173);
    for(let b=9;b<y-1;b+=6.4){
        p.oval(x,b,2.1,3.3,null,iron,1.75);
        p.line([x-1.8,b-1,x-1.8,b+1],1.1,brass);
    }
    p.stud(x,5,2);
}

function anvil(p,x,y,w,h,paint) {
    const {path,line}=p;
    const pts=[0,0,1,0,0.94,0.23,0.74,0.27,0.65,0.45,0.66,0.64,0.81,0.87,0.93,0.87,
        0.93,1,0.05,1,0.05,0.87,0.19,0.86,0.33,0.65,0.34,0.47,0.27,0.34,0.11,0.26];
    path(pts.map((a,i)=>i%2?y+a*h:x+a*w),paint?0x352320:(u,v)=>light(0x464448,
        36*bell(v-y-3,2)-17*sin((u-x)*0.2)-26*bell(v-y-h*0.4,3)),edge,2);
    line([x+3,y+1.7,x+w-2,y+1.7],2,paint?0x71482e:0xb4b6b1);
    line([x+w*0.16,y+h-4,x+w*0.84,y+h-4],1.7,paint?0x744832:0x958471);
}

export function hangingSign(source,n,id,hooks) {
    const p=drawing(source,id,n);
    bracket(p,141);
    for(const [x,y] of hooks)hang(p,x,y);
    return p;
}

function stable(p) {
    const {path,line,oval,stud}=p;
    // Preserve the high stepping foreleg and the curve of the tail.
    path('79 44 Q94 29 102 30 C121 28 111 48 121 50 Q110 51 108 42 C103 29 98 41 86 45',
        0x382724,iron,2.1);
    line('94 36 Q107 27 111 40',1.6,0x9c7443);
    path('53 48 Q44 53 35 54 24 62 26 71 36 70 30 66 38 59 54 58 63 50',0x382a24,iron,2);
    path('83 44 Q89 53 78 60 66 73 57 77 66 77 85 63 94 49',0x3c2d26,iron,2);
    const body=(u,v)=>light(0x50352a,20*sin(0.16*u+v*0.08)-0.45*(v-33)
        +22*bell(hypot(u-86,v-41),7.6));
    path('40 21 40 12 45 18 50 14 49 22 C57 23 61 31 64 36 Q71 40 82 35 '
        +'C94 29 100 38 93 48 Q90 55 94 61 84 73 77 76 84 76 99 62 101 59 '
        +'Q95 56 98 45 C103 29 91 26 80 32 Q66 38 61 29 Q54 17 40 21',0x2a201f,iron,2);
    path('41 21 40 13 45 19 49 14 49 21 C62 22 58 38 75 37 C85 37 89 29 96 37 '
        +'C104 46 90 51 94 56 99 61 84 75 77 76 79 72 84 71 92 62 82 54 '
        +'Q75 50 60 54 53 68 42 77 35 77 37 72 43 71 48 63 49 53 '
        +'C42 49 47 39 41 33 34 37 27 43 21 42 21 38 29 31 34 24',body,iron,2.5);
    // Strands at the crest, arched neck, shoulder, flank and hock.
    line('49 21 Q58 21 61 32 Q65 36 69 36',4,0x211718);
    line('49 23 Q55 23 60 34',1.35,0xb08350);
    stud(57,34,1.85);
    stud(91,35,1.85);
    line('42 33 Q50 29 47 43',1.6,0xc78a51);
    line('57 39 Q51 44 54 49',2,0x916645);
    line('66 40 Q76 42 85 36 Q94 31 96 40',1.55,0xc0955c);
    line('91 38 Q85 37 84 45 Q83 50 88 55',1.6,0x956442);
    line([28,33,32,38,43,32,36,24],1.55,brass);
    oval(37,27,2,1.9,iron);
    oval(36.6,26.8,0.89,0.85,gilt);
    stud(41,32,1.7);
    line('32 38 Q40 51 53 38',1.3,0xd7a052);
    for(const [x,y] of [[30,69],[41,75],[62,75],[82,74]])line([x-2,y,x+2,y-1],1.7,brass);
}

function hanging(p,n) {
    const {line,oval,path,stud}=p;
    const steel=(x,y)=>light(0x666465,24*sin(0.105*x)-12*cos(0.41*y));
    if(n===7) return stable(p);
    bracket(p,[76,0,0,0,0,94,141,0,140,107][n]);
    if(n===0) {
        hang(p,54,27);
        hang(p,34,27);
        anvil(p,20,24,55,29,false);
        stud(34,28,1.9);
        stud(54,28,1.9);
    } else if(n===5) {
        hang(p,65,30);
        for(const dir of [-1,1]){
            const cy=29+dir*9;
            oval(40,cy,12,6,null,iron,4.9);
            oval(40,cy,12,6,null,0xba8850,2.3);
            line([51,cy,64,29],5.3,iron);
            path([55,cy,66,27,dir<0?110:128,29-dir*13,75,31-dir*5],steel,edge,1.8);
            line([68,29,dir<0?107:124,29-dir*12],1.8,0xd3d1ba);
        }
        stud(65,29,3.5);
    } else if(n===6) {
        hang(p,54,30);
        hang(p,112,18);
        path('10 30 24 25 108 25 108 35 23 35',0x8c969d,iron,2);
        line([16,30,106,30],2.2,0x41434b);
        line([25,27,105,27],1.4,0xeee6cf);
        line([109,30,135,30],9,iron);
        line([109,29,135,29],5,0x70361e);
        for(let i=115;i<134;i+=5)line([i,27,i-2,32],1.4,brass);
        line('96 47 Q108 46 108 30 Q108 14 121 14',7.6,iron);
        line('96 47 Q108 46 108 30 Q108 14 121 14',4.5,brass);
        stud(108,30,4.2);
        stud(136,30,5);
    } else if(n===8) {
        hang(p,47,24);
        hang(p,124,17);
        path('21 25 48 25 48 46 41 46 41 39 35 39 35 49 24 49 24 35 21 35',steel,iron,2);
        line([20,26,114,26],10,iron);
        line([20,26,114,26],6,steel);
        line([21,24,114,24],1.7,0xb1a993);
        for(const k of [66,77,104]){
            line([k,20,k,32],6,iron);
            line([k,20,k,32],3.3,brass);
        }
        oval(121,26,15,11.5,null,iron,8);
        oval(121,26,15,11.5,null,brass,4.7);
        oval(121,25,15,11.5,null,gilt,1.1);
        stud(29,42,2.5);
    } else if(n===9) {
        hang(p,52,14);
        oval(52,17,7,6.2,null,iron,5.4);
        oval(52,17,7,6.2,null,brass,2.6);
        line([52,23,52,49],9,iron);
        line([51,22,51,49],4,0x717175);
        line([31,28,73,28],7.8,iron);
        line([31,27,73,27],3.9,0x925c35);
        for(const a of [34,69])line([a,25,a,30],2.3,brass);
        path('9 34 26 34 22 38 Q52 58 83 38 79 34 96 34 89 46 86 42 Q52 65 18 42 16 46',
            steel,iron,2.6);
        line('22 39 Q52 59 82 39',1.5,0xaba494);
        stud(52,28,3.4);
    }
}

function plaque(p,n,w,h,timber) {
    const {path,line,oval,box,stud}=p;
    const wood=[0,0x6c442a,0x846145,0x75402b,0x63401b][n];
    box(0,0,w,h,edge);
    box(1.9,1.9,w-1.9,h-1.9,(x,y)=>{
        const d=min(x,y,w-x,h-y);
        const rim=d<7;
        const vertical=rim && min(x,w-x)<min(y,h-y);
        const base=rim?wood:[0,0x672d23,0xb78a53,0x66311d,0x49311e][n];
        const c=vertical?timber(base,y,x,19):timber(base,x,y,floor(y/14),0.71);
        return light(c,23*bell(d-3,1.2)-33*bell(d-6,1.17)-15*bell(y%14,0.82));
    });
    for(const x of [5,w-5])for(const y of [5,h-5])stud(x,y,1.89);
    if(n===1) {
        oval(33,29,8,10,null,edge,5.9);
        oval(33,29,8,10,null,brass,3);
        path('10 18 32 18 34 44 10 44',(x,y)=>light(0x9c561e,29*cos(x*0.94)),edge,2);
        for(const a of [22,40]){
            line([10,a,33,a],4,0x514034);
            line([11,a-1,32,a-1],1.6,0xf3cf87);
        }
        path('9 21 Q5 14 13 14 C13 9 19 9 22 12 C26 6 35 11 34 16 Q40 22 30 22 '
            +'Q29 30 26 26 Q25 20 20 22 Q18 29 15 24 Q14 20 9 21',0xf9e7b3,0x5c341f,1.5);
        line('12 16 Q18 12 22 15 Q27 10 31 15',2,0xfff9df);
    } else if(n===2) {
        anvil(p,13,13,w-26,30,true);
        for(const x of [11,w-11])stud(x,h-11,2.3);
    } else if(n===3) {
        path('10 20 Q12 10 24 13 C36 17 46 25 49 35 Q53 48 43 51 30 52 Q10 46 10 33',
            (x,y)=>light(0xb15b26,20+22*cos(y*0.17+x*0.1)),0x3e1c10,2);
        for(let i=0;i<3;i++){
            const x=14+i*7,y=16+i*4;
            line([x,y+11,'Q',x+3,y-1,x+11,y],3,0x753314);
            line([x+1,y+8,'Q',x+4,y,x+10,y],1.5,0xf4bd72);
        }
        path('27 42 Q26 31 37 32 Q51 33 48 45 Q43 51 29 49',0xeab878,0x8f481c,2.5);
        oval(34,39,1.7,1.3,0xc78448);
        oval(42,43,1.5,1.2,0xc78448);
    } else {
        oval(48,41,6.6,6,null,edge,5);
        oval(48,41,6.6,6,null,brass,2.8);
        path('25 44 25 26 35 25 36 44',0xe9c592,edge,1.8);
        line([28,29,28,42],2.6,0xffedce);
        line([30,27,30,20],2,edge);
        path('30 25 C18 22 25 14 32 9 C30 15 42 19 30 25',0xf39027,0x974325,1.5);
        path('31 24 Q24 23 31 16 Q35 22 31 24',0xffeb94);
        path('11 43 49 43 40 51 20 51',0x925228,edge,2);
        line([13,44,47,44],2.3,gilt);
    }
}

function jewel(p,n) {
    const {path,line,oval,stud}=p;
    if(n===12) {
        // Three glass balls on a common curved iron arm.
        line([17,4,17,19],7,iron);
        line([17,4,17,19],2.5,0x97806a);
        for(const [x,y] of [[20,36],[76,42],[45,74]]) {
            oval(x,y,17.4,18.7,(a,b,d)=>light(mix(0xdf1520,0x400b13,d**1.55),
                24*bell(b-y-7,3)+116*bell(hypot(a-x+6,b-y+6),3.8)),iron,2.5);
            oval(x-5,y-7,2,2.4,0xffddd0);
            line([x-5,y-17,x+5,y-17],4.5,edge);
            line([x-4,y-17,x+4,y-17],2.2,brass);
            const arm=[17,16,'Q',x===45?18:x,9,x,y-17];
            line(arm,5.1,iron);
            line(arm,1.7,0x988775);
        }
        stud(17,16,4.5);
        return;
    }
    if(n===11){
        line([35,-20,35,6],4,iron);
        line([35,-20,35,6],1.8,brass);
    }
    const gold=(x,y)=>light(0xc98b23,23*sin(0.11*y)+44*bell(x-29,3.8)+16*cos(0.26*x));
    const loop='35 53 C5 40 11 7 34 7 C60 7 63 40 35 53';
    line(loop,15,edge);
    line(loop,10,gold);
    line('30 50 C7 33 19 8 35 5 Q50 4 54 21',2.4,gilt);
    path('11 48 Q23 57 28 54 42 54 Q53 55 60 48 60 75 Q49 67 42 68 42 87 Q43 95 58 97 '
        +'58 104 12 104 12 97 Q27 95 28 87 28 68 Q21 67 11 75',gold,edge,2.8);
    line('14 53 Q31 61 56 54',2.6,gilt);
    line([30,65,30,88,24,95],2.5,0xf6c550);
    line([14,99,54,99],2,gilt);
    stud(35,61,5.7);
}

export function shopSign(source,n,id,timber) {
    const p=n===7?hangingSign(source,n,id,[[57,37],[91,38]]):drawing(source,id,n);
    if(n>=1 && n<=4)
        plaque(p,n,abs(source.w-source.h)*4,min(source.w,source.h)*4,timber);
    else if(n>=10) jewel(p,n);
    else hanging(p,n);
    return p.sample;
}
