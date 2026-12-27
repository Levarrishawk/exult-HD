// SPDX-License-Identifier: GPL-2.0-or-later
import {mix,light} from './portraits.mjs';
import {surface,clamp,noise,oval,bell,nap} from './husbandry.mjs';
const {abs,floor,hypot,min,max}=Math;

// Two isolated cycling blue pixels beyond the outer leg in poses 1
// and 2 are not part of the silhouette. Leave the source bytes intact.
function spider(source,n) {
    const mark=source.pixels.indexOf(25);
    const ax=mark%source.w+0.5,ay=floor(mark/source.w)+0.5;
    const sample=surface(source,c=>c===228?0:!c?2:c<=29?3:c<100?4:1,
        c=>c===158?129:c===162?133:c);
    return (i,j)=>{
        const s=sample(i,j);
        if(!s) return -1;
        const dx=(i+0.5)/8-ax,dy=((j+0.5)/8-ay)*(n<16?1:-1);
        const a=dx+(n<16?1.12:-1),b=dy-9.65;
        const r=hypot(a,b);
        const fuzz=nap(dx,dy);
        let c;
        if(s.mat===2) c=0x18151b;
        else if(s.mat===3) c=mix(0x611222,0xce3622,clamp((30-s.shade)/5));
        else if(s.mat===4) c=s.shade<10?0xf4b22e:0x70a536;
        else {
            c=mix(0x24212a,0x777787,clamp((133-s.shade)/8));
            if(r<6.51) {
                const flank=bell((abs(a)+0.32*b-2.42)/0.49);
                c=light(c,31*oval(a+1.9,b+2.3,2.49,1.64)-16*flank-14*bell((r-5.81)/0.48));
            }
        }
        return light(c,fuzz*0.83-13*s.slope-13*s.edge);
    };
}

function scorpion(source,n) {
    const dot=source.pixels.indexOf(5);
    const ax=dot%source.w+0.5,ay=floor(dot/source.w)+0.5;
    const sample=surface(source,c=>{
        if(!c || c===208) return 2;
        if(c===5 || c===8 || c===10 || c===11) return 3;
        if(c<31) return 1;
        if(c>=178 && c<=191) return 4;
        return 5;
    });
    return (i,j)=>{
        const s=sample(i,j);
        if(!s) return -1;
        const x=(i+0.5)/8,y=(j+0.5)/8;
        let c;
        if(s.mat===2) c=0x29120f;
        else if(s.mat===3) c=0xf9b844;
        else if(s.mat===4) c=mix(0x581e13,0xe69566,clamp((190-s.shade)/12));
        else if(s.mat===5) c=mix(0x5f2314,0xf8b072,clamp((47-s.shade)/15));
        else c=mix(0x581113,0xcd3821,clamp((31-s.shade)/7.8));
        // Raised enamel edge on each of the plates, following the
        // original joints even where the curled tail overlaps the back.
        const ridge=bell((s.boundary-0.33)/0.21);
        const glint=max(0,-s.slope)*ridge;
        c=light(c,15*(noise(x*3,y*3)-0.5)+min(46,54*glint)-21*s.boundary-21*s.slope);
        if(dot>=0) {
            const d=hypot(n<16?x-ax:abs(x-ax-1.5)-1.5,y-ay);
            if(d<0.58) c=d<0.25?0xffce62:0x461912;
        }
        return mix(c,0x140d10,0.77*s.edge);
    };
}
export function arachnid(source,id,n) {
    return id===865?spider(source,n):scorpion(source,n);
}
