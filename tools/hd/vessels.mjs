// SPDX-License-Identifier: GPL-2.0-or-later
// Black Gate ship components in display pixels. Exult transposes pieces
// for the other headings and assembles them by their original hot spots.
import {light,mix} from './portraits.mjs';

const {abs,max,min,hypot,sin,cos,atan2,floor,exp,PI,sqrt}=Math;
const mod=(x,m)=>x-m*floor(x/m);
const clamp=x=>max(0,min(1,x));
const bell=(x,r)=>exp(-((x/r)**2));
const ramp=(a,b,c,t)=>t<0.5?mix(a,b,t*2):mix(b,c,2*t-1);
const sq=x=>x*x;

// A dome with a dark socket and a single highlight from the northwest.
function bronze(c,x,y,r){
    const d=hypot(x,y)/r;
    if(d>=1.34)return c;
    const t=0.84-0.26*(x+y)/r-0.39*d**3;
    const metal=light(ramp(0x462514,0xb17a34,0xffdf89,t),42*bell(d-0.68,0.1));
    return mix(0x301d13,metal,clamp(5*(1-d)));
}

// Ship planking runs across the beam. The ferry has broader, honey
// colored boards and a tarred rubbing strip along either outside edge.
function planking(u,v,seed,pitch,tools,ferry=false){
    const {noise,hash,timber}=tools;
    const row=floor(v/pitch),s=seed+row*19;
    const seam=17+hash(s,7)*94,dx=u-seam;
    const board=s*2+Number(dx>0);
    const f=mod(v,pitch),h=hash(board,13);
    const a=u*(0.62+0.46*hash(board,12))+hash(board,71)*115;
    const drift=0.79*noise(a/12,board+f/8)+0.37*sin(a*0.063+board);
    const wash=noise(a/39,board+f/11);
    const stain=noise(a/19,board+f/3);
    let c=mix(ferry?0x72401f:0x864d31,ferry?0xc38849:0xbd8456,0.19+0.49*h+0.32*wash);
    c=timber(c,a,f+drift,board,0.92);
    const sun=clamp((wash-0.41)*1.8+0.3*(stain-0.5));
    c=mix(c,light(0xb3a086,(stain-0.5)*33),sun*0.32);
    const d=min(f,pitch-f,abs(dx),u,128-u);
    if(d<0.75+0.42*noise(u/3,v/3))return light(0x352014,6*stain);
    const lip=f<pitch*0.5&&f===d||dx>0&&dx===d;
    c=light(c,(lip?27:-23)*bell(d-1.51,0.81)+17*(noise(a/11,f*1.5)-0.5));
    const crack=f-3-(pitch-6)*hash(s,37)-0.48*sin(a*0.23)-drift;
    c=light(c,(16*bell(crack-0.77,0.57)-48*bell(crack,0.52))*clamp(1-abs(dx)/27));
    if(abs(dx)<8)c=tools.pin(c,abs(dx)-4.2,f-pitch*0.51,1.02);
    if(ferry&&min(u,128-u)<8)c=tools.pin(c,min(u,128-u)-4.9,f-pitch*0.47,1.14);
    return c;
}

export function shipDeck(source,n,x,y,tools){
    // Opposite poses with the same source art retain the same knots.
    const row=[0,1,1,0,2,3,3,2,4,4,4,4][n];
    const v=y-(source.above-32)*4;
    const u=x*128/max(128,source.w*4);
    const shade=clamp((abs(u-64)-42)/24);
    return light(planking(u,v,17+73*row,16,tools),-34*shade**2);
}

export function ferryDeck(source,n,tools){
    const {timber,noise}=tools;
    return (i,j)=>{
        const x=i/2+0.25-(source.left-35)*4,y=j/2+0.25;
        const z=max(0,x-128,y-128),u=x-z,v=y-z;
        if(u<0||v<0||z>=12)return -1;
        const side=n>=2?128-v:v;
        if(z>0){
            const t=x>y?v:u;
            const wet=clamp((z-5)/7+0.37*(noise(t/5,z)-0.5));
            const board=timber(0x67361a,t,z,83);
            return light(mix(board,0x253323,wet*0.82),-37*bell(z-11,1.7)+21*bell(z-2,1));
        }
        if(side<12||n%2===0&&u<10){
            const cross=side>=12;
            const a=cross?v:u,b=cross?u:side;
            const base=timber(light(0x734122,26*bell(b-2,1)-38*bell(b-11,1.11)),a,b,cross?27:39);
            return bronze(base,mod(a+2,32)-16,b-6,1.62);
        }
        const c=planking(u,v,96+n*71,128/6,tools,true);
        const water=clamp((32-side)/20)*(0.49+0.42*noise(u/15,v/6));
        return light(mix(c,0x67492d,water*0.41),-31*bell(side-12,4));
    };
}

