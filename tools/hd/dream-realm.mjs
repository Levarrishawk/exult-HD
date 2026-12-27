// SPDX-License-Identifier: GPL-2.0-or-later
// Gorlab and the Realm of Dreams. Only reuse reviewed poses and terrain
// when build-si also confirms their bounds, indices and translucency.
import {dreamLedge} from './dream-terrain.mjs';
import {relief} from './relief.mjs';
import {finish} from './monitor-interiors.mjs';
import {remainsBrush} from './remains.mjs';
import {light,mix} from './portraits.mjs';
import {noise,clamp,bell,surface,finish as skin} from './husbandry.mjs';
import {sharedActor} from './shared-actors.mjs';
import {bubbles} from './coast.mjs';

const {abs,cos,sin,hypot,min,max,floor}=Math;
export function dreamPeer(id,n) {
    if(id===63&&n===16)return [48,0];
    if(n>=16&&n<=31&&(id===55&&n!==16&&n!==24||
        id===58&&![16,17,20,21].includes(n)||id===61&&![18,19,23].includes(n)))return [id,n-16];
    if(id===335&&n>=1&&n<=5)return [335,n+1];
    if(id===335&&n>=6&&n<=12)return [334,[0,1,3,4,5,6,6][n-6]];
    if(id===203&&(n===11||n===12))return [915,n-10];
    if(id===869&&n===9)return [255,0];
    if(id===899&&n===6)return [347,0];
    if(id===987&&n===5)return [992,0];
    if(id===230&&n<30&&![13,14,15,28].includes(n))return [229,n];
    if(id===793&&[1,3,4,5,7,8,11,16].includes(n))return [466,n===4||n===5?n+3:n];
}

// A six-frame pulse in each of five colors. The blue circles contract
// by one source pixel per frame, including two changes of sheet size.
function pulse(src,palette) {
    const {w,h,n}=src;
    if(n>=18&&n<24)return (i,j)=>{
        const r=hypot((i+.5)/8-w/2,(j+.5)/8-h/2);
        if(r>w/2)return -1;
        const d=(r+n-18+.46)%6;
        const rim=bell((d-.72)/.61);
        const band=(1-clamp((d-.72)/3.91))*clamp(d*2.1);
        return mix(0x010116,0x477dff,clamp(.83*rim+.56*band)*clamp(r*1.36));
    };
    const read=relief(src,palette);
    const glow=[0x9affb3,0xffe990,0xffab54,null,0xf89ffb][floor(n/6)];
    return (i,j,c)=>{
        const s=read(i,j);
        if(!s)return c===255?-1:palette.readUIntBE(c*3,3);
        const x=(i+.5)/8-w/2,y=(j+.5)/8-h/2;
        const ray=bell((x-.45*y)/.78)+bell((y+.45*x)/.78);
        const core=bell(hypot(x,y)/(3.5+.92*cos(n*1.047)));
        return light(mix(s.color,glow,.22*core+.09*ray),
            .31*s.slope+core*(51+58*ray)-32*s.edge+6*cos(.8*x-.49*y+n));
    };
}

// Preserve the scattered sparks, with a steady base under both red
// and cold blue flames. Follow the original moving tongue at each lift.
function fire(src,palette) {
    const flame=relief(src,palette),cold=src.n>=6;
    return (i,j,c)=>{
        const s=flame(i,j);
        if(!s)return c===255?-1:palette.readUIntBE(c*3,3);
        const x=i/8-src.left,y=j/8-src.above;
        const turbulence=noise(.32*(x-y),.23*y+src.n);
        const flow=x-y+2.9*turbulence+.74*sin(.54*y+3*turbulence);
        const wisp=noise(.79*flow,.17*y-src.n);
        const t=clamp((s.lum-(cold?106:37))/164+.26*(turbulence-.5)+.37*(wisp-.5)-.14*s.edge);
        const color=cold?mix(0x414bde,0xe6fbff,t):t<.57?
            mix(0xb41e0d,0xff7b12,t/.57):mix(0xff7b12,0xfff398,(t-.57)/.43);
        return light(mix(color,s.color,.16),58*bell((wisp-.66)/.08)*t+.31*s.slope);
    };
}

