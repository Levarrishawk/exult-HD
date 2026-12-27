// SPDX-License-Identifier: GPL-2.0-or-later
// The two BG Batlins use identical source poses. Draw the founder's
// features once, in the plane of his robe, for both sets of anchors.
import {outline,light,mix} from './portraits.mjs';
const {abs,cos,sin,hypot,exp,max}=Math;
const bell=(x,w)=>exp(-((x/w)**2));
const habit=[0x1e1414,0x624436,0xb38b6b];
const ivory=[0x624439,0xd5bfa6,0xfff5db];
const ramp=([lo,mid,hi],v)=>v<0.5?mix(lo,mid,v*2):mix(mid,hi,v*2-1);
// The portrait looks to the left. Draw the far brow, nose and near
// cheek separately so the expression survives the diagonal projection.
const face=outline(-11.6,26, -10,20,-5.2,17.4, 8,15.1,10.7,26.2,
    11.5,33.8,8.6,37.1, 7.8,41,4,43.4, 0.3,45.9,-6.1,45.3,
    -10,45,-11.33,41.2, -12.2,39.9,-11.76,38.7, -14.6,36.8,-13.4,34.4,
    -12.6,32.6,-11.9,31.6, -13,30.2,-12.5,27.8, -13,26.4,-11.6,26);
const hairline=outline(-10.9,20.6, -10.4,16.8,-7.6,15.5, -8.5,14.5,-9.7,14.9,
    -7,12.3,-2.7,13.1, 1.5,11.9,5.4,14.3, 9.3,14.6,11,19.5,
    14.1,22.2,13,28.5, 14.1,32.7,11.9,36.4, 11.7,34.4,11,34.2,
    10.7,37.8,8.5,39.3, 8.2,37.2,8.4,35.2, 10.3,29.9,6.5,30.3,
    4.8,30.7,4.9,32.5, 3.6,31.5,3.9,27.1, 4.1,24.4,2.2,23.4,
    0.1,21.6,-1.9,17.8, -4.8,16.3,-8.3,20.4, -9.7,21.6,-10.9,20.6);
const nape=outline(-12.1,30.9, -14.8,24.4,-11.3,19.5, -12.1,18.1,-8.4,16.4,
    -6.4,12.5,-2,13.9, 1.6,11.5,6.1,14.3, 12.7,16.4,12.3,21.4,
    14.2,24.7,12.1,31.2, 10,31.2,9.7,35.3, 8.6,38.3,6.4,38.8,
    4.5,40.3,0.6,40, -4.4,41,-8.9,38.3, -10.3,34.4,-12.1,30.9);
const point=outline(-10.8,42.4, -9.1,41.6,-7.4,41.5, -5.7,42.1,-4.9,41.7,
    -4.5,42.8,-3.8,43.5, -5.7,44.1,-6.3,46.6, -8.3,49.6,-11.36,50.23,
    -10.38,49.5,-10.47,48.38, -11.45,49,-11.59,48.7,
    -10.45,47.6,-10.82,46, -11.6,43.8,-10.8,42.4);

function sweptHair(x,y,back){
    // A short wave lifts above the forehead. The grooves turn toward
    // the ear, with a darker strip where the sides meet the neck.
    const r=abs(x);
    const arc=back?y-0.051*x*x+0.58*sin(x*0.52):
        y-0.054*(x+5.4)**2+0.36*sin(0.46*x+0.32*y);
    const root=back?x+0.87*sin(0.25*y)+0.009*x*(y-23):x-0.31*(y-24);
    const comb=0.078*cos(2.46*arc)+0.044*sin(1.18*arc+0.35*root)+0.04*cos(2.63*root+0.34*y);
    const band=bell(y-16.8-0.027*(x+1.4)**2,2.26)*bell(x+2.6,11);
    const temple=bell(r-9.5,3.14)*bell(y-26.8,4.4);
    const wave=bell(arc-12.6,1.2)+0.83*bell(arc-7.1,1.45);
    const crest=back?0.15*bell(y-23+0.4*x,4.16)*bell(x+2.6,8.4):
        0.24*wave*bell(x-5,6.6);
    let c=ramp([0x140f12,0x49302a,0xa1745a],0.177+0.495*band+0.11*temple+comb+crest
        +0.055*bell(y-25,8)*bell(x,8)-0.11*bell(y-35,4));
    return mix(c,light(0xc0b19f,274*comb),0.235*temple+0.08*band);
}

function goatee(x,y){
    // A narrow wedge of dark hair under the chin only. Its tip crosses
    // the light collar, leaving the mouth and both jawlines clear.
    const t=y-42,axis=x+7.87+0.21*t;
    const strand=sin(2.5*axis-0.135*t)+0.51*cos(4.37*axis+0.46*t);
    return ramp([0x100d10,0x352521,0x91735b],0.26+0.15*strand
        +0.31*bell(axis+1.6,1.68)*bell(t-3,4)-0.16*bell(t-8.5,1.58));
}

