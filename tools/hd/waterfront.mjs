// SPDX-License-Identifier: GPL-2.0-or-later
// The Black Gate uses a kit of individually sorted shapes for a single
// vessel. All dimensions below are display pixels at 4x. Exult owns the
// anchors, reflection, sail states, object ordering and collision.
import {light,mix} from './portraits.mjs';
import {roadside} from './roadside.mjs';
import {hull,horse,shipDeck} from './vessels.mjs';

const {abs,min,max,hypot,atan2,sin,cos,exp,floor,PI,round}=Math;
const clamp=t=>min(1,max(0,t));
const mod=(x,m)=>x-m*floor(x/m);
const bell=(x,r)=>exp(-((x/r)**2));
const seq=(count,start=0)=>Array.from({length:count},(_,i)=>start+i);
export const waterfrontFrames=new Map([
    [700,seq(12)],[680,seq(4)],[775,seq(8)],[791,seq(4)],[1017,seq(4)],
    [150,seq(4)],[781,seq(4)],[405,[0]],[199,[0]],[251,seq(8)],[665,seq(28)],
    [367,seq(8,2)],[370,[2]],[1014,seq(12)],[1016,[8]],
    [385,[1]],[386,[1]],[426,[1]],[427,[1]],
    [804,[0]],[886,[0]],[705,[0,1]],[714,[0,1]],[923,seq(5)],[984,seq(5)],
    [203,seq(10)]
]);

// Filter coverage and each material independently. Transparent texels must
// never darken canvas or the highlights at the edge of an enamel inlay.
const taps=seq(8).map(i=>{
    const t=(i+0.5)/8-0.5;
    const w=[-1,0,1].map(d=>exp(-2.56*(d-t)**2));
    return w.map(q=>q/(w[0]+w[1]+w[2]));
});
function relief({pixels,w,h},palette,contours) {
    const table=seq(256).map(c=>{
        const ink=palette.readUIntBE(c*3,3);
        const gold=c>=4&&c<=12;
        const wood=c===0||c>=108&&c<=117||c>=134&&c<=147||c>=209&&c<=223;
        const shade=0.26*(ink>>16)+0.6*(ink>>8&255)+0.14*(ink&255);
        return {ink,gold,wood,shade};
    });
    // Smooth the outside of a strake along its length. Do not bridge
    // a gap in a forked or hollow piece, or soften its mating edge.
    const spans=contours && seq(h).map(y=>{
        const row=pixels.subarray(y*w,(y+1)*w);
        return [row.findIndex(c=>c!==255)*4,(row.findLastIndex(c=>c!==255)+1)*4];
    });
    const edges=contours && seq(h*8).map(j=>{
        const y=(j+0.5)/8-0.5,b=floor(y),t=y-b;
        return [0,1].map(side=>{
            const at=i=>spans[max(0,min(h-1,b+i))][side];
            const z=at(0);
            if(z===0||z===4*w||abs(z-at(-1))>8||abs(z-at(1))>8||abs(z-at(2))>12)
                return null;
            return ((1-t)*at(-1)+(2-t)*z+(1+t)*at(1)+t*at(2))/4;
        });
    });
    return (i,j)=>{
        const x=i>>3,y=j>>3,a=taps[i&7],b=taps[j&7];
        let weight=0,r=0,g=0,blue=0,value=0,gold=0,dye=0;
        for(let v=-1;v<=1;v++) for(let u=-1;u<=1;u++) {
            const c=pixels[min(h-1,max(0,y+v))*w+min(w-1,max(0,x+u))];
            if(c===255) continue;
            const t=a[u+1]*b[v+1],s=table[c];
            weight+=t;
            r+=t*(s.ink>>16);g+=t*(s.ink>>8&255);blue+=t*(s.ink&255);
            value+=t*s.shade;
            if(s.gold) gold+=t;
            if(!s.wood) dye+=t;
        }
        let coverage=weight;
        if(contours && weight>0.16) {
            const [a,b]=edges[j],u=i*0.5+0.25;
            if(a!==null && abs(u-a)<3.6) coverage=clamp(0.5+(u-a)/4);
            if(b!==null && abs(u-b)<3.6) coverage=clamp(0.5+(b-u)/4);
        }
        if(coverage<0.46) return null;
        const color=round(r/weight)*65536+round(g/weight)*256+round(blue/weight);
        return {color,value:value/weight,gold:gold/weight,dye:dye/weight,
            edge:clamp((0.85-coverage)*2.7)};
    };
}

