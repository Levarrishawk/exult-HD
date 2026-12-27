// SPDX-License-Identifier: GPL-2.0-or-later
import {light,mix} from './portraits.mjs';
import {surface,clamp,oval,bell,nap,noise} from './husbandry.mjs';

const {abs,hypot,sin}=Math;
const skin=1,hair=3,cloth=4,ivory=5,ink=6,belt=7;
// The copper ramp is shared by the two actors, but their hair and
// clothing occupy different ranges. Keep highlights on skin warm.
function flesh(value) {
    return mix(mix(0x3e140d,0xb45b32,(187-value)*0.19),0xffd9b5,(182-value)*0.26);
}

function faceBase(c,x,y,w,h) {
    const falloff=hypot(x/w,y/h);
    const jaw=mix(0x7c351f,0xe49a68,0.94-0.16*y-0.045*x);
    c=mix(c,jaw,clamp((1.14-falloff)*3.75));
    return light(c,29*oval(x,y+1.63,2.75,1.1)-24*bell((falloff-0.86)/0.16));
}

// One deep orbit under a continuous brow. The iris faces slightly down
// the long axis of the original head, including in the transposed view.
function oneEye(c,x,y) {
    if(abs(x)>5.35||y< -4.25||y>5.54) return c;
    c=faceBase(c,x,y-0.33,4.38,4.67);
    const u=x+0.24,v=y+0.08;
    const brow=v+1.27-0.077*x*x;
    c=light(c,39*bell(brow/0.37)*bell(u/3.3)-26*bell((brow+0.98)/0.19)*bell(u/2.1)
        -28*oval(u,y+1.96,0.6,0.76)-64*oval(u,v,3.4,1.15)
        +28*oval(abs(x)-2.37,v-1.4,0.91,0.66));
    const r=hypot(u/1.91,(v-0.088*u*u)/0.92);
    if(r<1.33) {
        if(r>1.04) return mix(0x281209,c,(r-1.16)*6);
        const pupil=hypot(u+0.21,v-0.03);
        c=mix(0xffeec7,0xb98167,r*r*0.62-0.33*v);
        if(pupil<0.93) c=mix(0x29120d,0xd49527,clamp(v+0.55)*bell((pupil-0.65)/0.21));
        if(pupil<0.47) c=0x110908;
        return mix(c,0xfff8dd,clamp(1.54-5*hypot(u+0.49,v+0.31)));
    }
    // Broad nose, compressed lower lip and the shadow under the chin.
    if(y>0.9) {
        c=light(c,72*oval(u,y-1.75,1.08,0.48)-86*oval(abs(u)-0.87,y-2.17,0.41,0.24)
            -49*oval(u,y-2.53,1.29,0.29)+34*oval(x,y-4.27,1.64,0.47));
        const crease=y-3.15-0.085*u*u;
        c=mix(c,0x39100b,1.4*bell(crease/0.28)*bell(u/2.39));
        c=light(c,-33*oval(abs(u)-2.04,y-2.64,0.28,0.88)+25*oval(u,y-3.57,1.07,0.21));
    }
    return c;
}

function tusks(c,x,y,grod) {
    if(abs(x)>5.04||y< -2.62||y>5.85) return c;
    if(grod){
        // Grod has a broad pale jaw and short, widely spaced teeth.
        const jaw=hypot(x/4.35,(y-0.78)/4.47);
        c=mix(c,mix(0x78945d,0xe1ecc3,0.63-0.13*y-0.044*x),clamp((1.1-jaw)*4));
        c=light(c,20*oval(x,y+1.65,3,0.76)-31*bell((jaw-0.9)/0.17));
    }else c=faceBase(c,x,y-0.83,4.07,4.54);
    const side=abs(x),u=side-(x<0?1.79:2.18),v=y+(grod?-0.065:0.16)*u;
    c=light(c,-82*oval(u,v,1.57,0.8)+54*oval(u,v+0.88,1.43,0.45)
        +42*oval(u-0.44,y-1.07,1.12,0.5)-27*oval(x,y+0.83,0.39,0.74));
    if(grod){
        const arch=v+0.85-0.18*u*u;
        c=light(c,29*oval(u,arch+0.34,1.27,0.29)-39*oval(u,arch,1.49,0.25)
            -22*oval(x,v+1,0.28,0.89)+13*oval(x,v+0.35,0.51,1.23));
    }
    const r=hypot(u/(x<0?1.03:1.17),v/0.57);
    if(r<1.14) {
        if(grod){
            const iris=hypot(u+0.17,v-0.015);
            if(r>0.86||v< -0.27)return 0x31351d;
            const eye=iris>0.45?0xd4debc:iris>0.26?0x55735f:0x181a13;
            return light(eye,178*oval(u+0.31,v+0.11,0.103,0.13));
        }
        if(r>0.79||v< -0.28) return 0x28130f;
        if(abs(u+0.09)<0.27) return 0x25130e;
        return mix(0xdc8528,0xffedab,0.58+v);
    }
    const snout=x+0.2;
    c=light(c,52*oval(snout,y-1.19,1.38,0.82)-71*oval(abs(snout)-0.86,y-1.62,0.42,0.31)
        -36*oval(snout,y-1.97,1.33,0.22)+29*oval(x,y-4.36,1.8,0.72));
    if(grod){
        const nose=hypot(snout/1.79,(y-1.36)/0.93);
        c=mix(c,light(0xb4cf8b,39*oval(snout+0.54,y-1.04,1.19,0.51)
            -83*oval(abs(snout)-1.07,y-1.73,0.46,0.29)),clamp(4.1-3.9*nose));
        c=light(c,26*oval(side-2.82,y-1.09,0.73,0.49)-37*oval(x,y-2.28,1.5,0.21));
    }
    const line=grod?y-2.83-0.036*x*x:y-2.52-0.046*x*x;
    if(grod){
        c=light(c,24*oval(x,y-3.31,1.47,0.28)-26*oval(x,y-3.66,1.59,0.19));
        c=mix(c,0x583023,clamp(2.37-abs(line)*6.8)*clamp(2.89-side));
    }else c=mix(c,0x340f0b,clamp(2.8-abs(line)*6.2)*clamp(3.3-side));
    // Two outward-curving lower tusks with darker roots in the lip.
    const t=grod?(y-2.29)/1.15:(y-0.9)/2.69;
    if(t>0&&t<1) {
        const a=side-(3.09-0.85*t+0.18*sin(4*t))-0.04*x,w=0.12+0.68*t;
        if(abs(a)<w+0.18) {
            const tooth=mix(0xfff1c7,0xa87249,0.63*t*t+0.46*abs(a)/w);
            return mix(tooth,0x442015,clamp((abs(a)-w)*6));
        }
    }
    return c;
}

