// SPDX-License-Identifier: GPL-2.0-or-later
import {mix,light} from './portraits.mjs';
import {surface,finish,nap,eye,clamp,bell,oval,noise} from './husbandry.mjs';
const {abs,sin,hypot}=Math;

// Muzzle, poll, shoulder, hindquarter. Coordinates refer to each
// original canvas, including the foreshortened and head-down poses.
const doe={
    0:[12,1.5,10,9,23,16,23,34],
    1:[12,1.5,10,9,23,16,22,34],
    2:[12,1.5,10,9,23,16,22,34],
    7:[15,1,10,8,18,18,20,38],
    8:[21,5,14,5,14,20,11,39],
    9:[12,1.5,10,9,23,15,29,33],
    13:[6,11,14,10,17,29,32,37],
    14:[15,4,9,4,9,18,8,37],
    15:[24,6,17,4,10,18,8,36],
    16:[6,39.5,7,33,21,30,22,10],
    17:[6,39.5,7,33,21,30,22,10],
    18:[6,38.5,7,32,21,29,22,10],
    23:[14,42,10,36,23,30,24,10],
    24:[16,48,10,46,13,34,9,14],
    25:[6,20.5,7,14,19,29,27,11],
    29:[37,45,29,46,28,32,12,20],
    30:[14,47,8,45,8,32,11,12],
    31:[18,47,12,45,10,33,10,11]
};
export function deer(source,n) {
    const [mx,my,ax,ay,sx,sy,bx,by]=doe[n];
    const length=hypot(mx-ax,my-ay),dx=(mx-ax)/length,dy=(my-ay)/length;
    // Unify the old one-pixel eye and the two highlight pixels on
    // the cheek before drawing the eyelid at subpixel resolution.
    const head=source.pixels.map((c,k)=>{
        const x=k%source.w+0.5-ax,y=Math.floor(k/source.w)+0.5-ay;
        const t=x*dx+y*dy;
        if(t> -1.1 && t<3.88 && abs(y*dx-x*dy)<2.96 && c>=103 && c<=117)
            return c<110?139:141;
        return c;
    });
    const sample=surface({...source,pixels:head},c=>{
        if(!c || c===46) return 2;
        if(c>=123 && c<134 || c>=156) return 3;
        if(c>=103 && c<=108) return 4;
        if(c<134) return 5;
        return 1;
    });
    return (i,j)=>{
        const s=sample(i,j);
        if(!s) return -1;
        const x=(i+0.5)/8,y=(j+0.5)/8;
        const u=(x-ax)*dx+(y-ay)*dy,v=(y-ay)*dx-(x-ax)*dy;
        const front=hypot(x-sx,y-sy)<hypot(x-bx,y-by);
        const a=x-(front?sx:bx),b=y-(front?sy:by);
        const r=hypot(a,b*1.18);
        const t=clamp((146.5-s.shade)/10.1);
        const hair=nap(a+0.032*b*b-0.16*b,b);
        let c;
        if(s.mat===2 || s.mat===5) c=light(0x261914,7*noise(x,y)-10*s.boundary);
        else if(s.mat===3) c=light(0x413737,19*bell((s.shade-125)/3)-17*s.boundary);
        else if(s.mat===4) c=light(0xe3bd89,hair-18*s.boundary);
        else {
            const base=t<0.5?mix(0x422518,0x96512a,t*2):mix(0x96512a,0xe1ae6e,t*2-1);
            const arc=bell((r-5.32)/0.74)*bell((a-2)/4.3);
            c=light(base,1.24*hair-17*arc+19*oval(a+1.9,b+1.4,3.6,4.1)-10*s.slope);
            // Pale chin and the soft edge of the throat bib.
            if(u<0 && u>-10 && abs(v)<4)
                c=mix(c,0xf2ce9c,0.55*oval(u+1.9,v-0.4,3.4,1.25));
        }
        if(u>-2.5 && u<length+2.3 && abs(v)<4.5) {
            // The south sprite also becomes the east profile after a
            // diagonal reflection. Keep just the visible eye on the
            // near cheek, with a pale stripe beneath the jaw.
            const near=(n>=16 && n!==29) || n===13?1:-1;
            const muzzle=u-length;
            if(s.mat!==2) {
                c=mix(c,0xecc69c,0.71*oval(muzzle+1.17,v,1.69,2.13));
                c=light(c,16*oval(u-1.9,v,1.73,1.07));
            }
            const nose=hypot((muzzle+0.23)/0.98,v/1.48);
            if(nose<1) c=light(0x241818,59*oval(muzzle+0.62,v+0.28,0.22,0.66));
            const across=v*near;
            if(s.mat!==2 && u<length-1.64) {
                c=mix(c,0xdfb180,0.51*oval(u-1.22,across+1.28+u*0.14,2.83,0.73));
            }
            const lid=across-1.36;
            c=light(c,26*oval(u-1.29,lid+0.46,1.51,0.78));
            c=eye(c,u-1.57,lid,0.95,0x8f481f);
        }
        return finish(c,s);
    };
}

