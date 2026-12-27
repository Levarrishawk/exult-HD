// SPDX-License-Identifier: GPL-2.0-or-later
// Jhelom. The residents sharing 462 keep its original registration.
// Dupre already has a companion profile.
import {light,mix,outline} from './portraits.mjs';
import {civilianArt} from './residents.mjs';
import {townDye} from './townsfolk.mjs';
import {human,hairColor,outfit,fitCap} from './cove-minoc.mjs';

export const jhelom=new Map([
    [119,462],[125,462],[126,463],[127,460],[121,462],
    [120,451],[124,455],[122,452],[123,454]
]);

const {abs,sin,cos,hypot,exp,max,min}=Math;
const bell=(x,w)=>exp(-((x/w)**2));
const tone=([a,b,c],t)=>t<0.5?mix(a,b,t*2):mix(b,c,t*2-1);
const fair=[0x692f22,0xcb855e,0xffdfbf],copper=[0x4d2117,0xaf603e,0xffc186];
const tan=[0x432016,0x9f4e2d,0xe59465],umber=[0x34140f,0x813e22,0xcf8556];
const chestnut=[0x24100e,0x653016,0xb76b32],walnut=[0x130c10,0x412019,0x935132];
const black=[0x0b0910,0x292128,0x766b6a],red=[0x390810,0xac1222,0xff5044];
const flax=[0x532508,0xd59428,0xffea85],iron=[0x181520,0x79767a,0xeee8d9];
const green=[0x101d10,0x364e21,0x8fa14f],amber=[0x4c210c,0xbd5b0c,0xffbf45];
const gold=[0x673606,0xda9322,0xffeb95],blue=[0x121745,0x2945b3,0x7c9bff];
const linen=[0x423335,0xbaac98,0xfff5de],earth=[0x231415,0x634034,0xb78765];

// Portrait geometry is separate from body size. Use a narrower crop
// for short hair, leaving a little more volume for ringlets and hats.
const faces=new Map([
    [119,{hair:walnut,skin:tan,trim:green,width:1.02,height:1.03,beard:true,brow:0.19,jaw:0.54,wave:0.75}], // De Snel
    [125,{hair:red,skin:copper,trim:red,width:1.08,height:0.97,beard:true,smile:true,jaw:0.84,brow:0.14,wave:0.74}], // Vokes
    [126,{hair:flax,skin:[0x38170f,0x96411d,0xd78550],trim:iron,width:0.97,height:1.02,long:true,short:true,wave:1.24,part:-4,lip:0xd92b42,brow:0.21,iris:0x303f91}], // Syria
    [127,{hair:chestnut,skin:copper,trim:green,width:0.93,height:1.06,brow:0.083,curve:-0.04}], // Timmons
    [121,{hair:walnut,skin:umber,trim:linen,width:1.04,height:1.01,age:true,brow:0.04,beard:true}], // Kliftin
    [120,{hair:walnut,skin:fair,trim:blue,width:1.03,height:0.96,smile:true,curve:0.045}], // Joseph
    [124,{hair:chestnut,skin:copper,trim:linen,width:0.9,height:1.09,brow:-0.12,curve:-0.056}], // Sprellic
    [122,{hair:black,skin:copper,trim:green,width:0.98,height:1.04,long:true,short:true,part:1,wave:1.35,smile:true,lip:0xe22f4b,gaze:0.67}], // Ophelia
    [123,{hair:flax,skin:fair,trim:linen,width:1.13,height:0.94,jaw:0.76,short:true,curve:-0.082,lip:0xba4532}] // Daphne
]);
const wrap=outline(-14,26,-15,18,-8,15, -3,11,5,14, 14,16,14,24,
    15,28,12,32, 6,26,0,25, -6,22,-14,26);
const tie=outline(11,26,17,25,16,31, 14,36,17,44, 12,42,12,37,
    10,43,6,44, 10,34,11,26);
const bonnet=outline(-15,23, -16,19,-11,18, -7,15,-6,13, 1,9,9,13,
    15,15,17,22, 18,26,14,28, 3,23,-6,24, -14,27,-15,23);
const quill=outline(8,21,6,13,12,10, 17,10,18,14, 16,13,14,14,
    18,16,17,18, 14,16,11,18, 10,20,8,21);
