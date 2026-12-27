// SPDX-License-Identifier: GPL-2.0-or-later
// Plant pots, cut flowers and bud vases. Keep the base at the original
// floor or tabletop contact, with the stems leaning up and to the left.
import {light,mix} from './portraits.mjs';
const {abs,min,max,sin,cos,hypot,atan2,exp,floor,SQRT1_2}=Math;
const clamp=t=>min(1,max(0,t));
const bell=(d,w)=>exp(-d*d/(w*w));
const umber=0x301d16,deep=0x132613;

function pot(a,b,r,h,hash) {
    const depth=hypot(a/r,b/(0.53*r));
    if(depth<1) {
        if(depth>0.917) return umber;
        if(depth>0.754) return light(0xd18b52,41*bell(depth-0.83,0.052)-b*2.1);
        return light(0x392419,25*hash(floor(a*0.56),floor(b*0.56))-8-1.26*b);
    }
    const taper=r*(1-0.33*clamp(b/h)),d=abs(a);
    const foot=b-h-0.31*r*(1-(a/(r*0.67))**2);
    if(b<0 || foot>0 || d>taper) return -1;
    if(foot>-1.55 || d>taper-1.22) return umber;
    const line=b-0.52*r*(1-(a/r)**2);
    const shine=48*bell(a/taper-0.46,0.31)-48*(d/taper)**2;
    return light(0xb86c3c,shine+12*sin(line*0.89)-26*bell(foot+2.7,1.2)
        -45*bell(line-3.2,1.13)+31*bell(line-1.62,1.24)+15*(hash(floor(a),floor(b))-0.5));
}
function vase(x,y,bulb,base) {
    const u=(x-y)*SQRT1_2,v=(x+y)*SQRT1_2;
    const a=bulb?62:73,h=bulb?18:22,t=bulb?19:12;
    const foot=v-a-h*0.84+0.017*u*u;
    const r=max(t*(1-((v-a)/h)**2),bulb?6:4.45)+2.2*bell(v-a+h,1.32);
    if(foot>0 || abs(u)>r || v<a-h-1.62) return -1;
    if(abs(u)>r-1.18 || foot>-1.42) return 0x20152c;
    if(v<a-h+1.36) return light(0xc49950,-u*7);
    const q=u/r;
    return light(base,45*q-49*q*q+97*bell(q-0.53,0.135)+22*bell(q+0.7,0.14)
        +42*bell(foot+3,1.04)+27*bell(v-a+h*0.65,1.9));
}

// Each leaf follows a separate tapering arc with a fine central vein.
// Composite in planting order so nearer leaves overlap the stalks.
function leaf(x,y,ex,ey,w,bow,c) {
    const u=ex-x,v=ey-y,len=hypot(u,v);
    return (i,j)=>{
        const a=i-x,b=j-y;
        const k=(a*u+b*v)/(len*len);
        if(k<0 || k>1) return -1;
        const arch=4*k*(1-k),d=(b*u-a*v)/len-bow*arch;
        const r=0.64+w*arch**0.72*(1.2-0.43*k);
        if(abs(d)>r) return -1;
        if(abs(d)>r-0.86) return deep;
        const side=d<0 ? -11:8;
        return light(c,side+22*k-11*abs(d/r)+32*bell(d,0.46)+4.7*cos(k*39+abs(d)*0.86));
    };
}
function blossom(x,y,r,buds,color,seed) {
    return (i,j)=>{
        const a=i-x,b=(j-y)*1.08,d=hypot(a,b);
        if(d>r+0.55) return -1;
        const t=atan2(b,a)+seed,z=d/r;
        const outer=0.88+0.12*cos(t*buds)+0.046*sin(3*t);
        if(d>outer*r) return -1;
        if(d>outer*r-0.77) return mix(color,umber,0.65);
        if(buds>=7 && z<0.32) return light(0xc97b20,-7*(b+a)+14*cos(3*i)*sin(j*2));
        const petal=cos(t*buds+z*2.8);
        let shade=19*petal+27*z-24*(a+b)/r;
        if(buds<7) {
            const spiral=z-0.48-0.086*cos(3*t+2*z);
            shade+=35*bell(spiral,0.06)-43*bell(spiral+0.14,0.11)
                +19*cos(4*t+6*z)*bell(z-0.24,0.16)-37*bell(z,0.15);
        }
        return light(color,shade);
    };
}

