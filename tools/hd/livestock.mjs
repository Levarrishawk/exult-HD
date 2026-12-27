// SPDX-License-Identifier: GPL-2.0-or-later
import {light,mix} from './portraits.mjs';
import {surface,clamp,bell,oval,noise,nap,eye,finish,grain,fract} from './husbandry.mjs';
const {min,max,abs,floor,hypot,sin,cos,atan2}=Math;

// Poll and muzzle measured independently of the horn tips.
const cattle={
    0:[11,9,14,3],1:[11,9,14,3],2:[11,9,14,3],3:[20,10,26.5,14],
    7:[14,8,20,3],8:[14,11,22,11],9:[21,10,27,14],
    13:[10,11,3,11],16:[10,39,13,45],17:[10,40,13,47],
    18:[10,39,13,45],19:[10,45,19,47],23:[11,45,20,47],
    24:[11,45,20,47],25:[10,47,17,52],29:[31,48,40,48]
};
function cow(source,n) {
    const [ax,ay,mx,my]=cattle[({14:0,15:3,30:16,31:19})[n]??n];
    const angle=atan2(my-ay,mx-ax),len=hypot(mx-ax,my-ay);
    const sample=surface(source,c=>{
        if(!c || c===46 || c===191 || c>=217) return 2;
        if(c>=16 && c<=23) return 3;
        if(c===15 || c>=118 && c<=133) return 4;
        if(c>=148 && c<=161) return 5;
        return 1;
    },c=>c===15?117:c<15?126:c);
    return (i,j)=>{
        const s=sample(i,j);
        if(!s) return -1;
        const x=(i+0.5)/8-ax,y=(j+0.5)/8-ay;
        const u=x*cos(angle)+y*sin(angle),v=y*cos(angle)-x*sin(angle);
        const fore=hypot(x,y)<12,tuft=nap(x+0.9*sin(0.4*y),y);
        let c;
        if(s.mat===2) c=0x271815;
        else if(s.mat===3) c=mix(0xab5946,0xf5c2ab,clamp((24-s.shade)/7));
        else if(s.mat===4) {
            const white=clamp((132-s.shade)/13);
            c=mix(fore?0x645147:0x61575a,fore?0xffedc9:0xfff6e9,white);
            if(fore && u<1) c=light(c,18*bell((s.boundary-0.52)/0.28)-7*s.slope);
        } else if(s.mat===5) c=light(0x47342b,9*tuft/5);
        else c=mix(0x45251a,0xd29a75,clamp((116-s.shade)/9.5));
        if(fore) {
            const a=u-len;
            c=mix(c,light(0xe3a586,tuft-5*v),clamp(1.3*oval(a,v,1.86,3)));
            const d=hypot(a*1.33,(abs(v)-1.13)*1.73);
            c=light(c,23*bell((d-1.05)/0.33));
            c=mix(c,0x492721,clamp((1-d)*4));
            const side=n===13 || n===29 || my<ay?1:-1;
            c=eye(c,u-1.63,side*v-1.67,0.96,0xaa6635);
        }
        return finish(light(c,0.95*tuft-12*s.slope+7*bell((x-6)/4)),s);
    };
}

