// SPDX-License-Identifier: GPL-2.0-or-later
// The Blue Boar, workshops, laboratories and the mages' household items.
import {finish} from './monitor-interiors.mjs';
import {light,mix} from './portraits.mjs';
import {relief} from './relief.mjs';
import {bell,grain,nap} from './husbandry.mjs';

const {abs,floor,hypot,cos,sin,min,round,atan2,PI}=Math;
const repeat=(x,w)=>x-w*round(x/w);
const bevel=d=>21*bell((d-.28)/.18)-36*bell(d/.16);

// Rework the visible instruments as well as their alternate states.
// Keep the lyre (745.2) and Fawn's silver mirror (848.6) independent.
export function repaintMoonshade(id,n) {
    return id===689&&n<2 || id===690&&n===0 || id===692&&n<3 || id===745&&n===1 ||
        id===695&&n<12 || id===749&&n<32 || id===752&&n<2 || id===762&&(n===27||n===28) ||
        id===848&&n!==6&&n<9 || id===898&&n<3;
}

function instruments(src,palette) {
    const {id,n}=src,sample=relief(src,palette);
    return (i,j)=>{
        const s=sample(i,j);
        if(!s)return -1;
        const x=(i+.5)/8,y=(j+.5)/8;
        const shade=.32*s.slope-46*s.edge+7*(grain(i>>1,j>>1)-.5);
        if(id===689) {
            // Rotate keyboard and soundboard together. The two stored
            // views have different case lengths and leg placements.
            const a=n?y:x,b=n?x:y;
            if(a>=4&&a<24&&b>=21&&b<26) {
                const slot=floor((a-4)*.7),t=(a-4)*.7-slot;
                if(b<24.1&&slot>0&&slot%7!==3&&slot%7!==0&&t<.57)
                    return light(0x332631,17*sin(5*t)+12*cos(2*b));
                return light(0xffefce,bevel(t)+bevel(1-t)+bevel(26-b)-23*bell((b-21)/.75));
            }
            if(a>=9&&a<22&&b>5+.17*abs(a-12)&&b<14.6) {
                const wire=repeat(a,1.86);
                return light(0x6b351b,95*bell(wire/.18)+8*sin(5*b)-35*bell((wire-.24)/.23));
            }
            return light(mix(s.color,0x562918,.27),shade+8*sin(a*6+cos(b*.54))+bevel(b-19.6));
        }
        if(id===690) {
            const key=round((x-4)/3),u=x-4-3*key;
            const length=10-.95*key;
            if(key>=0&&key<=6&&abs(u)<1.16&&y<length) {
                const bolt=hypot(u,y-1.57);
                if(bolt<.48)return light(0x755732,55*bell((u+.15)/.19)-43*bolt);
                return light(0xeee2c2,bevel(1.16-abs(u))+bevel(length-y)-14*u+4*cos(7*u));
            }
        }
        if(id===745) {
            // Expose the room between the strings of the harp.
            const d=min(x-3.2,16-x,y-x-1.8,30-y-x);
            if(d>0) {
                const t=repeat(y,1.59);
                return abs(t)<.19?light(0xf2dfac,-115*t):-1;
            }
            return light(mix(s.color,0xad6214,.24),shade+27*cos(1.65*(x+y))+bevel(-d));
        }
        if(id===692) {
            const [a,b]=n===1?[5-x,16-y]:n===2?[14-x,14-y]:[x-5.2,13.1-y];
            const u=n===1?a:(a-b)*Math.SQRT1_2,v=n===1?b:(a+b)*Math.SQRT1_2;
            const d=hypot(u,v-1.55);
            if(d<1.9)return d<1.31?0x2d1516:light(0xd09448,25*cos(11*atan2(u,v-1.55)));
            if(v>3.5&&v<13.6&&abs(u)<1.23) {
                const wire=repeat(u,.67);
                return light(0x532b1a,115*bell(wire/.13)+31*bell(repeat(v,1.5)/.13));
            }
            return light(s.color,shade+11*sin(6*u+.41*v));
        }
        return light(s.color,shade);
    };
}

function clock(src,palette) {
    const sample=finish(src,palette,'wood');
    return (i,j,c)=>{
        const base=sample(i,j,c);
        if(base===-1)return -1;
        const x=(i+.5)/8,y=(j+.5)/8;
        // The dial lies on the vertical face. Undo its projection
        // before placing the hour marks, leaving the pendulum free.
        const a=(src.n>=6?y:x)-12.5,b=(src.n>=6?x:y)-11.8;
        const u=(a-b)/4.3,v=b/2.28,d=hypot(u,v);
        if(d>1.34)return light(base,6*sin(4.4*(x-y)+cos(x*.5)));
        if(d>1)return light(0xe0a53c,bevel((d-1)*3)-48*v);
        const tick=abs(repeat(atan2(v,u),PI/6));
        if(d>.74&&tick<.066 || abs(u)<.059&&v<0&&v>-.78 ||
           abs(u+v*.94)<.102&&u>0&&u<.46)return 0x271a23;
        return light(d<.19?0x9c6221:0xf8e3b3,-20*v-30*bell((d-1)/.16));
    };
}

