// SPDX-License-Identifier: GPL-2.0-or-later
// Moonshade's vineyard, glasshouse and southern meadow.
import {architectureBrush} from './architecture.mjs';
import {wilderness} from './wilderness.mjs';
import {light,mix} from './portraits.mjs';
import {relief} from './relief.mjs';
import {grain,bell,clamp} from './husbandry.mjs';

const {abs,cos,sin,hypot,atan2,floor,max,min,round}=Math;

// Keep the grape clusters where the artist placed the violet dyes.
// Stagger the fruit along the stalk, shading each berry separately.
function grapes(src) {
    const {pixels,w,h}=src,small=src.id===684;
    const step=small?1:1.55;
    const rows=Array.from({length:h},()=>[]);
    const berry=c=>c>=88&&c<=100;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++) {
        if(!berry(pixels[y*w+x]))continue;
        const row=round(y/step),cy=row*step+.5;
        const cx=(round(x/step-(row&1)*.5)+(row&1)*.5)*step+.5;
        const r=step*(.56+.13*grain(x,y));
        if(rows[y].some(b=>b.cx===cx&&b.cy===cy))continue;
        for(let t=max(0,floor(cy-r));t<=min(h-1,floor(cy+r));t++)
            rows[t].push({cx,cy,r,tone:grain(x+9,y+13)});
    }
    return (x,y)=>{
        for(const {cx,cy,r,tone} of rows[floor(y)]) {
            const u=(x-cx)/r,v=(y-cy)/r,d=u*u+v*v;
            if(d>1)continue;
            const shine=bell((u+.32)/.24)*bell((v+.41)/.23);
            return light(mix(0x39113c,0x984672,tone),149*shine-31*(u+v)-45*d+9);
        }
        return -1;
    };
}

function vine(src,palette) {
    const pergola=src.id===684;
    const lattice=pergola?architectureBrush(src,src.n,src.hash,684,palette):null;
    const sample=relief(src,palette),fruit=grapes(src);
    const leaves=[];
    if(!pergola)src.pixels.forEach((c,k)=>{
        if(c<200||c>204)return;
        const x=k%src.w+.5,y=floor(k/src.w)+.5;
        if(leaves.some(([a,b])=>hypot(a-x,b-y)<3.15))return;
        const angle=grain(x,y)*5.3+.4;
        leaves.push([x,y,cos(angle),sin(angle),grain(y,x)]);
    });
    return (i,j)=>{
        const x=(i+.5)/8,y=(j+.5)/8;
        const berry=fruit(x,y);
        if(berry>=0)return berry;
        if(pergola)return lattice(i,j);
        // Lobed leaves, a central rib and paired side veins.
        for(const [cx,cy,a,b,sun] of leaves) {
            if(abs(cx-x)>3.3||abs(cy-y)>3.3)continue;
            const u=(x-cx)*a+(y-cy)*b,v=(y-cy)*a-(x-cx)*b;
            const theta=atan2(v,u);
            const d=hypot(.82*u,v)-2.12-.39*cos(5*theta)-.12*cos(13*theta);
            if(d>0)continue;
            const rib=bell(v/.14)+.68*bell((abs(v)-.81*(u+1.21))/.14);
            return light(mix(0x335020,0x93aa38,sun),34*rib-12*v-28*bell(d/.25)+6*sin(u*4+v));
        }
        const s=sample(i,j);
        if(!s)return -1;
        const line=x+.19*sin(1.51*y+.78*x);
        const bark=sin(line*7.32)+.6*cos(3.1*line-.41*y);
        return light(s.color,8*bark+.43*s.slope-31*s.edge);
    };
}

function press(src,palette) {
    const vat=src.id===656,sample=relief(src,palette);
    return (i,j,c)=>{
        const s=sample(i,j);
        if(!s)return -1;
        // The pouring cels extend past the base. Anchor the grain and
        // the ironwork to the frame origin throughout the cycle.
        const x=(i+.5)/8-src.left+40,y=(j+.5)/8-src.above+40;
        const shade=.37*s.slope-39*s.edge+7*(grain(floor(4*x),floor(4*y))-.5);
        if(c>=89&&c<=100) {
            const swirl=hypot(x-17,.82*(y-15))+.31*sin(.62*x);
            const bloom=bell(sin(1.19*swirl)/.32);
            return light(mix(s.color,0x761338,.34),shade+14*bloom-9*cos(.86*y));
        }
        if(c>=120&&c<=133)
            return light(mix(s.color,0x57616b,.21),shade+35*bell(sin(.41*x+.29*y)/.2));
        if(c===15||c===31||!c)return light(s.color,shade);
        const u=vat?x-y:x,v=vat?x+y:y;
        const d=abs(u-5.4*round(u/5.4));
        const boards=vat?18*bell((d-.42)/.24)-48*bell(d/.17):0;
        return light(s.color,shade+boards+8*cos(u*5.46+sin(.69*v)));
    };
}

