// SPDX-License-Identifier: GPL-2.0-or-later
import {light,mix} from './portraits.mjs';
import {clamp,noise,grain,bell,oval} from './husbandry.mjs';
const {floor,round,hypot,abs}=Math;

// Overlapping curved scales. Break up the regular rows and stagger the
// glints. u runs across the animal, v along its back towards the tail.
export function scales(u,v) {
    const x=u/2.38+0.31*noise(u*0.32,v*0.28);
    const y=v/1.71+0.38*noise(u*0.18+7,v*0.24);
    const row=floor(y);
    const offset=x+row*0.5;
    const d=offset-round(offset),t=y-row+0.99*d*d;
    const fleck=grain(round(offset),row);
    const join=t-1;
    return (fleck-0.5)*17+17*bell((join+0.16)/0.125)
        -30*bell(join/0.096)-16*bell((abs(d)-0.5)/0.075)*bell((t-0.53)/0.34)
        +26*fleck*oval(d+0.13,t-0.45,0.19,0.22)+9*(noise(4.6*u,4.6*v)-0.5);
}

export const ruby=[0x2c0b16,0xac1020,0xff6840];
export const jade=[0x081c17,0x18832a,0x8ce04a];
export const moss=[0x111d0d,0x307e20,0xa4d942];
export const marine=[0x05251e,0x108039,0xaaf567];
export const gold=[0x45200d,0xc27b18,0xffec8d];

export function ramp([low,mid,high],t) {
    return t<0.54?mix(low,mid,t/0.54):mix(mid,high,(t-0.54)/0.46);
}

// Sockets are located from the original eye pixels, independently of
// the torso. Pitch the lids even on very small, foreshortened heads.
export function slit(c,x,y,w,h,green=false) {
    const u=x/w,v=y/h,d=hypot(u,v*(1+0.52*u*u));
    if(d>1.98) return c;
    if(d>1) return light(c,47*oval(u,v+1.37,0.97,0.34)-48*bell((d-1.12)/0.22));
    if(d>0.79) return 0x150e0d;
    const iris=green?0x70ec42:0xff5726;
    c=mix(0x411207,iris,clamp(0.98-0.55*d*d+0.38*v));
    c=mix(c,green?0xdfff79:0xffc749,oval(u,v-0.38,0.66,0.34));
    if(abs(u)<0.16*(1-v*v)) c=0x140e0e;
    return mix(c,0xfff9e0,clamp(1.65-5*hypot(u+0.22,v+0.28)));
}

// Teardrop nostrils and a bevel on either side of the muzzle.
export function snout(c,x,y,width) {
    const u=abs(x)/width;
    if(u>1.6||abs(y)>1.91) return c;
    const v=y+0.48*(u-0.75);
    c=light(c,36*oval(u-0.82,v+0.24,0.44,0.67)+24*oval(x,y,0.7,1.18));
    return mix(c,0x200f12,clamp(1.63-hypot((u-0.78)/0.235,v/0.62)));
}
