// SPDX-License-Identifier: GPL-2.0-or-later
// Black Gate and Forge of Virtue. Geometry is in the original local frame
// coordinates. In particular a held weapon's grip may be off the canvas.
import {light,mix,rgb} from './portraits.mjs';
import {bell,clamp,noise} from './husbandry.mjs';
import {pedestal} from './guardian.mjs';
export const artifacts=new Set([
    707,785,771,759,955,638,548,885, // personal treatment of existing equipment
    330,877,746,786,968,981,990,726,729,178,693,798,799,937,790,
    668,789,641,648,649,754,842,747,748,577,767,770
]);
// These opaque items use high palette slots for color. The vials and
// reagents use the very same indices as commands for the image below.
export const artifactColors=new Set([641,990]);
const {min,max,abs,hypot,exp,sin,cos,sqrt,atan2,floor,PI}=Math;
const edge=0x16121a;
const beam=(d,w)=>bell(d/w);
const gradient=(a,b,c,t)=>t<0.5?mix(a,b,2*t):mix(b,c,2*t-1);
const fleck=(x,y)=>13*(noise(x*4.7,y*4.7)-0.5)+11*(noise(x,y)-0.5);
function line(x,y,a,b,c,d){
    const u=c-a,v=d-b,k=clamp(((x-a)*u+(y-b)*v)/(u*u+v*v));
    return hypot(x-a-k*u,y-b-k*v);
}
function oval(x,y,base,glint){
    const r=hypot(x,y);
    const z=sqrt(max(0,1-r*r));
    let c=mix(0x060613,base,0.22+0.68*z+0.23*x-0.34*y);
    c=mix(c,glint,0.32*beam(r-0.81,0.085)*clamp(y+0.25));
    c=mix(c,glint,0.48*beam(hypot(x+0.08,y+0.49),0.41));
    c=mix(c,0xffffff,beam(hypot(x+0.19,y+0.46),0.154));
    return r>0.93?edge:c;
}
function jewel(x,y,c){
    const r=hypot(x,y);
    const angle=atan2(y,x);
    const step=Math.round(angle*4/PI)*PI/4;
    const d=max(abs(x),abs(y),0.7071*(abs(x)+abs(y)));
    if(d>0.94)return edge;
    const shine=0.5+0.5*cos(step+1.1);
    const cut=0.41+0.085*cos(4*angle);
    const tone=r<cut?0.62-0.4*y+0.25*x:0.06+0.74*shine+0.11*cos(4*step);
    let col=gradient(mix(0x080516,c,0.19),c,mix(c,0xffffff,0.68),tone);
    col=light(col,36*beam(r-cut,0.044)+18*beam(sin(4*angle),0.13));
    return mix(col,0xfffee6,beam(hypot(x-0.25,y+0.48),0.125));
}
function sword(n,x,y,live,hot=null){
    const slant=n<2;
    const u=slant?(x+y)*Math.SQRT1_2:n===2?y:n===3?25-x:25-y;
    const v=slant?(x-y)*Math.SQRT1_2:n===3?5.5-y:x-5.5;
    const b=abs(v),guard=slant?28.87:23.25,d=u-guard;
    let c=-1;
    if(d<0){
        const r=(slant?1.76:2.26)*min(1,0.05+u*0.235);
        if(b<=r){
            const s=v/r;
            const f=u/guard;
            // The light side of the warm black blade catches a narrow
            // reflection at the hilt. Keep the centre ridge straight.
            c=mix(0x191419,v>0?0x90817b:0x453941,f);
            c=light(c,21*beam(f-0.76,0.13)+56*beam(s,0.097)*f-21*b/r
                +43*beam(s-0.59,0.07)*f+11*beam(s+0.46,0.18));
            if(b>r-0.56)c=mix(0x766362,0xe6d6c6,clamp(f+(v>0?0.21:-0.38)));
            if(hot===null && b<r-0.56){
                // Catch the blue of Arcadion's gem in the dark facet.
                // Keep the polished cutting edge and cycling core separate.
                const glint=beam(s+0.38,0.14)*beam(f-0.84,0.19);
                c=mix(c,0x111324,0.36*beam(s+0.3,0.63));
                c=mix(c,0x628cde,0.68*glint);
                c=light(c,19*beam(f+0.053*s-0.39,0.03)-24*beam(s-0.19,0.06)*f);
            }
            if(hot!==null)c=mix(c,hot,0.86);
            if(b>r-0.28)c=0x100d15;
        }
    }
    if(slant&&d>0&&d<=8.05&&(n===0||d>3.94)){
        if(b<1.22)c=b>0.91?edge:light(0x44363b,12*v+14*cos(d*5-v*2));
        if(hypot(d-6.89,v)<1.39)c=oval((d-6.89)/1.39,v/1.39,0x655659,0xfce9c8);
    }
    // Hooked quillons framing a single blue stone. The two separated
    // ends of pose 1 leave the hand visible in a weapon overlay.
    const curve=-0.24-0.101*b*b;
    const rail=abs(d-curve);
    if(b<4.2&&rail<1.16)c=rail>0.87?edge:light(0x413d44,45*beam(d-curve+0.49,0.26)-13*rail);
    if(hypot(b-4.24,d+2.36)<1.03)c=oval((v-Math.sign(v)*4.24)/1.03,(d+2.36)/1.03,0x62565b,0xdbc5a9);
    const gem=hypot(v,d+0.07);
    if(gem<1.84)c=gem>1.56?edge:light(0x655960,14*v-30*d);
    if(gem<1.26)c=hot!==null?oval(v/1.26,d/1.26,0x393239,0xaf8966):jewel(v/1.26,d/1.26,0x092095);
    if(gem<0.48&&hot===null)return live(228);
    return c;
}
function wand(n,x,y,w,h){
    const u=n===1?(x+y)*Math.SQRT1_2:n===2?h-y:n===4?y:x;
    const v=n===1?(x-y)*Math.SQRT1_2:n===2||n===4?x-w/2:y-h/2;
    const len=n===1?9.9:n===0?w:10;
    const t=n===1?1-u/len:u/len;
    const r=hypot(v,max(0,1.19-u,u+1.19-len));
    if(r>1.34)return -1;
    if(r>1.04)return edge;
    let c=gradient(0x330839,0x811080,0xef99e4,t**1.6);
    c=light(c,57*beam(v+0.42,0.19)-27*v);
    if(abs(t-0.82)*len<0.38)c=mix(0x571549,0xffc6f9,0.48-v*0.57);
    return t>0.86?oval(v,(t-0.93)*len*0.84,0xdf7bdf,0xffebff):c;
}
function ring(n,x,y,live){
    const r=hypot(x/1.73,(y-0.61)/1.74);
    const stone=hypot(x,y+1.36);
    if(r>1.31&&stone>1.18)return -1;
    if(stone<0.49)return live(230);
    if(stone<0.95)return stone>0.77?0x6e330d:jewel(x/0.8,(y+1.36)/0.8,0xffffff);
    if(r>1.1||stone<1.18)return n?live(240):edge;
    if(r<0.56)return -1;
    return gradient(0x643306,0xd39113,0xffed98,0.68+0.19*sin(x*2)-0.32*cos(r*9));
}

