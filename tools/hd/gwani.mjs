// SPDX-License-Identifier: GPL-2.0-or-later
import {light,mix} from './portraits.mjs';
import {bell,clamp,finish,nap,noise,surface} from './husbandry.mjs';
import {frostSerpent} from './leviathans.mjs';
import {finish as detail} from './monitor-interiors.mjs';
import {iceRelief} from './serpent-terrain.mjs';
import {stoneBrush} from './mountains.mjs';
import {remainsBrush} from './remains.mjs';

const {cos,hypot,sin}=Math;

export function gwaniPeer(id,n) {
    if(id===579&&n===1)return [579,0]; // The gloves in the northern camp.
}

function penguin(src) {
    const {n}=src;
    const sample=surface(src,c=>c>0&&c<15?3:c===15||c>=118&&c<129?1:2,
        c=>c===15?116:c>=218?c-90:c||133);
    const x0=n===6?7.5:n===5?4.5:n<16||n>=21?3.5:2.5,y0=n===22?4.5:2.5;
    return (i,j)=>{
        const s=sample(i,j);
        if(!s)return -1;
        const x=(i+.5)/8-x0,y=(j+.5)/8-y0;
        const plumage=nap(x-.66*y,y);
        const sheen=bell((x-.72*y+1.5)/1.25);
        let c=s.mat===3?light(0xf69227,35*s.slope-18*s.boundary):
            s.mat===1?light(0xe7f2ff,12*(119-s.shade)+plumage):
                light(0x14172a,plumage+19*sheen+4*(130-s.shade));
        if(n%16!==13) {
            const d=hypot(x,y);
            if(d<.92)c=d<.58?0x080813:0xcdcbbe;
            if(hypot(x+.18,y+.16)<.2)c=0xfffae6;
        }
        return finish(c,s);
    };
}

// The burrowing animation begins with a patch of ice eight pixels wide.
// Follow the source contour through the extension, curl and withdrawal.
function corpser(src) {
    const sample=surface(src,c=>c===0?2:1,c=>c===15?1:1-.11*(c-72));
    return (i,j)=>{
        const s=sample(i,j);
        if(!s)return -1;
        if(s.mat===2)return 0x162241;
        const x=(i+.5)/8,y=(j+.5)/8;
        const curl=sin(.82*x+.34*y);
        const vein=cos(3.47*x-1.26*y+.9*curl);
        const t=clamp(.94*s.shade+.19*s.slope-.18*s.boundary);
        const c=mix(mix(0x182962,0x638cca,t*1.85),0xf1fcff,2.1*(t-.51));
        return light(c,13*vein+18*bell((vein-.82)/.21)+11*curl-33*s.edge);
    };
}

// Keep the blue snow shelf separate from the exposed rock in a mixed
// cliff. Interpolating brown and blue together leaves a muddy seam.
function outcrop(src,palette) {
    const rock=stoneBrush(src,src.id,src.n,src.hash,palette);
    const snow=c=>c===15||c>=73&&c<=(src.id===694?86:84);
    const ice=iceRelief({...src,pixels:src.pixels.map(c=>snow(c)||c===255?c:78)},palette);
    const boundary=surface(src,c=>snow(c)?1:3);
    return (i,j,index)=>{
        if(index===255)return -1;
        const s=boundary(i,j);
        const base=rock(i,j);
        const color=base<0?palette.readUIntBE(3*index,3):base;
        if(!s||s.mat!==1)return color;
        const rim=sin(.42*i+.33*j)+sin(.91*j-.12*i);
        return light(ice(i,j,index),6*rim+17*s.slope-14*s.boundary);
    };
}

export function gwaniShape(src,palette) {
    const {id,n}=src;
    if(id===298)return {sample:penguin(src),actor:true};
    if(id===703)return {sample:corpser(src),actor:true};
    // The wake contains deliberately detached droplets.
    if(id===832)return {sample:frostSerpent(src),surface:'spirit'};
    if(id===762&&n===4||id===402&&n===10)
        return {sample:remainsBrush(src,id,n,palette,noise),surface:'spirit'};
    const solid=sample=>({sample,surface:'solid'});
    if(id===694&&(n===2||n===4)||id===959&&n===1)return solid(iceRelief(src,palette));
    if(id===694&&n===3)return solid(outcrop(src,palette));
    if(id===197&&[2,5].includes(n)||id===316&&n===4||id===341&&[10,11].includes(n)||
        id===343&&[3,4].includes(n)||id===203&&[10,13,14].includes(n))return solid(outcrop(src,palette));
    if(id===889&&[0,1,4,5].includes(n))return solid(detail(src,palette,'metal'));
    // Black portions of the diagonal wall caps hide other passages.
    if([273,308].includes(id)&&n===8||id===348&&n===16||id===176&&(n===8||n===9)||id===253&&n===11) {
        const stone=detail(src,palette,'stone');
        return solid((i,j,index)=>{
            if(index===255)return -1;
            if(index===0)return 0;
            const c=stone(i,j,index);
            return c<0?palette.readUIntBE(3*index,3):c;
        });
    }
    return null;
}
