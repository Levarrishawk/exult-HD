// SPDX-License-Identifier: GPL-2.0-or-later
// Shared world sprites. Leave the flour and meal on 224.6–7 to trade.mjs.
import {surface,noise,grain,clamp,bell,oval} from './husbandry.mjs';
import {light,mix} from './portraits.mjs';
import {campArt} from './camp.mjs';

const {min,max,abs,sin,cos,hypot,atan2,floor,round,PI}=Math;
export const dungeonProps=new Map([
    [583,1],[825,9],[895,16],[204,4],[207,4],[209,8],[224,6],
    [410,4],[411,4],[815,5],[914,1],[915,4],[415,32],
    [418,7],[960,3],[993,4],[728,5],[184,4],[780,8],[794,20]
]);

export function propSurface(id,n){
    if(!(n<dungeonProps.get(id)))return;
    if(id===825&&n!==0)return 'lit';
    // Draw the translucent fire field over its own XFORM fringe.
    if(id===895)return 'glass';
    return 'solid';
}
const ramp=(a,b,c,t)=>t<0.5?mix(a,b,2*t):mix(b,c,2*t-1);
const seam=(t,r)=>bell(t/r);
const wear=(x,y)=>9*(noise(x*2.3,y*2.3)-0.5)+13*(noise(x*0.57,y*0.57)-0.5);
function rivet(base,x,y,r){
    const d=hypot(x,y)/r;
    if(d>1.35)return base;
    if(d>1)return mix(base,0x190f0a,(1.35-d)*2.7);
    return light(0x997760,-44*(x+y)/r-34*d+87*oval(x/r+0.25,y/r+0.36,0.38,0.27));
}

function machine(x,y,s,n){
    const t=s.shade;
    const grain=wear(x,y),u=y-0.52*x;
    const shade=15*grain/10-16*s.slope-13*s.boundary;
    let color;
    if(s.mat===3){
        // The teeth advance while the heavy bronze frame stays fixed.
        const drum=(y+0.28*x+0.08*sin(x*0.76))*0.635+0.5*PI*n;
        const land=sin(drum),shiny=seam(land-0.57,0.22);
        const scuff=noise(0.35*x,4.63*y)-0.5;
        const band=sin((x-0.4*y)*0.85);
        color=ramp(0x282526,0x787779,0xdbd8c8,t-0.1+0.13*land-0.22*s.boundary);
        color=light(color,47*shiny+33*scuff-57*seam(land+0.83,0.24)
            -44*seam(band,0.14)+27*seam(band-0.23,0.12)+14*cos(x*0.42));
    }else if(s.mat===4){
        color=ramp(0x3b2315,0xa4763e,0xf8cd87,t);
        color=light(color,19*sin(u*6.6)+9*cos(1.57*x));
    }else if(s.mat===5){
        color=light(0xb09178,16*sin(y*1.24)+6*cos(x*1.8));
    }else{
        color=s.mat===2?0x23160f:ramp(0x261913,0x764834,0xcc9a6b,t);
        const streak=noise(x*0.38,u*3.46);
        color=light(color,24*(streak-0.5)+14*seam(streak-0.7,0.06));
    }
    color=light(color,shade);
    const a=x-20.6,b=y-47.1-0.32*a;
    const r=hypot(a/12.7,b/5.94),theta=atan2(b/5.94,a/12.7);
    if(r<1.07){
        color=light(0x4f362b,grain-2*b+24*seam(r-0.95,0.045)
            -28*seam(r-0.86,0.055)-24*seam(r-0.37,0.04));
        const k=round(theta*5/PI)*PI/5;
        color=rivet(color,a-9.26*cos(k),b-4.18*sin(k),0.62);
        if(r<0.32)color=light(0x85563a,-8*b-5*a+23*seam(r-0.27,0.043));
        if(r<0.16)color=light(0x221511,5*a+8*b);
    }
    if(y>52)color=rivet(color,x-57.2,y-55.5,1.15);
    if((y>34||y<10)&&x>7&&x<21){
        const b=y>34?y-36.2:y-4.3;
        for(const k of [10.3,18.6])color=rivet(color,x-k,b,0.66);
    }
    return mix(color,0x1e120c,s.edge*0.89);
}

