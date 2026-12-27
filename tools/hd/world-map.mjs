// SPDX-License-Identifier: GPL-2.0-or-later
// Britannia, sprite 22. Work in original chart coordinates. In particular
// the live party marker in Paint_map must remain on the same street.
import {light,mix} from './portraits.mjs';

const {min,max,abs,exp,cos,sin,hypot,floor,atan2,PI}=Math;
const bell=(x,w)=>exp(-((x/w)**2));
const sat=t=>min(1,max(0,t));
const water=k=>k>=77&&k<=84;
const brass=[0x4e240f,0xc48328,0xffed96];
const tone=([a,b,c],v)=>v<.5?mix(a,b,2*v):mix(b,c,2*v-1);
const compass=(x,y)=>hypot(x-174.5,y-24.5)<13.2||
    x>157&&x<192&&y>=22&&y<27||x>=172&&x<177&&y>=7&&y<43;
const banner=(x,y)=>x>=84&&x<157&&y>=99&&y<111;

// Distance to a stroke in the original grid, joining diagonal corners
// only when neither adjacent cell supplies the bend.
export function lettering(source,ink){
    const {pixels,w,h}=source;
    const hit=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&ink(pixels[y*w+x],x,y);
    return (x,y)=>{
        let best=4;
        for(let b=floor(y)-1;b<=floor(y)+1;b++)for(let a=floor(x)-1;a<=floor(x)+1;a++){
            if(!hit(a,b))continue;
            const u=abs(x-a-.5),v=abs(y-b-.5);
            const dx=x<a+.5?-1:1,dy=y<b+.5?-1:1;
            const h=hit(a+dx,b),k=hit(a,b+dy);
            best=min(best,u*u+v*v);
            if(h&&u<=1)best=min(best,v*v);
            if(k&&v<=1)best=min(best,u*u);
            if(!h&&!k&&hit(a+dx,b+dy)&&u+v<=2)best=min(best,(u-v)**2*.5);
        }
        return Math.sqrt(best);
    };
}


// The compass and ribbon are printed over the water. Exclude their ink
// and the alternating chart border from the distance to the shore.
function coastline({pixels,w,h}){
    const dist=Float32Array.from(pixels,(k,i)=>{
        const x=i%w+.5,y=floor(i/w)+.5;
        return water(k)||x<5||x>=w-5||y<5||y>=h-3||compass(x,y)||
            banner(x,y)&&(k<=14||k===144||k===143)?20:0;
    });
    for(let dir of [1,-1]){
        for(let j=0;j<h;j++)for(let i=0;i<w;i++){
            const x=dir>0?i:w-1-i,y=dir>0?j:h-1-j,p=y*w+x;
            if(i)dist[p]=min(dist[p],dist[p-dir]+1);
            if(j){
                const prev=p-w*dir;
                dist[p]=min(dist[p],dist[prev]+1);
                if(x>0)dist[p]=min(dist[p],dist[prev-1]+1.414);
                if(x+1<w)dist[p]=min(dist[p],dist[prev+1]+1.414);
            }
        }
    }
    return dist;
}

function rose(x,y,runic){
    const a=x-174.5,b=y-24.5,r=hypot(a,b);
    if(r>12.62){
        const d=runic(x,y);
        if(d>.58)return;
        return mix(0x371709,0xf3c96a,sat((.48-d)*9));
    }
    const angle=atan2(b,a);
    const tick=cos(angle*48);
    const brassLight=.51-.29*sin(angle+.72);
    if(r>12.16||r>10.29&&r<10.53)return 0x45210d;
    if(r>10.4)return tone(brass,brassLight+.16*cos(5*r)-.35*max(tick,0)**5);
    if(r<2.51)return r>2.04?0x5e2d0e:tone(brass,.76-.16*(a+b));
    if(r<3.65)return r>3.27?0x34140b:tone(brass,brassLight);
    const t=angle*4/PI,sector=Math.round(t),theta=(t-sector)*PI/4;
    const length=(sector&1)?8.63:11.56;
    const side=sin(theta)*r,tip=abs(side)-(length-cos(theta)*r)*.271;
    if(tip<.19&&r<length){
        if(tip>-.14)return 0x411f0f;
        return tone(brass,(side>0?.26:.81)+.14*cos(.72*r)+.13*bell(side,.35));
    }
    return light(0xd9bd8d,12*sin(16*angle)-21*bell(r-10,.57)-19*bell(r-4,.7));
}

function ribbon(x,y,runic){
    const u=abs(x-120.5),v=y-104.5;
    if(u<=23.6&&abs(v)<=5.47){
        const d=runic(x,y+.1);
        if(d<.48)return mix(0x331209,0x6e3414,d*1.24);
        if(d<.7)return light(0xffe594,-68*(d-.48));
        if(abs(v)>5.05||u>23.21)return 0x66300d;
        return tone(brass,.68+.1*cos(.24*x)+.17*bell(v+4.5,.53)-.12*bell(v-4.45,.6)
            -.18*bell(u-22.8,1.6)+.04*sin(x*2));
    }
    if(u>23&&u<29.2&&v> -5.5&&v<6.48){
        const fold=u<26?-1:1;
        return tone(brass,.43+.29*fold+.2*sin(2.41*u)-.31*bell(v-5.36,.55));
    }
    if(u>27&&u<31.5+abs(v-.8)*.87&&abs(v-.8)<5.29)
        return tone(brass,.27+.16*cos(.66*v)+.28*bell(v+3.95,.36));
}

