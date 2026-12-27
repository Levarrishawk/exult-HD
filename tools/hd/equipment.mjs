// SPDX-License-Identifier: GPL-2.0-or-later
// Black Gate world shapes. The hand is a deliberate gap in many of
// these sprites. Keep the original extents and draw around that gap.
import {light,mix} from './portraits.mjs';
import {noise} from './husbandry.mjs';

const carried=[278,474,547,548,549,550,551,552,553,555,557,559,561,562,
    563,564,565,567,590,591,592,593,594,595,596,597,598,599,600,601,602,
    603,604,605,606,608,614,618,622,624,629,630,635,636,637,647,659,662,
    701,707,771,782,792,885];
const spinning=new Set([550,552,555,557,565,592,593,594,605,782]);
const wearables=[159,285,295,296,297,298,353,383,444,539,541,542,543,545,
    569,570,571,572,573,574,575,576,578,579,580,582,584,585,586,587,588,
    609,638,640,650,663,666,686,692,738,759,785,801,835,836,838,843,888,955,1004];
const variants=new Map([[285,3],[444,2],[543,3],[545,3],[572,3],[578,3],[587,2],
    [609,3],[640,2],[650,2],[663,3],[692,2],[738,6],[759,2],[888,2],[955,12]]);
const frames=n=>Array.from({length:n},(_,i)=>i);
export const equipmentFrames=new Map();
for(const id of carried)
    equipmentFrames.set(id,spinning.has(id)?frames(24).filter(n=>n<5||n>=8):frames(5));
for(const id of wearables)equipmentFrames.set(id,frames(variants.get(id)??1));

const {min,max,abs,hypot,sin,cos,exp,floor}=Math;
const clamp=x=>min(1,max(0,x));
const bell=(v,w)=>exp(-((v/w)**2));
const ink=0x151217;
const rims=new Set([541,542,543,545,572,578,609,638,663]);
const mail=new Set([539,570,571,575]);
const folds=new Set([285,444,574,738,838]);
const hide=new Set([569,579,582,584,585,587,588,801,1004]);
const metals=new Set([353,383,573,576,580,586,666,686,835,836,843]);
const dyes=[[0,0],[1,14],[15,15],[16,30],[31,46],[47,58],[59,72],[73,87],
    [88,101],[102,117],[118,133],[134,147],[148,162],[163,177],[178,191],
    [192,208],[209,223],[224,231],[232,239],[240,243],[244,247],[248,251],[252,254]];
const group=Uint8Array.from({length:255},(_,p)=>dyes.findIndex(([a,b])=>p>=a&&p<=b));

// Separate silhouette, material and lighting kernels. The broad kernel
// estimates curvature. The narrow one keeps thin diagonals and pinpricks
// of animated color even when they occupy only a single source pixel.
const kernels=frames(64).map(k=>{
    const x=(k%8-3.5)/8,y=((k>>3)-3.5)/8, taps=[];
    let total=0;
    for(let v=-2;v<=2;v++)for(let u=-2;u<=2;u++) {
        const dx=u-x,dy=v-y,d=dx*dx+dy*dy;
        if(d>4.85)continue;
        const a=exp(-d*2.03);
        total+=a;
        taps.push({u,v,dx,dy,a,b:exp(-d*0.89),fine:exp(-d*3.98)});
    }
    for(const t of taps)t.a/=total;
    return taps;
});

function cloth(id,x,y,col) {
    const u=x+0.19*y+0.92*sin(y*0.57+x*0.23);
    const fold=sin(u*1.53)+0.31*sin(u*2.42-0.3*y);
    const grain=(noise(x*4,y*3)-0.5)*9;
    return light(col,grain+10*fold+4*sin(10*x+y)-12*bell(fold+1,0.27));
}
function leather(id,x,y,col,edge) {
    const p=0.83*x+0.55*y;
    const fleck=(noise(x*4,y*4)-0.5)*19+(noise(x*1.43,y*1.56)-0.5)*14;
    const seam=bell(edge-0.25,0.077);
    const thread=sin(p*7.14)>-0.15?36:-24;
    if(id===801) {
        const d=y-6.1+0.057*(x-8)**2;
        col=light(col,25*bell(d+0.38,0.22)-39*bell(d,0.26));
    }
    return light(col,thread*seam+fleck);
}

function rings(id,x,y,c) {
    const row=y/1.12;
    const u=x/1.27+0.5*(floor(row)%2),v=row-floor(row)-0.5;
    const dx=u-floor(u)-0.5;
    const r=hypot(dx,1.28*(v-0.16*dx));
    const edge=bell(r-0.36,0.11);
    const beam=(0.42-2.5*v-1.1*dx)*edge;
    const base=id===570?0x6b5843:0x474751;
    return light(mix(c,base,0.22),56*beam-37*bell(r,0.23)-14*bell(v-0.36,0.12));
}

