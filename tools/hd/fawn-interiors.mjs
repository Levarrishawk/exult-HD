// SPDX-License-Identifier: GPL-2.0-or-later
// Fawn's public rooms, workshops and household fittings.
import {architectureBrush} from './architecture.mjs';
import {light,mix} from './portraits.mjs';
import {finish} from './monitor-interiors.mjs';
import {relief} from './relief.mjs';
import {bell,grain} from './husbandry.mjs';

const {abs,cos,sin,hypot,min,max,floor}=Math;
const mod=(x,d)=>x-d*floor(x/d);
const rim=d=>29*bell((d-1)/.83)-43*bell(d/.82);
const weave=(x,y)=>4*cos(2.68*x)*sin(2.76*y)+7*(grain(floor(x),floor(y))-.5);

// Each counter section occupies two tiles. Open edges on the blue baize
// meet the neighbouring frame, including on the two short corner pieces.
// Read the border from the dye, so that the pattern can turn either way.
function counter(src,palette) {
    const {pixels,w}=src,wood=finish(src,palette,'wood');
    const blue=c=>c>=82&&c<=86;
    return (i,j,c)=>{
        if(c===255)return -1;
        const x=(i+.5)/2,y=(j+.5)/2;
        if(!blue(c)) {
            const color=wood(i,j,c);
            if(color<0||!c)return color;
            const z=max(x,y)-64;
            if(z<0)return light(mix(color,0x936236,.36),12*sin((x+y)*.91));
            const t=min(x,y)-z,d=min(t-7,57-t,z-6,26-z);
            return light(color,rim(d)+rim(d-3)*.46-16*bell(z/6));
        }
        let d=16;
        const p=(j>>3)*w+(i>>3);
        for(const [step,dist] of [[1,4-x%4],[-1,x%4],[w,4-y%4],[-w,y%4]]) {
            for(let a=0;a<3;a++) {
                if(abs(step)===1&&floor((p+(a+1)*step)/w)!==(j>>3))break;
                const ink=pixels[p+(a+1)*step];
                if(ink===undefined||ink===255)break;
                if(!blue(ink)){d=min(d,dist+4*a);break;}
            }
        }
        const a=abs(mod(x,32)-16),b=abs(mod(y,32)-16);
        const stitch=bell((a+b-14)/.92),flower=bell((hypot(a-3,b-3)-2.6)/1.04);
        const base=abs(d-3)<.76?0xc79a56:0x1b2b68;
        return light(base,weave(x,y)+8*cos((x-y)*Math.PI/16)+16*stitch+19*flower-21*bell(d/2));
    };
}

// Keep the clipped feet, soft corners and folds hanging off the round
// tables. Project the check pattern down the skirt of the cloth.
function gingham(src,palette) {
    const wood=finish(src,palette,'wood');
    return (i,j,c)=>{
        if(c===255||!c||c<15)return wood(i,j,c);
        const x=(i+.5)/2-47,y=(j+.5)/2-47;
        const z=max(0,(x+y-Math.sqrt(max(0,2*46*46-(x-y)**2)))/2);
        const pleat=sin((x-y)*.31+.07*z);
        const u=x-z+.11*z*pleat,v=y-z+.13*z*pleat+z*1.16;
        const band=t=>min(1,max(0,.5+2.5*cos(t*Math.PI/8)));
        const a=band(u),b=band(v);
        const dye=mix(mix(0xfff0d4,0xe48d78,a),mix(0xe48d78,0xaf2330,a),b);
        const cloth=light(dye,weave(u,v)+min(z/6,1)*(17*pleat-28)-.55*z);
        const edge=wood(i,j,c);
        return edge<0?-1:mix(cloth,edge,.28*bell((hypot(x-z,y-z)-48)/2));
    };
}

function inlay(src,palette) {
    const {id,n,w,h,hash}=src;
    const square=id===633,gold=n===5||square;
    const table=architectureBrush(src,square?5:2,hash,id,palette);
    return (i,j)=>{
        const c=table(i,j);
        if(c<0)return -1;
        const x=(i+.5)/2,y=(j+.5)/2,a=min(x,w*4-30-x),b=min(y,h*4-30-y);
        const d=min(a,b)-(square?17:10);
        if(d<0) {
            if(!gold||min(a,b)<2)return c;
            return light(0xd69a32,.76*((c>>16)-115)+14*cos(.29*(x+y)));
        }
        const u=x-w*2+15,v=y-h*2+15;
        const check=mod(floor(u/10)+floor(v/10),2);
        const diamond=abs(abs(u)+abs(v)-10);
        const border=abs(d-4);
        const pin=hypot(a-(square?21:14),b-(square?21:14));
        const metal=border<.76||pin<2.5||square&&diamond<1.3;
        const base=metal?0xf6d16c:square?0x245d31:gold?0xeab43e:0x1c347d;
        return light(base,weave(x,y)+11*check+rim(d)+12*cos((u-v)*Math.PI/10)-7*(pin<1));
    };
}