function crystal(src,palette) {
    const pane=relief(src,palette);
    return (i,j,c)=>{
        const s=pane(i,j);
        if(!s)return -1;
        const x=(i+.5)/8,y=(j+.5)/8;
        if(src.n>=2) {
            const grain=noise(1.7*x,1.7*y);
            const crack=sin(.72*x+.37*y+3*noise(.42*x,.33*y)+.31*grain);
            return light(s.color,.66*s.slope+24*(grain-.5)+21*bell((crack-.21)/.14)
                -35*bell(crack/.12)-41*s.edge);
        }
        // Cut the intact gem lengthwise, then repeat the refraction on
        // shorter planes in the shards. Preserve live color on the bevels.
        const u=x-.45*y,v=y-.13*x;
        const span=src.n===0?9:4;
        const a=(u+span*3)%span/span,b=(v+span*2)%(span*.6)/(span*.6);
        const cut=min(a,1-a,b,1-b);
        if(c>=224&&c!==255&&((!(i&7)&&!(j&7))||cut<.039))
            return {slot:c,color:palette.readUIntBE(3*c,3)};
        const tint=cut===b?0x97eaff:cut===a?0x2787dd:cut===1-a?0x1650a4:0x052563;
        const glint=bell((a+b-1)/.046)+.7*bell((a+b-.86)/.025);
        const edge=clamp((s.lum-12)/61);
        return light(mix(s.color,tint,.48*edge),edge*(36*glint+51*bell((cut-.042)/.022)
            +29*(b-a))+.18*s.slope-39*s.edge);
    };
}

// The projection on Siranush's floor is assembled from four corners,
// four edge strips and a field. Keep the warp continuous across joins.
function carpet(src,palette) {
    const sample=relief(src,palette);
    return (i,j,c)=>{
        const s=sample(i,j),x=i*.5,y=j*.5;
        const thread=6*sin(2.65*x)*cos(2.68*y)+4*sin(1.57*y);
        if(c===26||c===27) {
            const grain=cos(.3927*x)*cos(.3927*y);
            return light(0x92102c,grain*9+thread+5*(26-c));
        }
        const base=s?.color??palette.readUIntBE(3*c,3);
        return light(mix(base,0xc8872f,.23),thread+14*cos(.79*(x-y))+.4*(s?.slope??0));
    };
}

