// SPDX-License-Identifier: GPL-2.0-or-later
// Black Gate vegetation. Coordinates are logical shape pixels. Each
// display pixel resolves four independent samples from the finished art.
import {brush} from './materials.mjs';
import {rgb,mix,light} from './portraits.mjs';
import {clamp,bell,noise} from './husbandry.mjs';
import {grass} from './terrain.mjs';

const {min,max,abs,floor,ceil,round,hypot,sqrt,atan2,cos,sin,PI}=Math;
const seq=(count,start=0)=>Array.from({length:count},(_,i)=>i+start);
const smooth=x=>{const t=clamp(x);return t*t*(3-2*t)};
const ramp=(a,b,c,t)=>t<0.5?mix(a,b,2*t):mix(b,c,2*t-1);
const lerp=(a,b,t)=>a+(b-a)*t;
const fract=x=>x-floor(x);
const gap=x=>abs(x-round(x));
export const wildernessFrames=new Map([
    [160,seq(12)],[181,seq(4)],[185,seq(7)],[310,seq(5)],[314,[15,16]],
    [325,seq(4)],[326,seq(3)],[328,seq(4)],[332,seq(2)],[453,seq(7,2)],
    [619,seq(4)],[631,seq(2)],[643,seq(3)],[655,seq(4)],[669,seq(6)],
    [671,seq(18)],[674,seq(5)],[683,seq(4)],[783,seq(3)],[816,seq(8)],
    [817,seq(5)],[826,seq(2)],[932,seq(4)] // 932.4 is empty
]);

// Only the 8x8 meadow variants referenced by BG/FoV map chunks.
// Preserve the two little groups of red flowers omitted by the dirt pass.
export const meadowFrames=new Map([
    [4,[2,7]],[31,[0,4,5,6,7,8,9,10,11,20,21,24,25,26,28]],
    [32,[0,1,2,5,6,9,10,13,14,17,18,19,21,22,23,25,26,27,29,30,31]],
    [33,[0,1,2,3,5,6,7,8,9,10,11,12,13,14,16,17,18,20,21,22,24,25,26]],
    [34,[0,1,6,7,10,11]],[36,[0]],[38,[26]],[41,[0,4,5,24,25,28,29]],
    [43,[24,29]],[66,[6,10,13,14]]
]);
export function wildflowers(source,n,seed){
    const ground=grass(source,n,seed);
    const spots=[];
    source.pixels.forEach((p,i)=>{
        if(p>=27&&p<=30)spots.push([4*(i%8)+2,4*(i>>3)+2]);
    });
    return (i,j)=>{
        for(const [x,y] of spots){
            const u=i%32+0.5-x,v=j%32+0.5-y;
            if(abs(u)>5.8||abs(v)>6)continue;
            const angle=atan2(v,u),r=hypot(u,1.06*v);
            const edge=4.65+0.78*cos(5*angle+0.47*x);
            if(r>edge+0.44)continue;
            if(r>edge-0.48)return 28;
            if(r<1.62)return r<1?27:30;
            return round(23+0.47*v-1.8*cos(5*angle+0.47*x));
        }
        return ground(i,j);
    };
}

const line=1,wood=2,leaf=3,fruit=4,petal=5,blade=6,flesh=7,cap=8,straw=9;
const silver=(id,n)=>id===674||id===826||(id===683||id===932)&&n===0;
function category(id,n,p){
    if(p===255)return 0;
    if(!p)return line;
    if(id===671)return cap;
    if(id===816)return p>=73&&p<=87?leaf:straw;
    if(id===160)return blade;
    if(id===314)return p<31?petal:p>=163?blade:wood;
    if(id===669||id===817){
        if(p<59)return petal;
        if(p<163)return wood;
        return id===669&&[0,4,5].includes(n)?blade:flesh;
    }
    if(id===453){
        if(n===4&&p<31||n===5&&p>=102&&p<118)return fruit;
        if(n>=6)return p>=59&&p<73?blade:wood;
    }
    if(id===185||id===325)return wood;
    if(id===326||id===619&&n<3)return p>=59&&p<73?blade:wood;
    if(id===655)return leaf;
    if(id===683&&p<=14)return wood;
    if(p>=31&&p<=87||p>=163&&p<=177||p>=200&&p<=205)return leaf;
    return wood;
}

