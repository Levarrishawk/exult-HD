// SPDX-License-Identifier: GPL-2.0-or-later
// Emotion's offerings and the sanctuary below the frozen pool.
import {bell,clamp,grain,noise} from './husbandry.mjs';
import {light,mix} from './portraits.mjs';
import {relief} from './relief.mjs';

const {abs,cos,hypot,min,max,sin,PI}=Math;
const live=(palette,c)=>({slot:c,color:palette.readUIntBE(3*c,3)});

// The high slots are moving colours on the Eye and the four stones.
// Keep each original glint registered, even where it meets the rim.
function offering(src,palette) {
    const ink=relief(src,palette),eye=src.id===519;
    const gems=[0x66b367,0xf3c241,0xc45494,0x337ad2];
    return (i,j,c)=>{
        if(c===255)return -1;
        // A solitary rim pixel can have too little coverage for relief.
        if(c>=224&&(i&7)===(j&7)&&((i&7)===0||(i&7)===4))return live(palette,c);
        const s=ink(i,j);
        if(!s)return palette.readUIntBE(3*c,3);
        const x=(i+.5)/8,y=(j+.5)/8;
        if(eye) {
            // The lens is set diagonally between two lapis rails.
            const u=x-y-6,v=y-7;
            const r=hypot(u,1.08*v);
            const cut=abs(u);
            if(c>=224) {
                const rim=abs(r-3.86);
                if(rim<.32||r<1.23||abs(u+.52*v+1.5)<.28)return live(palette,c);
                const arc=hypot(u-1.24,v+.77);
                const crescent=clamp(4*(arc-3.25))*clamp(4*(3.53-r));
                const sky=mix(0x362365,0x9854c2,clamp(.77-.12*r+.17*cos(v)));
                const silver=mix(sky,0xf4eafa,crescent);
                return light(silver,46*bell((r-2.7)/.18)+36*bell((arc-2.57)/.17)
                    -39*bell((r-4.42)/.25)+35*bell((u+v+4)/.8));
            }
            const rail=cut>4.7&&cut<8&&y>4&&y<11;
            const base=mix(s.color,rail?0x275ca5:0xae8958,rail?.38:.16);
            const polish=33*bell((cut-6.18)/.23)-23*bell((cut-6.76)/.3);
            return light(base,.6*s.slope-36*s.edge+(rail?polish:13*cos(2.7*(x+y))));
        }
        const u=x-src.w*.5,v=y-src.h*.5;
        const r=hypot(u,v*1.13),d=max(abs(u),abs(v),.72*(abs(u)+abs(v)));
        if(c>=224&&(r>3.16||abs(u+.53*v)<.42))return live(palette,c);
        const cut=abs(abs(u)-abs(v));
        const colour=mix(s.color,gems[src.n-10],.48);
        const facet=(abs(u)>abs(v)?-u:-v)*11;
        return light(colour,facet+30*bell((cut-.31)/.18)+74*bell(hypot(u+1.27,v+1.43)/.64)
            +35*bell((d-2.46)/.2)-59*bell((d-2.86)/.22)-43*s.edge+.25*s.slope);
    };
}

// The six gold-veined poses move the tongue and the inlay. Keep the
// relief in statue space and follow the original gold cells in each pose.
function serpent(src,palette) {
    const model=relief(src,palette);
    return (i,j,c)=>{
        const s=model(i,j);
        if(!s)return c===255?-1:palette.readUIntBE(3*c,3);
        const x=(i+.5)/8,y=(j+.5)/8;
        if(y>46&&x<24)return light(mix(s.color,0x9e643e,.45),.38*s.slope-35*s.edge);
        const glint=clamp(((s.color>>16)-(s.color&255)-12)/58);
        const metal=mix(0x9c550a,0xffec8b,clamp((s.lum-50)/139));
        const bronze=mix(mix(s.color,0x362639,.19),metal,glint*.78);
        const patina=10*(noise(.72*x,.72*y)-.5);
        let detail;
        if(x<24&&y>24) {
            const eye=hypot((x-15.8)*.86,y-30.55+.23*(x-15.8));
            if(eye<1.53) {
                const pupil=clamp(12*(abs(x-15.8)-.2));
                const iris=mix(0x21140e,0xfeb645,pupil);
                return light(iris,105*bell(hypot(x-15.4,y-30)/.28)
                    -118*bell((eye-1.36)/.25)+42*bell((eye-.93)/.15));
            }
            const brow=y-30.1+.56*(x-15.8)-.098*(x-16.3)**2;
            const lip=y-35.46-.08*x+.41*sin(x*.38);
            const jaw=y-43.7+.72*(x-12.3);
            const crest=bell((x-11.2-.18*(y-25))/.54);
            detail=42*bell((brow+.96)/.48)-45*bell((brow+.49)/.32)
                -57*bell(lip/.29)+35*bell((lip+.51)/.29)
                +crest*37*bell((y-30)/4)-32*bell(jaw/.32)
                -32*bell(hypot(x-4.12,y-32.5)/.62);
        } else {
            const u=x+.28*y+.81*cos(y*.28),v=y-.28*x+.86*sin(x*.19);
            const row=Math.round(v/2.67),arc=v-row*2.67-abs(sin(u*.71+row*PI/2));
            detail=(19*bell((arc+.33)/.2)-26*bell(arc/.2))*clamp(s.lum/48);
        }
        const shine=glint*(34*bell(sin(x*.88+y*.48)/.25)+15);
        return light(bronze,patina+detail+shine+.61*s.slope-30*s.edge);
    };
}