// Rounded laid line. Tilt the strand lighting across each turn instead
// of drawing separate dots along the rope.
function rope(d,t,r) {
    const q=d/r;
    const ply=cos(t*1.52+q*2.45);
    return light(mix(0x382113,0xd7a76b,0.86-0.53*q*q-0.28*q),
        13*ply-27*clamp((-0.44-ply)*2.1)-33*abs(q)**5);
}
function strap(t,d,r) {
    return light(mix(0x211c1a,0xb5afa1,clamp(0.48-d/r*0.63)),
        27*bell(d/r+0.42,0.15)-24*abs(d/r)**5+3*sin(t*1.9));
}

function mast(x,y,{timber,pin}) {
    const a=(x+y)/Math.SQRT2,d=(y-x+1.4)/Math.SQRT2;
    let col=-1;
    // A slack halyard returns from the masthead through a wooden block.
    const fall=4+0.36*a*(1-a/303);
    if(a>9 && a<290 && abs(d+fall)<1.63) col=rope(d+fall,a,1.63);
    if(a>6 && a<277 && abs(d+fall*0.77)<1.12) col=rope(d+fall*0.77,a,1.12);
    const block=hypot((a-161)/10,(d+27.7)/5);
    if(block<1.18){
        col=block>0.94?rope((block-1.055)*10,a,1.25):
            light(0xbb8753,-47*block+12*sin(a)-25*bell(block-0.67,0.06));
        if(block<0.41)col=strap(a,d+27.7,3.3);
        col=pin(col,a-161,d+27.7,1.16);
    }
    // Second stay on the other side of the spar. Both ends finish
    // inside a lashing so neither forms a loose thread at the tip.
    const stay=d-5.1-max(0,a-37)*max(0,273-a)*0.00194;
    if(a>37&&a<273&&abs(stay)<1.49)col=rope(stay,a,1.5);
    if(x>200&&y>200) {
        const k=min(x-200,y-200,240-x,240-y);
        col=pin(timber(k<2?0x3e2316:0x835139,x,y,36),abs(x-220)-13,abs(y-220)-13,2);
    }
    const r=3.5+a*0.036;
    if(a>=4 && a<=316 && abs(d)<r+1.3) {
        const q=d/r;
        col=timber(light(0x855334,-55*q*q-32*q+21*bell(q+0.5,0.29)),a,d,17,0.77);
        if(abs(d)>r || a<6) col=0x24150f;
        for(const joint of [48,149,263,301]) if(abs(a-joint)<7) {
            const p=a-joint+1.35*q*q;
            if(abs(p)<6.2) col=abs(p)>5?0x251b14:joint===301?strap(p,d,r):rope(mod(p,3.45)-1.72,d,1.8);
        }
        const ferrule=min(abs(a-16),abs(a-141),abs(a-270),abs(a-290));
        if(ferrule<2.43)col=light(strap(a,d,r),-40*bell(ferrule-2.24,0.54));
        if(abs(a-290)<3)col=pin(col,a-290,d+2,1.35);
    }
    return col;
}

// Evaluate a gently curved hem through the source silhouette's turning
// points. The two adjacent shapes use the same cloth and spar coordinates.
function hem(points,x) {
    for(let i=1;i<points.length;i++) {
        const [a,b,s]=points[i-1],[c,d,t]=points[i];
        if(x>c) continue;
        const f=(x-a)/(c-a),q=1-f;
        return b*q*q*(1+2*f)+d*f*f*(1+2*q)+(c-a)*f*q*(s*q-t*f);
    }
    return points.at(-1)[1];
}
const foot=[[0,7,5],[6,50,8],[18,133,3],[58,201,1.08],[110,237,0.38],
    [133,246,0],[161,218,-1.2],[214,191,-0.29],[309,176,-0.05],[343,177,0]];
