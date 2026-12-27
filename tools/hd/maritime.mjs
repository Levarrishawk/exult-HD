// SPDX-License-Identifier: GPL-2.0-or-later
// Bridge and harbor additions. Dimensions in the brushes are display
// pixels at 4x. The renderer resolves two samples per axis.
import {light,mix} from './portraits.mjs';
import {pier} from './waterfront.mjs';
import {pennant} from './pennants.mjs';
import {ferryDeck} from './vessels.mjs';

const {abs,min,max,floor,hypot,sin,cos,atan2,PI,exp}=Math;
const seq=(n,start=0)=>Array.from({length:n},(_,i)=>i+start);
const mod=(x,p)=>x-p*floor(x/p);
const bell=(x,w)=>exp(-((x/w)**2));
const clamp=t=>max(0,min(1,t));
const near=(x,w)=>min(mod(x,w),w-mod(x,w));

export const maritimeFrames=new Map([
    [212,seq(6)],[213,seq(6)],[214,seq(6)],[215,seq(6)],
    [515,[0,1]],[870,[0,1]],[402,seq(4)],
    [368,[...seq(14,12),29]],[369,[...seq(13,9),25]],
    [1014,seq(7,12)],[1016,[...seq(8),9,10,11]],
    ...[387,973,974,428,429,430].map(id=>[id,[1]]),
    [702,seq(4)],[703,[...seq(5),...seq(16,8)]],[704,[0]],
    [222,seq(12)],[248,seq(12)],[820,seq(4)]
]);

// Weathered limestone ashlar. Warp only the edges of each course.
// Keep the bevel attached to the broken edge as the mortar narrows.
function block(x,y,w,h,key,base,{noise,hash}){
    const col=floor(x/w),row=floor(y/h);
    const s=key+row*119+col*23;
    const speck=noise(x*1.3,y*1.3)-0.5,chip=noise(x/3.5,y/3.5)-0.5;
    const fleck=noise(x/1.85+key,y/2)-0.5;
    const p=mod(x,w),q=mod(y,h);
    const u=min(p,w-p),v=min(q,h-q);
    const loss=0.45*speck+1.65*chip+fleck*0.8;
    const d=min(u,v,0.69*(u+v)-1.56)+loss;
    const bevel=u<v?p<w/2:q<h/2;
    const wash=noise(x/20+key,y/14)-0.5;
    const tone=light(mix(base,0x68676b,hash(s,7)*0.43),34*(hash(s,9)-0.45)
        +wash*31+chip*24+speck*23+fleck*15);
    const edge=light(tone,(bevel?40:-32)*bell(d-2.53,1.13)-22*bell(d-1.13,0.64));
    return mix(light(0x352d29,17*chip+10*speck),edge,clamp((d-0.48)*1.3));
}

// Preserve the outline of the original skipped pixels under the arch.
// For a vertical crossing, measure all profiles in the transposed image.
function outline(source,flip){
    const {w,h,pixels}=source,W=flip?h:w,H=flip?w:h;
    const height=Array.from({length:W},(_,u)=>{
        let v=H;
        while(v&&pixels[flip?u*w+v-1:(v-1)*w+u]===255)--v;
        return 4*v;
    });
    return x=>{
        const u=x/4-0.5,i=floor(u),t=u-i;
        const at=j=>height[max(0,min(W-1,j))];
        return (at(i-1)*(1-t)+at(i)*(2-t)+at(i+1)*(1+t)+at(i+2)*t)/4;
    };
}

