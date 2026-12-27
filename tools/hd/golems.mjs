// SPDX-License-Identifier: GPL-2.0-or-later
import {light,mix} from './portraits.mjs';
import {surface,clamp,bell,noise,grain,oval} from './husbandry.mjs';
const {abs,sin,floor,hypot,min}=Math;

// Local mineral inclusions and thin, broken fissures. The stone harpy
// uses a finer grain so its feathers can still read at display size.
export function stone(x,y) {
    const rock=noise(x*0.66,y*0.66),dust=noise(4.9*x,4.9*y);
    let shade=22*(rock-0.5)+26*(dust-0.5)+12*(noise(x*2,y*2)-0.5);
    const u=x+0.53*y+1.73*rock+0.38*noise(x*1.6,y*1.6);
    const seam=u-7.83*Math.round(u/7.83);
    shade+=(18*bell((seam+0.24)/0.15)-42*bell(seam/0.14))*clamp(2.4*noise(x*0.23,y*0.26)-1);
    const pit=grain(floor(x*3.2),floor(y*3.2));
    return shade+(pit>0.991?29:pit<0.015?-32:0);
}

// Track the forehead, including the crouch and the outstretched arm.
const heads=[[0,0],[1,1],[2,2],[2,1],[2,1],[2,5],[8,1]];
function carving(c,x,y) {
    if(abs(x)>5.56||abs(y)>5.4) return c;
    const u=abs(x),v=y+0.22*u;
    const plane=hypot(x/5.03,y/4.88);
    const t=clamp(0.7-0.07*y-0.027*x);
    c=mix(c,mix(0x4c4041,0xbeb2a4,t),clamp(4.1-3.86*plane));
    // Paired bevels cut across the brow, down the sides of the nose,
    // then along a flat jaw. Leave the sockets deep and unlit.
    const brow=v+0.55-0.069*u*u;
    c=light(c,42*bell((brow+0.33)/0.33)*bell(x/4.65)
        -67*bell(brow/0.31)*bell(x/4.15)-33*oval(x,y+1.4,0.41,1.32)
        +39*oval(u-2.95,v-2.28,1.19,0.71));
    const socket=hypot((u-2.05)/1.19,(v-0.68)/0.59);
    if(socket<1.18) {
        c=mix(0x1b1618,0x50413d,clamp(v-0.53)*socket);
        return light(c,84*oval(u-1.99,v-0.76,0.49,0.26));
    }
    if(y>0.09&&y<1.89&&u<0.51+y*0.41)
        return mix(0xc4b6a5,0x796963,clamp(0.47+x));
    const cut=y-2.89-0.063*u*u;
    c=light(c,-67*oval(x,y-1.97,1.47,0.21)-33*oval(u-2.68,y-2.3,0.46,0.85)
        +39*oval(x,y-3.75,1.66,0.42));
    return mix(c,0x281f21,bell(cut/0.23)*clamp(3.05-u));
}

export function golem(src,n) {
    const sample=surface(src,c=>c===0?2:1,c=>c===72||c>=188||c<149?163:c);
    const face=heads[n-16];
    const [ox,oy]=face??[src.left,src.above];
    return (i,j)=>{
        const s=sample(i,j);
        if(!s) return -1;
        const x=(i+0.5)/8-ox,y=(j+0.5)/8-oy;
        const t=clamp((160.34-s.shade)/9.69);
        let c=mix(mix(0x312b2e,0x897f78,t*1.71),0xe6d9c9,(t-0.56)*2.27);
        if(s.mat===2) c=0x211d20;
        else {
            const facet=sin(0.81*x+0.23*y+noise(x,y))+0.72*sin(1.27*y-x);
            c=light(c,23*s.slope-24*s.boundary+min(8,8*facet));
        }
        if(face&&s.cover>0.89) {
            const a=x-7.08,b=y-8.37;
            const lip=hypot(a/6.63,(b+1.06)/6.97)-1;
            c=light(c,-54*bell(lip/0.065)+23*bell((lip+0.10)/0.057));
            c=carving(c,0.9*a-0.4*b,0.86*b+0.5*a);
        }
        c=light(c,stone(x,y)*(s.mat===2?0.4:1));
        return mix(c,0x201b1c,s.edge*0.94);
    };
}
