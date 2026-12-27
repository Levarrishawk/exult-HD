// SPDX-License-Identifier: GPL-2.0-or-later
// The Black Gate chamber and the three generators. Work in logical
// pixels throughout. Exult still draws and sorts every piece separately.
import {light,mix,rgb} from './portraits.mjs';
import {noise,clamp,grain} from './husbandry.mjs';
import {wallBrush} from './masonry.mjs';

const {abs,exp,floor,min,max,hypot,sin,cos,sqrt,atan2,PI}=Math;
const bell=(d,r)=>exp(-(d*d)/(r*r));
const ramp=(a,b,c,t)=>t<0.5?mix(a,b,t*2):mix(b,c,t*2-1);
const fleck=(x,y)=>(noise(x*1.9,y*1.9)-0.5)*18+(noise(x*0.49,y*0.49)-0.5)*20
    +(grain(floor(x*4),floor(y*4))-0.5)*12;
const sample=draw=>(i,j)=>draw((i+0.5)/8,(j+0.5)/8);
const cycle=palette=>Array.from({length:255},(_,slot)=>({
    slot,color:rgb(palette[3*slot],palette[3*slot+1],palette[3*slot+2])
}));
export const isGenerator=id=>id>=234&&id<=245;
const walls=new Map([[869,253],[871,348],[365,308],[366,273],[879,425]]);
export function guardianSurface(id,n){
    if(isGenerator(id))return n===0||n===7?'solid':'lit';
    if(id===305||id===412)return 'solid';
    if(id===198&&n===4)return 'clear';
    if(id===869&&n>=14&&n<=17)return 'solid';
    if(walls.has(id)&&n===(id===879?4:0))return 'solid';
}

// Only the source mask and the original frame registration are local.
// Use the same coordinates on both sides of each cut for every other
// operation, from lighting the rim to tracing a lightning fork.
function mosaic(frame,parts){
    const pieces=parts.map(([id,n,x,y])=>({id,n,x,y,...frame(id,n)}));
    const w=max(...pieces.map(p=>p.x+p.w)),h=max(...pieces.map(p=>p.y+p.h));
    const pixels=new Uint8Array(w*h).fill(255);
    for(const p of pieces)for(let j=0;j<p.h;j++)for(let i=0;i<p.w;i++){
        const ink=p.pixels[j*p.w+i];
        if(ink!==255)pixels[(p.y+j)*w+p.x+i]=ink;
    }
    return {w,h,pixels,pieces};
}
const quadrants=(base,n)=>[0,1,2,3].map(i=>[base+i,n,64*(i%2),64*(i>>1)]);
function split(paint,sheet,draw,keepMask=false){
    for(const p of sheet.pieces)paint(p.id,p.n,()=>(i,j,index)=>{
        if(keepMask&&index===255)return -1;
        return draw(p.x*8+i,p.y*8+j);
    },1,2);
}
export function paintGuardian(paint,frame,palette){
    const live=cycle(palette);
    for(const base of [234,238,242]){
        const original=mosaic(frame,quadrants(base,0));
        for(let n=0;n<8;n++){
            const sheet=n===0?original:mosaic(frame,quadrants(base,n));
            const brush=generator(sheet,original,base,n,palette,live);
            split(paint,sheet,brush);
        }
    }
    const slab=mosaic(frame,Array.from({length:9},(_,n)=>[412,n,40*(n%3),40*floor(n/3)]));
    split(paint,slab,dais(slab),true);
    paint(305,0,()=>sample(blackGate),1,2);
    for(const [id,model] of walls){
        const n=id===879?4:0;
        paint(id,n,(source,f,seed)=>wallBrush(source,model,0,seed,noise),1,2);
    }
    // The upper pair sits one storey up and twenty pixels to the left.
    const arch=mosaic(frame,[[869,14,20,20],[869,15,50,20],[869,16,0,0],[869,17,32,0]]);
    const draw=windowLight(arch,palette);
    for(const p of arch.pieces)paint(p.id,p.n,(src,n,seed)=>{
        const stone=wallBrush(src,253,0,seed,noise);
        return (i,j,c)=>c===255?-1:draw(p.x*8+i,p.y*8+j,c,stone(i,j));
    },1,2);
    paint(198,4,()=>lightCast(),1,2);
}

