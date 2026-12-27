// SPDX-License-Identifier: GPL-2.0-or-later
// Select individual frames. Solid black cutaways, snow caps and
// unrelated building materials on the same shapes stay in Classic.
import {light,mix} from './portraits.mjs';
import {noise,clamp,bell} from './husbandry.mjs';

const seq=n=>Array.from({length:n},(_,i)=>i);
export const cavernFrames=new Map([
    [151,[6,7,9]],[152,[6,7,13]],
    [195,seq(8)],[196,seq(4)],[197,seq(2)],[395,seq(8)],[396,seq(8)],
    [931,[0]],[959,[0]],[694,[0,1]],
    [279,[0,1,3,4,5]],[389,seq(8)],[390,[0,1,2,4,5,6,8,9,10,12]],[391,seq(6)],
    [531,[0,1,3,4,5,6]],[905,[0,1,4,5]],[924,[0,1,4,5]],[925,seq(6)],[928,[0,1,3,4,5]],
    [393,[0,2,3,5,6,8,9,10,12,13,14]],
    [404,seq(4)],
    [939,[0,1,4,5]],[940,[0,1,4,5,6,7]],[943,[0,1,4,5,6]],
    [953,[0,1,4,5]],[972,[0,1,4,5]],[980,[0,1,4,5,6]]
]);

const {sin,cos,abs,min,max,floor,round}=Math;
const tone=(a,b,c,t)=>t<0.5?mix(a,b,2*t):mix(b,c,2*t-1);
const rock=1,clay=2,moss=3,comb=4,wood=5;
function mineral(k,hive){
    if(k===255||k===0)return 0;
    if(k<=14)return hive?comb:clay;
    if(k===46||k>=136&&k<=147)return clay;
    if(k>=109&&k<=116)return wood;
    if(k===66||k>=163)return moss;
    return rock;
}

// A pair of offset lattices inscribed with hexagons. The cells run
// along the projected wall and share a wax lip with their neighbors.
function honey(x,y,t){
    const a=x/11.4+0.07*noise(x*0.091,y*0.084),b=y/9.7+0.094*noise(y*0.13,x*0.1);
    const h=1.7320508;
    let r=10,u=0,v=0,key=0;
    for(let i=0;i<2;i++){
        const j=round(a-i*0.5)+i*0.5,k=(round(b/h-i*0.5)+i*0.5)*h;
        const p=a-j,q=b-k,d=max(abs(p),0.5*abs(p)+0.8660254*abs(q));
        if(d<r){r=d;u=p;v=q;key=noise(j*3.61,k*3.34)}
    }
    const cap=key>0.68;
    const z=cap?0.81-0.4*r:0.34+0.46*key+0.23*v+0.11*u-0.31*bell((r-0.347)/0.11);
    const rim=bell((r-0.455)/0.057);
    const base=tone(0x421707,0xcf750a,0xffed8d,z+0.72*(t-0.63));
    const shine=bell((u+0.16)/0.14)*bell((v+0.22)/0.062);
    return light(mix(base,0xffda5f,rim*0.88),93*shine-51*(u+v)*rim+17*sin(2.6*x+y*0.6)*rim);
}

function plank(x,y,t){
    const a=(x+y)*0.707,b=(y-x)*0.707;
    const knot=3.8*bell((a-4)/9)*sin(b*0.36);
    const grain=b+knot+1.7*noise(a/32,b/5);
    const line=abs(b-17*round(b/17));
    const c=tone(0x1f100e,0x916147,0xd2a581,t*1.2+0.12+0.064*sin(grain*2.31));
    return light(c,9*cos(grain*4.7)+22*bell((line-1.65)/0.63)-41*bell(line/0.81));
}

