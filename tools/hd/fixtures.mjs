// SPDX-License-Identifier: GPL-2.0-or-later
// Display-pixel geometry. The engine samples four points per pixel.
import {light,mix} from './portraits.mjs';
import {block} from './masonry.mjs';
import {kitchen} from './kitchen.mjs';

const {abs,min,max,floor,sin,cos,hypot,atan2,PI,exp,sqrt}=Math;
const sat=x=>min(1,max(0,x));
const mod=(x,w)=>x-w*floor(x/w);
const bell=(x,r)=>exp(-((x/r)**2));
const seq=(count,start=0)=>Array.from({length:count},(_,i)=>i+start);

// 292 also contains cart seats, stocks and blank frames. The matching
// pew ends (897) and the sconces already have rows in the earlier passes.
export const fixtureFrames=new Map([
    [292,[...seq(12,4),...seq(8,24)]],
    [879,[10,11]],[365,[6]],[910,[1]],
    ...[[872,2],[664,2],[986,1],[712,1],[831,1],[846,1],[442,2],[439,3],[982,3],
        [431,6],[739,8],[300,10],[863,16],[995,6],[658,3],[677,1],[810,7]]
        .map(([id,count])=>[id,seq(count)])
]);

export function hasFire(id,n) {
    return id===435 || id===831 || ((id===664 || id===872) && n===1) || (id===739 && n%4!==0);
}

function rock(f,x,y,tone) {
    return light(tone,26*(f.noise(x/8,y/7)-0.5)+18*(f.noise(x/2.3,y/2.7)-0.5)
        +22*(f.hash(floor(x),floor(y))-0.5)-29*sat((f.noise(x,y)-0.8)*6));
}

// Every section is drawn about its *game anchor*, including the two
// ends whose source rectangles have different offsets. Advance by 32
// along the run. Transpose the entire profile for the other wall.
function seat(id,n,x,y,f) {
    const k=id===897?(n-2)%4:n%4;
    if(k%2) [x,y]=[y,x];
    const stone=id===292?n>=24:n>=6 && n<=9;
    const start=id===897?n>=10:n>=28;
    const end=id===897 && !start;
    const rear=k===1 || k===2;
    const top=(rear?-68:-44)+(stone?(rear?4:8):0);
    const h=rear?68:40, t=y-top;
    // The short rear end (897.4) starts four display pixels later.
    const shift=rear?min(32,max(stone?0:4,t)):32*sat((t-4)/32);
    const join=(rear?-68:stone?-64:-72)+shift;
    const u=x-join, pitch=mod(x,32);
    const edge=stone?0x282224:0x21120c;
    const base=stone?0x91857b:0x95542a;
    let c=-1;
    const left=start && rear && !stone ? -4 : 0;
    if(t>=0 && t<h && u>=left && u<32) {
        const grooves=rear?[8,27,46,58]:[6,19,32];
        const board=grooves.filter(g=>t>=g).length;
        const d=grooves.reduce((a,v)=>abs(t-v)<abs(a)?t-v:a,99);
        const bevel=38*bell(t-2.5,1.1)+24*bell(t-h+4,1.2)-24*bell(t-h+2,1);
        const shade=bevel+(rear?8-31*bell(t-33,9)-9*sat((t-40)/20):-42+27*sat((t-7)/20))
            +(stone && board>0 && board<grooves.length?0:24*bell(d-1.6,0.96)-46*bell(d,0.84));
        // Match phase across the repeating middle sections.
        const mat=stone?rock(f,pitch,t,base):f.timber(base,pitch,t,board+10,0.46);
        c=min(t,h-t)<1.45?edge:light(mat,shade+4*sin(pitch*PI/16));
        if(stone && rear && t>9 && t<58) c=light(c,9*cos((t-9)*PI/24));
    }
    if(!start && !end) return c;
    if(stone) {
        const a=end?u-32:u;
        const foot=end?x+8:x+17;
        if(t>=0 && t<h && (end?a>-1 && a<4:a<1 && a>=0))
            c=light(rock(f,x,y,base),-37+18*a);
        if(y>=4 && y<15 && foot>=0.48*(y-4) && foot<11) {
            c=foot>9.5 || y>=13?edge:rock(f,x,y,light(base,-44+2*foot));
        }
        if(c!==-1 && t<=h && (end?a>1.8:u<1.6)) c=edge;
        return c;
    }
    // Oblique cheek, carved cap and two pegged feet. Cut the far panel
    // where the seat passes in front. The near one covers the join.
    const a=x+(start?80:40), b=y+76;
    const radius=hypot(a-6,b-6);
    const face=min(a,44-a,b-a+6,46+a-b);
    if(face>=0 && (a>6 || b>6 || radius<6) && (c===-1 || !start || a<=12 || b>a+33)) {
        const d=min(face,abs(b-a-35));
        const rim=b-a;
        let v=f.timber(0x814221,b,a,47);
        v=light(v,33*bell(d-2.6,1.1)-23*bell(d-5,1.1)-16*sat((a-9)/22)
            +39*bell(rim+2.4,1.6)-24*bell(rim-1.8,1.1));
        if(a<11) v=light(f.timber(0x9d6034,b,a,57),32*bell(a-3,1.8)-39*bell(a-10,1.2));
        if(face<1.4 || (a<7 && b<7 && radius>4.9)) v=edge;
        v=f.pin(v,a-5.7,b-7,1.9);
        v=f.pin(v,a-6,b-35,1.55);
        if(!start && a>11) {
            const diamond=abs(a-26)*1.38+abs(b-a-15)*0.91;
            v=light(v,36*bell(diamond-11,1)-39*bell(diamond-9.5,1));
            v=f.pin(v,a-26,b-41,2.1);
        }
        c=v;
    }
    return c;
}

