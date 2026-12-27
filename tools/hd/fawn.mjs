// SPDX-License-Identifier: GPL-2.0-or-later
// Fawn gatehouse, temple, canals and courtyard.
import {architectureBrush} from './architecture.mjs';
import {fawnStone,carving} from './fawn-stone.mjs';
import {wilderness} from './wilderness.mjs';
import {finish} from './monitor-interiors.mjs';
import {fawnInterior} from './fawn-interiors.mjs';
import {light,mix} from './portraits.mjs';
import {relief} from './relief.mjs';
import {bell,clamp,grain,noise} from './husbandry.mjs';

const {abs,min,sin,cos,floor,hypot}=Math;
const mod=(x,m)=>x-floor(x/m)*m;
const rim=d=>25*bell((d-1.55)/.78)-47*bell(d/.88);

export function fawnPeer(id,n) {
    // SI omits four flat roof corners before the five edge trims.
    if(id===156&&n>=11&&n<=15)return [156,n+4];
    if(id===745&&n===2)return [691,0];
    if(id===919&&n===6)return [846,0];
    // The guard and three retreating tentacle poses moved in SI.
    if(id===381&&n<32)return [485,n];
    if(id===536&&n>=27&&n<=29)return [536,n-16];
    if(id===268&&n>=3&&n<=5)return [268,n-3];
    if(id===292&&n===20)return [331,10];
    if(id===657&&n===14)return [849,2];
    if(id===682&&n===5)return [682,9];
    if(id===675&&n===21)return [159,0];
}

// The lower drawbridge leaf slopes the opposite way from the one used
// at the Britannian gatehouse. Each plank has a fastener at either end.
export function slopingDrawbridge(src,palette) {
    const sample=relief(src,palette);
    return (i,j)=>{
        const s=sample(i,j);
        if(!s)return -1;
        const x=(i+.5)/2,y=(j+.5)/2;
        const a=x-y+3,board=floor(a/32),u=mod(a,32);
        const end=min(y,136-y),v=y*Math.SQRT2;
        const b=grain(board,24),r=grain(i>>1,j>>1)-.5;
        const knot=hypot(u-7-b*16,.41*(v-41-98*b));
        const grainLine=u+.93*sin(.081*v+board)+1.42*noise(u*.14,v*.031)+9*bell(knot/5.2);
        const streak=sin(1.56*grainLine)+.6*sin(2.98*grainLine+.15*v);
        const d=min(u,32-u);
        let color=light(mix(0x71503b,0xb78462,b),11*streak+17*r+rim(d)+rim(end)
            -41*bell(knot/2)-39*s.edge-17*bell((d-3)/.83));
        const pin=hypot(u-16,(end-13)*1.3);
        if(pin<4)color=light(0x615953,rim(3.6-pin)+20*r+31*bell((pin-1.8)/.8));
        return mix(color,s.color,.24);
    };
}

// Top and bottom leaves are independent objects five lifts apart.
// Use the common projection for both. Preserve the lock, arch and hinge
// silhouettes as the door changes between closed and open states.
function doors(src,palette) {
    const sample=relief(src,palette);
    const {n,left,above}=src;
    return (i,j,c)=>{
        const s=sample(i,j);
        if(!s)return -1;
        const x=(i+.5)/2-4*left,y=(j+.5)/2-4*above;
        const t=x-y,along=y-(n>=16?80:0);
        const wear=grain(i>>1,j>>1)-.5;
        const shade=12*wear+.34*s.slope-38*s.edge;
        if(c>=118&&c<=133) {
            const bead=bell((mod(t+7,36)-18)/2.2);
            return light(mix(0x535153,s.color,.62),shade+36*bead+16*cos(y*.84));
        }
        if(c<=14&&c!==0)
            return light(s.color,shade+23*bell(sin(t*.39)/.3));
        const knot=noise(t*.14,.029*along);
        const vein=t+.93*sin(.09*along+.24*t)+2*knot;
        const fibre=sin(vein*1.92)+.53*cos(vein*3.5);
        const board=mod(t+2,24);
        const oak=light(mix(0x391f1b,0xbd8650,clamp(s.lum/186)),
            26*(knot-.5)+9*fibre+.74*rim(min(board,24-board)));
        return light(mix(s.color,oak,.64),shade);
    };
}

// Iron uprights, a small cap and a limestone foot. Use the same post
// for both states so the lantern does not shift when it is lit.
function lantern(x,y,s,lit,c) {
    const z=(x+y)*.5,u=(x-y)*Math.SQRT1_2;
    const texture=grain(floor(x),floor(y))-.5;
    if(z>59&&z<102&&abs(u)<8.2)
        return light(0x383a42,36*bell((u+2.2)/1.42)-24*bell((abs(u)-5)/1.8)+
            11*texture+rim(z-62)+rim(z-97)-29*s.edge);
    if(z>97)return light(s.color,14*texture+rim(abs(u)-12)+.48*s.slope-32*s.edge);
    if(lit&&c>=1&&c<=15)return light(0xffca52,59*bell((u+4)/12)+17*sin(z*.32));
    const d=min(abs(x-3),abs(y-3),abs(x-38),abs(y-38));
    const shine=bell((u-1)/2);
    return light(mix(s.color,0x373949,.26),21*shine+rim(d)+.34*s.slope-33*s.edge+7*texture);
}

