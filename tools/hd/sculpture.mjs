// SPDX-License-Identifier: GPL-2.0-or-later
import {light,mix} from './portraits.mjs';
const {min,max,abs,hypot,sqrt,exp,sin,cos,floor}=Math;
const clamp=t=>min(1,max(0,t));
const bell=(x,s)=>exp(-x*x/(s*s));

// Carved figure on the dais in Trinsic. Model the lit surfaces in the
// original view. The second facing is the exact diagonal reflection.
function monument(x,y,f,marble) {
    let value=-1;
    const a=x-53,b=y-110;
    const depth=max(a,b)-67;
    const edge=min(a,b,67-a,67-b);
    if(edge>=0) {
        value=156-39*bell(edge-1,1.4)+34*bell(edge-4,1.42)-37*bell(edge-7,1.27)
            +32*bell(edge-9,0.93)-13*bell(edge-14,1.08)-32*bell(hypot(a-28,b-39),20);
    } else if(depth>=0 && depth<18 && abs(a-b)<67) {
        value=105+18*(a>b?1:-1)+33*bell(depth-4,1.54)-31*bell(depth-8,1.98)
            +34*bell(depth-12,1.7)-41*bell(depth-17,1.17);
    }
    function oval(cx,cy,w,h,c,angle=0) {
        const u=((x-cx)*cos(angle)+(y-cy)*sin(angle))/w;
        const v=((y-cy)*cos(angle)-(x-cx)*sin(angle))/h;
        const k=u*u+v*v;
        if(k>=1) return;
        const nz=sqrt(1-k);
        value=c-55+69*nz-29*u-24*v-29*bell(nz,0.32);
    }
    function arc(ax,ay,bx,by,r,s,c,bend=0,flutes=0) {
        const dx=bx-ax,dy=by-ay,len=hypot(dx,dy);
        const t=clamp(((x-ax)*dx+(y-ay)*dy)/(len*len));
        const h=r+(s-r)*t;
        const px=x-ax-t*dx+bend*4*t*(1-t)*dy/len;
        const py=y-ay-t*dy-bend*4*t*(1-t)*dx/len;
        const k=(px*px+py*py)/(h*h);
        if(k>1) return;
        const u=(py*dx-px*dy)/(len*h);
        const nz=sqrt(1-k);
        value=c-55+68*nz-23*(px+py)/h-27*bell(nz,0.29);
        if(flutes) value+=18*cos(flutes*u+t)-24*bell(cos(flutes*u+t)+1,0.49);
    }
    if(y<86 && x>23){
        // Carry the long diagonal of the original silhouette to its tip.
        const u=(x-32)*0.711+(y-3)*0.703,v=(x-32)*0.703-(y-3)*0.711;
        if(u>0 && u<72 && abs(v)<min(5.3,u*0.66)) value=v<0?135:222;
        if(u>4 && u<70 && abs(v)<0.71) value=247;
        arc(69,68,93,44,2.3,2.3,176,1.1);
        arc(83,55,96,69,2.8,3.1,128);
        oval(96,69,4.5,4.5,189);
    }
    if(y>97) {
        // Contact shadows and carved decoration on the plinth.
        if(edge>8) {
            value-=38*bell(hypot(a-16,b-46),11)+37*bell(hypot(a-44,b-45),13);
            const q=abs(a-34)+abs(b-32);
            value-=23*bell(q-17,1.13)-17*bell(q-19,1.1);
        }
        if(depth>5 && depth<11 && b>a && abs(a-b)<60) {
            const u=a-depth;
            value+=17*cos(0.83*u)-22*bell(depth-8,1.2);
        }
        oval(65,151,6.5,10,131,-0.12);
        arc(58,136,65,152,5.9,5.4,156,1.2);
        arc(60,114,58,137,9,6.6,164,1.7);
        arc(62,111,78,131,10,7,173,-1.5);
        arc(78,131,94,150,6.6,5,154,1.6);
        oval(96,151,10.2,5,170,0.78);
        arc(75,128,81,134,7.8,7.2,182);
        // The cloth broadens at the hips and trails across the knees.
        const rise=0.74*(x-44)+0.672*(y-99),cross=0.74*(y-99)-0.672*(x-44);
        const flare=11.2+rise*0.33;
        const drop=37-0.014*cross*cross+1.1*cos(cross*0.64);
        if(abs(cross)<flare && rise>0 && rise<drop){
            const line=cross*14/flare+1.4*sin(0.1*rise+0.15*cross);
            const drape=cos(line*0.97)+0.62*sin(1.66*line);
            value=159+24*drape-34*(cross/flare)**2+9*cos(0.32*rise);
            value+=26*bell(drop-rise-2.5,1.4)-37*bell(drop-rise,1.3);
        }
        arc(47,113,58,101,2,2.4,153,1.8);
    }
    if(y<148) {
        arc(33,87,67,74,9.3,6.4,173,-0.8,4);
        arc(61,77,85,60,6.8,4.6,174,-1.1);
        arc(77,61,83,69,1.83,1.91,137);
        oval(86,60,6.5,6.9,192);
        for(let j=0;j<3;j++) arc(82+j*2.9,56+j*1.5,84+j*2.9,59+j*1.5,1.6,1.65,178-j*5);
        arc(26,88,50,108,14.2,11.5,166,-0.6,9);
        arc(26,90,49,92,8,3.5,165,-3,4);
        arc(38,110,56,96,2.78,2.4,128,2);
        arc(38,108,56,94,1.12,1.12,202,2);
        arc(18,93,19,134,8,3.9,159,3.3,4.2);
        arc(11,124,22,122,1.6,1.3,132,0.81);
        oval(20,136,4.2,7.6,166,-0.14);
        oval(18,96,11,8,172,-0.57);
        arc(12,106,29,93,2.1,1.8,196,-1);
        arc(30,87,48,98,1.74,1.2,202,1.7);
        // Hair and short mantle, seen from above and behind.
        arc(21,91,38,82,5.8,5.9,139,2.4,5);
        oval(19,79,15,15.7,178);
        const dx=x-19,dy=y-79;
        const rho=hypot(dx/16,dy/16);
        if(rho<1.04 && dx<12.6+0.65*cos(0.56*y)) {
            const locks=0.83*dx-0.49*dy+3.2*sin(dy*0.21+dx*0.092)+1.7*cos(0.58*dy);
            const rim=1.03+0.06*cos(locks*1.13);
            if(rho<rim) value=147+37*(1-rho)-1.98*dy+9*cos(locks)
                +8*sin(locks*1.76)-27*bell(rho-rim,0.11);
        }
        oval(31,81,2.33,3.7,162,-0.1);
        arc(20,93,39,88,2.8,2.4,185,4.3);
    }
    if(value<0) return -1;
    return mix(marble(light(0xaba9a4,value-164),x,y,f),light(0xaaa8a7,value-164),0.48);
}