// The two banks have different sloping returns. Each tuple gives the
// start and end of a coping slab and its height in the projected view.
const coping=[
    [[32,96,0],[8,32,16],[0,8,32]],
    [[0,64,0],[70,112,16],[117,160,32]],
    [[0,128,0]],[[0,128,0]],[[0,128,0]],[[0,128,0]]
];
function bridge(source,id,n,palette,tools){
    const {timber,pin,surface,noise,hash}=tools;
    const vertical=!!(id&1),wood=id>=214;
    const edge=outline(source,vertical),mask=surface(source,palette);
    const key=19*n+id;
    return (i,j)=>{
        const a=i/2+0.25,b=j/2+0.25;
        const s=mask(a,b);
        if(!s)return -1;
        const x=vertical?b:a,y=vertical?a:b;
        const u=x-y+32;
        const shade=vertical?14:-6;
        const outlineColor=wood?0x2c190f:0x2a2423;
        const finish=c=>mix(c,outlineColor,0.82*s.edge);
        for(const [l,r,top] of coping[n]){
            const v=y-top;
            if(v<0||v>34||x<l||x>=r)continue;
            const width=r-l;
            if(!wood){
                const lens=width>=100?width/3:width>46?width*0.5:width;
                const c=block(x-l,v,lens,34,key+top,vertical?0x9f9185:0x938477,tools);
                return finish(light(c,-27*bell(v-33,2.6)));
            }
            const d=min(x-l,r-x,v,34-v);
            let c=timber(light(0x966541,shade*0.43+14*(hash(key,4)-0.5)),x,v,key+top);
            c=light(c,-51*bell(d,1.46)+28*bell(v-2.7,1.1)-26*bell(v-31.2,1.65));
            const t=min(x-l,r-x);
            if(width>20)c=pin(c,t-6.8,v-16,2.1);
            if(width>84&&n!==4){
                const f=abs(x-l-16);
                if(f<4.4){
                    c=light(0x484038,26*bell(f-2.7,0.87)-34*bell(f-4.3,0.64));
                    c=pin(c,f,min(v,34-v)-6,1.55);
                }
            }
            return finish(c);
        }

        // Displacement along the stone or plank face follows the same
        // 45-degree axis as the original lift. The end grain catches
        // more light than the recessed face beneath the coping.
        let top=0,limit=128;
        if(n===0){top=u<8?32:u<32?16:0;limit=96}
        if(n===1){top=u<64?0:u<96?16:32;limit=128}
        const v=y-top-34,lip=edge(x)-y;
        const end=u>limit||v<0;
        let c;
        if(wood){
            const d=mod(u,19.2),m=floor(u/19.2);
            const beam=v>=0&&v<9;
            if(beam)c=timber(0x58341e,u,v,key+33);
            else if(end)c=timber(0x896044,y,u,key+13);
            else c=timber(light(0x653c1d,15*(hash(m,key)-0.5)),y,d,key+m);
            const split=beam?min(v,9-v):min(d,19.2-d)*0.72;
            c=light(c,-34*bell(split,1.13)+15*bell(d-2.4,0.8)+shade*0.96);
            if(beam)c=pin(c,mod(u+9,36)-18,v-4.5,1.21);
            if(!end&&lip<7)c=timber(light(0x70462a,-34*bell(lip,2)-19*bell(lip-6.5,1.1)),x,lip,key);
        }else{
            const course=floor(v/15.6);
            const side=block(u+mod(course,2)*17.4,v,34.8,15.6,key,0x7b7066,tools);
            c=light(side,(end?9:-14)+shade-15*bell(v-2,5));
            // The two half-arches have a curved row of wedge stones.
            if((n===2&&x>73||n===3)&&lip<14&&v>0){
                // Each arch slopes differently in screen space. Follow
                // the length of the curved soffit and splay its joints.
                const t=n===2?(x-74)*1.18-0.49*(y-76):(x-31)*0.85+0.31*(y-68);
                const slant=n===2?0.64:-0.27;
                c=light(block(t+slant*lip,lip,20,14,key+12,0x88796c,tools),shade-9);
            }
        }
        const wet=clamp((12-lip)/12)*noise(x/17,y/9);
        return finish(light(mix(c,0x383c26,wet*0.41),-26*bell(lip,1.74)));
    };
}

function stair(source,id,palette,tools){
    const vertical=id===387||id>=973,mask=tools.surface(source,palette);
    return (i,j)=>{
        const a=i/2+0.25,b=j/2+0.25,s=mask(a,b);
        if(!s)return -1;
        const x=vertical?b:a,y=vertical?a:b;
        const cap=y<32&&x<96;
        const u=cap?x:x-y+32,v=cap?y:y-32;
        const course=cap?0:floor(v/16);
        const c=block(u+17*mod(course,2),v,cap?48:36,cap?32:16,66,
            cap?0xab9d90:0x786a5d,tools);
        return mix(light(c,cap?0:-17-19*bell(v,7)+12*(vertical?1:0)),0x302622,s.edge);
    };
}

// Narrow strips make up each step on a rising bridge deck. The
// rectangular cap avoids slicing a repeated row of quay cobbles.
function tread(source,id,n,seed,tools){
    const side=pier(source,id,n,seed,tools),tall=id===369;
    const w=tall?32:128,h=tall?128:32;
    const split=64+(tools.hash(n,id)-0.5)*36;
    return (i,j)=>{
        const x=i/2+0.25-(source.left+1)*4+w+16;
        const y=j/2+0.25-(source.above+1)*4+h+16;
        if(x<0||x>=w||y<0||y>=h)return side(i,j);
        const u=tall?y:x,v=tall?x:y,right=u>=split;
        return block(right?u-split:u,v,right?128-split:split,32,2*n+Number(right),
            0xa69c90,tools);
    };
}