// Estimate the local grain from the contrast on both sides of a limb
// or leaf. Double-angle components remove the sign ambiguity at forks.
function guide({pixels,w,h},id,n,palette){
    const type=Uint8Array.from(pixels,p=>category(id,n,p));
    const gray=Float32Array.from(pixels,p=>p===255?0:(palette[3*p]+2*palette[3*p+1]+palette[3*p+2])/1020);
    const at=(x,y)=>min(h-1,max(0,y))*w+min(w-1,max(0,x));
    const orient=new Float32Array(w*h*2);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        let ax=0,ay=0,wt=0;
        for(let v=y-3;v<=y+3;v++)for(let u=x-3;u<=x+3;u++){
            const gx=gray[at(u+1,v)]-gray[at(u-1,v)];
            const gy=gray[at(u,v+1)]-gray[at(u,v-1)];
            const a=1/(1+(x-u)**2+(y-v)**2);
            ax+=a*(gy*gy-gx*gx);ay-=a*2*gx*gy;wt+=a*(gx*gx+gy*gy);
        }
        const k=(x+y*w)*2;
        orient[k]=(ax+0.01)/(wt+0.08);orient[k+1]=(ay+0.046)/(wt+0.08);
    }
    const mass=new Float64Array(10),r=new Float64Array(10);
    const g=new Float64Array(10),b=new Float64Array(10);
    const sample=(x,y)=>{
        const i=floor(x),j=floor(y);
        mass.fill(0);r.fill(0);g.fill(0);b.fill(0);
        let coverage=0,total=0,ax=0,ay=0;
        for(let v=j-1;v<=j+2;v++)for(let u=i-1;u<=i+2;u++){
            const d=(u-x)**2+(v-y)**2;
            if(d>=4)continue;
            const base=1-0.25*d,q=base*base*base,a=q*base;
            const k=at(u,v),m=type[k];
            total+=a;
            if(!m)continue;
            coverage+=a;mass[m]+=a;
            const p=pixels[k]*3;
            r[m]+=a*palette[p];g[m]+=a*palette[p+1];b[m]+=a*palette[p+2];
            ax+=q*orient[k*2];ay+=q*orient[k*2+1];
        }
        if(coverage<total*0.37)return;
        let m=wood;
        for(let k=leaf;k<=straw;k++)if(mass[k]>mass[m])m=k;
        const weight=mass[m];
        const color=weight?rgb(r[m]/weight,g[m]/weight,b[m]/weight):0x221910;
        const alpha=coverage/total;
        const edge=mass[line]/coverage;
        return {m,color,alpha,edge,angle:0.5*atan2(ay,ax)};
    };
    return {type,gray,sample};
}

// Interpolate directional textures, rather than rotating coordinates
// abruptly every time a branch changes slope. Distances stay in the
// source canvas across adjoining pieces of a trunk.
function grainAt(x,y,angle){
    const a=angle*8/PI,i=floor(a);
    const lane=k=>{
        const c=cos((k&7)*PI/8),s=sin((k&7)*PI/8);
        const u=x*c+y*s,v=y*c-x*s;
        const d=v+1.43*noise(u/8,v/6)+0.39*noise(u/2,v*0.68);
        const big=noise(u/6,d/1.46)-0.5;
        const thin=noise(u*0.39,d*1.67)-0.5;
        const f=big+0.21*thin;
        return 63*big+34*thin+21*bell((f-0.11)/0.055)-47*bell(f/0.062);
    };
    return lerp(lane(i),lane(i+1),smooth(a-i));
}
function bark(color,x,y,a,white){
    const channel=grainAt(x,y,a);
    const rough=25*(noise(3.3*x,3.3*y)-0.5);
    const cut=noise(x/3.3,y/3.5)-0.54;
    const ridge=16*bell((cut+0.067)/0.046)-22*bell(cut/0.047);
    const base=white?mix(color,0xf6e4ca,0.12):mix(color,0x6d3918,0.066);
    return light(base,channel*(white?0.77:0.9)+rough+ridge*(white?0.61:0.85));
}