function belt(x,y,s,n){
    if(y>=9&&x<55.9){
        const u=((x+4)%24)-11.4,v=y-10.58;
        const d=hypot(u/4.1,v/1.82);
        if(d<=1.09){
            const angle=atan2(v*2,u)-n*PI/8;
            const c=light(0x493026,-12*v+15*cos(8*angle)+39*seam(d-0.77,0.1));
            return rivet(c,u,v,0.76);
        }
        return light(0x53382c,35*seam(y-9.48,0.22)-22*seam(y-11.76,0.4)+wear(x,y));
    }
    if(x>59.43||y<0.61)return 0x271912;
    const u=x-8*n;
    const joint=((u+44)%32+32)%32;
    const dist=min(joint,32-joint);
    const rough=wear(u,y)+8*sin(y*17)+9*(noise(u*1.41,y*9)-0.45);
    const crimp=abs(y-4.97);
    let color=light(0xb49885,rough+26*seam(x-56,1.1)-25*seam(x-59.3,1.27)
        -43*seam(dist,0.29)-21*seam(crimp-4,0.42)+18*seam(crimp-3.45,0.2));
    if(dist<0.85)color=light(color,27*seam(y%1-0.5,0.23));
    if(crimp>3.77)color=mix(color,0x38271f,clamp((crimp-3.77)*1.8));
    return light(color,-18*s.edge);
}

// Interrupt only the froth in the source. The original blue square around
// each splash would otherwise cover the moving, world-aligned water.
function spray(src,id,n){
    const foam=surface(src,()=>1,c=>c>=224?1:clamp((80-c)/7));
    const spring=id===780;
    return (i,j)=>{
        const x=(i+0.5)/8,y=(j+0.5)/8;
        const u=x-src.w*0.5,v=y-src.h*0.5;
        const s=foam(i,j);
        if(!s)return -1;
        const phase=n*PI/(spring?4:2);
        const r=hypot(u,v)+0.27*sin(0.77*u+phase)+0.17*cos(1.1*v);
        const ripple=spring?seam(r-1.15-0.83*n,0.27)*0.29:0;
        const chop=noise(2*x,2*y+n)-0.5;
        const wave=sin(3.66*r-phase+4*noise(x*0.35,y*0.32));
        const fade=clamp(min(x,y,src.w-x,src.h-y)/(spring?1.4:4.5));
        const t=(s.shade*(0.84+chop*0.85+0.34*wave)+ripple)*fade;
        if(t<0.115)return -1;
        const color=ramp(0x124369,0x58b6c7,0xf4ffff,t);
        if(t>0.57&&wave>0.85)return {slot:224+((round(2*r)+n)&7),color};
        return color;
    };
}

// The live blue glints on submerged objects change with each of the four
// poses. The blue painted behind the rocks and branches is open water.
function flotsam(src,n){
    const shape=surface(src,c=>c>=224?3:c>=73&&c<=87?0:1,c=>{
        if(c>=224)return (231-c)/7;
        if(c===0)return 0;
        if(n<4||n>=12&&n<16)return (148-c)/12;
        if(n>=16)return (208-c)/9;
        return (132-c)/14;
    });
    return (i,j)=>{
        const s=shape(i,j);
        if(!s)return -1;
        const x=(i+0.5)/8,y=(j+0.5)/8;
        if(s.mat===3){
            const t=clamp(s.shade+0.21*sin(1.28*(x-y)));
            const color=mix(0x287daa,0xdafaff,t);
            if(t>0.42&&s.cover>0.53)return {slot:224+(floor(7.8*(1-t)+n)&7),color};
            return color;
        }
        const t=clamp(s.shade-0.12*s.slope);
        let color;
        if(n<4||n>=12&&n<16){
            const u=(n%2?y-x:y+x)*2.7;
            color=light(ramp(0x23140a,0x754022,0xde9f57,t),12*sin(u+3*noise(x,y)));
        }else if(n>=16){
            const ridge=(n%2?x+y:x-y)+0.71*sin((x+y)*1.3);
            const leaf=t+0.16*sin(ridge*3.2)-0.19*seam(ridge%1.8,0.21);
            color=ramp(0x101b09,0x557b22,0xdae45a,leaf);
        }
        else color=ramp(0x303842,0x77848b,0xdbdcd5,t);
        return light(color,wear(x,y)-16*s.edge);
    };
}

