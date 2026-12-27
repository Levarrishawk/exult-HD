// SPDX-License-Identifier: GPL-2.0-or-later
// Moonshade's waterfront, public buildings and enchanted fittings.
import {architectureBrush} from './architecture.mjs';
import {stairRunner} from './sections.mjs';
import {breaker} from './coast.mjs';
import {finish} from './monitor-interiors.mjs';
import {moonshadeGarden} from './moonshade-gardens.mjs';
import {light,mix} from './portraits.mjs';
import {relief} from './relief.mjs';
import {bell,clamp,grain,noise} from './husbandry.mjs';

const {abs,cos,sin,hypot,floor,max,min,round}=Math;
const line=(t,p)=>abs(t-p*round(t/p));
const cut=t=>27*bell((t-1.25)/.77)-38*bell(t/.9);
const live=(palette,c)=>({slot:c,color:palette.readUIntBE(c*3,3)});

// All candidates pass through the pixel, registration and translucency
// checks in build-si. The timber bridge sides moved by two shape slots.
export function moonshadePeer(id,n) {
    if((id===212||id===213)&&n>=6&&n<=11)return [id+2,n-6];
    if(id===683&&(n===4||n===5))return [332,n-4];
    if(id===879&&(n===14||n===15))return [357,n-6];
    if(id===833&&n===1)return [1005,0];
    if(id===776&&n<=1)return [697,n+2];
    if(id===163&&(n===8||n===14))return [894,n===8?0:5];
    if(id===341&&n===6)return [331,10];
    if(id===203&&n===16)return [915,0];
    if(id===481&&n===2)return [535,0];
    if(id===648&&n===2)return [790,0];
    if(id===57&&n>=24&&n<=31&&n!==28)return [57,n-16];
    if(id===40&&n>=13&&n<=15)return [24,n&1];
}

// The tower and greenhouse use translucent panes. Exult applies the
// palette transforms to the scene behind them. Blur only the leading.
function leading(src,palette) {
    const clean={...src,pixels:src.pixels.map(c=>c>=240?255:c)};
    const sample=relief(clean,palette);
    return (i,j,c)=>{
        if(c>=240&&c<255)return -1;
        if(c>=224&&c<240)return live(palette,c);
        const s=sample(i,j);
        if(!s)return -1;
        const x=(i+.5)/2,y=(j+.5)/2;
        const lead=src.id===833||src.id===841;
        const base=lead&&s.lum<16?0x282331:s.color;
        const sheen=bell(sin(.27*(x+y))/.36);
        return light(base,.54*s.slope-31*s.edge+(lead?15:32)*sheen);
    };
}

// Narrow ice edges around the blue tiled rooms have only two inks.
// Retain the holes and offset origins of the original cutouts.
const frost=new Map([[390,[14,18,19,20]],[279,[7,8,9]],[531,[10,11,12]],
    [924,[8,9,10]],[925,[8,9]],[928,[7,8,9]]]);
function frostEdge(src,palette) {
    const sample=relief(src,palette);
    return (i,j,c)=>{
        if(c===255)return -1;
        const s=sample(i,j);
        if(!s)return -1;
        const x=(i+.5)/8-src.left,y=(j+.5)/8-src.above;
        const cold=clamp((207-s.lum)/157);
        const hue=mix(0xe2ebff,0x4b70af,cold);
        return light(hue,9*cos(x*1.6-y*2.3+noise(x,y)*2)+.17*s.slope-9*s.edge);
    };
}