// Cast steel has cool shadow, reflected sky and a warm lower edge.
// The narrow bevel follows the local surface normal as the item turns.
function polish(col,t,edge,nx,ny,grit) {
    const sky=bell(t-0.61,0.23), sun=bell(t-0.84,0.083);
    const face=mix(0x191720,0xd3d5d8,t);
    let c=mix(col,face,0.71);
    c=mix(c,0x586a83,0.47*bell(t-0.44,0.16));
    c=mix(c,0xfff8d9,0.77*sun);
    const reflection=bell(edge-0.35,0.14);
    return light(c,13*sky+grit+reflection*(56*nx+41*ny+12)-24*bell(edge-0.63,0.14));
}

function shade(id,g,val,col,x,y,edge,nx,ny) {
    const [lo,hi]=dyes[g];
    const p=(hi-val)/max(1,hi-lo);
    const grain=(noise(4.81*x,4.81*y)-0.5)*8;
    const shine=bell(edge-0.34,0.17);
    if(folds.has(id))return cloth(id,x,y,col);
    if(g===10 || g===12 && !hide.has(id) && id!==888) {
        if(mail.has(id))return rings(id,x,y,light(col,12));
        const t=clamp(p+(p-0.5)*0.22+0.06);
        let c=polish(col,t,edge,nx,ny,grain);
        if(metals.has(id)||rims.has(id)) {
            const reflection=0.13*sin(0.73*y+0.25*x);
            c=light(c,27*bell(t+reflection-0.71,0.08)-14*bell(t-0.43,0.055));
            if(rims.has(id))c=light(c,25*bell(edge-0.32,0.11)-16*bell(edge-0.18,0.07));
        }
        return c;
    }
    if(g===1 || g===5) {
        const dark=g===5?0x423614:0x552808, mid=g===5?0xb5902c:0xe79c2c;
        const body=mix(dark,mid,1.42*p);
        const glint=0.81*bell(p-0.79,0.19)+0.23*shine;
        const warm=mix(body,0xffefb5,glint);
        return light(mix(warm,col,0.24),grain+(nx+ny)*44*shine);
    }
    if(hide.has(id))return leather(id,x,y,col,edge);
    if([9,11,14,16].includes(g)) {
        const streak=noise(3.1*(x-y),0.52*(x+y))-0.5;
        const c=mix(col,mix(0x301913,0xd99b5d,p),0.39);
        return light(c,grain+21*streak+shine*(18+34*(nx+ny)));
    }
    return light(col,grain+shine*28*(nx+ny));
}

