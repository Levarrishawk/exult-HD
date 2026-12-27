// SPDX-License-Identifier: GPL-2.0-or-later
import {light,mix} from './portraits.mjs';
import {surface,noise,bell,clamp,oval} from './husbandry.mjs';
import {marine,ramp,scales,slit,snout} from './wyrm-hide.mjs';

const {sin,hypot,round}=Math;
const skin=1,ink=2,froth=3,crest=4,belly=5,eye=6,gum=7,tooth=8;
const spines=[0x14131e,0x45435a,0xb3c2d1];
const underside=[0x505814,0xb8c637,0xfff590];

// Both creatures carry their own foam and individual droplets. Use
// the wake's center for the arcs, leaving holes for the live sea tiles.
function water(src,arm) {
    let cx=0,cy=0,mass=0;
    const sample=surface(src,(c,k)=>{
        if(c===15||c>=73&&c<=84) {
            cx+=k%src.w;cy+=Math.floor(k/src.w);mass++;
            return froth;
        }
        if(c===0) return ink;
        // A disconnected red corner mark appears in the last three
        // receding tentacle frames, outside the water and the arm.
        if(arm&&c===25) return 0;
        if(c>=192||c===16) return tooth;
        if(c>=39&&c<=44) return gum;
        if(c>=122) return crest;
        if(c>=48&&c<=58) return belly;
        if(c<30) return eye;
        return skin;
    },c=>c===15?1:c>=73&&c<=84?0.82-0.105*(c-73):c);
    cx=cx/mass+0.5;cy=cy/mass+0.5;
    function spray(i,j,s) {
        const x=(i+0.5)/8-cx,y=(j+0.5)/8-cy;
        const foam=noise(x*1.68,y*2.44),chop=noise(x*0.44,y*0.97);
        const ripple=hypot(x*0.85,y*1.16)+2.8*chop;
        const crest=bell((ripple-2.83*round(ripple/2.83))/0.49);
        const t=clamp(s.shade*0.77+0.26*crest+0.52*(foam-0.52)+0.43*(chop-0.52)-0.17*s.boundary);
        const cut=[0.02,0.61,0.84,0.32][(i&1)+2*(j&1)];
        if(cut>0.48+0.57*t-0.23*s.edge) return -1;
        return mix(mix(0x2274ad,0x85ccef,t*1.85),0xf4ffff,(t-0.45)*2.13);
    }
    return {sample,spray};
}

const eyes={0:[16.61,19.1],1:[16.61,19.1],2:[16.61,19.1],3:[16.61,18.5],
    11:[16.61,19.1],12:[18.61,19.1],16:[11.89,19.95],17:[11.89,19.95],
    18:[11.89,21.95],19:[12.56,20.54],27:[11.89,19.95],28:[16.89,22.95]};

// White is also used for specular highlights on the green back and
// yellow throat. Only route a white patch to the foam brush when it
// touches blue water or the outer spray.
function highlights({pixels:p,w,h}) {
    const result=Uint8Array.from(p);
    const seen=new Set();
    for(let k=0;k<p.length;k++) {
        if(p[k]!==15||seen.has(k)) continue;
        const stack=[k],patch=[];
        let sea=false,green=0,yellow=0;
        while(stack.length) {
            const i=stack.pop();
            if(seen.has(i)) continue;
            seen.add(i);patch.push(i);
            if(i<w||i>=w*(h-1)||i%w===0||i%w===w-1) {sea=true;continue;}
            for(const j of [i-w,i+w,i-1,i+1]) {
                const c=p[j];
                if(c===15) stack.push(j);
                if(c>=73&&c<=84||c>=192) sea=true;
                if(c>=59&&c<=72) green++;
                if(c>=48&&c<=58) yellow++;
            }
        }
        if(!sea&&green+yellow>=3) for(const i of patch) result[i]=green>yellow?60:48;
    }
    return result;
}