function fossil(x,y,s,n){
    const crack=noise(x*0.21+0.09*sin(3*y),y*0.32+0.07*cos(4*x));
    const chalk=noise(x*0.74,y*0.78);
    const pore=noise(x*3.2,y*3.2);
    const ridge=0.12*sin(0.83*x-0.62*y+1.5*chalk);
    let tone=s.shade+0.32*ridge;
    if(n===0){
        // Crest, paired openings and the swept lower jaw.
        const crest=x-21.6-0.28*sin(y*0.73)-0.22*sin(2.8*y);
        tone+=oval(x-21,y-22,4,12)*(0.12*seam(crest+0.84,0.56)-0.31*seam(crest,0.46));
        tone-=0.21*oval(x-30,y-35+0.49*(x-30),4,1.15)+0.19*oval(x-10,y-31-0.72*(x-10),3.2,1.25);
    }else if(n<3){
        const jaw=y-36.7+0.26*(x-18);
        tone-=0.25*oval(x-20,jaw,9,2.6)+0.29*oval(x-28,y-53,4.6,3.7);
        tone+=0.12*oval(x-18,jaw-4,7,2.5)*sin(2.54*x+0.45*jaw);
    }
    const color=ramp(0x100b0c,0x936e58,0xffe7cb,1.18*tone-0.07);
    const split=seam(crack-0.48,0.026)*clamp(3*(chalk-0.36));
    return light(color,16*(chalk-0.5)+9*(pore-0.5)+6*sin(1.7*x-2.3*y+2*chalk)
        -23*split-18*seam(pore-0.15,0.08)-23*s.slope-12*s.boundary);
}

function cap(x,y,s,src){
    const u=(x/src.w-0.49)*2,v=(y/src.h-0.56)*2;
    const angle=atan2(v,u),d=hypot(u,v);
    const fleck=noise(x*1.62,y*1.56);
    const blush=noise(x*0.38,y*0.37);
    const streak=noise(angle*17,d*5)-0.5;
    const tissue=ramp(0x59301f,0xae7351,0xffebd7,s.shade);
    const pink=clamp((blush-0.61)*3.8+0.48*streak)*clamp(1.25-d);
    const color=mix(tissue,0xd66d54,pink*0.63);
    return light(color,19*streak*d+13*(fleck-0.5)+22*seam(fleck-0.88,0.065)
        +19*oval(u+0.29,v+0.45,0.32,0.22)-15*s.slope-16*clamp(v));
}

function ore(x,y,s,id){
    const a=0.73*x+0.42*y,b=0.86*y-0.47*x;
    const grain=noise(1.72*x,1.72*y);
    const facet=sin(3.3*floor(a*0.77)+1.47*floor(b*0.91));
    const d=min(abs(a%1.31),abs(b%1.1));
    const t=s.shade+0.114*facet+0.18*(grain-0.5)-0.074*s.slope;
    const color=id===914?ramp(0x0f0c13,0x302d36,0x97837b,t):
        id===728?ramp(0x2f307a,0x777cda,0xf4f4ff,t):
            ramp(0x2e2520,0x8b7f73,0xd9d5c6,t);
    return light(color,(id===914?25:43)*seam(d,0.075)*clamp(facet+0.2)-13*s.boundary);
}

export function dungeonArt(src,id,n,seed,palette){
    if([583,825,895,204,207,209,224].includes(id))return campArt(src,id,n,seed,palette);
    if(id===184||id===780)return spray(src,id,n);
    if(id===794)return flotsam(src,n);
    const classify=c=>{
        if(c===0)return 2;
        if(id===410){
            if(c>=118&&c<=133)return 3;
            if(c>=134&&c<=147)return 4;
            if(c>=209)return 5;
        }
        return 1;
    };
    const luminance=c=>(palette[3*c]+2*palette[3*c+1]+palette[3*c+2])/4;
    const shape=surface(src,classify,c=>luminance(c)/(id===914?158:id===410?242:255));
    return (i,j,index)=>{
        const s=shape(i,j);
        if(!s)return -1;
        const x=(i+0.5)/8,y=(j+0.5)/8;
        if(id===410)return machine(x+63-src.w,y,s,n);
        if(id===411)return belt(x,y,s,n);
        if(s.mat===2)return light(0x19100d,wear(x,y)*0.65);
        let color;
        if(id===418)color=fossil(x,y,s,n);
        else if(id===960||id===993)color=cap(x,y,s,src);
        else if(id===415&&!(n>=21&&n<=27)){
            const c=index===255?0x594531:palette.readUIntBE(index*3,3);
            color=light(c,wear(x,y)-17*s.slope-11*s.boundary+14*sin(2.4*(x-y)));
        }else color=ore(x,y,s,id);
        return mix(color,0x231815,s.edge*0.88);
    };
}