// Shield centers on neighboring rail sections differ by 128/124
// pixels along the keel. Split decorations must share the same lighting.
const shields=[
    [[40,4,0],[40,56,1],[40,108,2]],
    [[40,27,3],[40,80,4],[40,132,5]],[],[],[[64,132,0]],[[60,0,5]],[],[]
];
function shield(n,x,y){
    for(const [cx,cy,k] of shields[n]){
        const a=(x-cx)/12.6,b=(y-cy-0.36*(x-cx))/25;
        const r=hypot(a,b),angle=atan2(b,a);
        if(r>1.07)continue;
        if(r>0.986)return 0x201912;
        const sun=clamp(0.52-0.32*a-0.21*b+0.12*sin(4*angle));
        if(r>0.705){
            const rail=ramp(0x572b14,0xb07c3b,0xffdc89,sun);
            const rim=33*bell(r-0.92,0.035)-47*bell(r-0.776,0.031);
            const bolt=hypot((r-0.85)*16,sin(6*angle)*2.1);
            return light(rail,rim+62*bell(bolt,0.48)-34*bell(bolt-0.76,0.21));
        }
        let c=[0xa9271d,0x347437,0x2c2828,0x97622e,0x902657,0x284d97][k];
        if((k===1||k===3)&&abs(a)<0.155)c=0xdbcbae;
        if((k===2||k===4)&&a+b>0.05)c=k===4?0xe5bc98:0xcac3af;
        if(k===5&&abs(a+0.55*b)<0.14)c=0xf2b847;
        c=light(c,29-31*r-19*a-15*b+3*cos(36*a)-36*bell(r-0.69,0.056));
        return bronze(c,a*14.5,b*14.5,3.33);
    }
    return -1;
}

// Tangents on the curved outer rails flatten into the straight strakes.
// The caps and the narrow gold bead follow the same bend as the planks.
export function hull(s,id,n,x,y,{timber,pin,noise,hash}){
    const rail=id===775,inside=rail&&[2,3,6,7].includes(n);
    if(rail){
        const boss=shield(n,x,y);
        if(boss!==-1)return boss;
    }
    let t=y,u=x;
    if(rail&&n>=4){
        const offset=[24,20,0,0][n-4];
        const a=[max(0,121-y),max(0,y-7),y,max(0,132-y)][n-4];
        u=x-offset+(n===4||n===5?1:-1)*a*a/(n===4?436:397);
        t+=a*a*0.0013;
    }else if(id===791||id===1017){
        const f=id===1017&&n%3===0||id===791&&n===0?0.62:-0.65;
        t=x+y*f;
        u=y-x*f+5*sin(t/47);
    }
    const cap=rail&&u<27;
    const band=cap?u:mod(u-27,12.7),row=cap?0:floor((u-27)/12.7);
    const distance=cap?min(u,27-u):min(band,12.7-band);
    const key=(rail?21:id)+row*31;
    const hue=clamp((s.value-11)/135);
    const worn=noise(u/4,t/29),salt=noise(u/7,t/9);
    let c=ramp(0x281912,0x844e2b,0xd89c66,hue);
    c=light(c,13*(hash(key,15)-0.53)+9*(worn-0.4));
    const lower=clamp((u-36)/29);
    if(!inside)c=mix(c,0x25271e,lower*(0.34+salt*0.34));
    const grain=u+0.39*sin(t/15+row)+0.52*noise(t/14,u/4);
    c=timber(c,t*(0.70+0.35*hash(key,85)),grain,key,0.91);
    c=light(c,20*bell(band-1.85,0.77)-41*bell(distance,1));
    if(cap){
        c=light(c,16*bell(u-5,2.1)-15*bell(u-24,1.5)+6*bell(u-17,5));
        if(abs(u-12)<6)c=pin(c,u-12,mod(t+9,43)-21,1.68);
        const span=mod(t+9,86);
        if(span<8&&u<25){
            c=light(0x514235,24*bell(span-1.8,0.86)-37*bell(span-7.6,0.86)
                +16*bell(u-5.2,2.38)+7*(worn-0.5));
            c=bronze(c,span-4,min(u,26-u)-5.5,1.41);
        }
    }else if(s.value>43){
        c=pin(c,band-6.5,mod(t+row*17,56)-28,1.08);
        const nick=mod(t+row*37,86);
        if(nick<12)c=light(c,-27*(1-nick/12)*bell(band-4.5-sin(nick/4),0.55));
    }
    if(rail&&u>24&&u<27)c=light(0xab7638,14*sin(t/23)+23*bell(u-25,0.51)-68*bell(u-26.8,0.55));
    return mix(c,0x21140e,s.edge*0.84);
}