// Positions of the forward muzzle, measured at the end of the snout.
// Frank has an extra pose and wears his green collar in both directions.
const foxNose={16:[4.6,24.1],17:[4.7,26.1],18:[4.7,25.2],20:[5.3,28],
    23:[5.3,28],24:[4.3,23],25:[4.4,25],28:[5.3,28]};
const wolfNose={16:[5.2,26.7],17:[6,28],18:[4,27],19:[5.2,27.2],
    20:[2.8,27],21:[3.55,26.2],22:[5.2,27.2]};
function canineHead(c,a,b,wolf) {
    const u=a/(wolf?1.13:1),v=b/(wolf?1.23:1);
    if(abs(u)>4 || v< -1 || v>6) return c;
    const pale=wolf?0xd8cbb2:0xffdfad;
    const mask=oval(abs(u)-1.04,v-1.14-0.24*abs(u),1.21,1.29);
    c=mix(c,pale,mask*0.88);
    c=light(c,34*oval(abs(u)-1.29,v-3.3,0.89,0.38)-22*oval(u,v-4,0.6,1.89));
    c=mix(c,pale,0.51*oval(u-0.94,v-2.33-0.42*u,0.69,1.63));
    c=eye(c,u+1.12,v-2.56,0.76,wolf?0xe2a63a:0xcd8c37);
    if(hypot(u/0.84,(v-0.47)/0.52)<1) c=light(0x150f0e,54*oval(u+0.22,v-0.61,0.35,0.18));
    return c;
}
export function canine(source,id,n) {
    const wolf=id===537,frank=id===477;
    const face=(wolf?wolfNose:foxNose)[n];
    const sample=surface(source,c=>{
        if(!c || c===72 || c===46 || c===117) return 2;
        if(wolf) return c===24?5:1;
        if(frank && c>=65 && c<72) return 4;
        if(c>=118 && c<=148 || c===15 || c===59) return 3;
        return 1;
    },c=>wolf?(c>=129&&c<=133?c+28:c>=220?162:c):
        c===148 || c===15 || c===59?134:c>=119 && c<=127?c+16:c===188?28:c);
    return (i,j)=>{
        const s=sample(i,j);
        if(!s) return -1;
        const x=(i+0.5)/8,y=(j+0.5)/8;
        const a=x-0.48*source.w,b=y-source.h/2;
        const tail=n<16?b:-b;
        const fur=nap(a+0.34*sin(0.55*b)+0.023*b*b,b*0.89);
        let c;
        if(s.mat===2) c=wolf?0x19181c:0x281717;
        else if(s.mat===4) c=light(0x31904a,20*bell((s.shade-65)/2)-12*s.slope);
        else if(s.mat===5) c=0xa0392c;
        else if(s.mat===3) c=mix(frank?0xd9d4cd:0xc59263,0xffebce,clamp((142-s.shade)/7));
        else if(wolf) {
            const t=clamp((162-s.shade)/10);
            c=mix(0x38353a,0xb4a995,t);
            c=light(c,-17*bell((a+0.7)/1.4)+11*bell((abs(a)-2.8)/1.68));
        } else {
            c=mix(0x702619,frank?0xe94e23:0xdf5723,clamp((30-s.shade)/8));
            if(tail>6) c=light(c,9*bell((a+1)/1.62));
        }
        c=light(c,fur*(wolf?1.57:1.1)-13*s.slope-6*s.boundary);
        if(face && s.mat!==4) c=canineHead(c,x-face[0],face[1]-y,wolf);
        if(n===13) c=eye(c,x-(wolf?5.4:4.7),y-(wolf?5.7:4.9),0.67);
        return finish(c,s);
    };
}
