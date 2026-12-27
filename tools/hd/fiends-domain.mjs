// SPDX-License-Identifier: GPL-2.0-or-later
// The Fiend's Domain, the caves beyond the stair pair and the southern
// approach to Serpent's Fang.
import {armour} from './maze.mjs';
import {carving} from './fawn-stone.mjs';
import {relief} from './relief.mjs';
import {bell,clamp,noise} from './husbandry.mjs';
import {light,mix} from './portraits.mjs';

const {abs,atan2,cos,hypot,sin}=Math;
const corners=new Map([[6,0],[10,6],[13,2],[14,12]]);

export function domainPeer(id,n) {
    // The Fiend uses the original mail-clad figure with a new shape
    // number. The builder verifies every pose against the BG archive.
    if(id===975)return [462,n];
    if(id===774&&corners.has(n))return [390,corners.get(n)];
    if(id===770&&(n===1||n===5))return [925,n===1?4:2];
}

// Function 0x7b1 plays the sections in order. Keep the black slots
// stationary, even in the fully retracted frames. The wall blade slides
// out past its pivot, while the floor blade rises through a diagonal cut.
function saw(src,palette) {
    const wall=src.id===410,metal=relief(src,palette);
    const cx=src.w-10.5,cy=11.5;
    const blade=(x,y)=>{
        if(x<0||y<0||x>=src.w||y>=src.h)return 0;
        const c=src.pixels[y*src.w+x];
        return c>0&&c<255?1:0;
    };
    return (i,j)=>{
        const x=(i+.5)/8,y=(j+.5)/8;
        if(wall) {
            if(x<1)return 0;
        } else {
            // All nine frames share a 32-pixel cut in the floor plane.
            const cut=x-y;
            if(cut<-.5||cut>31.5)return -1;
            if(cut<.5||cut>30.5||y>=12)return 0;
        }
        // Interpolate only the steel silhouette. Counting the black slot
        // as steel would bridge the gap under a partly extended tooth.
        const a=Math.floor(x-.5),b=Math.floor(y-.5),dx=x-a-.5,dy=y-b-.5;
        const top=blade(a,b)*(1-dx)+blade(a+1,b)*dx;
        const bottom=blade(a,b+1)*(1-dx)+blade(a+1,b+1)*dx;
        if(top*(1-dy)+bottom*dy<.5)return -1;
        const s=metal(i,j);
        if(!s)return -1;
        const u=wall?x-cx:x-y-15.5,v=wall?y-cy:1.34*(y-13);
        const r=hypot(u,v),angle=atan2(v,u);
        if(wall&&src.n>=3&&src.n<=6&&r<1.68) {
            const cap=mix(0x54301a,0xffcb55,clamp(.72-.32*(u+v)));
            return light(cap,51*bell((r-1.08)/.16)-88*bell((r-1.51)/.13)
                -99*bell((u+.55*v)/.15)*bell(r/.71));
        }
        const steel=mix(0x303240,0xeaf7ff,clamp((s.lum-32)/204));
        const sweep=wall?sin(3*angle-.51*src.n):sin(.27*u-.36*v);
        const edge=wall?bell((r-10.1)/.4):bell((x-2.1*y-18)/1.25);
        return light(steel,42*bell(sweep/.24)+38*edge+7*cos(7.3*r)+.28*s.slope
            +10*(noise(4*u,4*v)-.5)-45*s.edge);
    };
}

// Two orientations of the red and amber shields. Measure the burnished
// metal along the diagonal, independent of the colour of the enamel.
function shield(src,palette) {
    const metal=relief(src,palette);
    return (i,j,c)=>{
        const s=metal(i,j);
        if(!s)return -1;
        const x=(i+.5)/8,y=(j+.5)/8;
        const u=src.n===1?x:y,v=src.n===1?y-x:x-y;
        const glint=bell((u+.42*v-8.4)/.78);
        const shade=.38*s.slope-31*s.edge+8*(noise(u*4,v*4)-.5);
        if(c>0&&c<15)return light(mix(s.color,0xf3b02a,.33),shade+44*glint+13*cos(4*v));
        if(c>=20&&c<=39)return light(s.color,shade+37*glint+8*cos(2.1*u));
        return light(s.color,shade+51*glint+9*sin(3.5*v));
    };
}

export function domainShape(src,palette) {
    const {id,n}=src;
    if(id===242||id===410)return {surface:'solid',sample:saw(src,palette)};
    if(id===854&&(n===22||n===23))return {surface:'solid',sample:armour(src,palette,false)};
    // Match the fallen automatons to the moving gold and copper suits.
    // The body archive is translucent, so keep its normal spirit path.
    if(id===402&&n===21||id===762&&n===7)
        return {surface:'spirit',sample:armour(src,palette,id===402)};
    if(id===585&&n===0||(id===585||id===586)&&(n===1||n===2))
        return {surface:'solid',sample:shield(src,palette)};
    if(id===366&&n===9) {
        const stone=carving(src,palette);
        return {surface:'solid',sample:(i,j,c)=>{
            if(c===255)return -1;
            if(!c)return 0;
            const color=stone(i,j);
            return color<0?palette.readUIntBE(3*c,3):color;
        }};
    }
    return null;
}