// Trace each incised symbol in the local coordinates of its stone. The
// strokes follow the BG runes, including the hand and the scales.
const carvings=[
    [[5.8,3.3,5.8,8,6.4,9.2,8,10.3,9.4,10.4,10.5,9.4,10.4,7.8,5.8,3.3]],
    [[4,5.1,6,4.1,8.2,4,11.8,4.3,13.2,5.6],[8.2,3.2,8.2,9.9],[6,10.6,10.6,10.6],
        [4.6,5,3.2,7.3,6.5,7.3,4.6,5],[11.6,4.6,10,7.3,13.5,7.3,11.6,4.6]],
    [[7.2,11,7.2,6.8],[5.8,6.7,5.8,9],[5.5,6.8,5.2,4.4,6.7,3.4,8.6,4,9.2,5.8,8.4,6.8,5.5,6.8]],
    [[7.4,2.8,7.4,11.1],[7.4,3,5.4,5.1,5.7,7.2,7.5,9,9.3,7.1,9.2,5,7.4,3]],
    [[6.8,2.9,6.8,9.2],[5.7,4.1,5.7,7.9],[4.2,8,6.9,10.8,9,8.2],[5,8,8.4,8]],
    [[4.7,5,6.9,7.1,9.1,5],[4.7,7,6.9,9.2,9.1,7]],
    [[5.8,10.8,7.4,8.3,5.2,6.4,5.1,4.6,6.4,3.5,9.6,3.5,10.5,4.6,10.5,5.6],
        [8.4,7.7,8.4,9.3,9.6,10.8,5.8,10.8]],
    [[4.7,7.2,5.2,6.7,5.5,8.5,5.5,4.6],[7.1,7.9,7.1,3.5],[8.8,7.8,8.8,3.6],[10.4,8,10.4,4.7],
        [4.3,7.2,4.3,8.7,5.9,10.9,8.7,11.7,10,10.7,10.4,8],[6,8.3,9.8,8.3],[6.1,9.3,9.7,9.3]]
];
function rune(x,y,n,w,h){
    const a=(x-w/2)/(w/2-0.3),b=(y-h/2)/(h/2-0.31);
    const angle=atan2(b,a);
    const r=hypot(a,b)+0.029*cos(6*angle+n)+0.017*sin(9*angle+3*n);
    if(r>1)return -1;
    if(r>0.935)return edge;
    const stone=[0x4b403c,0x514036,0x5b3d30,0x634435,0x53321b,0x4b342a,0x494245,0x643610][n];
    let c=light(stone,2*fleck(x,y)+8*(a-b));
    if(r>0.76)return light(c,(a-b)*31+34*beam(r-0.8,0.031)-14);
    const dist=(dx,dy)=>{
        let d=100;
        for(const stroke of carvings[n])for(let k=2;k<stroke.length;k+=2)
            d=min(d,line(x+dx,y+dy,stroke[k-2],stroke[k-1],stroke[k],stroke[k+1]));
        return d;
    };
    const d=dist(0,0);
    if(d<0.33)return light(mix(0x100a0b,c,0.12),d*23);
    return light(c,54*beam(dist(0.14,-0.18)-0.27,0.13)-14*beam(d-0.43,0.12));
}
function prism(x,y,n,w,h){
    const u=x/w,v=y/h;
    if(n===0) {
        const a=2*u-1,b=2*v-1;
        if(hypot(a,b)>0.98)return -1;
        return oval(a,b,0x797680,0xdbfaff);
    }
    if(n===1) {
        const t=min(x,y,w-x,h-y);
        if(abs(x-y)>w*0.67)return -1;
        if(t<0.39||abs(x-y)>w*0.59)return edge;
        const col=x>w*0.634?0x43424e:y>h*0.633?0x22232c:0x726f74;
        const bevel=abs(min(w*0.633-x,h*0.633-y));
        return light(col,56*beam(bevel,0.19)+8*(x-y)+18*beam(x-y,0.69));
    }
    if(u+v<0.49||v>0.51+u*0.51)return -1;
    if(min(1-u,u+v-0.49,0.51+u*0.51-v)<0.07)return edge;
    return light(v<u*0.69?0x777681:0x2a2633,55*beam(y-x*0.69,0.16)-14*v);
}
function cased(x,y,n) {
    let c=-1;
    if(x>3.95&&y>3.95&&x<10.12&&y<10.12)c=prism(x-4,y-4,n,6.1,6.1);
    const b=min(abs(x-1.13),abs(x-7.31)),a=min(abs(y-1.13),abs(y-7.31));
    const d=min(hypot(b,max(0,1.1-y,y-7.31)),hypot(a,max(0,1.1-x,x-7.31)),
        line(x,y,1.13,7.31,5,11.12),line(x,y,7.31,1.13,11.12,5),
        line(x,y,5,11.12,11.12,11.12),line(x,y,11.12,5,11.12,11.12),
        line(x,y,7.31,7.31,11.12,11.12));
    if(d>0.79)return c;
    if(d>0.55)return 0x28160c;
    return gradient(0x693507,0xd1911c,0xfff6ba,1.05-d*1.64+0.16*cos(x+y));
}
function lens(x,y,n) {
    const u=(x-8.3)*0.797+(y-6.9)*0.604;
    const v=(x-8.3)*0.604-(y-6.9)*0.797;
    const q=abs(v);
    const r=hypot(u/9.06,v/4.81);
    if(r<=1.09){
        if(r>1.02)return edge;
        const base=n?0x741177:0x1318bb;
        let c=gradient(base,n?0xc663c8:0x737bfb,n?0xffddff:0xdceaff,0.68-r*0.57-0.087*v);
        c=mix(c,0xfffbff,0.86*beam(v+1.12,0.58)*beam(u-1.42,1.87));
        return light(c,88*beam(r-0.9,0.058)*clamp(0.4+0.27*v)+65*beam(v-2.9+0.063*u*u,0.19));
    }
    if(q>2.77||u>15.8||u<7.1)return -1;
    if(q>2.26||u>15.37)return edge;
    return light(mix(0x562800,0xb47714,0.72+0.25*v),77*beam(v-1.03,0.42)-29*cos(3*u));
}
// A material-aware contour for small original details. Keep different
// palette ramps separate on metal, teeth of keys, studs and chain links.
const groups=[1,15,16,31,47,59,73,88,102,118,133,148,163,178,192,209,224,232,240,244,248,252];
const ramp=Uint8Array.from({length:255},(_,p)=>groups.filter(g=>g<=p).length);
const kernels=Array.from({length:64},(_,i)=>{
    const taps=[];
    let sum=0;
    for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
        const x=a+0.4375-(i%8)/8,y=b+0.4375-(i>>3)/8;
        const d=x*x+y*y;
        if(d>3.75)continue;
        const w=exp(-1.92*d);
        sum+=w;
        taps.push({a,b,x,y,w});
    }
    for(const t of taps)t.w/=sum;
    return taps;
});
function relief({pixels,w,h},id,palette,live){
    const weight=new Float32Array(24),color=new Float32Array(24);
    const rock=id===789||id===748,glass=id===754||id===842;
    return (i,j)=>{
        let coverage=0,dx=0,dy=0,best=0,value=0,liveWeight=0,slot=0;
        const ix=i>>3,iy=j>>3;
        weight.fill(0);color.fill(0);
        for(const t of kernels[(i%8)+8*(j%8)]){
            const x=ix+t.a,y=iy+t.b;
            if(x<0||y<0||x>=w||y>=h)continue;
            const p=pixels[y*w+x];
            if(p===255 || (glass&&p>=240))continue;
            const g=ramp[p];
            const a=t.w;
            coverage+=a;dx+=t.x*a;dy+=t.y*a;
            weight[g]+=a;color[g]+=p*a;
            const score=weight[g]*(g===0?0.34:1);
            if(score>value){best=g;value=score;}
            if(p>=224&&a>liveWeight){slot=p;liveWeight=a;}
        }
        if(coverage<0.37)return -1;
        if(!best||value<0.11)return light(edge,9*(dy-dx));
        if(best>=17&&slot)return live(slot);
        const k=color[best]/weight[best],p=floor(k)*3;
        const ch=a=>palette[a]+(palette[a+3]-palette[a])*(k-floor(k));
        const c=rgb(ch(p),ch(p+1),ch(p+2));
        const x=(i+0.5)/8,y=(j+0.5)/8,t=weight[best];
        const relief=(dy-dx)*46;
        const rough=rock||id===842||id===790;
        const highlight=rough?1.46*fleck(x,y):12*beam(t-0.36,0.22)+10*sin(x-0.6*y);
        return mix(light(c,highlight+relief-13*beam(t-0.17,0.08)),edge,(0.7-coverage)*2.46);
    };
}

