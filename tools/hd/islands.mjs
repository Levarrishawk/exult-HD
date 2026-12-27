// SPDX-License-Identifier: GPL-2.0-or-later
// New Magincia and Moonglow. Katrina, Alagner, the three farmers,
// Balayna and Rankin already have individual renders in other sets.
import {light,mix,outline} from './portraits.mjs';
import {civilianArt,projection} from './residents.mjs';
import {townDye} from './townsfolk.mjs';
import {human,hairColor,outfit} from './cove-minoc.mjs';
import {figure} from './figures.mjs';
import {medallion} from './fellowship.mjs';
import {canine} from './woodland.mjs';

export const islands=new Map([
    [129,451],[130,455],[131,456],[132,265],[133,452],
    [134,451],[135,458],[136,462],[137,265],
    [150,446],[153,446],[152,448],[159,448],[248,318],[249,318],
    [118,454],[160,265],[161,462],[162,445],[163,455],[164,462],[165,477]
]);

const {abs,sin,cos,hypot,exp,min,max}=Math;
const bell=(x,w)=>exp(-((x/w)**2));
const tone=([a,b,c],v)=>v<0.5?mix(a,b,v*2):mix(b,c,v*2-1);
const fair=[0x652d20,0xcf895f,0xffe2c1],tan=[0x47231b,0xb0653b,0xffcb97];
const olive=[0x48251a,0xa16b48,0xe9c394],deep=[0x381516,0x92411f,0xe28e47];
const chestnut=[0x220e0b,0x76381d,0xdb8441],black=[0x080811,0x241c23,0x62565c];
const oak=[0x1f120d,0x5e371c,0xb0804f],grey=[0x252022,0x827467,0xe6d8c0];
const flax=[0x622904,0xe5a120,0xfff495],honey=[0x48220c,0xaf6a23,0xffcc71];
const blue=[0x101738,0x23479e,0x7094f3],sky=[0x182335,0x3d6289,0x88b7db];
const plum=[0x271126,0x812461,0xde6999],violet=[0x230d38,0x7c2a91,0xe884d3];
const jade=[0x102317,0x3c762c,0x98ce59],sage=[0x121b0c,0x54722b,0xbcd579];
const red=[0x38091a,0xad1223,0xf54e38],wine=[0x280f18,0x752034,0xd94141];
const linen=[0x4e372d,0xc4b399,0xfff7df],bronze=[0x321e0d,0x8c5728,0xe4a062];
const iron=[0x121622,0x747787,0xe7edf0],gold=[0x6b320b,0xd58a18,0xffef8a];
const twins={hair:honey,skin:fair,width:1.05,height:0.99,smile:true,age:true,iris:0x4e4436};
const portraits=new Map([
    [129,{hair:oak,skin:fair,trim:gold,width:1.1,height:1.01,strong:true,smile:true}], // Russell
    [130,{hair:black,skin:olive,trim:bronze,width:1.05,height:1.04,part:-2,brow:0.24,smile:true}], // Boris
    [131,{hair:chestnut,skin:fair,trim:linen,width:1.06,height:1,age:true,part:1,wave:1.48,lip:0xac2023,long:true}], // Magenta
    [132,{hair:flax,skin:fair,trim:oak,width:1,height:1.04,brow:0.15,wave:0.75,curve:-0.07}], // Henry
    [133,{hair:[0x060615,0x161534,0x4f4e78],skin:fair,trim:sky,width:0.94,height:1.01,long:true,part:-1,smile:true,lip:0xc72f3a,short:true}], // Constance
    [134,{hair:black,skin:olive,trim:wine,width:1.05,height:1.06,strong:true,part:-5,long:true,wave:0.57,smile:true}], // Robin
    [135,{hair:oak,skin:tan,trim:linen,width:1.08,height:1.08,beard:true,brow:0.24,jaw:0.97}], // Battles
    [136,{hair:honey,skin:fair,trim:iron,width:1.01,height:1.08,strong:true,part:2,jaw:0.83,brow:0.3}], // Leavell
    [137,{hair:grey,skin:tan,trim:bronze,width:1.02,height:1.06,age:true,long:true,wave:0.38,beard:true}], // Sam
    [150,{hair:[0x140c10,0x361c19,0x74422b],skin:fair,trim:plum,width:0.98,height:1.06,long:true,lip:0xc52838,iris:0x334058}], // Penumbra
    [153,{hair:[0x3b1a0a,0xa5662c,0xf0bc72],skin:fair,trim:sage,width:1.06,height:1.01,wave:1.27,part:-5,long:true,smile:true,short:true}], // Mariah
    [152,{hair:black,skin:fair,trim:blue,width:0.95,height:1.08,part:4,wave:0.97,brow:0.27,lip:0xa14a3b}], // Zelda
    [159,{hair:flax,skin:fair,trim:violet,width:1.01,height:0.99,long:true,wave:0.71,part:-3,short:true,lip:0xbc4638}], // Jillian
    [248,{...twins,trim:violet}], // Brion
    [249,{...twins,trim:jade}], // Nelson
    [118,{hair:flax,skin:deep,trim:red,width:1.02,height:1,wave:1.5,part:1,long:true,lip:0xd63c38,smile:true}], // Carlyn
    [160,{hair:honey,skin:fair,trim:oak,width:1.04,height:0.99,brow:0.23,curve:-0.1,age:true}], // Effrem
    [161,{hair:oak,skin:tan,trim:iron,width:1.07,height:1.04,smile:true,strong:true}], // Chad
    [162,{hair:black,skin:olive,trim:gold,width:0.97,height:1.08,age:true,brow:0.09,smile:true}], // Elad
    [163,{hair:black,skin:fair,trim:bronze,width:1.13,height:1.01,wave:0.43,strong:true,jaw:0.91}], // Phearcy
    [164,{hair:honey,skin:tan,trim:gold,width:1.07,height:0.97,part:-3,smile:true,jaw:0.68}] // Addom
]);