// Both moving shapes use exactly the same diagonal image at different
// hot spots. Keep the four timbers, their end grain and paired pins
// registered while the bridge changes state.
function drawbridge(source,id,n,palette,{surface,timber,noise,pin,hash}){
    const mask=surface(source,palette),flat=id===870&&!n;
    return (i,j)=>{
        const x=i/2+0.25,y=j/2+0.25,s=mask(x,y);
        if(!s)return -1;
        const u=flat?x:n?x+y-129:x-max(0,y-12);
        const board=min(3,max(0,floor(u/32))),v=u-board*32;
        const len=flat?248:130,t=flat?y:y*1.42;
        const d=min(v,32-v),end=min(y,len-y);
        const base=flat?0x916044:n?0xa57150:0x65402a;
        const along=t*(0.66+0.33*hash(board,81))+137*hash(board,27);
        let c=timber(light(base,[2,-5,8,-3][board]),along,v,78+board,1.21);
        const dry=noise(along/24,v/6)-0.5;
        const crack=v-11-board*2.78-0.65*sin(t*0.09)-0.73*noise(t/11,v);
        c=light(c,25*dry-41*bell(crack,0.69)*clamp((47-end)/29)
            +25*bell(v-3.2,1.22)-29*bell(v-30.1,1.1)-20*bell(end-1,2.3));
        if(v>32||end<0){
            const rings=hypot(v-13,2*(y-len)+5);
            c=light(n?0x693f26:0x492c1c,11*sin(rings*1.47)+15*dry-28*bell(end,1.7));
        }
        if(v>32&&end>0)c=timber(light(0x5e361f,11*dry-37*bell(v-32,1.6)),t,v,62);
        else if(d<1.52+0.32*dry)c=0x2f1b12;
        if(flat||n)c=pin(c,v-16,end-(flat?29:14),2.52);
        if(!n&&!flat){
            const band=min(abs(y-34),abs(y-132));
            if(band<5.5){
                c=light(0x534b42,25*bell(band-3.9,0.91)-37*bell(band-5.2,0.68)+19*dry);
                c=pin(c,v-15,band,1.93);
            }
        }
        return mix(c,0x241712,s.edge);
    };
}

// The wheel centers are offset from the bore by the oblique projection.
// Draw the far wheel first, then the carriage and finally the near wheel.
function wheel(x,y,cx,cy,depth,{pin,timber}){
    const u=x-cx,v=y-cy;
    const q=hypot(u*1.32,v),r=hypot((u+depth)*1.32,v);
    const a=atan2(v,u*1.32);
    if(q>42.4&&r>42.4)return -1;
    if(q<10.4){
        const c=light(0xa06926,-27*bell(q-10,1.5)+24*bell(q-7,1.45)-u-v);
        return pin(c,u,v,3.1);
    }
    if(q<31&&r<31){
        const d=sin(4*a)*q/4;
        if(abs(d)>2.33)return -1;
        return timber(light(0xac772a,-15*d-18*bell(q-30,3)),q,d,41);
    }
    if(q>42.4||q<30.5)
        return light(0x63411d,27*cos(a+2.36)+13*sin(a*16));
    const shine=cos(a+2.34);
    if(q>38.8)return light(0x4c4741,35*shine-41*bell(q-42,0.65)+65*bell(q-40,0.68));
    let c=timber(light(0xbc852f,33*shine+9*sin(6*a)-27*bell(q-31,1.5)),a*34,q,36);
    const seam=mod(a+PI/8,PI/4)-PI/8;
    c=light(c,-24*bell(seam,0.023));
    return pin(c,seam*34,q-35,0.97);
}

function gun(n,tools){
    const {timber,noise}=tools;
    const across=n===1||n===3,reverse=n===1||n===2;
    const span=across?184:168;
    const axle=across?86:70;
    return (i,j)=>{
        const x=(across?j:i)/2+0.25;
        const y=(across?i:j)/2+0.25;
        const along=reverse?span-y:y,v=reverse?span-axle:axle;
        const w=x-50;
        let c=wheel(x,y,37,v,5,tools);
        if(c!==-1)c=light(c,-32);
        const beam=along-(axle-43);
        if(beam>=0&&along<span-1){
            const dx=x-38-0.225*beam,side=min(abs(dx),abs(dx-40));
            const width=8-4.2*beam/(span-axle+43);
            if(side<width){
                c=timber(light(0x8a5526,21-53*(side/width)**2),along,side,18);
                const ferrule=span-along;
                if(ferrule<9)c=light(0x564e45,29*bell(ferrule-7,1.37)-27*(side/width)**2);
            }
        }
        if(abs(along-axle)<7&&x>32&&x<118)c=light(0x604224,18-3*abs(along-axle+3));
        if(abs(along-axle)<18&&x>32&&x<87){
            const d=along-axle;
            c=timber(light(0x78481e,19*bell(d+14,1.61)-35*bell(abs(d)-17,2.04)),x,d,54);
            c=tools.pin(c,x-78,d-11,2.12);
        }
        const nearWheel=wheel(x,y,117,v,8,tools);
        if(nearWheel!==-1)c=nearWheel;
        const t=along-4;
        const radius=12.7+0.032*t+2.35*bell(t-6,6)-max(0,t-99)**2*0.036;
        const collar=min(abs(t-6),abs(t-17),abs(t-80),abs(t-97));
        const width=radius+(collar<2.32?1.75:0);
        if(t>=0&&t<119&&abs(w)<width){
            const f=w/width;
            const shine=bell(f+0.32,0.21)+0.37*bell(f-0.61,0.12);
            c=light(mix(0x242124,0x6e6c69,1-f*f),54*shine-28*abs(f)**6
                +15*(noise(x/1.4,y/1.6)-0.5)-21*bell(collar-2.5,0.86)+24*bell(collar-1.2,0.96));
        }
        const bore=hypot(w,1.91*(along-8));
        if(bore<15)c=light(0x555454,37*bell(bore-13,1.17)-51*clamp((11-bore)*0.92)-1.27*w);
        if(hypot(w,t-116)<5)c=light(0x635c54,-4*w);
        return c;
    };
}