// Read across the joints when calculating the relief. The second
// carving starts with its lower left quarter and runs clockwise.
// Carve the long contours once in the coordinate system of the entire
// relief. A dark cut has a narrow raised lip on its sunward edge.
function gateCuts() {
    const size=67*8,shading=new Float32Array(size*size);
    function groove(weight,x,y,...path) {
        for(let k=0;k<path.length;k+=4) {
            const [cx,cy,bx,by]=path.slice(k,k+4);
            const steps=Math.ceil(14*(hypot(cx-x,cy-y)+hypot(bx-cx,by-cy)));
            for(let n=0;n<=steps;n++) {
                const t=n/steps,s=1-t;
                const u=8*(s*s*x+2*t*s*cx+t*t*bx),v=8*(s*s*y+2*t*s*cy+t*t*by);
                for(let j=floor(v)-7;j<=v+7;j++)for(let i=floor(u)-7;i<=u+7;i++) {
                    const d=hypot(i+.5-u,j+.5-v);
                    const level=weight*(31*bell((d-4.3)/1.6)-72*bell(d/2.33));
                    const q=j*size+i;
                    if(level<0)shading[q]=min(shading[q],level);
                    else if(shading[q]>=0)shading[q]=max(shading[q],level);
                }
            }
            x=bx;y=by;
        }
    }
    // Hood, brow, snout and folded jaw.
    groove(.79,20,33, 9,25,15,14, 19,5,30,5.6, 38,6,42,15, 47,15,48,22,
        48,25,53.8,29.7, 57,33,54,37, 50,41,43,42);
    groove(.72,23,30, 16,24,18,17, 20,9,29,10, 37,10,40,18);
    groove(.75,39.6,22.5, 41,17.3,45.8,18.6);
    groove(.9,39.3,25, 44,28,47.5,32.4, 51,36,54.7,33.4);
    groove(.57,37.5,27, 42,37,51,37.3);
    groove(.81,51.6,31.5, 52,30.5,53,31.3);
    // The low coil passes in front of the neck.
    groove(.71,24,23, 27,29,38,34, 42,36,43,39.3);
    groove(.9,23,34, 12,39,14.8,46.2, 16.5,52,29,50, 38,49,44,41);
    groove(.63,30,36, 20,37,19,43, 19,48,28,45, 35,43,39.8,39);
    return (i,j)=>shading[j*size+i];
}
const carving=gateCuts();

function serpentGate(src,palette,frame) {
    const order=src.n<4?[0,1,2,3]:[5,6,4,7];
    const side=69,pixels=Buffer.alloc(side*side,255);
    const offset=f=>{
        const q=order.indexOf(f.n);
        return [36-f.left+32*(q&1),36-f.above+32*(q>>1)];
    };
    for(const n of order) {
        const f=frame(160,n),[x,y]=offset(f);
        for(let r=0;r<f.h;r++)pixels.set(f.pixels.subarray(r*f.w,(r+1)*f.w),(y+r)*side+x);
    }
    const sample=relief({w:side,h:side,pixels},palette);
    const [x,y]=offset(src);
    return (i,j)=>{
        i+=x*8;j+=y*8;
        const s=sample(i,j);
        if(!s)return -1;
        const a=(i+.5)/2,b=(j+.5)/2;
        const d=min(a,b,276-a,276-b);
        const patina=18*(noise(a*.036,b*.036)-.5)+5*cos((a+b)*.16);
        const chisel=18*(grain(i>>1,j>>1)-.5)+6*sin(.19*(a-b)+noise(a*.13,b*.13)*3);
        const shade=.94*s.slope-42*s.edge+.34*(s.lum-148);
        let color=light(mix(s.color,0x977964,.08),shade+chisel+patina+cut(d-6)+.65*cut(d-11));
        // Both carvings share the same central relief. The second is
        // turned a quarter turn, with two rows taken up by the plinth.
        const u=src.n<4?a:268-b,v=src.n<4?b:a;
        const rim=min(a,b,268-a,268-b);
        if(rim<24) {
            const along=min(max(a,b),268-min(a,b));
            const braid=cos(.47*along);
            const groove=abs(rim-14.4)-2.65*braid;
            const bevel=31*bell((rim-20.1)/1.1)-50*bell((rim-21.8)/1.2);
            return light(color,bevel+.72*cut(groove)+.54*cut(groove+5.3*braid));
        }
        const detail=src.n<4?carving(i,j):carving(535-j,i);
        color=light(color,detail);
        const eye=hypot(u-174,v-86);
        if(eye<8.8) {
            const slit=hypot((u-174)*2.6,v-86);
            if(slit<3.9)return light(0x3c2416,69*bell((v-83)/1.3));
            return light(mix(color,0xc5985f,.46),67*bell((eye-5.65)/.91)
                -54*bell((eye-7.6)/1.22)-3.2*(u+v-260));
        }
        // Tool marks follow the arch of the raised hood and the lower
        // coil. Calculate them in assembled coordinates across the joins.
        const hood=hypot(u-116,(v-96)*1.09);
        const coil=hypot((u-137)*.63,v-170+.22*(u-137));
        const top=hood<76&&v<122&&u<164;
        const radius=top?hood:coil;
        const band=top?bell((hood-55)/14):v>146?bell((coil-24)/11):0;
        const angle=top?Math.atan2(v-96,u-116):Math.atan2(v-170,u-137);
        const score=line(radius+2.4*cos(31*angle),7);
        return light(color,band*(.8*cut(score)+.61*cut(line(radius,21)-1)));
    };
}

