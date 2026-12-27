// SPDX-License-Identifier: GPL-2.0-or-later
// Black Gate farm plots, garden lattice and the remaining short spans.
// Work in source pixels so the adjacent trellises share a 32-pixel pitch.
import {relief} from './relief.mjs';
import {mix,light} from './portraits.mjs';

export const gardenFrames=new Map([
    [302,[0,1,2,3,4,5,6,7,8,9]],[684,[0,1,2,3]],[420,[4]],[378,[9]],[538,[9]]
]);
const {sin,cos,hypot,sqrt,min,max,exp,atan2,abs,round,floor}=Math;
const sat=t=>min(1,max(0,t));
const bell=(x,w)=>exp(-((x/w)**2));

// Center and radii of each fruit, and the visible insertion of its stalk.
// The archive also has smaller fruit, a split husk and a crushed pumpkin.
const squash=[
    [17.51,8.47,9.28,7.16,14.04,6.84],
    [29.42,6.31,7.35,5.86,26.45,7.89],
    [27.51,13.23,15.92,13.03,25.84,12.37],
    [10.47,9.16,8.99,7.69,9.27,6.19],
    [20.59,15.72,11.1,9.18,18.71,14.23],
    [24.43,9.13,11.63,9.32,26.08,11.66],
    [17.78,8.27,8.49,7.69,18.64,9.51],
    [15.68,11.12,6.57,6.49,15.62,11.78],
    [9.55,8.13,6.01,6.33,8.26,7.84],
    [23.73,10.87,11.52,8.87,27.31,11.97]
];
function pumpkin(x,y,n,s,{noise},stem){
    const [cx,cy,rx,ry,px,py]=squash[n];
    const grit=12*(noise(x*3.8,y*3.8)-.5);
    const r=s.color>>16;
    if(stem){
        // The stems double back and pass in front of the rind.
        const h=.53*x-.68*y+.32*noise(x*.72,y*.75)+.3*sin(y*1.4);
        const vein=bell(sin(h*3.82),.19);
        const vine=mix(stem.color,0x65762d,.36*sat(s.lum/72));
        return light(vine,grit+25*vein+9*sin(h*7)-.38*s.slope-32*stem.edge-18*s.edge);
    }
    const u=(x-cx)/rx,v=(y-cy)/ry;
    const z=sqrt(max(0,1-u*u-v*v));
    const a=atan2(v-(py-cy)*z/ry,u-(px-cx)*z/rx);
    const pole=hypot((y-py)/ry,(x-px)/rx);
    const phase=4*a+.27*sin(3*a+n)+.27*z+.11*noise(.81*x,.72*y)+.64*sin(a+n)*pole**2;
    const fold=abs(sin(phase));
    const seam=bell(fold,.194);
    const wax=bell(hypot(u-.27,v+.51),.34);
    const shine=sat(.82*z-.51*v+.18*u);
    const warm=mix(0x492004,0xf27305,shine);
    const base=mix(s.color,warm,(n<6?.58:.23)*sat(r/59));
    const ridges=(17*fold-44*seam+15*bell(fold-.41,.16))*sat(pole*3);
    const dots=bell(noise(2*x,2.7*y)-.91,.047);
    let c=light(base,grit+ridges*sat(r/96)+wax*fold*48-38*bell(pole,.28)
        -.27*s.slope+13*dots-24*s.edge);
    if(n===7||n===9){
        const d=pole+.073*sin(5*a)+.11*(noise(x,y)-.5);
        const lip=n===7?.79:.57;
        const fiber=noise(x*1.7,y*.71+.4*x);
        const flesh=light(0x311504,grit+17*v+36*(fiber-.5)+57*bell(d-lip+.11,.085));
        if(d<lip)c=mix(c,flesh,sat((lip-d)*12));
        c=light(c,38*bell(d-lip-.052,.051));
    }
    return c;
}