// A separable, tabulated reconstruction filter. The wider pass supplies
// glow and broad reflections, the narrow pass preserves individual sparks.
const weights=Array.from({length:8},(_,f)=>{
    const a=Array.from({length:4},(_,k)=>bell(k-1+(3.5-f)/8,0.82));
    const sum=a.reduce((s,x)=>s+x,0);
    return a.map(v=>v/sum);
});
function filter(src,w,h){
    const stride=w*8;
    const field=new Float32Array(stride*h);
    for(let x=0;x<stride;x++){
        const a=weights[x%8],u=x>>3;
        const p=max(0,u-1),q=min(w-1,u+1),r=min(w-1,u+2);
        for(let y=0;y<h;y++){
            const t=w*y;
            field[y*stride+x]=src[t+p]*a[0]+src[t+u]*a[1]+src[t+q]*a[2]+src[t+r]*a[3];
        }
    }
    return (x,y)=>{
        const a=weights[y%8],v=y>>3,idx=v*stride+x;
        return field[v===0?idx:idx-stride]*a[0]+field[idx]*a[1]
            +field[v+1>=h?idx:idx+stride]*a[2]+field[min(h-1,v+2)*stride+x]*a[3];
    };
}
function blur(src,w,h,r){
    const rows=new Float32Array(w*h),out=new Float32Array(w*h);
    const kernel=Array.from({length:r*2+1},(_,i)=>bell(i-r,r*0.63));
    const total=kernel.reduce((s,x)=>s+x,0);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        let value=0;
        for(let k=-r;k<=r;k++)value+=src[j*w+min(w-1,max(0,i+k))]*kernel[k+r];
        rows[j*w+i]=value/total;
    }
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        let value=0;
        for(let k=-r;k<=r;k++)value+=rows[min(h-1,max(0,j+k))*w+i]*kernel[k+r];
        out[j*w+i]=value/total;
    }
    return out;
}

// The portals are cuts into the rock, centred on the original blue
// pixels. Preserve the number and phase of the bright points inside.
function opening(base,x,y){
    if(base===234)return 11.62-hypot(x-58.5,y-100);
    if(base===238)return min(y-89.2,104-y,(x-y+56.5)*0.7071,(y-x-34.5)*0.7071);
    return min(112-y,(x+y*0.415-86.9)*0.924,(49.15+1.42*(y-90)-x)*0.576);
}
function aperture(base,x,y,d){
    const a=base===234?x-58.5:base===238?x-50:x-56;
    const b=y-(base===234?100:base===238?96.5:104);
    const mist=noise(a*0.53,b*0.56);
    const haze=bell(b*0.74-2.2*sin(a*0.33),2.1);
    const night=mix(0x020219,0x131985,0.16+0.31*mist*haze+0.13*cos(a*0.23));
    const pin=grain(floor(x*2),floor(y*2));
    const star=pin>0.965?65*bell((x*2%1)-0.5,0.28)*bell((y*2%1)-0.5,0.28):0;
    return light(mix(night,0x232b9e,0.51*bell(d,1.76)),star);
}