export function artifactBrush(source,id,n,palette){
    if(id===577)return pedestal(n,palette);
    const {w,h,pixels}=source;
    const color=p=>palette[p*3]*65536+palette[p*3+1]*256+palette[p*3+2];
    const live=slot=>({slot,color:color(slot)});
    const base=relief(source,id,palette,live);
    const keyTone=id===641?color(pixels.find(p=>p>0&&p<224)??236):0;
    return (i,j)=>{
        const x=(i+0.5)/8,y=(j+0.5)/8;
        const a=x-w/2,b=y-h/2;
        if(id===707)return sword(n,x,y,live);
        if(id===990)return core(x,y,n,base(i,j),live);
        if(id===747)return cage(x,y,n,live);
        if(id===748)return well(x,y,n,base(i,j),live);
        if(id===789)return embedded(x,y,base(i,j));
        if(id===641&&![2,16,17,27,28,29,30].includes(n))
            return key(x,y,n,w,h,keyTone,live);
        if(id===955&&n>=2&&n<=6)return pendant(x,y,n);
        if(id===885||id===548){
            const shaft=handle(id,n,x,y,w,h);
            if(shaft!==undefined)return shaft;
        }
        if(id===842&&n===6){
            // The silk is all transform ink. Draw individual threads and
            // leave the gaps open for the original two glass commands.
            const u=(x-8.3)/8,v=(y-7.6)/6.9;
            const r=hypot(u,v),theta=atan2(v,u);
            if(r>1+0.053*cos(9*theta))return -1;
            const warp=abs(sin(r*17+0.46*cos(theta*7)));
            if(warp<0.25||r*abs(sin(theta*7+0.32*r))<0.13)
                return light(0xddcee2,28*sin(8*r+theta));
            return -1;
        }
        if(id===771)return wand(n,x,y,w,h);
        if(id===759)return ring(n,a,b,live);
        if(id===785){
            const u=a/2.81,v=b/1.96,r=hypot(u,v);
            if(r>1)return -1;
            // The Orb is polished black, with the bright reflection just
            // above its centre. Preserve the squat 6 by 4 silhouette.
            const c=oval(u,v,0x35333c,0xa4acc6);
            return light(c,79*beam(hypot(u-0.11,v+0.39),0.16)+34*beam(r-0.82,0.08)*clamp(u-v));
        }
        if(id===877)return rune(x,y,n,w,h);
        if(id===330||id===746){
            const u=a/(w*0.5),v=b/(h*0.5);
            if(max(abs(u),abs(v),0.707*(abs(u)+abs(v)))>0.99)return -1;
            if(id===746)return jewel(u,v,0x888aff);
            const stones=[0xefc629,0xb30820,0x1011d5,0xff7a08,0x15ac0a,0x890582,0x242227,0xd0ccc5];
            const c=jewel(u,v,stones[n]);
            return n===6?mix(c,0x131017,0.34):c;
        }
        if(id===786)return prism(x,y,1,w,h);
        if(id===981)return prism(x,y,n,w,h);
        if(id===968)return cased(x,y,n);
        if(id===726)return lens(x,y,n);
        if(id===729&&hypot((x-5.18)/5.21,(y-4.81)/4.77)<1)
            return oval((x-5.18)/5.21,(y-4.81)/4.77,0xb7b6d6,0xffffff);
        if(id===668){
            if(n>=8){
                const u=(x+y)*0.7071,v=(x-y)*0.7071;
                const red=[0x5a080a,0x901214,0xb11418,0xd63028,0xef3950];
                const centre=[0x7d0c11,0xaf4303,0xea6708,0xffac55,0xffebdf];
                const hot=n>12?light(0x454142,36*beam(v,0.25)+17*v+24*(15-n)):
                    mix(red[n-8],centre[n-8],beam(u-13.3,10)*beam(v,0.61));
                return sword(0,x,y,live,hot);
            }
            const k=base(i,j);
            if(x<17.7&&k!==-1){
                const t=abs(y-3);
                if(t>1.72)return edge;
                return light(k,33*beam(t,0.19)+41*beam(y-1.69,0.16)-17*(y-3));
            }
            return k;
        }
        if(id===178){
            const t=min(x,y,w-x,h-y);
            if(t<0.37)return 0x361f16;
            if(t<1.16)return light(0xc28d49,27*cos(x+y));
            const p=pixels[(j>>3)*w+(i>>3)];
            const c=color(p);
            return light(mix(c,0xecd295,0.23),fleck(x,y)+12*sin(1.65*x)-16*beam(y-7,0.23));
        }
        return base(i,j);
    };
}

