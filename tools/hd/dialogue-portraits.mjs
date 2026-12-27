// SPDX-License-Identifier: GPL-2.0-or-later
import {existsSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

// Exult averages a 2x2 sample group into one dialogue pixel. Keep one
// diagonal for skin detail and the other for the Guardian's four original
// translucent inks. The two thresholds give each pair a midtone. Even in
// the brightest part of an eye the world must show through.
function guardianInk(x,y,r,g,b,fallback) {
    if((x&1)===(y&1))return fallback(r,g,b);
    const high=x&1;
    if(r<(high?175:95))return 253; // umber
    if(g<(high?115:60))return 251; // red
    return b<(high?164:108)?248:254; // gold and white
}

// Match local paintings only to the exact registered source. A checkout
// without personal artwork can still build from the original game files.
export function paintedPortrait(src,name,hash,fallback) {
    const path=new URL('../../.hd-work/portrait-art/'+name+'-'+hash+'.rgba',import.meta.url);
    if(!existsSync(path))return null;
    const width=src.w*8,height=src.h*8;
    const colors=readFileSync(path);
    assert.equal(colors.length,width*height*4,name+' sample dimensions');
    const indexed=Buffer.alloc(width*height,255);
    const guardian=name==='face277_0'&&hash==='5e90923a';
    // Lord British's four magenta pixels mark a ribbon on the mantle.
    // Follow its painted highlights so the original block of live ink
    // doesn't sit over the new beard and ermine.
    const ribbon=name==='face23_0'&&src.pixels.includes(247);
    // Alagner's pink rim light follows the upper outline of his hair.
    const halo=name==='face246_0'&&src.pixels.includes(245);
    // Kissme's two cycling pixels are her irises. Track the painted tilt
    // and keep the pupils, catchlights and blue wing in full color.
    const eyes=name==='face151_0'&&src.pixels.includes(228);
    // The mirror and the two identical close-ups use Exult's eight fire
    // inks. Follow the orange tongues, leaving the white cores painted.
    const fire=(name==='face290_0'||name==='face290_1'||name==='face289_1')&&src.pixels.includes(232);
    const mirror=name==='face290_0';
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
        const k=y*width+x,p=k*4;
        if(colors[p+3]<128){
            colors.fill(0,p,p+4);
            continue;
        }
        const r=colors[p],g=colors[p+1],b=colors[p+2];
        if(guardian){
            indexed[k]=guardianInk(x,y,r,g,b,fallback);
            // hd_color encodes pure black as opaque index 0. A nonzero
            // carrier keeps a live shadow index intact until restore_cycles.
            if(indexed[k]>=224&&!(r|g|b))colors[p]=1;
            colors[p+3]=255;
            continue;
        }
        const highlight=ribbon&&y>=47*8&&y<51*8&&x>=13*8&&x<19*8&&r>g+45&&b>g+24&&b>r*.5;
        const rim=halo&&y>=28&&y<104&&x>=19&&x<279&&r>=220&&b>=185&&r>g+30&&b>g+30;
        const iris=eyes&&b>r+50&&b>g+25&&b>95&&
            ((x>=143&&x<=153&&y>=152&&y<=159)||(x>=193&&x<=204&&y>=146&&y<=154));
        const flame=fire&&x>=81&&x<333&&y>=130&&r>235&&g>88&&g<194&&b<52&&g>b+55&&
            (mirror ? y<316&&(y<171||x<127||x>288) : y<160&&(x<116||(y<136&&(x<156||x>278))));
        // Stagger the phase along each rising strand and across its gradient.
        indexed[k]=flame?232+(Math.floor(y/4+x/11+g/45)&7):
            highlight?247:rim?245:iris?228:fallback(r,g,b);
        colors[p+3]=255;
    }
    return {width,height,indexed,colors};
}

// Original-art fallback for unpainted portraits.
const {min,max,exp,round,sqrt}=Math;
const taps=[];
for(let v=-6;v<=6;v+=2)for(let u=-6;u<=6;u+=2)
    taps.push([u,v,exp(-(u*u+v*v)/16)]);