function generator(sheet,original,base,n,palette,live){
    const {pixels,w,h}=sheet;
    const field=fn=>Float32Array.from(pixels,fn);
    const layer=fn=>filter(field(fn),w,h);
    const active=n<=(base===238?4:5);
    const dark=p=>p>=118&&p<=133;
    const blue=p=>p>=73&&p<88;
    const luma=p=>p===255?0:palette[3*p+1];
    const gray=field((p,k)=>p>=224&&p!==255?luma(original.pixels[k]):luma(p));
    const shade=filter(gray,w,h);
    const smooth=filter(blur(gray,w,h,2),w,h);
    const coverage=layer(p=>p!==255);
    const portal=layer(p=>blue(p)||(p>=224&&p<255));
    const heat=field((p,k)=>{
        if(!dark(p)||p>=129||p===original.pixels[k])return 0;
        return clamp((luma(p)-max(56,luma(original.pixels[k]))+6)/166);
    });
    const pulse=filter(heat,w,h),flare=filter(blur(heat,w,h,5),w,h);
    const rock=layer((p,k)=>{
        const x=k%w,y=floor(k/w);
        if(base===238)return p>=134&&p<=147;
        if(base===242)return (p>=148&&p<=162)||(p>=118&&p<=128&&p===original.pixels[k]);
        // The pale broken bed of the Sphere is also grayscale.
        return p>=118&&p<=129&&hypot(x-62,y-60)>48&&original.pixels[k]===p;
    });
    const glints=field(p=>p>=224&&p!==255||blue(p)&&p<84?1:0);
    const glimmer=filter(blur(glints,w,h,2),w,h);
    const sparks=[];
    pixels.forEach((v,k)=>{
        if(v>=224&&v!==255)sparks.push({x:k%w+0.5,y:floor(k/w)+0.5,slot:v});
    });
    return (i,j)=>{
        const x=(i+0.5)/8,y=(j+0.5)/8;
        const a=coverage(i,j);
        if(a<0.44)return -1;
        const p=pixels[(j>>3)*w+(i>>3)];
        const b=shade(i,j)/a,local=smooth(i,j),detail=b-local;
        const stone=rock(i,j),shine=pulse(i,j),halo=flare(i,j);
        const d=opening(base,x,y);
        const cloud=noise(x/9,y/8),scratch=noise(1.7*x+0.24*y,0.44*y);
        const texture=fleck(x,y);
        const cut=(noise(x*0.61,y*0.49)-0.5)*1.9;
        const raw=clamp((b+9*cloud-4+detail*0.41)/255);
        let col=rgb(253*raw,252*raw,255*raw);
        if(stone>0.036){
            // Three different surroundings — limestone, excavated soil
            // and warm boulders set into the Tetrahedron's grey floor.
            const weather=texture+12*(scratch-0.5)+25*(cloud-0.5);
            const t=clamp((b+0.65*detail+weather)/216);
            let face=base===238?ramp(0x251204,0x875019,0xd5985e,t*1.34):
                base===242?ramp(0x231e22,0x806f67,0xddd1c2,t):
                ramp(0x141216,0x686569,0xe7e3dc,t);
            const seam=abs(sin(0.29*x+0.46*y+3.7*cloud+0.21*cut));
            face=light(face,clamp(0.4+0.04*detail)*(18*bell(seam-0.23,0.12)-30*bell(seam,0.12)));
            col=mix(col,face,clamp(stone*1.49));
        }
        if(stone<0.99){
            const focus=base===234?hypot(x-61.4,y-60.3):0;
            const brush=0.27*texture+4*(scratch-0.5);
            let face=col;
            if(base===234){
                const radius=focus/60;
                const reflect=bell(hypot((x-77)/21,(y-36)/17),1);
                const rim=bell(radius-0.944,0.018);
                const level=0.51*b+0.49*local+0.33*detail;
                face=light(rgb(level*0.94,level*0.96,level+4),
                    brush+21*reflect+rim*(5+12*clamp((x-y)/33))-6*radius);
            }else if(base===238){
                // The three faces meet at the original 80,80 corner.
                const bevel=min(abs(x-79.9)+max(0,y-80),
                    abs(y-79.9)+max(0,x-80),abs(x-y)+max(0,80-max(x,y)));
                const plane=x<80&&y<80?0.32*(78-y):x>y?0.41*(x-90):-5;
                face=light(rgb(b*0.95,b,b+4),0.41*plane+brush+4*(cloud-0.5)
                    +36*bell(bevel,0.28)-12*bell(bevel-0.73,0.38));
            }else{
                const ridge=(y-44.8-(x-28)*0.72)*0.811;
                const chip=0.22*cut;
                const line=abs(ridge+chip);
                face=light(rgb(0.97*b,b,1.03*b+3),brush+4*(cloud-0.5)
                    +41*bell(line,0.28)-13*bell(ridge-0.55,0.39)+7*bell(ridge+6,9));
            }
            if(!active){
                // Pitted, dark fracture faces in the spent shell.
                const edge=detail+1.8*cut;
                face=light(rgb(0.82*b,0.86*b,b+3),clamp(b/32)*(texture*0.47+edge*0.83));
            }
            col=mix(col,face,clamp(1-stone*1.04));
        }
        const hole=portal(i,j);
        if(active&&d>-1.25&&hole>0.02){
            const density=clamp(1.45*hole+0.12);
            const sky=aperture(base,x,y,d);
            const border=d<0.56?mix(0x010109,0x555077,0.6*bell(d-0.12,0.27)):sky;
            col=mix(col,border,density*clamp((d+0.73)*1.62));
        }
        if(hole>0.69&&d>0.5&&blue(p)&&p<83)col=light(col,(83-p)*8);
        if(sparks.length&&(glimmer(i,j)>0.002||p>=224&&p!==255)){
            let power=0,rays=0;
            for(const star of sparks){
                const u=abs(x-star.x),v=abs(y-star.y),r=u*u+v*v;
                if(r<0.192)return live[star.slot];
                if(r>8)continue;
                power+=exp(-1.38*r);
                rays+=bell(min(u,v),0.114)*exp(-0.44*r);
            }
            col=mix(col,0x3638ed,0.28*glimmer(i,j));
            col=mix(col,0xc9e9ff,clamp(power*0.59+rays*0.72));
        }
        if(shine>0.004||halo>0.01){
            // The break follows the energy pattern of this frame, not a
            // generated crack network. Its surface can show through the
            // cool halo until the white flash fully covers it.
            const jag=0.065*cut;
            const spark=clamp((shine+jag-0.36)*1.9);
            const glow=clamp(halo*1.22);
            const intensity=clamp((shine+0.12*halo-0.66)*2.53);
            col=mix(col,0x879fe7,glow*0.21);
            col=mix(col,0xc5d9ff,spark*0.55);
            // A dark source pixel silhouetted against the flash belongs
            // to the debris. Keep its local contrast and its cool rim.
            const shard=clamp(-detail/57)*glow;
            const white=light(0xfffef5,4*(cloud-0.64)+min(0,detail*0.32));
            col=light(mix(col,white,intensity),-54*shard+16*bell(detail-23,13)*glow);
        }
        return a<0.86?mix(0x131114,col,clamp((a-0.38)*2.08)):col;
    };
}