function foliageColor(c,id,n){
    if(silver(id,n)||id===816){
        const tone=clamp(0.06+((c&255)*0.24+(c>>16)*0.76)/254);
        return ramp(0x101443,0x394ccc,0xd1edff,tone);
    }
    const r=c>>16,g=(c>>8)&255,b=c&255;
    if(r>g*1.28)return mix(c,0xf39935,0.14);
    if(g>r*2&&g>80)return rgb(r+g*0.18,g*0.86,b+g*0.08);
    return mix(c,0x6d873b,0.13);
}

// A brush stroke for a single tapered leaf, needle, petal or spine.
// Split the faces at a slightly curved, lighter central rib.
function stroke(image,x,y,angle,len,radius,c,shine,curve){
    const {w,h,ink}=image;
    const u=cos(angle),v=sin(angle),extent=len+radius+0.15;
    const left=max(0,floor(8*(x-extent))),right=min(w,ceil(8*(x+extent)));
    const top=max(0,floor(8*(y-extent))),bottom=min(h,ceil(8*(y+extent)));
    const low=light(c,-24),high=mix(c,shine,0.28),rib=mix(c,shine,0.51);
    for(let j=top;j<bottom;j++)for(let i=left;i<right;i++){
        const a=(i+0.5)/8-x,b=(j+0.5)/8-y;
        const t=(u*a+v*b)/len;
        if(abs(t)>=1)continue;
        const d=(b*u-a*v)/radius+curve*(1-t*t);
        const half=1-abs(t)**1.52;
        if(abs(d)>half)continue;
        const k=j*w+i;
        ink[k]=abs(d)<0.094?rib:d>0.71*half?low:d>0?c:high;
    }
}

function crown(image,src,field,id,n,seed,palette){
    const rand=brush(seed),blue=silver(id,n),topiary=id===655,evergreen=id===453&&n<=3;
    const {w,h,pixels}=src;
    const centers=[];
    for(let k=0;k<w*h;k++){
        if(field.type[k]!==leaf)continue;
        const x=k%w,y=floor(k/w),p=pixels[k]*3;
        const tone=foliageColor(rgb(palette[p],palette[p+1],palette[p+2]),id,n);
        const tilt=evergreen?0.85+0.36*sin(0.5*x+y):rand()*PI;
        centers.push({x,y,tone,tilt,z:0.68*noise(x/4,y/4)+0.32*rand()});
    }
    centers.sort((a,b)=>a.z-b.z);
    for(const {x,y,tone,tilt,z} of centers){
        const count=topiary?4:evergreen||blue?3:2;
        const sun=blue?0xceeaff:(tone>>16)>((tone>>8)&255)*1.25?0xffc24f:0xd1e681;
        for(let j=0;j<count;j++){
            const u=0.5+1.28*(rand()-0.5),v=0.5+1.28*(rand()-0.5);
            const lean=tilt+(j%2?-1:1)*(0.23+rand()*0.71);
            const l=(0.62+0.61*rand())*(topiary?0.55:evergreen?1.37:blue?0.95:1);
            const r=l*(evergreen?0.18:blue?0.34:0.48);
            const factor=(z-0.5)*0.9+0.37*(rand()-0.5)+0.24*(0.5-v);
            const shade=mix(mix(tone,blue?0x0c1148:0x12230a,-factor*1.3),sun,factor*0.72);
            const glint=mix(shade,sun,blue?0.54:0.26);
            stroke(image,x+u,y+v,lean,l,r,shade,glint,rand()*0.62-0.31);
        }
    }
}

