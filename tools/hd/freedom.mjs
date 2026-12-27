// SPDX-License-Identifier: GPL-2.0-or-later
// Freedom's mine, drawbridge, cell blocks and the ruins above them.
import {architectureBrush} from './architecture.mjs';
import {ghost} from './ghosts.mjs';
import {remainsBrush} from './remains.mjs';
import {finish} from './monitor-interiors.mjs';
import {relief} from './relief.mjs';
import {light,mix} from './portraits.mjs';
import {noise,bell,clamp,nap,eye,oval,surface,finish as coat} from './husbandry.mjs';

const {abs,cos,sin,min,max,PI,hypot}=Math;
export function freedomPeer(id,n) {
    if(id===59&&n>=16&&n<=31&&![18,19,26].includes(n))return [59,n-16];
    if(id===203&&n===17)return [916,2];
    if(id===869&&n===10)return [869,12];
    if(id===829&&n>=4&&n<=7)return [829,n-4];
    if(id===756&&(n===2||n===3))return [546,2*n+5];
    if(id===788&&(n===4||n===5))return [788,n-4];
}

// The deepest umber is also the solid tile under the bridge. Fade the
// scree to that exact ink. No silhouette bevel on the seams between
// adjacent four-tile sections. Both bedding waves repeat every 32 pixels.
function ravine(src,palette) {
    const rock=relief(src,palette),depth=palette.readUIntBE(147*3,3);
    const base=palette[147*3]*.25+palette[147*3+1]*.5+palette[147*3+2]*.25;
    return (i,j,c)=>{
        // A clipped kernel at an opaque outside corner can fall below
        // the normal silhouette threshold. Keep the original corner ink.
        const s=rock(i,j);
        if(!s) {
            const ink=c??src.pixels[(j>>3)*src.w+(i>>3)];
            return ink===255?-1:palette.readUIntBE(ink*3,3);
        }
        const u=2*PI*(i+.5)/256,v=2*PI*(j+.5)/256;
        const warp=sin(3*u+v)+.63*cos(7*v-u)+.26*cos(11*u+16*v);
        const bed=sin(6*(v-u)+1.6*warp),crack=sin(5*u+2*v+warp);
        const joint=bell(crack/.093)*clamp(.52+.63*bed);
        const grit=16*(noise(i*.28,j*.28)-.5)+13*(noise(i*.073,j*.073)-.5);
        const ridge=16*bell((bed-.24)/.18)-24*bell(bed/.18);
        const tone=grit+ridge-32*joint+.42*s.slope+4*cos(19*u-26*v+warp);
        return mix(depth,light(s.color,tone),clamp((s.lum-base)/8));
    };
}

// Four delicate white fence webs surround the shrine. Connect the
// original silk knots with thin threads, leaving the backing visible.
function silk({pixels,w,h}) {
    const W=w*8,layer=new Int32Array(W*h*8).fill(-1);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++) {
        if(pixels[y*w+x]!==119)continue;
        for(const [dx,dy] of [[1,0],[0,1],[1,1],[-1,1]]) {
            if(x+dx<0||x+dx>=w||pixels[(y+dy)*w+x+dx]!==119)continue;
            if(dx&&dy&&(pixels[y*w+x+dx]===119||pixels[(y+dy)*w+x]===119))continue;
            for(let t=0;t<=8;t++) {
                const a=x*8+4+t*dx,b=y*8+4+t*dy;
                const value=light(0xb9c3cf,28*cos(.16*a+.48*b)+24*bell(t/1.7));
                for(const v of [0,1])for(const u of [0,1])layer[(b+v)*W+a+u]=value;
            }
        }
    }
    return (i,j)=>layer[j*W+i];
}

