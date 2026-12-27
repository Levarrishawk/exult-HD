// SPDX-License-Identifier: GPL-2.0-or-later
// Black Gate field clothes. Work in the actor's own 4x coordinates. The
// other two directions are transposed by Exult with the equipped object.
import {figure} from './figures.mjs';
import {crown} from './companions.mjs';
import {light,mix} from './portraits.mjs';

const {abs,exp,min,max,hypot}=Math;
const bell=(x,r)=>exp(-x*x/(r*r));
const sat=x=>min(1,max(0,x));

// Elbow centres by pose, measured on the original northern and southern
// frames. The hand moves independently. Read its anchor from WIHH.DAT.
const elbows=[
    [18.7,12.3],[17.2,11.8],[19.2,8],[19.4,6.8],[18,7],[18.8,12.6],
    [15,7.9],[16.2,6.8],[18.5,11.5],[13.7,7.1],null,null,null,null,
    [18.3,10.6],[24,7.8],
    [17,11.2],[18.8,6.6],[16.1,12.2],[16.1,12.2],[16,10.6],[17.4,8],
    [12.8,14.3],[15,10.5],[16.5,9.7],[12.4,15.1],null,null,null,null,
    [17.7,7.7],[26,9.8]
];

function arm(id,n,src,wihh) {
    const offset=wihh.readUInt16LE(id*2);
    if(!elbows[n] || offset<2048 || offset+64>wihh.length)return;
    const ox=wihh[offset+2*n],oy=wihh[offset+2*n+1];
    if(ox>63 || oy>63)return;
    const x=(src.left-ox+0.5)*4,y=(src.above-oy+0.5)*4;
    const dx=x-elbows[n][0]*4,dy=y-elbows[n][1]*4;
    const len=hypot(dx,dy);
    if(len<5)return;
    return {x,y,u:dx/len,v:dy/len,len};
}

// Distances to either side of a piece of plate or the edge of the cloak.
// Use the *painted* silhouette, including areas hidden by hair and hands.
function distances(mask,w,h) {
    const d=Float32Array.from(mask,a=>a?64:0);
    const diag=Math.SQRT1_2;
    for(const step of [1,-1]){
        const row=w*step;
        for(let i=step>0?0:d.length-1;i>=0 && i<d.length;i+=step){
            if(!mask[i])continue;
            const x=i%w,y=Math.floor(i/w);
            const edge=step>0?x===0:x===w-1;
            if(edge || (step>0?y===0:y===h-1)){d[i]=0.5;continue;}
            if(mask[i-step]!==mask[i]||mask[i-row]!==mask[i]){d[i]=0.5;continue;}
            const a=mask[i-row+step]===mask[i]?d[i-row+step]:0;
            const b=mask[i-row-step]===mask[i]?d[i-row-step]:0;
            d[i]=min(d[i],0.5+min(d[i-step],d[i-row]),diag+min(a,b));
        }
    }
    return d;
}

function steel(c,d,rim) {
    // A narrow sky reflection, a darker return below it and warm light
    // caught on the rolled edge. Avoid bleaching the original light ramp.
    const v=(c>>8)&255;
    const cool=mix(0x1c1920,0x56637a,sat((v-21)/98));
    const metal=mix(cool,0xe4e6df,sat((v-108)/124));
    const coat=mix(c,metal,0.49);
    return light(coat,22*bell(d-1.3,0.6)*rim-9*bell(d-0.4,0.52)
        +12*bell(d-3.4,1.1)*rim);
}

function joint(c,s,t,radius,brass=false) {
    const across=abs(s)/radius;
    const seam=t+1.4*across*across;
    if(abs(seam)>3.6 || across>1.1)return c;
    const soft=sat(5*(1.1-across));
    const shine=0.4+0.6*bell(s+1.4,3.6);
    c=mix(c,0x18131a,soft*0.9*bell(seam,0.88));
    c=mix(c,brass?0xcc9344:0xc0c7d1,soft*shine*bell(seam+1.12,0.69));
    if(brass && abs(seam+1.1)<1 && abs(abs(s)-radius*0.59)<0.8)c=light(c,65);
    return c;
}

function gauntlet(c,x,y,hand){
    if(!hand)return c;
    const {u,v,len}=hand;
    const along=(hand.x-x)*u+(hand.y-y)*v;
    const side=(x-hand.x)*v-(y-hand.y)*u;
    if(abs(side)>7.8||along< -6||along>len+3)return c;
    const cuff=min(len*0.48,7);
    if(along<cuff-0.5){
        c=mix(c,0x35323a,0.26);
        const thumb=abs(side+2.1+0.18*along);
        c=light(c,15*bell(thumb-1,0.4)-29*bell(thumb,0.62));
    }
    c=joint(c,side,along-cuff,5.4,true);
    if(len>12)c=joint(c,side,along-len+3,6.7);
    return c;
}