const head=[[0,30,-0.57],[51,13,-0.24],[132,0,-0.066],[228,0,0.04],
    [302,8,0.22],[335,25,1],[349,58,4]];
const clew=[[0,30,0.25],[274,99,1.1],[301,128,0.92],[325,151,0.64],
    [338,117,-3.9],[350,58,-5]];

// A single projected ankh, including the counter in the gold embroidery.
// The upright and the foreshortened views use different local axes.
function emblem(x,y,front) {
    const u=front?x-113:x-181,v=front?y-143:y-25;
    const a=front?0.93*u-0.68*v:0.7*u+1.18*(v-4);
    const b=front?0.41*u+0.96*v:0.53*u-1.34*(v-4);
    const ring=hypot(a/(20-0.13*(b+28)),(b+31)/25);
    const loop=b<-1?min(1.11-ring,ring-0.49)*21:-20;
    const arm=min(35-abs(a),6+6*(a/35)**4-abs(b));
    const stem=min(44-b,b+15,7+8*clamp(b/44)**3-abs(a));
    return max(loop,arm,stem);
}

function sail(x,y,n,{noise,timber}) {
    const spread=n<4,front=n===0||n===3||n===4||n===7;
    const u=x+[0,0,132,116,0,0,140,116][n],v=y+[0,0,-4,48,0,0,36,48][n];
    const slope=front?0.5:0.25;
    const spar=front?6:spread?29:6;
    const d=v-slope*u-spar;
    const t=u*1.046;
    const width=front?5.55:5.0;
    // Short bight where the yard is lashed to the mast.
    if(front && u>120 && u<164 && d<-width) {
        const ring=hypot((u-143)*0.82,v-63);
        if(abs(ring-12)<2.23) return rope(ring-12,u+v,2.23);
    }
    if(u<1.5 || u>350) return -1;
    if(abs(d)<width && u>4 && u<347) {
        const band=mod(t-7,51);
        if(band<5.4) return rope(mod(band,2.7)-1.35,d,1.36);
        const c=light(0x7d4b2b,-48*(d/width)**2-24*d/width);
        return timber(c,u,d,71,0.64);
    }
    const weave=3*sin(3.57*u+sin(v/9))+2.8*cos(3.3*v)+11*(noise(u*1.4,v*1.5)-0.5);
    if(!spread) {
        const turn=mod(t-7,51);
        const puff=sin(PI*turn/51);
        const hemline=width+7.1+7.5*puff+1.1*sin(t/9);
        if(d<width||d>hemline||u<6||u>344) return -1;
        if(turn<5.4) return rope(mod(turn,2.7)-1.35,d,1.38);
        const f=(d-width)/(hemline-width);
        const crease=abs(f-0.6-0.12*sin(t/11));
        return light(0xdac3a7,weave+20*puff-82*(2*f-0.94)**2-50*bell(d-hemline,1.2)
            +11*cos(10*f+t*0.06)-24*bell(turn-6,2.3)-29*bell(crease,0.058)
            +19*bell(crease-0.12,0.069)-14*bell(turn-50,2.4));
    }
    const edge=front?min(hem(foot,u)-v,d-width)
        :min(v-hem(head,u),-d-width,348-u-0.008*(v-63)**2);
    if(!front && u>272 && v>97 && v<hem(clew,u) && d>width)
        return light(0x927566,weave-0.46*d-37*bell(hem(clew,u)-v,1.6));
    if(edge<0) return -1;
    const roll=front?0:clamp((u-309+9*cos((v-51)/23))/17);
    const along=(u+slope*v)/hypot(1,slope);
    const fold=sin(d*0.087+0.6*sin(along/66));
    // Gores billow between stitches. Gradually tighten the cloth at
    // the foot and the yard without resetting the phase at a frame join.
    const curve=clamp(edge/24);
    const panel=mod(along+2.1*fold+2.6*sin(d*0.032)+5.4*sin(u/67)*curve,34);
    const shade=clamp(abs(d)/(front?177:92));
    const crease=sin(0.27*d+0.48*sin(along/27));
    const pull=sin(0.18*along+0.54*cos(d/8)+0.054*d);
    const tension=bell(edge,27)*(19*pull-23*bell(pull+0.52,0.23));
    const value=weave+13*fold+5*crease+6*sin(along/16)-41*shade**3-42*bell(d,12)
        +tension+15*sin(PI*panel/34)-6-24*bell(panel-1,0.81)+16*bell(panel-2.4,0.86)
        -21*bell(panel-3.85,0.53)*clamp(4*sin(d*1.24));
    let c=light(mix(0xe5cda9,0x81614a,roll),value);
    c=mix(c,0x855431,clamp((noise(u/22,v/18)-0.63)*0.38));
    if(roll>0) c=light(c,-20*bell(roll-0.5,0.25));
    const gold=emblem(u,v,front);
    if(gold>-1.3)c=light(mix(0x6c3311,0xd79320,clamp(gold*0.61)),
        0.6*value+37*bell(gold-2.2,0.78)-25*bell(gold-3.5,0.47)
        +16*cos(u*0.16+v*0.06)+9*sin(2*v+u));
    if(edge<2.65)return light(rope(edge-1.325,u+v*0.68,1.38),0.32*value+9);
    return light(c,-31*bell(edge-2.9,0.96)+15*bell(edge-4.35,0.72)
        -34*bell(edge-5.94,0.6)*clamp(3.2*sin(u+v)));
}

