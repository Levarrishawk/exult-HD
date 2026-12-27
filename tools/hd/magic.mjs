// SPDX-License-Identifier: GPL-2.0-or-later
// Two independent BG archives share the world renderer. A sprite ID is
// meaningful only within its own file. All coordinates below are Classic
// pixels sampled at 8x for the renderer's four samples per output pixel.
import {light,mix,rgb} from './portraits.mjs';
import {noise,clamp,bell} from './husbandry.mjs';
import {gateBeam} from './guardian.mjs';

const gates=[157,776,777,779];
const arrows=[417,554,556,558,560,568,722,723,948];
const bolts=[280,281,287,339,397,398,408,424,443,527,540,566,676,731,807,856];
export const magicShapes=new Set([...gates,168,179,768,859,900,902,...bolts,...arrows]);
// 399, 621 and 639 have two-pixel transform markers. Their visible
// explosions and vortices are drawn independently from SPRITES.VGA.
export const spellSprites=new Set([1,3,4,5,7,8,9,12,13,14,15,16,17,18,19,21,23,24]);
export const liveAmmo=new Set([417,558,560,568,408]);
export function magicSurface(id){
    if(!magicShapes.has(id))return;
    if(id===768||id===566)return 'glass';
    return [280,676,856].includes(id)?'lit':'solid';
}
export function spriteSurface(id){
    if(id===2||id===10)return 'spirit';
    if([3,7,9,15].includes(id))return 'glass';
    return [1,4,5].includes(id)?'lit':'solid';
}

const {abs,min,max,hypot,atan2,sin,cos,exp,floor,round,PI}=Math;
const wave=(x,w)=>bell(x/w);
const ramp=(a,b,c,t)=>t<0.5?mix(a,b,2*t):mix(b,c,2*t-1);
const taps=Array.from({length:64},(_,k)=>{
    const a=(k%8-3.5)/8,b=((k>>3)-3.5)/8;
    const set=[];
    let sum=0;
    for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++){
        const d=(x-a)**2+(y-b)**2;
        if(d>4.4)continue;
        const weight=exp(-2.52*d);
        sum+=weight;
        set.push({x,y,weight,halo:exp(-0.94*d)});
    }
    for(const p of set)p.weight/=sum;
    return set;
});

// Reconstruct color exclusively from covered pixels. The second, wider
// kernel provides a falloff around fine sparks without filling their gaps.
export function sampleGrid({w,h,pixels},palette,sourceTone,visible){
    const length=pixels.length;
    const tone=new Float32Array(length),mask=new Uint8Array(length);
    const red=new Uint8Array(length),green=new Uint8Array(length),blue=new Uint8Array(length);
    const near=new Uint8Array(length);
    for(let k=0;k<length;k++){
        const c=pixels[k];
        if(c===255||!visible(c))continue;
        const r=red[k]=palette[3*c],g=green[k]=palette[3*c+1],b=blue[k]=palette[3*c+2];
        mask[k]=1;
        tone[k]=sourceTone(c,r,g,b);
        const x=k%w,y=floor(k/w);
        for(let j=max(0,y-2);j<=min(h-1,y+2);j++)
            near.fill(1,j*w+max(0,x-2),j*w+min(w,x+3));
    }
    return (i,j)=>{
        const u=i>>3,v=j>>3;
        if(!near[v*w+u])return;
        let cover=0,halo=0,r=0,g=0,b=0,t=0,best=0,slot=0;
        for(const p of taps[(i&7)+8*(j&7)]){
            const x=u+p.x,y=v+p.y,k=y*w+x;
            if(x<0||y<0||x>=w||y>=h||!mask[k])continue;
            const q=p.weight;
            cover+=q;
            halo+=p.halo;
            r+=q*red[k];g+=q*green[k];b+=q*blue[k];
            t+=q*tone[k];
            if(q>best){best=q;slot=pixels[k]}
        }
        if(cover<0.003)return;
        return {cover,halo:halo*0.3,t:t/cover,color:rgb(r/cover,g/cover,b/cover),slot};
    };
}