function encounter(src) {
    const worm=src.id===763,arm=src.id===915;
    const body=surface(src,c=>{
        if(c===0)return 2;
        if(arm)return c>=163?3:c<=10?1:4;
        if(worm)return c===25?4:c>=160?3:c>=118?5:1;
        return c>=209?5:c>=151?3:c>=126&&c<=131?6:1;
    },c=>{
        if(arm)return c>=163?(172-c)/9:c<=10?(11-c)/5:.52;
        if(worm)return c>=160?(176-c)/11:c>=118?(133-c)/15:(79-c)/4;
        return c>=209?(222-c)/13:c>=151?(162-c)/11:c>=140?(147-c)/7:c>=126?(133-c)/9:.56;
    });
    return (i,j)=>{
        const s=body(i,j);
        if(!s)return -1;
        const x=(i+.5)/8,y=(j+.5)/8,t=clamp(s.shade);
        let c=0x181319;
        if(arm) {
            const glint=bell((t-.73)/.13);
            if(s.mat===3) {
                const froth=noise(.76*x,.76*y);
                c=light(mix(0x50632f,0xf5f7bf,t),54*(froth-.5)+41*bell((froth-.47)/.074));
            }
            else if(s.mat!==2)c=light(s.mat===4?0xe3a978:mix(0x4a2011,0xf8ca50,t),
                41*glint+9*sin(2.8*(x+y)+1.36*cos(.77*x)));
        } else if(worm) {
            if(s.mat!==2)c=s.mat===4?0xe33d2a:s.mat===3?mix(0x204125,0x9fbc53,t):
                mix(0x161c64,0xbcdffb,t);
            c=light(c,14*cos((src.n<16?y:x)*3.28)+21*bell((t-.67)/.18));
        } else if(s.mat!==2) {
            c=s.mat===6?0x342f39:s.mat===5?0xdcc1a4:s.mat===3?
                mix(0x433636,0xddd5c5,t):mix(0x321a0c,0xba782d,t);
            c=light(c,12*sin(1.87*(x-y)+.6*cos(y))+9*cos(4.3*x));
            if(src.n>=16&&src.n<=26) {
                const u=(x-4.2-y+5)*.707,v=(x-4.2+y-5)*.707;
                const socket=hypot(abs(u)-.91,1.4*(v+.15));
                c=light(c,37*bell((socket-.67)/.16)-83*bell(socket/.59));
                if(socket<.42)c=socket<.14?0xfec25f:0x2a1514;
                if(abs(u)<1.04&&v>1.01&&v<1.53-.19*u*u)
                    c=cos(u*15)<-.44?0x42271d:0xf8dbb0;
            }
        }
        return skin(c,s);
    };
}

const materials=[
    ['stone',[[255,2],[203,11,12],[203,18],[998,2],[899,6],[869,9],[782,0,5],
        [387,2],[973,2],[974,2],[854,12],[854,15],[854,17],[687,3],[687,6],
        [826,0,1],[544,10],[544,16],[634,3],[828,20],[738,0],[845,20],[345,3],[371,3],
        [346,8],[439,9],[359,9],[331,16],[777,18],[418,8,9],[418,3],[724,0],[202,5],
        [411,14],[463,10,15],[155,7]]],
    ['wood',[[370,20],[987,5],[987,10],[225,0,30],[471,0,30]]],
    ['cloth',[[222,6,17]]],
    ['metal',[[997,16,17],[871,21],[614,0,5],[305,0,11],[688,0,5],[709,0,4]]],
    ['fur',[[161,5],[161,11],[238,0,11]]],
    ['paint',[[794,24]]]
];

export function dreamShape(src,palette) {
    const {id,n}=src;
    if(id===194&&n<=30)return {sample:dreamLedge(src,palette),surface:'ground'};
    if(id===335&&n>0&&n<=12)return {sample:bubbles(src),tint:true};
    if(id===289&&n<12)return {sample:fire(src,palette),surface:'lit'};
    if(id===726&&n<30)return {sample:pulse(src,palette),surface:'lit'};
    if(id===727&&n<5)return {sample:crystal(src,palette),surface:n<2?'lit':'solid'};
    if(id===380&&n>=1&&n<=9) {
        // 246 is a transform on the scene behind the wall. Frame zero
        // contains only that transform and stays in the original painter.
        return {surface:'clear',sample:(i,j,c)=>c>=234&&c<=238?
            {slot:c,color:palette.readUIntBE(c*3,3)}:-1};
    }
    if(id===187&&n<13)return {sample:carpet(src,palette),surface:'ground'};
    if(id===230) {
        const sample=n%16>=14?finish(src,palette,'paint'):sharedActor(src,229,n,palette);
        return {sample,actor:true};
    }
    if(id===312||id===763||id===915)return {sample:encounter(src)};
    if(id===400&&n===17||id===414&&n===11||id===402&&[8,18,20].includes(n))
        return {sample:remainsBrush(src,id,n,palette,noise),surface:'spirit'};
    for(const [material,keys] of materials) {
        if(!keys.some(([shape,lo,hi=lo])=>id===shape&&n>=lo&&n<=hi))continue;
        return {sample:finish(src,palette,material),surface:id===161?'roof':'solid',highColors:true};
    }
    return null;
}
