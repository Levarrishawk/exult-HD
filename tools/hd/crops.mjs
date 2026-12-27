// SPDX-License-Identifier: GPL-2.0-or-later
import {mix,light} from './portraits.mjs';
import {grain,noise,clamp} from './husbandry.mjs';
const {min,max,hypot,sin,floor,ceil,PI}=Math;
// Origin of each clump and the tips of its principal stalks, in the
// same projection as the field rows. Empty tip lists are cut stubble.
const clumps=[
    [18,19,2,1,1,11,18,3],[33,34,5,1,1,6,1,24,17,11,31,18,25,24],
    [32,30,2,17,11,4,19,1,26,11,31,17,6,22,13,25,23,28],
    [8,9],[19,19,3,1,2,15,13,5],[15,13,1,7,6,1],[21,13,1,7,8,1,18,1],
    [9,9],[28,25,2,24,3,13,19,1,30,10],[16,12,1,7,5,1],
    [21,19,2,17,8,1,17,5],[9,9],[17,13,1,3,4,1],
    [35,27,1,4,10,1,10,15,29,12],[16,12,1,4,3,1],[8,7],
    [35,28,1,3,2,9,17,11,17,19,25,19],[27,26,1,1,4,9,9,13,17,9,16,22,24,15],
    [26,22,1,4,7,9,11,4,13,16,18,18],[7,7],
    [26,22,1,12,6,6,16,1,23,6,10,20],null,
    [21,21,1,4,2,12,8,1,14,2,19,9],[9,10],
    [32,22,3,1,1,20,18,2,10,24,28,11],
    [26,19,1,13,4,6,11,21,23,1],[36,25,1,22,3,14,14,1,26,8,42,15],[12,9]
];

// Rasterize curved stems and tapering leaves once at the same 8x
// resolution as the rest of the pack. Use no frame-dependent RNG state.
export function crop({w,h},frame) {
    const n=frame===21?10:frame;
    const [rx,ry,...tips]=clumps[n];
    const green=n<7 || n===9 || n>=12 && n<=14 || n===16;
    const W=8*w,H=8*h,out=new Int32Array(W*H).fill(-1);
    function stroke(x,y,X,Y,r,color) {
        const dx=X-x,dy=Y-y,r2=r*r,length=max(0.000001,dx*dx+dy*dy);
        const l=max(0,floor((min(x,X)-r)*8)),t=max(0,floor((min(y,Y)-r)*8));
        const right=min(W,ceil((max(x,X)+r)*8)),bottom=min(H,ceil((max(y,Y)+r)*8));
        for(let j=t;j<bottom;j++)for(let i=l;i<right;i++){
            const u=(i+0.5)/8-x,v=(j+0.5)/8-y;
            const a=clamp((u*dx+v*dy)/length);
            if((u-a*dx)**2+(v-a*dy)**2<=r2) out[j*W+i]=color;
        }
    }
    for(let j=0;j<H;j++)for(let i=0;i<W;i++) {
        const x=(i+0.5)/8-rx,y=(j+0.5)/8-ry;
        const d=hypot(x/3.93,y/2.57),dust=noise(x*2,y*2);
        if(d<0.9+0.54*(dust-0.5))out[j*W+i]=light(0x533218,33*(dust-0.5)-23*(1-d));
    }
    const rim=green?0x243015:0x553311;
    function blade(x,y,mx,my,X,Y,size,c,leaf) {
        for(let layer=0;layer<3;layer++) {
            let px=x,py=y;
            for(let j=1;j<=14;j++){
                const t=j/14,z=1-t;
                const u=z*z*x+2*z*t*mx+t*t*X,v=z*z*y+2*z*t*my+t*t*Y;
                const width=size*(leaf?0.05+0.95*sin(PI*(t-0.04)):1-0.3*t);
                const k=layer===2?0.33*width:0;
                stroke(px-k,py,u-k,v,max(0.085,layer===0?width+0.19:layer===1?width:width*0.28),
                    layer===0?rim:light(c,(layer===2?45:0)+16*t));
                px=u;py=v;
            }
        }
    }
    function head(x,y,X,Y,lit) {
        const l=hypot(X-x,Y-y),u=(X-x)/l,v=(Y-y)/l;
        const tone=mix(0x9b581b,0xe1ab42,lit);
        stroke(x,y,X,Y,0.54,0x653815);
        const pairs=max(3,floor(l/0.78));
        for(let i=0;i<pairs;i++)for(const side of [-1,1]) {
            const t=(i+0.2*side)/pairs,wide=(0.57+0.42*sin(PI*t))*side;
            const a=x+t*(X-x),b=y+t*(Y-y);
            const p=a+u*0.68+v*wide,q=b+v*0.68-u*wide;
            const c=light(tone,side*8+26*grain(i,n+side)+11*t);
            stroke(p,q,p+u*1.19+v*wide*0.43,q+v*1.19-u*wide*0.43,0.087,light(c,26));
            stroke(a,b,p,q,0.44,0x663c12);
            stroke(a,b,p,q,0.317,c);
            stroke(p-u*0.39-0.09,q-v*0.39-0.09,p-0.09,q-0.09,0.117,light(c,52));
        }
    }
    const stubble=!tips.length;
    const stalks=stubble?6:tips.length/2;
    for(let k=0;k<stalks;k++) {
        const rand=t=>grain(k*39+t,n+66);
        const x=rx+rand(1)*3.8-1.9,y=ry+rand(2)*2-1;
        const X=min(w-1.65,max(1.65,stubble?x-6+8*rand(4):tips[2*k]));
        const Y=max(1.65,stubble?y-2-rand(3)*5:tips[2*k+1]);
        const len=hypot(X-x,Y-y),bend=len*(0.4+0.42*rand(7));
        const mx=x+(X-x)*0.36,my=max(3.55,y-bend);
        const l=max(1,hypot(X-mx,Y-my)),reach=min(len*0.43,4.7+2.7*rand(6));
        const a=stubble?X:X-(X-mx)*reach/l,b=stubble?Y:max(2.4,Y-(Y-my)*reach/l);
        const base=green?mix(0x586122,0x8d9f3d,rand(5)):mix(0x95621f,0xe3b743,rand(5));
        blade(x,y,mx,my,a,b,0.39,base,stubble);
        if(stubble)continue;
        for(let j=0;j<3;j++) {
            const t=0.15+0.22*j,z=1-t;
            const u=z*z*x+2*t*z*mx+t*t*a,v=z*z*y+2*t*z*my+t*t*b;
            const side=(j+k)%2?-1:1;
            const length=min(8,len*(0.21+0.23*rand(19+j)));
            blade(u,v,u+0.49*side*length,max(0.9,v-length),
                min(w-0.8,max(0.8,u+side*length)),max(1,v-length*(rand(28+j)-0.35)),
                (0.39+0.41*rand(22+j))*(green?1:0.72),light(base,27*rand(31+j)-16),true);
        }
        head(a,b,X,Y,green?0.87:0.25+0.47*rand(33));
    }
    return (i,j)=>out[j*W+i];
}