// Prism sockets follow the same perspective as the dais. The upper
// depression identifies the sphere, cube or tetrahedron even in shadow.
export function pedestal(n,palette){
    const live=cycle(palette);
    return sample((x,y)=>{
        const u=x-5.54,v=y-5.42;
        const along=(u+v)*Math.SQRT1_2,t=(u-v)*Math.SQRT1_2;
        const r=hypot(u,v),d=hypot(t,max(0,-along,along-7.0));
        if(d>5.48)return -1;
        const grain=fleck(x,y)*0.47;
        const stripe=along+1.16*(1-sqrt(max(0,1-t*t/30)));
        let c=light(0x62616b,grain+44*bell(t-2.9,0.79)-26*bell(t+3.9,1.08)-8*abs(stripe-6));
        if(stripe>5.4&&stripe<8.49){
            if(n<3&&stripe<6.93&&abs(t)<4.08)return live[224];
            c=light(n<3?0xb6eaff:0x13104f,31*bell(t-1.9,1.18)-27*bell(stripe-8.17,0.24));
        }
        if(abs(stripe-8.65)<0.54)c=stripe<8.75?0x222135:0x9697a8;
        if(r<5.14){
            c=light(0x777478,grain+3.7*(u-v)+31*bell(r-4.43,0.29)-24*bell(r-4.05,0.17));
            const s=n%3;
            const rim=s===0?2.44-r:s===1?2.06-max(abs(u),abs(v)):min(1.9-v,(v+3.5-1.76*abs(u))/2);
            if(rim>0)c=light(0x181723,clamp(0.35+0.21*(v-u))*39-13*bell(rim,0.37));
            if(abs(rim)<0.26)c=rim<0?0xb7b4b1:0x131423;
        }
        if(d>5.08)return 0x1a181d;
        return c;
    });
}

// Keep a moving centre, narrowing and dissolving with the original two
// transition sets. Positions along a beam are periodic over sixteen pixels.
export function gateBeam(src,n,palette){
    const live=cycle(palette),variant=n%8,phase=n>>3;
    const cover=filter(Float32Array.from(src.pixels,c=>c!==255),src.w,src.h);
    return (i,j)=>{
        const x=(i+0.5)/8,y=(j+0.5)/8;
        const a=variant===2?src.h-y:y;
        const u=variant?a:x;
        const v=variant?x-0.5*a-(variant===3?0.25:2.03):y-2;
        const t=abs(v);
        const f=cover(i,j);
        if(phase&&f<0.46)return -1;
        if(!phase&&t>2.01)return -1;
        if(variant===3&&y<3&&f<0.36)return -1;
        const wave=sin(PI*u/4.0);
        const d=abs(v-0.21*wave);
        const c=variant?7-floor(u/2):floor(u/2);
        const slot=224+((c+phase+8)%8);
        if(d<0.61+0.12*wave)return live[slot];
        if(phase>0&&f<0.73)return 0x5287cd;
        const beam=mix(0x205aac,0xbcebff,clamp(1.11-t/1.81));
        return light(beam,31*bell(t-1.45,0.17)+16*wave-33*bell(t-1.92,0.22));
    };
}

