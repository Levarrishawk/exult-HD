// SPDX-License-Identifier: GPL-2.0-or-later
// Miniatures are painted in the flat picture plane before projection.
import {light,mix} from './portraits.mjs';
const {abs,hypot,max,min,sin,cos,exp,floor,atan2}=Math;
const bell=(x,s)=>exp(-(x*x)/(s*s));
const ellipse=(x,y,w,h)=>x*x/(w*w)+y*y/(h*h)<1;
function country(x,y,oval,f) {
    // Croft with a red roof, wooded hills, water and distant sails.
    const n=f.noise(x*19,y*15),brush=f.noise(x*86,y*32);
    let c=mix(0x6b8bc9,0xf7dfac,y*1.8);
    if(n*0.6+brush*0.34>0.57 && y<0.37) c=mix(c,0xfff4db,0.76);
    const hill=0.52-0.11*cos(10*x)-0.12*n-0.17*oval;
    if(y>hill) c=light(0x637e77,27*n);
    if(y>0.61-0.12*oval) {
        c=light(0x436c99,22*brush+13*sin(y*85));
        if(x>0.66 && x<0.76 && abs(y-0.64)<0.032) c=0x4b3530;
        if(x<0.713 && x>0.7-0.25*(y-0.41) && y<0.598) c=0xf7e9c3;
    }
    if(y>0.6+0.45*(x-0.46)-0.12*n && x<0.61+0.36*(y-0.48)+0.08*brush)
        c=mix(0x414a22,0xd1af4e,0.62*n+0.38*brush);
    if(x<0.18 || x>0.36 && x<0.52 || oval && x>0.7) {
        if(y>0.21-0.2*n+0.08*sin(37*x) && y<0.72+0.12*brush)
            c=mix(0x253124,0xb6b95d,0.6*brush+0.36*n-0.13*y);
    }
    const u=x-(oval?0.39:0.26);
    if(abs(u)<0.15 && y<0.813 && y>0.48) {
        c=u<0.072?0xedb977:0x935135;
        if(abs(u+0.08)<0.022 && y>0.62 || abs(u-0.016)<0.024 && abs(y-0.64)<0.064) c=0x522c1d;
    }
    if(abs(u)<0.178 && y>0.29+0.66*max(0,abs(u)-0.115) && y<0.52-0.48*max(0,u))
        c=oval?0x6f274d:0xa6462a;
    if(y>0.78+0.16*n) c=mix(0x596237,0xe5bc72,brush);
    return light(c,16*(n+brush-1));
}

function miniature(x,y,n,f) {
    if(n===0 || n===3) return country(x,y,n===3,f);
    if(n===1) {
        // A miniature portrait in purple, with a high collar.
        const a=(x-0.488)*2,b=y-0.33;
        let c=mix(0x311818,0xb28045,0.22+0.48*bell(a,0.64));
        if(ellipse(a,b-0.66,0.94,0.38)) c=light(0x75235b,26*sin(18*a)+11*cos(17*y));
        if(abs(a)<0.46 && abs(b-0.33-0.27*cos(5*a))<0.098)
            c=light(0xf1cb94,20*cos(51*a));
        if(ellipse(a,b+0.012,0.423,0.49)) {
            c=light(0x5b2c1a,14*sin(a*37)+16*cos(b*24));
            if(ellipse(a-0.045,b,0.283,0.405) && b>-0.22+0.06*cos(10*a)) {
                c=light(0xd99565,19-121*a-78*b-29*bell(b+0.01,0.067)
                    +16*bell(b-0.11,0.072)-19*bell(a+0.21,0.08));
                if(abs(b+0.114-0.4*abs(a-0.048))<0.025 && abs(a-0.04)<0.197) c=0x793f27;
                if(abs(b+0.016)<0.044 && abs(abs(a-0.069)-0.137)<0.067) c=0x452021;
                if(abs(a-0.1)<0.056 && b<0.17 && b>0) c=0xefbd8a;
                if(abs(b-0.213+0.38*abs(a-0.077))<0.033 && abs(a-0.077)<0.087) c=0x8b4037;
            }
        }
        return c;
    }
    const ridge=0.7+0.06*cos(15*x)-0.12*f.noise(18*x,14*y);
    let c=mix(0x647ec7,0xefe5c4,y*1.26);
    if(y>ridge) c=mix(0x43502b,0x9c9e54,f.noise(x*36,y*17));
    // The purple winged silhouette over the hills.
    const a=x-0.476,r=abs(a);
    if(r<0.413 && y>0.53-0.86*r-0.08*sin(7*r)
        && y<0.604-0.53*r+0.048*cos(58*r) && y>0.105)
        c=light(a<0?0x604063:0x802667,16*sin(54*a)-26*y);
    if(ellipse(a,y-0.59,0.143,0.076) || ellipse(a-0.14,y-0.49,0.08,0.06)
        || abs(y-0.7+0.15*cos(10*a))<0.023 && a<0 && a>-0.303) c=0x412949;
    return c;
}