function frond(c,u,v,a,id){
    // The fan and Greer plant have broad folded leaves.
    const small=id===669||id===314;
    const w=small?1.63:2.74;
    const t=noise(u*0.6,v*0.6)-0.5;
    const tilt=sin(2*a);
    const pleat=gap((u+v*(0.71+0.41*tilt))/w+0.44*noise(u/7,v/5));
    const green=(c>>8)&255;
    const mid=id===160?0x226d1c:0x378f23;
    const tone=ramp(0x072c13,mid,0x9cfa56,green/255);
    const base=small?c:mix(c,tone,id===160?0.75:0.64);
    const shine=bell((pleat-0.15)/0.086)-1.2*bell(pleat/0.057);
    return light(base,0.39*grainAt(u,v,a)+21*t+16*shine+10*(noise(3*u,3*v)-0.5));
}

// Thin strips of woven material radiate out from the shared corner.
// Shape 816 is a separate platform under the upper silverleaf branches.
function nest(c,x,y,n){
    const u=x-(n%2?0:32),v=y-((n&2)?0:32);
    const radius=hypot(u,v),theta=atan2(v,u);
    const fiber=theta*32+0.53*sin(radius/7+theta*8)+0.23*noise(x/3,y/3);
    const stem=gap(fiber),ring=gap(radius*0.41+0.51*noise(x/4,y/4));
    const twist=0.54+0.4*sin(5*theta+radius*0.38);
    const weave=29*bell((stem-0.23)/0.11)-42*bell(stem/0.084);
    const tie=26*bell((ring-0.19)/0.09)-34*bell(ring/0.101);
    return light(c,lerp(weave,tie,twist*0.65)+23*(noise(3*x,3*y)-0.5));
}

function paintSpines(image,src,field,seed){
    const rand=brush(seed);
    const {type,gray}=field;
    for(let k=0;k<type.length;k++){
        if(type[k]!==flesh||rand()>0.095)continue;
        const x=k%src.w+rand(),y=floor(k/src.w)+rand();
        const theta=rand()*PI;
        const tone=mix(0x33421b,0xaec17c,gray[k]);
        stroke(image,x,y,theta,0.35,0.24,light(tone,-29),tone,0);
        for(let n=0;n<3;n++){
            const a=theta+n*2.09;
            stroke(image,x+0.22*cos(a),y+0.22*sin(a),a,0.35+rand()*0.19,
                0.098,mix(tone,0xfaf2b9,0.49),0xfff4be,0);
        }
    }
}

// Keep each fruit, blossom and mushroom at the center of its original
// colored patch, even when multiple caps share a single black outline.
function patches(type,w,m){
    const seen=new Uint8Array(type.length),out=[];
    for(let i=0;i<type.length;i++){
        if(type[i]!==m||seen[i])continue;
        const q=[i];
        let xmin=w,ymin=Infinity,xmax=0,ymax=0;
        seen[i]=1;
        for(let j=0;j<q.length;j++){
            const k=q[j],x=k%w,y=floor(k/w);
            xmin=min(xmin,x);xmax=max(xmax,x);ymin=min(ymin,y);ymax=max(ymax,y);
            for(const a of [k+w,k-w,x?k-1:-1,x+1<w?k+1:-1]){
                if(!seen[a]&&type[a]===m){q.push(a);seen[a]=1}
            }
        }
        out.push({x:(xmin+xmax+1)/2,y:(ymin+ymax+1)/2,w:xmax-xmin+1,h:ymax-ymin+1,count:q.length});
    }
    return out;
}