export function seaSerpent(src,n) {
    const {sample,spray}=water({...src,pixels:highlights(src)},false);
    const [a,b]=eyes[n]??[src.left,src.above];
    return (i,j)=>{
        const s=sample(i,j);
        if(!s) return -1;
        if(s.mat===froth) return spray(i,j,s);
        const x=(i+0.5)/8-a,y=(j+0.5)/8-b;
        let c;
        if(s.mat===skin) {
            const u=0.83*x+0.48*y,v=0.89*y-0.48*x;
            c=ramp(marine,(72.4-s.shade)/12.3);
            c=light(c,0.93*scales(u,v)+24*s.slope-16*s.boundary);
            const specular=bell((s.shade-60.13)/1.34);
            c=mix(c,0xd5ffd1,specular*0.51);
        } else if(s.mat===crest) {
            c=light(ramp(spines,(132-s.shade)/10),23*s.slope-13*s.boundary);
        } else if(s.mat===belly) {
            c=light(ramp(underside,(58.3-s.shade)/10),24*s.slope-21*s.boundary);
        } else if(s.mat===tooth) {
            c=light(0xffedca,19*s.slope-29*s.boundary);
        } else if(s.mat===gum) {
            c=mix(0x491917,0xda5f27,(44-s.shade)/5);
        } else c=s.mat===eye?0x7a171a:0x071518;
        if(eyes[n]&&s.cover>0.73) {
            const front=n>=16;
            const u=front?x+0.39*y:x-0.31*y,v=front?y-0.41*x:y+0.35*x;
            c=slit(c,u,v,2.09,1.71);
            if(front&&n<27) {
                c=snout(c,x+6.53,y-8.83,2.48);
                c=light(c,29*oval(x+4.13,y-0.02,0.74,3.09));
            }
        }
        return mix(c,0x071724,s.edge*0.86);
    };
}

// SI's frost serpent uses the same blues in the wake and on the hide.
// Separate the enclosed glints from the foam before applying the spray
// brush. Its eye moves independently of the wake as the head surfaces.
export function frostSerpent(src) {
    const {w,h,n}=src,pixels=Uint8Array.from(src.pixels);
    const wet=new Uint8Array(pixels.length),stack=[];
    let a=0,b=0,count=0;
    const waterColor=c=>c===15||c>=73&&c<=84;
    for(const [k,c] of pixels.entries()) {
        if(c===255||waterColor(c)&&(k<w||k>=w*(h-1)||k%w===0||k%w===w-1))stack.push(k);
        if(c>16&&c<30) {
            a+=k%w+.5;b+=Math.floor(k/w)+.5;++count;
        }
    }
    while(stack.length) {
        const k=stack.pop();
        for(const i of [k-w,k+w,k-1,k+1]) {
            if(wet[i]||!waterColor(pixels[i])||Math.abs(i%w-k%w)>1)continue;
            wet[i]=1;stack.push(i);
        }
    }
    if(count){a/=count;b/=count;}
    for(const [i,c] of pixels.entries()) {
        if(!waterColor(c))continue;
        // The open jaw touches air even in the fully raised poses.
        const muzzle=n%16<10&&hypot(i%w+.5-a,Math.floor(i/w)+.5-b)<16;
        if(!wet[i]||muzzle)pixels[i]=c===15?122:123+(c-73)*.65;
    }
    const {sample,spray}=water({w,h,pixels},false);
    const ice=[0x0c1122,0x435579,0xc2e5ff];
    return (i,j)=>{
        const s=sample(i,j);
        if(!s)return -1;
        if(s.mat===froth)return spray(i,j,s);
        const x=(i+.5)/8-a,y=(j+.5)/8-b;
        const u=.83*x+.48*y,v=.89*y-.48*x;
        const relief=24*s.slope-15*s.boundary;
        let c=0x0a1021;
        if(s.mat===crest||s.mat===skin)
            c=light(ramp(ice,s.mat===skin?.43:(133-s.shade)/11),relief+.94*scales(u,v));
        if(s.mat===belly)c=light(ramp(underside,(58.3-s.shade)/10),relief+9*sin(3*v));
        if(s.mat===tooth)c=light(0xfef0c8,relief);
        if(s.mat===gum)c=mix(0x491917,0xc44d2c,(44-s.shade)/5);
        if(count&&s.cover>.7) {
            const tilt=n<16?.33:-.4;
            c=slit(c,x-tilt*y,y+tilt*x,2.08,1.69);
            if(n>=16&&n<26)c=snout(c,x+6.53,y-8.83,2.48);
        }
        return mix(c,0x081321,.86*s.edge);
    };
}

