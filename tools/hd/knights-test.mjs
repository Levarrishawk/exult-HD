// SPDX-License-Identifier: GPL-2.0-or-later
// The mountain above Monitor, the Test chambers and the roads into the woods.
import {cliffBrush,stoneBrush,summitCorner} from './mountains.mjs';
import {marshPlant} from './wetlands.mjs';
import {wilderness} from './wilderness.mjs';
import {light,mix} from './portraits.mjs';
import {relief} from './relief.mjs';
import {bell,clamp,grain,noise,oval} from './husbandry.mjs';

const {abs,cos,floor,hypot,max,min,sin}=Math;
const rim=d=>29*bell((d-1.1)/.74)-39*bell(d/.81);
const mod=(x,n)=>x-n*floor(x/n);
const live=(palette,c)=>({slot:c,color:palette.readUIntBE(3*c,3)});

// As elsewhere, the builder checks the decoded pixels and origins.
export function trialPeer(id,n) {
    if(id===327&&n===6)return [327,0];
    if(id===641&&n===16)return [641,25];
    if(id===296&&n===1)return [298,0];
}

// Capital, shaft and plinth overlap along the direction of lift. Follow
// the source silhouette so sight lines past each of the thirteen pillars
// in the fountain room remain open at both ends of the row.
function pillar(src,palette) {
    const sample=relief(src,palette),{n}=src;
    const shafts=[0x30292b,0x8c2426,0x762359,0x334396,0xcbd4e1,0xd3c7b5,0xd3c7b5,0xd3c7b5];
    return (i,j)=>{
        const s=sample(i,j);
        if(!s)return -1;
        const x=(i+.5)/2,y=(j+.5)/2,z=(x+y)*.5;
        const u=(x-y)*.7071, r=abs(u),grit=grain(i>>1,j>>1)-.5;
        const d=min(x,y,44-x,44-y);
        if(d>0) {
            const p=noise(x*.16,y*.16)-.5;
            const border=abs(d-6);
            const color=n===0?0x75644a:n===1||n===4?0xa8a7a4:n===5?0xd3c4ae:0x918a88;
            return light(color,15*p+9*grit+rim(d)+rim(border-1.2)+
                (min(x,y)<min(44-x,44-y)?26:-31)*bell((d-3)/2.2)-39*s.edge);
        }
        const end=min(max(x,y)-44,109-min(x,y));
        if(end<6.7||z>100) {
            const base=n===0?0xb69148:n>=5?0xb7a18c:0x818a9d;
            return light(base,27*sin(end*.85)+rim(end-5.3)+.18*s.slope+
                (u>0?18:-27)+8*grit-62*s.edge);
        }
        const side=clamp((15-r)/5);
        const flute=mod(u+3,6)-3;
        const veins=noise(.1*x,.16*y)+.12*sin(.33*x);
        const ink=n>=5?mix(shafts[n],0x827970,bell((veins-.48)/.053)*.45):shafts[n];
        return light(ink,(u>0?12:-35)+9*grit+rim(abs(flute)-.88)*side*.53+
            24*bell((u-3)/4)-25*bell(end/10)-68*s.edge-24*(1-side));
    };
}

// A green hanging with diagonal gold embroidery. Undo the projection
// before laying out the repeat, then shade the gold with the same folds.
function hanging(src,palette) {
    const sample=relief(src,palette);
    return (i,j)=>{
        const s=sample(i,j);
        if(!s)return -1;
        const v=(i+.5)/2,u=(j-i)/2+2;
        const fold=sin(u*.24+.34*sin(v*.097)),a=u+.81*fold;
        const edge=min(a,108-a,v,88-v);
        const x=mod(a,34)-17,y=mod(v,32)-16;
        const diamond=abs(x)*.82+abs(y);
        const braid=min(abs(diamond-8.2),abs(diamond-12.5),abs(abs(y)-.55*abs(x))+.85);
        const thread=5*cos(2.67*v)+4*sin(2.39*a)+8*(grain(i>>1,j>>1)-.5);
        const gold=light(0xd5a74c,29*cos(.77*y+.53*x)+22*bell((v-26)/18));
        const cloth=mix(0x063420,0x288142,.55+.34*fold);
        const stitch=edge<5?abs(edge-3.5):braid;
        const c=mix(cloth,gold,clamp(2.13-stitch));
        return light(c,thread+12*fold-38*s.edge-19*bell((stitch-2)/.8));
    };
}

