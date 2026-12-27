// SPDX-License-Identifier: GPL-2.0-or-later
// Temple of Tolerance, the cells under the ice and the rat passage.
import {townFigure} from './moonshade-residents.mjs';
import {serpentPortrait} from './monitor-residents.mjs';
import {light,mix} from './portraits.mjs';
import {bell,clamp,grain,noise} from './husbandry.mjs';
import {relief} from './relief.mjs';

const {abs,cos,hypot,min,round,sin}=Math;
const repeat=(t,span)=>t-span*round(t/span);
const bevel=(t,w=.21)=>42*bell((t+.27)/w)-48*bell(t/w);

export const toleranceResidents=new Map([[152,817]]);
const sethys={hair:[0x1f100a,0x482712,0x906037],skin:[0x692f20,0xe9ad8a,0xffe7d7],
    long:true,wave:1.65,iris:0x67304b,width:.96};

function robes(npc,id,m,u,v,mat,c,value,back,fallen) {
    if(mat===178)return c;
    const x=u+(back?0:3),r=abs(x);
    const fold=cos(.54*x+.09*v+sin(.17*v));
    if(fallen||v<38||v>94||r>17)return light(c,6*fold);
    // The grey tunic has dark serpents either side of a gold pendant.
    let cloth=mix(c,0xaaa7aa,.22);
    if(!back) {
        const chain=v-54+.87*r;
        const gem=hypot(x/2.05,(v-57)/3.48);
        if(gem<1.24)return light(gem<.87?0xffbf25:0x96651d,42*(56.7-v)-15*x);
        if(abs(chain)<1.1&&v<55)return light(0xe9ad46,32*cos(3*r)-34*chain);
    }
    if(v>46&&v<67) {
        const coil=r-10-2.85*sin(.55*v+.3*fold);
        if(abs(coil)<1.45||hypot((r-9)/1.4,v-47)<2)cloth=mix(cloth,0x252539,.63);
    }
    return light(cloth,14*fold+4*cos(2.3*v));
}

export function toleranceFigure(src,palette,npc) {
    if(toleranceResidents.get(npc)!==src.id)return null;
    const draw=townFigure(src,palette,npc,sethys,
        (npc,id,m,x,y,back)=>serpentPortrait(m,x,y,back),robes);
    // Two back-facing poses leave a sliver of the old hairline above
    // the curls. Clip it without touching the raised hand on the right.
    if(src.n===3||src.n===8)
        return (i,j,c)=>j<29&&i-j>=40&&i<72?-1:draw(i,j,c);
    return draw;
}

// The six states have the same frame and openings. Model a continuous
// thread between adjacent lit cells. Keep the colour of each knot from
// the source so the changing light runs along the original strands.
function web(src,palette) {
    const {pixels,w,h}=src,model=relief(src,palette);
    const thread=c=>c>0&&c<=5||c===15;
    const spans=Array.from(pixels,(c,p)=>{
        if(!thread(c))return null;
        const list=[],x=p%w,y=Math.floor(p/w);
        for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++) {
            if(!dx&&!dy||x+dx<0||x+dx>=w||y+dy<0||y+dy>=h)continue;
            if(thread(pixels[p+dy*w+dx]))list.push([dx,dy]);
        }
        return list;
    });
    return (i,j,c)=>{
        if(c===255)return -1;
        const x=(i+.5)/8,y=(j+.5)/8;
        const s=model(i,j),base=palette.readUIntBE(c*3,3);
        if(!thread(c)) {
            const across=x-y;
            const axis=y<4||y>=20?y:across;
            const groove=bevel(repeat(axis-.11,2));
            return light(mix(s?.color??base,c===0?0x221005:0x97511a,.33),
                groove+9*sin(9*axis+.16*x)+.7*(s?.slope??0));
        }
        const u=x-(i>>3)-.5,v=y-(j>>3)-.5,links=spans[(j>>3)*w+(i>>3)];
        let d=hypot(u,v);
        for(const [dx,dy] of links)if(u*dx+v*dy>0)
            d=min(d,abs(u*dy-v*dx)*(dx&&dy ? .7071 : 1));
        const knot=links.length>2?bell(hypot(u,v)/.31):0;
        const core=bell(d/.29);
        const gold=mix(base,s?.color??base,.48);
        const shine=49*bell((d-.095)/.105)+36*knot-29*d;
        return light(mix(0x49220b,gold,.36+.64*core),shine+12*cos(13*(x-y)));
    };
}

