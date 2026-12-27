// SPDX-License-Identifier: GPL-2.0-or-later
// Black Gate 453, autumn frames 0 and 1. Paths are drawn in 4x display
// coordinates. Rasterize four independent samples per pixel for Exult.
import {brush} from './materials.mjs';
import {mix,light,rgb} from './portraits.mjs';

const {sin,cos,hypot,floor,ceil,abs,sqrt,min,max,exp}=Math;
const clamp=t=>min(1,max(0,t));
const bell=(t,w)=>exp(-((t/w)**2));

// Draw one tapered limb along a curved centerline. Parameterize the bark
// by distance along the limb and signed distance around it. This lets
// fissures and highlights fan apart at the roots and converge at a fork.
function limb(image,path,seed,kind) {
    const {w,h,data}=image;
    const rand=brush(seed);
    const main=kind==='trunk', root=kind==='root';
    const extent=max(...path.map(p=>p[2]))+2;
    const xs=path.map(p=>p[0]),ys=path.map(p=>p[1]);
    const l=max(0,floor(min(...xs)-extent)),r=min(w,ceil(max(...xs)+extent));
    const t=max(0,floor(min(...ys)-extent)),b=min(h,ceil(max(...ys)+extent));
    const curve=[];
    let length=0;
    for(let i=1;i<path.length;i++) {
        const [x,y,radius]=path[i-1];
        const dx=path[i][0]-x,dy=path[i][1]-y;
        const d=hypot(dx,dy);
        curve.push({x,y,radius,dr:path[i][2]-radius,dx:dx/d,dy:dy/d,d,length});
        length+=d;
    }
    // Broken ridges of different widths run beside the deeper furrows.
    const ridges=[];
    for(let u=-1;u<1;u+=0.12+rand()*0.23) {
        ridges.push({u,phase:rand()*6.28,drift:rand()*0.16-0.08,
            width:0.28+rand()*0.51,span:0.055+rand()*0.1});
    }
    for(let j=t*2;j<b*2;j++) for(let i=l*2;i<r*2;i++) {
        const x=(i+0.5)/2,y=(j+0.5)/2;
        let best=Infinity,s=0,side=0,radius=0;
        for(const p of curve) {
            const a=x-p.x,c=y-p.y;
            const offset=min(p.d,max(0,a*p.dx+c*p.dy));
            const dx=a-offset*p.dx,dy=c-offset*p.dy;
            const d=dx*dx+dy*dy;
            if(d<best) {
                best=d;
                side=dx*p.dy-dy*p.dx;
                radius=p.radius+p.dr*offset/p.d;
                s=p.length+offset;
            }
        }
        const rim=radius-sqrt(best)+0.23*sin(s*0.58+seed)+0.19*sin(x*2.13+y*0.65)
            +(main ? 0.46*cos(0.35*s+side*0.2) : 0);
        if(rim<0) continue;
        const q=side/radius;
        const knot=main ? hypot((side-1.8)/3.5,(s-72)/5.6) : 10;
        const grain=q-0.27*bell(s-72,8.1)*Math.sign(side-1.8)*bell(side-1.8,5.9)*(main?1:0);
        let relief=0;
        for(const f of ridges) {
            const bend=0.084*sin(s*0.185+f.phase)+0.056*sin(s*0.39+f.phase)
                +f.drift*sin(s*0.076+f.phase);
            const d=(grain-f.u-bend)*radius;
            if(abs(d)>3) continue;
            const depth=0.64+0.36*cos(s*f.span+f.phase);
            // Short cracks peel away from the long channels in the bark.
            if(main) {
                const split=sin(0.19*s+f.phase*2.7);
                relief-=42*clamp(split*1.8)*bell(d+2.35*split,0.45);
            }
            relief+=depth*(40*bell(d-0.86,f.width*1.06)-67*bell(d,f.width));
        }
        const crown=0.44+0.56*clamp((x+y-357)/56);
        const shine=0.4+0.39*q+0.28*bell(q-0.38,0.51);
        const chips=sin(2.75*side+0.45*s+1.47*sin(s*0.36))+sin(0.93*side-0.22*s);
        let bark=mix(0x29110a,0xab6630,shine);
        bark=light(bark,relief+6*chips+16*(rand()-0.5));
        if(knot<1.5) {
            bark=light(bark,22*bell(knot-1.16,0.14)-32*bell(knot-0.96,0.13));
            bark=mix(bark,0x32170f,clamp(1.25-knot*1.65));
            bark=light(bark,35*bell(knot-0.61,0.13)*clamp((s-71)*0.68));
        }
        // Some olive moss follows the damp shaded side at ground level.
        if(x+y>446) {
            const moss=clamp(0.07+(x+y-462)*0.018-0.34*q+0.33*chips+rand()*0.44);
            bark=mix(bark,mix(0x2a3216,0x979038,shine+0.17*chips),moss*0.82);
            if(root) bark=light(bark,15*bell(rim-1.3,0.52)*clamp(2*q));
        }
        bark=mix(0x170e0b,bark,crown);
        const idx=j*w*2+i;
        const under=data[idx];
        const boundary=clamp((rim-0.14)/1.12);
        if(under!==-1 && (root || main)) {
            const join=main?clamp((length-s)/9):clamp(s/8);
            data[idx]=mix(under,bark,boundary*join);
        } else data[idx]=mix(0x1c100b,bark,boundary);
    }
}