// Let the original RLE painter apply the transforms to the water and
// panes beneath the object. Exclude the commands from the relief kernel
// as well as the output, so yellow palette placeholders never bleed in.
function translucent(src,palette) {
    const clean={...src,pixels:src.pixels.map(c=>c>=240?255:c)};
    const base=carving(clean,palette);
    const sample=relief(clean,palette);
    return (i,j,c)=>{
        if(c>=240&&c<255)return -1;
        if(src.id===153) {
            const s=sample(i,j);
            if(!s)return -1;
            if(c>=192&&c<=199||s.color%256>(s.color>>16)+12) {
                const blue=mix(0x31819c,0xedffff,clamp((s.lum-68)/170));
                return light(blue,22*sin((i+j)*.24)+.38*s.slope-19*s.edge);
            }
            return base(i,j);
        }
        const s=sample(i,j);
        if(!s)return -1;
        const x=(i+.5)/2,y=(j+.5)/2;
        if(src.id===889)return lantern(x,y,s,false,c);
        const sheen=bell(sin((x-y)*.36)/.41);
        return light(s.color,.42*s.slope-29*s.edge+23*sheen+7*cos(x*.92+y*.71));
    };
}

function lamp(src,palette) {
    const sample=relief(src,palette);
    return (i,j,c)=>{
        const s=sample(i,j);
        if(!s)return -1;
        const x=(i+.5)/2,y=(j+.5)/2;
        if(src.id===526)return lantern(x,y,s,true,c);
        const brass=22*bell(sin((x-y)*.34)/.37);
        const flame=sin(.55*x+.43*y+noise(x*.2,y*.23));
        const base=c>0&&c<=15?mix(0xff9418,0xfff9bf,clamp(s.lum/246+.18*flame)):s.color;
        return light(base,brass+.3*s.slope-27*s.edge);
    };
}

// Gold braid and velvet on the raised dais. The fitted rugs continue
// over the turned edge, where exposed stone still shows at the corners.
function carpet(src,palette) {
    const sample=relief(src,palette);
    return (i,j,c)=>{
        const s=sample(i,j);
        if(!s)return -1;
        const x=(i+.5)/2,y=(j+.5)/2;
        const nap=6*cos(x*2.8)*sin(y*2.91)+8*(grain(i>>1,j>>1)-.5);
        const shade=nap+.36*s.slope-39*s.edge;
        if(c>0&&c<14||c>=136&&c<=142)
            return light(mix(0xc99527,s.color,.61),shade+24*sin((x+y)*1.14));
        if(c>=81&&c<=98) {
            const a=abs(mod(x,32)-16),b=abs(mod(y,32)-16);
            const motif=bell((a+b-13)/1.4)+bell((hypot(a-4,b)-3)/1.27);
            return light(src.id===190?0x521639:0x1d3266,shade+17*motif);
        }
        return light(s.color,shade);
    };
}

// The flowering plants, wall panels and balcony floors.
const fittings=new Map([
    [999,['paint',8,9]],[411,['wood',0,1]],
    [388,['wood',8]],[513,['wood',5]]
]);

export function fawnShape(src,palette) {
    const {id,n,hash}=src;
    const paint=(shape=id,frame=n)=>architectureBrush(src,frame,hash,shape,palette);
    const solid=sample=>({sample,surface:'solid'});
    const stone=fawnStone(src,palette);
    if(stone)return solid(stone);
    if(id===908&&[4,6,12,13,14].includes(n)||id===966&&(n===8||n===9))
        return {sample:paint(),surface:'roof'};
    if(id===515) {
        if(n===3)return solid(slopingDrawbridge(src,palette));
        if(n===0||n===2)return solid(paint(id,0));
        if(n>=4&&n<=7)return solid(finish(src,palette,'wood'));
    }
    if((id===246||id===516)&&n<32&&n%4!==3)return solid(doors(src,palette));
    if(id===153&&n<12||id===889&&(n===6||n===7)||id===841&&n===1)
        return {sample:translucent(src,palette),surface:id===153?'glass':'clear'};
    if(id===526&&(n===6||n===7)||id===992&&n<12)return {sample:lamp(src,palette),surface:'lit'};
    if(id===190&&n<13||id===269&&n>=13&&n<20)return {sample:carpet(src,palette),surface:'ground'};
    if(id===684&&n===1||id===222&&n<6)return solid(paint());
    if(id===310&&(n===5||n===6)||id===297&&n===1)
        return solid(wilderness(src,id,n,hash,palette));
    const entry=fittings.get(id);
    if(entry?.includes(n))return {...solid(finish(src,palette,entry[0])),highColors:true};
    return fawnInterior(src,palette);
}