function plank(src,palette) {
    const board=relief(src,palette),slope=[1,.43,0][src.n];
    return (i,j)=>{
        const s=board(i,j);
        if(!s)return -1;
        const x=i/2,y=(j-i*slope)/2;
        const knot=hypot((x-47)*.4,y-11);
        const line=y+1.2*sin(.067*x+.3*y)+.8*cos(.16*x+.28*y)+2*bell(knot/4);
        const grain=sin(2.4*line)+.6*cos(1.34*line+.24*x);
        const pin=hypot(min(abs(x-12),abs(x-4*src.w+13)),y-17);
        if(src.n===2&&pin<2.35)return light(0x65544b,55*bell((pin-1.05)/.56)-17*(y-17));
        return light(s.color,8*grain-22*bell((knot-1.8)/.68)+.49*s.slope-25*s.edge);
    };
}

// The dark contour, garments and skin need separate filters. Otherwise
// the very narrow streaks of snow and brass disappear into the outline.
function creature(src,palette) {
    const {id,n}=src,horse=id===885,troll=id===372,jester=id===247;
    const body=surface(src,c=>{
        if(c===0)return 2;
        if(horse)return c>=232?3:1;
        if(troll)return c===15||c>=73&&c<=87?1:4;
        if(c>=178&&c<=191)return 5;
        if(!jester)return (c>=148&&c<=162||c===210||c===103)?1:6;
        if(c<=14||c===250)return 4;
        if(c<=30)return 7;
        return c<74?1:6;
    },c=>{
        if(horse)return c>=232?1:(c===117||c===222)?0.03:c>=159?(162-c)*.17:(133-c)/6;
        if(troll)return c===15?1:c<=14?(16-c)/8:c<88?(87-c)/14:.16;
        if(c>=178&&c<=191)return (190-c)/11;
        if(!jester)return c===210||c===103?1:c>=148?(162-c)/13:(133-c)/14;
        if(c===250)return 1;
        return c<=14?(14-c)/12:c<=30?(30-c)/9:c<=73?(73-c)/14:(133-c)/9;
    });
    const front=n>=16&&n<=26;
    const jaw=troll&&front&&n<=25?
        [8.9+[0,-1,0,0,0,-1,-1,-2,-2,-1][n-16],n===19||n===25?13.4:14.4]:null;
    const hood=front||n>=30;
    const hx=jester?(n===30?13:n===31?10:8):(n>=30?12.5:4.5)+(n===24?1:0);
    const hy=jester?([17,18,23,25,31].includes(n)?9.5:10.5):7+(n===30?5:n===24||n===25?1:0);
    return (i,j,c)=>{
        // The nightmare's hooves and the jester's juggling balls use
        // live indices. Preserve even the detached balls between throws.
        if(c>=224&&c<255)return {slot:c,color:palette.readUIntBE(c*3,3)};
        const s=body(i,j);
        if(!s)return -1;
        const x=(i+.5)/8,y=(j+.5)/8,a=x-y,b=x+y,t=clamp(s.shade);
        let color,outline=s.mat===2;
        if(horse) {
            const strand=nap(x+.28*y+.45*sin(.57*y+.32*x),y);
            const mane=cos(5.9*a+.43*y+2.3*sin(.52*b)+1.7*sin(.32*a))*bell((t-.19)/.17);
            color=light(mix(0x100e18,0x797684,t),strand+6*mane+9*t*cos(.62*b));
            if(s.mat===3)color=0x922617;
        } else if(troll) {
            if(s.mat===1) {
                const rime=bell(sin(.78*a+.51*sin(.92*b))/.14);
                color=light(mix(mix(0x111141,0x485ed0,1.63*t),0xf2fbff,2.24*t-1.21),19*rime+nap(a,b));
            } else color=light(mix(0x261216,0xb16c20,t),nap(a,b)+11*sin(2*a));
            if(jaw) {
                const u=x-jaw[0],v=y-jaw[1];
                color=eye(color,u-2.9,v+3.38,.91,0xf9bd34);
                color=eye(color,u+2.01,v+4.21,.78,0xf9bd34);
                color=light(color,39*oval(u,v+1.8,1.48,.7)-33*oval(u,v,2.1,.42));
                if(abs(abs(u)-1.7)<.5-.46*abs(v+.22)&&v<.3)color=0xfff3ce;
            }
        } else {
            const fold=cos(1.45*a+sin(.66*b)+.17*b);
            const range=s.mat===4?[0x693111,0xffe26a]:s.mat===5?[0x4c2011,0xe3a975]:
                s.mat===6?[0x130f15,0x736975]:s.mat===7?[0x500e1a,0xec3432]:
                jester?[0x0f3b16,0x64e646]:[0x292127,0xe3d5be];
            color=light(mix(...range,t),11*fold+5*sin(7*a)*cos(6*b));
            if(hood) {
                const u=(a-hx+hy)*.707,v=(b-hx-hy)*.707;
                const d=hypot(u/2.12,v/2.47);
                if(d<1) {
                    outline=false;
                    color=light(0xc98150,32*bell((u+.6)/.74)-69*d*d-14*v);
                    color=eye(color,u+.86,v+.25,.48);
                    color=eye(color,u-1.01,v+.24,.52);
                    if(abs(v-1.26+.15*u*u)<.19&&abs(u)<1.12)color=0x5a1816;
                }
                if(!jester&&abs(d-1.36)<.24) {
                    outline=false;
                    color=light(0xc2ad93,nap(u,v)-44*v);
                }
            }
        }
        return coat(outline?0x140e13:color,s);
    };
}

