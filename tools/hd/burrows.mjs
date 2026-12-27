// SPDX-License-Identifier: GPL-2.0-or-later
import {mix,light} from './portraits.mjs';
import {surface,finish,nap,eye,clamp,bell,noise,oval} from './husbandry.mjs';
const {abs,sin,hypot,floor}=Math;

// A tiny pink nose is present even when the rabbit folds its ears
// back. The single extended side pose has no nose marker.
function rabbit(source,n) {
    const p=source.pixels.indexOf(19);
    const ax=p<0?9.5:p%source.w+0.5,ay=p<0?7.5:floor(p/source.w)+0.5;
    const sample=surface(source,c=>c===15?3:c===19?4:c===162?2:1,
        c=>c<118?c+106:c);
    return (i,j)=>{
        const s=sample(i,j);
        if(!s) return -1;
        const x=(i+0.5)/8-ax,y=(j+0.5)/8-ay;
        const tuft=nap(x+0.19*y+0.28*sin(1.31*y),y);
        const back=n<16?y:-y;
        let c=mix(0x46302b,0xd5b397,clamp((223-s.shade)/13));
        if(s.mat===3) c=back>6?0xffedd5:0xd4b79c;
        if(s.mat===2) c=0x332221;
        if(s.mat===4) c=0xb36d66;
        c=light(c,tuft*1.43-11*s.slope+13*oval(x-1.5,back-6.2,1.85,3.1));
        if(p>=0 && abs(x)<4 && abs(y)<4) {
            c=mix(c,0xf9e1c7,0.84*oval(abs(x)-0.69,back-0.41,0.81,1.05));
            if(n>=16 && n!==29) c=eye(c,abs(x)-1.49,back-1.79,0.72,0x774537);
            if(abs(x)+1.4*abs(y)<0.68) c=y<0?0xdc8e7e:0x723536;
        }
        return finish(c,s);
    };
}

const mouseNose={16:[4,12],17:[4.5,14],18:[6,13],19:[7,9],
    23:[8,9],24:[8,9],25:[4,12],27:[7,9]};
const ratNose={16:[3.5,23],17:[3.5,23],18:[6.5,22],19:[8.5,16],
    23:[3,11],24:[3,11],25:[3.5,21]};
export function smallMammal(source,id,n) {
    if(id===811) return rabbit(source,n);
    const rat=id===523,sherry=id===478;
    const nose=(rat?ratNose:mouseNose)[n];
    const sample=surface(source,c=>{
        if(!c) return 2;
        if(rat) return c<200?3:1;
        if(c>=77 && c<=83) return 4;
        return c<=20?3:1;
    });
    return (i,j)=>{
        const s=sample(i,j);
        if(!s) return -1;
        const x=(i+0.5)/8,y=(j+0.5)/8;
        const tuft=nap(x-0.45*source.w+0.22*sin(y),y-source.h/2);
        let c;
        if(s.mat===2) c=0x291f1c;
        else if(s.mat===4) {
            // Sherry's blue ribbon follows the ears. Keep the blue folds
            // out of the pink ear and tail ramps.
            c=mix(0x243f8e,0x729cfa,clamp((83-s.shade)/6));
            c=light(c,19*sin(4.3*x+1.4*y)-20*s.boundary);
        } else if(s.mat===3) {
            c=rat?mix(0x8e6f62,0xd2a89b,clamp((160-s.shade)/8)):
                mix(0xb36865,0xf4b4a3,clamp((21-s.shade)/4));
            c=light(c,9*sin(7*y+3*x)-13*s.boundary);
        } else {
            const tone=rat?clamp((222-s.shade)/12):clamp((145-s.shade)/8);
            c=rat?mix(0x54433e,0xe6c9af,tone):mix(0x724329,0xd59857,tone);
            c=light(c,tuft-13*s.slope);
        }
        if(nose && s.mat!==4) {
            const scale=rat?1.24:0.89;
            const u=(x-nose[0]-(sherry && n<=17?1:0))/scale;
            const v=(nose[1]-y)/scale;
            c=mix(c,0xe8c4a1,0.6*oval(u,v-1.1,1.27,1.4));
            if(hypot(u,v*1.4)<0.64) c=rat?0x7c514b:0xd4857f;
            c=eye(c,abs(u)-1.09,v-1.85,0.57,0x733929);
            c=light(c,-15*bell((abs(u)-1.8)/0.28)*bell((v-2.6)/0.56));
        }
        return finish(c,s);
    };
}