function meadow(src,palette) {
    const {w,h,n,pixels}=src,sample=relief(src,palette);
    // Work from the back of each tuft towards the foreground. Grow
    // seed heads from the ochre patches and taper each stalk to a tip.
    const width=w*8,grass=new Int32Array(width*h*8).fill(-1);
    pixels.forEach((c,k)=>{
        if(c===255)return;
        const rand=t=>grain(k,n*13+t);
        const x=k%w+rand(0),y=floor(k/w)+rand(1);
        const seed=c<15&&rand(2)<.48;
        const height=min(y,(seed?5:2)+4*rand(3)),lean=min(x,height*(1.14*rand(4)-.13));
        const blade=mix(0x405127,0x91a347,rand(5));
        const ear=mix(0x996025,0xf6c55b,rand(6));
        for(let j=Math.ceil(8*(y-height));j+.5<8*y;j++){
            const t=(y-(j+.5)/8)/height;
            const center=x-lean*t*(.4+.6*t);
            const grainHead=seed&&t>.52;
            const r=grainHead ? .22+.12*sin(37*t) : .32-.24*t;
            for(let i=max(0,floor((center-r)*8));i<min(width,(center+r)*8);i++){
                const u=((i+.5)/8-center)/r;
                if(abs(u)>1)continue;
                const value=grainHead?ear:blade;
                grass[j*width+i]=light(value,42*t-26-19*u+13*bell(u/.34));
            }
        }
    });
    return (i,j)=>{
        const stroke=grass[j*width+i];
        if(stroke>=0)return stroke;
        const s=sample(i,j);
        if(!s)return -1;
        return light(mix(s.color,0x445024,.6),-18*s.edge+.24*s.slope);
    };
}

const heads=[
    [[4,3.5,3.4],[11.5,7,3.7]],
    [[6.6,5.5,5.8]],
    [[6.6,5.5,5.8],[12.5,6.9,3.6],[7.3,14.5,3.6]]
];
function strangePlant(src,palette) {
    const sample=relief(src,palette),flowers=heads[src.n-9]??[];
    return (i,j,c)=>{
        if(c>=224&&c<255)return {slot:c,color:palette.readUIntBE(c*3,3)};
        const x=(i+.5)/8,y=(j+.5)/8;
        for(const [cx,cy,r] of flowers) {
            const u=(x-cx)/r,v=(y-cy)/r;
            const a=atan2(v,u),d=hypot(u,v),fold=cos(a*7+.85*d);
            if(d>.87+.11*fold)continue;
            if(d<.38)return light(mix(0x212574,0xb7e1ff,d*2.47),55*bell((u+.12)/.1)*bell((v+.1)/.1));
            return light(mix(0xe6a42c,0xffed99,clamp(d-.2)),15*fold-27*(u+v)-54*bell((d-.39)/.11));
        }
        const s=sample(i,j);
        if(!s)return -1;
        const facet=bell(sin(1.76*x-1.23*y)/.3);
        return light(s.color,.41*s.slope-29*s.edge+21*facet);
    };
}

export function moonshadeGarden(src,palette) {
    const {id,n,hash}=src;
    const solid=sample=>({sample,surface:'solid'});
    if(id===684&&n===2||id===685&&n<3)return solid(vine(src,palette));
    if(id===684&&(n===0||n===3))return solid(architectureBrush(src,n,hash,id,palette));
    if(id===656&&n===1||id===740&&n<14)return solid(press(src,palette));
    if(id===453&&n>=6&&n<=8)return solid(wilderness(src,id,n,hash,palette));
    if(id===154&&n<8)return {sample:meadow(src,palette)};
    if(id===673&&n>=9&&n<=18)return {sample:strangePlant(src,palette)};
    return null;
}