function binding(x,y,w,h){
    const a=min(x,w-x),b=min(y,h-y),v=min(a,b);
    if(v>=4.6)return;
    const along=a<b?y:x;
    if(v<.55||v>4.14)return 0x372011;
    if(v<1.01||v>3.55)return tone(brass,.58+.23*sin(along*.41)+.13*cos(v*7));
    const stripe=(along+1)%24;
    if(stripe<.42||abs(stripe-10.6)<.22)return 0x341f18;
    let c=stripe<10.6?0xcdb697:0x623b24;
    if(max(a,b)<5.1)return tone(brass,.48+.45*bell(hypot(a-2.42,b-2.42),1.35));
    return light(c,19*bell(v-1.28,.5)-26*bell(v-3.35,.72)+4*cos(11*v+along));
}

function ocean(x,y,d){
    const swell=.21*sin(x*.53+y*.11)+.11*cos(x*1.05+y*.14);
    const wave=y+swell+.45*cos(x*.17-y*.18);
    const glint=bell(wave%2.35-1,.16)*max(0,sin(x*1.01+.38*y)+.2);
    const c=mix(0x122085,0x153bd3,.65+.22*sin(.061*x+.033*y)+.12*cos(.083*y)+.08*cos(.27*y));
    const line=d+.14*sin(x*1.56+y*.48);
    const tide=.51*bell(line-1.15,.61)+.26*bell(line-2.65,.18)+.13*bell(line-4.35,.21);
    return light(mix(c,0x78d9f4,tide),glint*19+1.9*cos(wave*5.3));
}

// Sample the terrain ramps separately so the blue ocean never bleeds
// into a snowy ridge or buries a one-cell road or island.
export function britannia(src,palette){
    const {pixels:p,w,h}=src;
    const runic=lettering(src,(k,x,y)=>k===14&&(compass(x+.5,y+.5)||banner(x+.5,y+.5)));
    const dist=coastline(src),pal=Array.from({length:256},(_,i)=>palette.readUIntBE(i*3,3));
    return (i,j,k)=>{
        const x=(i+.5)/8,y=(j+.5)/8;
        const edge=binding(x,y,w,h);
        if(edge!==undefined)return edge;
        if(k===255)return -1;
        if(compass(x,y)){
            const c=rose(x,y,runic);
            if(c!==undefined)return c;
        }
        if(banner(x,y)){
            const c=ribbon(x,y,runic);
            if(c!==undefined)return c;
        }
        const a=floor(x-.5),b=floor(y-.5),dx=x-a-.5,dy=y-b-.5;
        let d=0,land=0,r=0,g=0,blue=0,forest=0,rock=0,sand=0,road=0;
        for(let v=0;v<=1;v++)for(let u=0;u<=1;u++){
            const n=(b+v)*w+a+u,t=(u?dx:1-dx)*(v?dy:1-dy);
            d+=dist[n]*t;
            if(dist[n]!==0)continue;
            const index=p[n],c=pal[index];
            r+=(c>>16)*t;g+=((c>>8)&255)*t;blue+=(c&255)*t;
            land+=t;
            if(index>=168&&index<=173)forest+=t;
            if(index>=118&&index<133)rock+=t;
            if(index===138||index===139)sand+=t;
            if(index===157||index===156||index===216)road+=t;
        }
        if(land<.505){
            const c=ocean(x,y,d);
            return mix(c,0x0c2344,sat((land-.34)*3));
        }
        r/=land;g/=land;blue/=land;
        let c=(Math.round(r)<<16)|(Math.round(g)<<8)|Math.round(blue);
        const grain=3*sin(x*11+.93*y)*sin(y*12.6)+2.2*cos(7.9*x-6.1*y);
        if(forest>.08){
            // Scatter tiny crowns with separate sunlit and shadowed sides.
            // Keep them tied to the chart, including where forest meets road.
            let relief=0;
            for(let v=floor(y/1.32)-1;v<=floor(y/1.32)+1;v++){
                const a=x/1.46+.47*(v&1),u=floor(a);
                const seed=Math.imul(u+119*v,1597334677)>>>0;
                const cx=(a-.28-(seed&255)*.00172)*1.46;
                const cy=y-(v+.23+((seed>>8)&255)*.002)*1.32;
                const crown=hypot(cx,cy)-.47-.17*((seed>>16)&7)/7;
                const spot=bell(crown+.47,.44);
                relief+=spot*(7-21*(cx+cy))-10*bell(crown,.13);
            }
            c=mix(c,light(mix(0x142b0f,0x9da554,(g-44)/77),relief*1.27),.89*forest);
        }
        if(rock>.09){
            const ridge=x+.61*y+.62*sin(.75*y+.13*x)+.2*sin(1.68*x-.33*y)+.25*cos(1.13*y+1.51*x);
            const cut=sin(ridge*3.73)*(.73+.42*cos(.56*x+.14*y))+.41*sin(9*ridge+.54*y);
            const snow=sat((r-138)/65+.12*cut);
            let stone=mix(0x423738,0xb6b1a7,(r-62)/91);
            stone=light(stone,13*cut-12*bell(cut+.93,.35)+6*cos(2.87*x+1.41*y));
            c=mix(c,mix(stone,0xfff9e9,snow),rock);
        }
        if(sand>.1){
            const dune=y+.7*cos(.57*x+.28*y)+.8*cos(.44*y+.31*x);
            c=light(c,sand*(8+12*cos(dune*2.78)-9*bell(sin(dune*2.78)-.83,.17)));
        }
        if(road>.16)c=mix(c,0xc7a074,bell(road-.95,.32)*.55);
        c=light(c,grain-32*bell(land-.55,.15));
        return mix(0x2a231d,c,sat((land-.49)*4.31));
    };
}