function wood(image,seed) {
    // Far roots first, then the two boughs behind the lower foliage.
    const roots=[
        [[235,235,8],[246,234,5],[254,225,3.2],[263,221,1.2],[266,220,0.72]],
        [[237,238,7],[248,238,4.6],[253,231,2.7],[260,231,0.5]],
        [[235,236,7],[226,241,4.8],[220,248,3.2],[213,250,1.7],[208,255,0.6]],
        [[244,239,6],[253,240,4],[260,244,2.1],[261,249,0.5]],
        [[237,241,6],[238,249,4.6],[234,254,1.7],[234,257,0.45]],
        [[241,242,7],[248,249,4.7],[250,254,3.2],[255,259,1.75],[255,262,0.6]]
    ];
    roots.forEach((path,n)=>limb(image,path,51+n,'root'));
    limb(image,[[137,179,1],[155,185,3.8],[172,196,4.4],[184,197,4.1],[195,204,5.6],[210,207,6.8]],94,'bough');
    limb(image,[[189,148,1],[202,161,2.4],[207,176,4.2],[200,187,4.9],[201,198,6.8]],95,'bough');
    limb(image,[[224,160,0.6],[218,171,1.6],[205,180,2.8],[200,187,3.8]],96,'bough');
    limb(image,[[156,152,3.6],[168,166,5.5],[179,174,7.7],[190,192,7.8],
        [204,204,11.6],[215,217,9.7],[229,227,11.8],[238,238,14.6],[242,242,12.8]],seed,'trunk');
    // A raised buttress in front breaks the circular end of the bole.
    limb(image,[[224,218,1.4],[231,227,3.3],[232,237,4.5],[227,244,2.6],[221,246,0.6]],61,'root');
    limb(image,[[229,222,0.6],[237,230,3.1],[247,236,4.4],[257,240,2.3],[266,240,0.55]],49,'root');
}

// Sample the original warm patches and holes independently. Work in RGB
// from here on. Index 15 follows the darkest brown but is pure white.
function foliage(source,palette,image) {
    const {w,h,data}=image;
    const colors=new Int32Array(w*h).fill(-1);
    // A few trailing sprays overlap the fork in the trunk.
    const skirt=Array.from({length:source.w},(_,i)=>
        max(160,197-(i*4-150)*0.53)+4.8*sin(i*0.92)+3.5*cos(i*1.74));
    const coverage=new Float32Array(w*h);
    for(let y=0;y<215;y++) for(let x=0;x<236;x++) {
        const u=(x-1.5)/4,v=(y-1.5)/4;
        let r=0,g=0,b=0,a=0,total=0;
        for(let j=floor(v)-2;j<=floor(v)+2;j++) for(let i=floor(u)-2;i<=floor(u)+2;i++) {
            const weight=bell(i-u,0.93)*bell(j-v,0.93);
            total+=weight;
            if(i<0 || j<0 || i>=source.w || j>=source.h) continue;
            const c=source.pixels[j*source.w+i];
            if(c===255 || (i>36 && j*4>skirt[i])) continue;
            a+=weight;
            r+=palette[3*c]*weight;
            g+=palette[3*c+1]*weight;
            b+=palette[3*c+2]*weight;
        }
        const k=y*w+x;
        coverage[k]=a/total+0.082*sin(x*0.52+y*0.24)*cos(y*0.39);
        if(coverage[k]<0.28) continue;
        const color=rgb(r/a,g/a,b/a);
        colors[k]=mix(color,0x7c1f06,0.29*clamp((y-110)/65));
        // Understory, visible between sprays. Give the edge a broken
        // shadow where light passes through the tree.
        const shadow=mix(0x250f08,color,0.52*clamp((coverage[k]-0.38)*1.7));
        for(let j=0;j<2;j++) for(let i=0;i<2;i++) {
            if(coverage[k]>0.58+0.09*sin(x*0.84+i*0.42+y*1.18+j*0.59))
                data[(y*2+j)*w*2+x*2+i]=shadow;
        }
    }
    return {colors,coverage};
}