export function deck(x,y,seed,pier,{noise,hash,timber,pin}) {
    const width=pier?25.6:16;
    const row=floor(y/width),k=mod(y,width);
    const board=seed%431+row;
    const seam=15+hash(board,71)*98;
    const u=x-seam,dist=min(k,width-k,abs(u)+0.12);
    const value=24*(hash(board,u<0?1:2)-0.5);
    const old=clamp((noise(x/29+row,y/21+board)-0.41)*1.72);
    const base=pier?mix(0x805028,0x987559,old):mix(0x98603d,0xad805b,old);
    let c=timber(light(base,value),x,k,board+(u>0?1:0),0.88);
    const gap=dist+0.43*(noise(x*0.41,y*0.46)-0.5);
    if(gap<0.86) return light(0x291a11,6*noise(x,y));
    const bright=dist===k||u>0&&dist===abs(u)+0.12;
    c=light(c,(bright?31:-25)*bell(gap-1.48,0.79));
    const check=abs(k-width*(0.4+0.28*hash(board,18))+0.42*sin(x*0.22));
    if(check<0.69 && abs(u)<17) c=light(c,-29*(1-abs(u)/17));
    const rivet=pier?1.17:0.95;
    const peg=(u,v)=>mix(c,pin(c,u,v,rivet),0.71);
    if(abs(u)<10) c=peg(abs(u)-4.5,k-width/2);
    if(pier) {
        const salt=clamp((noise(x/13+row,k/5)-0.36)*1.45);
        c=mix(c,light(0x907d66,14*(noise(x/7,k)-0.58)),salt*0.36);
        c=peg(min(x,128-x)-5.2,k-width/2);
    }
    return c;
}