// The figurehead is a carved horse, seen in profile and from behind.
// Work in broadside coordinates so its poll, eye, jaw and the red fillet
// can be placed independently of the diagonal grain on the bow.
const profile=[
    [2,65],[25,35],[45,24],[80,23],[94,10],[111,2],[102,25],[115,34],[120,40],
    [142,51],[156,52],[165,60],[165,73],[157,80],[144,80],[136,87],[116,84],
    [91,76],[69,77],[54,69],[111,117],[133,139],[134,178],[99,141],
    [72,133],[44,110],[23,95],[12,84]
];
const back=[
    [4,3],[15,12],[18,25],[29,26],[35,4],[42,22],[61,6],[78,7],[82,18],
    [79,40],[69,60],[65,86],[73,124],[114,167],[143,195],[141,203],
    [162,230],[162,254],[138,254],[83,200],[42,162],[28,134],
    [17,99],[10,64],[13,39],[4,35]
];

// Scan-convert a closed cardinal spline at the same sampling density
// as the companion PNG. Short turning radii keep carved tips pointed.
function silhouette(points,w,h){
    const rows=Array.from({length:h},()=>[]);
    const at=i=>points[mod(i,points.length)];
    for(let k=0;k<points.length;k++){
        const p=at(k-1),a=at(k),b=at(k+1),q=at(k+2);
        let [x,y]=a;
        for(let j=1;j<=16;j++){
            const t=j/16,s=1-t;
            const [u,v]=a.map((z,i)=>z*s*s*(1+2*t)+b[i]*t*t*(1+2*s)
                +0.31*s*t*((b[i]-p[i])*s-(q[i]-z)*t));
            for(let r=max(0,Math.ceil(2*min(y,v)-0.5));r<h&&r+0.5<2*max(y,v);r++)
                rows[r].push(x+(u-x)*((r+0.5)/2-y)/(v-y));
            x=u;y=v;
        }
    }
    const mask=new Uint8Array(w*h);
    for(let j=0;j<h;j++){
        const cuts=rows[j].sort((a,b)=>a-b);
        for(let k=0;k<cuts.length;k+=2){
            const a=max(0,Math.ceil(2*cuts[k]-0.5)),b=min(w,Math.ceil(2*cuts[k+1]-0.5));
            if(a<b)mask.fill(1,j*w+a,j*w+b);
        }
    }
    return mask;
}

function inlay(c,d,t){
    if(d>8.3)return light(c,21*bell(d-9.7,0.94));
    if(d>6.8)return 0x371b10;
    if(d>4.5)return light(0xcd9144,47*bell(d-5.6,0.52)+11*cos(t/14));
    return light(0xa32318,14*sin(t/10)-32*bell(d-4.4,0.93));
}

function fillet(c,x,y,path){
    let d=16;
    for(let k=1;k<path.length;k++){
        const [a,b,m]=path[k-1],[u,v,n]=path[k];
        const t=clamp(((x-a)*(u-a)+(y-b)*(v-b))/(sq(u-a)+sq(v-b)));
        const r=hypot(x-a-(u-a)*t,y-b-(v-b)*t);
        d=min(d,r/max(0.11,m+(n-m)*t));
    }
    return inlay(c,d,x+y);
}
const mane=[[62,48,0.05],[45,60,0.62],[30,72,0.85],[24,81,0.86],
    [28,90,0.85],[48,108,0.86],[76,130,0.62],[112,151,0.04]];