function cushion(s,n,x,y,f) {
    if(!s) return -1;
    const r=s.color>>>16,g=(s.color>>8)&255,b=s.color&255;
    const trim=sat((min(r,g)-b-14)/45);
    const nap=7*sin(0.45*(x-y))+4*cos((x+y)*0.74)+10*f.noise(x*0.8,y*0.7);
    const damask=abs(cos(x*0.45)+cos(y*0.45));
    const v=light(mix(n>=12?0x151040:0x3b0918,n>=12?0x5064d2:0xde384b,
        (max(r,b)-61)/186),nap-9+15*bell(damask-1.34,0.16));
    const gold=mix(0x573016,0xffda73,(g+30*sin(x*1.1-y*1.1))/193);
    return mix(mix(v,gold,trim),0x201415,max(s.edge,sat((44-max(r,b))/41)));
}

function hot(color,phase) {
    return {color,slot:232+mod(floor(phase),8)};
}

// Tapered, curved tongues with a pale core. Only thin moving edges
// and a few sparks use the game's orange cycle, leaving a steady glow.
function flame(x,y,height,width,lean,phase) {
    const t=y/height;
    if(t<0 || t>=1) return -1;
    const a=x-lean*t-0.26*width*sin(t*8+phase)*t;
    const r=width*(0.86+0.27*sin(5*t))*sqrt(1-t)*sqrt(sat(7*t));
    const d=abs(a)/r;
    if(d>1) return -1;
    const heat=1.15-0.77*d-0.68*t+0.09*sin(8*t+phase);
    const c=heat>0.53?mix(0xff9a13,0xfff8b4,(heat-0.53)*2.4):
        mix(0xce3008,0xffaf19,heat*2);
    return (d>0.77 && d<0.89 && t>0.18) || (abs(d-0.38)<0.059 && t>0.35)
        ?hot(c,t*12+phase+2*d):c;
}