// The four jewels stay fixed as the blue band travels down the Core.
// The source supplies the actual onset, expansion and retreat of the band.
function core(x,y,n,source,live){
    const u=x-(n?10.5:7.53),v=y-(n?10.5:7.53);
    const a=(u+v)*Math.SQRT1_2,b=(u-v)*Math.SQRT1_2;
    const r=hypot(u,v),rr=hypot(b,max(0,-a,a-10.06));
    const steel=light(0x403e47,74*beam(b-2.4,2.31)+14*sin(b*0.91)-41*beam(abs(b)-6.85,1));
    let c=-1;
    if(rr<7.44){
        c=steel;
        if(source!==-1&&typeof source==='number'&&(source&255)>(source>>16)+36)
            c=mix(0x01023c,light(source,41*beam(b-2.12,1.6)),0.95);
        if(rr>7.05)c=edge;
    }
    if(!n){
        if(r<7.54)c=r>7.07?edge:light(0x25232d,70*beam(r,3.91)+13*beam(r-5.98,0.35));
        return c;
    }
    const p=abs(u),q=abs(v),large=max(p,q),small=min(p,q);
    const d=min(abs(p-q),abs(p+q-7.96));
    if(large<8.21){
        if(r<8.29)c=r>7.94?edge:light(0x262632,28*beam(r-7.46,0.23));
        if(d<1.72&&large<7.27){
            const gleam=54*beam(d-0.48,0.22);
            c=d>1.4?edge:light(0x746f70,gleam+3*u-4*v-30*d);
        }
    }
    const vertical=p<q;
    const col=vertical?0xeaa721:u>0?0xae1027:0x1313c2;
    const stud=hypot(large-8.72,small-4.08);
    if(stud<1.7)c=jewel((large-8.72)/1.72,(small-4.08)/1.71,col);
    if(large>6.6&&large<8.35&&abs(small-4.08)<0.64)c=mix(edge,col,0.76);
    if(hypot(large-4.81,small)<1.74)c=jewel((large-4.81)/1.71,small/1.71,col);
    if(r<1.12)c=oval(u/1.12,v/1.12,0x999ba5,0xfffffa);
    if(v<0&&typeof source==='object')return source;
    if(v<0&&stud<0.46&&vertical)return live(251);
    return c;
}
function pendant(x,y,n){
    const gold=n>2;
    const band=gold?0xe4a21c:0xa3a2ac, shine=gold?0xffeca0:0xf9ffff;
    let c=-1;
    // Alternating oval chain links, with open centres.
    for(let k=0;k<10;k++){
        const t=k*0.62832;
        const u=x-(4.8+3.85*cos(t)),v=y-(5.85+2.19*cos(t)+4*sin(t));
        const ang=atan2(4*cos(t)-2.19*sin(t),-3.85*sin(t));
        const a=u*cos(ang)+v*sin(ang),b=v*cos(ang)-u*sin(ang);
        const r=hypot(a/1.74,b/(k%2===0?0.97:0.62));
        if(r>1.25||r<0.42)continue;
        c=r>1||r<0.59?edge:gradient(mix(edge,band,0.41),band,shine,0.58+0.44*(u-v));
    }
    const u=x-7.24,v=y-13.16;
    if(!gold){
        if(abs(u)+abs(v)<3.77)return jewel((u+v)/3.79,(v-u)/3.79,0xaaaaaf);
        return c;
    }
    const r=hypot(max(abs(u)-1.48,0),max(abs(v)-1.6,0));
    if(r<1.07){
        if(r>0.81)return edge;
        c=gradient(0x78410e,band,shine,0.49+0.28*(u-v));
        if(hypot(u,v)<1.65)c=jewel(u/1.65,v/1.65,[0xee202f,0x1d14c8,0x179f23,0x930582][n-3]);
    }
    return c;
}
function handle(id,n,x,y,w,h){
    const staff=id===885;
    const diagonal=staff?n===1:n<2;
    const u=diagonal?(x+y)*Math.SQRT1_2:n===3?w-x:n===4?h-y:y;
    const v=diagonal?(x-y-(staff?0:n===0?3:-3))*Math.SQRT1_2:n===3?y-h/2:x-w/2;
    const neck=diagonal?staff?11.22:13.68:staff?5.46:9.82;
    if(u<neck)return;
    if(n===1&&abs(u-20.55)<1.82)return -1;
    if(staff&&n>=2&&abs(u-17.5)<1.5)return -1;
    const end=diagonal?(staff?38.3:37.1):n===3?w:h;
    if(u>end||abs(v)>1.29)return -1;
    if(abs(v)>0.97||u>end-0.24)return edge;
    const t=u-neck;
    if(t<(staff?2.73:1.26)||end-u<0.78)
        return light(staff?0xe2ab2b:0x847875,57*beam(v-0.41,0.29)-33*cos(t*4.2));
    return light(staff?0x763e16:0x955b41,48*beam(v-0.25,0.41)-32*abs(v)+9*sin(12*v+0.52*u));
}

