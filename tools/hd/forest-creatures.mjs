// SPDX-License-Identifier: GPL-2.0-or-later
import {light,mix} from './portraits.mjs';
import {bell,clamp,eye,finish,nap,noise,oval,surface} from './husbandry.mjs';
const {abs,hypot}=Math;

// The gremlin's red eye marks and the emp's white ones shift independently
// of their arms. Fit a miniature face to those marks only when it is visible.
function midpoint({pixels,w},test) {
    let x=0,y=0,k=0;
    for(let i=0;i<pixels.length;i++) if(test(pixels[i])) {
        x+=i%w+0.5;y+=Math.floor(i/w)+0.5;k++;
    }
    return k?[x/k,y/k]:null;
}
export function gremlin(src,n) {
    const face=midpoint(src,c=>c===22||c===26);
    const orb=midpoint(src,c=>c===15);
    const crown=src.pixels.indexOf(59);
    const cx=crown%src.w+1.89,cy=Math.floor(crown/src.w)+2.19;
    const sample=surface(src,c=>c===15||c>=120?3:c===71||!c?4:1,c=>c===22||c===26?67:c);
    return (i,j)=>{
        const s=sample(i,j);
        if(!s) return -1;
        const x=(i+0.5)/8,y=(j+0.5)/8;
        if(s.mat===4) return light(0x0c2c11,11*s.boundary-6*s.slope);
        if(s.mat===3) {
            const dx=x-orb[0],dy=y-orb[1];
            const d=hypot(dx,dy);
            let c=mix(0x413c4c,0xc5d1db,clamp(1.2-0.39*d-0.34*dy));
            c=light(c,83*oval(dx+0.38,dy+0.51,0.46,0.39)+46*bell((d-1.06)/0.16));
            return finish(c,s);
        }
        const l=clamp((69.9-s.shade)/10.33);
        let c=mix(mix(0x10441e,0x53bc2a,l*1.6),0xb3ed65,(l-0.6)*2.4);
        const neck=hypot(x-cx,(y-cy)*1.12);
        const fold=n===29?0:bell((neck-3.49)/0.33)*clamp(y-cy+1);
        c=light(c,21*(noise(x*3,y*3)-0.5)-21*s.boundary-17*s.slope
            +27*oval(x-cx+1,y-cy+0.82,1.4,0.73)-44*fold);
        if(face) {
            const a=x-face[0],b=y-face[1];
            // Oblique brow line, a low snout and two points of ivory.
            const u=0.894*a-0.447*b,v=0.447*a+0.894*b;
            const r=abs(u);
            if(r<2.85 && v>-3.6 && v<2.5) {
                const brow=v+0.53+0.29*r;
                c=light(c,38*oval(u,v+2.19,1.72,0.96)+41*oval(u,v-0.51,0.56,0.45)
                    +30*oval(r-1.09,brow,1,0.22)-51*oval(r-1,v,1.25,0.67));
                if(oval(r-1.1,v+0.12*(r-1),0.64,0.36)>0.32)
                    c=mix(0xe12015,0xffda65,oval(r-1.23,v+0.1,0.24,0.17));
                const mouth=v-1.21+u*u*0.19;
                if(r<1.37 && abs(mouth)<0.19) c=0x20210f;
                if(mouth>0 && mouth<0.47 && abs(r-0.81)<0.19-0.34*mouth) c=0xffefb8;
            }
        }
        return finish(c,s);
    };
}