const finishes=[
    ['stone',[[411,3],[441,3],[341,14],[869,10],[829,4,7],[894,7,9],[176,10],
        [998,5],[203,17],[331,13,15],[905,9]]],
    ['wood',[[370,12],[704,1,3],[572,0,2],[297,0]]],
    ['metal',[[359,8],[1004,0,4],[756,1,4],[593,0,23],[711,0,4],[952,0,7],
        [876,5,14],[303,5,14],[935,1,2],[936,1,2],[788,4,11]]],
    ['cloth',[[850,7,8]]],
    ['paint',[[796,0,3],[799,5,18],[244,0,2],[245,0,2],[1016,16,23]]]
];

export function freedomShape(src,palette) {
    const {id,n}=src;
    if(id===840&&n<20||id===843&&n<30||id===844&&n<30)
        return {sample:ravine(src,palette),surface:'ground'};
    if(id===582&&n<3)return {sample:plank(src,palette),surface:'solid'};
    if(id===151&&(n===12||n===13)||id===152&&(n===16||n===17))
        return {sample:silk(src),surface:'spirit'};
    if(id===667&&n>=1&&n<=3) {
        // The two additional orientations have their own SI anchors.
        const turn=n>=2,frame=turn?{w:src.h,h:src.w}:src;
        const thread=architectureBrush(frame,turn?3-n:n,src.hash,id,palette);
        return {sample:turn?(i,j)=>thread(j,i):thread,surface:'spirit'};
    }
    if(id===337&&[5,7,21,23].includes(n))return {sample:ghost(src,n,id),surface:'spirit'};
    if(id===400&&n===21||id===402&&(n===4||n===5))
        return {sample:remainsBrush(src,id,n,palette,noise),surface:'spirit'};
    // An actor can enter Exult's translucent painter even with a clear
    // TFA bit. Preserve HD coverage under the live flames and bells.
    if(id===247||id===885)
        return {sample:creature(src,palette),surface:'spirit',highColors:true};
    if(id===372||id===917)
        return {sample:creature(src,palette),highColors:true};
    for(const [material,frames] of finishes) {
        if(!frames.some(([shape,lo,hi=lo])=>id===shape&&n>=lo&&n<=hi))continue;
        const surface=id===796?'lit':id===850?'ground':'solid';
        return {sample:finish(src,palette,material),surface,highColors:true};
    }
    return null;
}