// The knees and heels move with the foot, independently of the torso.
// Strike poses share the same planted feet even with different top margins.
function lowerLeg(n,w,h,x,y) {
    const b=h-y,a=w-x;
    if(n===0)return [a>16?22-a:5-a,b,0.60];
    if(n===1)return [x-90,b,0.62];
    if(n===2)return [x-102,b,0.79];
    if((n>=3 && n<=9) || n===14 || n===15)return [42-a,b,0.39];
    if(n===16||n===26)return [a>13+0.56*b?22-a:3-a,b,0.62];
    if(n===18)return [x-80,b,0.64];
    if(n===17 || (n>=19&&n<=25) || n===30 || n===31)return [3-a,b,0.67];
}

export function bgParty(source,id,n,palette,wihh) {
    const paint=figure(source,id,n,palette);
    const avatar=id===721||id===989, bard=id===465;
    const anchor=crown(id,n);
    if(!anchor || !(avatar||bard||id===488||id===487))return paint;
    const w=source.w*8,h=source.h*8;
    const hand=arm(id,n,source,wihh);
    const colors=new Int32Array(w*h),mask=new Uint8Array(w*h);
    const plate=avatar||id===488;
    for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k++){
        const c=colors[k]=paint(i,j);
        if(c<0)continue;
        const r=c>>16,g=c>>8&255,b=c&255;
        const down=(i+j-1-2*(anchor[0]+anchor[1]))*0.5*Math.SQRT1_2;
        const side=(i-j-2*(anchor[0]-anchor[1]))*0.5*Math.SQRT1_2;
        if(down<40 && abs(side)<20)continue;
        if(plate && g>30 && b+5>=r && b+5>=g && r+36>=b)mask[k]=1;
        else if(avatar && r>56 && r>2.25*g && b>g*0.78 && r>1.8*b)mask[k]=2;
    }
    const dist=distances(mask,w,h);
    return (i,j)=>{
        const k=j*w+i;
        let c=colors[k];
        // Shamino's raised knuckle meets the crossbow at the boundary
        // between the two frames. Restore the single row lost to contour
        // filtering only inside the two original black outline pixels.
        if(id===487 && n===9 && j===0 && i>=54 && i<58 && source.pixels[i>>3]===0)
            return 0x191417;
        if(c<0)return c;
        const x=(i+0.5)*0.5,y=(j+0.5)*0.5;
        const u=(x-y-anchor[0]+anchor[1])*Math.SQRT1_2;
        const v=(x+y-1-anchor[0]-anchor[1])*Math.SQRT1_2;
        const d=dist[k];
        if(mask[k]===1){
            const dx=(i+1<w?dist[k+1]:0)-(i?dist[k-1]:0);
            const dy=(j+1<h?dist[k+w]:0)-(j?dist[k-w]:0);
            c=steel(c,d,sat(0.47+0.32*(dx+dy)));
            // Shoulder cap, kept clear of extended arms.
            const edge=v-54+0.06*(abs(u)-15)**2;
            if(abs(abs(u)-15)<9 && abs(edge)<6)c=joint(c,abs(u)-15,edge,8.3);
            c=gauntlet(c,x,y,hand);
        }else if(mask[k]===2 && v>42){
            const t=sat((v-42)/12);
            const fold=u/(0.72+0.004*v);
            c=light(c,t*(8*bell(fold+5,1.7)-14*bell(fold+3.1,1.2)+8*bell(fold-7,1.35)
                -15*bell(d-0.7,0.52)+7*bell(d-2.6,0.62)));
            if(n<16 && abs(u)>7 && v<82){
                const edge=bell(d-1.65,0.45)*sat((abs(u)-7)*0.3)*sat((82-v)*0.3);
                c=mix(c,0xf3a94d,t*edge*0.57);
            }
        }
        if(v>78 && (mask[k]===1 || bard || id===487)){
            const leg=lowerLeg(n,w/2,h/2,x,y);
            if(leg){
                const [rel,up,slope]=leg;
                const s=rel+max(0,up-7)*slope;
                const rise=up-slope*s/(1+slope*slope);
                if(abs(s)<8.5 && up<27){
                    if(plate){
                        c=joint(c,s,rise-8,5.9);
                        c=joint(c,s,rise-18,7.3,true);
                    }else if((c>>16)>(c&255)+8){
                        const cuff=rise-17+0.042*s*s;
                        const shade=0.45+0.55*bell(s+1.2,3.1);
                        c=mix(c,mix(0x211719,0x854626,shade),0.67*sat(1-cuff*0.32));
                        c=light(c,18*bell(s+1.6,1.2)*bell(up-9,7)-27*bell(cuff,0.8)
                            +18*bell(cuff+1.1,0.8)-24*bell(up-5+0.1*s,0.78));
                    }
                }
            }
        }
        return c;
    };
}