// The three freestanding carvings in the Forge chamber. Project each
// crease along the figure's axis. Preserve the silhouette, openings and
// original light / dark stone ramps from the relief pass.
function chamber(n,x,y,c) {
    const u=(x-y)*Math.SQRT1_2, v=(x+y)*Math.SQRT1_2;
    const ridge=(d,r=1)=>29*bell(d+1.05*r,0.77*r)-36*bell(d,0.8*r);
    let cut=0;
    if(n===15){
        // The sword's shaft is a diagonal in screen space. Both bevels
        // run continuously to the point instead of following the texels.
        const axis=u+4.1;
        if(v<81){
            const width=min(3.7,0.46+v*0.26);
            const edge=width-abs(axis);
            const glint=28*bell(v-41,13);
            const steel=light(0x887f77,(axis<0?24:-29)+glint
                +44*bell(axis+0.14,0.55)+55*bell(edge-0.47,0.56)-59*bell(edge+0.5,0.53));
            return mix(c,steel,clamp((edge+1.55)*1.6)*clamp((81-v)*0.6));
        }
        const cap=hypot((u-23)*0.87,v-98);
        if(cap<23){
            const brim=v-94+0.018*(u-21)**2;
            cut+=ridge(cap-18)+ridge(brim,1.1)+ridge(brim-4,0.84)
                -36*bell(brim-2,1.36)*bell(u-15,10)
                +31*bell(u-18,1.26)*bell(v-88,10);
            if(brim>5 && u<24)cut+=ridge(u-16+0.14*(v-99))*bell(v-103,5)
                -32*bell(sin((u+0.19*v)*0.89),0.5)*bell(v-104,3.5);
        }
        if(abs(axis)<7 && v<112){
            cut+=ridge(v-86+0.07*axis*axis)+ridge(v-94)+ridge(v-100);
        }
        const arm=hypot(u-24,v-115);
        cut+=ridge(arm-15)*bell(v-126,11)+ridge(arm-12)*bell(v-126,10);
        if(v>132){
            const sash=v-151+0.68*(u-17);
            cut+=ridge(sash)+ridge(sash-6)+ridge(sash-12)*bell(u-27,9);
            cut+=ridge(v-177+0.04*(u+6)**2)*bell(u+6,12);
            cut+=ridge(u-28+0.26*(v-156))*bell(v-170,18);
        }
    }else{
        const hood=n===16;
        const head=v<44 && abs(u)<20;
        if(head){
            const opening=hypot((u+2)*1.08,v-27);
            const hem=v-36+0.026*(u+2)**2;
            cut+=ridge(hem,1.45)+ridge(hem-4,0.94);
            if(hood){
                cut+=ridge(opening-15,1.8)-34*bell(opening-9,5.2)*bell(v-28,7)
                    +ridge(u+3+0.23*(v-18),1.35)*bell(v-14,9);
            }else{
                const locks=u+0.35*(v-25)+1.9*sin(v*0.19);
                const strands=sin(locks*0.99+0.022*locks*locks);
                cut+=(13*strands-23*bell(strands+1,0.29))*bell(v-24,14);
            }
            // Keep the profile in low relief. Recesses and a single
            // raised cheek catch the light without painted eyes on stone.
            const a=u+4-0.09*(v-24),b=v-24;
            const face=hypot(a*1.12,b);
            const brow=b+1.9-0.1*abs(a);
            const nose=a+2.1+0.21*b;
            const planes=15*bell(a-3,4)*bell(b-1,3.6)
                +ridge(brow,1.08)*bell(a,7.8)
                +33*bell(nose,1.25)*bell(b-0.8,4.8)
                -25*bell(nose-1.45,0.82)*bell(b-1.5,2.8)
                -26*bell(b-3.1,0.7)*bell(nose,2.2)
                +0.73*ridge(b-6+0.054*nose*nose,0.76)*bell(nose,3.4);
            cut+=clamp((11.8-face)/2)*(planes+(hood?-10:1)-cut)+ridge(face-11.7,1.24)*0.66;
        }
        if(v>32){
            const center=hood?3:-4, side=u-center;
            const collar=v-53+0.61*abs(side);
            cut+=(ridge(collar,1.25)+ridge(collar-4,0.8))*bell(side,19);
            const sash=v-69+(hood?0.17:-0.05)*u+0.014*side*side;
            const sleeve=abs(u)-19-0.36*(v-42);
            const chest=clamp((17+max(0,v-76)*0.09-abs(side))/4);
            cut+=chest*(ridge(sash,1.4)+ridge(sash-5,0.8));
            cut+=bell(sleeve,9)*bell(v-60,21)*(ridge(sleeve+6,1.3)
                +ridge(sleeve-3,1.8)+ridge(v-72+0.2*abs(sleeve)));
            // A few long, unequal folds. They open towards the ankles.
            const fold=(side-0.04*(v-81))/(1+0.007*max(0,v-71));
            const skirt=clamp((v-72)/11)*clamp((143-v)/11)*chest;
            cut+=skirt*(ridge(fold+7,1.5)+ridge(fold-2.3,1.95)
                +ridge(fold-9.6,1.12)+15*bell(fold+2.7,3.8));
            cut+=chest*(ridge(v-133+0.012*side*side)+ridge(v-129+0.012*side*side,0.74));
            if(hood)cut+=ridge(u+9-0.12*(v-47),1.45)*bell(v-93,44);
        }
    }
    const weight=clamp(((c>>8&255)-15)/49);
    return light(c,max(-48,min(43,cut))*weight);
}