// Tip to waterline, in the original frame's coordinate system.
// The opposite bank transposes each curve until the arm submerges.
const curves=[
    [[5,21],[3,15],[7,10],[14,4],[21,4],[29,10],[32,24],[36,38],[45,49]],
    [[1,11],[3,5],[9,3],[15,6],[19,14],[16,26],[17,37],[23,46],[42,53]],
    [[22,0],[12,6],[4,12],[3,19],[9,26],[24,31],[37,37],[45,46]],
    [[6,1],[3,7],[4,14],[10,19],[26,22],[37,23],[46,30],[52,45]],
    [[31,24],[39,15],[45,10],[40,4],[29,2],[16,7],[6,17],[4,28],[10,36],[18,36],[33,31],[42,31],[50,39]],
    [[40,24],[48,17],[48,9],[39,3],[22,4],[8,13],[4,24],[7,34],[18,42],[41,46],[53,54]],
    [[20,0],[8,7],[3,13],[4,19],[10,23],[19,20],[33,10],[46,10],[52,17],[49,28],[44,41],[49,54]]
];
function axis(knots) {
    // Blend the tangents near each bend so a row of cups never turns
    // through a sharp angle at a control point.
    const path=[];
    let length=0;
    for(let k=1;k<knots.length;k++) {
        const [x,y]=knots[k-1],[u,v]=knots[k];
        const size=hypot(u-x,v-y);
        path.push({x,y,dx:(u-x)/size,dy:(v-y)/size,start:length,size});
        length+=size;
    }
    return (x,y)=>{
        let total=0,u=0,v=0;
        for(const p of path) {
            const a=x-p.x,b=y-p.y;
            const along=a*p.dx+b*p.dy;
            const end=along-p.size*clamp(along/p.size);
            const across=b*p.dx-a*p.dy;
            const weight=1/(1+end*end+across*across)**2;
            total+=weight;u+=weight*across;v+=weight*(p.start+along);
        }
        return [u/total,v/total];
    };
}

export function tentacle(src,n) {
    const pose=n%16;
    if(n>=16&&pose<=6) {
        // Use the same stroke direction, light and dither in the
        // transposed bank. Its source and dimensions are transposes.
        const {w,h,pixels}=src;
        const raw=Uint8Array.from(pixels,(_,i)=>pixels[i%h*w+Math.floor(i/h)]);
        const normal=tentacle({w:h,h:w,pixels:raw},pose);
        return (i,j)=>normal(j,i);
    }
    const line=axis(curves[pose]??(pose===13?[[11,4],[9,17]]:curves[pose-11]));
    const {sample,spray}=water(src,true);
    return (i,j)=>{
        const s=sample(i,j);
        if(!s) return -1;
        if(s.mat===froth) return spray(i,j,s);
        if(s.mat===ink) return 0x08201c;
        const x=(i+0.5)/8,y=(j+0.5)/8;
        const [u,v]=line(x,y);
        const striae=noise(2.61*u,0.48*v);
        const t=clamp((71-s.shade)/10.54);
        let c=light(ramp(marine,t),19*s.slope-15*s.boundary+20*(striae-0.5)
            +3*sin(1.93*v+0.21*u*u)+18*bell((u+1.75)/0.42)+9*(noise(x*3,y*3)-0.5));
        // The light underside rolls into view only in the curled poses.
        const pale=pose===0||pose===4||pose===11||pose===13?0:clamp((65.1-s.shade)*0.41);
        if(pale>0) {
            const a=u-0.33*sin(0.4*v),b=v-2.56*round(v/2.56);
            const d=hypot(a/1.16,b/1.13);
            const cup=light(0x9fdb93,-119*bell(d/0.58)+39*bell((d-0.76)/0.24)-16*b);
            c=mix(c,cup,pale);
        }
        return mix(c,0x08211c,s.edge*0.89);
    };
}