function joinery(src,palette) {
    const {id,n}=src,slab=id===1003&&n===1;
    const wood=finish(src,palette,slab?'stone':'wood');
    return (i,j,c)=>{
        const base=wood(i,j,c);
        if(base<0||c===255)return base;
        const x=(i+.5)/2,y=(j+.5)/2;
        if(id===679) {
            if(c>=122&&c<=127)return light(mix(base,0x636673,.41),25*sin(1.57*(x-y)));
            return light(base,8*cos(x*.74+.96*sin(y*.12))+rim(min(x,40-x,y,128-y)-6));
        }
        if(id===1003&&n===3)return base;
        const shelf=id===858||id===919;
        const u=id===858?y:x,v=id===858?x:y;
        const a=min(u,(shelf?152:80)-u),b=min(v,(shelf?36:144)-v);
        const d=min(a,b);
        if(d<2)return base;
        const gilt=n===5||id===1003&&n===2;
        const accent=gilt?0xffdf82:0xbb8e53;
        if(abs(d-6)<.8||hypot(a-7,b-7)<2.1)return light(accent,15*cos(v*.71));
        const rings=7*sin(v*1.41+1.82*sin(.075*u+.26*v));
        const patina=slab?8*cos(.12*x+.21*y+sin(.23*x)):rings;
        return light(base,rim(d-2)+rim(d-8)*.53+patina);
    };
}

function gilded(src,palette) {
    const sample=relief(src,palette);
    return (i,j,c)=>{
        const s=sample(i,j);
        if(!s)return -1;
        const x=(i+.5)/2,y=(j+.5)/2;
        const sheen=bell(sin(.092*x+.046*y)/.36);
        const shade=.49*s.slope-32*s.edge;
        if(c>0&&c<15) {
            const metal=mix(0x64330d,0xffdf69,min(1,s.lum/213));
            const engraving=abs(mod(x+y,16)-8)+abs(mod(x-y,16)-8);
            return light(metal,shade+39*sheen+rim(engraving-6)*.63);
        }
        if(c>=90&&c<=97)return light(s.color,shade+weave(x,y)+9*sin(x*.47+.17*y));
        return light(s.color,shade+5*cos(.83*x+.16*y));
    };
}

function canvas(src,palette) {
    const {id}=src,paint=relief(src,palette);
    return (i,j,c)=>{
        if(c>=224&&c<255)return {slot:c,color:palette.readUIntBE(3*c,3)};
        const s=paint(i,j);
        if(!s)return -1;
        const x=(i+.5)/2,y=(j+.5)/2;
        const u=id===821||id===293||id===837&&src.n>=8?x:y;
        const v=x+y-u;
        const frame=c>0&&c<15||c>=136&&c<148;
        const glint=bell(sin(.077*u+.13*v)/.32);
        const brush=sin(1.72*u+1.23*cos(.48*v)+sin(.72*u+.26*v));
        return light(s.color,.46*s.slope-39*s.edge+(frame?9*brush+21*glint:
            weave(x,y)+6*brush+4*cos(1.74*v+.42*u)));
    };
}

// The other fittings share Monitor's material brushes. High palette
// slots in the glassware and desk ornaments remain live in the engine.
const fittings=new Map([
    [760,['glass',0,1,2,3,4,5,7,9]],[848,['glass',6]],[268,['glass',6,7,8]],
    [682,['glass',12,13,14,15,16,17,18,19]],[628,['metal',1,3,7,9,11,12,13,16,17]],
    [675,['metal',22,23,24,25,26,27]],[948,['metal',6]],[336,['metal',4,5,16]],
    [543,['shield',1,2]],[578,['shield',0,1,2]],[442,['stone',1,2]],
    [657,['cloth',12,13]],[678,['cloth',12,13]],[851,['cloth',9,10]]
]);

export function fawnInterior(src,palette) {
    const {id,n}=src;
    const solid=sample=>({sample,surface:'solid',highColors:true});
    if(id===847&&n>=15&&n<=29)return solid(counter(src,palette));
    if(id===847&&n===30||id===518&&n===26)return solid(gilded(src,palette));
    if(id===847&&n===31)return solid(finish(src,palette,'stone'));
    if(id===633&&n===3)return solid(gingham(src,palette));
    if(id===633&&n===6||(id===890||id===971)&&(n===4||n===5))return solid(inlay(src,palette));
    if(id===890&&n===6)return solid(finish(src,palette,'wood'));
    if((id===858||id===919)&&(n===4||n===5)||id===679&&n===1||id===1003&&n>=1&&n<=3)
        return solid(joinery(src,palette));
    if(id===292&&(n>=4&&n<8||n>=12&&n<20||n===21))return solid(gilded(src,palette));
    if(id===837&&n<16||id===282&&n>=4&&n<17||id===821&&(n===1||n>=4&&n<13)||
       id===849&&[4,5,8,9,11].includes(n)||id===293&&[4,7,8,9,11,12].includes(n))
        return solid(canvas(src,palette));
    const entry=fittings.get(id);
    return entry?.includes(n)?solid(finish(src,palette,entry[0])):null;
}