// Stone paving on the raised Trinsic quay. The original cobbles are
// irregular polygons, with broad cool stones between warm limestone.
function flagstones(x,y,n,{hash,noise}) {
    const key=n%2*187;
    const dust=noise(x+43,y),pock=noise(x/2.7,y/2.7);
    const a=x+1.58*(pock-0.5)+3.9*(noise(x/12,y/13)-0.5);
    const b=y+1.35*(dust-0.5)+3.7*(noise(x/19,y/14)-0.5);
    let first=Infinity,second=Infinity,stone=0,face=0,next=0;
    for(let j=-1;j<=1;j++) for(let i=-1;i<=1;i++) {
        const col=floor(x/32)+i,row=floor(y/32)+j;
        const k=mod(col,4)+mod(row,4)*4+key;
        const dx=a-(col+0.22+hash(k,3)*0.58)*32;
        const dy=b-(row+0.22+hash(k,5)*0.58)*32;
        const dist=hypot(dx,dy);
        if(dist<first) {
            second=first;next=face;first=dist;face=dx+dy;stone=k;
        } else if(dist<second) {second=dist;next=dx+dy;}
    }
    const rim=(second-first)*0.5;
    const c=mix(0x77767a,0xb3a092,hash(stone,2));
    const lightness=(noise(x/10+stone,y/10)-0.5)*23+(dust-0.5)*19+(pock-0.5)*14;
    const rock=light(c,lightness+(face<next?36:-35)*bell(rim-2.1,1.02)-26*bell(rim,1.3));
    return mix(light(0x54483e,lightness),rock,clamp((rim-0.62)*1.62));
}

// The dock boards share their five courses with the lofts. Weathering
// is local to the exposed panels, with long splinters following the grain.
function dock(x,y,seed,tools) {
    const {noise,hash}=tools;
    const row=floor(y/25.6),v=mod(y,25.6),board=seed%431+row;
    let c=deck(x,y,seed,true,tools);
    const end=min(x,128-x),lip=min(v,25.6-v);
    if(lip<1.2||end<1.1)return light(c,-17);
    const wind=v+0.73*sin(x/13+board)+0.62*noise(x/6,v/3);
    const salt=clamp((noise(x/49+board,wind/9)-0.44)*2.45);
    const fibers=noise(x/12,wind*1.33)-0.5;
    const stain=noise(x/18+board,v/12);
    c=mix(c,light(0xab9b82,52*fibers),salt*0.43);
    c=light(c,24*fibers+17*(stain-0.5)-29*bell(end,2.7));
    const l=9+hash(board,39)*35;
    const split=wind-4-hash(board,x<64?67:68)*16;
    c=light(c,clamp(1-end/l)*(23*bell(split-0.94,0.58)-73*bell(split,0.67)));
    const rust=hypot((end-5.2)/3.9,(v-12.8)/4.2);
    return mix(c,0x422415,0.23*bell(rust-0.67,0.33));
}

// One-tile edging strips on bridge ramps use the same projected rise
// as the square quays. Keep the walking surface aligned to the hot spot.
export function pier(source,id,n,seed,tools) {
    const {timber,noise}=tools;
    const stone=id!==367&&id!==370,post=id===370||id===1016;
    const w=post||id===369?32:128,hgt=post||id===368?32:128;
    return (i,j)=>{
        const x=(i+0.5)/2-(source.left+1)*4+w+16;
        const y=(j+0.5)/2-(source.above+1)*4+hgt+16;
        const h=max(0,x-w,y-hgt),u=x-h,v=y-h;
        if(u<0||v<0||h>=16) return -1;
        if(!h) {
            if(stone) return flagstones(x,y,n,tools);
            if(!post) return dock(x,y,seed,tools);
            const a=x-15,b=y-17,r=hypot(a,b);
            const split=abs(a-0.42*b+0.35*sin(b));
            const edge=min(u,v,w-u,w-v);
            return light(0x95714d,15*sin(r*2.27+noise(a/5,b/6)*2)-58*bell(split,0.7)*(b>3)
                -51*bell(edge,1.8)+23*bell(edge-2.4,0.72)+28*(noise(a,b)-0.5));
        }
        const right=x-w>y-hgt,t=right?v:u;
        if(post && !stone && h>3 && h<10.7) {
            const ply=mod(h+0.019*t,3.85)-1.925;
            return light(rope(ply,t,2),right?-23:-5);
        }
        const shadow=clamp(h/15);
        const bloom=noise(t/7,h/3),salt=clamp((shadow-0.49)*2.25+bloom*0.66);
        const tone=stone?light(0x746a61,31*bloom+18*noise(x,y)-62*shadow)
            :timber(light(0x76421d,11*bloom-47*shadow),t,h,91);
        let col=mix(tone,light(0x38412c,25*noise(x,y)-14),salt*0.61);
        col=light(col,-31*bell(h,1.34)-43*bell(h-16,1.31)+(right?-9:0));
        if(stone) col=light(col,-28*bell(mod(t+3,32)-4,1.3));
        return col;
    };
}