// The two halves of each step overlap. The tread and its folded edge
// must use the same thread colors on both sides of that overlap.
function palaceSteps(src,palette) {
    const {id,n,left}=src,sample=relief(src,palette);
    const stone=(s,x,y)=>light(s.color,.42*s.slope-40*s.edge+12*(grain(floor(x),floor(y))-.5));
    const runner=stairRunner(src,id,n,{stone,noise},0x851353);
    const start=(n===7?96:0)-left*4+16*(id-426);
    return (i,j)=>{
        const x=(i+.5)/2,y=(j+.5)/2;
        const s=sample(i,j);
        if(!s && !(y<48&&abs(x+start+8)<16))return -1;
        return runner(x,y,s);
    };
}

function stonework(src,palette) {
    const sample=relief(src,palette);
    const {id,left,above}=src;
    return (i,j,c)=>{
        if(c>=224&&c<255)return live(palette,c);
        const s=sample(i,j);
        if(!s)return -1;
        const x=(i+.5)/2,y=(j+.5)/2;
        const u=x-4*left,v=y-4*above;
        const chisel=grain(i>>1,j>>1)-.5;
        const marble=sin(.092*(u-v)+2*noise(u*.14,v*.08)+.6*cos(.17*v));
        let shade=.48*s.slope+13*chisel+5*marble-42*s.edge;
        if(id===920||id===913) {
            // Plum carpet runs down the stairs and matches the columns.
            if(c>=90&&c<=99) {
                const yarn=5*sin(x*2.64)*cos(y*2.7)+9*cos((x-y)*.32);
                return light(mix(0x520f41,0xb84d8d,clamp((s.lum-18)/114)),shade+yarn);
            }
            if(c>0&&c<15)return light(s.color,shade+28*bell(sin(.18*(x+y))/.44));
            shade+=12*cos(.36*(x-y));
        }
        if(id===233)shade+=cut(line(x-y,18))*.42+7*sin(.57*(x+y));
        if(id===212) {
            const height=max(0,x-4*src.w+86,y-4*src.h+86);
            const t=x-height;
            shade+=.49*cut(line(t+16*floor(height/13),32))+.5*cut(line(height,13));
        }
        return light(s.color,shade);
    };
}

function railing(src,palette) {
    const sample=relief(src,palette);
    return (i,j,c)=>{
        const s=sample(i,j);
        if(!s)return -1;
        const x=(i+.5)/2,y=(j+.5)/2;
        const shade=.52*s.slope-38*s.edge+9*(grain(i>>1,j>>1)-.5);
        if(c>=166&&c<=174) {
            const rib=bell(sin(.8*x+.54*y)/.27);
            return light(mix(s.color,0x3b6526,.26),shade+18*rib);
        }
        if(c>=209||src.id===420&&c>=118&&c<=128) {
            const sheen=bell(sin(.27*(x-y))/.38);
            return light(mix(s.color,0x545561,.16),shade+25*sheen-11*cos(x+y));
        }
        return light(s.color,shade+6*sin(x-y+.74*sin(y*.61)));
    };
}

// Brass corner blocks on the barge. The top is exactly one tile wide.
// Project the same recessed square onto each of the diagonal returns.
function brassBlock(i,j) {
    const x=(i+.5)/2,y=(j+.5)/2,z=max(0,x-32,y-32);
    const u=x-z,v=y-z;
    if(min(u,v)<0||z>=16)return -1;
    const a=z?min(u,v):u,b=z?2*z:v;
    const d=min(a,b,32-a,32-b);
    const shine=bell((a+.4*b-12)/5);
    const face=z?(x>y?0xa3681d:0x834211):0xd19a32;
    return light(face,cut(d)+cut(d-6)+.7*cut(12-d)+28*shine+4*cos(a*1.32));
}

