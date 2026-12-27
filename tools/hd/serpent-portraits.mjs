// SPDX-License-Identifier: GPL-2.0-or-later
// The Serpents use the entire conversation layer. Their background is
// a live palette operation on the scene, not an opaque portrait matte.
import {light,mix} from './portraits.mjs';
import {bell,clamp,noise} from './husbandry.mjs';
import {relief} from './relief.mjs';
import {render} from './pack-io.mjs';

const {abs,cos,hypot,round,sin,atan2,PI}=Math;
const seam=(t,w=.22)=>44*bell((t+.31)/w)-52*bell(t/w);
const repeat=(t,period)=>t-period*round(t/period);

// Relief of interlocking scales along a curved surface. Alternate the
// ridges and let the lip catch more light than the back of each scale.
function scales(u,v,span) {
    const row=round(v/span);
    const dx=repeat(u+row*span*.64,span*1.28)/span;
    const dy=v-span*row;
    const lip=dy+span*(.52*dx*dx-.19);
    return .71*seam(lip,.14*span)+7*cos(4.2*dx)-3*dy;
}

function garnet(x,y,base) {
    const u=(x-.21*y)/4.42,v=(y+.13*x)/4.17;
    const r=hypot(u,v);
    if(r>=1.65)return base;
    const halo=bell((r-1.11)/.33);
    const socket=mix(base,0x1c0807,.86*halo);
    const edge=seam(r-1.31,.108);
    if(r>1.05)return light(socket,edge);
    const a=atan2(v,u);
    const facet=cos(round(a*5/PI)*PI/5+1.1);
    const ruby=mix(0x51000e,0xff2529,clamp(.86-.55*r+.51*v+.21*facet));
    let red=light(ruby,36*bell((r-.71)/.09)+23*facet*bell((r-.82)/.22));
    red=mix(red,0x170311,clamp((.2-abs(u)+.055*v)*15)*clamp((.83-r)*6));
    const spark=bell(hypot(u+.29,v+.42)/.21)+.82*bell(hypot(u+.05,v+.59)/.093);
    return mix(red,0xfff8ee,clamp(spark*1.35));
}

function earth(x,y,s) {
    const a=abs(x-163.55),v=y-46;
    const shade=clamp(s.lum/92);
    let base=mix(s.color,0x583215,.07);
    let detail=.68*s.slope+.19*(s.lum-84);
    // Brow ridges, nostrils and the rows of narrow ivory teeth.
    if(y<73&&a<35) {
        const arch=v+3.15+.81*(a-23)-.033*(a-23)**2;
        detail+=.82*seam(arch,.42)*bell((a-23)/10);
        if(y<61) {
            const ridge=sin(.47*a+.8*cos(.51*y));
            detail+=shade*(9*ridge+scales(a+.32*v,v-.08*a,3.34)*.32);
            const nostril=hypot((a-13.8+.37*(y-54))/1.84,(y-54)/1.19);
            detail-=78*bell(nostril);
            detail+=seam(nostril-1.44,.25);
        } else if(a>8) {
            detail+=15*bell(repeat(a+.21*v,4.48)/.51);
        }
    } else if(y>73&&a<26.6+3.5*sin(.032*y)) {
        const belly=repeat(y-96.3-.005*a*a,15.25);
        detail+=.4*seam(belly-5.93,.59)+9*cos(.48*belly)+4*sin(1.9*a);
    } else {
        const u=a-6.22*sin(.036*y)+1.1*sin(.16*y);
        const t=y+.009*(a-50)**2-.27*a;
        detail+=scales(u,t,3.9)*(.38+.62*shade)+8*sin(.118*u-.09*y);
    }
    detail+=shade*(10*noise(x*.64,y*.59)-5);
    return garnet(a-23.25,v,light(base,detail-21*s.edge));
}

function orderAndChaos(id,x,y,s) {
    // The two profiles face inward. Their palette ramps, eye positions
    // and small star highlights differ even where the anatomy matches.
    const order=id===294;
    const u=order?367-x:x;
    const a=u-144,v=y-63.5;
    const l=(order?s.color&255:s.color>>16)/255;
    const low=order?0x090c31:0x310711,mid=order?0x233ed1:0xc21022;
    const high=order?0xaaccff:0xff9f72;
    const color=mix(mix(low,mid,clamp(1.94*l-.16)),high,clamp(1.95*l-.99));
    const side=clamp((abs(a)-16)/14);
    const span=3.39+.67*sin(.044*v);
    const across=a+.1*v-16*sin(.019*v);
    const down=v+.007*across*across+.11*across;
    const breast=seam(repeat(down,9.62)-2.33,.36)*.47;
    let detail=(side*scales(across+.22*v,down,span)+(1-side)*breast)*(.25+.75*clamp(l*1.5));
    if(v<17)detail*=.45;
    const fire=light(color,.62*s.slope+detail-14*s.edge+8*l);
    const eye=hypot((a-.12*v)*.86,v);
    const slit=bell(a/.43)*bell(v/1.84);
    let c=mix(s.color,fire,.69);
    if(eye<4.1) {
        c=light(c,94*bell((eye-1.52)/.45)-89*slit+seam(eye-2.42,.37));
        c=mix(c,0xfffbde,clamp(1.4*bell(hypot(a+.55,v+.42)/.58)));
    }
    const glint=(cx,cy)=>bell(hypot((x-cx)*.45,y-cy)/.36)+bell(hypot(x-cx,(y-cy)*.44)/.35);
    const shine=order?glint(211.5,55.5)+glint(271.5,82.5)+glint(204.5,146.5):
        glint(155.5,55.5)+glint(161.5,71.5);
    return mix(c,0xfffafa,clamp(shine));
}

// The spectral version contains only five translucency operations and
// transparent space. Round corners between like neighbours, keeping
// every source pixel's centre and never inventing a new transform.
function spectral({w,h,pixels}) {
    const width=w*8,height=h*8,indexed=Buffer.alloc(width*height);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++) {
        const p=y*w+x,c=pixels[p];
        for(let j=0;j<8;j++)for(let i=0;i<8;i++) {
            let slot=c;
            if(abs(i-3.5)+abs(j-3.5)>4.5) {
                const dx=i<4?-1:1,dy=j<4?-w:w;
                const a=x+dx<0||x+dx>=w?c:pixels[p+dx];
                if(a!==c&&a===pixels[p+dy]&&a!==pixels[p-dy]&&a!==pixels[p-dx])slot=a;
            }
            indexed[(y*8+j)*width+x*8+i]=slot;
        }
    }
    return {width,height,indexed};
}

export function serpentPortraitFrame(src,palette,fallback) {
    const {id,n,w,h,pixels}=src;
    if(n!==0||w!==320||h!==200||![293,294,295,300].includes(id))return null;
    if(id===300)return spectral(src);
    const model=relief({w,h,pixels:pixels.map(c=>c>=224?255:c)},palette);
    const veil={slot:253,color:palette.readUIntBE(3*253,3)};
    return render(src,(i,j,c)=>{
        if(c===253)return veil;
        if(c===255)return -1;
        if(c>=224)return {slot:c,color:palette.readUIntBE(3*c,3)};
        const s=model(i,j);
        if(!s)return palette.readUIntBE(3*c,3);
        const x=(i+.5)/8,y=(j+.5)/8;
        return id===295?earth(x,y,s):orderAndChaos(id,x,y,s);
    },1,2,false,fallback,true);
}