function sconce(id,n,x,y,f) {
    const lit=id===435, spent=id===535;
    const t=-(x+y)*0.5,d=(x-y)*0.7071;
    const band=mix(0x50270e,0xf3bf5e,0.49-0.38*sin(0.51*d)+0.16*cos(1.3*d));
    const iron=light(0x494142,33*cos(d*0.57+1)-15*sin(d*1.31));
    let c=-1;
    const u=(n?y:x)+20,v=(n?x:y)+20;
    const plate=abs(u-0.62*v)/6.4+abs(v)/12;
    if(plate<1.1) c=plate>0.95?0x1e1514:plate>0.74?band:iron;
    if(t>0 && t<(spent?44:50) && abs(d)<4.6) {
        const wood=f.timber(0x86472a,t,d,4);
        c=abs(d)>3.45 || t<1.2?0x1c0f09:light(wood,19*cos(d*0.7+1));
        if(t<4.7 || (t>9 && t<12) || (t>27 && t<29)) c=abs(d)>4?0x21150e:band;
        if(t>34) c=spent?light(0x342a26,13*sin(t*3+d)):light(0x60402a,18*cos(3*t+0.3*d));
    }
    if(t>14 && t<26 && abs(d)<(t>22?9:6.5)) {
        c=t<16 || t>24.8 || abs(d)>8?0x160f0e:t>21 || t<18?band:iron;
        c=f.pin(c,d,(t-19.5)*1.4,1.45);
    }
    if((t>30 && t<38 && abs(d)<5.6+(t-30)*0.41) || (t>37 && t<39 && abs(d)<9)) {
        c=t<31 || t>38.3 || abs(d)>4.8+(t-30)*0.46?0x24150d:
            t<33 || t>36?band:iron;
    }
    if(!lit) return c;
    if(c!==-1) c=mix(c,0xff9323,0.43*bell(t-41,9));
    const a=x+47,b=-y-40;
    for(const [dx,h,w,l] of [[-4,21,6,-8],[5,22,5.3,2],[0,34,7.8,-6]]) {
        const tongue=flame(a-dx,b+0.6*dx,h,w,l,dx+2);
        if(tongue!==-1) c=tongue;
    }
    if(hypot(a+13,b-25)<1.1 || hypot(a-6,b-27)<0.86) c=hot(0xffb43d,a);
    return c;
}

function courses(f,x,y,shade,brick=false,w=26,h=12) {
    const row=floor(y/h);
    const u=x+(row%2?0.5*w:0);
    const seed=234+row*23+floor(u/w);
    const base=brick?0x9c4735:0x93877e;
    return block(f.noise,base,mod(u,w),mod(y,h),w,h,seed,
        shade+24*(f.hash(seed,row)-0.5));
}

function coals(x,y,f,heat) {
    const a=f.noise(x/4,y/3), b=f.noise(x/2,y/1.6);
    const v=0.68*a+0.32*b+0.05*sin(x*2+y);
    const ash=rock(f,x,y,mix(0x1c1719,0x736762,v*v));
    if(v>0.57 || !heat) return ash;
    const c=mix(0x9b2405,0xffcf43,(0.57-v)*3.7);
    return v<0.32?hot(c,6*a+0.1*x+0.3*y):mix(ash,c,heat);
}

function stove(x,y,on,f) {
    const z=max(0,x-92,y-56);
    if(z>=40 || x<z || y<z) return -1;
    if(!z) {
        // Two removable hob plates set in one cast-iron slab.
        const dx=x-(x<46?24:68), dy=y-28;
        const r=hypot(dx,dy), lip=min(x,92-x,y,56-y);
        const ring=min(abs(r-18),abs(r-14),abs(r-9));
        let c=rock(f,x,y,light(0x535055,8*sin(0.09*x+0.06*y)));
        if(r<19) c=light(c,-9+6*sin(3.5*r)-7*cos(atan2(dy,dx)));
        if(ring<1.4) c=light(c,-41*bell(ring,0.57)+24*bell(ring-1,0.39));
        if(hypot(dx*0.45,dy)<1.55) c=0x19181a;
        if(on) c=mix(c,0xf77123,0.17*bell(r-14,2.5)+0.1*bell(r,14));
        c=f.pin(c,min(x,92-x)-5,min(y,56-y)-5,1.65);
        return lip<1.5?0x211a1a:light(c,42*bell(lip-2.3,1));
    }
    const east=x-92>y-56;
    const u=(east?y:x)-z;
    if(z<4) return light(0x2e2829,22*bell(z-1,0.63));
    if(z>37) return light(0x211c1e,15*bell(z-38,0.65));
    let c=courses(f,u,z-4,east?-21:-44,false,23,11);
    if(east) return c;
    const a=u-46,b=z-20;
    const d=max(abs(a)-28,abs(b)-11,(abs(a)+abs(b)-36)*0.72);
    if(d>2) return c;
    if(d>0) return 0x201719;
    c=rock(f,a,b,light(0x393538,42*bell(d+1.4,0.78)-19*bell(d+3,0.84)));
    c=f.pin(c,abs(a)-22.5,abs(b)-7,1.6);
    if(abs(a)<18 && abs(b)<6.6) {
        const bar=mod(a+3,6);
        if(bar<1.9) return light(0x231f1e,25*bell(bar-0.57,0.39)+(on?15:0));
        if(!on) return light(0x181418,9*f.noise(x/4,y/3));
        const v=sin(0.67*a+b*0.34)+0.22*b;
        const coal=mix(0xc43709,0xffda62,0.55+0.42*v);
        return v>0.91?hot(coal,a*0.12+b*0.24):coal;
    }
    if(abs(b)<2 && a>21) c=light(0xb18347,-31*b);
    return on?mix(c,0xff6111,0.31*bell(max(0,abs(a)-17),3)*bell(abs(b)-6,2.6)):c;
}