const curl=outline(-14,26,-13,17,-3,15, 0,15,4,18, 0,19,-2,22,
    -3,25,-8,26, -6,25,-6,23, -8,26,-14,26);
const sideLock=outline(7,21,15,19,15,29, 15,37,18,41, 16,45,12,43,
    13,46,10,46, 11,42,8,40, 5,35,7,21);
const fringe=outline(-12,27,-14,20,-6,17, 4,14,10,20, 14,24,11,30,
    8,26,4,26, 2,29,0,26, -2,24,-4,26, -9,24,-12,27);

function headwear(npc,x,y,back){
    const r=abs(x);
    if(npc===120){
        const u=back?-x:x;
        const pin=hypot(u-9,y-19.7);
        if(pin<2)return tone(gold,0.92-0.3*pin-0.12*(y-20));
        if(quill(u+2.39,y-2.52))return tone(blue,0.59+0.24*cos(1.8*u+1.4*y)-0.19*bell(y-19,1.44));
        if(bonnet(u,y)){
            const band=y-22.15-0.014*(u+3)**2;
            return tone(amber,0.21+0.56*bell(y-15.5+0.24*u,3.46)+0.26*bell(band,1.16)
                -0.18*bell(band+1.6,0.94)+0.06*cos(u*0.78+y*0.21));
        }
    }
    if(npc===121){
        const u=back?-x:x;
        const knot=hypot(u-12.91,y-28.11);
        if(knot<2.63)return tone(earth,0.7-0.23*knot);
        if(wrap(x,y)||tie(u,y)){
            const fold=y+0.19*u-0.021*u*u;
            return tone(earth,0.25+0.52*bell(fold-17,4.85)+0.1*cos(fold*1.41)
                +0.19*bell(u-14,1.5)+0.05*sin(1.7*x+0.26*y));
        }
        if(!back){
            const strap=y-29.74+0.41*(x+10.41);
            const d=hypot((x+10.32)*1.17,y-30.23);
            if(d<3.23||abs(strap)<0.76&&x>=-12.8&&x<8)
                return tone(walnut,0.15+0.26*bell(d-1.75,0.68)+0.12*bell(strap+0.3,0.3));
        }
    }
    if(npc===123||npc===127){
        const band=back?y-24.3+0.021*x*x:y-(npc===127?20.2:17.74)-0.029*(x+4)**2;
        if(r<13.74&&abs(band)<(npc===123?1.95:1.13))
            return tone(npc===123?blue:gold,0.38+0.44*bell(band+0.51,0.78)+0.09*cos(x*1.85));
    }
    return -1;
}

function portrait(npc,x,y,back){
    const m=faces.get(npc);
    const hat=headwear(npc,x,y,back);
    if(hat>=0)return hat;
    if(npc===123&&sideLock(x,y))return hairColor(m,x,y,back);
    if(!back){
        if(npc===124){
            // Sprellic's round frames sit below his fringe, with a short
            // bridge and a glint at the upper edge of the near lens.
            const glass=hypot((x+4.5)*0.98,y-30.39);
            const far=hypot((x+11.22)*1.37,y-30.4);
            if(abs(glass-3.38)<0.57||abs(far-2.74)<0.54||
                (x>-9.8&&x<-7.7&&abs(y-29.8)<0.71)||(x>-1&&x<5.5&&abs(y-29.7+0.14*x)<0.56))
                return light(0x241a19,46*bell(y-27,0.85));
            if(hypot(x+3.09,y-28.94)<0.78)return 0xece6c8;
        }
        if(npc===125||npc===119||npc===121){
            const u=x+8.08,d=y-36.26-0.096*u*u;
            if(npc===125&&abs(u)<3.55&&abs(y-38.12+0.064*u*u)<0.79)
                return light(0xffe5c5,-36*bell(abs(u)-3.34,0.71));
            if(abs(d)<1.16&&x>-12.5&&x<-2.2)return tone(m.hair,0.36+0.2*bell(d+0.5,0.66)+0.06*cos(2.9*x));
        }
        if(npc===122){
            const hoop=hypot(x-4.68,(y-36.16)*0.88);
            if(hoop<1.3)return tone(red,0.78-0.34*hoop);
            if(hoop<2.01)return tone(gold,0.52+0.29*cos(x));
        }
        if(npc===126||npc===122){
            if(curl(x+(npc===126?1:0),y+0.5*sin(x*1.64))){
                const t=y+0.43*x-18.5;
                return tone(m.hair,0.31+0.39*bell(t,3.6)+0.12*sin(t*2.1)+0.07*cos(1.5*x));
            }
        }
        if((npc===124||npc===127)&&fringe(x,y+0.26*sin(x*2.4))){
            return hairColor(m,x,y,back);
        }
    }
    let c=human(npc,x,y,back,m);
    if(c<0)return c;
    if(npc===124){
        const temple=bell(x-9.2,3.24)*bell(y-27.21,5.2);
        c=mix(c,iron[2],0.48*temple);
        if(!back&&hypot(x+4.56,y-30.39)<3.23)c=mix(c,0x9dbac0,0.18);
    }
    if(!back&&npc===123)c=mix(c,0xb74a37,0.29*bell(x+2.7,3.71)*bell(y-34,1.66));
    if(!back&&npc===126)c=light(c,-29*bell(y-29.4+0.16*(x+4),0.85)*bell(x+4,3.1));
    return c;
}