export function batlinHead(x,y,back){
    const spot=(i,j,w,h)=>bell(x-i,w)*bell(y-j,h);
    if(back){
        if(y>29.3&&y<36.2&&abs(x)>9.8&&hypot((abs(x)-11)*1.78,y-32.5)<3.31)return light(0x9b5637,18*(31.9-y));
        if(nape(x,y))return sweptHair(x,y,true);
        if(y>32&&y<42.9-0.032*x*x&&abs(x)<9.5)return light(0x69301c,21*bell(y-41,1.46));
        return -1;
    }
    if(point(x,y))return goatee(x,y);
    if(x>3.5&&x<10.8&&y>28&&y<38){
        const ring=hypot((x-6.88)*1.1,y-36);
        if(abs(ring-1.04)<0.61)return light(0xe5ae42,-38*(y-35.65)+71*spot(6.3,35,0.69,0.7));
        const ear=hypot((x-7.2)*1.16,y-32.6);
        if(ear<3.15)return light(0xc57c50,-42*bell(ear,1.55)+38*bell(ear-2.4,0.56)-7*(y-32));
    }
    if(hairline(x,y))return sweptHair(x,y,false);
    if(!face(x,y))return -1;
    const flesh=[0x50251b,0xb36640,0xffdaac];
    let c=ramp(flesh,0.22+0.51*spot(-5,25,10,9)+0.34*spot(-3,33,9,4.8)
        +0.34*spot(-5,40.3,6,3.5)+0.21*spot(-12.1,35.4,3.1,2.7));
    c=light(c,38*spot(-2.9,22.5,2.37,3.1)-38*spot(3.4,26.2,2.6,4.1)
        -20*bell(y-25.1+0.041*(x+6)**2,0.47)*bell(x+6.4,4.8));
    // Close-set far eye behind the bridge. The nearer brow rises at
    // its outer corner and casts a shadow across the upper lid.
    const brow=y-27.79+0.135*(x+3.6)-0.075*(x+3.3)**2;
    c=light(c,-52*spot(-3.7,29.2,3.75,1.84)-44*spot(-10.5,29.5,2,1.65)
        +38*bell(brow+1.13,0.71)*bell(x+4,3));
    c=mix(c,0x452017,1.33*bell(brow,0.955)*bell(x+3.9,3.24)
        +1.24*spot(-10.7,28.1,1.98,0.81));
    const lid=y-30.06+0.069*(x+3.6);
    c=mix(c,0xffe4bd,1.22*bell(lid,0.83)*bell(x+3.72,2.18)+0.71*spot(-10.4,30.2,1.38,0.67));
    c=mix(c,0x25191b,1.62*spot(-4.7,30,1.08,1.03)+1.05*spot(-10.55,30.19,0.84,0.86)
        +1.19*bell(lid+0.54,0.43)*bell(x+3.87,2.33));
    c=mix(c,0x455d93,1.13*spot(-4.58,30.56,0.84,0.5));
    c=light(c,126*spot(-4.96,29.81,0.48,0.43)-26*bell(lid-1.53,0.54)*bell(x+3.55,2.9));
    const cheek=y-33.46+0.41*(x+2.4);
    c=light(c,47*bell(cheek,1.61)*bell(x+2.8,4.64)-31*bell(cheek-2.91,1.68)*bell(x-0.48,5));
    c=mix(c,0xdd6a4c,0.54*spot(-1.4,34.1,3.37,1.36));
    // A sloping bridge ends in a rounded, left-facing nose.
    const nose=x+7.69+0.57*(y-30);
    c=light(c,53*bell(nose,1.09)*bell(y-31,3.7)-41*bell(nose-1.5,1.14)*bell(y-31.9,2.37)
        +59*spot(-11.16,34.04,1.83,0.98)-94*spot(-9.06,35,1.83,0.72)
        +40*spot(-7.33,34,1.24,1.04)-38*spot(-7.1,35.1,1.39,0.79));
    const crease=x+5.82-0.47*(y-35.6);
    c=light(c,-44*bell(crease,0.72)*bell(y-36,2.55)+22*bell(crease-1.23,1)*bell(y-36,2.21)
        +32*spot(-9.1,36.8,2.58,0.85)+44*spot(-6.4,40.52,3.78,1.29)
        -29*spot(-0.5,42.67,5.58,1.41));
    c=light(c,-39*spot(-8.1,41.8,3.1,0.62)-27*spot(-4.6,44.4,3.7,1.16));
    const mouth=y-38.02+0.086*(x+8.3)+0.06*(x+8.4)**2;
    c=mix(c,0x581415,1.4*bell(mouth,0.72)*bell(x+8.31,3.13));
    c=mix(c,0xd26a50,0.9*bell(mouth-0.79,0.54)*bell(x+8.4,2.25));
    return c;
}

export function batlinRobe(u,v,mat,c,value,back,turned,weight){
    const x=u+(back?0:3),r=abs(x);
    if(mat===178&&v>48&&v<95){
        c=ramp([0x49241c,0xaf623f,0xedb686],(191-value)/10);
        c=light(c,9*sin(3.21*u+0.76*v));
    }
    if(mat===102){
        const wool=sin(2.35*u+0.31*v)*cos(v*2.61);
        const fall=u+1.4*sin(0.072*v+0.37*u);
        c=light(ramp(habit,(118-value)/9.5),4.6*wool+8*cos(0.59*fall)-5*sin(v*0.26+u*0.34));
        if(!turned&&v>49&&r<19){
            // Rolled edge of the lowered hood, then the fall of the robe.
            const hood=v-(back?68:57)+0.032*r*r;
            c=light(c,-37*bell(hood-1.3,1.71)+19*bell(hood+0.65,1.48));
            if(!back)c=light(c,-27*bell(x,0.89)+15*bell(x-1.5,0.81));
            const cord=v-77+0.014*x*x;
            if(abs(cord)<1.54)c=light(0x795535,17*cos(2.2*u)-29*cord);
        }
    }
    if(!turned&&v<65&&r<20&&v>31&&mat!==178){
        const collar=v-(back?53:56)+0.036*x*x;
        if(collar<3){
            const dark=collar>0||r>13||back;
            c=ramp(dark?[0x100f12,0x342929,0x716059]:ivory,
                0.7-0.16*cos(0.52*u)-0.23*bell(v-42,4)-0.2*bell(collar,1.2));
            c=light(c,20*bell(collar+1.5,0.86)-16*bell(x,1.36));
        }
    }
    return mix(c,0x211517,0.38*max(0,1.7-weight)**2);
}