// The opened cage has no middle rails. The animated and unlit closed
// variants share a bowed iron lattice, with light on the charged bars.
function cage(x,y,n,live){
    const open=n===2;
    x+=open?1:0;
    const t=y-0.58;
    if(t<0||t>53.88)return -1;
    const width=6.47+5.43*beam(y-21,11)+2.13*beam(y-35,15);
    const r=min(open?11.58:12.66,width)*sqrt(clamp(min(t,54-t)/3.3));
    const dx=x-14.91-1.47*Math.tanh((y-36)/8);
    if(abs(dx)>r+0.83)return -1;
    const q=dx/max(1,r);
    const level=y-3.6*q-2.39*q*q;
    const vertical=abs(dx)-r;
    let d=abs(vertical);
    let side=vertical*Math.sign(dx);
    const ring=level-3.84*Math.round((level-0.4)/3.84)-0.4;
    if(!open||level<15.5||level>30.72&&level<42.4){
        if(abs(ring)<d){d=abs(ring);side=-ring;}
        if(!open){
            const rail=dx-r*[-0.79,-0.48,-0.11,0.26,0.6,0.85].reduce((a,b)=>abs(q-a)<abs(q-b)?a:b);
            if(abs(rail)<d||abs(rail)<0.5){d=abs(rail);side=rail;}
        }
    }
    if(t<2.6||t>51.15)d=min(d,0.44);
    if(d>0.85)return -1;
    if(d>0.62)return n?0x0f0d16:0x0c2446;
    const gloss=beam(side-0.23,0.18);
    if(n)return light(0x49464a,52*gloss-31*q-23*d+fleck(x,y));
    const slot=224+(floor(3.7+2.31*cos(x*0.9+0.28*y)+1.55*sin(1.73*y))&7);
    if(d<0.27)return live(slot);
    return light(0x529cdc,59*gloss-42*q+35*beam(level-8,5));
}