export function emp(src,n,portrait) {
    const face=midpoint(src,c=>c===15);
    const [cx,cy]=midpoint(src,c=>c===135);
    const up=n===29?-1:1;
    const sample=surface(src,c=>!c||c===191?4:c>=179?3:1,
        c=>c===15?0.42:c<=14?(15-c)/14:c<=45?(46-c)/11:c>=179?(185-c)/6:(147-c)/15);
    return (i,j)=>{
        const s=sample(i,j);
        if(!s) return -1;
        const x=(i+0.5)/8,y=(j+0.5)/8;
        if(s.mat===4) return light(0x21110c,13*s.boundary);
        let c=s.mat===3?mix(0x77391e,0xf1b184,s.shade):
            mix(mix(0x361b0e,0xa06223,s.shade*1.95),0xfad476,(s.shade-0.51)*2);
        // Follow the crown into a dark ruff. Its shadow divides the back
        // of the head from the shoulder even in the smallest rear view.
        const dx=(x-cx)*up,dy=(y-cy)*up;
        const d=hypot(dx-0.69,dy-1.4);
        const ruff=bell((d-3.51-0.24*noise(dx*4,dy*4))/0.4)*clamp(dy-0.25);
        const tufts=nap(dx-dy*0.67+0.19*dy*bell(d/4)*dx,dy+dx*0.67);
        if(portrait&&s.mat===1) {
            const {fur,ruff:throat}=portrait;
            const t=s.shade;
            const hair=mix(mix(fur[0],fur[1],t*1.95),fur[2],(t-0.51)*2);
            const chest=oval(dx-2.9,dy-4.6,2.78,2.91);
            c=mix(hair,throat,chest*clamp(0.8+t-0.24*tufts));
        }
        c=light(c,tufts*1.51+35*oval(dx+0.27,dy-0.5,1.6,1.19)
            -44*ruff-19*s.slope-18*s.boundary);
        if(face) {
            const a=x-face[0],b=y-face[1];
            const u=a-0.19*b,v=b+0.14*a;
            if(abs(u)<2.99 && abs(v)<3.65) {
                c=light(c,-42*oval(u,v,2.91,1.17)+22*oval(u,v+2.21,1.9,0.71));
                if(portrait){
                    const brow=v+0.94+0.14*abs(u)-0.17*Math.sin(3.6*u);
                    c=mix(c,portrait.brow,oval(u,brow,2.05,0.49)*1.3);
                    c=light(c,22*oval(u,brow+0.33,2.12,0.22));
                }
                const muzzle=hypot(u/(portrait?.width??1.24),(v-0.94)/0.89);
                if(muzzle<1.17) {
                    c=mix(c,light(portrait?.nose??0xdda378,25*(0.74-v)-13*u),clamp((1.17-muzzle)*4));
                    if(hypot(u*0.74,v-0.56)<0.35) c=0x401f17;
                    if(abs(v-1.31+u*u*0.21)<0.075 && abs(u)<0.6) c=0x824628;
                }
                if(portrait){
                    const du=abs(u)-1.12;
                    const q=hypot(du/0.91,v/0.84);
                    c=eye(c,du,v,0.89,portrait.eye);
                    if(q<0.84)c=mix(0x211414,portrait.eye,clamp((q-0.31)*4.8));
                    if(q<0.92)c=mix(c,0xfffbc9,clamp(1.42-5*hypot(du+0.19,v+0.22)));
                }else c=eye(c,abs(u)-1.12,v,0.76,0xc7822e);
            }
        }
        return finish(c,s);
    };
}

// The hinged sections of a mongbat's wings are dark fingers separated
// by warm grey membrane. Keep the folds dark as the wings close.
export function mongbat(src,n) {
    const sample=surface(src,c=>!c||c===117||c===133?5:c>=179&&c<=191?1:c>=215?4:3,
        c=>c>=215?(223-c)/8:c>=179?(191-c)/12:c>=153?(163-c)/10:(134-c)/11);
    const muzzle=n===16||n===24?[10.8,20.2]:[17,18,19,23].includes(n)?[21.4,18.1]:n===25?[18.3,19.2]:null;
    return (i,j)=>{
        const s=sample(i,j);
        if(!s) return -1;
        const x=(i+0.5)/8,y=(j+0.5)/8;
        if(s.mat===5) return light(0x140f14,15*s.boundary-5*s.slope);
        let c;
        if(s.mat===1) {
            c=mix(mix(0x31161a,0xa14b22,s.shade*1.69),0xe1a378,(s.shade-0.6)*2.5);
            c=light(c,nap(x-0.3*y,y)*1.53-13*s.slope);
            if(muzzle) {
                const u=x-muzzle[0],v=y-muzzle[1];
                if(abs(u)<3.23 && abs(v)<3.42) {
                    c=light(c,-37*oval(u,v,3.2,1.25)+45*oval(u,v+1.86,1.32,0.75));
                    c=eye(c,abs(u)-1.23,v-0.22*u,0.61,0xf69519);
                    if(hypot(u*0.81,v-1.01)<0.65) c=light(0x411c22,22*bell((v-0.72)/0.26));
                }
            }
        } else {
            const t=clamp(s.shade-0.18*s.boundary);
            c=s.mat===4?mix(0x24171c,0x947365,t):mix(0x231b26,0xb9a49a,t);
            const vein=bell((noise(x*0.63,y*0.29)-0.5)/0.053);
            c=light(c,15*t*t-9*vein+6*(noise(x*3,y*2)-0.5)-10*s.slope);
        }
        return finish(c,s);
    };
}