export function picture(x,y,w,h,n,f) {
    const a=x-w/2,b=y-h/2;
    const oval=n===3;
    const d=oval ? (1-hypot(a/(w/2+5),b/(h/2)))*h/2 : min(x,w-x,y,h-y);
    if(d<0) return -1;
    if(d<1.46) return 0x2a1715;
    const rim=n===2 || oval ? 8 : 6.2;
    if(d<rim) {
        const along=oval ? 38*atan2(b,a*0.6) : min(x,w-x)<min(y,h-y) ? y:x;
        const k=(d-1.46)/(rim-1.46);
        const c=n===0?0xa88c67:0xcc8b32;
        const facet=oval? -b*1.5-a*0.56 : (min(x,y)<min(w-x,h-y)?19:-18);
        return light(c,facet+66*bell(k-0.27,0.135)+35*bell(k-0.84,0.084)
            -67*bell(k-0.61,0.115)-96*bell(k-1,0.13)+(n>=2?26:7)*cos(along*1.26));
    }
    const u=(x-rim)/(w-rim*2),v=(y-rim)/(h-rim*2);
    const grain=16*(f.hash(floor(x),floor(y))-0.5)+3.1*sin(y*2.84);
    return light(miniature(u,v,n,f),grain-35*bell(d-rim,1.8));
}

function segment(x,y,a,b,c,d) {
    const u=c-a,v=d-b;
    const k=max(0,min(1,((x-a)*u+(y-b)*v)/(u*u+v*v)));
    return hypot(x-a-u*k,y-b-v*k);
}
function silver(x,y,n) {
    const stripe=x+0.86*y;
    const gleam=bell(stripe+27,9)+0.6*bell(stripe+15,2)+0.7*bell(stripe-31,5);
    let c=mix(0xe6ebfc,0x8798d1,0.44+0.0042*x+0.021*y);
    if(n===1) c=mix(c,0x425787,0.36+0.44*bell(x-8,25)*bell(y,16));
    if(n===2) {
        const u=x+9,v=y-0.5;
        const angle=atan2(v,u),r=hypot(u,v);
        let line=100;
        for(const t of [-2.77,-2.04,-1.35,-0.34,0.14,0.86,1.78,2.89]) {
            if(cos(angle-t)>0)
                line=min(line,abs(sin(angle-t)*r+1.26*sin(r*0.41)+0.61*sin(r*0.78)));
        }
        line=min(line,abs(r-8-1.7*sin(5*angle)),abs(r-17-3*cos(6*angle)));
        if(line<0.64) return 0x344074;
        if(line<1.29) return 0xf8fcff;
        c=light(c,26*sin(5*angle)+13*cos(r*0.23));
    }
    return light(c,45*gleam+7*cos(0.081*stripe));
}

export function mirror(x,y,n,f) {
    const a=x-53.5,b=y-46.5;
    // Oval silvering, turned brass pivots and a freestanding walnut base.
    const u=0.763*a+0.646*b,v=-0.646*a+0.763*b;
    const d=hypot(u/65.6,v/21.9);
    const post=min(segment(x,y,61,56,81,95),segment(x,y,84,41,117,96),
        segment(x,y,74,79,107,77),segment(x,y,80,88,114,90));
    let c=-1;
    if(post<4.7) c=post>3.53?0x321e18:
        f.timber(light(0x8a4721,28-16*post),u,v,7,0.63);
    const pin=min(hypot(x-19,y-43),hypot(x-86,y-44));
    if(pin<6.2) c=pin>5?0x35221d:light(0xc58732,62*bell(pin-2.7,1.35)-23);
    if(d>1) return c;
    if(d>0.951) return 0x291918;
    if(d>0.763) {
        const t=atan2(v,u);
        return light(0xb57b33,57*bell(d-0.895,0.028)-71*bell(d-0.83,0.02)
            -37*bell(d-0.768,0.026)+14*sin(96*t)-0.54*u-1.66*v);
    }
    return light(silver(u,v,n),-55*bell(d-0.76,0.066));
}
