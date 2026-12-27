// SPDX-License-Identifier: GPL-2.0-or-later
import {light,mix} from './portraits.mjs';
import {bell,oval,clamp,noise} from './husbandry.mjs';
import {slit,snout} from './wyrm-hide.mjs';
const {abs}=Math;

// The dragon and drake shift the head independently of the spine.
// Each entry marks the midpoint of the brow or the single visible eye.
const dragonEyes={
    0:[14.65,11.78],1:[14.65,12.78],2:[14.65,14.78],3:[14.65,10.78],
    7:[14.65,17.78],8:[14.65,10.78],9:[14.65,14.78],
    16:[10.34,39.56],17:[10.34,46.56],18:[10.34,46.56],19:[10.34,38.56],
    23:[10.34,34.56],24:[10.34,49.56],25:[12.34,39.56]
};
const drakeEyes={
    0:[25.24,7.9],1:[12.24,7.9],2:[12.24,7.9],3:[25.24,7.9],
    8:[26.24,10.9],9:[15.24,7.9],
    16:[15.68,37.41],17:[7.68,37.41],18:[7.68,37.41],19:[15.68,37.41],
    24:[15.68,39.41],25:[7.68,50.41]
};

function brow(c,x,y,drake) {
    const d=abs(x),s=drake?3.83:4.03;
    const u=d-s,v=y+0.34*u;
    c=light(c,40*oval(u,v+1.66,2.37,0.48)-38*oval(u,v,2.83,1.24)
        +28*oval(x,y+0.79,1.43,2.65)-28*oval(d-1.57,y+1.18,0.36,1.86));
    return slit(c,u,v,drake?1.69:1.86,drake?1.16:1.32,!drake);
}

function muzzle(c,x,y,drake) {
    const d=abs(x);
    const ridge=y-0.24*x*x;
    const base=drake?0x2c8b23:0xa71b17;
    c=mix(c,base,0.41*oval(x,y-3.62,2.76,3.47));
    c=light(c,27*oval(x,y-2.68,0.97,2.41)-31*oval(d-2.16,y-3.36,0.49,2.22)
        +19*oval(d-2.94,y-2.04,1.14,0.43)
        -21*bell((ridge-3.9)/0.17)*bell(x/2.08));
    return snout(c,x,y-(drake?5.36:6.63),drake?1.84:2.57);
}

function fangs(c,x,y) {
    const d=abs(x);
    if(d>4.35||y<7.52||y>11.59) return c;
    const v=y-8.34+0.045*d*d;
    c=mix(c,0x350c19,clamp(4.4*v)*clamp(4.35-d)*clamp(3.47-v));
    if(v<0) return c;
    const long=d>1.91;
    const t=v/(long?3.04:1.56);
    if(t>1) return c;
    const u=d-(long?3.05-0.38*t:0.96-0.12*t);
    const w=(long?1.0:0.79)*(1-t*t);
    const enamel=mix(0xaa886a,0xfff5d3,clamp(0.8+0.42*t-0.54*abs(u)));
    return mix(c,enamel,clamp((w-abs(u))*5.2));
}

export function head(n,drake) {
    const origin=(drake?drakeEyes:dragonEyes)[n];
    if(!origin) return c=>c;
    const [a,b]=origin;
    return (c,x,y)=>{
        const u=x-a,v=y-b;
        if(n<16) {
            if(abs(u)>4||abs(v)>5) return c;
            return slit(c,u+0.28*v,v-0.23*u,1.31,1.34,!drake);
        }
        if(abs(u)>7.65||v< -5||v>11.6) return c;
        if(v<2.6) c=brow(c,u,v,drake);
        if(v>0.47&&v<8.23) {
            // The tips of the open jaws swing outwards in profile.
            const swing=!drake&&(n===19||n===23)?-0.11:drake?0.13:0.06;
            c=muzzle(c,u-v*swing,v,drake);
        }
        if(!drake) c=fangs(c,u-(n===19||n===23?-1:0.91),v);
        return c;
    };
}

// The three pairs of light green pixels follow the brows even when
// the necks cross. Locate them in the source instead of assuming that
// any two heads move by the same distance between poses.
export function hydraHeads({pixels:p,w},n) {
    const heads=[];
    if(n>=16&&n!==29) {
        for(let k=0;k<p.length;k++) {
            if(p[k]===64&&k%w+6<w&&p[k+6]===64)
                heads.push([k%w+3.5,Math.floor(k/w)+0.6]);
        }
    }
    return (c,x,y)=>{
        for(const [a,b] of heads) {
            const u=x-a,v=y-b;
            if(abs(u)>5.58||v< -2.7||v>7.76) continue;
            const d=abs(u),q=d-3.03;
            if(v<2) {
                c=light(c,28*oval(q,v+1.09,1.73,0.46)-20*oval(u,v,0.37,1.33));
                return slit(c,q,v+0.21*q,1.21,0.81);
            }
            if(v<6.72) {
                const z=u+v*0.15;
                c=light(c,29*oval(z,v-2.19,0.79,1.88)-24*oval(abs(z)-1.98,v-3,0.47,1.27));
                return snout(c,z,v-4.29,1.62);
            }
        }
        return c;
    };
}

// Steam emerging from the nostrils. Keep the edges ragged and let the
// underlying image show through between wisps at the 2 x 2 resolve.
export function steam(x,y,s,i,j) {
    const cloud=noise(0.54*x,0.54*y),speck=noise(2.39*x,2.39*y);
    const alpha=clamp(0.86-0.4*s.edge+0.48*(cloud-0.5)+0.25*(speck-0.5));
    const threshold=[0.09,0.66,0.89,0.35][(i&1)+2*(j&1)];
    if(alpha<threshold&&(i%8!==4||j%8!==4)) return -1;
    return mix(0x746463,0xfff9eb,clamp(0.18+0.75*cloud-0.32*s.edge+0.43*(speck-0.5)));
}