// Fine curves and continuous highlights on the long, thin silhouettes.
// Points are in the source frame. Cubic spans preserve sharp returns
// while keeping the bright edge smooth through a diagonal reflection.
function curves({w,h},id,n) {
    const width=w*8, data=new Int32Array(width*h*8).fill(-1);
    function stroke(points,radius,base,high,trim=false) {
        const dist=new Float32Array(data.length).fill(Infinity);
        for(let k=0;k+3<points.length;k+=3) {
            const [a,b,c,d]=points.slice(k,k+4);
            for(let j=0;j<=140;j++) {
                const t=j/140,s=1-t;
                const pos=i=>s**3*a[i]+3*s*s*t*b[i]+3*s*t*t*c[i]+t**3*d[i];
                const x=pos(0),y=pos(1);
                const angle=i=>s*s*(b[i]-a[i])+2*s*t*(c[i]-b[i])+t*t*(d[i]-c[i]);
                const u=angle(0),v=angle(1),len=max(0.001,hypot(u,v));
                const along=(k/3+t)*3/(points.length-1);
                const r=radius*(0.53+0.47*min(1,4*along,5-5*along));
                for(let i=max(0,floor(8*(x-r)));i<min(width,8*(x+r));i++)
                    for(let q=max(0,floor(8*(y-r)));q<min(8*h,8*(y+r));q++) {
                        const dx=(i+0.5)/8-x,dy=(q+0.5)/8-y;
                        const z=hypot(dx,dy)/r,p=q*width+i;
                        if(z>=1 || z>=dist[p])continue;
                        dist[p]=z;
                        const normal=(v*dx-u*dy)/(len*r);
                        const stripe=bell(normal-0.23,0.31);
                        let shade=mix(base,high,0.12+0.53*stripe+0.27*bell(along-0.24,0.23));
                        if(trim)shade=light(shade,11*sin(10*normal+along*3)+18*bell(normal+0.46,0.09));
                        if(trim && (abs(along-0.86)<0.018||abs(along-0.93)<0.014))
                            shade=mix(0x623213,0xffdd83,stripe+0.18);
                        data[p]=mix(shade,ink,clamp((z-0.6)*3.8));
                    }
            }
        }
    }
    function limbs(points,r,base,high) {
        stroke(points,r,base,high,true);
        stroke(points.map(([x,y])=>id===598?[y,x]:[w-y,h-x]),r,base,high,true);
    }
    if(n>=2) {
        // The shooting poses rotate around the original WIHH grip. Draw
        // in the upward pose's coordinates, then turn each control point
        // with the stock. The downward crossbow exposes the rear tiller.
        const span=n===3?h:w;
        function part(path,...style) {
            stroke(path.map(([x,y])=>n===3?[w-y,x]:n===4?[x,h-y]:[x,y]),...style);
        }
        function pair(path,...style) {
            part(path,...style);
            part(path.map(([x,y])=>[span-x,y]),...style);
        }
        if(id===598) {
            const steel=0x282332,sky=0xe3ebf0,wood=0x4b240e,honey=0xe0a557;
            // Separate the stirrup, prod and line of the stock so the
            // raised crossbow has the same construction as the idle one.
            pair([[10.5,1.1],[6.7,0.45],[7.5,2.9],[8.8,5.2]],0.84,steel,sky);
            pair([[4.2,7.1],[4.3,9.6],[2.3,11.3],[0.42,9.35]],0.42,0x201a1a,0xb2946c);
            // The hand is just beyond the bottom edge of the upward
            // shot. Follow the grip back to the near thumb, not the bow's
            // geometric centre, including when the raised arm is mirrored.
            if(n!==4)part([[10.5,5.5],[10.6,7.6],[9.9,9.6],[7.65,11.14]],1.54,wood,honey,true);
            else {
                part([[10.5,10.5],[10.5,12],[10.5,14],[10.5,16.55]],1.22,wood,honey,true);
                part([[10.5,13.8],[10.5,14.65],[10.5,15.32],[10.5,16.4]],0.95,steel,sky);
                pair([[10.5,14.2],[9.7,14.8],[8.9,14.9],[7.9,13.3]],0.44,steel,sky);
            }
            part([[3.6,8],[4.8,4.7],[7.4,5.6],[10.5,5.45],
                [13.6,5.6],[16.2,4.7],[17.4,8]],1.55,steel,sky,true);
            part([[10.5,4.33],[10.5,4.8],[10.5,5.85],[10.5,6.74]],0.93,wood,honey);
        }else if(id===597){
            pair([[1.1,3.2],[4.9,11.6],[5.6,-2.57],[13,2.86],
                [13.6,3.27],[14.1,3.9],[14.35,4.43]],1.50,0x44300d,0xe9c748,true);
        }else{
            pair([[2.4,0.58],[-1.6,2.82],[1.9,7.08],[5.51,9.57]],0.64,0x2b1916,0xb78859);
            pair([[5.3,9.74],[8.4,8.55],[9.1,2.48],[16.6,6.98]],1.38,0x471b10,0xe89555,true);
        }
    } else if(id===597) {
        // Keep the central notch clear so the moving hand stays visible.
        limbs([[1.3,2.7],[3.9,6.2],[6.7,10.1],[9.1,13.5]],0.22,0x382d20,0xcba86f);
        limbs([[1.3,2.7],[2.4,0.48],[5,0.73],[4.6,4.2],
            [4.1,8.3],[5.2,9.4],[10.7,10.2]],1.28,0x44300d,0xe9c748);
    } else if(id===606) {
        limbs([[0.7,4.3],[0.3,0.5],[3.5,0.7],[7.3,1.1],
            [13,1.6],[8.3,8.7],[15.5,10.8]],1.14,0x3e1a0f,0xef9350);
        limbs([[14.6,10.4],[15.1,10.6],[15.5,10.9],[16.2,11.2]],1.02,0x144b24,0x2eaf66);
    } else {
        const gray=0x35343a,sky=0xd2d9df,wood=0x6c3416,gold=0xefaa4a;
        limbs([[14.8,1.6],[12.6,3.7],[10.6,5.7],[8.3,8.1]],0.24,0x433328,0xb79a68);
        stroke([[1.25,1.15],[2.7,2.6],[4.3,4.2],[5.2,5.1]],1.28,wood,gold,true);
        limbs([[13.7,1.75],[17.3,-0.1],[15.3,2.3],[14.7,4.8],
            [14,8.2],[12.8,9.1],[10.3,11.1]],0.89,gray,sky);
        stroke([[10.2,10.2],[9.9,9.9],[9.1,9.1],[8.5,8.5]],1.92,wood,gold);
        stroke([[8.1,12.65],[9.1,11.8],[11.1,9.9],[12.8,8.1]],1.63,gray,sky,true);
        stroke([[10,11.7],[13.4,17.4],[13.6,13.3],[15.25,12.1],
            [17.4,11],[14.1,10.9],[11.7,10]],0.77,gray,sky);
    }
    return (i,j)=>{
        const c=data[i+width*j];
        if(id===606 && c!==-1 && ((c>>8)&255)>(c>>16)*1.7) {
            const value=min(243,240+floor((i+j)%32/8));
            return {slot:value,color:c};
        }
        return c;
    };
}