function laboratory(src,palette) {
    const {id,n}=src,sample=relief(src,palette);
    return (i,j,c)=>{
        if(c>=224&&c<255)return {slot:c,color:palette.readUIntBE(c*3,3)};
        const s=sample(i,j);
        if(!s)return -1;
        const x=(i+.5)/8,y=(j+.5)/8;
        const shade=.42*s.slope-37*s.edge+8*(grain(i>>1,j>>1)-.5);
        if(id===762) {
            // The two dismantled automatons lie head to foot on the
            // benches. The second drawing only reverses the rows.
            const a=x,b=n===27?y:src.h-y;
            const metal=mix(s.color,0x667596,.27);
            const d=hypot(a-11.5,b-4.5);
            if(d<3.22) {
                const eye=hypot(abs(a-11)-1.12,b-4.5);
                if(eye<.61)return eye<.39?0x9edfea:0x1a2535;
                return light(metal,shade+bevel(abs(b-3.38))-22*bell((b-6.2)/.25));
            }
            const arch=hypot(a-11.6,.82*(b-13.5));
            return light(metal,shade+bevel(abs(arch-3.2))+23*cos(1.28*(a-b)));
        }
        if(id===848) {
            const u=(x+y-24)*.71,v=(x-y-2)*.71;
            const d=hypot(u/14.6,v/5.44);
            if(d<1&&n%3!==2) {
                const gleam=bell((x-1.8*y+8)/2.4)+.58*bell((x-1.8*y+12)/.75);
                return light(mix(s.color,0xa8bcdf,.56),63*gleam-25*v/5-47*bell((d-.96)/.06));
            }
            return light(s.color,shade+bevel((d-1)*5)+13*cos(3.7*u));
        }
        if(id===752) {
            if(n===0&&x>2&&x<11&&y>1&&y<7) {
                const r=min(x-2,11-x,y-1,7-y);
                const pattern=cos((x-y)*2.44)+cos((x+y)*2.44);
                return light(0xb56e1f,bevel(r)+bevel(r-1)+18*pattern);
            }
            return light(s.color,shade+11*sin(6*x+y));
        }
        if(n===28||n===29) {
            const t=repeat(x-y-1.3,4);
            if(y<5&&abs(t)<1.56)return light(s.color,shade+52*bell((t+.72)/.29)-21*t);
            return light(s.color,shade+7*cos(5*y+.6*x));
        }
        const shine=bell(sin(.76*x+.33*y)/.29);
        if(c>=118&&c<134||c===15)return light(s.color,shade+45*shine-14*cos(2.46*(x-y)));
        return light(s.color,shade+63*shine+13*cos(y*1.5));
    };
}

const fittings=new Map([
    [188,['cloth',2,3]],[243,['wood',2,3,4,5,6,7,8]],[338,['glass',16]],
    [340,['glass',10]],[404,['paint',3,4]],[409,['paint',14]],[481,['metal',3]],
    [483,['cloth',2,3,4]],[587,['cloth',2,3,4,5,6]],[641,['metal',14,17,21,22,23,24,25,30]],
    [646,['metal',2,3]],[649,['glass',0,1,2,3,4,5,7,8,9,10,11,12,13]],
    [653,['cloth',3,4,5,6,7,8,9,10,11,12]],[671,['paint',12,13,14,15,16,17]],
    [697,['wood',2,3,4,5]],[718,['stone',5,6,8,9,10,11]],[719,['wood',4]],
    [741,['wood',0,4,5]],[786,['wood',0]],[797,['paint',4,6,7,8,10,11,12,13,14,15]],
    [810,['metal',7,8]],[812,['metal',2]],[825,['glass',0,9]],[827,['cloth',0]],
    [898,['stone',0,1,2]],[944,['metal',6,7]],[984,['wood',5]]
]);

// The original encounter eggs use boars, ratmen and nagas. Follow the
// hair and tail ramps through the turns, including the prone frames.
function encounter(src,palette) {
    const sample=relief(src,palette),naga=src.id===846;
    return (i,j,c)=>{
        const s=sample(i,j);
        if(!s)return -1;
        const x=(i+.5)/8,y=(j+.5)/8;
        const u=.71*(x-y),v=.71*(x+y);
        const shade=.46*s.slope-45*s.edge+7*(grain(i>>1,j>>1)-.5);
        if(naga&&c>=163&&c<=174) {
            const row=floor(v/1.62),a=repeat(u+.83*row,1.66);
            const d=repeat(v+.87*a*a,1.62);
            return light(mix(s.color,0x45642a,.18),shade+bevel(d)+12*cos(3*a));
        }
        if(!naga||c>=178&&c<192) {
            const locks=nap(.86*u+.32*sin(.78*v),.66*v);
            const fur=src.id===329?0x743d21:src.id===382?0x766251:0x2e1514;
            return light(mix(s.color,fur,.17),shade+locks+6*cos(12*u+sin(v)));
        }
        return light(s.color,shade);
    };
}

export function moonshadeInterior(src,palette) {
    const {id,n}=src;
    const solid=sample=>({sample,surface:'solid',highColors:true});
    if(id===329||id===382||id===846)return {sample:encounter(src,palette),actor:true};
    if(repaintMoonshade(id,n)) {
        if(id===695)return solid(clock(src,palette));
        if([689,690,692,745].includes(id))return solid(instruments(src,palette));
        if(id!==898)return solid(laboratory(src,palette));
    }
    const entry=fittings.get(id);
    if(!entry?.includes(n))return null;
    const surface=id===338||id===825?'lit':id===188||id===483?'ground':'solid';
    return {sample:finish(src,palette,entry[0]),surface,highColors:true};
}