const scholar=outline(-15,25,-17,22,-14,21, -14,18,-10,14, -4,12,3,12,
    12,13,14,18, 14,20,16,22, 18,25,14,27, 7,25,-2,24, -10,24,-15,25);
const felt=outline(-15,28,-16,24,-12,22, -10,16,0,9, 7,12,9,18,
    13,19,15,25, 16,29,10,28, 3,25,-4,25, -11,25,-15,28);
const helm=outline(-14,27,-13,17,-7,14, -6,12,-2,11, 6,12,10,18,
    15,23,13,34, 9,39,6,37, 8,29,3,27, -7,24,-14,27);
const forelock=outline(-13,23,-9,15,-1,16, 9,16,11,23, 8,27,4,29,
    6,25,0,23, -2,25,-6,28, -4,25,-6,24, -10,23,-13,23);
const ringlet=outline(7,19,15,15,15,27, 14,33,17,38, 14,38,14,44,
    11,41,10,45, 5,43,7,38, 2,36,6,33, 9,29,7,19);

function headgear(npc,x,y,back,m){
    const r=abs(x),u=back?-x:x;
    const band=y-23.4-0.017*(u+4)**2;
    const lightSide=bell(x+5,9.1);
    if(npc===248||npc===249){
        if(scholar(x,y)){
            const braid=abs(band+2)<0.81;
            const pleat=0.063*cos(x*1.73+0.06*y)+0.07*sin(0.9*x+0.8*y);
            return tone(braid?gold:m.trim,0.21+0.45*lightSide+0.24*bell(band-0.34,0.87)
                -0.29*bell(band+3.4,0.95)+pleat);
        }
        if(!back){
            const lens=min(hypot((x+4.21)*0.91,y-30.9),hypot((x+11.4)*1.36,y-30.9));
            if(abs(lens-3.04)<0.65||abs(y-30.21+0.09*x)<0.55&&(x>-1&&x<6||x>-10&&x<-7))
                return light(0x40271a,91*bell(y-28,0.86));
            if(hypot(x+2.7,y-29.52)<0.73)return 0xffecb4;
        }
    }
    if(npc===161&&helm(u,y)){
        const ridge=u+5+0.019*(24-y)**2;
        const d=band-1.21;
        const rivet=hypot(u-9.58,y-28.11);
        if(rivet<1.47)return tone(gold,0.64-0.26*(y-28.11));
        return tone(iron,0.07+0.59*lightSide+0.22*bell(x-9,2.5)+0.2*bell(y-17,3.4)
            +0.36*bell(ridge,0.85)-0.21*bell(ridge+1.31,0.95)
            -0.43*bell(d+1.71,1.14)+0.38*bell(d+0.41,0.71)-0.19*bell(d-0.82,0.95));
    }
    if((npc===129||npc===160)&&felt(u,y)){
        const crease=band+1.4;
        return tone(npc===129?blue:sage,0.09+0.51*lightSide+0.11*sin(0.43*u+0.11*y)
            +0.25*bell(crease,1.23)-0.23*bell(crease+2.17,1.24)+0.1*bell(u-11,2.23));
    }
    if(npc===162&&hypot(x/12.79,(y-20.8)/9.17)<1&&band<-0.28)
        return tone(red,0.33+0.34*lightSide+0.12*cos(0.54*u)-0.21*bell(band+2.75,1.13));
    if(npc===150||npc===159){
        const line=y-(back?26:23.7)-(back?-0.018:0.022)*(u+3)**2;
        if(npc===150&&!back&&hypot((u+5)*0.91,line+1.32)<1.94)return tone(gold,0.48-0.23*line);
        if(r<13.2&&abs(line)<1.39)return tone(npc===150?gold:violet,0.3+0.41*lightSide-0.21*line);
    }
    return -1;
}