export function equipment(source,id,n,palette) {
    if(n>=1 && n<=4 && [597,598,606].includes(id))return curves(source,id,n);
    const {pixels,w,h}=source;
    const index=c=>palette.readUIntBE(c*3,3);
    const dye=g=>g===15?118:g;
    const inks=Uint8Array.from(pixels,dye);
    const weights=new Float64Array(dyes.length);
    const touched=new Uint8Array(dyes.length);
    const fire=id===701||id===553||id===782;
    return (i,j)=>{
        const x=(i+0.5)/8,y=(j+0.5)/8,ix=i>>3,iy=j>>3;
        if(n===1 && (id===594||id===599||id===602)) {
            const long=id===602,end=long?15.5:id===599?11.2:4.7;
            const a=(x+y)/2,b=(x-y)*Math.SQRT1_2,side=abs(b);
            if(a<end) {
                const width=(long?1.45:1.11)*min(1,0.26+1.24*a);
                if(side>width)return -1;
                const glint=bell(a-end*0.48,end*0.24);
                const ridge=bell(b-0.18,0.13);
                const face=b>0?0x9aa5b1:0x454c5c;
                const c=light(face,67*glint+49*ridge+17*bell(side-0.6,0.1));
                return mix(c,ink,clamp(4*(side-width+0.39)));
            }
        }
        const taps=kernels[(j&7)*8+(i&7)];
        let covered=0,k=0,fx=0,fy=0,sharp=0;
        for(const t of taps) {
            const u=ix+t.u,v=iy+t.v;
            if(u<0||v<0||u>=w||v>=h)continue;
            const c=inks[u+w*v];
            if(c===255)continue;
            const g=group[c];
            if(!weights[g])touched[k++]=g;
            weights[g]+=t.a;
            covered+=t.a;
            fx+=t.dx*t.a;fy+=t.dy*t.a;
            sharp+=t.fine;
        }
        let best=0,score=0;
        for(let l=0;l<k;l++) {
            const g=touched[l],weight=weights[g]*(g===0?0.38:g>=17?1.05:1);
            weights[g]=0;
            if(weight>score){best=g;score=weight;}
        }
        if(covered<0.346 && sharp<0.35)return -1;
        const edge=clamp((0.75-covered)*2.8);
        const dir=(fx+fy)/covered;
        if(best===0 || score<0.14) {
            const shade=bell(covered-0.62,0.22);
            return light(ink,(id===597||id===606?17:9)*shade+dir*15);
        }
        let sum=0,weight=0,nx=0,ny=0,strongest=0,slot=0;
        for(const t of taps) {
            const u=ix+t.u,v=iy+t.v;
            if(u<0||v<0||u>=w||v>=h)continue;
            const c=inks[u+w*v];
            if(c===255||group[c]!==best)continue;
            const a=t.a+t.b*0.095;
            weight+=a;sum+=a*c;nx+=a*t.dx;ny+=a*t.dy;
            if(t.fine>strongest){strongest=t.fine;slot=c;}
        }
        const value=sum/weight;
        const rim=clamp(1-score);
        if(best>=17) {
            // The Glass Sword's high indices actually transform the
            // background. Let the original painter do so under the rim.
            if(id===604) {
                if(rim<0.41)return -1;
                return mix(0x506c88,0xd6ffff,clamp(1.8*rim+dir-0.53));
            }
            const live=fire && best===18 ?
                min(239,max(232,Math.round(value+0.7*sin(2.7*x+sin(y*2.3))))) : slot;
            return {slot:live,color:index(live)};
        }
        let c=mix(index(floor(value)),index(Math.ceil(value)),value-floor(value));
        c=shade(id,best,value,c,x,y,rim,nx/weight,ny/weight);
        return mix(c,ink,clamp(edge*0.87+0.24*bell(score-0.18,0.1)));
    };
}
