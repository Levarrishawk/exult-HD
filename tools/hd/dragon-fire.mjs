// SPDX-License-Identifier: GPL-2.0-or-later
import {light,mix} from './portraits.mjs';
import {surface,noise,clamp,oval,bell} from './husbandry.mjs';
const {sin,cos,PI}=Math;
const heat={25:0.09,23:0.23,21:0.29,20:0.35,38:0.49,36:0.62,
    5:0.7,50:0.81,49:0.9,48:1};

// Direction zero repeats the northbound frame. Track the brightest
// pixels instead of the bounding box as it contracts on the diagonals.
export function breath(src,n) {
    let cx=0,cy=0,total=0;
    const sample=surface(src,(c,k)=>{
        if(c===48||c===49) {
            cx+=k%src.w+0.5;cy+=Math.floor(k/src.w)+0.5;total++;
        }
        return 1;
    },c=>heat[c]??0);
    const theta=(n?n-8:0)*PI/8,dx=sin(theta),dy=-cos(theta);
    cx/=total;cy/=total;
    return (i,j)=>{
        const s=sample(i,j);
        if(!s) return -1;
        const a=(i+0.5)/8-cx,b=(j+0.5)/8-cy;
        const x=b*dx-a*dy,y=-a*dx-b*dy;
        const roll=noise(0.47*x,0.33*y)-0.5;
        const strand=noise(x*1.83+roll*1.62,y*0.26);
        const flare=bell((strand-0.76)/0.17)*clamp((y+2)/8);
        const h=clamp(s.shade+0.26*roll+0.19*flare+0.11*(strand-0.5)
            +0.18*oval(x,y,3.27,3.67)-0.095*s.edge);
        const c=h<0.37?mix(0x8a0e1d,0xfc3216,h/0.37):
            h<0.7?mix(0xfc3216,0xffad19,(h-0.37)/0.33):mix(0xffad19,0xffffc4,(h-0.7)/0.3);
        return light(c,14*(strand-0.5));
    };
}