function head(npc,x,y,back){
    const m=portraits.get(npc);
    const cap=headgear(npc,x,y,back,m);
    if(cap>=0)return cap;
    if(!back){
        if(npc===134&&abs(hypot(x-4.93,(y-36.44)*0.82)-1.69)<0.7)
            return tone(gold,0.68-0.15*(y-36.44));
        if(npc===161||npc===130||npc===135||npc===137){
            const r=abs(x+8.25),d=y-36.7-0.064*r*r;
            if(r<5.91-0.22*d&&abs(d)<(npc===130?0.98:npc===161?1.94:1.64)+0.14*sin(3.21*x))
                return tone(npc===137?bronze:m.hair,0.39-0.14*d+0.11*cos(2.19*x-d));
        }
        if([130,131,134,152,153,118].includes(npc)&&forelock(x,y+(npc===152?-1:0)))
            return hairColor(m,x,y,false);
        if(npc===137&&y>37&&y<51+0.5*sin(2.4*x)&&abs(x+6)<9.1-(y-37)*0.52)
            return tone([0x120e10,0x43332c,0xa79b88],0.27+0.18*cos(1.9*x+y*0.25)+0.15*bell(y-44,3.63));
    }
    if((npc===118||npc===131||npc===153||npc===152)&&ringlet(x+0.8*sin(y*1.47),y+(npc===152?5:0)))
        return hairColor(m,x,y,back);
    let c=human(npc,x,y,back,m);
    if(c<0)return c;
    if(npc===136&&y<22.5+0.06*x*x&&abs(x)<11.4)
        c=tone(honey,0.24+0.43*bell(y-19,6)+0.17*cos(3.8*x+0.41*y));
    if(npc===150&&!back)c=mix(c,0x483341,0.54*bell(x+5,3.8)*bell(y-29,1.3));
    if(npc===134&&!back)c=light(c,-19*bell(x+1,4.51)*bell(y-38.3,1.88));
    return c;
}

// Use a small neck overlap so the face follows the angle of the body.
// The side locks and beard have their own outlines beyond the jaw.
function profile(npc,u,v,back){
    const m=portraits.get(npc);
    const width=npc===130||npc===163?0.83:npc===162?0.77:0.8;
    const ink=head(npc,u/width,26+(v-27.64)/0.81,back);
    const collar=(back?41.5:43.8)-0.061*(u+0.2)**2;
    if(ink>=0){
        if(v<37.75||!back&&u<2&&v<(m.beard?48.45:41.6)||m.long&&(back||u>3.1))return ink;
        return v>collar||abs(u-0.8)>5.9?-1:ink;
    }
    return v>33.6&&v<collar&&abs(u-0.8)<4.8+0.12*(v-36)
        ?tone(m.skin,0.13+0.29*bell(u-2,3.3)):-1;
}