function accents(image,src,field,id,n,seed){
    const rand=brush(seed);
    for(const kind of [fruit,cap,petal])for(const o of patches(field.type,src.w,kind)){
        if(o.count<2&&kind!==fruit)continue;
        if(kind===petal){
            if(id===314)continue;
            const len=min(1.33,max(0.48,sqrt(o.count)*0.33));
            const hi=id===669?0xffafa2:0xffef96;
            for(let i=0;i<6;i++){
                const a=i*PI/3+0.28;
                stroke(image,o.x+len*0.68*cos(a),o.y+len*0.68*sin(a),a,len*0.81,
                    len*0.4,id===669?0xc82837:0xddab23,hi,-0.34);
            }
            stroke(image,o.x,o.y,0,len*0.42,len*0.35,0xf9d862,0xfff5a1,0);
            continue;
        }
        const mushroom=kind===cap;
        const rx=mushroom?o.w*0.49:min(1.52,0.39+sqrt(o.count)*0.46);
        const ry=mushroom?o.h*0.46:rx*1.06;
        const blush=rand();
        const low=mushroom?0x4a332b:n===4?0x520d0e:0x623522;
        const mid=mushroom?0xc2aa91:n===4?0xbc2118:0xcd8654;
        const hi=mushroom?0xfff2d6:n===4?0xff7452:0xffce91;
        for(let j=max(0,floor(8*(o.y-ry)));j<min(image.h,8*(o.y+ry));j++)
            for(let i=max(0,floor(8*(o.x-rx)));i<min(image.w,8*(o.x+rx));i++){
                const x=((i+0.5)/8-o.x)/rx,y=((j+0.5)/8-o.y)/ry;
                const r=hypot(x,y);
                if(r>1)continue;
                const z=sqrt(1-r*r);
                const shine=bell((x+0.34)/0.21)*bell((y+0.4)/0.17);
                const shade=0.13+0.47*z-0.27*y-0.11*x+0.12*(blush-0.5);
                let c=light(ramp(low,mid,hi,shade),shine*73+12*(noise(i*0.41,j*0.41)-0.5));
                if(mushroom&&y>0.47-0.29*x*x)
                    c=mix(c,0x402e25,0.45+0.2*sin(15*x));
                image.ink[j*image.w+i]=c;
            }
        if(!mushroom&&rx>0.78)
            stroke(image,o.x+0.16,o.y-ry*0.91,-0.93,0.54,0.17,0x544323,0xa0b04d,0.3);
    }
}

// Palm crowns are sufficiently large for individually split leaflets.
// Endpoints follow the tips of the three original silhouettes. Each row
// gives the bend, tip, half-width and light level of a projecting frond.
const palms=[
    [22,20,[
        [6,5,0.7,21,4.6,0.46],[7,16,1,29,4.8,0.36],
        [14,-3,30,2,5.1,0.60],[33,3,50,11,4.1,0.67],
        [59,10,51.2,33.4,5.2,0.81],[43,22,47,38,4.2,0.48],
        [0,25,11,48,6.5,0.36],[19,34,36,48,6.6,0.67]]],
    [25,14,[
        [16,4,9,1.2,5.6,0.43],[25,5,28,2,3.3,0.54],
        [53,-1,58,28,6.5,0.57],[16,30,27,39,4.8,0.31],
        [1,16,12,46,7.5,0.43],[38,16,56,41,8.1,0.56]]],
    [25,19,[
        [11,-1,2,18,5.3,0.87],[32,-3,47,11,6.5,0.62],
        [38,6,54,31,5.0,0.41],[24,5,34,2,5.6,0.81],
        [2,10,9,38,5.4,0.48],[44,12,44,36,6.3,0.44],
        [19,35,31,46,9.1,0.61]]]
];
function palmFronds(image,n,seed){
    const [x,y,fronds]=palms[n-6],rand=brush(seed);
    for(const [cx,cy,ex,ey,r,sun] of fronds){
        const length=hypot(cx-x,cy-y)+hypot(ex-cx,ey-cy);
        const count=ceil(length*0.83),spine=[];
        let lastU=x,lastV=y;
        for(let j=0;j<=count;j++){
            const t=j/count,s=1-t;
            const u=x*s*s+2*t*s*cx+t*t*ex,v=y*s*s+2*t*s*cy+t*t*ey;
            const a=atan2(s*(cy-y)+t*(ey-cy),s*(cx-x)+t*(ex-cx));
            const width=r*(sin(PI*t)**0.68)*(0.86+0.14*sin(t*6.28));
            const lightness=sun+0.19*sin(t*4.7-0.98)-0.13;
            for(const side of [-1,1]){
                const angle=a+side*(1.15-0.48*t+0.14*rand());
                const len=width*(0.51+0.14*rand())*(rand()<0.07?0.75:1);
                const bladeAngle=angle+0.16*sin(angle);
                const tint=lightness+0.17*rand()-0.14*sin(angle);
                const c=ramp(0x04301b,0x279226,0xaadd52,tint);
                const bx=u+cos(angle)*len*0.80,by=v+sin(angle)*len*0.80;
                const thick=min(1.29,0.38+len*0.36);
                stroke(image,bx,by,bladeAngle,len*1.08,thick+0.14,
                    mix(c,0x042011,0.66),c,side*0.37);
                stroke(image,bx,by,bladeAngle,len,thick,c,light(c,75),side*0.37);
            }
            if(j>0)spine.push([(u+lastU)/2,(v+lastV)/2,a,
                hypot(u-lastU,v-lastV)*0.84,0.39-0.24*t,lightness]);
            lastU=u;lastV=v;
        }
        for(const [u,v,a,l,r,t] of spine)
            stroke(image,u,v,a,l,r,ramp(0x153210,0x5e8822,0xc3e85c,t),0xe1ec7d,0);
    }
}