// Preserve the exact cycle indices of the serpent eyes and the small
// jewels around the crown, including the displaced stones on frame 19.
function inlays(source,palette) {
    const gems=[];
    source.pixels.forEach((slot,i)=>{
        if(slot>=224&&slot!==255)gems.push({
            x:4*(i%source.w)+2,y:4*floor(i/source.w)+2,
            slot,color:palette.readUIntBE(slot*3,3)
        });
    });
    return gems;
}
function prow(s,x,y,n,{timber,noise},gems) {
    const a=(x+y)*0.707,d=(x-y)*0.707;
    const side=n%4===1||n%4===2;
    const key=2*floor(n/4)+Number(side);
    const tone=clamp((s.value-11)/147);
    const oak=mix(0x2a170e,0xd29b61,tone);
    let c=timber(oak,a,d+1.23*sin(a/13),key+48,0.62);
    if(n<8) {
        const groove=abs(d-2);
        c=timber(light(0x805137,17*sin(0.12*d)-42*clamp((groove-7)/14)),a,d,30);
        if(a<25) c=light(0x493026,20*sin(hypot(x-14,y-13)*2.23)-26*bell(a-24,1.4));
        if(abs(a-37)<5.4) c=strap(d,a-37,5.4);
        if(abs(a-55)<5.6)c=rope(mod(a-49,3.76)-1.88,d,1.91);
        c=light(c,-48*bell(min(x,y),2.51));
        c=light(c,33*bell(groove-8,1.3)-39*bell(groove-10,0.92));
    } else if(n<20) {
        // Carved scales turn around the curve of the animal's neck.
        const u=side?x:y,v=side?y:x;
        const bend=v-0.49*u+9*sin(u/29);
        const course=floor(bend/13);
        const sc=mod(u+course*8.7,17.4)-8.7;
        const lip=mod(bend,13)-10+0.053*sc*sc;
        const facet=19*bell(lip+1.85,1.37)-39*bell(lip,0.97);
        const face=n<12?(side?y>105:y<56):n>=16&&(side?x<97&&y>57:y<54);
        if(!face)c=light(c,facet*clamp(tone*1.54)+6*cos(sc*0.29));
        else c=light(c,8*cos(d/3+0.6*sin(a/7)));
        if(n>=16){
            // The original dark warm ramp (209..223) belongs to the
            // wooden neck. Only the neutral ramp is a metal casting.
            const steel=light(mix(0x27252a,0xe7ded2,s.value/208),
                19*bell(tone-0.62,0.09)+7*sin(d/2));
            c=mix(c,steel,clamp(s.dye*1.58-0.24));
            if(s.gold>0.18)c=mix(c,light(0xe4ad39,28*sin(x/4)-74*bell(s.gold-0.38,0.18)),
                clamp(1.84*(s.gold-0.18)));
        }
        for(const gem of gems){
            const X=x-gem.x,Y=y-gem.y,r=hypot(X,Y);
            if(r>4.8)continue;
            if(r<1.88)return gem;
            c=r<2.63?0x392417:r<3.83?light(0xb47929,-14*(X+Y)):0x482811;
        }
    }else{
        // Use the original light and dark bands to separate hair,
        // folded wings and the polished wood of the smaller carvings.
        const curl=d+3.8*sin(a/15)+2.2*noise(x/9,y/11);
        const line=mod(curl,5.8);
        if(n<24&&s.value<61)c=light(c,22*bell(line-1.8,0.76)-17*bell(line,1.1));
        else c=light(c,13*bell(tone-0.64,0.14)-14*bell(tone-0.21,0.09));
    }
    return mix(c,0x271910,s.edge*0.9);
}

