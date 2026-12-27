// SPDX-License-Identifier: GPL-2.0-or-later
// Food uses shape 377. Each food type keeps its own frame and footprint.
import {light,mix} from './portraits.mjs';

const {hypot,max,min,abs,sin,cos,floor,exp,atan2}=Math;
const bell=(x,w)=>exp(-(x*x)/(w*w));
const ink=0x341d12;

function fruit(x,y,w,h,n,grain) {
    const a=x-w/2,b=y-h/2;
    if(n===16) {
        const r=hypot(a/(w*0.396),(b-1.4)/(h*0.4))+0.14*bell(a,3.8);
        if(b<0 && abs(a+0.27*b-1)<1.22 && b>-13) return 0x59401d;
        if(hypot((a-5)/5,(b+9+0.34*a)/2.36)<1) return light(0x6a8427,9*sin(a));
        if(r>1) return -1;
        return r>0.91 ? ink : light(0xb22020,29-47*r**3-2.1*(a+b)
            +93*bell(hypot(a+5,b+4),2.26)+grain-26*bell(a,3)*bell(b+6,5));
    }
    if(n===19) {
        let c=abs(a+b*0.28)<1.36 && y<11 ? 0x6e7736 : -1;
        for(let j=0;j<5;j++) for(let i=0;i<3-floor(j/2);i++) {
            const dx=a-(i-1+floor(j/2)*0.5)*6.9-1.6*sin(j*2+i);
            const dy=y-8.8-j*6.26-cos(i+j)*1.56;
            const r=hypot(dx,dy);
            if(r<4.69) c=r>3.91?0x35142b:light(0x812867,-7.4*(dx+dy)+61*bell(r-2,0.96)*(dy<-1));
        }
        return c;
    }
    if(n===26 || n===27 || n===28) {
        const wedge=n===27;
        const r=hypot(a/(w*0.444),(b+2)/(h*0.39));
        const side=wedge?max(abs(b+0.28*a)-0.42*(w/2-a),-a-w*0.39):r-1;
        const d=wedge ? side : side*14;
        if(d>0) {
            if(wedge || b<0 || hypot(a/(w*0.444),(b-4)/(h*0.39))>1) return -1;
            return light(0xa16d1c,20*cos(a*0.15)+grain);
        }
        if(d>-1.38) return ink;
        const hole=hypot(((x+4*sin(floor(y/12)*5))%15)-7,(y%12)-6);
        const c=n===28?0x48a232:0xe7ae35;
        return light(c,grain-0.83*(a+b)-49*bell(hole,2.52)+25*bell(hole-3.2,0.88)*(b>0));
    }
}

export function meal(x,y,w,h,n,s,f) {
    const grain=21*(f.hash(floor(x),floor(y))-0.5);
    const u=x/w,v=y/h;
    if(n===16 || n===19 || (n>=26 && n<=28)) return fruit(x,y,w,h,n,grain);
    if(n===0 || n===1 || n===2) {
        const long=n===1;
        const a=(long?v:u)-0.5,b=(long?u:v)-0.5;
        const r=(abs(a/0.476)**2.75+abs(b/0.435)**2.3)**0.4;
        const rim=r+0.054*f.noise(x/5,y/5);
        if(rim>=1) return -1;
        if(rim>0.924) return ink;
        const cut=abs(((a+0.61+0.15*b)*(long?6:3.55))%1-0.5);
        const flour=bell(cut,0.094)*bell(b,0.261)*bell(a,0.443);
        const crust=light(long ? 0xc48039 : 0xb86427,grain+23*f.noise(x/6,y/6)
            +19-75*r*r-27*b-15*a);
        return mix(crust,light(0xf2c27b,grain),flour);
    }
    if(n===4 || n===5) {
        const a=(u-0.445)*2.4,b=(v-0.428)*2.57;
        const r=hypot(a,b),t=atan2(b,a);
        const base=hypot(a-0.26,b-0.27);
        if(r>1 && base>1) return -1;
        if(r>1) return light(0x965023,grain+18*sin(t*12)-33*base+33*bell(r-1.15,0.06));
        if(r>0.81) return light(0xc48739,grain+20*sin(t*27)-38*bell(r-1,0.061));
        if(n===5) {
            const strip=min(abs(((x+y+40)%14)-7),abs(((x-y+70)%14)-7));
            return light(strip<2 ? 0xd6913d : 0xa01c1b,grain+14*cos(x*0.49)-28*r);
        }
        return light(0xb56929,grain-18*(a+b)+17*cos(5*t)*r);
    }
    if(n===24) {
        const r=hypot((u-0.5)*2.5,(v-0.5)*(2.24-0.32*v));
        return r>1 ? -1 : light(0xe5c49a,36-76*r*r-26*(u+v-1)+grain*0.5);
    }
    // Keep the original complex silhouettes, bones, stalks and cut faces.
    if(!s) return -1;
    if(s.lum<15) return ink;
    const a=x-0.47*w,b=y-0.47*h;
    const ax=x*0.71-y*0.71,along=x*0.71+y*0.71;
    let c=s.color, shade=0.18*s.slope-23*s.edge+grain;
    if(n===8 || n===11) {
        const d=min(abs((along+1)%10-5),abs((ax+100)%10-5));
        if(x+y<0.57*(w+h)) shade+=18*bell(d-1.5,0.84)-29*bell(d,0.67);
        else c=mix(c,0xa74930,0.21);
    } else if(n===12 || n===13) {
        const scale=hypot((x+3*(floor(y/4)%2))%6-3,y%4);
        shade+=22*bell(scale-3,0.74)-11*bell(scale-2,0.78);
    } else if(n===20 || n===21) {
        const angle=atan2(b,a);
        shade+=14*cos(angle*9)-22*max(0,-cos(angle*9))**8;
    } else if(n===18 || n===22) shade+=11*sin(ax*1.3)+7*cos(along*2.05);
    else if(n===23) shade+=9*sin(along*0.88)+6*cos(ax*1.7);
    return light(c,shade+9*sin(u*3.14)*sin(v*3.14));
}