// A polished blackrock slab. The long diagonal is the same slope as
// the original, including the short return visible above the opening.
function blackGate(x,y){
    const u=x-max(y-7.32,0);
    if(u<0.08||x-y>39.69)return -1;
    const rough=fleck(x,y);
    const vein=sin(x*0.81+y*0.97+2.32*noise(x/3,y/5));
    const gloss=bell(x-0.51*y-11,6.2)+0.62*bell(x-0.41*y-33,3.27);
    const face=y<7.31&&x<39.86;
    const lip=min(y-7.48,u,39.8-u,36-y);
    if(!face&&u<39.8){
        if(lip<0.31)return 0x07060a;
        const bevel=0.38*bell(lip-0.86,0.28);
        const cast=0.27*bell(u-2.05,2.77)+0.12*bell(y-8,1.24);
        const fall=clamp(lip/7.3);
        let c=mix(0x14131c,0x030308,fall);
        c=mix(c,0x263475,cast*(0.4+gloss));
        c=mix(c,0x826b40,0.16*bell(36-y,1.2));
        return light(c,bevel*94+0.065*rough+1.52*gloss);
    }
    const d=face?min(x,y,39.89-x,7.34-y):min(x-39.8,x-y<39.8?39.8-x+y:0,u-39.8);
    const stria=bell(vein-0.9,0.054)*clamp(1.72*noise(x/7,y/6)-0.57);
    let c=light(face?0x272731:0x1c1a26,rough*0.29+16*stria+14*gloss+4*cos(0.71*y));
    if(face)c=mix(c,0x484166,0.49*bell(x-35,9));
    if(d<0.29)return 0x080811;
    return light(c,(face?65:37)*bell(d-0.68,0.19)-14*bell(d-1.25,0.39));
}