// A pointed blade with two faces and a thin sunlit edge. Opaque strokes
// overlap in depth order, including at the silhouette.
function leaf(image,x,y,angle,l,r,color,glint) {
    const {w,h,data}=image;
    const dx=cos(angle),dy=sin(angle);
    const u0=max(0,floor((x-l-r)*2)), u1=min(w*2,ceil((x+l+r)*2));
    const v0=max(0,floor((y-l-r)*2)), v1=min(h*2,ceil((y+l+r)*2));
    const low=mix(color,0x43180a,0.39), high=mix(color,0xffcf61,glint);
    const rim=mix(high,0xffdd79,glint*0.83);
    for(let j=v0;j<v1;j++) for(let i=u0;i<u1;i++) {
        const a=(i+0.5)/2-x,b=(j+0.5)/2-y;
        const t=(a*dx+b*dy)/l;
        if(abs(t)>=1) continue;
        const d=(b*dx-a*dy)/r+0.25*(1-t*t);
        const edge=1-abs(t)**1.58;
        if(abs(d)>edge) continue;
        data[j*w*2+i]=d>0.57*edge ? low : d>0 ? color : d<0.22-edge ? rim : high;
    }
}

export function canopy(source,n,seed,palette) {
    const w=source.w*4,h=source.h*4;
    const image={w,h,data:new Int32Array(w*h*4).fill(-1)};
    wood(image,seed);
    const {colors,coverage}=foliage(source,palette,image);
    const rand=brush(seed);
    // Sprays of leaves on arching twigs, in front of a sparse back layer.
    const sprays=[];
    for(let y=0;y<215;y+=14) for(let x=0;x<236;x+=14) {
        const cx=x+rand()*14,cy=y+rand()*14;
        const k=floor(cy)*w+floor(cx);
        if(coverage[k]<0.47) continue;
        sprays.push({cx,cy,width:9+rand()*12,height:8+rand()*10,depth:rand(),tone:colors[k]});
    }
    sprays.sort((a,b)=>a.depth-b.depth);
    for(const {cx,cy,width,height,depth,tone} of sprays) {
        const lean=rand()*1.4-0.7;
        const amber=rand();
        const sun=n===0 ? 0xffae24 : amber>0.51 ? 0xffc923 : 0xef590b;
        const count=ceil(width*height*0.21);
        for(let slot=0;slot<count;slot++) {
            const b=1-2*(slot+rand())/count;
            const a=(2*rand()-1)*sqrt(1-b*b);
            const x=cx+width*a+lean*b*4, y=cy+height*b+3*a*a;
            if(x<0 || x>=w || y<0 || y>=h) continue;
            const k=floor(y)*w+floor(x);
            if(coverage[k]<0.44+rand()*0.36) continue;
            const bright=0.36*depth-0.42*b-0.21*a-0.36*a*a+0.35*(rand()-0.5)-0.26*clamp((y-84)/86);
            let color=mix(colors[k],tone,0.33);
            color=mix(color,0x3c1006,0.24-1.07*bright);
            color=mix(color,sun,(bright-0.08)*(0.82+0.35*amber));
            const angle=0.82*a+lean+(rand()-0.5)*1.78;
            leaf(image,x,y,angle,2+rand()*2.5,1+rand()*1.15,color,0.028+0.23*clamp(bright+0.22));
        }
    }
    // Small sprays extend past the darkest margin at irregular intervals.
    for(let k=0;k<coverage.length;k++) {
        if(coverage[k]<0.49 || coverage[k]>0.76 || rand()>0.068) continue;
        const x=k%w,y=floor(k/w);
        const side=y>160 || x>184 ? 1 : -1;
        const shade=mix(colors[k],y>120 ? 0x9d3407 : 0xe4760e,0.37);
        for(let i=0;i<5;i++) {
            const u=x+rand()*10-5,v=y+side*(rand()*7-1);
            if(u<2 || v<2 || u>w-3) continue;
            leaf(image,u,v,(rand()-0.5)*2.8,1.8+rand()*1.8,0.85+rand(),
                mix(shade,0x3c1407,rand()*0.56),rand()*0.2);
        }
    }
    return (x,y)=>image.data[y*2*w+x];
}