// The original trunk is interrupted wherever a frond crosses it. Draw
// a continuous taper underneath so light can pass through the leaflets
// without making the crown appear to float.
function palmTrunk(image,n){
    const [x,y]=palms[n-6];
    const [cx,cy,ex,ey,r]=[[44,34,58,55,4.26],[40,33,60,60,4.73],[52,34,56,56,6.68]][n-6];
    const path=[];
    for(let k=0;k<=32;k++){
        const t=k/32,s=1-t;
        path.push({x:x*s*s+2*t*s*cx+t*t*ex,y:y*s*s+2*t*s*cy+t*t*ey});
    }
    for(let j=0;j<image.h;j++)for(let i=0;i<image.w;i++){
        const u=(i+0.5)/8,v=(j+0.5)/8;
        if(u<x-6||v<y-6)continue;
        let best=100,t=0,side=0;
        for(let k=0;k<32;k++){
            const a=path[k],b=path[k+1],dx=b.x-a.x,dy=b.y-a.y;
            const q=clamp(((u-a.x)*dx+(v-a.y)*dy)/(dx*dx+dy*dy));
            const X=u-a.x-q*dx,Y=v-a.y-q*dy,d=X*X+Y*Y;
            if(d<best){best=d;t=(k+q)/32;side=X*dy-Y*dx}
        }
        const dist=sqrt(best),xsec=dist*(side<0?-1:1);
        const s=16*t+0.12*xsec+0.084*xsec*xsec+0.32*noise(u/3,v/3);
        const radius=2.37+0.73*t+smooth((t-0.68)/0.32)*(r-3.1)+0.55*fract(s)+0.48*(noise(u,v)-0.5);
        if(dist>radius)continue;
        const z=clamp(0.49+0.29*xsec/radius+0.16*sin(t*13)+0.16*noise(t*61,xsec/1.3));
        const groove=23*bell((fract(s)-0.77)/0.11)-35*bell(gap(s)/0.12);
        const base=ramp(0x2c190f,0x77411e,0xc48d52,z);
        const grain=29*(noise(xsec*1.75,t*16)-0.5)+15*(noise(u*3,v*3)-0.5);
        const c=light(base,grain+groove-31*(1-smooth(t/0.34)));
        image.ink[j*image.w+i]=mix(0x1c140e,c,smooth((radius-dist)*1.68));
    }
}