function stone(src,palette) {
    const {id,n}=src,model=relief(src,palette);
    return (i,j,c)=>{
        if(c===255&&id!==305)return -1;
        if(c===0&&(id===845||id===379))return 0;
        const s=model(i,j);
        if(!s)return c===255?-1:palette.readUIntBE(3*c,3);
        const x=(i+.5)/8,y=(j+.5)/8;
        const grit=grain(i,j)-.5,pits=noise(.88*x,.88*y)-.5;
        let base=s.color,detail=13*grit+12*pits;
        if(id===845) {
            // The reveal and the black trailing edge change with the
            // frame. Register the courses to the moving stone face.
            const u=x-y-(src.w-52),v=y-4;
            const course=repeat(v,5.8);
            const joint=repeat(u+round(v/5.8)*6,12);
            detail+=.63*bevel(course+.2*pits)+.58*bevel(joint+.22*pits);
            if(y<4)detail+=bevel(y-3.61)+.54*bevel(repeat(u,8));
        } else if(id===379) {
            const rim=min(x,8-x,y,8-y);
            detail+=bevel(rim-.65)+.6*bevel(rim-1.35)+14*sin(3*x+2*y);
        } else if(id===854) {
            // The two rows face each other. Keep the scales on the
            // coiled necks clear of the square bases.
            const u=n===15?x:src.w-x;
            if(y>src.h-8)detail+=bevel(repeat(y+.1*pits,3.7));
            else {
                const row=round((u+.5*y)/3.1);
                const scale=repeat(y-.46*u+1.7*row,3.52);
                detail+=.62*bevel(repeat(u+.5*y,3.1)+.24*scale*scale,.17);
            }
        } else if(id===305) {
            const band=repeat(x-.45*y+1.63*sin(.54*y),5.1);
            // Derive the inlay from the filtered ochre tones. A hard
            // palette cutoff leaves square edges on the curved coils.
            const inlay=clamp(((base>>16)-(base&255)-11)/61);
            base=mix(base,0xe59f32,.29*inlay);
            detail+=inlay*(43*bell((band-.9)/.5)+12*cos(y*2.9))
                +(1-inlay)*(.54*bevel(band)+8*sin(2.5*y));
        } else if(id===724) {
            const vein=repeat(x-.33*y+2.3*noise(x*.21,y*.19),8.6);
            detail+=.57*bevel(vein,.16)+9*cos(y*.75);
        } else {
            // Two narrow gold altars in the vault, a lectern and the
            // paired lever positions beside the bars of gold.
            const u=id===898?x-y:x;
            const glint=cos(.83*u+.29*y);
            base=mix(base,0xc28a27,.19);
            detail+=21*glint+49*bell((glint-.83)/.13);
            if(id===898) {
                const band=abs(y-5.3)-1.65*abs(sin(.6*u));
                detail+=.79*bevel(band)+bevel(y-10.7);
            } else detail+=.5*bevel(repeat(u-.38*y,4.8));
        }
        return light(base,detail+.72*s.slope-37*s.edge);
    };
}

export function toleranceShape(src,palette) {
    const {id,n}=src;
    if(id===784&&n>=0&&n<6)return {surface:'solid',sample:web(src,palette)};
    if(id===379&&n===11||id===845&&n>=20&&n<=23||id===854&&(n===15||n===17)||
        id===305&&n===4||id===724&&n===0||id===898&&n===1||id===697&&n===4||
        id===787&&(n===10||n===11))return {surface:'solid',sample:stone(src,palette)};
    return null;
}
