// SPDX-License-Identifier: GPL-2.0-or-later
import {mix,light} from './portraits.mjs';
import {surface,clamp,finish,eye,nap,noise,oval,bell,fract} from './husbandry.mjs';
const {abs,hypot,sin,atan2,floor}=Math;

// Use the palette landmarks of each pose, including the very different
// wing spans in the upstroke and downstroke. All units are source pixels.
function mark({w,pixels},color) {
    const p=pixels.indexOf(color);
    if(p<0) return;
    return [p%w+0.5,floor(p/w)+0.5];
}
function bird(source,n) {
    const [ax,ay]=mark(source,7)??[source.w/2,3.5];
    const sample=surface(source,c=>!c?2:c===7?3:c<80 || c>=194 && c<=199?4:1,
        c=>c>=194 && c<=199?c-121:c);
    return (i,j)=>{
        const s=sample(i,j);
        if(!s) return -1;
        const x=(i+0.5)/8-ax,y=(j+0.5)/8-ay;
        const u=abs(x),v=n<16?y:-y;
        const quill=fract((u-0.28*v)*0.83+0.028*v*v);
        const vane=13*sin(13*v-7*abs(quill-0.5));
        let c;
        if(s.mat===2) c=0x342a2b;
        else if(s.mat===3) c=light(0xe2a640,-23*s.slope);
        else if(s.mat===4) c=mix(0x445b96,0xa4b9e5,clamp((79-s.shade)/5));
        else c=mix(0x533a32,0xe0bc9a,clamp((223-s.shade)/12));
        if(u>1.52) {
            c=light(c,26*bell((quill-0.48)/0.09)-28*bell((quill-0.91)/0.16)+vane);
        } else if(v>0.52) {
            c=light(c,11*bell((fract(v+0.32*u)-0.47)/0.21)+nap(x,y));
            if(n>=16) c=eye(c,u-0.89,v-1.37,0.44);
        }
        return finish(c,s);
    };
}

function bat(source,n) {
    const dot=mark(source,24);
    const ax=dot?dot[0]+1:source.w/2,ay=dot?dot[1]:source.h*0.62;
    const sample=surface(source,c=>c===0?2:c===24?3:1);
    return (i,j)=>{
        const s=sample(i,j);
        if(!s) return -1;
        const x=(i+0.5)/8-ax,y=(j+0.5)/8-ay;
        const spread=abs(x),r=hypot(x,y);
        const rays=atan2(y,spread-0.8);
        const web=fract(2.25*rays+0.023*r);
        // A shallow fold on either side of each finger, with a soft
        // warm highlight through the stretched wing membrane.
        let c=s.mat===2?0x231d27:mix(0x352e3b,0x655466,clamp((134-s.shade)/7));
        if(spread>2.28) {
            const fold=bell((web-0.49)/0.3);
            c=light(c,fold*21+23*bell((web-0.06)/0.073)-20*bell((web-0.93)/0.1)
                -9*s.slope+5*(noise(x*3,y*4)-0.5));
        } else {
            c=light(c,nap(x,y)+16*bell(x/1.41));
            if(dot) {
                const d=hypot(spread-1,y);
                if(d<0.58) c=d<0.3?0xe98650:0xa32d1b;
                if(hypot(x,y-0.62)<0.47) c=0x180f16;
            }
        }
        return mix(c,0x16111b,0.68*s.edge);
    };
}
function bee(source,n) {
    const [ax,ay]=mark(source,76);
    const side=n===9 || n===25;
    const sample=surface(source,c=>{
        if(!c || c===117) return 2;
        if(c===124) return 3;
        if(c>=76 && c<=83) return 4;
        if(c>100) return 5;
        return 1;
    });
    return (i,j)=>{
        const s=sample(i,j);
        if(!s) return -1;
        const x=(i+0.5)/8-ax-2,y=(j+0.5)/8-ay;
        const across=side?y:x,along=side?x:n<16?y:-y;
        if(s.mat===3) {
            const d=hypot(x,y),a=atan2(y,x);
            const vein=bell((fract(a*6+d*0.09)-0.5)/0.076);
            return light(mix(0x758084,0xc9d8d1,0.42+0.34*sin(d*0.93+a)),40*vein-30*s.edge);
        }
        let c;
        if(s.mat===4) {
            c=mix(0x1c2946,0x618bc6,clamp((84-s.shade)/8));
            c=light(c,73*oval(abs(x)-2.05,y+0.14,0.45,0.4)-18*s.boundary);
        } else if(s.mat===2) c=0x2d1a0b;
        else if(s.mat===5) c=light(0x653d1d,21*bell(across/2.89)-15*s.slope);
        else {
            const amber=clamp((14-s.shade)/10.6);
            c=mix(0x45220c,0xffbe37,amber);
            c=light(c,-19*bell((fract(0.33*along+0.014*across*across)-0.9)/0.15));
        }
        return finish(light(c,1.5*nap(across,along)),s);
    };
}

export function flight(source,id,n) {
    if(id===716) return bird(source,n);
    if(id===493) return bat(source,n);
    if(id===494) return bee(source,n);
    // The little flying insects occupy only three by three logical
    // pixels. Preserve separate wings as they fold around the body.
    const sample=surface(source,c=>c===0?2:c===26?3:1);
    return (i,j)=>{
        const s=sample(i,j);
        if(!s) return -1;
        return finish(s.mat===1?light(0xb0dd9e,24*s.slope):s.mat===3?0x923d25:0x211b19,s);
    };
}