// Use the original painted relief as a guide. The fine strata follow
// the grain on each of the two wall faces, broken by transverse joints.
function relief(kind,u,v,t,grain,chip){
    const a=noise(u/19,v/42),b=noise(u/6,v/12),d=noise(v/4,u/3);
    const across=u+6*(a-0.5)+2.6*(b-0.5)+1.1*(d-0.5)+grain*0.49;
    const along=v+4*(b-0.5)+2.1*(d-0.5);
    const seam=noise(across/11,along/38)-0.53;
    const joint=noise(along/20,across/31)-0.46;
    const ledge=bell((seam+0.077)/0.055)-1.72*bell(seam/0.041);
    const vein=bell((joint+0.041)/0.032)-1.65*bell(joint/0.027);
    const band=sin(1.1*across+5.6*b+0.042*along);
    const broken=clamp(1.84*(noise(u/36,v/22)-0.27));
    const ripple=noise(across*0.54,along*0.21)-0.5;
    const plate=noise(across/4.2+grain*0.12,along/10+chip*0.17)-0.46;
    const facet=clamp(0.69+1.1*chip)*clamp(t*3);
    const relief=25*bell((plate+0.12)/0.09)-31*bell(plate/0.067)
        +13*bell((ripple-0.17)/0.084)-19*bell((ripple+0.21)/0.089);
    const g=grain*24+chip*24+20*(d-0.5)+facet*relief+17*ripple;
    if(kind===clay){
        const z=1.41*t+0.015+0.135*(a-0.5)+0.14*(b-0.5)+0.031*band;
        const body=tone(0x140e0c,0x754419,0xd79a56,z);
        return light(body,g*0.69+18*ledge+12*vein*broken-25*bell((b-0.36)/0.057)*broken);
    }
    if(kind===moss){
        const mat=0.41*(d-0.5)+0.31*(a-0.5)+0.18*(b-0.5);
        const c=tone(0x1c2612,0x727a2b,0xcbd45b,t+mat);
        return light(c,g*1.2+27*bell((grain-0.18)/0.09)-16*bell((chip+0.24)/0.08));
    }
    const z=t+0.115*(a-0.5)+0.14*(b-0.5)+0.025*band;
    const c=tone(0x10101a,0x7b7878,0xe9e6d9,z);
    const stain=0.21*clamp(2.44*(noise(u/43,v/33)-0.58));
    return light(mix(c,0x9e7145,stain),g+19*ledge+17*vein*broken+12*bell((seam-0.22)/0.06)*broken);
}

export function cavernWall({w,h,pixels,left,above},id,n,seed,palette){
    // The ochre highlights in regular earth also use palette slot 9.
    const hive=id===404||id>=939&&n>=(id===940?6:4);
    // The wax crack and drip animate over a stationary face. A new
    // texture phase per frame would also move the earth behind them.
    if(id===404)seed=0x404;
    const entrance=id===195||id===196||id===197||id===395||id===396||id===931||id===959;
    const types=Uint8Array.from(pixels,k=>mineral(k,hive));
    const levels=Float32Array.from(pixels,k=>
        (palette[3*k]*3+palette[3*k+1]*6+palette[3*k+2])/2550);
    const vertical=id===151||id===905||id===924||id===928||id===939||id===953||id===980;
    const ox=(seed&255)-left*4,oy=((seed>>>8)&255)-above*4;
    const weights=new Float64Array(6),shades=new Float64Array(6);
    return (i,j,index)=>{
        // Black runs cut off the world outside the corridor. Keep them
        // at exactly their old coordinates, including the isolated tiles.
        if(index===0)return 0;
        if(id===196&&index===255)return -1;
        const x=(i+0.5)/2,y=(j+0.5)/2;
        const u=x+ox,v=y+oy;
        const grain=noise(u*0.71,v*0.71)-0.5,chip=noise(u*0.31,v*0.31)-0.5;
        const a=x/4-0.5+0.18*chip+0.27*(noise(u/6,v/6)-0.5);
        const b=y/4-0.5+0.16*grain+0.28*(noise(v/7,u/7)-0.5);
        const x0=floor(a),y0=floor(b);
        weights.fill(0);shades.fill(0);
        let cover=0,best=0,kind=0,voidEdge=0;
        for(let sy=y0;sy<=y0+1;sy++)for(let sx=x0;sx<=x0+1;sx++){
            const p=min(h-1,max(0,sy))*w+min(w-1,max(0,sx)),type=types[p];
            const wt=(1-abs(a-sx))*(1-abs(b-sy));
            if(!type){
                if(pixels[p]===0)voidEdge+=wt;
                continue;
            }
            cover+=wt;
            weights[type]+=wt;
            shades[type]+=levels[p]*wt;
            if(weights[type]>best){best=weights[type];kind=type}
        }
        if(!kind||index===255&&cover<0.52||id!==196&&cover+voidEdge<0.45)return -1;
        const t=shades[kind]/best;
        let c;
        if(kind===comb){
            const ax=vertical?y:x,ay=vertical?x:y;
            c=honey(ax-ay*0.61,ay*1.24,t);
        }else if(kind===wood)c=plank(x,y,t);
        else{
            const ax=vertical?v-0.48*u:u-0.57*v;
            c=relief(kind,ax,vertical?u:v,t,grain,chip);
        }
        // Exposed mountain panels meet flush. A dark fringe around
        // their square infill pieces would reveal the tile boundaries.
        const edge=(entrance?0:0.35*clamp((0.91-cover-voidEdge)*2))+0.78*voidEdge;
        return mix(c,0x0b090e,edge);
    };
}