function powder(x,y,{timber,pin}){
    const along=(x+y-41)*Math.SQRT1_2;
    const u=(x-y)*Math.SQRT1_2;
    const r=hypot(u,1.09*along);
    if(r<=20){
        const t=mod(y,8);
        let c=timber(light(0xb77541,14*bell(t-2,1)-33*bell(t,1.2)),x,y,floor(y/8));
        c=light(c,24*bell(r-18,0.85)-46*bell(r-16,0.96)-39*bell(r-20,1.6));
        return pin(c,x-26,y-14,2.23);
    }
    const radius=19.5+2.4*sin(min(1,along/34)*PI);
    if(along<0||abs(u)>radius||hypot(u,max(0,along-34)*1.15)>20.5)return -1;
    const d=abs(u)/radius,curve=along-14*Math.sqrt(max(0,1-d*d));
    const band=min(abs(curve-10),abs(curve-29));
    if(band<2.47)return light(0x686057,43*bell(u-7,4)-47*d-29*bell(band-2.22,0.71));
    return timber(light(0x985a2a,12-62*d*d-41*bell(near(u*20/radius,7),0.79)),along,u,33);
}

// Brass landing plaques. Exult supplies their inscriptions on interaction.
function plaque(source,n,palette,{surface,pin,noise}){
    const mask=surface(source,palette),flip=n===1||n===3;
    const slanted=n===1||n===2;
    return (i,j)=>{
        const a=i/2+0.25,b=j/2+0.25,s=mask(a,b);
        if(!s)return -1;
        const y=flip?a:b,x=(flip?b:a)-(slanted?y-3:0);
        const w=slanted?54:60,h=slanted?28:36;
        const u=min(x,w-x),v=min(y,h-y),d=min(u,v);
        const glint=bell(x+0.69*y-28,7)+0.56*bell(x+0.69*y-61,3);
        const polish=10*(noise(x/5,y*2)-0.5)+24*glint;
        const edge=(u<v?x<w/2:y<h/2)?59:-47;
        let c=light(0xc98c2b,polish+32*(1-y/h)+edge*bell(d-3,1.42)
            -46*bell(d-5,0.9)-84*bell(d,1.75));
        c=pin(c,u-7,v-7,1.12);
        return mix(c,0x422b13,s.edge);
    };
}

export function maritime(source,id,n,seed,palette,tools){
    if(id===222||id===248)return pennant(source,n,tools.noise,id);
    if(id===820)return plaque(source,n,palette,tools);
    if(id>=212&&id<=215)return bridge(source,id,n,palette,tools);
    if(id===515||id===870)return drawbridge(source,id,n,palette,tools);
    if(id===702)return gun(n,tools);
    if(id===704)return (i,j)=>powder(i/2+0.25,j/2+0.25,tools);
    if(id===703){
        // The four clipped projectile poses retain their own offsets.
        return (i,j)=>{
            const x=i/2+0.25,y=j/2+0.25;
            const u=x+4*(5-source.left)-12,v=y+4*(5-source.above)-12;
            const r=hypot(u,v);
            if(r>=11.94)return -1;
            return light(0x3f4045,67*bell(hypot(u+3.4,v+4.4),2.91)-30*bell(r-11,1.74)-1.9*(u+v));
        };
    }
    if(id===368||id===369)return tread(source,id,n,seed,tools);
    if(id===402)return ferryDeck(source,n,tools);
    if(id===1014||id===1016)return pier(source,id,n,seed,tools);
    return stair(source,id,palette,tools);
}
