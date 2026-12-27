// SPDX-License-Identifier: GPL-2.0-or-later
// Black Gate flying carpet, travelling wagon and the mysterious craft.
// Work in the archive's sprite coordinates at eight samples per pixel.
import {mix,light} from './portraits.mjs';
import {relief} from './relief.mjs';

export const transportFrames=new Map([[267,2],[840,28],[975,2],[976,2],[977,1],[978,2]]);
const {abs,max,min,sin,cos,floor,round,exp,hypot,PI}=Math;
const mod=(x,k)=>x-k*floor(x/k);
const bell=(x,w)=>exp(-((x/w)**2));
const sat=x=>min(1,max(0,x));
const seam=(d,w=.16)=>19*bell(d-.24,w)-41*bell(d,w);

// Warp and weft run right across the tile boundary. The center repeats
// at eight pixels. Symmetry about both axes also lets Exult transpose it.
function pile(x,y){
    const a=PI*x/4,b=PI*y/4;
    const weave=6*cos(7*a)*cos(7*b)+5*cos(15*a)*cos(15*b);
    const u=abs(x-4),v=abs(y-4);
    const border=abs(u+v-3.84);
    const petal=hypot(min(u,v)*1.68,max(u,v)-1.49);
    const braid=16*bell(border,.19)-11*bell(border-.36,.14);
    const dye=9*cos(a)*cos(b)+7*cos(4*a)*cos(4*b);
    const silk=light(0x171687,weave+dye+braid-4);
    return mix(silk,0x5752bd,.37*bell(petal-.78,.19)+.49*bell(hypot(u,v),.56));
}
function selvedge(d,t,broad){
    // The reversed border shares the same threads after reflection.
    t=min(t,8-t);
    const twist=cos(2*PI*t+4*d);
    const thread=sin(PI*t*4)*4+8*twist;
    if(d<.56)return light(0x1b1017,thread-15);
    if(d<1)return light(0x553017,19*sin(t*PI*2)+thread-36*(d-.69));
    if(!broad){
        return light(0x96602a,thread+23*cos(PI*t)+28*bell(d-1.21,.14)-33*bell(d-1.91,.14));
    }
    if(d>=5)return light(0x98652d,thread+29*bell(d-5.31,.17)-38*bell(d-5.87,.13));
    if(d>=4)return light(0x101059,thread*.62);
    const dist=abs(mod(t,4)-2)+abs(d-2.53)*1.41;
    const knot=45*bell(dist-1.41,.18)-37*bell(dist-1.05,.22)+48*bell(dist,.48);
    return light(0xa77135,knot+thread+21*bell(d-1.31,.18)-26*bell(d-3.81,.18)-19*(d-2.14));
}
function carpet(x,y,n){
    // The first two groups are corners. The next four are narrow and
    // wide bindings for either axis. The four last tiles are all pile.
    const k=n&3,group=n>>2;
    const u=k<2?x:8-x,v=k===0||k===3?y:8-y;
    if(group===0||group===1){
        const a=group?v:u,b=group?u:v;
        if(b<2&&b<a)return selvedge(b,a,false);
        if(a<6)return selvedge(a,b,true);
    }else if(group===2&&v<2)return selvedge(v,x,false);
    else if(group===3&&u<2)return selvedge(u,y,false);
    else if(group===4&&v<6)return selvedge(v,x,true);
    else if(group===5&&u<6)return selvedge(u,y,true);
    return pile(x,y);
}

// Olive-painted rails frame the violet exterior and a bare timber lining.
// The long wall and rear panel have a one-pixel opening through the wood.
function rail(along,d,width,base,key,{timber,noise}){
    const grain=timber(base,4*along,4*d,key,.79);
    const chip=noise(2.5*along,.94*d+key);
    const g=min(d,width-d);
    const color=mix(grain,0xbb8651,sat((chip-.74)*7)*sat(1.04-g)*.79);
    const finish=27*bell(d-.81,.27)-39*bell(d-.09,.21)
        -28*bell(width-d-.23,.22)+11*bell(width-d-.66,.14);
    return light(color,finish-14*d/width);
}
function windowBoard(x,y,n,{timber,pin,noise}){
    const u=x-y+7.5;
    const board=mod(u,4);
    let c=timber(0x734321,y*4.74,board*4,52+floor(u/4));
    c=light(c,seam(board,.18)-12*bell(board-3.86,.14));
    if(!n){
        const h=mod(y,2.61);
        c=light(timber(0x70125f,u*4,h*5,49+floor(y/2.61)),seam(h)-8*h);
        const a=abs(u-20.5);
        if(a>7.5&&a<12.5)
            c=rail(y,a-7.5,5,0x686417,47,{timber,noise});
    }
    const slot=abs(u-20.5);
    if(slot<8.14&&y>=12.97&&y<17.26){
        // Dark recess and a sunlit return along the lower sill.
        if(y<14||u>27.45)return 0x20120e;
        c=rail(u,y-14,3.26,0xb5a745,39,{timber,noise});
        if(u<15.85)c=light(c,-37*(15.85-u));
    }
    if((!n&&y<=12.97)||(y>=17.26&&y<20)){
        const beam=y<14?10.98:17.26;
        if(y>=beam){
            const color=n?(slot<8?0x776b17:0x80502d):0x686214;
            c=rail(u,y-beam,beam<14?2:2.74,color,63,{timber,noise});
            c=pin(c,4*(slot-10.09),4*(y-beam-1.13),1.33);
        }
    }
    return light(c,-25*bell(y-8.41,1.36)-18*bell(y-20.15,.49));
}

