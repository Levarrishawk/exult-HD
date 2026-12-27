// SPDX-License-Identifier: GPL-2.0-or-later
import {light,mix} from './portraits.mjs';
import {surface,noise,clamp,oval,bell} from './husbandry.mjs';
const {abs,hypot,sin,max}=Math;

// Each display pixel resolves four independent samples. Leave a diagonal
// pair open for half-opacity folds, one for highlights and three for wisps.
// The pattern is local to the moving sprite and survives diagonal reflection.
function translucent(i,j,c,opacity) {
    const rank=[0,2,3,1][(i&1)+2*(j&1)];
    return opacity*4>rank+0.5?c:-1;
}

// The Black Gate uses two entirely translucent figures in Skara Brae.
// Their shades are transform commands, not the RGB in the archive palette.
function shade(src,n,id) {
    const longHair=id===299;
    const sample=surface(src,()=>1,c=>c===249?0.93:c===252?0.82:c===254?0.68:0.18);
    const front=n>=16 && n<=26;
    const hx=longHair?4.94+(n===25?1:0):4.4;
    const hy=longHair?6.96:5.72+(n===24?1:0);
    return (i,j)=>{
        const s=sample(i,j);
        if(!s) return -1;
        const x=(i+0.5)/8-hx,y=(j+0.5)/8-hy;
        const u=0.8*x-0.6*y,v=0.6*x+0.8*y;
        const ripple=noise(0.72*u,0.19*v)-0.5;
        const trail=clamp((v-9)/16);
        const t=clamp(s.shade+0.12*ripple-0.14*s.slope);
        const rim=clamp(s.boundary*0.96);
        let c=mix(longHair?0x302940:0x242335,longHair?0xe1dcfa:0xd9e7df,t);
        c=mix(c,0xb5cafa,0.47*rim+0.17*trail);
        let opacity=0.54+0.066*t+0.23*rim-0.19*trail;
        if(longHair && v<4) {
            const curl=0.31*sin(y*1.83)+0.76*noise(x,y*0.7);
            const strand=noise(3.27*(x-0.59*y+curl),0.73*y);
            c=light(c,(strand-0.5)*64*clamp(1.23-0.29*v));
        }
        if(front) {
            const a=x+0.27*y,b=y+0.29*x;
            const r=hypot(a/2.68,(b-0.13)/2.29);
            const hood=hypot(a/4.06,(b+1.24)/4.56);
            if(hood<1.27) {
                c=light(c,25*bell((hood-0.87)/0.11)+10*sin(a*4.45+0.28*b));
                if(r<1.25) {
                    const cheek=oval(abs(a)-1.1,b-0.71,0.89,0.62);
                    const shadow=oval(abs(a)-1.05,b+0.04,0.74,0.41);
                    let face=light(longHair?0xbab2d8:0xaebeca,26*cheek-56*r*r
                        -76*shadow+42*oval(a,b-0.04,0.28,0.66)-37*oval(a,b-1.22,0.77,0.19));
                    face=mix(face,0xeffaff,oval(abs(a)-1.06,b,0.34,0.15));
                    c=mix(c,face,clamp(4.5-3.74*r));
                    opacity+=0.22*bell(r);
                }
            }
        }
        return translucent(i,j,c,opacity*(1-s.edge*0.79));
    };
}

// Foreground hood centers from the six distinct floating poses.
// Slot 22 is the larger, low-reaching figure with red eye marks.
const hood={16:[15.4,7],17:[9.3,8],18:[13.7,6],19:[9.7,4],20:[15.3,9.1],22:[10.8,10.4]};
function apparition(src,n) {
    const sample=surface(src,()=>1,c=>c===0?0.04:c===249?0.48:c===252?0.96:
        c===253?0.23:c===254?0.74:0.18);
    const front=hood[n],size=n===22?1.71:1;
    return (i,j)=>{
        const s=sample(i,j);
        if(!s) return -1;
        const x=(i+0.5)/8,y=(j+0.5)/8;
        const u=n>=16?0.59*x-0.81*y:0.81*x-0.59*y;
        const v=n>=16?0.81*x+0.59*y:0.59*x+0.81*y;
        const drift=clamp((v-24)/23);
        const fold=u+1.36*sin(v*0.21+0.29*u)+noise(0.26*u,0.29*v);
        const vapor=noise(0.8*fold,0.18*v);
        const t=clamp(s.shade+0.26*(vapor-0.5)-0.19*s.slope);
        let c=mix(mix(0x211d38,0x718ac7,t*1.77),0xf0f7ff,(t-0.56)*2.31);
        c=light(c,17*bell((vapor-0.71)/0.072)+27*s.boundary);
        let opacity=0.57+0.14*t-0.18*drift+0.08*s.boundary;
        if(front) {
            const dx=(x-front[0])/size,dy=(y-front[1])/size;
            const a=dx-0.37*dy+0.27,b=dy+0.31*dx;
            const r=hypot(a/2.73,(b-0.25)/3.62);
            if(r<1.3) {
                const lid=b+0.15*abs(a);
                const eyes=oval(abs(a)-1.06,lid,0.86,0.66);
                const hollow=hypot((a-0.16)/0.86,(b-1.71)/(n===22?1.04:0.51));
                let face=mix(0x292446,0xacaade,clamp(0.58-b*0.11-a*0.085));
                face=light(face,50*oval(a,b-0.46,0.35,0.86)-94*eyes+35*oval(abs(a)-1.24,lid+0.76,0.9,0.26)
                    +25*oval(abs(a)-1.44,b-0.54,0.45,0.27)-34*oval(abs(a)-1.18,b-1.25,0.35,0.64));
                face=mix(face,0x180f26,clamp(2.4-2.31*hollow));
                face=mix(face,n===22?0xff6152:0xd4f7ff,clamp(1.48*oval(abs(a)-1.04,lid,0.41,0.15)));
                c=mix(c,face,clamp((1.22-r)*2.32));
                opacity=max(opacity,0.86-0.22*r);
            }
        }
        return translucent(i,j,c,opacity*(1-0.76*s.edge));
    };
}

export function ghost(src,n,id) {
    return id===337?apparition(src,n):shade(src,n,id);
}
