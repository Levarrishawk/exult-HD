// SPDX-License-Identifier: GPL-2.0-or-later
// Small roadside plants and dry brush. Coordinates in the plant and fork
// layouts are original shape pixels, relative to each frame's own bounds.
import {brush} from './materials.mjs';
import {mix,light} from './portraits.mjs';
import {weathered} from './weathering.mjs';
import {stones,stoneBrush} from './mountains.mjs';

const {sin,cos,hypot,min,max,abs,atan2,ceil,floor,PI}=Math;
const clamp=x=>min(1,max(0,x));
const sequence=count=>Array.from({length:count},(_,n)=>n);
export const roadsideFrames=new Map([
    [314,[...sequence(15),17]], [922,sequence(23)], [672,sequence(7)], [673,sequence(9)],
    [331,sequence(13)], [341,sequence(12)], [316,sequence(4)], [342,[0,1,2]], [343,sequence(3)],
    [309,sequence(3)], [315,sequence(5)], [313,sequence(5)], [320,sequence(6)],
    [306,sequence(9)], [670,sequence(6)]
]);

// Sweep a varying cross-section along a quadratic arc. Project onto the
// short pieces so even a narrow stem receives a continuous highlight.
export function arc(image,x,y,mx,my,ex,ey,radius,shade) {
    const {data,w,h}=image;
    const count=max(4,ceil((hypot(mx-x,my-y)+hypot(ex-mx,ey-my))/3));
    let a=x,b=y,prevX=0,prevY=0;
    for(let step=1;step<=count;step++) {
        const t=step/count,s=1-t;
        const u=x*s*s+2*s*t*mx+ex*t*t,v=y*s*s+2*s*t*my+ey*t*t;
        const dx=u-a,dy=v-b,l=hypot(dx,dy);
        if(l<1e-6) continue;
        const r=max(radius(t),radius(t-0.5/count),radius(t-1/count))+0.2;
        const left=max(0,floor((min(a,u)-r)*2)),right=min(w,ceil((max(a,u)+r)*2));
        const top=max(0,floor((min(b,v)-r)*2)),bottom=min(h,ceil((max(b,v)+r)*2));
        for(let j=top;j<bottom;j++) for(let i=left;i<right;i++) {
            const px=(i+0.5)*0.5-a,py=(j+0.5)*0.5-b;
            const projection=(px*dx+py*dy)/(l*l);
            // Only cap the ends of the entire arc. At a bend, fill the
            // wedge between the normals without painting back over the grain.
            if(projection>1 && step<count) continue;
            if(projection<0 && step>1 && px*prevX+py*prevY<0) continue;
            const f=clamp(projection),p=(step-1+f)/count;
            const d=radius(p);
            if(d<=0 || (px-dx*f)**2+(py-dy*f)**2>d*d) continue;
            const q=(py*dx-px*dy)/(l*d);
            data[j*w+i]=shade(p,q,(dy-dx*0.7)/l);
        }
        a=u;b=v;prevX=dx;prevY=dy;
    }
}

export function blade(img,x,y,tx,ty,width,bend,color,petal=false) {
    const l=hypot(tx-x,ty-y),nx=(y-ty)/l,ny=(tx-x)/l;
    if(l<0.5) return;
    const mx=(x+tx)*0.5+nx*bend,my=(y+ty)*0.5+ny*bend;
    const deep=mix(color,0x101b0b,petal?0.22:0.49),lit=mix(color,0xffefb6,petal?0.24:0.26);
    arc(img,x,y,mx,my,tx,ty,t=>width*(0.03+sin(PI*t)**(petal?0.64:0.87)*(petal?0.48+t:1.18-0.35*t)),
        (t,q,sun)=>{
            const vein=abs(q)*width;
            const mid=vein<0.42 && t>0.08 && t<0.89;
            const fold=clamp(0.54+sun*q*0.56+0.24*t);
            const c=mix(deep,color,fold);
            const rib=sin(2.1*l*t-abs(q)*4.5);
            return light(mix(c,lit,mid?0.87:clamp(fold-0.64)*1.88),
                4*rib-21*clamp((abs(q)-0.81)*6)-14*(1-t));
        });
}