// Relative to the first front pose. Even the adjacent walk frames
// change crop, so a single registration at the foot would slide.
const cyclopsHead=[0,1,-1,-1,2,6,-1];
const trollHead=[[0,0],[1,1],[2,1],[2,0],[2,1],[1,1],[1,1],[0,1],[0,1],[1,0]];

// Some of the cyclops highlights use the leather ramp. Only the belt
// has a connected band of its darker shades. Map isolated highlights
// back onto the skin, and keep the dark hair around the crest.
function materials(src,single,front) {
    const {pixels:p,w,h}=src;
    const pixels=Uint8Array.from(p,(c,k)=>{
        if(c===255) return c;
        if(single&&c===157) return 184;
        const row=Math.floor(k/w);
        if(!single&&front&&(c===15||(c>=154&&c<=155&&row>11))) return 182;
        if(single&&front&&c===15&&row<=13) return 179;
        if(single&&c>=106&&c<=109) {
            if(front&&row<=21)
                return c===109?180:179;
            if(![p[k-1],p[k+1],p[k-w],p[k+w]].some(t=>t>=106&&t<=116))
                return 180;
        }
        if(c!==0) return c;
        if(!row||row===h-1||k%w===0||k%w===w-1) return c;
        const near=[p[k-1],p[k+1],p[k-w],p[k+w]];
        if(near.includes(255)) return c;
        if(single&&near.some(t=>t>=43&&t<=45)) return 46;
        if(!single&&near.some(t=>t>=9&&t<=14)&&near.every(t=>t<=14)) return 8;
        if(near.filter(t=>t>=178&&t<=191).length>=2) return 193;
        return c;
    });
    return {...src,pixels};
}