function portal(src,id,n,grid){
    // The upright gate is a diagonal reflection of the floor portal.
    // Undo the shear before drawing the orbit, then clip against the
    // changing perimeter of the opening and closing poses.
    const vertical=id===157,blue=id===777,spiral=vertical||id===779;
    const width=vertical?src.h:src.w,height=vertical?src.w:src.h;
    const phase=2*PI*(n+(blue?6:0))/(spiral?8:12);
    return (i,j)=>{
        const s=grid(i,j);
        if(!s)return -1;
        const x=((vertical?j:i)+0.5)/8,y=((vertical?i:j)+0.5)/8;
        if(height===24&&width===52){
            if(x-y< -3.5||x-y>31.5)return -1;
        }else if(s.cover<0.42)return -1;
        const v=(y-height/2)/(height/2);
        const u=(x-width/2-v*(width-32)/2)/16;
        const a=atan2(v,u),r=hypot(u,v),d=max(abs(u),abs(v));
        const mist=0.11*(noise(5*u+0.16*sin(phase),5*v+0.16*cos(phase))-0.5);
        const fold=spiral?sin(15*r-2*a+phase+mist*7):sin(13*d-phase+mist*4);
        const arc=wave(fold-0.87,0.19);
        const inner=spiral?0.78*wave(r,0.38)-0.32*wave(r-0.56,0.25):0.65*wave(d,0.49);
        const rim=wave(d-0.92,0.037),glint=wave(d-0.81,0.017);
        const t=0.075+0.51*s.t+0.43*inner+0.095*fold+0.12*arc+mist
            +rim*(0.25+0.13*cos(3*a-phase))+0.21*glint;
        let c=blue?ramp(0x090747,0x2729ee,0xb2dfff,t):ramp(0x540526,0xe11035,0xffb2a8,t);
        const point=0.65*wave(r,0.115)+0.62*arc*wave(r-0.4,0.17)*wave(sin(5*a+phase),0.23);
        const spark=rim*wave(sin(a*4+phase),0.16);
        c=mix(c,blue?0xe2fcff:0xfff5d9,point+0.72*spark);
        return light(c,-27*clamp((d-0.975)*34));
    };
}

function barrier(src,n,grid){
    // Only the narrow edge of each transformed bevel gets a highlight.
    // The translucent faces must remain open.
    return (i,j)=>{
        const s=grid(i,j);
        if(!s)return -1;
        const x=(i+0.5)/8,y=(j+0.5)/8;
        if(s.slot===251){
            // Trace the diagonal through its original pixel centers.
            const d=abs(x-y-round(x-y));
            if(d>0.43||s.cover<0.18)return -1;
            return mix(0xaf4222,0xffd190,0.82-d+0.19*sin((x+y)*0.4+0.51*n));
        }
        if(s.cover<0.32)return -1;
        const t=0.32+0.42*s.t+0.13*sin((x+y)*0.43-n*0.83)+0.19*s.cover;
        const shine=wave(sin((x-y)*0.23+PI*n/6),0.19);
        return light(ramp(0x754012,0xde9e22,0xfffba5,t),45*shine-37*(1-s.cover));
    };
}

// Low-frequency folds follow the green values of the source, including
// the build-up of the cloud. Keep the last eight poses on one loop.
function poison(src,n,grid){
    const angle=n*PI/4;
    return (i,j)=>{
        const s=grid(i,j);
        if(!s)return -1;
        const x=(i+0.5)/8-src.left,y=(j+0.5)/8-src.above;
        const u=(x-y)*0.71,v=(x+y)*0.71;
        const drift=noise(0.19*u+0.31*sin(angle),0.18*v+0.38*cos(angle))-0.5;
        const wisp=noise(0.65*u+drift,0.47*v-0.64*drift)-0.5;
        if(s.cover<0.43+0.25*wisp+0.23*drift)return -1;
        const roll=sin(0.89*v+3.6*drift+angle+cos(0.62*u-angle));
        const t=0.14+0.58*s.t+0.38*drift+0.17*wisp+0.082*roll+0.075*wave(roll-0.84,0.13);
        return light(ramp(0x202e13,0x647635,0xd5db78,t),-22*(1-s.cover));
    };
}