// Staggered, differently sized curls form the fleece. Distances are
// measured relative to the back so the pattern travels with the body.
function fleece(x,y) {
    const a=x*0.57,b=y*0.61;
    let d=4,rx=0,ry=0;
    for(let j=floor(b)-1;j<=floor(b)+1;j++)for(let i=floor(a)-1;i<=floor(a)+1;i++) {
        const u=a-i-0.09-0.82*grain(i,j),v=b-j-0.09-0.82*grain(j,-i);
        const r=u*u+v*v;
        if(r<d) {d=r;rx=u;ry=v;}
    }
    const arc=hypot(rx,ry)+0.044*sin(atan2(ry,rx)*3);
    return 13*bell((arc-0.27)/0.14)-16*bell((arc-0.53)/0.16)-17*ry-9*rx;
}
const flock={
    0:[5,4.8,5.1,1.4],1:[5,4.8,5.1,1.4],2:[5,4.8,5.1,1.4],
    13:[6,5,2,5],14:[6,4,8,1.5],15:[7.5,3.6,11,3.4],
    16:[4,17,4,20.5],17:[4,15,4,19],18:[4,15,4,19],
    29:[5,13,1.6,13.5],30:[4,20,8,22],31:[7,21,10,23]
};
function sheep(source,n) {
    const [ax,ay,mx,my]=flock[n],angle=atan2(my-ay,mx-ax),len=hypot(mx-ax,my-ay);
    const sample=surface(source,c=>!c || c===72 || c===133 || c>=220?2:1,
        c=>c===15?1:c>=208?clamp((222-c)/20):clamp((116-c)/14));
    return (i,j)=>{
        const s=sample(i,j);
        if(!s) return -1;
        const x=(i+0.5)/8,y=(j+0.5)/8;
        const u=(x-ax)*cos(angle)+(y-ay)*sin(angle),v=(y-ay)*cos(angle)-(x-ax)*sin(angle);
        let c;
        if(s.mat===2) c=0x39261e;
        else {
            c=mix(0x967465,0xfff5e3,s.shade);
            c=light(c,fleece(x-source.w/2,y-source.h/2)+nap(x,y)-10*s.slope);
        }
        if(u>-2 && u<len+2 && abs(v)<3.8) {
            c=mix(c,0xd3ab88,0.51*oval(u,v,3,2));
            if(n>2) c=eye(c,u-0.3,abs(v)-1.29,0.71,0x86522b);
            c=mix(c,0x58392f,clamp(1.4-hypot((u-len)*1.59,v*1.03)));
        }
        return finish(c,s);
    };
}
function chicken(source,n) {
    // The red comb and pale beak are the reference points during flight.
    const marker=source.pixels.indexOf(102);
    const ax=marker%source.w+0.5,ay=floor(marker/source.w)+0.5;
    const sign=n===15 || n===29?1:-1;
    const flying=source.w>18;
    const sample=surface(source,c=>c===0 || c===45?2:c>=141?3:1,c=>c===102?2:c===25?7:c);
    return (i,j)=>{
        const s=sample(i,j);
        if(!s) return -1;
        const x=(i+0.5)/8,y=(j+0.5)/8,dx=(x-ax)*sign,dy=y-ay;
        const u=x-source.w*0.5,v=y-source.h*0.5;
        const span=flying && abs(u)>4;
        const along=span?abs(u):v+0.14*u;
        const across=span?v+0.23*abs(u):u+0.26*v;
        const w=span?1.87:1.49;
        const row=floor(along/2.26);
        const ridge=fract(across/w+0.5*(row%2))-0.5;
        const tip=fract((along+1.9*ridge*ridge)/2.26);
        const value=clamp((14.8-s.shade)/10.7);
        let c=s.mat===2?0x4a2310:s.mat===3?0x8a4c1c:mix(0x69300d,0xefbb46,value);
        const barb=7*sin(17*along+6*abs(ridge));
        c=light(c,barb+noise(u*4,v*4)*9+20*bell(ridge/0.089)
            -17*bell((tip-0.93)/0.1)-11*abs(ridge)-13*s.slope);
        if(!flying) {
            const wing=hypot((u-0.86)/3.85,(v-0.44)/4.05);
            c=light(c,-35*bell((wing-0.96)/0.106)+18*bell((wing-0.78)/0.15));
        }
        const a=dx+(n<10?0.3:1.61),b=dy-(n<10?2.52:-0.31);
        c=mix(c,light(0xe8ac45,nap(a,b)),clamp(1.5-hypot(a,b)*0.48));
        if(dx>-1.05 && abs(dy)<(1.4-dx)*0.51) c=dy<0?0xffca63:0xc37020;
        const comb=min(hypot(a+0.74,b+1.42),hypot(a+0.05,b+1.78),hypot(a-0.63,b+1.45));
        if(comb<0.81 || n>=10 && hypot(a-0.73,b-1.29)<0.64) c=light(0xba311d,35*bell(comb/0.57));
        return finish(n<10?c:eye(c,a,b,0.63),s);
    };
}
export function livestock(source,id,n) {
    if(id===500) return cow(source,n);
    if(id===970) return sheep(source,n);
    return chicken(source,n);
}
