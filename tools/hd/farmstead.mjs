// SPDX-License-Identifier: GPL-2.0-or-later
import {mix,light} from './portraits.mjs';
import {noise,grain,bell} from './husbandry.mjs';
const {min,max,abs,hypot,sin,cos}=Math;

// The little coop is open at the top. Keep its 16 x 16 footprint and
// four-pixel projection. Vary only the straw inside the four versions.
export function coop(n) {
    const straw=[];
    for(let k=0;k<185;k++) {
        const a=grain(k,71+n)*6.28;
        const x=3+10.9*grain(k+5,n+1),y=3+10.9*grain(n+13,k+1);
        const length=0.7+2.3*grain(k,53);
        straw.push({x,y,u:cos(a),v:sin(a),length,c:mix(0x7b4820,0xefbc55,grain(k,42))});
    }
    const timber=(u,v)=>14*sin(v*11+1.14*sin(0.87*u))+19*(noise(u*0.82,v*5)-0.52);
    return (i,j)=>{
        const x=(i+0.5)/8,y=(j+0.5)/8;
        const z=max(0,x-16,y-16),east=x>y,t=(east?y:x)-z;
        if(t<0) return -1;
        const rim=min(x,y,16-x,16-y);
        if(z>0) {
            if(t<0.36 || t>15.65 || z>3.65) return 0x28150d;
            return light(east?0x7b4324:0x532e1b,timber(t,z)*0.68+19*bell((z-0.33)/0.17)
                -26*bell((z-1.92)/0.22)-19*bell((t-1.24)/0.18));
        }
        if(rim<0.36) return 0x2d180e;
        if(rim<1.96) {
            const h=min(y,16-y),v=min(x,16-x);
            if(abs(h-v)<0.12) return 0x502c17;
            const pin=hypot(v-1.17,h-1.17);
            if(pin<0.41) return pin<0.23?0xc1a887:0x402619;
            return light(0xa66537,timber(h<v?x:y,rim)+36*bell((rim-0.6)/0.16)
                -37*bell((rim-1.8)/0.13));
        }
        let c=light(0x482718,16*noise(x*3,y*2));
        for(const p of straw) {
            const a=x-p.x,b=y-p.y;
            if(abs(a)>3.2 || abs(b)>3.2) continue;
            const u=a*p.u+b*p.v,v=b*p.u-a*p.v+u*u*0.048;
            if(abs(u)>p.length || abs(v)>0.26) continue;
            c=abs(v)>0.175?mix(c,0x46240d,0.63):light(p.c,32*bell((v+0.06)/0.065));
        }
        return light(c,-39*bell((rim-2)/0.88)-29*bell((min(x,y)-2)/1.9));
    };
}