// All three blast sequences have their own hit timing, silhouette and
// cooling curve. Follow their heat values as each lobe breaks up.
function blast(src,id,n,grid){
    const powder=id===1;
    const scale=id===5?1.73:1;
    return (i,j)=>{
        const s=grid(i,j);
        if(!s)return -1;
        const x=scale*((i+0.5)/8-src.left),y=scale*((j+0.5)/8-src.above);
        const r=hypot(x,y),radial=1+0.064*n;
        const a=x/radial,b=y/radial;
        const plume=noise(0.18*a+n*0.12,0.17*b+n*0.2)-0.5;
        const seam=noise(0.42*a+plume,0.45*b-1.8*plume+0.34*n)-0.5;
        const grain=noise(x*1.28,y*1.28)-0.5;
        if(s.cover<0.35+0.26*seam+0.22*grain)return -1;
        const heat=s.t+0.25*plume+0.22*seam+0.064*grain+0.09*wave(seam-0.16,0.09)
            +0.105*wave(r,21)-0.18*(1-s.cover);
        const c=heat<0.56?ramp(0x380e14,0xbc1b0c,0xff7013,heat/0.56):
            ramp(0xff7013,0xffda44,0xffffec,(heat-0.56)/0.44);
        return mix(c,s.color,powder?0.28:0.17);
    };
}

function vortex(src,n,grid){
    const phase=n*PI/8;
    return (i,j)=>{
        const s=grid(i,j);
        if(!s||s.cover<0.36)return -1;
        const x=((i+0.5)/8-src.left)/23,y=((j+0.5)/8-src.above)/18;
        const r=hypot(x,y),a=atan2(y,x);
        const current=sin(26*r-4*a+phase*2+0.46*sin(3*a+phase)+0.35*sin(11*a-12*r));
        const foam=wave(current-0.94,0.125);
        const t=0.046+0.69*s.t+clamp(r*2.8)*(0.075*current+0.19*foam)+0.13*wave(r-0.6,0.16);
        const c=ramp(0x060417,0x18289e,0x80bbff,t);
        return mix(0x02020a,mix(c,s.color,0.17),clamp(r*4.8));
    };
}

function lightning(s,x,y,n,wide){
    const flux=noise(0.64*x+n,0.65*y)-0.5;
    if(s.cover<(wide?0.23:0.18)-0.14*flux)return -1;
    const t=clamp(0.42*s.cover+s.t*0.68+flux*0.23);
    const c=ramp(0x504ab9,0x9fafff,0xf2fbff,t);
    return mix(c,0xffffff,clamp((t-0.63)*4));
}

// Use a denser pin of light at each source spark, with a long fading
// tail on the diagonal sleep particles. No isolated opaque square dots.
function glint(s,id,n,x,y,sprite){
    const soft=sprite&&id===12;
    const dust=!sprite&&id===902;
    const d=s.cover+(soft?0.62:0.33)*s.halo;
    if(d<(dust?0.134:0.16))return -1;
    const c=dust?mix(0x5451d0,0xb9c5ff,0.59*d):s.color;
    const flash=0.83+0.16*sin(x*0.7+y*0.31+n*PI/4);
    const pin=clamp((d-0.56)*1.4)*flash;
    return mix(light(c,-31*clamp(0.79-d)),0xfffffb,pin*(dust?0.92:0.73));
}

// Read the individual spark centers from the orbit. Keep a sharp core
// on the four-point stars, including the frames where they fly apart.
function stars({w,h,pixels},id,n){
    const seen=new Uint8Array(w*h),stars=[];
    const color=id===7?0x746aff:id===13?0x50e846:0xe477eb;
    for(let k=0;k<pixels.length;k++){
        if(seen[k]||pixels[k]>=240)continue;
        let x=0,y=0,count=0;
        const todo=[k];
        seen[k]=1;
        while(todo.length){
            const p=todo.pop(),a=p%w,b=floor(p/w);
            x+=a+0.5;y+=b+0.5;count++;
            for(const q of [p-w,p+w,a>0?p-1:-1,a<w-1?p+1:-1]){
                if(!seen[q]&&pixels[q]<240){seen[q]=1;todo.push(q)}
            }
        }
        stars.push([x/count,y/count,max(1.04,0.82*Math.sqrt(count))]);
    }
    return (i,j,index)=>{
        const x=(i+0.5)/8,y=(j+0.5)/8;
        for(const [cx,cy,r] of stars){
            const dx=abs(x-cx)/r,dy=abs(y-cy)/r;
            if(max(dx,dy)>1.16)continue;
            const d=hypot(dx,dy),beam=wave(min(dx,dy),0.116);
            if(d>0.55+0.59*beam)continue;
            const t=wave(d,0.42)+beam*0.67+0.16*wave(d-0.45,0.063);
            return mix(color,0xfffffb,t);
        }
        if(index===254&&n>=6){
            // A hairline within the moving transform ring. Keep both
            // sides open to show the ground and figures through it.
            const a=2*x/w-1,b=2*y/h-1;
            const r=hypot(a,b);
            if(abs((1-r)*w*0.5-min(3.5,w*0.03))<0.24)
                return mix(0x727fcb,0xd6f5ff,0.58+0.42*cos(5*atan2(b,a)-0.72*n));
        }
        return -1;
    };
}