function wagon(x,y,id,n,s,tools){
    const {timber,pin,noise}=tools;
    const end=id===977||id===975;
    const a=end?y:x,d=end?x:y;
    let c;
    if(d<8){
        const joint=abs(d-1.47);
        c=rail(a,d,8,0x98932b,15,tools);
        c=light(c,-48*bell(d-.44,.41)-23*bell(joint,.12)+13*bell(joint-.37,.11));
        if(id===978)c=pin(c,(x-3.73)*4,(y-4.14)*4,1.69);
    }else if(id===976){
        c=windowBoard(x,y,n,tools);
    }else if(id===977){
        const t=y-x+7.5,b=mod(t,4);
        c=light(timber(0x8f6037,4*x,4*b,17+floor(t/4)),seam(b)-21*bell(x-9,1.27));
        if(x<10)c=rail(y,x-8,2,0x807827,19,tools);
        if(x>=13&&x<18&&t>12.97&&t<28.24){
            c=x<14||t>27.39?0x21130d:rail(y,x-14,4,0xa49439,28,tools);
        }
    }else if(id===975){
        // The two jambs use the same three inset panels at different lifts.
        const t=y-x+(n?24:0);
        const post=n?6.71:7.83;
        if(t>31.97){
            c=rail(y,t-32,post,0x554d14,62,tools);
        }else{
            c=rail(x,t-19,13,0x847d1e,41,tools);
            if(x<10)c=rail(y,x-8,2,0x776a15,19,tools);
            if(x>=10&&t>22.71&&t<29.14){
                const u=x<12?x-10:x<19?x-13:x-20;
                const width=x<12?1.29:x<19?4.21:8.6;
                if(u>=0&&u<width){
                    const grain=10*(noise(x*3.9,y*4)-.5);
                    const edge=min(u,width-u,t-22.71,29.14-t);
                    const purple=mix(0x62124d,0xbb428c,sat((t-22.71)*.21));
                    c=light(purple,grain+seam(mod(u,2.5))-37*bell(edge,.4));
                }
            }
            if(t<19.81)c=0x372713;
        }
    }else{
        c=rail(y,x-y+7.5,7,0x58511a,29,tools);
    }
    return light(c,-34*s.edge);
}

// Midpoint quadratic curves follow the outer corners of the 71 × 63
// plan. Intersect them once per scanline, including the gaps between
// engines, spars and probes. The other half mirrors about y = 31.5.
function hull(){
    const half=[[8,31.5],[8,27.9],[13.6,24.1],[16.41,23.82],[16.72,17.09],
        [9,17.01],[8.67,12.81],[1.07,8.37],[-.55,6.69],[6.34,3.08],
        [15.76,.18],[26.95,0],[34.16,1.45],[27.33,5.03],[28.25,9.14],
        [32.03,9.6],[37.29,12.77],[36.76,15.04],[32.53,16.94],
        [29.05,17.07],[29.81,23.66],[32.07,23.8],[37.98,19.81],
        [43.32,20.13],[45.82,16.85],[54.02,13.27],[54.01,19.28],
        [62.01,19.18],[62.79,19.7],[65.94,19.7],[67.17,19.11],
        [70.95,19.37],[70.95,21.72],[67,21.91],[65.76,21.27],
        [62.39,21.27],[61.9,22],[54.16,22],[54.2,25.47],
        [58.47,28.96],[59.07,30.61],[61.13,31.21],[61.1,31.5]];
    const path=half.concat(half.slice(1,-1).reverse().map(([x,y])=>[x,63-y]));
    const rows=Array.from({length:504},()=>[]);
    const point=(a,b,c,t)=>b+.5*((1-t)**2*(a-b)+t*t*(c-b));
    for(let k=0;k<path.length;k++){
        const [x,y]=path[k],[a,b]=path[(k+path.length-1)%path.length];
        const [c,d]=path[(k+1)%path.length];
        let u=(x+a)/2,v=(y+b)/2;
        for(let step=1;step<=16;step++){
            const r=point(a,x,c,step/16),s=point(b,y,d,step/16);
            for(let j=Math.ceil(8*min(s,v)-.5);j<8*max(s,v)-.5;j++)
                rows[j].push(u+((j+.5)/8-v)*(r-u)/(s-v));
            u=r;v=s;
        }
    }
    for(const row of rows)row.sort((a,b)=>a-b);
    const inside=(x,j)=>{
        const row=rows[j];
        if(!row)return false;
        for(let k=0;k<row.length;k+=2)if(x>=row[k]&&x<row[k+1])return true;
        return false;
    };
    return (x,j)=>{
        if(!inside(x,j))return -1;
        for(const d of [2,4,6,8]){
            if(!inside(x-d/8,j)||!inside(x+d/8,j)||!inside(x,j-d)||!inside(x,j+d))
                return (10-d)/8;
        }
        return 0;
    };
}