// Drooping rosettes, upright tufts and broad fans share a pale midrib.
// Root, spread, number of leaves and tip angle follow each original pose.
const rosettes=[
    [22.9,21,22,14,20],[15.6,14,13.4,10,16],[8.4,7,7.7,6.5,12],
    [14,12,12.5,9,15],[19,15,18,12,15],[15.5,14.6,11.8,9,13],
    [10.2,9.5,10,8.7,11],[8.6,9,8.7,8.2,9],[10.8,10.8,10.5,10.1,10]
];
function herb(img,n,random) {
    const seedhead=n===9 || n===17,flower=n>=10 && n<=14;
    const [u,v,sx,sy,total]=seedhead ? [18,17,14,11,13] : rosettes[flower?5:n];
    const x=u*4,y=v*4;
    const centered=[2,7,8].includes(n);
    const leaves=[];
    for(let j=0;j<total;j++) {
        const f=j/total;
        const angle=centered ? (f+random()*0.045)*2*PI : 2.83+f*2.86+random()*0.22;
        const reach=0.62+random()*0.35;
        const tx=min(img.w/2-1.2,max(1.2,x+4*sx*cos(angle)*reach));
        const ty=min(img.h/2-1.2,max(1.2,y+4*sy*sin(angle)*reach));
        leaves.push({tx,ty});
    }
    leaves.sort((a,b)=>a.ty-b.ty);
    for(const [j,{tx,ty}] of leaves.entries()) {
        const l=hypot(tx-x,ty-y);
        const width=min(l*0.19,2.5+random()*(centered?2.5:3.3));
        const bend=(tx>x?-1:1)*(0.13+random()*0.61)*l;
        const value=clamp(0.16+0.56*random()+0.23*j/total);
        const c=mix(0x405224,seedhead?0xb4bf37:0xc4d18b,value);
        blade(img,x+0.9,y+1.6,tx+0.8,ty+1.6,width+0.9,bend,0x1c2b13);
        blade(img,x,y,tx,ty,width,bend,c);
    }
    // A few fine shoots at ground level soften the cut ends of the fan.
    for(let i=0;i<12;i++) {
        const dx=random()*22-11;
        const dy=-random()*11;
        blade(img,x,y,x+dx,y+dy,0.65+random()*0.46,dx*0.44,light(0x677438,random()*47-24));
    }
    if(!(flower || seedhead || n===5)) return;
    const a=seedhead?21:13,b=seedhead?16:12;
    arc(img,x,y,a+21,b+1,a,b,()=>1.65,(_,q)=>mix(0x36401a,0xb0b866,0.58+q*0.54));
    const petals=seedhead?30:12;
    const hue=seedhead?0xe5daba:flower?[0xfcc62c,0xe9393c,0xf4811d,0xb14bb4,0x4c6ee6][n-10]:0xe2e5bf;
    for(let k=0;k<petals;k++) {
        const t=k*2*PI/petals, r=(0.76+random()*0.24)*(seedhead?14:10);
        blade(img,a,b,a+cos(t)*r,b+sin(t)*r*0.82,seedhead?1.6:2.7,1,light(hue,random()*30-15*sin(t)),true);
    }
    for(let j=0;j<25;j++) {
        const t=random()*2*PI,r=random()*4;
        blade(img,a,b,a+cos(t)*r,b+sin(t)*r,1,0,seedhead?0xf4eee1:0xffbf3d,true);
    }
}