function key(x,y,n,w,h,tone,live){
    const u=w>h?x:y,v=w>h?y-2.5:x-2.5;
    const len=max(w,h),r=hypot(u-len+2.54,v);
    const tooth=n===12||n===7||n===10?1:2;
    const first=n%3===0?1.65:1.21;
    const d=min(line(u,v,1.01,0,len-3.97,0),
        line(u,v,first,0,first,1.34),
        tooth===1?9:line(u,v,first+1.76,0,first+1.76,n%2?1.17:1.56),
        abs(r-1.53));
    if(d>0.87)return -1;
    if(d>0.56)return edge;
    if(n===23&&u<5.92)return live(224+floor((u+v+8)*1.35)%8);
    if(n===24&&d<0.36)return live(236);
    if(n===26&&u>len-1.48)return live(244);
    if(n===12)tone=u<5?0x1013e6:0xed183d;
    const reflection=r<2.23?0.45+0.26*(u-len+2.54-v):0.54-0.49*v;
    return gradient(mix(edge,tone,0.28),tone,mix(tone,0xffffff,0.72),reflection+0.13*cos(3*u)-d*0.26);
}
// Masonry joints are local to the stone rim and identical in both
// states, so the edge of the well does not crawl when the water returns.
function well(x,y,n,c,live){
    if(c===-1)return c;
    const u=x-21.47,v=y-21.16;
    const r=hypot(u,v),theta=atan2(v,u);
    if(n&&r<9.3){
        const g=r+0.43*sin(theta*4+r)+0.35*sin(x*2+y);
        const slot=224+(floor(20+2*g-1.27*theta+0.7*cos(3*theta))&7);
        const surf=sin(g*2+theta*3);
        if(g<8.1&&(abs(surf)<0.54 || r<1.1))return live(slot);
        const foam=light(mix(0x13256c,0x66d9fd,0.71+0.24*surf),50*beam(r,3));
        if(typeof c==='object'&&g>8)return c;
        return mix(foam,typeof c==='object'?c.color:c,(g-6.34)/2.64);
    }
    if(typeof c==='object')return c;
    if(r<9.15&&y<27)return c;
    const s=theta*1.98+0.17*sin(5*theta)+0.11*noise(x,y)+0.02*y;
    const radial=sin(PI*s)*r/6;
    const horizontal=y>31?3.5*sin((y-0.9*x)*0.53+0.15*sin(x*2)):8;
    const seam=abs(radial)<abs(horizontal)?radial:horizontal;
    const moss=(c>>8&255)>(c>>16)+1;
    const grain=21*noise(x*1.5,y*1.5)+24*noise(3*x,3*y)-22;
    if(moss)return light(mix(c,0x485320,0.24),grain*1.9);
    if((c>>16)<39)return c;
    return light(c,grain+24*beam(seam-0.35,0.19)-58*beam(seam,0.22));
}
function embedded(x,y,c){
    const u=(x+y)*Math.SQRT1_2,v=(x-y)*Math.SQRT1_2,b=abs(v);
    if(u>9.5&&u<19.7&&b<1.63){
        if(b>1.32)return edge;
        return light(v>0?0xc7cbd5:0x787680,57*beam(v,0.17)+26*cos(0.78*u));
    }
    if(u<18)return c;
    if(c===-1)return c;
    const angle=atan2(y-14,x-14);
    const split=sin(4*angle+0.13*noise(x,y))*hypot(x-14,y-14);
    return light(c,1.7*fleck(x,y)-65*beam(split,0.62)+34*beam(split-0.91,0.32));
}