function flue(x,y,f) {
    const z=max(0,x-92,y-72);
    const u=x-z,v=y-z;
    // The overhang meets the cooktop 16 logical pixels below the top.
    if(z>=32 || u<0 || v<0 || (z>0 && u<92)) return -1;
    if(!z) {
        const a=x-21,b=y-20;
        const r=hypot(a,b);
        if(r<12) return light(0x201a1b,23*bell(r-11,2)-9*bell(r,8));
        if(r<21) {
            const edge=mod(atan2(b,a)*4/PI,1);
            return rock(f,x,y,light(0x94867b,28*bell(r-13.3,1.2)-2*(a+b)/3
                -37*bell(min(edge,1-edge),0.058)-17*bell(r-20,1)));
        }
        const rise=max(0,min(1,(x-28)/64));
        const crown=5+23*sqrt(rise);
        if(y<crown) return -1;
        const h=min(41,33+rise*8);
        if(y<h) return courses(f,x,y-crown,2,false,22,h-crown);
        return courses(f,x-(y-h)*0.35,y-h,-28-33*sat((y-h)/26),false,27,13);
    }
    if(v<28) return -1;
    return courses(f,v,z,-28-z*0.63,false,22,10.67);
}

function masonry(s,id,n,x,y,f) {
    if(!s || (id===365 && y>=80)) return -1;
    if(id===831) {
        if(y<32 && x<100) {
            const c=coals(x,y,f,1);
            if(typeof c==='object') return c;
            const rail=mod(x-y*0.49,13);
            return rail<2.3?light(0x311d18,26*bell(rail-0.9,0.61)):c;
        }
        return courses(f,x-y,y-32,-37,false,28,8);
    }
    if(id===846) {
        const z=max(x-164,y-36,0),t=min(x-z,164-x+z,y-z,36-y+z);
        if(!z) return rock(f,x,y,light(0xa29485,25*bell(t-4,1.4)-48*bell(t,1.2)
            -22*bell(t-7,0.96)+11*bell(t-9,1.2)+5*sin(x*0.07)));
        const core=min(z,12-z);
        return rock(f,x,y,light(0x635248,29*bell(core-3,1.1)-30*bell(core-1,0.8)));
    }
    if(id===439 || id===442) {
        const red=id===442 || n===1;
        const l=id===442 && !n?36:32;
        const z=max(0,x-l,y-32);
        if(!z && (red || n===2)) return rock(f,x,y,light(0x84766c,24*bell(min(x,l-x,y,32-y)-3,1)));
        const east=x-l>y-32;
        const c=courses(f,(east?y:x)-z,z || y,east?-6:-34,red,red?16:24,red?8:12);
        return mix(c,0x21191a,0.79*s.edge+0.15*(z===0));
    }
    if(id===982) {
        // Preserve openings and the broken outline of the round stack.
        const top=n===1?79:75, side=n===2?87:n===1?182:172;
        const hole=n===2?min(x-28,56-x,y-20,48-y):
            n===1?min(x-49,157-x,y-31,58-y):min(x-32,140-x,y-24,53-y);
        if(hole>=0) return rock(f,x,y,light(0x2a2020,-10+29*bell(hole-2,3)));
        const east=x-side>y-top;
        const z=max(0,y-top,x-side);
        const c=courses(f,z?(east?y-z:x-z):x,z || y,z?(east?-24:-49):0,false,31,15);
        const t=light(mix(c,s.color,0.27),0.29*(s.lum-110)+s.slope*0.09-23*bell(hole,2));
        return mix(t,0x271f1e,s.edge*0.86);
    }
    // Dedicated brickwork behind and beside the baking hearth. Shape
    // 365.6 has an occluded rectangle of marker pixels below its lintel.
    const h=id===365, width=h?96:32, depth=id===910?64:32;
    const z=max(0,x-width,y-depth);
    if(!z) return courses(f,x,y,-27,false,32,16);
    const east=x-width>y-depth;
    const c=courses(f,(east?y:x)-z,z,east?-23:-50,false,32,16);
    return mix(light(c,0.26*(s.lum-91)),0x281e1b,s.edge*0.8);
}