function particle(src,id,n,grid){
    return (i,j)=>{
        const s=grid(i,j);
        if(!s)return -1;
        const x=(i+0.5)/8-src.left,y=(j+0.5)/8-src.above;
        if(id===17)return lightning(s,x,y,n,true);
        if(id===3||id===9||id===14){
            if(s.cover<0.32)return -1;
            const fog=noise(0.41*x,0.44*y-0.19*n)-0.5;
            return light(s.color,29*fog+9*sin(0.62*y+fog*4)-18*(1-s.cover));
        }
        if(id===12||id===16)return glint(s,id,n,x,y,true);
        if(s.cover<0.29)return -1;
        if(id===15){
            const c=light(s.color,36*s.cover-24+25*sin(0.84*(x-y)+n));
            return mix(c,0xfff8b2,clamp(s.t-0.45));
        }
        if(id===18&&s.slot>=224&&s.cover>0.7)return {slot:s.slot,color:s.color};
        if(id===24)return light(s.color,37*s.cover-28);
        return light(s.color,31*wave(sin((x-y)*0.94+n),0.23)-45*(1-s.cover));
    };
}

// The sixteen flight poses start at north. Project the shaft on that
// axis so the edge runs continuously between the fletching and head.
// The short inventory poses and the three-bolt volley use their masks.
function shaft(src,id,n,grid){
    const angle=(n-8)*PI/8,dx=sin(angle),dy=-cos(angle);
    const short=id===417||id===723;
    const length=short?7.7:16.4;
    const head=short?2.46:4.1,tail=short?2.62:4.95;
    const enamel=({417:0x65a944,554:0x82c9ef,556:0xd25c1f,558:0x559832,560:0xc6429f})[id];
    return (i,j)=>{
        const x=(i+0.5)/8-src.w/2,y=(j+0.5)/8-src.h/2;
        const u=x*dx+y*dy+length/2,v=x*dy-y*dx;
        if(u<0.12||u>length)return -1;
        const tip=(length-u)/head;
        const shaftWidth=short?0.82:0.91;
        const fin=clamp(u/tail),quill=fin<1?(short?1.62:2.07)*(1-fin**2.7):0;
        const barb=tip<1?(short?1.6:2.08)*tip:0;
        const width=tip>=1?max(quill,shaftWidth):max(barb,min(shaftWidth,tip*2.9));
        const edge=width-abs(v);
        if(edge<0)return -1;
        const s=grid(i,j);
        const rim=clamp((0.38-edge)*3.6);
        const t=0.61+v/width*0.45;
        if(s&&s.slot>=224&&abs(v)<0.34&&(tip>=1||id===568))return {slot:s.slot,color:s.color};
        let c;
        if(tip<1){
            const metal=ramp(0x39404e,0x768898,0xf0f1ee,t);
            c=light(metal,63*wave(v,0.16)-27*wave(tip-0.87,0.083));
        }else if(fin<1&&abs(v)>0.46){
            c=light(ramp(0x131745,0x343fb1,0x9bc9ff,t),23*cos(6*u+4*abs(v)));
        }else{
            c=id===568?mix(0xc195d5,0x65115e,u/length):ramp(0x553418,0xd9a440,0xffdf80,t);
            if(enamel)c=light(enamel,74*(t-0.62));
            if(abs(u-tail)<0.3||abs(u-length+head+0.21)<0.25)c=0xe4d3a8;
        }
        return mix(c,0x100d14,rim);
    };
}

