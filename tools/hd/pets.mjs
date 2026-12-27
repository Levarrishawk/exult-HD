// SPDX-License-Identifier: GPL-2.0-or-later
import {mix,light} from './portraits.mjs';
import {surface,eye,bell,oval,nap,clamp,finish} from './husbandry.mjs';

const {abs,hypot,sin,max}=Math;
const dogs={
    0:[5.4,2.8],1:[4.1,2.8],2:[6,2.8],7:[5.4,3],8:[5.4,3],9:[5.6,3],
    13:[4.4,4.9],16:[5.6,24],17:[5.7,20],18:[4.2,21],
    23:[5.5,23],24:[5.5,23],25:[5,25],29:[13,21]
};
function feline(c,x,y,away) {
    const a=abs(x);
    if(y<-2.15 || y>3.6 || a>3.35) return c;
    // A cream chin, white muzzle and darker tabby forehead. The eye
    // spacing narrows slightly at the far side of the face.
    const pad=oval(a-0.88,y-0.38,1.2,1.05);
    c=mix(c,0xffdb9d,clamp(pad*1.3));
    c=light(c,-37*bell((a-0.53-0.27*(y-1))/0.2)*bell((y-2.5)/1.05));
    if(!away) c=eye(c,a-(x>0?1.16:1.05),y-1.52,0.63,0x96a253);
    else c=light(c,-26*oval(x,y-1.8,0.27,1.07));
    const nose=(a+abs(y)*1.35);
    if(nose<0.66) return y<-0.15?0x773934:0xe68c79;
    if(a<1.82 && y>0 && y<1.14) {
        for(let k=0;k<2;k++) c=light(c,-55*oval(a-1.18,y-0.3-0.4*k,0.16,0.15));
    }
    if(a>1.82 && y>1.9) c=mix(c,0x7e3a23,0.62*oval(a-2.06,y-2.5,0.57,0.83));
    return c;
}
function hound(c,x,y,away) {
    const a=abs(x);
    if(y<-3.3 || y>4.4 || a>4.8) return c;
    // Ears fall out to either side of the skull. Give the muzzle its
    // own highlights so it remains readable on the darker walk frames.
    c=mix(c,0x3a1811,0.96*oval(a-2.85,y-2.6,1.44,2.45));
    c=light(c,32*oval(a-1.4,y-1.85,1,0.5));
    c=mix(c,0xcc8d61,0.91*oval(a-0.56,y+1.22,1.36,1.36));
    if(!away) c=eye(c,a-1.43,y-1.13,0.73,0x9d582c);
    if(hypot(x/1.03,(y+1.44)/0.72)<1)
        return light(0x201513,67*oval(x+0.31,y+1.27,0.41,0.22));
    return light(c,-32*oval(x,y+2.28,0.16,0.49));
}
export function pet(source,id,n,coat) {
    const cat=id===495;
    // The cat has the same pink nose marker in every direction. The
    // hound's tongue disappears as it closes its mouth.
    const marker=source.pixels.indexOf(19);
    const [ax,ay]=cat?[marker%source.w+0.5,Math.floor(marker/source.w)+0.5]:dogs[n];
    const forward=n<16?-1:1;
    const sample=surface(source,c=>{
        if(!c || c===71 || c===72 || c===46) return 2;
        if(cat) return c>=31 && c<46 || c===15 || c===1?3:1;
        return c===24?4:1;
    },c=>cat?(c===1 || c===15?29:c===19?8:c):c===12?181:c);
    return (i,j)=>{
        const x=(i+0.5)/8-ax,y=forward*(ay-(j+0.5)/8);
        const u=n===13?y:n===29?-y:x,v=n===13?x:n===29?-x:y;
        if(cat && v>2.3 && v<5.16) {
            // Short pointed ears at the back of the skull.
            const d=abs(abs(u)-1.68-0.42*(v-2.3))+0.36*(v-2.3);
            if(d<1.08) return d>0.79?0x492619:light(n<13?0xa85420:0xcd7952,12-44*d);
        }
        const s=sample(i,j);
        if(!s) return -1;
        const tuft=nap(u+0.38*sin(0.59*v),v);
        let c;
        if(s.mat===2) c=cat?0x482311:0x301815;
        else if(s.mat===4) c=0xbd4a48;
        else if(cat) {
            const gold=clamp((14-s.shade)/8.5);
            c=s.mat===3?mix(0xe99337,0xffdd9a,clamp((36-s.shade)/6)):
                mix(0x8a441b,0xf4aa42,gold);
            const stripes=bell((sin(1.46*v+sin(u*0.74))-0.94)/0.24);
            c=light(c,tuft-22*stripes*clamp((v-3.4)*0.71));
        } else {
            c=mix(0x632b18,0xd88d55,clamp((189-s.shade)/9));
            c=light(c,tuft*1.35+13*bell((u+0.41*v-6.4)/1.3));
        }
        if(v>3.1) {
            const back=cat?3.35:4.55;
            const limb=abs(u-back)-max(0.52,3.16-0.16*abs(v-9));
            c=light(c,-20*bell(limb/0.49)*bell((v-9)/5.1)
                -28*bell((hypot(u-back,v-6.5)-3.15)/0.51)*bell((v-7.7)/2.4));
        }
        if(coat) c=coat(c,u,v,n<13);
        if(cat) c=feline(c,u,v,n<13);
        else c=hound(c,u,v,n<13);
        return finish(c,s);
    };
}