// Preserve the different materials on the shared bodies. The gold
// trim on the scholars' robes and the collar studs turn with the torso.
function clothing(npc,id,u,v,mat,base,value,back,turned,weight){
    const m=portraits.get(npc);
    const x=u+(back?0:2.8),r=abs(x);
    const fold=0.068*cos(u*0.66+sin(0.15*v))+0.029*sin(1.63*u+0.28*v);
    let c=outfit(npc,m,id,u,v,mat,base,value,back,turned,weight);
    if(mat===178&&v>50&&v<95)c=mix(c,tone(m.skin,0.06+(190-value)/12.4+fold),0.67);
    const robe=id===318||id===448||id===445||id===446;
    if(robe){
        const color=npc===162?plum:npc===159?bronze:m.trim;
        const mantle=npc===150?wine:npc===153?sage:npc===159?violet:npc===162?red:color;
        if(mat===102||mat===118){
            const shade=mat===102?(118-value)/9.7:(133-value)/14;
            c=tone(color,0.08+0.78*shade+fold);
            if(!turned&&r<17&&v>40&&v<104){
                const edging=v-53+0.016*x*x;
                const seam=r-9.3+0.14*(v-54);
                if(edging<2.7||abs(seam)<2.62&&v<77)
                    c=tone(edging>1.3&&edging<2.7||abs(seam)>1.6&&edging>2.7?gold:mantle,
                        0.51+0.2*bell(edging-0.9,1.5)+fold-0.22*bell(v-43,2.99));
                if(abs(v-77+0.018*x*x)<2.18)
                    c=tone(npc===162?gold:bronze,0.49+fold+0.2*sin(v*1.21+0.2*u));
            }
        }
    }
    if(robe&&mat===31)c=tone(oak,0.12+(46-value)/8);
    if(robe&&mat===178&&v>96&&!turned)c=tone(oak,0.09+(191-value)/11);
    if(id===448&&mat===16)c=tone(m.skin,0.46+fold);
    if(id===462){
        if(mat===118){
            const glint=bell(v-52,3.42)*bell(r-16,4.1);
            c=tone(iron,(132-value)/11.3+fold+0.22*glint);
        }
        if(mat===134||mat===31){
            const t=mat===134?(148-value)/12:(46-value)/9;
            c=tone(npc===161?sky:npc===136?oak:bronze,0.08+0.81*t+fold);
        }
        if(mat===16)c=tone(npc===161?blue:wine,(30-value)/9.5+fold);
    }
    if(id===458&&mat===16)c=tone(red,0.02+(30-value)/10+fold);
    if(npc===134&&mat===74)c=tone(wine,(87-value)/11+fold);
    if(npc===118&&mat===31)c=tone(red,(46-value)/9+fold);
    if(!turned&&v>39&&r<15){
        const edge=v-53+0.026*x*x;
        if(edge<0&&edge>-13){
            const fabric=npc===162?red:m.trim;
            c=tone(edge>-1.6&&[129,162,248,249,164,163].includes(npc)?gold:fabric,
                0.29+0.31*bell(edge+3,3.02)+fold-0.2*bell(v-43,1.99));
            if(npc===118&&abs(edge+2.4)<1.55&&cos(x*1.61)>-0.12)c=tone(linen,0.71-0.17*(edge+2.4));
        }
        if(!back&&[150,153,159,131,133,164].includes(npc)&&hypot(x,v-53)<2.1)
            c=tone(npc===131?wine:gold,0.55-0.19*x-0.14*(v-53));
        if(npc===162&&edge<3&&edge>-3&&cos(x*1.43)>-0.11)c=tone(gold,0.54+0.21*cos(edge));
    }
    return npc===163?medallion(c,u,v,mat,back,turned):c;
}