// Keep the hewn block distinct from the smaller fragments around it.
// Its two long facets meet on a chipped ridge in the original drawing.
function monolith(src,palette) {
    const sample=relief(src,palette);
    return (i,j)=>{
        const s=sample(i,j);
        if(!s)return -1;
        const x=(i+.5)/8,y=(j+.5)/8;
        const chip=noise(x*1.16,y*1.16)-.5;
        const plane=noise(x*.21,y*.27)-.5;
        const fault=noise(.17*x+.03*y,.09*y+.11*plane);
        const band=sin(.46*y-.21*x+.77*plane);
        const slope=max(0,x-25);
        const top=min(x,y,50-x,50-y);
        const ridge=y-25-slope*.85-.58*chip;
        const shade=18*chip+16*plane+6*band+10*(grain(i>>1,j>>1)-.5);
        const fissure=bell((fault-.39+.046*chip)/.018)*bell((x-23)/11);
        const base=mix(0x938375,s.color,.46);
        return light(base,shade-48*clamp(ridge+.6)+rim(-3*ridge)+rim(3*top-3)-
            29*fissure-34*s.edge-14*bell((x-25)/.74)*clamp(y-25));
    };
}

// The flamer changes bounds as the jet expands. Work from the nozzle
// registration to keep the white core in place during the full sequence.
function flame(src,palette) {
    const sample=relief(src,palette);
    return (i,j,c)=>{
        const s=sample(i,j);
        if(!s)return -1;
        if(c===0)return 0x231719;
        const x=(i+.5)/8,y=(j+.5)/8-src.above;
        const heat=noise(.55*x,.85*y)-.5;
        const wave=sin(x*.94+heat*3);
        // The first two-pixel jet sits ten pixels above the hotspot.
        const core=bell((y+9.35+.27*wave)/1.16)*bell((x-9)/21);
        const t=clamp((s.lum-86)/169+heat*.27+.42*core-.2*s.edge);
        const fire=t<.56?mix(0xb03917,0xffaa2a,t/.56):mix(0xffaa2a,0xfffde7,(t-.56)/.44);
        return light(mix(fire,s.color,.22),s.slope*.18+15*heat);
    };
}

function relic(src,palette) {
    const sample=relief(src,palette),{id,n}=src;
    return (i,j,c)=>{
        if(c>=224&&c<255)return live(palette,c);
        const s=sample(i,j);
        if(!s)return -1;
        const x=(i+.5)/8,y=(j+.5)/8;
        const grit=grain(i>>1,j>>1)-.5;
        const shade=12*grit+.42*s.slope-40*s.edge;
        if(id===479&&n<=1&&y<9) {
            const d=hypot((x-5.35)*1.14,y-5.36);
            const line=sin(3.7*d+sin(2.2*y));
            const bone=mix(0x50301e,0xf8d99e,clamp((s.lum-7)/154+.14*line));
            return light(bone,shade+34*bell((d-4.4)/.38)-24*bell((d-3.6)/.31));
        }
        if(id===797) {
            const line=mod(4*y,6)-3;
            return light(s.color,shade+19*cos(2.6*x)-21*bell(line/.63)*oval(x-3.6,y-7,2,4));
        }
        if(id===240) {
            const xgrain=noise(.38*x,.3*y)-.5;
            return light(s.color,shade+22*xgrain+11*grit+9*sin((x+y)*1.41+xgrain));
        }
        const highlight=bell(sin(.86*x+.51*y)/.29);
        return light(s.color,shade+highlight*(id===415?9:33));
    };
}

export function trialShape(src,palette,frame) {
    const {id,n,hash}=src;
    const solid=sample=>({surface:'solid',sample});
    if(id===183&&n===5)return solid(summitCorner(frame,id,n,palette));
    if(id===931&&n===0)return solid(cliffBrush(src,id,n,hash,palette));
    if(id===327&&n>=6&&n<=11||id===321&&n===9)
        return {sample:marshPlant(src,id,id===327?n-6:n,hash,palette)};
    if(id===314&&n>=18&&n<=22)return {sample:wilderness(src,id,n,hash,palette)};
    if(id===331&&n===11||id===201&&n>=13&&n<=20||id===202&&n===6)
        return solid(stoneBrush(src,id,n,hash,palette));
    if(id===785&&n<=7)return solid(pillar(src,palette));
    if(id===293&&n===3)return solid(hanging(src,palette));
    if(id===894&&n===6)return solid(monolith(src,palette));
    if(id===159&&n>=1&&n<=16)return {surface:'lit',sample:flame(src,palette)};
    if(id===200&&(n===1||n>=6&&n<=11)||id===296&&n>=1&&n<=3||id===479&&n<=3||
       id===797&&n===5||id===415&&n>=21&&n<=26||id===546&&n>=15&&n<=16||
       id===240&&n<=16||id===965&&n<=2||id===641&&n===16)
        return {surface:id===965?'lit':'solid',sample:relic(src,palette),highColors:true};
    return null;
}