// Casting hands (859). Fit a luminous strand through the original sparks,
// preserving the breaks between them as the hands spread apart. The four
// casting directions are separate poses, not consecutive animation frames.
function casting(src,n,grid){
    const vertical=n===2 || n===4;
    const size=vertical?src.h:src.w;
    const centers=new Float32Array(size),weights=new Float32Array(size);
    for(let y=0;y<src.h;y++)for(let x=0;x<src.w;x++){
        const value=src.pixels[y*src.w+x];
        if(value===255)continue;
        const k=vertical?y:x;
        const w=value===15?5:1+0.42*clamp((77-value)/4);
        centers[k]+=w*((vertical?x:y)+0.5);
        weights[k]+=w;
    }
    return (i,j)=>{
        const s=grid(i,j);
        if(!s || s.cover<0.28)return -1;
        const u=((vertical?j:i)+0.5)/8,v=((vertical?i:j)+0.5)/8;
        let total=0,mid=0;
        for(let x=max(0,floor(u)-2);x<=min(size-1,floor(u)+2);x++){
            const w=wave(x+0.5-u,1.04);
            total+=w*weights[x];
            mid+=w*centers[x];
        }
        const a=v-mid/max(total,0.001);
        const curve=a+0.34*sin(1.3*u+n)+0.12*cos(3.25*u);
        const near=clamp((s.cover-0.28)*1.56);
        const strand=wave(curve,0.19)+0.58*wave(a-0.4*sin(1.41*u),0.38);
        // Only a detached mote gets a pinpoint. A regular lattice of
        // highlights across a solid glow would expose the old pixel grid.
        const spark=wave(u-floor(u)-0.5,0.20)*wave(v-floor(v)-0.5,0.19)
            *clamp((0.75-s.halo)*2.6);
        const core=clamp(0.24*s.t+0.68*strand+0.72*spark);
        const glow=ramp(0x383799,0x7187ff,0xc5e5ff,near*(0.48+0.44*s.t));
        return mix(mix(s.color,glow,0.73),0xf4fbff,near*core);
    };
}

function projectile(src,id,n,grid){
    if(id===859)return casting(src,n,grid);
    const arrow=arrows.includes(id),lightningBolt=id===807||id===731;
    if(arrow&&id!==948&&n>=8&&n<24)return shaft(src,id,n,grid);
    return (i,j)=>{
        const s=grid(i,j);
        if(!s)return -1;
        const x=(i+0.5)/8-src.left,y=(j+0.5)/8-src.above;
        if(lightningBolt)return lightning(s,x,y,n,false);
        if(id===339||id===398||id===443||id===902)return glint(s,id,n,x,y,false);
        if(s.cover<(arrow?0.37:0.28))return -1;
        if(id===566)return mix(0xcf57d2,0xfff0e3,clamp(s.cover*1.23-0.2));
        if(id===179){
            const pulse=clamp(s.t*2-0.34);
            return mix(light(s.color,4*sin(x*0.53+y*0.39)),0xfffee7,pulse*pulse*0.56);
        }
        const d=1-s.cover;
        if(s.slot>=224&&(s.slot<240||liveAmmo.has(id))&&s.cover>0.58)
            return {slot:s.slot,color:s.color};
        if(arrow||id===287){
            const shine=wave(s.t-0.57,0.15);
            return light(s.color,32*shine-33*d);
        }
        if(id===856||id===676||id===280){
            const t=0.13+s.t*0.82-0.23*d+0.08*cos(3.47*x+2.13*y);
            return ramp(0xbd1215,0xff5b09,0xfffbae,t);
        }
        return mix(light(s.color,-47*d),0xe2f7ff,0.34*clamp(1.38*s.t-0.44));
    };
}

export function magicBrush(src,id,n,palette,sprite){
    if(!sprite&&id===168)return gateBeam(src,n,palette);
    // In the sprite archive, 240–254 may be translucency commands.
    // The logical RLE painter keeps those transforms before the HD pass.
    let visible=sprite?c=>c<240:()=>true;
    let tone=(c,r,g,b)=>(r+2*g+b)/1020;
    if(sprite){
        if(id===7||id===13||id===21)return stars(src,id,n);
        if([1,4,5].includes(id))tone=(c,r,g,b)=>(r*0.37+g*0.59+b*0.12)/255;
        if(id===8)tone=(c,r,g,b)=>0.84*b/255;
    }else{
        if(gates.includes(id))tone=c=>clamp(((id===777?83:25)-c)/7);
        if(id===768){visible=c=>c<240||c===251;tone=c=>c===7?0.84:0.21}
        if(id===566)visible=c=>c===254;
        if(id===900)tone=c=>clamp((172-c)/6);
    }
    if(sprite?id===17:id===731||id===807)tone=c=>c===15||c===1?1:0.08;
    const grid=sampleGrid(src,palette,tone,visible);
    if(sprite){
        if([1,4,5].includes(id))return blast(src,id,n,grid);
        if(id===8)return vortex(src,n,grid);
        return particle(src,id,n,grid);
    }
    if(gates.includes(id))return portal(src,id,n,grid);
    if(id===768)return barrier(src,n,grid);
    if(id===900)return poison(src,n,grid);
    return projectile(src,id,n,grid);
}