// Signed distance to each angular engraving, measured in Classic pixels.
// The original design repeats these motifs on either side of x = 60.5.
function engraving(...points){
    const edges=[];
    for(let k=0;k<points.length;k+=2){
        const a=points[k],b=points[k+1];
        const dx=points[(k+2)%points.length]-a,dy=points[(k+3)%points.length]-b;
        edges.push({a,b,dx,dy,inv:1/(dx*dx+dy*dy)});
    }
    return (x,y)=>{
        let inside=false,dist=Infinity;
        for(const {a,b,dx,dy,inv} of edges){
            const u=x-a,v=y-b;
            const t=clamp((u*dx+v*dy)*inv);
            dist=min(dist,(u-t*dx)**2+(v-t*dy)**2);
            if((v>0)!==(v>dy)&&u<dx*v/dy)inside=!inside;
        }
        return (inside?1:-1)*sqrt(dist);
    };
}
const fin=engraving(59,22.8,59,40,56.1,32.3,56,30.8,53.2,34.3);
const corner=engraving(37.1,67.15,55.2,67.15,39.2,71.5,39.2,75.4,43,73.8,37.1,79.9);
const foot=engraving(16.1,103.7,30.54,89.3,45.3,103.7,30.4,96.1,21.2,101.45,24.6,103.7);
const middle=engraving(44.3,77.6,55.6,87.1,60.7,87.1,60.7,89.45,54.7,89.45);
const brace=engraving(57.9,81.9,60.7,81.9,53.8,88.6,51.9,87.4);
function goldInlay(u,y){
    const x=60.5-u;
    const ring=1.02-abs(hypot(u,y-76.46)-27.92);
    const triangle=min((0.5*(y-7.81)-u)*0.8944,108.11-y);
    const outer=0.99-abs(triangle-0.99);
    let depth=max(ring,outer);
    if(y>=21&&y<46&&x>48)depth=max(depth,fin(x,y),2.41-hypot(x-52.38,y-40.52));
    if(y>64&&y<82&&x>35)depth=max(depth,corner(x,y));
    if(y>70&&y<103&&x>42)depth=max(depth,
        min(1.02-abs(x-49.89),y-71.42,83-y),min(x-49.12,1.04-abs(y-82.04)),
        min(1.23-u,y-82.1,101.6-y),2.32-hypot(x-45.48,y-89.32),middle(x,y),brace(x,y));
    if(y>88&&x>14&&x<47)depth=max(depth,foot(x,y),2.16-hypot(x-30.34,y-101.61));
    if(y>80&&y<87)depth=max(depth,min(3.42-abs(x-28.48)-(85.08-y),85.08-y));
    return depth;
}
function dais({pixels,w,h}){
    const field=fn=>filter(Float32Array.from(pixels,fn),w,h);
    const gray=field(c=>c>=125&&c<=132?127-c:0);
    const dark=field(c=>c>=128&&c<=132);
    return (i,j)=>{
        const x=(i+0.5)/8,y=(j+0.5)/8;
        const u=abs(x-60.5);
        const rough=fleck(x,y),lint=noise(x/9,y/7);
        const depth=max(0,x-120.12,y-120.12);
        const border=min(x-depth,y-depth,120.12-x+depth,120.12-y+depth);
        const g=gray(i,j),shadow=dark(i,j);
        const chip=0.23*noise(x*2.61,y*1.97)+0.15*noise(x,y);
        const joint=shadow+chip*0.5;
        let stone=light(0x646266,rough+21*(lint-0.5)+6*g
            -28*clamp(2.6*(joint-0.55))+17*bell(joint-0.44,0.105));
        if(depth>0)return light(0x393637,rough+8*g-12*depth+31*bell(depth-0.76,0.42));
        if(border<0.53)return 0x17151a;
        if(border<2.22)return light(stone,31*bell(border-0.89,0.35)-18*bell(border-1.46,0.33));
        const bevel=goldInlay(u,y);
        if(y>105&&abs(u-56)<2.35&&y<111){
            const r=hypot(u-56,y-108.49);
            if(r<1.37)return r<0.74?0xfafafa:0xb8b7be;
        }
        if(bevel<-0.77)return stone;
        if(bevel<0)return light(mix(stone,0x291d11,clamp(1.3+bevel*1.7)),rough*0.22);
        const reflect=0.49+0.22*sin(0.122*x+0.193*y)+0.17*cos(0.62*u-0.42*y)+0.18*lint;
        let brass=ramp(0xa75d10,0xe8ac26,0xffee91,reflect);
        brass=light(brass,rough*0.35+56*bell(bevel-0.58,0.19)-38*bell(bevel-0.08,0.16));
        const spec=bell(x-0.21*y-23,0.98)+bell(x-0.21*y-74,1.36);
        return mix(brass,0xfff9d2,0.56*spec);
    };
}

// Four upper-wall frames contain a single field of blue energy. Their
// flags and the separate light transform over the floor stay in Exult.
function windowLight(sheet,palette){
    const {w,h,pixels}=sheet;
    const values=Float32Array.from(pixels,p=>p>=73&&p<87?clamp((84-p)/10):0);
    const glow=filter(blur(values,w,h,2),w,h);
    const signal=filter(values,w,h);
    const aperture=filter(Float32Array.from(pixels,p=>p>=73&&p<87),w,h);
    return (i,j,p,rock)=>{
        const x=i/8,y=j/8;
        const c=rock===-1?rgb(palette[3*p],palette[3*p+1],palette[3*p+2]):rock;
        const f=aperture(i,j);
        if(f<0.06)return mix(c,0x393ec6,0.6*glow(i,j));
        const s=signal(i,j),detail=s-glow(i,j);
        const u=x-y+noise(x/3,y/3)*2.15;
        const wave=0.073*sin(u*1.61+sin(y*2.3))+0.04*cos(y*2.13-1.91*u);
        const t=clamp(s+0.81*detail+wave);
        const bolt=ramp(0x080c70,0x2625ef,0xcad9ff,t);
        return mix(c,light(bolt,36*bell(t-0.76,0.071)),clamp(1.67*f-0.36));
    };
}
function lightCast(){
    // On a "clear" 249 transform the blue channel controls the strength
    // of the reflection. Fade inside the original tapered footprint.
    return (i,j,index)=>{
        if(index!==249)return -1;
        const x=(i+0.5)/8,y=(j+0.5)/8;
        const side=clamp((min(x,61-x)-0.39*y)/5);
        const falloff=side*clamp((16-y)/14);
        const ray=x+0.83*y+0.43*sin(y*0.43);
        const a=floor(0.5+falloff*(110+18*cos(ray*0.73)+11*sin(ray*0.42)));
        return a?rgb(floor(a*0.18),floor(a*0.26),a):-1;
    };
}