function kin(src,n,single,npc,finish) {
    const gharl=npc===111,grod=npc===154;
    const classify=c=>{
        if(c===0||c===72) return ink;
        if(c===8) return belt;
        if(c===15) return ivory;
        if(c>=178) return skin;
        if(single) return c>=106?cloth:hair;
        return c>=150?hair:cloth;
    };
    const front=n>=16&&n<=(single?22:25);
    const mapped=materials(src,single,front);
    const sample=surface(mapped,classify,(c,k)=>{
        if(c===45&&!single) return 14;
        if(c<178||c>=191) return c;
        // Recover the creases where two muscles meet without sharpening
        // the actor's outer edge or the original palette stippling.
        let sum=0,count=0;
        for(const d of [-2,2,-2*src.w,2*src.w]) {
            if((d===-2&&k%src.w<2)||(d===2&&k%src.w>=src.w-2)) continue;
            const t=mapped.pixels[k+d];
            if(t>=178&&t<=191) { sum+=t;count++; }
        }
        return count>1?c+0.23*(c-sum/count):c;
    });
    const [dx,dy]=front?(single?[cyclopsHead[n-16],0]:trollHead[n-16]):[0,0];
    return (i,j)=>{
        const s=sample(i,j);
        if(!s) return -1;
        const x=(i+0.5)/8-(front?dx:src.left),y=(j+0.5)/8-(front?dy:src.above);
        const u=x+0.34*y,v=y-0.18*x;
        let c;
        if(s.mat===skin) {
            const texture=10*(noise(1.62*x,1.62*y)-0.5)+9*(noise(4.7*x,4.7*y)-0.5);
            c=light(flesh(s.shade),texture-18*s.boundary+16*s.slope);
            if(gharl)c=mix(c,light(0xaf7b4c,(183-s.shade)*17),0.66);
            if(grod)c=light(mix(0x39492f,0xd4e8ae,(188-s.shade)/8.6),texture-18*s.boundary+16*s.slope);
            if(single&&front) {
                const p=x-26.53,q=y-19.47;
                const arc=q+5.48-0.19*p+0.036*p*p;
                c=light(c,(22*bell((arc-0.57)/0.41)-32*bell(arc/0.37))*bell(p/5.07)
                    -23*oval(p+0.85,q+0.06,0.61,0.33)+17*oval(p+0.87,q-0.38,0.69,0.26));
            }
        } else if(s.mat===hair) {
            const t=single?(46-s.shade)*0.31:(161-s.shade)/7;
            c=mix(single?0x21130f:0x262124,single?0x773b1d:0xa3988b,t);
            if(gharl)c=mix(0x34130b,0xb95825,t);
            if(grod)c=mix(0x471a0e,0xc26428,t);
            if(single&&s.shade<20) c=0x33190f;
            c=light(c,1.82*nap(u+0.24*sin(1.54*v),v)-11*s.boundary);
        } else if(s.mat===cloth) {
            const t=single?(116-s.shade)*0.14:(14.4-s.shade)*0.215;
            c=single?mix(0x38211e,0xb28d77,t):mix(0x4b210c,0xb17d26,t);
            const folds=single?noise(0.3*u,1.24*v):noise(0.91*u,0.28*v);
            const hide=25*(folds-0.5)+13*(noise(x*4,y*4)-0.5);
            c=light(c,hide+20*s.slope-21*s.boundary);
            if(grod)c=mix(c,mix(0x341514,0x944427,t),0.64);
            if(!single) {
                const weave=nap(u+0.22*sin(0.73*v),v)+5*sin(7.8*v+sin(4.2*u));
                c=light(c,1.19*weave+16*bell((s.shade-11.23)/0.19));
            }
        } else if(s.mat===belt) {
            const seam=bell((s.slope-0.25)/0.11)*(0.52+0.48*sin(4.3*u));
            c=light(0x382015,18*s.slope-12*s.boundary+34*seam);
        } else if(s.mat===ivory) c=light(0xfce8bf,23*s.slope-32*s.boundary);
        else c=0x231311;
        if(finish){
            // Feed the personal brush resolved materials, never raw
            // palette indices from the edge of a four-pixel block.
            c=finish(c,x,y,s.mat===hair,s.mat===cloth,front&&s.cover>0.64);
        }else if(front&&s.cover>0.64) {
            const a=x-(single?10.06:7.02),b=y-(single?17.28:10.89);
            // Exult transposes the whole frame for the perpendicular
            // facing. Split the pitch between both views. Fade into
            // the original brow rather than cutting through the hair.
            const across=0.91*a-0.33*b,down=0.86*b+0.5*a;
            const model=single?oneEye(c,across,down):tusks(c,across,down,grod);
            if(model!==c) {
                const texture=12*(noise(4.3*across,3.7*down)-0.5)+7*(noise(across,down)-0.5);
                c=mix(c,light(model,texture),clamp((down+(single?4.25:2.62))*0.82));
            }
        }
        if(gharl&&front&&s.cover>0.64) {
            const a=x-7.02,b=y-10.89,u=0.91*a-0.33*b,v=0.86*b+0.5*a;
            const r=abs(u);
            if(r<4.65&&v>-2.7&&v<5.6){
                const brow=v+0.85+0.29*(r-1.63);
                c=mix(c,0x381b0f,1.48*oval(r-1.96,brow,1.74,0.32));
                c=mix(c,0xbd5422,oval(r-1.87,brow+0.34,1.65,0.29));
                if(abs(v)<0.37&&abs(r-(u<0?1.86:2.08))<0.43)
                    c=light(0xa20f11,118*oval(r-2.19,v+0.13,0.20,0.14));
                // A single hoop and the long bright drip beside the near tusk.
                const hoop=hypot((u-4.06)*1.32,v-1.81);
                if(abs(hoop-0.65)<0.23)c=light(0xe8a72d,61*sin(5*v));
                if(v>3.1&&abs(u-2.63+0.04*v)<0.09+0.14*bell((v-5.31)/0.22))
                    c=mix(c,0xf1efe5,0.8);
            }
        }
        return mix(c,0x1b100e,s.edge*0.88);
    };
}
export const troll=(src,n)=>kin(src,n,false);
export const gharl=(src,n)=>kin(src,n,false,111);
export const grod=(src,n)=>kin(src,n,false,154);
export const cyclops=(src,n)=>kin(src,n,true);
export const namedCyclops=(src,n,finish)=>kin(src,n,true,107,finish);
