// SPDX-License-Identifier: GPL-2.0-or-later
// A cliff can be assembled from several map shapes and a layer of fixed
// summit panels. Project them into Classic pixels before sampling relief.
import {flex} from './pack-io.mjs';
import {brush} from './materials.mjs';
import {noise} from './terrain.mjs';
import {light,mix} from './portraits.mjs';
import {relief} from './relief.mjs';
import {iceRamp} from './serpent-terrain.mjs';

const {min,max,round,floor}=Math;
const slope=id=>id===168||id===236;
const summit=new Set([436,437,444,448,466,477]);
const margin=5;
const level=c=>c===15?0:c>=73&&c<=84?c-72:2;
const bin=(x,y)=>(y>>7)*256+(x>>7);
export function cliffLayout() {
    const bins=new Map(),placements=new Map();
    function place(src,x,y,z=0) {
        const {id,n,left,above}=src;
        if(z===0 ? !slope(id)&&id!==235&&id!==237&&!(id===197&&(n===3||n===4))
            : !(z===5&&summit.has(id)||z===4&&id===931&&n===1))return;
        const item={src,x:x*8+7-left-z*4,y:y*8+7-above-z*4};
        const key=bin(item.x,item.y);
        if(!bins.has(key))bins.set(key,[]);
        bins.get(key).push(item);
        if(!placements.has(src))placements.set(src,[]);
        placements.get(src).push(item);
    }
    function addSummits(read,frame) {
        for(let region=0;region<144;region++) {
            const file=read('U7IFIX'+region.toString(16).padStart(2,'0'));
            for(let i=0;i<256;i++) {
                if(!file.readUInt32LE(132+8*i))continue;
                const list=flex(file,i);
                for(let p=0;p<list.length;p+=4) {
                    const k=list.readUInt16LE(p+2),id=k&1023;
                    if(!summit.has(id)&&id!==931)continue;
                    const src=frame(id,k>>10&31);
                    if(src)place(src,region%12*256+(i&15)*16+(list[p]>>4),
                        floor(region/12)*256+(i>>4)*16+(list[p]&15),list[p+1]&15);
                }
            }
        }
    }
    // Each frame is stored only once. Average its actual neighbours,
    // counting an exposed edge as snow. Keep masks out of that average.
    function border(src) {
        const list=placements.get(src);
        if(!list)return;
        const {w,h,pixels}=src, W=w+margin*2,H=h+margin*2;
        const sum=new Int32Array(W*H),count=new Uint16Array(W*H);
        const contacts=new Map(),other=new Uint8Array(W*H);
        const cracks=new Uint16Array(W*H);
        for(const item of list) {
            other.fill(0);
            const key=bin(item.x,item.y);
            for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++) {
                const group=bins.get(key+j*256+i);
                if(!group)continue;
                for(const next of group) {
                    if(next===item)continue;
                    const dx=next.x-item.x+margin,dy=next.y-item.y+margin;
                    const {w:sw,h:sh,pixels:tile}=next.src;
                    if(dx>=W||dy>=H||dx+sw<=0||dy+sh<=0)continue;
                    // Detect summit quarters that consistently meet in
                    // this orientation. Check frequency in both directions.
                    if(summit.has(next.src.id)&&summit.has(src.id)&&
                        Math.abs(dx-margin)+Math.abs(dy-margin)===64) {
                        const key=[next.src.id,next.src.n,dx,dy].join();
                        if(!contacts.has(key))contacts.set(key,{
                            dx,dy,total:placements.get(next.src).length,n:0,
                            snow:next.src.id===436&&next.src.n===0
                        });
                        contacts.get(key).n++;
                    }
                    const right=min(sw,W-dx),bottom=min(sh,H-dy);
                    for(let y=max(0,-dy);y<bottom;y++)for(let x=max(0,-dx);x<right;x++) {
                        const c=tile[y*sw+x];
                        if(c!==255)other[(y+dy)*W+x+dx]=c;
                    }
                }
            }
            for(let k=0;k<other.length;k++)if(other[k]) {
                sum[k]+=level(other[k]);
                count[k]++;
            }
            // Only bridge single missing cells on abutting diagonal
            // slopes. Every use must have ice across the gap or over it.
            if(slope(src.id))for(let y=0;y<h;y++)for(let x=0;x<w;x++) {
                const p=y*w+x,k=(y+margin)*W+x+margin;
                if(pixels[p]!==255||other[k])continue;
                if(x>0&&pixels[p-1]!==255&&other[k+1]||
                    x<w-1&&pixels[p+1]!==255&&other[k-1]||
                    y>0&&pixels[p-w]!==255&&other[k+W]||
                    y<h-1&&pixels[p+w]!==255&&other[k-W])cracks[k]++;
            }
        }
        const samples=Buffer.alloc(W*H),join=new Uint8Array(w*h);
        const mask=Buffer.alloc(W*H,255);
        const uses=list.length;
        for(let k=0;k<samples.length;k++) {
            const x=k%W-margin,y=floor(k/W)-margin,p=y*w+x;
            const own=x>=0&&x<w&&y>=0&&y<h?pixels[p]:255;
            mask[k]=own;
            const outside=(sum[k]+2*(uses-count[k]))/uses;
            let tone=outside;
            if(own!==255) {
                const weight=count[k]/uses*.5;
                tone=level(own)*(1-weight)+weight*outside;
            } else if(cracks[k]&&count[k]+cracks[k]===uses) {
                join[p]=1;
                count[k]=uses;
            }
            samples[k]=round(tone*16);
        }
        const paired=[...contacts.values()].filter(c=>c.n>.92*max(uses,c.total));
        // The plain, repeated snow cap also adjoins several dark rims.
        const banks=[...contacts.values()].filter(c=>c.snow&&c.n>=.25*uses);
        return {w:W,h:H,pixels:samples,join,...borders(mask,count,uses,W,H,src.id,paired,banks)};
    }
    return {place,addSummits,border};
}