// Continuous woody stems under the open fronds. Widths taper from
// the exposed root ball to the growing tip of each plant.
function stem(image,path){
    for(let k=1;k<path.length;k++){
        const [x,y,r]=path[k-1],[ex,ey,er]=path[k];
        const dx=ex-x,dy=ey-y,len=hypot(dx,dy),a=atan2(dy,dx);
        const margin=max(r,er)+0.5;
        const right=min(image.w,ceil(8*(max(x,ex)+margin)));
        const bottom=min(image.h,ceil(8*(max(y,ey)+margin)));
        for(let j=max(0,floor(8*(min(y,ey)-margin)));j<bottom;j++)
            for(let i=max(0,floor(8*(min(x,ex)-margin)));i<right;i++){
                const u=(i+0.5)/8,v=(j+0.5)/8;
                const t=clamp(((u-x)*dx+(v-y)*dy)/(len*len));
                const d=hypot(u-x-t*dx,v-y-t*dy);
                const radius=lerp(r,er,t)+0.65*(noise(u,v)-0.5);
                if(d>radius)continue;
                const tone=clamp(0.21+0.47*(1-d/radius)+0.33*(y+t*dy-v)/radius);
                const c=bark(ramp(0x321e15,0x81502a,0xd3a369,tone),u,v,a,false);
                image.ink[j*image.w+i]=mix(0x241913,c,smooth(1.8*(radius-d)));
            }
    }
}

// A curved rachis and staggered pinnae for each of the three original
// fern poses. Each path runs from the root out to the tip of the frond.
const ferns=[
    [[47,49,22,30,21,3,11],[48,49,20,39,3,49,8],[46,49,41,24,55,19,7],[48,50,56,44,57,36,5]],
    [[47,44,40,17,54,2,11],[46,44,32,18,3,33,11],[46,45,25,37,12,55,8],[48,44,60,39,58,29,7]],
    [[46,45,35,8,59,4,11],[46,44,24,13,4,22,12],[46,44,25,36,4,52,9],[47,46,60,46,65,56,6]]
];
function fern(image,n,seed){
    const rand=brush(seed);
    const roots=[
        [[55,57,4.8],[52,53,4],[46,49,3.2]],
        [[58,55,5.8],[53,49,6],[46,44,4]],
        [[55,57,5.6],[51,50,6],[46,44,4]]
    ];
    const [x,y]=roots[n][0];
    stem(image,[[x-9,y+3,0.42],[x-5,y+2,1.41],[x,y,2.2]]);
    stem(image,[[x+3,y-9,0.47],[x+2,y-5,1.34],[x,y,2.2]]);
    stem(image,roots[n]);
    for(const [x,y,cx,cy,ex,ey,r] of ferns[n]){
        const count=ceil((hypot(x-cx,y-cy)+hypot(ex-cx,ey-cy))/2.53);
        for(let i=0;i<count;i++){
            const t=(i+0.48)/count,s=1-t;
            const u=x*s*s+2*t*s*cx+t*t*ex,v=y*s*s+2*t*s*cy+t*t*ey;
            const a=atan2(s*(cy-y)+t*(ey-cy),s*(cx-x)+t*(ex-cx));
            const len=r*(0.55+0.49*sin(t*PI))*(1-t**4);
            for(const side of [-1,1]){
                const b=a+side*(1.10+0.26*rand());
                const l=len*(0.45+0.16*rand());
                const U=u+cos(b)*l,V=v+sin(b)*l;
                const tint=0.19+0.47*t+0.29*rand()-0.14*sin(b);
                const c=ramp(0x0d3810,0x3f981b,0xb6ed43,tint);
                stroke(image,U,V,b,l*1.15,1.24,mix(c,0x09260a,0.69),c,0.71*side);
                stroke(image,U,V,b,l*1.09,0.94,c,0xe4fa79,0.71*side);
            }
            stroke(image,u,v,a,2.55,0.48,0x4d881b,0xddf77e,0);
        }
    }
}

