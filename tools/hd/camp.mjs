// SPDX-License-Identifier: GPL-2.0-or-later
// Black Gate campfires, field effects and the loose material on the floor.
// Coordinates are Classic pixels. Lift projects up and left.
import {light,mix} from './portraits.mjs';
import {surface,noise,grain,clamp,bell,oval} from './husbandry.mjs';

const {abs,min,max,sin,cos,hypot,floor,round}=Math;
const heat=[0x531008,0x97200b,0xda3107,0xff5a0a,0xff991c,0xffce39,0xffee7b,0xfffdd7];
function fireColor(t){
    const v=7*clamp(t),k=min(6,floor(v));
    return mix(heat[k],heat[k+1],v-k);
}

// A single glowing frame is held for long stretches. Keep the smooth
// body stable and carry motion along the thin edges of the updrafts.
const tongues=[[-5,8,1.5,0.5],[-3.3,12,2.25,2.4],[-1.2,18.6,2.6,1.4],
    [1.1,14.7,2.1,3.6],[3.7,10.1,2.1,5.1],[5.7,7.2,1.1,3.3]];
function blaze(x,y){
    const h=(31-x-y)*0.707,u=(x-y+2.3)*0.707;
    const wave=0.62*sin(h*0.73+0.47*u)+0.4*sin(h*1.23-u*0.25);
    const grit=noise(x*1.57,y*1.57)-0.5;
    const foot=hypot(u/7.68,(h-1.8)/5.7);
    let body=1.09-foot*0.93,lick=0;
    for(const [root,height,width,p] of tongues){
        const f=clamp((h+1)/height);
        const arc=root*(1-0.16*f)+sin(p+h*0.51)*(0.34+0.82*f)+0.58*wave;
        const r=abs(u-arc)/(0.17+width*(1-f**1.46));
        const flame=1.09-0.44*f-0.61*r-max(0,h-height)*0.84-max(0,-h)*0.38;
        body=max(body,flame);
        lick=max(lick,bell((r-0.58)*7.4)*clamp(1.6-f));
    }
    const ripple=noise(1.35*u,0.58*h)-0.5;
    const c=body+0.12*ripple+0.09*grit;
    const sparks=oval(u+0.06,h-20,0.3,0.67)+oval(u+5.5,h-11,0.28,0.58)
        +oval(u-6.3,h-10,0.31,0.8)+oval(u+2.45,h-17.4,0.29,0.59);
    if(c<0.12&&sparks<0.34)return -1;
    const color=fireColor(0.90*c+0.21*ripple+0.08*wave+sparks);
    if((lick>0.83&&h>0.6&&c>0.27&&c<0.78)||sparks>0.34||abs(c-0.4)<0.012){
        const slot=232+(floor(0.91*h+0.74*wave+ripple+u*0.4)&7);
        return {slot,color};
    }
    return color;
}

function campfire(src,n){
    if(n===5)return (i,j)=>blaze((i+0.5)/8,(j+0.5)/8);
    const bed=surface(src,()=>1,c=>{
        if(n===0)return c===133?0.04:c===158?0.22:c===153?0.64:clamp((133-c)/11);
        if(c>=232&&c<240)return (239-c)/7;
        if(c>=248)return (252-c)/4;
        if(c===0||c>128)return 0;
        return c===23||c===25?0.16:c<9?0.92:c===51?0.81:0.42;
    });
    return (i,j,slot)=>{
        const s=bed(i,j);
        if(!s)return -1;
        const x=(i+0.5)/8,y=(j+0.5)/8;
        const u=x-y,v=x+y;
        const chip=noise(1.61*u,0.73*v)-0.5;
        const speck=grain(i>>1,j>>1)-0.5;
        if(n===0){
            const crack=bell((noise(u*0.72,v*0.47)-0.49)*18);
            const ash=mix(0x171418,0xb9aba0,s.shade+0.33*chip+0.11*speck);
            return light(ash,-24*crack-17*s.slope-16*s.edge);
        }
        const t=s.shade+0.34*chip+0.11*speck+0.12*sin(2.54*u+sin(v));
        const color=fireColor(t);
        if(slot>=232&&slot<240&&abs(chip)<0.18)return {slot,color};
        return mix(0x211411,color,clamp(5*t+0.36));
    };
}