function hold(x,y,{timber,pin}) {
    const a=abs(x-48),b=abs(y-48),r=max(a,b);
    if(r>34) {
        const [t,u]=a>b?[y,a]:[x,b];
        let c=timber(light(0x895130,-54*bell(u-35,1.6)+28*bell(u-45,1.3)
            -45*bell(u-48,1.45)-44*bell(a-b,0.71)),t,u,59);
        if(b>34&&abs(a-23)<5.73){
            c=strap(b,a-23,5.74);
            c=pin(c,a-23,b-42,1.41);
        }
        if(b>34&&y>48&&a<10&&b<44){
            const d=hypot(a,(b-38)*1.37);
            if(abs(d-6)<1.64)c=light(0xba8741,31*sin(x/5)-11*(d-6));
        }
        return pin(c,a-41,b-41,1.94);
    }
    const u=mod(x-14,9.7),v=mod(y-14,9.7);
    if(u>4.7&&v>4.7) return light(0x170f0c,5*sin(x));
    const bar=u<4.7,t=bar?u:v;
    let c=timber(bar?0x906040:0x68412b,bar?y:x,t,63,0.48);
    c=light(c,21*bell(t-1,0.6)-33*bell(t-4,1.2)-31*clamp((r-30)/4));
    if(bar && v<4.7) c=pin(c,u-2.3,v-2.3,0.74);
    return c;
}

function plank(s,id,n,x,y,{timber,pin,noise}) {
    const ramp=id===150;
    const t=id===984?x:y,u=id===984?y:x;
    const log=(id===923 || id===984) && n===0;
    const width=ramp?22.4:19;
    const k=mod(u,width),row=floor(u/width);
    const lightness=clamp((s.value-10)/138);
    const side=log?sin(u*PI/39):1;
    let c=timber(mix(0x261610,0xb4825a,lightness),t,u,21+row,1.1);
    if(!log) {
        c=light(c,26*bell(k-2.1,1)-47*bell(min(k,width-k),1.1));
        if(ramp) {
            const v=abs(t-70);
            c=light(c,16*(noise(u/4,t/25)-0.5)-24*bell(v-58,2));
            if(abs(v-58)<5.6)c=strap(u,v-58,5.6);
            c=pin(c,k-width/2,v-58,1.68);
            const grip=mod(t+7,26)-13;
            if(v<47&&abs(grip)<3.2)c=timber(light(0x946139,-11*grip),x,grip,33);
        }
    } else c=light(c,side*27-24);
    c=mix(c,0x706849,clamp((noise(t/10,u/9)-0.59)*2.8)*0.38);
    return mix(c,0x251a16,s.edge*0.81);
}

// The cast iron flukes, stock and eye share one diagonal shank.
function anchor(x,y) {
    const t=(x+y-20)*0.7071,d=(y-x)*0.7071;
    const ring=hypot(t,d),curve=69-0.021*d*d;
    let c=-1;
    if(abs(d)<3.55 && t>6 && t<69) c=strap(t,d,3.6);
    if(abs(t-15)<4 && abs(d)<26) c=light(0x87552b,-7*(t-15)+6*cos(2*t));
    if(abs(t-15)<4.6&&abs(abs(d)-21)<2.5)c=strap(d,t-15,4.6);
    if(abs(d)<4.44&&t>21&&t<32)c=rope(mod(t,3.6)-1.8,d,1.84);
    if(abs(t-15)<4.3 && abs(d)<4.3) c=light(0x977145,-7*d);
    if(abs(ring-6.5)<2.4) c=strap(0,ring-6.5,2.4);
    if(abs(d)<30 && abs(t-curve)<4) c=strap(d,t-curve,4);
    const a=abs(d);
    if(a>=22 && a<32 && t>41+abs(a-29)*1.45 && t<curve+3)
        c=light(0x534e49,33*bell(a-27,2)-32*bell(a-31,1.2)-2*(t-49));
    return c<0?c:light(c,4*sin(t*1.26+d*1.35)-13*bell(d-2.24,0.96));
}