// Blur the snow coverage separately from the masonry. Scattered pale
// flecks gather into drifts while the courses underneath stay sharp.
function snowCover({pixels,w,h}) {
    const mask=Float32Array.from(pixels,c=>c===15||c>=73&&c<=76?1:0);
    const tmp=new Float32Array(w*h);
    for(let pass=0;pass<3;pass++) {
        for(let p=0;p<mask.length;p++) {
            const x=p%w;
            tmp[p]=.25*(mask[x?p-1:p]+2*mask[p]+mask[x<w-1?p+1:p]);
        }
        for(let p=0;p<mask.length;p++)
            mask[p]=.25*((tmp[p-w]??tmp[p])+2*tmp[p]+(tmp[p+w]??tmp[p]));
    }
    return (x,y)=>{
        x=min(w-1,max(0,x-.5));y=min(h-1,max(0,y-.5));
        const i=Math.floor(x),j=Math.floor(y),dx=x-i,dy=y-j;
        const row=v=>mask[v*w+i]*(1-dx)+mask[v*w+min(w-1,i+1)]*dx;
        return row(j)*(1-dy)+row(min(j+1,h-1))*dy;
    };
}

function stone(src,palette) {
    const model=relief(src,palette);
    const snow=src.id===463||src.id===727?snowCover(src):null;
    const lit=src.id===728&&src.n===1;
    return (i,j,c)=>{
        if(c===255)return -1;
        const s=model(i,j);
        if(!s)return palette.readUIntBE(3*c,3);
        const x=(i+.5)/8,y=(j+.5)/8;
        const chisel=noise(x*.56+y*.26,y*1.34)-.5;
        const grit=grain(i,j)-.5;
        const seam=sin(.91*x-1.43*y+3.3*chisel);
        const cut=light(mix(s.color,0x594452,.16),.76*s.slope-43*s.edge
            +21*chisel+13*grit-16*bell((seam+.36)/.22));
        if(snow) {
            const coat=snow(x,y)+.13*chisel+.09*(noise(.43*x,.25*y)-.5);
            const depth=clamp((coat-.16)*3.4);
            const tint=mix(0x8ca1cb,0xf6fbff,clamp(.24+coat-.15*sin(.54*y+.23*x)));
            const ice=light(tint,7*grit+24*bell((coat-.38)/.06)
                +.24*s.slope-32*s.edge+22*bell((grit-.49)/.016));
            return light(mix(cut,ice,depth*clamp(s.lum/89)), -31*bell((coat-.17)/.047));
        }
        if(!lit)return cut;
        const u=x-27-.87*(y-21),v=y-21;
        const r=hypot(.84*u,v);
        const glow=bell(r/7.4);
        const wave=sin(r*2.65+chisel);
        const fire=mix(0x538424,0xfeff8e,clamp(glow+.17*wave));
        const green=clamp((((s.color>>8)&255)-(s.color&255)-25)/80);
        return light(mix(cut,fire,.16*glow+.62*green),glow*(14*wave+25));
    };
}

function gold(src,palette) {
    const model=relief(src,palette);
    return (i,j,c)=>{
        if(c===255)return -1;
        const s=model(i,j);
        if(!s)return palette.readUIntBE(3*c,3);
        const x=(i+.5)/8,y=(j+.5)/8;
        const sheen=sin(x*.47-y*.32);
        const gilding=mix(0x692712,0xffdd56,clamp((s.lum-30)/149));
        let v=.57*s.slope-41*s.edge+26*sheen+7*(grain(i,j)-.5);
        if(src.id===898) {
            const line=min(abs(y-9.21),abs(y-1.44),abs(x-26.13));
            v+=42*bell(line/.22)-32*bell((line-.44)/.25);
            if(x>2&&x<25&&y>1.8&&y<8.9) {
                const braid=abs(y-5.4)-1.59*sin(x*.87);
                v+=44*bell((braid+.32)/.23)-51*bell(braid/.26);
            }
        } else v+=52*bell((sheen-.83)/.12);
        return light(mix(s.color,gilding,.44),v);
    };
}

export function emotionShape(src,palette) {
    const {id,n}=src;
    if(id===519&&n===0||id===209&&n>=10&&n<=13)
        return {surface:'solid',highColors:true,sample:offering(src,palette)};
    if(id===305&&n>=0&&n<=5)return {surface:'solid',sample:serpent(src,palette)};
    if(id===898&&n===1||id===688&&n===4)return {surface:'solid',sample:gold(src,palette)};
    if(id===463&&n>=10&&n<=15||id===727&&n===4||id===724&&n===0||id===728&&(n===1||n===2))
        return {surface:'solid',sample:stone(src,palette)};
    return null;
}