// The small sight tube and the large barrel share a diagonal axis.
// The objective is inset into the silver ring on the blue instrument.
function instrument(src,palette) {
    const sample=relief(src,palette),scope=src.id===934;
    return (i,j,c)=>{
        if(c>=224&&c<255)return live(palette,c);
        const s=sample(i,j);
        if(!s)return -1;
        const x=(i+.5)/8,y=(j+.5)/8;
        const shade=.34*s.slope-41*s.edge+6*(grain(i>>1,j>>1)-.5);
        const a=(x-y)*Math.SQRT1_2,b=(x+y)*Math.SQRT1_2;
        if(scope&&src.n===0) {
            const u=x-57.3,v=y-6.2;
            const d=hypot((u-v)*.92,(u+v)*.71);
            if(d<4.8) {
                const lens=mix(0x081129,0x4870a4,clamp(.22+.16*v));
                return light(d<3.87?lens:0xb6b9bc,65*bell((u+1.1)/.67)*bell((v+1.4)/.9)
                    -26*bell((d-3.9)/.25)-7*(u+v));
            }
            if(c>=74&&c<=86) {
                const glint=bell((b-41)/1.14);
                const collar=min(abs(a-22),abs(a+20));
                const tube=mix(s.color,0x183898,.38);
                return light(collar<.9?0xdaab4d:tube,shade+55*glint+cut(collar*4-3));
            }
        }
        if(c>0&&c<15||c>=118&&c<=133)
            return light(s.color,shade+24*bell(sin(.61*b)/.31)+5*cos(a*3.77));
        if(!scope&&c>=182&&c<=191)return light(s.color,shade+9*cos(4.2*b+.83*sin(a*.61)));
        return light(s.color,shade);
    };
}

// The remaining furnishings visible on terraces, along the approaches
// and through cutaways use the shared material finishes.
const fittings=new Map([
    [393,['wood',5,6]],[845,['wood',12]],[828,['wood',12]],[258,['wood',0]],
    [804,['wood',1]],[243,['wood',0,1]],[786,['wood',1]],[1000,['metal',3]],
    [641,['metal',1,26]],[649,['metal',6]],[552,['metal',0]],
    [307,['metal',2]],[715,['paint',0,1,2,3,4,5,6]],[797,['paint',9]],[827,['cloth',4]],
    [404,['paint',0,1,2]],[799,['paint',0,1,2,3,4]],
    [209,['paint',3]],[340,['glass',9]],[681,['glass',10]],[648,['glass',3]]
]);
const masonry=new Map([
    [346,[7]],[357,[10]],[359,[5]],[425,[10,11]],[1006,[7]],[826,[4]],[157,[0,1,2,3,4]],
    [368,[6,28,29]],[441,[6]],[544,[11]],[913,[6,7]],[920,[5,6]],[718,[7]],[854,[19,20]],
    [203,[15]],[202,[4]],[212,[0,1,2,3,4,5,12,13]],[769,[6]]
]);

export function moonshadeShape(src,palette,frame) {
    const {id,n,hash}=src;
    const solid=sample=>({surface:'solid',sample,highColors:true});
    if(id===779&&n<12)return {sample:breaker(src),tint:true};
    if(frost.get(id)?.includes(n))return solid(frostEdge(src,palette));
    if((id===833||id===841)&&n>=2&&n<=4)return {sample:leading(src,palette),surface:'clear'};
    if(id===842&&[0,2,6,8,9,10,11,12,13,14,15].includes(n)||id===912&&(n<4||n===24))
        return {sample:leading(src,palette),surface:id===842?'glass':'spirit'};
    if(id===193&&n>=5&&n<=8)return solid(architectureBrush(src,n,hash,id,palette));
    if(id===160&&n<8)return solid(serpentGate(src,palette,frame));
    if(id===497&&(n<6||n>=10&&n<=15)||id===254&&n===0||id===350&&n===1||
       id===420&&(n===12||n>=14&&n<=18))return solid(railing(src,palette));
    if(id>=426&&id<=430&&(n===6||n===7))return solid(palaceSteps(src,palette));
    if(id===160&&n<12||id===233&&n<8||
       masonry.get(id)?.includes(n))return solid(stonework(src,palette));
    if(id===450&&n===7)return solid(brassBlock);
    if(id===934&&n<2||id===790&&n<12||id===776&&n>=2&&n<6)return solid(instrument(src,palette));
    if(id===960&&n<6||id===993&&n<11)return solid(finish(src,palette,'paint'));
    const entry=fittings.get(id);
    if(entry?.includes(n))return solid(finish(src,palette,entry[0]));
    return moonshadeGarden(src,palette);
}
