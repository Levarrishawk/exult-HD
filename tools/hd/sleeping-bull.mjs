// SPDX-License-Identifier: GPL-2.0-or-later
import {architectureBrush} from './architecture.mjs';
import {hangingSign} from './signs.mjs';
import {stoneBrush} from './mountains.mjs';
import {roofing} from './roofs.mjs';
import {finish} from './monitor-interiors.mjs';
import {light,mix} from './portraits.mjs';
import {bell,clamp,grain} from './husbandry.mjs';

const {abs,hypot,sin,cos,atan2}=Math;

// The silhouette in SI's 360.7 is a bull. Only the wrought-iron arm
// is shared with the stable sign in Black Gate.
function bull(src) {
    const p=hangingSign(src,7,360,[[62,34],[93,35]]);
    const {path,line,oval,stud}=p;
    const edge=0x1d100e,shadow=0x392020,gleam=0xc58748;
    const bronze=(x,y)=>light(0x673322,24*cos(.12*x)+34*bell((y-34)/7)-.85*(y-36));
    // Tail and far legs behind the body.
    const tail='95 32 C110 25 110 45 119 36 Q123 32 118 28';
    line(tail,5,edge);
    line(tail,2.4,gleam);
    path('119 30 Q111 29 114 20 Q117 25 122 26 121 31',shadow,edge,1.8);
    path('51 48 65 48 62 61 59 69 59 77 49 77 54 71 55 60',shadow,edge,2);
    path('80 46 93 48 84 61 78 70 78 77 68 77 74 70 78 60',shadow,edge,2);
    path('37 36 Q49 16 69 27 C80 33 95 23 104 33 Q109 38 101 52 '
        +'96 60 100 76 91 76 94 71 88 61 88 55 Q75 60 56 55 '
        +'41 58 22 70 17 76 8 76 18 66 31 55 41 47',bronze,edge,2.6);
    line('50 29 Q59 24 71 30 Q79 33 92 30',2,gleam);
    line('56 31 Q69 34 58 51 Q49 53 40 56 19 68',2,0xb06b36);
    line('64 51 Q72 56 83 51',2.5,shadow);
    line('95 35 Q81 37 88 51',3,shadow);
    line('94 36 Q86 40 91 48 94 56 93 61 97 70',1.7,gleam);
    line([16,70,21,72],2,edge);
    line([93,71,98,71],2,edge);
    // Wide horns, lowered brow, muzzle and brass nose ring.
    path('31 33 22 30 Q21 36 31 39 44 38 Q54 38 57 30 44 32',shadow,edge,2);
    path('29 30 Q38 24 47 32 43 45 Q38 52 29 50 27 44 31 38',bronze,edge,2);
    const horn=(x,y)=>light(0xefd49b,19*cos(x*.54)-6*(y-27));
    path('33 34 Q17 33 17 18 Q22 27 35 28',horn,edge,1.8);
    path('41 29 Q54 29 57 18 Q60 33 44 34',horn,edge,1.8);
    line('34 31 Q37 28 41 32',2,gleam);
    line([38,36,43,34],3,edge);
    oval(40,36.5,1.7,1.15,0xffde79);
    oval(31,47,7,4.5,0x945740,edge,1.9);
    oval(28,46,1,1.5,edge);
    oval(34,46,1.6,1.4,edge);
    oval(30,50,4.2,4.1,null,edge,3.7);
    oval(30,50,4.2,4.1,null,0xeeb858,1.8);
    stud(62,31,2.4);
    stud(93,32,2.4);
    return p.sample;
}

// Monetari have eight quantity pictures. Each stack grows diagonally
// down the screen. Keep the piles and their separate shadows in place.
const piles=[
    [[3,3]],[[5,4],[3,3]],[[5,5],[3,3],[6,3]],
    [[6,3],[3,5],[6,6],[9,5]],
    [[6,3],[3,5],[6,6],[9,5],[10,10],[8,9]],
    [[5,3,3],[3,6,3]],[[3,3,3],[9,5,3],[7,8,3]],
    [[7,3,3],[13,5,3],[4,8,3],[11,8,3],[7,10,3],[13,12,3],[5,15],[3,14],[11,15,3]]
];
function money(n) {
    const discs=[];
    for(const [x,y,count=1] of piles[n])
        for(let t=count-1;t>=0;t--)discs.push([x+t,y+t]);
    return (i,j)=>{
        const x=(i+.5)/8,y=(j+.5)/8;
        let c=-1;
        for(const [a,b] of discs) {
            const u=x-a,v=(y-b+.35)*1.24,r=hypot(u,v);
            if(hypot(u,v-.87)<2.92)c=0x2e1708;
            if(hypot(u,v-.57)<2.58)c=light(0x95520a,26*cos(9*u)+24*sin(2*u));
            if(r>2.71)continue;
            if(r>2.35){c=0x582f0c;continue}
            const star=abs(r-1-.27*cos(5*atan2(v,u)));
            c=light(mix(0xb66508,0xffdf55,clamp(.63-.21*v-.16*u)),
                49*bell(star/.16)-47*bell((r-1.83)/.16)+71*bell((u+.54*v+.6)/.46));
        }
        return c;
    };
}

function timbers(src,palette) {
    const wood=finish(src,palette,'wood');
    return (i,j,index)=>{
        const c=wood(i,j,index);
        if(c<0||index===0)return c;
        const u=(i+j)/16,v=(j-i)/8;
        const ring=sin(3.7*v+.65*sin(.59*u)+.28*sin(1.5*u+v));
        if(index>=137&&index<=144)
            return light(c,37*bell((v+2)/1.35)-13*sin(5*u));
        return light(c,12*ring+9*sin(1.4*v+.17*u)+9*(grain(i>>1,j>>1)-.5));
    };
}

export function bullShape(src,palette) {
    const {id,n,hash}=src;
    const solid=sample=>({sample,surface:'solid'});
    const roof=sample=>({sample,surface:'roof'});
    if(id===360&&n===7)return solid(bull(src));
    if(id===360&&(n<5||n>=9&&n<=12))
        return solid(architectureBrush(src,n,hash,id,palette));
    if(id===951&&n<8)return solid(money(n));
    if(id===163&&n>=3&&n<=13&&n!==8)return solid(stoneBrush(src,id,n,hash,palette));
    if(id===411&&[2,4,5,7,8].includes(n))return solid(timbers(src,palette));
    if(id===162&&n>=9&&n<=11)return roof(architectureBrush(src,6,hash,id,palette));
    if(id===173&&n===5)return roof(architectureBrush(src,n,hash,id,palette));
    // Uncapped center between the two wings. The extra row overlaps
    // the next course, just as on the east end of the same roof.
    if(id===173&&n===9)return roof(roofing(src,n,id,()=>({face:1,hip:1000,along:0})));
    if(id===829&&n===8) {
        // Preserve the dark square under the upstairs floor and bevel
        // only the two narrow, exposed edges.
        const side=finish(src,palette,'wood'),top=palette.readUIntBE(3*101,3);
        return solid((i,j,index)=>index===101?top:side(i,j,index));
    }
    return null;
}