export function arrangement(source,n,f) {
    const layers=[];
    const add=(...args)=>layers.push(leaf(...args));
    const flower=(...args)=>layers.push(blossom(...args));
    const green=0x36702d;
    const [x,y,r,h]=[[65,61,23,24],[40,36,17,13],[54,41,19,17],[39,34,16,13]][n] || [0,0,0,0];
    if(n===0) {
        add(65,62,24,18,1.35,2.8,0x445624);
        add(64,63,48,34,1.15,-3.7,0x597336);
        for(const p of [[46,38,67,39,4,6],[46,38,35,60,4,7],[48,40,57,28,4,4],
            [45,39,51,63,4,-4],[42,39,28,51,4.4,6],[26,21,35,43,4,4],
            [26,21,2,11,4.6,5],[26,21,34,2,4.3,4],[26,21,1,34,4.9,4],
            [25,21,48,18,4.6,-4],[26,21,21,41,4.8,4],[25,21,10,25,3.9,3]])
            add(...p,light(green,p[2]%18-10));
    } else if(n<6) {
        const blooms=[
            [],[],[[20,26],[40,19],[53,29],[32,39],[46,43]],
            [[18,19],[36,23],[27,35],[43,14],[13,31],[29,13]],
            [[19,38],[30,13],[38,27],[47,37],[31,46],[21,25]],
            [[12,28],[27,14],[42,11],[55,18],[44,32],[25,39],[30,26]]
        ][n];
        if(n===1) blooms.push([15,17],[37,11],[31,29],[12,40]);
        const [cx,cy,len]=[[0],[25,26,21],[36,29,28],[26,23,21],[33,31,24],[31,25,23]][n];
        const foliage=[0,0x557036,0x72852c,0x46542b,0x2b662f,0x507142][n];
        if(n===4) {
            for(let k=0;k<6;k++) add(68-k*2,79+k%2,21+k*6,29,2,4-k,green);
            add(60,64,73,43,5,3,green);
            add(59,67,34,60,4.5,4,green);
            add(65,75,48,67,5,3,green);
        }
        for(let k=0;k<21;k++){
            const angle=k*2.399,dx=cos(angle),dy=sin(angle);
            const l=len*(0.71+0.37*f.hash(k,n+6));
            add(cx+dx*4,cy+dy*4,cx+l*dx,cy+l*dy,4.45,3*cos(k),light(foliage,22*sin(3*k)));
        }
        for(const [i,j] of blooms) {
            add(n===5?33:x||48,n===5?34:y||48,i,j,0.91,2,0x517132);
            if(n===5) add(i,j,i+7,j-4,2.6,1.6,0x4b663e);
        }
        blooms.forEach(([i,j],k)=>{
            const color=[0,0xd63846,0xf8d941,0x7176c5,k%3?0xdf2d41:0xf4be38,0xeee5bb][n];
            flower(i,j,[0,9.9,10,5,10.5,5.4][n],n===2||n===3||n===5?8:5,color,0.6*k);
        });
    } else {
        add(39,39,16,16,1.4,0.4,0x58703b);
        add(28,28,48,19,5.8,-2,green);
        add(31,32,14,42,5,4,green);
        add(29,27,31,9,4.8,6,green);
        flower(17,17,16,5,n===6?0xb40e22:0x334bd0,0.79);
    }
    return (i,j)=>{
        const a=(i+0.5)/2,b=(j+0.5)/2;
        for(let k=layers.length-1;k>=0;k--){
            const c=layers[k](a,b);
            if(c>=0) return c;
        }
        if(n<4) return pot((a-x-b+y)*SQRT1_2,(a-x+b-y)*SQRT1_2,r,h,f.hash);
        if(n===4) return -1;
        return vase(a,b,n===5,n===7?0x812475:0x495ebc);
    };
}