// A paired set of swept pods surrounds the bright centerline. Reflect
// their construction across the fuselage, but keep light from above.
function craft(x,y,s,{noise,pin}){
    const v=abs(y-31.5),k=y<31.5?1:-1,t=31.5-v;
    const grain=8*(noise(3.8*x,3.7*y)-.5);
    const edge=52*s.edge;
    const scuff=6*sin(t*15.53+noise(x*.71,y*4)*.65);
    const glint=21*bell(x+.24*t-19.1,1.13)+13*bell(x+.31*t-45.32,1.27);
    function silver(q){
        return light(0xaaa9a5,51*bell(q+.33,.27)-31*q-86*q*q
            +17*bell(q-.68,.078)+grain+glint+scuff*.64-44*bell(q-.45,.15));
    }
    function brass(q){
        return light(0xb26816,59*bell(q+.41,.32)-25*q-49*q*q
            +26*bell(q-.61,.09)+grain+scuff+glint*.55-25*bell(q-.42,.12));
    }
    function red(q){
        return light(0xcc1422,38*bell(q+.41,.19)-43*q-47*q*q+grain);
    }
    let c=light(s.color,grain-.24*s.slope);
    if(t<17.04&&x<38){
        // Brushed silver shield inside the amber lip of the engine.
        const h=5.98+.009*(x-16)**2;
        const w=min(3.35+(x-12)*.12,4.52);
        const q=(t-h)/w;
        const d=min(x-7.72,24.81-x,t-2.12-.046*(max(14-x,0)**2),9.04-t)-.029*(t-5.64)**2;
        if(d>0){
            c=silver(k*q);
            c=light(c,-35*bell(d,.37)+17*bell(d-.64,.17)+seam(x-19.47,.12));
            for(const u of [9.04,23.51])c=pin(c,4*(x-u),4*(t-7.89),1.07);
        }else if(t<=9.07){
            if(x>24.51){
                const vent=mod(t+x*.18,1.23);
                c=light(c,19*bell(vent-.3,.14)-32*bell(vent-.85,.22));
            }
            const flare=bell(t-6.27,1.92)*bell(x-5.48,2.9);
            c=light(mix(c,brass(k*q*.78),.45),58*flare+seam(x-27.66)-32*bell(d,.33));
        }else{
            const a=t-13.36+.021*(x-20);
            c=brass(a*k/4.39);
            const stripe=min((x-13.14)*.48,36.52-x,1.36-abs(a),x-14.88-a*1.27);
            if(stripe>0)c=light(red(a*k/1.63),-42*bell(stripe,.26));
            c=light(c,21*bell(a-2.01,.16)+seam(x-16.52)+seam(x-31.64)
                -33*bell(a+3.31,.31));
            for(const u of [18.64,29.41])c=pin(c,4*(x-u),4*(a+2.43),.98);
        }
    }else if(v>7.59&&x<30.61){
        // Broad strut joining each pod to the hull.
        const u=(x-23.14)/6.81;
        c=silver(u*.88);
        c=light(c,-39*bell(v-14.51,1.21)-36*bell(v-7.61,.88)+seam(v-12.18));
        for(const a of [19.17,23.14,27.12])c=pin(c,(x-a)*4,4*(v-10.21),1.34);
    }else if(x>54.28&&v>8.35){
        // Slim probes, collar bands and bright tips.
        const q=(t-20.48)*k/1.59;
        if(x<57.29||x>66.09)c=brass(q);
        else c=silver(q);
        c=light(c,seam(x-54.33)+seam(x-57.15)+seam(x-62.35)+seam(x-66.06)
            +36*bell(x-68.36,.45)-39*bell(x-65.59,.34));
    }else if(x>43.84&&v>9.32){
        const d=t-19.06;
        c=abs(d-1.24)<1.57?brass((d-1.24)*k/1.9):red(k*(d+2.22)/3.09);
        c=light(c,24*bell(x-52.82,.21)-41*bell(x-51.84,.23));
    }else if(x<32.61){
        const q=(y-31.5)/7.79;
        c=brass(q);
        const groove=seam(v-4.95)+seam(x-12.42)+seam(x-29.05);
        c=light(c,groove+18*bell(x-14.13,.41)-27*bell(x-9.84,.66));
        if(x>15.82&&x<24.94&&v>2.41&&v<4.92){
            const slot=mod(x-15.82,1.52);
            c=light(c,17*bell(slot-.49,.18)-46*bell(slot-.91,.26));
        }
        if(x>12.59&&x<15.45)c=light(c,23*bell(x-14.47,.16)-48*bell(x-13.43,.21));
        if(x>26.12&&x<30.2)c=pin(c,4*(x-28),4*(v-3.07),1.41);
        if(x>15.54&&v<.76)c=silver((y-31.5)/.81);
        if(x>15.54&&v>=.76)c=light(c,-48*bell(v-.88,.25));
    }else{
        const dx=(x-41.73)/9.36,dy=(y-31.5)/(5.19-.073*(x-43));
        const r=hypot(dx,dy);
        if(x>=50.77&&v<3.48-.033*(x-54.7)**2){
            const z=(y-31.5)/3.1;
            c=light(0x080d34,84*bell(z+.47-.033*(x-54.7)**2,.14)*bell(x-54.66,3.98)
                -19*z+seam(x-52.08)+14*bell(z-.62,.12));
        }else if(r<1.029){
            c=light(silver(dy*.83),-63*dx*dx+39*bell(r-.88,.049)-58*bell(r-.98,.052)
                +seam(x-36.58)+24*bell(v,.42)-23*bell(v-.71,.13));
            if(x>38.02&&x<42.23&&v>1.36&&v<3.37)
                c=light(c,seam(mod(x+.43*v,1.07)-.31,.126));
        }else if(v>4.87&&x<49.4-.16*(v-6.83)**2){
            c=light(silver((t-23.63)*k/4.49),seam(x-41.16)+seam(x-37.21));
            c=pin(c,4*(x-44.16),4*(v-8.32),1.24);
        }else{
            c=light(brass((y-31.5)/9.91),seam(v-6.39)+26*bell(x-50.2,.51));
            if(x>50.41&&v>7.05)c=red((t-23.11)*k/1.9);
        }
    }
    return light(mix(c,s.color,.16),-edge);
}