// A panel used against several different drawings cannot inherit all
// their contours. Mask only those uncertain joins. Single-neighbour
// seams use the actual neighbouring relief throughout.
function borders(samples,count,uses,w,h,id,paired,banks) {
    const outside=new Uint8Array(w*h), seam=new Uint8Array(w*h),bank=new Uint8Array(w*h);
    for(let k=0;k<w*h;k++) {
        if(samples[k]!==255)continue;
        const x=k%w,y=floor(k/w);
        const covers=p=>x>=p.dx&&x<p.dx+64&&y>=p.dy&&y<p.dy+64;
        if(banks.some(covers))bank[k]=1;
        else if(count[k]<.25*uses&&!summit.has(id))outside[k]=1;
        else if(!paired.some(covers))seam[k]=1;
    }
    function distance(field) {
        const out=new Float32Array(w*h).fill(6);
        for(let p=0;p<field.length;p++)if(field[p]) {
            const x=p%w,y=floor(p/w);
            for(let j=max(-5,-y);j<=min(5,h-1-y);j++)
                for(let i=max(-5,-x);i<=min(5,w-1-x);i++) {
                    const k=p+j*w+i;
                    const d=Math.sqrt(i*i+j*j);
                    out[k]=min(out[k],d);
                }
        }
        return (u,v)=>{
            const x=floor(u),y=floor(v),a=u-x,b=v-y,k=y*w+x;
            const row=p=>out[p]*(1-a)+out[p+1]*a;
            return max(0,row(k)*(1-b)+row(k+w)*b-.5);
        };
    }
    return {snow:distance(outside),mismatch:distance(seam),bank:banks.length?distance(bank):null};
}