// Woodland flowers, fern fronds and the two broad-leaved plants. The
// blossom coordinates preserve the strong colour cues of the original.
function garden(img,n,random) {
    const w=img.w/2,h=img.h/2;
    const x=w*([0.61,0.55,0.65,0.74,0.74,0.6,0.59,0.69,0.69][n]);
    const y=h*([0.75,0.66,0.76,0.7,0.7,0.65,0.64,0.71,0.72][n]);
    const fern=n===2,large=n===3||n===4;
    const total=fern?7:large?15:12;
    function stem(a,b,c,d,r,arch) {
        arc(img,a,b,(a+c)/2,(b+d)/2-arch,c,d,t=>r*(1.14-t*0.45),
            (t,q,s)=>mix(0x313910,0xa4ac4b,0.42+0.4*s*q+0.14*t));
    }
    for(let j=0;j<total;j++) {
        const angle=2.42+j*4.35/total+(random()-0.5)*0.35;
        const reach=0.58+0.32*random();
        const dx=(cos(angle)>0?w-x:x)*cos(angle)*reach;
        const dy=(sin(angle)>0?h-y:y)*sin(angle)*reach;
        const c=mix(0x40521c,n>=5&&n<=7?0x79b144:0xa8ae35,0.21+random()*0.78);
        const arch=(large||fern?0.31:0.19)*h;
        if(fern) {
            stem(x,y,x+dx,y+dy,1.8,arch);
            for(let k=1;k<13;k++) {
                const t=k/13,ax=x+t*dx,ay=y+t*dy-2*t*(1-t)*arch;
                const dir=atan2(dy-2*(1-2*t)*arch,dx);
                for(const side of [-1,1]) {
                    const reach=18-10*t, theta=dir+side*1.03;
                    blade(img,ax,ay,ax+reach*cos(theta),ay+reach*sin(theta),3.6-t,
                        4*side,light(c,9*side+random()*15));
                }
            }
        } else {
            const bend=(dx<0?1:-1)*min(arch,hypot(dx,dy)*0.61);
            const radius=large ? 9+random()*6 : min(12,0.29*hypot(dx,dy));
            blade(img,x+1,y+1,x+dx+1,y+dy+1,radius+1.1,bend,0x18200b);
            blade(img,x,y,x+dx,y+dy,radius,bend,c);
        }
    }
    const petals=(a,b,r,hue,count)=>{
        stem(x,y,a,b,max(1.3,r*0.16),h*0.13);
        for(let k=0;k<count;k++) {
            const theta=6.28*k/count;
            const l=r*(0.85+0.23*random());
            blade(img,a,b,a+l*cos(theta),b+l*0.88*sin(theta),r*0.38,1.8,
                mix(hue,0xffe3df,0.13-0.11*sin(theta)),true);
        }
        for(let k=0;k<11;k++) {
            const theta=k*0.57,l=r*0.24;
            blade(img,a,b,a+l*cos(theta),b+l*sin(theta),1.6,0,0xffc331,true);
        }
    };
    if(n===0) {
        for(let k=0;k<8;k++) {
            const theta=3.36+0.31*k;
            blade(img,x-9,y-12,x+cos(theta)*70-7,y+sin(theta)*76-7,11,
                15,light(0x9b308c,k*4),true);
        }
        petals(x-34,y-43,18,0xcd53b9,6);
    }
    if(n===1) for(let k=0;k<13;k++) {
        const theta=2.88+k*0.4,r=0.51+0.32*random();
        petals(x+cos(theta)*x*r,y+sin(theta)*(sin(theta)>0?h-y-6:y)*r,8,0xaa499f,6);
    }
    if(n===5 || n===6) {
        const hue=n===5?0xe33551:0x6964e1;
        for(const [a,b,r] of [[0.22,0.38,18],[0.46,0.21,17],[0.72,0.38,13],[0.43,0.52,14]])
            petals(a*w,b*h,r,hue,6);
    }
    if(n===7) {
        stem(x,y,34,32,4,11);
        for(let k=0;k<7;k++) blade(img,71,69,17+k*5,35-k*4,13,
            (k-3)*8,light(0xf3c19a,k*5),true);
    }
    if(n===8) {
        petals(42,42,37,0xb9539f,8);
        petals(w-28,69,23,0xffcd51,7);
    }
}