// Trace the forward sleeve down to the hand at rest. Each robe has a
// different original wrist position and the two hands are foreshortened.
function sleeve(id,a,b,mat,c,trim){
    const dx=id===446?8:0;
    const x=a-dx,y=b;
    if(x<25||x>86||y<34||y>69)return c;
    const near=x>50;
    const along=near?0.63*(x-68)+0.78*(y-60):0.91*(x-35)+0.41*(y-60);
    const cross=near?0.78*(x-68)-0.63*(y-60):-0.41*(x-35)+0.91*(y-60);
    if(mat===178)return light(c,19*bell(cross+1.6,1.8)-14*bell(cross-3,1.21)
        +10*cos(2.26*cross)*bell(along-2,2.52));
    const edge=abs(cross)-(6.9-0.11*along);
    if(edge>2.2||along>2)return c;
    if(abs(along+5.21)<1.06&&edge<0)return tone(trim,0.66+0.15*cos(0.52*cross));
    const w=bell(along+9,10.5);
    return light(c,w*(24*bell(cross+3,3.5)-34*bell(edge,1.63)-22*bell(along+3.74,1.12)));
}

// Shape 446 originally hides part of each raised sleeve under grey
// hair. Reconstruct the exposed fold from the elbow to the shoulder.
const joins=new Map([
    [14,[20,38,49,68,7.6]],[15,[22,49,48,40,8.1]],
    [30,[21,40,51,61,7.8]],[31,[17,22,52,42,9.5]]
]);
function shoulder(npc,n,a,b){
    const [x,y,toX,toY,r]=joins.get(n);
    const dx=toX-x,dy=toY-y;
    const p=min(1,max(0,((a-x)*dx+(b-y)*dy)/(dx*dx+dy*dy)));
    const d=hypot(a-x-p*dx,b-y-p*dy);
    if(d>r+2.5*p)return;
    const fold=(b-y)*dx-(a-x)*dy;
    return tone(portraits.get(npc).trim,0.22+0.34*bell(d,r*0.71)
        +0.09*sin(fold*0.012)-0.19*bell(p-0.27,0.106));
}

// Frank shares the fox's fur and motion. Keep the green neckcloth and
// the white bib, carrying the stronger russet and pale cheeks from FACES.
function foxFace(x,y){
    // Coordinates follow the muzzle, even when the tail changes the
    // frame bounds. Both ears have a dark rim and a pale inner fold.
    const wave=0.064*sin(8.7*x+3.1*y)+0.04*cos(11.1*x-1.28*y);
    const coat=[0x451017,0xb62c17,0xff753c];
    const ivory=[0x6b392d,0xe4b793,0xfff3db];
    if(y<20.41){
        const u=x<3.42?x-0.78:0.45*(x-5.68)+0.89*(y-17.31);
        const v=x<3.42?y-19.56:0.89*(x-5.68)-0.45*(y-17.31);
        if(u<2.31&&abs(v)<0.83+0.29*u){
            const rim=abs(v)+0.12*sin(u*6.1)-u*0.41;
            if(u<0.27||rim>0.085)return tone(black,0.17+wave);
            return tone(ivory,0.79-0.64*bell(v+0.13,0.35)*bell(u-1.45,0.52)+wave);
        }
    }
    const dx=x-4.74;
    const brow=y-21.37+dx*0.3;
    const muzzle=y-22.91+0.55*abs(dx);
    let c=tone(coat,0.27+0.42*bell(dx+0.56,1.05)+wave+0.11*cos(3.6*x+y));
    if((x>6.34&&y>20.94)||muzzle>0)
        c=tone(ivory,0.77-0.24*bell(y-24,0.55)+wave);
    const near=dx>0,u=near?dx-0.92:dx+1.21;
    const eye=hypot(u/(near?0.76:0.54),(brow+u*0.18)/0.44);
    if(eye<1.07){
        if(hypot(u+0.11,brow+0.14)<0.125)return 0xfff5db;
        if(eye>0.8||abs(u)<0.124)return 0x1a0d10;
        return tone(gold,0.65+0.53*brow-0.19*eye);
    }
    if(eye<1.9)c=mix(c,brow>0?0xffe5ad:0x481215,(1.9-eye)*0.77);
    if(y>24.68||y>22.38&&dx<-1.85||y>21.16&&dx<-2.25&&y+0.42*dx>20.7)
        c=mix(c,0x32191c,0.86);
    if(dx>0.56&&dx<2.08&&abs(y-24.22+0.64*(dx-0.56))<0.1)return 0x713428;
    const snout=hypot(dx/0.85,(y-23.76)/0.61);
    if(snout<1)return light(0x160e11,78*bell(dx+0.22,0.32)*bell(y-23.52,0.12));
    return c;
}