function firepit(n,x,y,f) {
    const state=n%4,trim=n>=4,heat=[0,0.44,0.94,1][state];
    const dx=x-76,dy=y-76,r=hypot(dx,dy);
    const angle=atan2(dy,dx),a=mod(angle*6/PI+0.12,12);
    const chipped=f.noise(x/5,y/6)*2.9+f.noise(x/2,y/2);
    const outer=74-chipped+1.2*sin(angle*12);
    const inner=39+chipped+sin(angle*12+1);
    let c=-1;
    if(r>outer) {
        // Intersect the projected cylinder with the ray down the lift.
        const u=(dx-dy)*0.7071, v=(dx+dy)*0.7071;
        if(abs(u)>72 || v<=0) return -1;
        const front=sqrt(72**2-u*u),z=(v-front)*0.7071;
        if(z>36) return -1;
        c=courses(f,Math.asin(u/72)*72,z,-51+u/4,false,34,12);
        if(trim && (z>30 || abs(u)<3.1 || abs(abs(u)-56)<2.7)) {
            const d=z>30?z-30:mod(u+3,56);
            c=light(0x93642b,66*bell(d-1.9,1.1)-42*bell(d-5.5,1.2));
            if(z>30) c=f.pin(c,mod(u+8,16)-8,z-33,1.35);
        }
    } else if(r>inner) {
        const t=mod(a,1),d=min(t,1-t)*r*PI/6;
        c=block(f.noise,0x95877d,t*32,r-inner,32,outer-inner,178+floor(a),
            15*cos(angle+2.3)-15*bell(r-outer,3)-16*bell(r-inner,3)+7*sin(angle*3));
        c=light(c,-15*bell(d,1.2));
        c=mix(c,0xf47b26,heat*0.54*bell(r-inner,13));
    } else if(hypot(dx-10,dy-10)>38) {
        c=courses(f,angle*37,inner-r,-53,false,19,11);
        c=mix(c,0xff6e0a,heat*0.56);
    } else {
        c=coals(dx,dy,f,heat);
        for(const sign of [-1,1]){
            const u=(dx-6)*0.81+sign*(dy-8)*0.59,v=(dx-6)*0.59-sign*(dy-8)*0.81;
            if(abs(u)<28 && abs(v)<5.6) {
                const bark=f.timber(0x412b22,u,v,31+sign);
                c=light(bark,12*cos(v/2)-20*bell(abs(v)-5,1));
                if(heat && f.noise(u/4,v*1.2)>0.69) c=hot(0xf97715,u/9);
            }
        }
    }
    if(state>=2 && abs(dx)<42 && dy<22) {
        for(const [p,h,w,l] of [[-14,38,8,-11],[12,46,9,3],[1,56,12,-13],[-4,28,8,-6]]) {
            const v=flame(dx-p,16-dy+0.42*p+6*sin(p),h*(state===3?1.41:0.84),w,l,p);
            if(v!==-1) c=v;
        }
        if(state===3 && (hypot(dx+22,dy+57)<1.4 || hypot(dx-8,dy+54)<1.1)) c=hot(0xffaf42,dy);
    }
    return c;
}

export function fixture(source,id,n,palette,f) {
    const sample=f.surface(source,palette);
    return (i,j)=>{
        const x=(i+0.5)/2,y=(j+0.5)/2;
        if(id===292 && (n<8 || (n>=12 && n<16))) return cushion(sample(x,y),n,x,y,f);
        if(id===292 || id===897) return seat(id,n,x-4*source.left,y-4*source.above,f);
        if(id===435 || id===481 || id===535) return sconce(id,n,x-4*source.left,y-4*source.above,f);
        if(id===872 || id===664) return id===872?stove(x,y,n,f):stove(y,x,n,f);
        if(id===986 || id===712) return id===986?flue(x,y,f):flue(y,x,f);
        if(id===739) return firepit(n,x,y,f);
        const s=sample(x,y);
        if([439,442,982,831,846,879,365,910].includes(id)) return masonry(s,id,n,x,y,f);
        return kitchen(id,n,x,y,s,f);
    };
}