// Ground variants reuse their fork layout. Remove the baked square of
// earth or grass in the HD layer so the real terrain shows at the foot.
// Each row starts with a root and a tip, followed by side shoots described
// by their attachment along the main stem and their end point.
const forks=[
    [14,11,2,3, .23,16,6, .45,11,1, .54,1,9, .81,8,8],
    null,
    [22,19,1,1, .18,26,16, .32,21,9, .4,15,22, .53,7,16, .56,18,5, .74,3,8, .82,11,2],
    [22,19,1,6, .24,20,7, .36,9,16, .46,12,1, .71,4,2],
    [32,32,2,2, .15,40,26, .2,18,31, .26,35,19, .29,15,27, .43,27,13,
        .54,8,19, .61,28,14, .67,15,6, .75,2,8, .85,10,1],
    [22,19,14,1, .17,29,13, .25,1,14, .42,24,6, .55,5,6, .75,19,1],
    [25,29,2,1, .17,28,26, .29,25,19, .42,7,20, .56,16,6, .63,3,10],
    [20,20,1,1, .2,24,14, .31,8,22, .41,17,7, .54,5,19, .67,2,8, .79,11,3],
    [24,24,1,1, .16,14,19, .28,22,10, .38,8,27, .46,27,14, .56,16,6, .61,5,16, .76,10,5],
    [4,18,23,10, .21,1,13, .39,5,2, .59,2,8, .76,18,3],
    [13,21,8,2, .17,5,8, .3,5,18, .4,20,9, .55,18,4, .74,3,5],
    [16,17,2,1, .12,22,13, .31,11,22, .44,18,7, .58,4,12, .72,10,3],
    [50,49,1,2, .09,57,45, .15,40,55, .22,58,34, .25,21,51,
        .31,49,19, .42,7,43, .45,44,13, .57,38,3, .62,5,23, .74,1,8]
];
const variants=[0,1,2,3,4,5,6,7,8,9,10,11,4,5,6,3,7,3,6,7,4,5,2];
function twigs(img,n) {
    const id=n===-1 ? 12 : variants[n], random=brush(0xa88102+id);
    if(id===1) return herb(img,1,random);
    const [x,y,ex,ey,...tips]=forks[id];
    const pale=[3,6,7,8,10,11].includes(id);
    const low=pale?0x403326:0x251409,high=pale?0xdfd4b9:id===5?0xaf7954:0xa06b2e;
    function grow(a,b,c,d,r,level) {
        const l=hypot(c-a,d-b);
        const bend=(level?0.59:0.25)*(random()-0.5);
        const mx=(a+c)*0.5+(d-b)*bend,my=(b+d)*0.5+(a-c)*bend;
        const phase=random()*6.28;
        const radius=t=>r*(1-t*0.89+0.065*sin(12*t+phase)+0.022*sin(t*l*1.35)
            +0.074*cos(t*l*0.55)*sin(t*3.14))+0.19;
        const point=t=>[a*(1-t)**2+2*t*(1-t)*mx+c*t*t,b*(1-t)**2+2*t*(1-t)*my+d*t*t];
        if(level===1 && l>5) {
            for(let j=0; j<(l>10?3:2); j++) {
                const t=0.28+0.22*j+random()*0.12;
                const [u,v]=point(t);
                const angle=Math.atan2(d-b,c-a)+(j%2?1:-1)*(0.68+0.71*random());
                const reach=min(l*0.51,2.3+random()*4.2);
                grow(u,v,min(img.w/8-0.3,max(0.3,u+cos(angle)*reach)),
                    min(img.h/8-0.3,max(0.3,v+sin(angle)*reach)),r*0.46,2);
            }
        }
        const arcAt=(dx,dy,w,paint)=>arc(img,a*4+dx,b*4+dy,mx*4+dx,my*4+dy,c*4+dx,d*4+dy,
            t=>radius(t)+w,paint);
        arcAt(0.43,0.85,0.39,(t,q)=>level && t<0.11 ? mix(low,high,0.28) : 0x281e11);
        arcAt(0,0,0,(t,q,sun)=>{
            const s=t*l*4;
            const drift=sin(s*0.10+q*5+phase)+0.53*cos(s*0.24-q*8)+0.23*sin(s*0.62+phase);
            const grain=q*r+drift;
            const split=clamp((cos(grain*1.43+phase)-0.52)*2.2)*clamp(0.6+0.57*sin(0.15*s+q*3));
            const glint=sin(grain*1.43+phase)*14+sin(grain*4.2+q*7)*6;
            const gleam=0.61+0.53*sun*q-0.41*q*q+0.12*cos(grain*0.6);
            const wood=mix(low,high,gleam+0.06*drift);
            const color=level===0 ? mix(wood,0x667134,clamp(0.64-6*t+0.25*sin(s*2+q*4))) : wood;
            return light(color,glint+6*sin(1.47*s+q*4)-split*41);
        });
        return point;
    }
    const r=id===12 ? 15.8 : min(6.8,0.16*hypot(x-ex,y-ey)+1.4);
    const stem=grow(x,y,ex,ey,r,0);
    for(const [dx,dy] of (id===12 ? [[-10,4],[6,4],[2,-7],[-4,7]] : [[-4,1],[2,2],[1,-3]])) {
        grow(x,y,min(img.w/8-0.5,x+dx),min(img.h/8-0.5,y+dy),r*0.56,2);
    }
    for(let i=0;i<tips.length;i+=3) {
        const t=tips[i],[a,b]=stem(t);
        grow(a,b,tips[i+1],tips[i+2],r*(0.52-0.27*t),1);
    }
}

export function roadside(source,id,n,seed,palette) {
    if(stones.has(id))return stoneBrush(source,id,n,seed,palette);
    const w=source.w*8,h=source.h*8;
    const image={w,h,data:new Int32Array(w*h).fill(-1)};
    if(id===314) herb(image,n,brush(seed));
    else if(id===922) twigs(image,n);
    else if(id===306 && n===3) twigs(image,-1);
    else if(id===673) garden(image,n,brush(seed));
    else weathered(image,source,id,n,seed,palette);
    return (x,y)=>image.data[y*w+x];
}