const spine=[[32,31,0.02],[44,57,0.68],[54,83,0.84],[58,121,0.91],
    [64,136,0.93],[89,161,0.84],[119,190,0.59],[147,211,0.06]];

export function horse(n,{timber,noise}){
    const side=n===1||n===2;
    const w=side?336:328,h=side?360:512;
    const mask=silhouette(side?profile:back,w,h);
    const has=(i,j)=>i>=0&&j>=0&&i<w&&j<h&&mask[i+w*j];
    return (i,j)=>{
        if(side)[i,j]=[j,i];
        if(!has(i,j))return -1;
        const x=i/2+0.25,y=j/2+0.25;
        const a=(x+y)*0.7071,b=(x-y)*0.7071;
        const face=side?y<81&&x>28:y<61&&x>33;
        const grain=face?y-0.2*x+2.1*sin(x/16):b+4*sin(a/24);
        const grit=12*(noise(x/1.3,y/1.3)-0.5);
        let c=timber(0x925936,face?x:a,grain,38,0.8);
        if(side){
            const cheek=hypot((x-53)/35,(y-48)/27);
            const muzzle=hypot((x-148)/21,(y-65)/17);
            const bridge=y-23-0.24*(x-60);
            c=light(c,grit+30*bell(cheek,0.76)-19*bell(cheek-1,0.13)
                +28*bell(bridge-8,7.4)-37*bell(bridge-34,10)+17*bell(muzzle,0.89));
            if(y<29&&x>85){
                const d=x+0.83*y-111;
                c=light(c,14-86*bell(d,3)+37*bell(d+3.7,1.1));
            }
            if(y>22&&y<54&&x>28&&x<83){
                const u=x-57,v=y-35.5+0.10*u;
                const r=hypot(u/7.6,v/4.4);
                c=light(c,-38*bell(r-1.38,0.42)+31*bell(v+7+0.024*u*u,1.76));
                if(r<1.13)c=r>0.83?0x4a2413:r>0.59?0x96632f:0x271610;
                c=light(c,-56*bell(v+3.8-0.038*u*u,0.85)+26*bell(v-5+0.024*u*u,1.23));
                if(hypot(u+2,v+1)<1.43)c=0xffe1a4;
            }
            if(x>78&&y>44&&y<94){
                const line=y-71-0.16*(x-121)+0.0026*sq(x-128);
                c=light(c,-42*bell(line,2.54)+24*bell(line-3.5,1.25));
                if(x>103&&x<157&&abs(line)<1.46)c=0x2f190f;
                const r=hypot((x-148)/6.1,(y-63+0.32*(x-148))/3.61);
                c=light(c,-84*bell(r,0.79)+38*bell(r-1.21,0.34));
            }
            const ridge=y-37-0.31*(x-75);
            c=light(c,clamp((x-61)/27)*clamp((147-x)/22)*(26*bell(ridge,4.2)-29*bell(ridge-7,2.8)));
            if(y>42&&x<123)c=fillet(c,x,y,mane);
            if(y>84)c=light(c,26*bell(b+28,6.4)-28*bell(b+12,4.6));
        }else{
            const head=x-30-0.13*(y-61)-0.61*max(0,y-129);
            c=light(c,grit+38*bell(head,12.2)-43*bell(head-28,8));
            if(y<38&&x<41)c=light(c,-55*bell(x-9-0.21*y,2.7)-37*bell(x-35,2));
            if(x>45&&y<52){
                const r=hypot((x-69)/4.31,(y-28)/5);
                c=light(c,29*bell(y-15,6)-72*bell(r,0.88)-41*bell(y-37,1.9));
            }
            if(y>26&&y<218)c=fillet(c,x,y,spine);
            const eye=hypot((x-20)/4.53,(y-62)/5.23);
            if(eye<1.45)c=eye>1.12?0x442717:eye>0.78?0xc48b44:0x281810;
            if(hypot(x-19,y-63)<1.25)c=0xffde94;
        }
        if(!has(i-2,j)||!has(i,j-2)||!has(i+2,j)||!has(i,j+2))return 0x29170e;
        return light(c,(!has(i-6,j-5)?21:0)-(!has(i+5,j+7)?34:0));
    };
}