// Rail positions repeat every eight source pixels. The outer rails
// overlap when several garden sections meet at the same post.
function trellis(source,n,{timber,noise,pin,hash}){
    const painted=n&1,flowers=[],leaves=[];
    if(n>=2)source.pixels.forEach((p,k)=>{
        const x=k%source.w+.5,y=floor(k/source.w)+.5;
        if(p===19)flowers.push([x,y]);
        if(p>=167&&p<=172){
            const a=hash(k,49)*5.7;
            leaves.push([x,y,cos(a),sin(a),hash(k,12)>.57]);
        }
    });
    // Tie isolated leaf tips and flower centers back to the closest vine.
    const stems=[];
    for(const [x,y] of [...leaves,...flowers]){
        let best=3.42,branch;
        for(const [u,v] of leaves){
            const length=hypot(u-x,v-y);
            if(length>0&&length<best){
                best=length;
                branch=[x,y,u-x,v-y,length**2];
            }
        }
        if(branch&&best>1.12)stems.push(branch);
    }
    const lattice=t=>t-.92-8*round((t-.92)/8);
    return (x,y)=>{
        const u=lattice(x),v=lattice(y),dx=abs(u),dy=abs(v);
        const grit=9*(noise(x*4.9,y*5.1)-.5);
        for(const [cx,cy] of flowers){
            const a=x-cx,b=y-cy,r=hypot(a,b);
            if(r<.31)return light(0xffce63,grit-96*(a+b));
            if(r<.89+.19*cos(5*atan2(b,a)))
                return light(0xda6975,grit-39*(a+b)-59*r*r);
        }
        for(const [cx,cy,c,s,leaf] of leaves){
            const a=x-cx,b=y-cy;
            if(abs(a)>1.44||abs(b)>1.44)continue;
            const t=a*c+b*s,h=b*c-a*s;
            if(leaf&&abs(t)<1.39&&abs(h)<.63*(1-t*t/1.94)){
                const vein=23*bell(h,.108);
                return light(0x547128,grit+vein-23*t*t-37*h+11*c);
            }
            if(a*a+b*b<.39)return light(0x577132,grit-43*(a+b));
        }
        for(const [a,b,ex,ey,r2] of stems){
            const t=sat(((x-a)*ex+(y-b)*ey)/r2);
            if(hypot(x-a-t*ex,y-b-t*ey)<.26)return light(0x435522,grit);
        }
        const vertical=dx<.94;
        const t=vertical?u:v;
        if(abs(t)>.94)return -1;
        const along=vertical?y:x,across=vertical?x:y;
        const oak=timber(painted?0xcbbfa9:0x855035,4*along,5*across,vertical?2:9,.71);
        const highlight=32*bell(t+.48,.19)-43*bell(t-.48,.15);
        const cast=vertical?0:29*bell(u-1.05,.36);
        const c=light(oak,grit+highlight-35*t-27*t*t-cast);
        if(dx<.84&&dy<.84)return pin(c,5*u,5*v,1.09);
        return c;
    };
}

function piling(x,y,{timber,noise}){
    const t=max(0,x-8.63,y-8.63);
    const u=x-t,v=y-t;
    const edge=min(u,v,8.64-u,8.64-v);
    if(t===0){
        const a=u-4.88,b=v-4.74;
        const r=hypot(a,b)+.42*noise(.71*x,.85*y);
        const crack=bell(b-.56*a-.19*sin(2*a),.12)*sat((a-1)*2);
        const ring=7*sin(8*r)-18*bell(sin(3.31*r),.32);
        const cap=timber(0xb38351,4*x,4*y,12,.57);
        return light(cap,ring+27*bell(edge-.88,.21)-47*crack-76*sat(.86-edge));
    }
    const a=min(u,v);
    const c=timber(x>y?0x88543a:0x553423,5*t,5*a,x>y?43:12);
    return light(c,19*bell(t-.44,.29)+24*bell(a-8.25,.21)-14*bell(a-7.78,.15)
        -61*sat(.79-a)-24*sat(t-6.55));
}

function brick(x,y,north,s,{noise}){
    const u=north?y:x,v=north?x:y;
    const t=max(0,v-7.55,u-16.45);
    const across=u-t,course=floor(t/3.31);
    const h=t-course*3.31;
    const seam=abs(across-8*round((across+course*4)/8)+course*4);
    const d=t>0?min(seam,h,3.31-h):min(seam,abs(v-7.55));
    const grit=22*(noise(3*x,3*y)-.5)+11*(noise(x,y)-.5);
    if(d<.26)return light(0x482821,grit-29*s.edge);
    const brick=mix(s.color,t?0x773621:0xaa582c,.33*sat(s.lum/43));
    return light(brick,grit+27*bell(d-.41,.14)-.38*s.slope-27*s.edge);
}

export function gardenBrush(source,id,n,tools){
    if(id===684){
        const sample=trellis(source,n,tools);
        return (i,j)=>sample((i+.5)/8,(j+.5)/8);
    }
    const sample=relief(source,tools.palette);
    const stem=id===302?relief({...source,pixels:source.pixels.map(
        c=>c>=163&&c<=177?c:255)},tools.palette):null;
    return (i,j)=>{
        const s=sample(i,j);
        if(!s)return -1;
        const x=(i+.5)/8,y=(j+.5)/8;
        if(id===302)return pumpkin(x,y,n,s,tools,stem(i,j));
        if(id===420)return piling(x,y,tools);
        return brick(x,y,id===538,s,tools);
    };
}