const clamp=(v,hi)=>max(0,min(hi,v));
export function dialoguePortrait({w,h,pixels},palette){
    const scale=8,width=w*scale,height=h*scale;
    const indexed=Buffer.alloc(width*height,255),colors=Buffer.alloc(width*height*4);
    const at=(x,y)=>clamp(y,h-1)*w+clamp(x,w-1);
    const source=Array.from(pixels,k=>{
        const r=palette[k*3],g=palette[k*3+1],b=palette[k*3+2];
        return {r,g,b,k,gray:k===255?0:(.299*r+.587*g+.114*b)};
    });

    // Estimate stroke directions with a structure tensor. Include the
    // silhouette so that black ink and empty space are distinct edges.
    const grad=source.map((p,i)=>{
        const x=i%w,y=i/w|0;
        function delta(a,b){
            if(a.k===255||b.k===255)return 176*((a.k!==255)-(b.k!==255));
            return a.gray-b.gray;
        }
        const u=delta(source[at(x+1,y)],source[at(x-1,y)]);
        const v=delta(source[at(x,y+1)],source[at(x,y-1)]);
        return [u*u,v*v,u*v];
    });
    const tensor=source.map((p,i)=>{
        let a=0,b=0,c=0;
        for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++){
            const t=grad[at(i%w+x,(i/w|0)+y)],weight=exp(-.74*(x*x+y*y));
            a+=weight*t[0];b+=weight*t[1];c+=weight*t[2];
        }
        const len=sqrt((a-b)**2+4*c*c),coherence=len/(a+b+2500);
        const angle=.5*Math.atan2(2*c,a-b),u=Math.cos(angle),v=Math.sin(angle);
        // More reach along consistent brush strokes. At intersections
        // shorten the support to retain individual highlights and pupils.
        const across=.5/(.541-.195*coherence)**2,along=.5/(.541+.23*coherence)**2;
        return [across*u*u+along*v*v,across*v*v+along*u*u,2*(across-along)*u*v];
    });

    for(let j=0;j<height;j++)for(let i=0;i<width;i++){
        // UI transform inks are commands, not paint. Preserve their
        // footprint exactly and keep them out of the color interpolation.
        const slot=pixels[Math.floor(j/scale)*w+Math.floor(i/scale)];
        const k=j*width+i;
        if(slot>=224&&slot!==255){
            indexed[k]=slot;
            palette.copy(colors,k*4,3*slot,3*slot+3);
            colors[k*4+3]=255;
            continue;
        }
        const x=(i+.5)/scale-.5,y=(j+.5)/scale-.5,px=Math.floor(x),py=Math.floor(y);
        const tx=x-px,ty=y-py;
        const a=tensor[at(px,py)],b=tensor[at(px+1,py)],c=tensor[at(px,py+1)],d=tensor[at(px+1,py+1)];
        const interp=k=>(1-ty)*((1-tx)*a[k]+tx*b[k])+ty*((1-tx)*c[k]+tx*d[k]);
        const xx=interp(0),yy=interp(1),xy=interp(2);
        let r=0,g=0,blue=0,total=0,alpha=0,peak=0,key=255;
        let coarse=0,norm=0;
        for(let v=py-2;v<=py+3;v++)for(let u=px-2;u<=px+3;u++){
            const dx=u-x,dy=v-y,q=dx*dx*xx+dx*dy*xy+dy*dy*yy;
            if(q>11)continue;
            const weight=exp(-q),p=source[at(u,v)];
            if(p.k>=224&&p.k!==255)continue;
            alpha+=weight;
            if(p.k===255)continue;
            total+=weight;
            if(weight>peak){peak=weight;key=p.k;}
            r+=weight*p.r;g+=weight*p.g;blue+=weight*p.b;
            const wider=sqrt(weight);
            norm+=wider;coarse+=wider*p.gray;
        }
        if(!total||total<.5*alpha)continue;
        r/=total;g/=total;blue/=total;
        // Recover local contrast in luminance only, with a soft ceiling
        // to avoid bright rims where a gold frame meets dark blue paint.
        const detail=.299*r+.587*g+.114*blue-coarse/norm;
        const lift=detail*.28/(1+Math.abs(detail)/30);
        indexed[k]=key;
        colors[k*4]=clamp(round(r+lift),255);
        colors[k*4+1]=clamp(round(g+lift),255);
        colors[k*4+2]=clamp(round(blue+lift),255);
        colors[k*4+3]=255;
    }
    // Apply a small, bounded unsharp mask on the high-resolution
    // luminance. Exclude transparent corners and live palette commands.
    const copy=Buffer.from(colors);
    for(let j=0;j<height;j++)for(let i=0;i<width;i++){
        const k=j*width+i;
        if(indexed[k]>=224)continue;
        const q=k*4;
        let luma=0,wgt=0;
        for(const [u,v,t] of taps){
            const d=4*(clamp(j+v,height-1)*width+clamp(i+u,width-1));
            if(indexed[d/4]>=224)continue;
            wgt+=t;luma+=t*(.299*copy[d]+.587*copy[d+1]+.114*copy[d+2]);
        }
        const diff=.299*copy[q]+.587*copy[q+1]+.114*copy[q+2]-luma/wgt;
        const boost=15*Math.tanh(diff*.162);
        for(let c=0;c<3;c++)colors[q+c]=clamp(round(copy[q+c]+boost),255);
    }
    return {width,height,indexed,colors};
}