function yucca(image,n,seed){
    const tufts=n===0?[[35,33,13,13]]:n===4?[[20,15,17,14]]:
        [[23,16,21,15],[24,40,17,14],[52,30,16,14]];
    const rand=brush(seed);
    if(n===4)stem(image,[[38,34,3.02],[34,29,2],[25,23,1.52],[20,15,0.96]]);
    if(n===5){
        stem(image,[[65,57,4.01],[51,55,2.24],[37,51,1.45],[24,40,0.94]]);
        stem(image,[[65,57,4.12],[60,45,2.77],[47,33,2.21],[34,28,1.62],[23,16,1.31]]);
        stem(image,[[65,57,4.12],[64,47,2.77],[61,40,1.96],[52,30,1.3]]);
    }
    if(n===0)for(let k=0;k<50;k++){
        const t=rand(),d=(rand()-0.5)*(2+8*sin(t*PI));
        const u=3+t*9+d*0.69,v=2.5+t*9-d*0.69;
        const c=ramp(0x72904a,0xc3ce9a,0xfffee0,0.53+0.44*rand()-0.33*t);
        stroke(image,u,v,0.65+rand(),1.33,0.7,c,0xfffff2,0.4);
    }
    for(const [x,y,w,h] of tufts){
        for(let j=0;j<28;j++){
            const a=j*2.4+rand()*0.44;
            const span=(j<14?0.83:0.42)+0.22*rand();
            const u=cos(a)*span*w*0.45,v=sin(a)*span*h*0.45;
            const t=0.22+rand()*0.4+0.19*(j/28)-0.17*sin(a);
            const c=ramp(0x1a260e,0x596a28,0xd1df9b,t);
            stroke(image,x+u,y+v,atan2(v,u),hypot(u,v)*1.19,1.03+rand()*0.46,
                c,0xeae6b6,rand()-0.5);
        }
    }
}

export function wilderness(src,id,n,seed,palette){
    const w=src.w*8,h=src.h*8,ink=new Int32Array(w*h).fill(-1);
    const image={w,h,ink};
    if(id===453&&n>=6){
        palmTrunk(image,n);
        palmFronds(image,n,seed);
        return (i,j)=>ink[j*w+i];
    }
    if(id===619&&n<3){
        fern(image,n,seed);
        return (i,j)=>ink[j*w+i];
    }
    if(id===669&&n>=4){
        yucca(image,n,seed);
        return (i,j)=>ink[j*w+i];
    }
    const field=guide(src,id,n,palette);
    const white=silver(id,n);
    // The Greer animation retraces its opening sequence. Repeated
    // mushroom cels and the two giant trunks also share their grain.
    if(id===160||id===631||id===671)seed=id;
    const ox=(seed&127)-src.left,oy=((seed>>>8)&127)-src.above;
    const contour=white?0x18182d:id===160||id===326||id===619?0x0b2112:0x1e1511;
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        const x=(i+0.5)/8,y=(j+0.5)/8;
        const u=x+ox,v=y+oy;
        const s=field.sample(x-0.5,y-0.5);
        if(!s||s.alpha<0.49)continue;
        let c=s.color;
        if(s.m===wood)c=bark(c,u,v,s.angle,white);
        if(s.m===leaf)c=mix(foliageColor(c,id,n),white?0x0c1232:0x182411,0.27);
        if(s.m===blade)c=frond(c,u,v,s.angle,id);
        if(s.m===straw)c=nest(c,x,y,n);
        if(s.m===flesh){
            const d=grainAt(u,v,s.angle);
            c=light(mix(c,0x68965c,0.16),d*0.36+16*(noise(u*3,v*3)-0.5));
        }
        if(s.m===petal)c=light(c,18*(noise(u*2,v*2)-0.3));
        const shade=smooth((s.edge-0.26)*1.20);
        ink[j*w+i]=mix(c,contour,shade);
    }
    if(field.type.includes(leaf))crown(image,src,field,id,n,seed,palette);
    if(id===669&&n===0)yucca(image,n,seed);
    if(field.type.includes(flesh))paintSpines(image,src,field,seed);
    accents(image,src,field,id,n,seed);
    return (i,j)=>ink[j*w+i];
}
