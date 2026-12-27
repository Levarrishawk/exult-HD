// SPDX-License-Identifier: GPL-2.0-or-later
// Black Gate cave floor 63.15 is an unused black tile. Shapes 5 and
// 52–62 include individual pebbles as well as both banks of each seam.
import {brush} from './materials.mjs';
import {noise} from './terrain.mjs';

const seq=n=>Array.from({length:n},(_,i)=>i);
export const caveFloors=new Map([[5,seq(16)],...seq(15).map(i=>[49+i,seq(i<3?32:i===14?15:16)])]);
export const caveSpan=16;
const size=caveSpan*32,mask=size-1;
const {min,max,sin,cos,hypot,abs,exp,round,floor}=Math;
const clamp=(v,lo=0,hi=1)=>min(hi,max(lo,v));
const bell=v=>exp(-v*v);
const wrap=(x,y)=>(y&mask)*size+(x&mask);

// Build a pair of seamless height fields. In both materials the light
// catches the upper lip of breaks and falls off across the lower side.
function geology(){
    const rng=brush(0x5a4c102f);
    const bed=noise(size,7,rng),drift=noise(size,13,rng),fault=noise(size,9,rng);
    const talus=noise(size,28,rng),wear=noise(size,53,rng),sand=noise(size,132,rng);
    const grain=noise(size,235,rng),crack=noise(size,5,rng);
    const field=()=>new Float32Array(size*size);
    const soil=field(),stone=field(),split=field(),jitter=field(),quartz=field();
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
        const k=wrap(x,y),s=sand(x,y),dust=grain(x,y),grit=rng()-0.5;
        const a=talus(x,y),b=wear(x,y),low=bed(x,y),mid=drift(x,y);
        const u=x+11*mid+3.4*a+1.45*b+0.72*s;
        const v=y+9*low+4.7*talus(y,-x)+1.6*wear(y,x)+0.87*s;
        const layer=fault(u,v+u)*0.78+0.19*talus(v,u)+0.056*b+0.019*dust;
        const line=crack(u,v)+0.11*fault(v,u)+0.065*a+0.031*b+0.018*s;
        const joint=clamp((0.65+drift(x+83,y-64))*1.1);
        const fissure=bell(line/0.022)*joint;
        const flake=bell(layer/0.069)*clamp(0.48+low+0.34*b);
        const texture=0.52*s+0.64*dust+0.88*grit;
        stone[k]=1.54*low+1.04*mid+0.83*a+0.79*b+texture-3.48*flake-5.02*fissure
            +0.8*sin(10*layer+1.6*mid)+0.7*bell((layer-0.118)/0.082);
        soil[k]=1.39*low+1.51*mid+0.94*a+0.7*b+1.36*texture
            -0.63*flake-1.7*fissure-1.13*bell((drift(u,v)-0.49)/0.16);
        split[k]=0.11*s+0.12*b+0.17*grit;
        jitter[k]=0.28*grit+0.24*dust;
        quartz[k]=bell((layer+0.21)/0.018)*clamp((mid-0.14)*2.2);
    }
    function relief(src,base,steep){
        const result=field();
        for(let y=0;y<size;y++)for(let x=0;x<size;x++){
            const k=wrap(x,y);
            const slope=src[wrap(x+1,y+1)]-src[wrap(x-1,y-1)];
            result[k]=base+src[k]+clamp(steep*slope,-2.7,2.4);
        }
        return result;
    }
    // Keep relief in fine steps until the final palette lookup.
    const gray=relief(stone,161.03,0.51),brown=relief(soil,41.48,0.53);
    for(let k=0;k<gray.length;k++)gray[k]+=3.52*quartz[k];

    // Clusters of chips, with a separate lip, facet and contact shadow.
    // Wrap both axes so a chip can straddle a tile or chunk boundary.
    for(let i=0;i<128;i++){
        const x0=rng()*size,y0=rng()*size,spread=4+25*rng(),amount=4+floor(16*rng());
        for(let j=0;j<amount;j++){
            const x=round(x0+spread*(rng()-rng())),y=round(y0+spread*(rng()-rng()));
            const radius=0.57+3.73*rng()**5,w=radius*(1+0.58*rng()),h=radius*(0.48+0.43*rng());
            const tilt=1.7*rng()-0.85,c=cos(tilt),s=sin(tilt),value=rng()*3.16-1.33;
            const m=Math.ceil(w+2);
            for(let b=-m;b<=m;b++)for(let a=-m;a<=m;a++){
                const k=wrap(x+a,y+b);
                const u=(a*c+b*s)/w,v=(b*c-a*s)/h;
                const d=max(hypot(u+0.16*v,v)*0.9,abs(0.61*u-0.97*v),abs(u+0.25*v));
                if(d>1.57)continue;
                const shade=d<1?value+0.91-1.84*v-1.54*u+1.4*bell((v+0.43)/0.24):
                    -clamp((1.56-d)*2.6)*clamp(0.56+0.56*v+0.43*u)*3.51;
                gray[k]+=shade;
                brown[k]+=1.42*shade;
            }
        }
    }
    return {gray,brown,jitter,split};
}

let fields;
export function caveGround({pixels},n,seed=0x3351){
    const {gray,brown,jitter,split}=fields??=geology();
    const material=new Float32Array(1024),light=new Float32Array(1024);
    const at=(i,j)=>pixels[clamp(j,0,7)*8+clamp(i,0,7)];
    for(let y=0;y<32;y++)for(let x=0;x<32;x++){
        const q=y*32+x,u=(x-1.5)/4,v=(y-1.5)/4,a=floor(u),b=floor(v);
        const fade=clamp(min(x,y,31-x,31-y)/4);
        for(let j=b;j<=b+1;j++)for(let i=a;i<=a+1;i++){
            const ink=at(i,j),weight=(1-abs(u-i))*(1-abs(v-j)),rock=ink<134;
            if(rock)material[q]+=weight;
            light[q]+=fade*weight*(rock?(125-ink)*0.78:(144-ink)*1.17);
        }
    }
    // The small gray islands in the umber tiles are loose stones.
    // Model their crown and contact shadow from the source contours.
    const rng=brush(seed),shape=noise(32,9,rng);
    const coverage=(x,y)=>material[clamp(y,0,31)*32+clamp(x,0,31)];
    for(let y=0;y<32;y++)for(let x=0;x<32;x++){
        const q=y*32+x,f=clamp(min(x,y,31-x,31-y)/3);
        const upper=coverage(x-2,y-3),lower=coverage(x+2,y+3);
        light[q]+=f*(0.64*shape(x,y)+0.7*(rng()-0.5));
        if(material[q]>=0.5){
            light[q]+=3.2*(lower-upper)-2.86*(1-lower);
        }else light[q]-=4.8*upper;
    }
    return (x,y)=>{
        const k=wrap(x,y),q=(y&31)*32+(x&31);
        const v=material[q],edge=v+split[k]*4*v*(1-v);
        const t=light[q]+jitter[k];
        // Translucent cave mouths apply XFORM.TBL directly to these indices.
        // Use the actual slate and umber slots even in full daylight.
        if(edge>=0.5){
            const value=gray[k]+t-0.97*bell((edge-0.57)/0.09);
            return clamp(round(125.23-(value-161)*0.53),118,133);
        }
        const value=brown[k]+t-3.14*bell((edge-0.38)/0.17);
        return clamp(round(144-(value-41.48)*0.39),137,147);
    };
}