// Preserve the footprint of the separate shadow. The sampled opacity
// pass keeps the ground visible without applying transform 253 twice.
function shadow({pixels,w,h}){
    const coverage=new Float32Array(w*h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        let alpha=0;
        for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){
            const a=x+u,b=y+v;
            if(a>=0&&b>=0&&a<w&&b<h&&pixels[b*w+a]!==255)
                alpha+=(u?1:3)*(v?1:3);
        }
        coverage[y*w+x]=alpha/25;
    }
    const at=(x,y)=>x<0||y<0||x>=w||y>=h?0:coverage[y*w+x];
    return (i,j)=>{
        const x=(2*(i>>1)+1)/8-.5,y=(2*(j>>1)+1)/8-.5;
        const a=floor(x),b=floor(y),u=x-a,v=y-b;
        const q=(1-v)*((1-u)*at(a,b)+u*at(a+1,b))+v*((1-u)*at(a,b+1)+u*at(a+1,b+1));
        const rank=(i&1)===(j&1)?(i&1):2+(i&1);
        return rank<round(2.51*q)?0x100d19:-1;
    };
}

export function transportBrush(source,id,n,tools){
    if(id===840)return (i,j)=>carpet((i+.5)/8,(j+.5)/8,n);
    if(id===267&&n===1)return shadow(source);
    const sample=relief(source,tools.palette);
    const outline=id===267?hull():null;
    return (i,j)=>{
        const x=(i+.5)/8,y=(j+.5)/8;
        const s=sample(i,j);
        if(outline){
            const edge=outline(x,j);
            if(edge<0)return -1;
            return craft(x,y,{color:s?.color??0x6a3d1f,slope:s?.slope??0,edge},tools);
        }
        return s?wagon(x,y,id,n,s,tools):-1;
    };
}