// Other statues have distinct poses and materials. Reconstruct a relief
// from each silhouette, then light the chisel cuts at display resolution.
// Sample around the alpha boundary without borrowing background colors.
function relief(source,id,n,palette,f,marble) {
    const surface=f.surface(source,palette);
    const w=source.w*8,h=source.h*8;
    const heights=new Float32Array(w*h);
    const colors=new Int32Array(w*h).fill(-1);
    const metal=id===724,bronze=id===906 && n!==3;
    const broken=id===544;
    const decorated=id===854 && n>=18;
    for(let j=0;j<h;j++) for(let i=0;i<w;i++) {
        const x=(i+0.5)/2,y=(j+0.5)/2;
        const s=surface(x,y);
        if(!s) continue;
        const p=j*w+i;
        colors[p]=s.color;
        heights[p]=12+sqrt(s.lum)*5.4-11*s.edge;
    }
    const get=(x,y)=>x<0 || y<0 || x>=w || y>=h ? 0 : heights[y*w+x];
    return (i,j)=>{
        const p=j*w+i,ink=colors[p];
        if(ink<0) return -1;
        const x=i/2,y=j/2;
        const dx=get(i+4,j)-get(i-4,j),dy=get(i,j+4)-get(i,j-4);
        const diff=dx+dy;
        const ambient=(get(i+9,j)+get(i-9,j)+get(i,j+9)+get(i,j-9))*0.25;
        const ridge=heights[p]-ambient;
        const shine=bell(dx-12,11)*bell(dy-13,11);
        const relief=0.42*diff+0.46*ridge+14*shine;
        // Thin engraved edges and warm highlights break up broad tonal
        // steps while keeping the pose's original shadows.
        const bevel=19*bell(heights[p]-50,1.69)*clamp((abs(dx)+abs(dy))/29)
            -26*bell(heights[p]-39,1.99)*clamp(ridge/9+0.32);
        const cut=bell(sin(0.18*x+0.12*y+f.noise(x/8,y/8)),0.057);
        const fleck=f.hash(floor(x),floor(y))-0.5;
        if(metal) {
            const s=surface(x+0.25,y+0.25);
            // Triangular silver plate and two parallel rails of
            // the Fellowship emblem in the original side projection.
            if(x<34 && y<68) {
                const edge=min(x-1,y*0.51+4-x,69-y-x*0.32);
                if(edge<1.2) return 0x302a28;
                return light(0x979699,55*bell(edge-2.7,1.07)-46*bell(edge-5,1.2)
                    +38*sin(x*0.21+y*0.14)+11*fleck-17*s.edge);
            }
            if(x>47 && x<88) {
                const a=x>68?x-81:x-56;
                if(abs(a)<8.3) {
                    const b=y-(x>68?55:40);
                    return light(0xb48326,54*bell(a+2,2.54)-38*(a/7)**2
                        +28*bell(b-5,1.84)-42*bell(b-64,2)+7*fleck-28*s.edge);
                }
            }
            return light(mix(ink,0x7e4825,0.53),relief+9*fleck);
        }
        if(decorated) return light(ink,relief*0.79+9*fleck);
        const rock=bronze?0x667349:broken?0x81766b:id===945?0x73695e:0xa69a8a;
        const amount=clamp(heights[p]/60)*(broken?0.38:0.34);
        const c=marble(mix(ink,rock,amount),x,y,f);
        const patina=bronze ? 21*(f.noise(x/12,y/12)-0.5) : 0;
        const crack=broken ? -27*bell(sin(0.14*x+0.084*y+f.noise(x/5,y/5)),0.12) : 0;
        const stone=light(c,patina+crack+relief+10*shine+bevel-11*cut-11);
        return id===854 && n>=14 && n<=16 ? chamber(n,x,y,stone) : stone;
    };
}
export function sculpture(source,id,n,palette,f,marble) {
    if(id===854 && (n===4 || n===5))
        return (i,j)=>monument(((n===4?i:j)+0.5)/2,((n===4?j:i)+0.5)/2,f,marble);
    return relief(source,id,n,palette,f,marble);
}