// Use the shared lattice along joins. Inside a frame the grain follows
// a larger field seeded from the source drawing. Fractures follow short,
// branching contours instead of regularly spaced diagonal lines.
const rng=brush(0x51ce);
const bed=noise(32,5,rng),scree=noise(32,15,rng),fleck=noise(32,36,rng);
const flow=noise(128,11,rng),split=noise(128,22,rng);
const tones=Buffer.alloc(768);
for(let i=0;i<=192;i++) {
    const k=min(11,i>>4);
    tones.writeUIntBE(mix(iceRamp[k],iceRamp[k+1],i/16-k),3*i,3);
}
const grain=new Array(256*256);
function field(i,j) {
    const k=(j&255)*256+(i&255);
    if(grain[k])return grain[k];
    const x=(i+.5)/8,y=(j+.5)/8,u=x-y,v=x+y;
    const a=bed(u,y),b=scree(u,x),c=fleck(x,v);
    const dx=1.05*a+.39*b+.12*c;
    const dy=1.07*bed(v,x)-.37*scree(y,u)+.12*fleck(v,y);
    const d=bed(v+dy*.5,u)+.23*a+.045*c;
    const glint=Math.exp(-((d-.067)**2)/.0017)-.83*Math.exp(-d*d/.0019);
    const cut=Math.sin((3*u+v)*Math.PI/8+2.64*bed(x,v)+.6*scree(x,v)+.24*c);
    const curl=Math.exp(-((cut-.43)**2)/.17)-.93*Math.exp(-((cut+.24)**2)/.25);
    const drift=.42+.22*bed(x,y)+.15*a+.14*b+.07*c+.2*curl;
    return grain[k]={bank:mix(iceRamp[0],iceRamp[4],drift),dx:round(8*dx),dy:round(8*dy),a,b,c,
        line:glint*max(0,bed(x,y)+.10),
        ledge:mix(iceRamp[1],iceRamp[4],.58+.37*a+.29*b+.13*c),
        rime:light(iceRamp[2],6*a+4*b+2*c)};
}

export function cliffSurface(src,halo) {
    const {w,left,above}=src, lift=summit.has(src.id)?20:src.id===931?16:0;
    const ox=8*(left+1+lift),oy=8*(above+1+lift);
    const read=relief(halo,tones);
    const seed=src.hash??(src.id*53+src.n);
    const tx=seed&127,ty=seed>>>9&127;
    const drift=src.id===235||src.id===237;
    const entrance=src.id===197||src.id===931;
    const lip=entrance&&relief({...src,pixels:src.pixels.map(c=>c===255?255:16*level(c))},tones);
    return (i,j,slot)=>{
        if(slot===255&&!halo.join[(j>>3)*w+(i>>3)])return -1;
        const x=(i+.5)/8+margin-.5,y=(j+.5)/8+margin-.5;
        const snow=halo.snow(x,y),edge=halo.mismatch(x,y);
        const u=i/8+tx,v=j/8+ty;
        const radius=min(1,snow/5,edge/5,i/56,j/56,(w*8-1-i)/56,(src.h*8-1-j)/56);
        const weight=radius*radius*(3-2*radius);
        const a=flow(u,v),b=flow(v,-u);
        const f=field(i-ox+round(17*weight*a),j-oy+round(17*weight*b));
        const s=read(i+margin*8+f.dx,j+margin*8+f.dy);
        const depth=max(0,min(1,(236-s.lum)/120));
        const shadow=depth*(.085+.035*f.a);
        const base=mix(s.color,0x317fa6,shadow);
        const detail=split(u,v);
        const glaze=weight*(7*a+4*b+4*detail)*(.5+depth);
        // Short glints die out as the snow builds up. Avoid stamping
        // the same fine contour along the perfectly registered margins.
        const line=f.line*(.16+.84*weight)*max(0,.78+.56*b+.54*detail);
        const lightness=.29*s.slope+6*f.a+5*f.b+3*f.c+glaze+
            line*(drift?11:18+24*depth);
        const color=light(base,lightness);
        const blend=Math.exp(-((edge/(1.7+.72*f.b+.53*f.a))**2));
        const cover=Math.exp(-((snow/(3.6+1.54*f.a+1.27*f.b))**2));
        if(drift) {
            const bank=light(f.bank,9*f.b+5*f.c+14*line);
            return mix(mix(color,bank,.38),f.rime,cover);
        }
        // Keep broad banks of white snow bright on both sides. A fixed
        // mid-blue target here would draw a square through the snow.
        const white=min(1,max(0,(s.lum-207)/27));
        const ridge=light(mix(f.ledge,f.bank,.21),lightness*.1+13*line);
        const out=mix(color,ridge,blend*(1-white*white));
        const result=mix(out,f.rime,cover);
        if(halo.bank) {
            const cap=light(iceRamp[1],6*f.a+5*f.b+3*f.c+13*line);
            return mix(result,cap,Math.exp(-((halo.bank(x,y)/(3.7+1.6*f.a+1.1*f.b))**2)));
        }
        if(!entrance)return result;
        // The dark inner arch marks a real opening, even where the
        // outer wall and the keystone meet at different elevations.
        const outline=lip(i,j);
        return outline?mix(result,outline.color,(1-min(1,outline.lum/193))**.5):result;
    };
}