function frank(source,n){
    const sample=canine(source,477,n);
    return (x,y)=>{
        const c=sample(x,y);
        if(c<0)return c;
        if(n>=16&&n!==29){
            const a=(x+0.5)/8-(n===20||n===23?1:0);
            const b=(y+0.5)/8-source.h+25;
            if(b>17.32&&a<7.93&&b>16.39+0.22*a&&a<6.35+0.24*(b-18))return foxFace(a,b);
        }
        const r=c>>16,g=c>>8&255,b=c&255;
        const strand=0.06*cos(x*0.91+sin(0.2*y))+0.04*sin(x*1.69-y*0.23);
        if(g>r+16&&g>b+19)return tone(jade,0.19+g/345+strand);
        if(r>75&&r>1.54*g&&b<99)
            return tone([0x4c1516,0xbd2b18,0xff6b39],0.08+r/326+strand);
        if(g>150&&b>117)return mix(c,0xfff1de,0.38+strand);
        return c;
    };
}

export function islandArt(source,npc,n,palette){
    const id=islands.get(npc);
    if(id===477)return frank(source,n);
    const art=civilianArt(id,n,{
        npc,townPose:true,walkShoulders:true,longHair:[452,454,456].includes(id),
        portrait:(u,v,back)=>profile(npc,u,v,back),
        dyeMap:(u,v,k,back)=>{
            if((id===445||id===448||id===446)&&k===0&&v>39&&v<94&&abs(u)<16)return 115;
            if(id===446&&k===0&&v>42&&v<82&&abs(u)<24)return 116;
            if(id===446&&v<69&&abs(u)<24&&k>=118&&k<=133)return 114;
            return townDye(id,u,v,k,back);
        },
        dress:(...args)=>clothing(npc,id,...args)
    });
    if(n===16&&[446,445,448,318].includes(id)){
        const shade=art.costume;
        art.costume=(a,b,mat,...args)=>sleeve(id,a,b,mat,shade(a,b,mat,...args),gold);
    }
    if(id===446||id===318&&n===15){
        // The two raised sleeves meet the old hair above the shoulders.
        // Follow the ink of the sleeve past the new, smaller hairline.
        const previous=art.profile,{x,y,s,c,turned}=projection(id,n);
        art.profile=(a,b,covered)=>{
            const ink=previous(a,b,covered);
            if(turned||ink>=0)return ink;
            const u=(a-x)*c-(b-y)*s,v=(a-x)*s+(b-y)*c+26;
            if(id===318){
                if(ink!==undefined)return ink;
                if(v<38&&abs(u)<24)return -1;
                return;
            }
            if(n%16>=14){
                const fabric=shoulder(npc,n,a,b);
                if(fabric!==undefined)return fabric;
                if(n===31&&a>58&&b<16)return -1;
                // Restore the arm behind the old long hair in spell poses.
                if(n===15&&(a<35&&b>37||a>73&&b>15))return;
                if(n===31&&(a<32&&b>6||a>74&&b>16))return;
                if(n===14||n===30){
                    if(a<24||b<19||u>16&&v<43||u< -17&&v<42)return;
                }
            }
            if(ink!==undefined)return ink;
            if(n===9&&u>18||n===24&&a>70)return;
            const radius=n===3||n===7||n===8||n===24?35:28;
            if(abs(u)<radius&&v<38.8+0.016*min(400,u*u)-0.032*max(0,abs(u)-19)**2)return -1;
        };
    }
    return figure(source,id,n,palette,art);
}
