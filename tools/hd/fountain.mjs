// SPDX-License-Identifier: GPL-2.0-or-later
// Indexed at display resolution. The pool uses the coastal daylight ramp,
// the rim uses the native greys, and the streams use the live water cycle.
const {min,max,abs,round,sin,cos,hypot,exp,PI,floor}=Math;
const bell=(x,s)=>exp(-x*x/(s*s));
const grey=t=>max(118,min(133,round(t)));
const water=t=>max(73,min(87,round(t)));
const hash=(x,y)=>((Math.imul(x,31183)^Math.imul(y,13171)^Math.imul(x*y,173))&255)/255;

function outline(x,y) {
    // The four chamfered corners and recessed sides are centered on the
    // water surface. The base extends six logical pixels to the southeast.
    const a=abs(x-78),b=abs(y-78);
    const notch=(v,u)=>min(78-v,64-v+max(0,u-17)*1.6);
    return min(notch(a,b),notch(b,a),(143-a-b)*0.707);
}
function stone(x,y,d,grain) {
    if(d<0) {
        // Find the front lip along the projected stone side. Highlights
        // should follow that edge, even in the two recessed corners.
        let depth=0;
        while(depth<24 && outline(x-depth,y-depth)<0) depth++;
        const vein=sin(0.071*(x+y)+1.17*cos(x*0.1-y*0.077));
        const seam=bell(abs(x-y)-39,0.92);
        return grey(127+(x>y?-0.5:1.1)+grain+0.81*vein+2.5*seam
            +2.7*bell(depth-4,1.6)-2.4*bell(depth-7,1.78)
            +1.9*bell(depth-18,1.75)-1.6*bell(depth-20,1.3)+3.6*bell(depth-24,1.93));
    }
    const seam=abs(abs(x-y)-38);
    const bevel=4.1*bell(d-0.5,1.3)-2*bell(d-3,1.2)+2.4*bell(d-8,0.79)
        -1.4*bell(d-9.8,0.96)+4*bell(d-12,1.1);
    return grey(123+bevel+2*bell(seam,0.98)+grain+0.66*sin(x*0.16-y*0.075));
}

export function fountain(source,n) {
    return fountainCycle(source,n,5);
}

export function fountainCycle(source,n,steps) {
    const w=source.w*4,h=source.h*4;
    const jets=new Uint8Array(w*h);
    const phase=2*PI*n/steps;
    const splash=[];
    function dot(x,y,r,index) {
        for(let j=max(0,floor(y-r));j<=min(h-1,y+r);j++)
            for(let i=max(0,floor(x-r));i<=min(w-1,x+r);i++)
                if((x-i)**2+(y-j)**2<=r*r) jets[j*w+i]=index;
    }
    // Lift moves along both negative screen axes. Displace the streams
    // along a parabola but keep their landings fixed throughout the cycle.
    for(let k=0;k<4;k++) {
        const angle=k*PI/2+0.045,dx=48*cos(angle),dy=48*sin(angle);
        const ex=78+dx,ey=78+dy;
        splash.push([ex,ey]);
        // Each pass covers a complete arc, so later samples cannot
        // erase the bright thread deposited just behind them.
        for(let pass=0;pass<2;pass++) for(let j=0;j<=115;j++){
            const t=j/115;
            const lift=(19.6+1.25*sin(phase+k*1.8))*4*t*(1-t)+7*(1-t);
            const x=78+t*dx-lift,y=78+t*dy-lift;
            if(pass===0) {
                dot(x,y,3.45-1.19*t+0.34*cos(phase+24*t),79);
            } else {
                dot(x-0.51,y-0.51,2.19-0.69*t,224+((floor(25*t)+k*3+n)&7));
                if(sin(phase-31*t)>-0.61) dot(x-1.57,y-1.3,1.14,74);
            }
        }
        for(let j=0;j<19;j++) {
            const a=2.4*j+0.12*phase,r=3+(j*7%13)+2*sin(j+phase);
            dot(ex+r*cos(a),ey+r*sin(a),0.67+0.58*hash(k+3,j+4),
                j%3 ? 74+j%3 : 224+((j+k+n)&7));
        }
    }
    return (x,y)=>{
        const d=outline(x+0.5,y+0.5);
        const grain=(hash(x,y)-0.5)*1.65;
        if(d<12) return stone(x,y,d,grain);
        if(jets[y*w+x]) return jets[y*w+x];
        const a=x-78,b=y-78,r=hypot(a,b);
        if(r<11) {
            const u=(a-b)*0.707;
            if(a+b<4 && abs(u)<5) return grey(125+0.61*u-4*bell(u+2,1.5));
            return grey(124+3.8*cos(0.86*r)+grain+0.22*b);
        }
        if(r<17 && r>14 && b>0) return water(78+grain);
        let ripple=0;
        for(const [i,j] of splash) {
            const wave=hypot(x-i,y-j);
            ripple+=bell(wave,23)*(1.4+4*bell(sin(0.83*wave-phase)-1,0.38));
        }
        // Refract the submerged paving with the ripples. The coping and
        // jet anchors remain identical in every frame of the shared pool.
        const u=x+1.32*sin(0.18*y+phase)+0.44*sin(0.36*r-phase);
        const v=y+1.17*cos(0.17*x-phase)+0.53*cos(0.43*r-phase);
        const caustic=sin(0.17*u+0.09*v+0.86*sin(v*0.33+phase))
            +cos(0.22*v-0.11*u+0.58*sin(u*0.41-phase));
        const bed=abs(sin((u+v)*PI/27)*sin((v-u)*PI/27));
        const shade=4.5*bell(d-12,6.25)+2.9*bell(hypot(a-5,b-5),14)+1.1*bell(bed,0.055);
        const crest=bell(caustic-0.84,0.19)*(1+0.45*sin(0.46*v+phase));
        return water(82.1+shade+grain*0.72-ripple-1.34*caustic-2.58*crest
            -1.74*bell(sin(0.49*r-phase)-1,0.29)-0.83*cos(0.19*d+phase));
    };
}