function crate(x,y,{timber,pin}) {
    const h=max(0,x-65,y-33),a=x-h,b=y-h;
    if(a<0||b<0||h>22) return -1;
    if(h>0) {
        const t=x>65+h-0.01?b:a;
        if(h<5 || h>16) return timber(0x5e361a,t,h,133);
        return timber(t<6||t>59||abs(t-31)<3?0x87502b:0x382313,h,t,121);
    }
    let c=timber(0x89592c,x,y,101+floor(y/11));
    if(mod(y,11)<1.3) c=0x311d13;
    if(x<7||x>58)c=pin(timber(0x704122,y,x,24),abs(x-32.5)-29,abs(y-16.5)-12,1.7);
    // A loose coil of line laid on the lid.
    const r=hypot(x-32.5,(y-16.5)*1.46);
    const coil=mod(r-atan2((y-16.5)*1.46,x-32.5)*0.73,4.6);
    if(r>4&&r<20) c=coil>4.1?0x402510:rope(coil-2,atan2(y-16.5,x-32.5)*r,2.1);
    return c;
}

function ladder(s,id,x,y,{timber,pin}) {
    const [u,v]=id===705?[x,y]:[y,x];
    if(s.gold>0.25||s.dye>0.37) return rope(mod(u-0.32*v,5.8)-2.9,v,2.9);
    const c=timber(mix(0x321c11,0xb78455,s.value/145),u,v,35);
    const tread=light(c,-29*bell(v-6,1.56)+23*bell(v-8,1.1)-17*bell(v-38,1.51));
    return pin(mix(tread,0x271812,s.edge),mod(u,54)-14,mod(v,28)-16,1.83);
}

export function waterfront(source,id,n,seed,palette,tools) {
    if(id===665&&n<4)return horse(n,tools);
    if(id===203) return roadside(source,id,n,seed,palette);
    if([367,370,1014,1016].includes(id)) return pier(source,id,n,seed,tools);
    const sample=relief(source,palette,[775,781,665,791,1017].includes(id));
    const gems=id===665?inlays(source,palette):null;
    return (i,j)=>{
        const x=(i+0.5)*0.5,y=(j+0.5)*0.5;
        if(id===405) return hold(x,y,tools);
        if(id===199) return mast(x,y,tools);
        if(id===886) return anchor(x,y);
        if(id===804) return crate(x,y,tools);
        if(id===251) return sail(x,y,n,tools);
        const s=sample(i,j);
        if(!s) return -1;
        if([385,386,426,427].includes(id)) {
            const u=id<400?y:x,v=id<400?x:y;
            const h=max(0,v-31),t=u-h+0.9*tools.noise(u/4,v/6);
            const seam=mod(t+17,33)-16.5;
            const key=floor((t+17)/33);
            const flat=mix(0x837772,0xad9d8b,tools.hash(key,43));
            const grain=21*tools.noise(u/6+key,v/6)+18*tools.noise(u,v)-19;
            const worn=light(flat,grain-47*bell(seam,1.55)+23*bell(seam-2.4,0.96)
                -51*clamp(h/9)+0.24*(s.value-130)+25*bell(v-29,2.2));
            return mix(worn,0x302824,s.edge);
        }
        if(id===665) return prow(s,x,y,n,tools,gems);
        if(id===700) {
            const c=shipDeck(source,n,x,y,tools);
            return mix(c,0x351d11,s.edge*0.68);
        }
        if(id===150||id===923||id===984) return plank(s,id,n,x,y,tools);
        if(id===705||id===714) return ladder(s,id,x,y,tools);
        return hull(s,id,n,x,y,tools);
    };
}