// Keep the red waist sash and the warm buff tunic of the common body.
// The three wearers differ at the throat, cuffs and waist.
// Front-facing idle poses. Follow each bent forearm along its own
// diagonal. Do not paint a fixed cuff over the hand during a reach.
function finishSleeve(id,u,v,c,mat){
    const mail=id===462||id===463;
    if(mat===178){
        const far=u< -5;
        const height=id===462?85:id===463?82:id===460?92:id===455?91:87;
        const end=far?(mail?66:64):height;
        const wrist=v-end+(far?-0.24:id===463?-1.28:id===462?-0.72:-0.97)*(u-(far?-16:9));
        const along=far?u+17:0.71*(u+v-end-9);
        const roll=bell(wrist,7);
        const hand=18*bell(along+1.4,2.9)-11*bell(along-2.8,1.18)
            +bell(wrist-2,2.7)*(9*cos(3.25*along)+8)-25*bell(wrist+3.25,0.72);
        c=light(c,hand*roll);
        if(mail&&!far){
            const edge=bell(wrist+6.8,3.38);
            c=light(c,edge*(18*bell(along+0.56,2.16)-26*bell(along-2.2,1.26)));
        }
    }
    if(id===462&&mat===118&&v>101){
        const joint=v-109+0.43*u;
        c=light(c,27*bell(joint+1.29,0.84)-32*bell(joint,0.82)
            +18*bell(abs(u)-8,2.1)*bell(v-117,10));
    }
    if(id===463&&v>93&&mat===134){
        const rim=v-108+0.21*u;
        c=light(c,22*bell(rim+1.51,0.91)-26*bell(rim,0.9)+11*bell(abs(u)-9,3.08));
    }
    return c;
}