// Endpoints of the shoulder line and center of the waist, in Classic
// coordinates. The downed poses have their own reversed orientation.
const torso={
    0:[3,4,16,3,16,12],1:[4,10,15,14,12,19],2:[3,16,16,12,15,21],
    3:[3,7,16,5,15,15],7:[3,7,16,5,15,14],8:[3,10,14,8,13,16],
    9:[3,13,15,10,15,20],11:[4,4,17,4,12,14],12:[4,4,16,4,11,14],
    13:[7,4,20,5,12,14],16:[3,4,13,3,14,10],17:[6,8,16,5,15,13],
    18:[9,3,20,3,19,10],19:[4,3,15,4,15,11],23:[4,3,15,4,15,11],
    24:[4,7,15,8,15,15],25:[10,3,20,4,18,11],
    27:[4,9,15,3,17,10],28:[4,12,14,7,15,14],29:[18,27,5,27,12,18]
};
export function headless(src,n) {
    const [x0,y0,x1,y1,x2,y2]=torso[n];
    const ax=(x1-x0)/2,ay=(y1-y0)/2,bx=x2-x0-ax,by=y2-y0-ay;
    const cross=ax*by-ay*bx;
    const sample=surface(src,c=>!c||c===30||c===46||c===223?4:c<179?3:1);
    return (i,j)=>{
        const s=sample(i,j);
        if(!s) return -1;
        if(s.mat===4) return light(0x210e0c,14*s.boundary-6*s.slope);
        if(s.mat===3) return finish(0x633c23,s);
        // Broad, warm reflected light in shadow. Use the original anatomical
        // shading to place highlights through the different shoulder poses.
        const t=clamp((190.7-s.shade)/11.7);
        const x=(i+0.5)/8-x0-ax,y=(j+0.5)/8-y0-ay;
        const u=abs((x*by-y*bx)/cross),v=(ax*y-ay*x)/cross;
        const shoulder=hypot((u-1.02)/0.48,v/0.39);
        const deltoid=33*bell(shoulder*1.4)-24*bell((shoulder-0.96)/0.18);
        const middle=-28*oval(u,v-0.26,0.086,0.59)+14*oval(u-0.18,v-0.24,0.11,0.49);
        const mass=n<16 ? 22*oval(u-0.39,v-0.26,0.33,0.36)-26*oval(u-0.5+v*0.33,v-0.41,0.12,0.4)
            : 21*oval(u-0.38,v-0.18,0.31,0.28)-36*oval(u-0.34,v-0.48+u*u*0.25,0.39,0.073);
        const cut=-32*oval(u-0.76+v*0.29,v-0.42,0.087,0.35);
        const grain=noise(x*3.4,y*3.4);
        const c=mix(mix(0x381817,0xaf562e,t*1.64),0xeab38b,(t-0.6)*2.47);
        const spec=bell((t-0.93)/0.094);
        return finish(light(c,deltoid+middle+mass+cut+24*spec+15*(grain-0.5)
            +12*(noise(x,y)-0.5)-17*s.boundary-20*s.slope),s);
    };
}