// BG draws the transform-colored fringe first. Leave its pixels open so
// they still pick up the floor under each frame of the field.
function field(src,n){
    const shape=surface(src,c=>c>=240?0:1,c=>
        c===15?1:c===77?0:c===23?0.06:c<=5?1-0.066*c:0.45-(c-38)*0.068);
    return (i,j,index)=>{
        const s=shape(i,j);
        if(!s)return -1;
        const x=(i+0.5)/8-src.left,y=(j+0.5)/8-src.above;
        const u=x-y,v=x+y;
        const curl=noise(0.23*u+0.2*n,0.21*v-0.6*n)-0.5;
        const w=u+2.8*curl+0.45*sin(0.68*v+0.47*u+n);
        const flame=noise(w*0.52,0.18*v-0.5*n);
        const wisps=noise(w*1.1+0.24*v,0.28*v+0.6*n);
        // Adjacent fields overlap. Small specks at a plume's tip must
        // still read as sparks against a brighter flame behind them.
        const tip=clamp((-v-18)/13);
        if(tip>0.6&&s.cover<0.55&&s.slope>0)return -1;
        const t=s.shade+0.47*(flame-0.5)+0.19*(wisps-0.5)-0.20*s.edge
            +tip*(0.2+0.51*s.edge)
            +0.13*bell((flame-0.62)/0.086);
        let color=fireColor(t);
        if(n<5&&index===77)color=mix(0x3347b8,0x95dfff,flame);
        if(n===0)color=mix(0x375cff,0xfffcf4,clamp(t*1.5));
        return color;
    };
}

// Scattered pieces follow the original density mask. The grit between
// them is translucent by coverage, so different floors remain visible.
function scatter(src,id,n,seed,palette){
    const scorch=id===204||id===207;
    const w=src.w*8,h=src.h*8;
    const colors=new Int32Array(w*h).fill(-1);
    const chalk=!scorch&&n>=6;
    for(let j=0;j<src.h;j++)for(let i=0;i<src.w;i++){
        const slot=src.pixels[j*src.w+i];
        if(slot===255)continue;
        const original=palette.readUIntBE(slot*3,3);
        const color=chalk?mix(original,n===6?0xfffcf2:0xedcf9a,0.46):
            mix(scorch?0x211718:0x262124,original,0.29);
        for(let t=0;t<6;t++){
            const k=(j*src.w+i)*41+t*5;
            const hash=m=>grain(k+m,seed);
            const radius=t===0?2.7+1.52*hash(1):0.78+1.32*hash(2);
            const spread=t===0?3.4:12;
            const cx=round(i*8+3.5+spread*(hash(0)-0.5)),cy=round(j*8+3.5+spread*(hash(3)-0.5));
            const m=Math.ceil(radius),tilt=hash(4)-0.5;
            for(let v=-m;v<=m;v++)for(let u=-m;u<=m;u++){
                const x=cx+u,y=cy+v;
                if(x<0||y<0||x>=w||y>=h)continue;
                const a=u/radius,b=(v+tilt*u)/radius;
                if(max(abs(a),1.26*abs(b),abs(a+b)*0.82)>0.97+0.21*hash(u+v))continue;
                const facet=8-a*14-b*22+25*tilt;
                colors[y*w+x]=light(color,scorch?facet*0.29:facet*0.74);
            }
        }
    }
    return (i,j)=>colors[j*w+i];
}

function bedroll(i,j){
    const x=(i+0.5)/8,y=(j+0.5)/8;
    const u=x-12.5,v=y-2.54;
    const a=abs(u),strap=abs(a-4.43);
    const grainy=grain(i,j)-0.5;
    // Two cinches compress the fabric, with the carrying loop behind.
    const edge=hypot(max(0,a-10.44),v*(1+0.14*bell(strap)));
    const loop=abs(hypot(1.23*u,(y-5.14)*1.06)-5.09);
    let color=loop<0.87&&y>2.9?light(0x381d10,52*bell((loop-0.28)/0.28)-36*loop+14*grainy):-1;
    if(edge>2.44)return color;
    const fold=abs(v+0.32+0.18*sin(u*0.68));
    const weave=3.3*cos(x*18)+2.6*sin(y*17)+10*grainy;
    const shade=31*bell(v+0.9)-9*v-21*bell(fold/0.24)-26*bell((a-3.55)/0.57);
    color=light(mix(0x72351c,0xa9572b,noise(x,y)),shade+weave);
    if(a>11.12){
        const r=hypot(1.58*(a-11.65),v);
        color=light(0x733c1c,20*sin(7.6*r+Math.atan2(v,a-11.65))-10*v);
    }
    if(strap<0.87){
        color=light(0x522815,shade*0.48+24*bell((strap-0.58)/0.12)-18*strap);
        if(abs(v)<0.69&&max(strap,abs(v))>0.42)color=light(0xb38543,-42*v-15*strap);
    }
    return mix(color,0x1c100b,clamp(2.28*(edge-1.98)));
}

export function campArt(src,id,n,seed,palette){
    if(id===825)return campfire(src,n);
    if(id===895)return field(src,n);
    if(id===583)return bedroll;
    return scatter(src,id,n,seed,palette);
}