function uniform(npc,id,n,u,v,mat,base,value,back,turned,weight){
    const m=faces.get(npc);
    const x=u+(back?0:2.5),r=abs(x);
    let c=outfit(npc,m,id,u,v,mat,base,value,back,turned,weight);
    if(mat===178&&v>53&&v<100)c=mix(c,tone(m.skin,(190-value)/11),0.68);
    const grain=0.027*cos(x*1.67+0.23*v);
    if(id===462||id===463){
        if(mat===118){
            const t=(133-value)/12;
            const bend=abs(u)-16+0.13*(v-54);
            const rim=v-56+0.076*bend*bend;
            c=tone(iron,t+grain);
            c=light(c,22*bell(t-0.89,0.1)+bell(bend,7)*(26*bell(rim+1.43,1)-42*bell(rim,1.19)));
            if(id===463&&r<15&&v<104){
                const scale=sin(u*1.74+1.5*sin(v*1.1))*cos(v*1.95);
                c=light(c,15*scale-24*bell(v-44,4.1));
            }
        }
        if(mat===134){
            const t=(146-value)/10.4;
            if(id===462){
                const trim=npc===119?[0x3b2a1d,0x987346,0xeabe80]:
                    npc===125?[0x402416,0xad6d32,0xfac376]:[0x35251c,0x895537,0xc69063];
                c=tone(trim,t+grain+0.055*cos(0.46*x+0.13*v)+0.09*bell(x-2,9)*bell(v-58,8));
                const edge=v-90+0.31*x;
                c=light(c,17*bell(edge,1.2)-20*bell(edge-1.6,1.18));
                if(!turned&&v>52&&v<68&&r<3.2){
                    const button=hypot(x+0.4,((v-51.5)%5.7)-2.9);
                    if(button<1.14)c=tone(gold,0.69-0.22*x);
                }
            }else c=tone(earth,t);
        }
        if(!turned&&v>39&&v<58&&r<15){
            const line=v-(back?49:54)+0.034*r*r;
            if(line<0){
                const edge=npc===119?gold:npc===121?earth:iron;
                c=tone(line>-1.75?edge:m.trim,0.41+0.25*bell(line+4,2.38)+grain-0.19*bell(v-42,3.6));
            }
            if(!back&&hypot(x,v-53)<2.3)c=tone(npc===126?red:gold,0.56-0.14*x-0.19*(v-53));
        }
        if(mat===16){
            c=tone(red,(30-value)/9+grain);
            if(!turned&&id===462){
                const clasp=hypot(u+3.8,v-72);
                if(clasp<2.95)c=tone(gold,0.65-0.12*(v-72)+0.15*cos(clasp*3.7));
            }
        }
    }
    if(!turned&&npc===120&&v>39&&v<52-0.019*x*x&&r<15){
        const trim=v-51+0.026*x*x;
        c=tone(trim>-1.81?gold:blue,0.57+0.19*bell(trim+3,2.2)+grain);
        if(abs(trim+4.9)<1.59&&cos(x*1.06)>0.06)c=tone(gold,0.7+grain);
    }
    if(!turned&&npc===124&&r<12&&v>40&&v<54-0.51*r){
        const fold=v-49+0.36*r;
        c=tone(linen,0.54+0.24*bell(fold+0.66,2.06)-0.19*bell(fold-1.13,0.73)+grain);
    }
    return n===16?finishSleeve(id,u,v,c,mat):c;
}

export function jhelomArt(npc,n){
    const id=jhelom.get(npc);
    const width=npc===120?0.82:npc===124?0.77:npc===125?0.86:0.8;
    const art=civilianArt(id,n,{
        npc,townPose:true,walkShoulders:true,longHair:[452,454,463].includes(id),
        portrait:(u,v,back)=>{
            const ink=portrait(npc,u/width,26+(v-27.64)/0.81,back);
            // The shortened profile leaves room above the collar. Extend
            // the neck into that space without lifting either shoulder.
            const m=faces.get(npc),r=abs(u-0.8);
            const base=back?40.8:43.7;
            const collar=base-0.064*(u+0.25)**2;
            const locks=m.long||npc===121||npc===123;
            if(ink>=0){
                // Keep the chin, beard and loose hair ahead of the neck.
                if((!back&&u<1.8&&v<(m.beard?45.4:41.4))||v<37.5||
                    locks&&(back&&m.long||u>3.1||npc===121&&u< -5))return ink;
                if(v>collar||r>5.8)return -1;
                return ink;
            }
            if(v>=33.5&&v<collar&&r<4.6+0.12*(v-36))
                return tone(m.skin,0.16+0.26*bell(u-2,3.1));
            return -1;
        },
        dyeMap:(u,v,k,back)=>{
            if(id===463&&v<60&&abs(u)<22&&
                ((k>=157&&k<=162)||(k>=178&&k<=191)||(k===0&&abs(u)<15&&v>38)))return 128;
            return townDye(id,u,v,k,back);
        },
        dress:(...args)=>uniform(npc,id,n,...args)
    });
    // Shape 463 has loose black hair trailing beyond the raised arm.
    // Remove the two remnants exposed by the shorter golden locks.
    if(id===463&&(n===27||n===28)){
        const original=art.profile;
        art.profile=(x,y,covered)=>{
            if((n===27&&x<9.5&&y>20&&y<24)||(n===28&&x>=49&&y>76))return -1;
            return original(x,y,covered);
        };
    }
    return fitCap(art,id,n);
}
