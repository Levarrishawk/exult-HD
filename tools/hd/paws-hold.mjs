// SPDX-License-Identifier: GPL-2.0-or-later
// Paws and Serpent's Hold. Feridwyn, Camille, Menion, Richter and Tory
// already have their own Fellowship, worker or court artwork.
import {light,mix,outline} from './portraits.mjs';
import {civilianArt,projection} from './residents.mjs';
import {townDye} from './townsfolk.mjs';
import {human,hairColor,outfit} from './cove-minoc.mjs';
import {features} from './britain.mjs';
import {medallion} from './fellowship.mjs';
import {figure} from './figures.mjs';

export const pawsHold=new Map([
    [166,455],[168,454],[169,452],[170,265],[171,471],[172,455],
    [173,454],[174,449],[175,450],[176,455],[178,471],[179,454],
    [195,451],[193,464],[199,464],[198,462],[194,454],[201,456],[197,274]
]);

const {abs,sin,cos,hypot,exp,min,max}=Math;
const bell=(x,w)=>exp(-((x/w)**2));
const tone=([a,b,c],v)=>v<0.5?mix(a,b,v*2):mix(b,c,v*2-1);
const seam=d=>24*bell(d+0.87,0.81)-34*bell(d,0.85);
const fair=[0x5b2c22,0xcb845e,0xffdfb7],warm=[0x4a2317,0xac5b32,0xfcba82];
const olive=[0x48251a,0x9a6746,0xe8c692],umber=[0x2e1010,0x7d341b,0xd5864f];
const deep=[0x211418,0x56352b,0xb47653],oak=[0x26140d,0x694021,0xb28048];
const flax=[0x5a310b,0xc48a26,0xffe680],redhead=[0x2b0e0c,0x823b1f,0xcc7846];
const black=[0x080910,0x211a1b,0x544849],walnut=[0x1f0e0d,0x502816,0x93583b];
const flaxGrey=[0x392517,0x99764b,0xe5cd9b],claret=[0x360914,0xa40f29,0xef4251];
const plum=[0x2e1125,0x842f69,0xdb74a6],linen=[0x4b362a,0xc2af92,0xfff6df];
const buff=[0x362012,0x916133,0xd6aa67],sage=[0x161c0d,0x4d6930,0x9bbd5e];
const leaf=[0x112115,0x355721,0x789948],pewter=[0x131822,0x67636b,0xdbdbce];
const steel=[0x10121c,0x6e7683,0xe0e6ea],gold=[0x5b2908,0xd88a1d,0xffe492];
const cobalt=[0x070e34,0x1c3299,0x6479fb],leather=[0x25160f,0x693b1c,0xb0723e];
const faces=new Map([
    [166,{hair:black,skin:deep,trim:buff,width:1.12,height:1.02,age:true,smile:true,jaw:0.81}], // Thurston
    [168,{hair:flaxGrey,skin:fair,trim:leaf,width:1.1,height:1.03,part:0,brow:0.26,lip:0x903224}], // Brita
    [169,{hair:flax,skin:fair,trim:linen,width:0.98,height:1,part:-3,short:true,curve:-0.09}], // Alina
    [170,{hair:oak,skin:warm,trim:buff,width:1.13,height:0.96,strong:true,age:true}], // Merrick
    [171,{hair:oak,skin:fair,trim:sage,width:1.11,height:0.93,short:true,smile:true}], // Garritt
    [172,{hair:black,skin:warm,trim:linen,width:1.01,height:1.02,brow:0.12,part:1,gaze:0.79}], // Morfin
    [173,{hair:flaxGrey,skin:fair,trim:sage,width:1.12,height:1.01,age:true,smile:true}], // Beverlea
    [174,{hair:oak,skin:olive,trim:leather,width:0.96,height:1.08,brow:0.22,curve:-0.12}], // Komor
    [175,{hair:walnut,skin:olive,trim:buff,width:1.02,height:1.02,part:-3,wave:1.19,age:true}], // Fenn
    [176,{hair:[0x392008,0x985610,0xe5a131],skin:fair,trim:buff,width:1.06,height:0.97,smile:true,brow:0.14}], // Andrew
    [178,{hair:walnut,skin:warm,trim:walnut,width:0.96,height:1.02,short:true,curve:-0.11,brow:0.21}], // Tobias
    [179,{hair:oak,skin:warm,trim:linen,width:1.12,height:1.02,age:true,smile:true}], // Polly
    [195,{hair:walnut,skin:warm,trim:claret,width:1.04,height:1.05,age:true,beard:true,strong:true,brow:0.17}], // John-Paul
    [193,{hair:walnut,skin:warm,trim:leaf,width:1.08,height:1.05,beard:true,brow:0.29,jaw:0.91}], // Pendaran
    [199,{hair:black,skin:olive,trim:steel,width:1,height:1}], // Denton
    [198,{hair:black,skin:umber,trim:cobalt,width:1.02,height:1.05,strong:true}], // Jordan
    [194,{hair:redhead,skin:fair,trim:claret,width:1.02,height:0.98,smile:true,short:true,lip:0xb21c2a,iris:0x305275}], // Jehanne
    [201,{hair:[0x220819,0x840d22,0xe73125],skin:[0x5c260b,0xdf8128,0xffdf6a],trim:plum,
        width:0.95,height:1.06,part:3,long:true,wave:0.87,lip:0xcb1424,iris:0x466421}] // Leigh
]);

const cap=outline(-15,26,-13,16,-7,13, 2,10,11,14, 15,17,14,25,
    12,29,7,26, 4,24,-3,24, -10,24,-15,26);
const bonnet=outline(-14,27,-16,19,-9,15, -5,11,4,12, 14,14,14,24,
    13,29,11,32, 14,34,14,41, 12,45,8,45, 5,42,5,37, 7,32,6,24,
    -3,19,-14,27);
const side=outline(9,19,14,18,14,28, 18,37,14,44, 13,46,11,47,
    12,41,8,39, 4,33,6,29, 8,25,9,19);

// The eye slit and the ventilation holes follow the tilt of the visor.
// Leave the backplate closed and keep its rolled rim in both views.
function greatHelm(x,y,back){
    const r=abs(x);
    const dome=hypot(x/13.6,(y-25)/13.3);
    const jaw=44.6-0.033*(x+3)**2;
    if(y<25?dome>1:r>13.55-0.23*(y-25)||y>jaw)return -1;
    const z=x+4.8,edge=y-26.3-0.022*z*z;
    const shine=0.69*bell(z,8.8)+0.33*bell(x-9.9,2.4);
    const brow=y-25.4+0.024*x*x;
    if(y<24.4||back){
        let t=0.13+0.7*shine+0.31*bell(y-17,2.43)*bell(x+2.5,8.1);
        if(back)t-=0.25*bell(brow-9,2.4);
        return light(tone(steel,t),seam(brow-0.4)+seam(y-jaw+2.53));
    }
    const hinge=hypot(x-7.4,y-29.8);
    if(hinge<1.57)return tone(steel,0.67-0.29*(y-29.8)-0.19*hinge);
    if(edge>0&&edge<3.12&&x<4.9)return light(0x100d10,38*bell(edge-2.2,0.83)*bell(x+4.4,5));
    const cheek=x-5.5+0.17*(y-32);
    const plate=tone(steel,0.13+0.79*shine-0.24*bell(cheek,0.86)-0.2*bell(y-jaw+1,1.3));
    if(x<1&&y>31){
        const d=min(hypot(z+3.7,y-33.2),hypot(z,y-33),hypot(z-3.8,y-33.6),
            hypot(z+2,y-36.7),hypot(z-1.9,y-36.7));
        if(d<1.04)return 0x24212a;
        if(d<1.49)return light(plate,30);
    }
    return light(plate,seam(edge)+seam(edge-3.3)+seam(cheek)+seam(y-jaw+1.9));
}

function portrait(npc,x,y,back){
    const m=faces.get(npc),r=abs(x),q=back?-x:x;
    if(npc===199)return greatHelm(x,y,back);
    if(npc===193){
        // Short coif with overlapping rows of fine steel rings.
        const d=hypot(x/13.46,(y-25.4)/13.71);
        const rim=y-22.4-0.045*(x+3.7)**2;
        if((d<1||r<12.3&&y>25&&y<38.4-0.05*x*x)&&(back||rim<0||x>5.8)){
            const v=y+0.021*x*x;
            const links=cos((x+0.8*sin(1.34*v))*2.56)+sin(v*2.39);
            return tone(pewter,0.16+0.56*bell(x+4,10)*bell(y-19,13)+0.085*links
                -0.11*bell(rim,0.94)+0.13*bell(x-9,2.23));
        }
    }
    if(npc===198){
        const band=y-(back?28:30.2)-0.026*(x+3.8)**2;
        if(abs(band)<3.1&&r<13.17)
            return tone(cobalt,0.32+0.37*bell(x+3,7.5)+0.14*cos(band*1.27)-0.08*band);
        if(q>9.1&&q<14.64&&y>30&&y<45+0.63*(q-12))
            return tone(cobalt,0.34+0.25*bell(q-12,1.22)+0.1*sin(y*0.6));
    }
    if(npc===166||npc===195){
        const skull=hypot(x/13.02,(y-26.31)/13.1);
        const line=back?22-0.036*x*x:32.8-0.057*(x+2.3)**2;
        if(skull<1&&(back||y<26.1+0.021*x*x)){
            if(y>line&&(back||x>6||x<-11.8))
                return tone(m.hair,0.32+0.13*sin(x*2.51+y*0.66)+0.18*bell(y-line-1,1.5));
            return tone(m.skin,0.18+0.57*bell(x+3.6,10.9)*bell(y-21,11)
                +0.23*bell(x+4,4.18)*bell(y-18,2.37));
        }
        if(back)return y>26&&y<42&&r<6.71?tone(m.skin,0.28):-1;
        if(x>4&&y>=24&&y<35&&skull<1)return tone(m.skin,0.22+0.28*bell(x-5.2,2.6));
        return features(npc,m,x,y);
    }
    if(npc===179&&(back&&hypot(x/13.8,(y-26)/14.8)<1||bonnet(x,y))){
        const lip=y-24.4+0.27*x-0.029*x*x;
        return tone(linen,0.23+0.49*bell(x+4.1,11.6)*bell(y-20,13)+0.17*bell(lip,1.65)
            +0.081*cos(0.85*x+0.29*y)-0.18*bell(y-36,1.14));
    }
    if((npc===171||npc===174||npc===170||npc===176)&&cap(q,y+(npc===170?0.09*q:0))){
        const dye=npc===171?buff:npc===174?oak:npc===170?leaf:m.hair;
        const fold=y-21.96-0.02*(q+4)**2;
        return tone(dye,0.16+0.5*bell(x+4,12.8)*bell(y-16,6)+0.13*cos(fold*1.38)
            -0.18*bell(fold-1,0.94)+0.06*cos(x*0.69+0.24*y));
    }
    if(npc===168||npc===194){
        const outward=back?abs(x):x;
        const braid=outward-(back?9.1:8.2)-0.083*(y-30);
        if(y>23&&y<48.6&&abs(braid)<2.36+0.33*sin(2.62*y))
            return tone(m.hair,0.25+0.22*bell(braid+1,1.67)+0.14*cos(2.19*y+1.08*abs(braid))+0.13*sin(braid*2.1));
        if(npc===194&&!back&&abs(hypot((x-4.2)*1.21,y-35.69)-1.52)<0.67)
            return tone(gold,0.67-0.16*(y-35.69));
    }
    if(npc===173||npc===169){
        const bun=hypot((x-(back?4.8:10.5))*1.02,y-32.3);
        if(bun<6.25)return tone(m.hair,0.69-0.047*bun+0.12*cos(2.21*bun+0.63*x)+0.08*cos(x+y));
    }
    if(npc===175||npc===201){
        if(side(x+0.33*cos(1.5*y),y))return hairColor(m,x,y,back);
    }
    if(!back&&(npc===170||npc===193||npc===175)){
        const d=abs(x+8.05),lip=y-36.6-(npc===170?-0.057:0.06)*d*d;
        if(abs(lip)<1.43&&d<(npc===170?6.4:5.22)-lip*0.29)
            return tone(m.hair,0.41-0.13*lip+0.13*cos(x*2.3+lip));
    }
    let c=human(npc,x,y,back,m);
    if(c>=0&&npc===173)c=mix(c,0xc3aea0,0.5*bell(y-24,2.7)*bell(x-9,5.14));
    if(c>=0&&!back&&npc===171)c=mix(c,0xd34d34,0.42*bell(x+1,3.3)*bell(y-34,2.1));
    return c;
}

function profile(npc,u,v,back){
    const m=faces.get(npc);
    const child=pawsHold.get(npc)===471;
    const w=child?0.655:npc===199?0.89:npc===166?0.84:0.8;
    const h=child?0.651:0.81;
    const ink=portrait(npc,u/w,26+(v-27.63)/h,back);
    const neck=(child?38.9:back?41.6:43.7)-0.062*(u+0.23)**2;
    if(ink>=0){
        if(npc===199||v<(child?35.61:37.7)||!back&&u<1.8&&v<(m.beard?45.3:child?38.8:41.9)
            ||[168,194,198,201,175,179].includes(npc)&&(back||u>3.1))return ink;
        return v<neck&&abs(u-0.5)<5.8?ink:-1;
    }
    if(v>31.8&&v<neck&&abs(u-0.63)<(child?3.66:4.91))return tone(m.skin,0.2+0.23*bell(u-2.66,2.7));
    return -1;
}

// Keep the red surcoat and polished edges of the Hold's guard shape.
// The coif, faceplate and different collar colors stay with the wearer.
function guard(npc,u,v,mat,c,value,back,turned){
    const x=u+(back?0:2.8),r=abs(x);
    const lip=v-56.8+0.037*x*x;
    const ridge=0.15*bell(x+3,4.71)+0.14*bell(r-13,4.19);
    if(mat===118){
        let t=(132-value)/13+ridge;
        if(!turned){
            const shoulder=bell(r-15,6.6)*bell(v-52,8.19);
            t+=0.22*shoulder-0.15*bell(lip,1.7)+0.25*bell(lip+1.8,0.82);
            if(v>73)t+=0.13*bell(v-101+0.011*x*x,2.44)-0.19*bell(v-104+0.01*x*x,1.13);
        }
        c=tone(steel,t);
    }
    if(mat===1)c=tone(npc===193?gold:[0x33200e,0xaa7739,0xfde1a4],(14-value)/12+0.11*cos(u*0.89));
    if(mat===16)c=tone(claret,0.08+(30-value)/9.61+0.06*sin(u*0.6+v*0.13));
    if(!turned&&r<16&&v>38&&lip<0){
        if(npc===193)return light(tone(leaf,0.3+0.35*bell(lip+3.2,3.9)+0.1*cos(x*0.96)),seam(lip+1.63));
        return light(tone(pewter,0.13+ridge+0.23*bell(lip+1.9,1.8)),seam(lip+3.67));
    }
    if(!turned&&v>56&&mat===118){
        // Rolled rims at the pauldrons and knees. Put the darkest fold
        // just under the lip, so it remains legible at display size.
        const joint=v-67+0.041*(r-15)**2;
        const knee=v-111+0.044*(r-11)**2;
        const grain=2.1*cos(2.1*v+0.3*x)+3.1*sin(0.74*u+v*0.9);
        const polish=bell(r-13.7,3.1)*bell(v-60.2,6.93);
        const rivet=hypot(r-17.41,joint+1.83);
        if(rivet<1.37)return tone(gold,0.46-0.28*(joint+1.92));
        c=light(c,grain+44*polish+seam(joint)*bell(r-15,9.5)*1.96+seam(knee)*1.34);
    }
    return c;
}

// The idle pose shows the elbow, the folded wrist and the gauntlet
// against the same broad silver ramp. Model each change of plane.
function gauntlet(a,b,mat,base){
    if(mat!==118||a<43||a>89||b>74||b<26)return base;
    const elbow=hypot(a-70,(b-52)*1.04);
    const wrist=b-60-0.44*(a-66);
    const falloff=bell(a-67,15)*bell(b-53,17);
    const edge=elbow-8.2;
    const spot=bell(a-67,2.86)*bell(b-48,2.18);
    if(hypot(a-70.6,b-52.5)<1.61)return tone(gold,0.64-0.25*(b-52));
    const glove=bell(a-63,7)*bell(b-66,4.7);
    return light(base,falloff*(1.9*seam(edge)+1.79*seam(wrist)+42*spot)
        +glove*(21*cos((a+b*0.46)*2.11)-13));
}

function clothing(npc,id,u,v,mat,base,value,back,turned,weight){
    const m=faces.get(npc);
    const x=u+(back?0:2.8),r=abs(x);
    const weave=0.058*cos(u*0.58+sin(0.15*v))+0.023*sin(1.62*u+0.31*v);
    if(id===464)return guard(npc,u,v,mat,base,value,back,turned);
    if(id===471){
        const shirt=npc===171?sage:walnut;
        let c=base;
        if(mat===1||mat===134)c=tone(shirt,(mat===1?(14-value)/6:(148-value)/8)+weave);
        if(mat===118)c=tone(pewter,(132-value)/9.2+weave);
        if(mat===178)c=tone(m.skin,0.1+(189-value)/11.91);
        if(v>75&&mat===1)c=tone(leather,(14-value)/7.32);
        if(!turned&&v<43-0.04*x*x&&r<11)c=tone(npc===171?linen:oak,0.4+0.23*bell(v-40,2.18)+weave);
        if(mat===178&&v>42&&v<50&&r>6)
            c=light(tone(shirt,0.54+weave),seam(v-48.3+0.1*r));
        if(npc===171)c=medallion(c,u*1.27,40+(v-36)*1.31,mat,back,turned);
        return c;
    }
    if(id===449||id===450){
        const vest=id===449?leather:buff;
        let c=base;
        if(mat===1||mat===134||mat===31){
            const lightness=mat===1?(15-value)/8:mat===134?(148-value)/10:(46-value)/9;
            c=tone(vest,0.08+0.77*lightness+weave);
        }
        if(mat===102)c=tone([0x1c1617,0x5f4737,0x99846c],(118-value)/8.7+weave);
        if(mat===118)c=tone(linen,(133-value)/14.3+weave);
        if(mat===178){
            c=tone(m.skin,0.07+(191-value)/14);
            // The crutches and Komor's hands share the skin ramp. The
            // rails continue below the wrists, well outside the torso.
            if(id===449&&abs(u)>18&&v>80&&!turned)
                c=tone(leather,0.32+0.46*(191-value)/12+0.09*sin(u*2.6+v*0.33));
        }
        if((mat===252||mat===253)&&id===450)c=0x44342e;
        if(id===450&&mat===118&&v>92){
            c=tone(linen,0.31+0.58*(133-value)/15.6);
            c=light(c,seam((v+u*0.34)%5-2.5)*0.65);
        }
        if(id===449&&!turned&&v>70&&abs(u)>13&&v<84){
            const grip=v-75+0.33*(r-16);
            c=light(c,13*cos(grip*2.34)*bell(grip,3.76)-18*bell(grip+4.9,1.53));
        }
        if(mat!==178&&!turned&&v>44&&v<67&&r<13){
            const seamLine=r-7.4+0.11*(v-43);
            c=light(c,seam(seamLine)+seam(v-63+0.024*x*x));
            if(!back&&abs(x)<1.15)c=light(c,-24);
        }
        return c;
    }
    let c=outfit(npc,m,id,u,v,mat,base,value,back,turned,weight);
    if(mat===178&&v>48&&v<98)c=mix(c,tone(m.skin,0.02+(190-value)/12.1+weave),npc===166||npc===198?0.94:0.65);
    if(id===454&&mat===31)c=tone(npc===168?leaf:npc===173?sage:npc===179?plum:claret,(46-value)/8.4+weave);
    if(id===455&&mat===31){
        const fabric=npc===166?[0x4b1b0f,0xa95424,0xdd9756]:npc===172?linen:buff;
        c=tone(fabric,(46-value)/8.9+weave);
    }
    if(id===456&&mat===74)c=tone(plum,(87-value)/11.6+weave);
    if(id===455&&!turned&&r<15&&v>63&&v<90&&mat===31){
        const d=v-76+0.016*r*r;
        if(abs(d)<2.17)c=tone(leather,0.51+0.13*sin(0.67*x)-0.14*d);
        if(!back&&abs(x)<3.27&&abs(d)<2.73&&max(abs(d),abs(x))>1.49)c=tone(gold,0.66-0.11*d);
    }
    if(npc===195){
        if(mat===74)c=tone(claret,(87-value)/11.2+weave);
        if(!turned&&v>40&&r<17){
            const d=v-(back?51:59)+0.042*x*x;
            if(abs(d)<2.18)c=tone(gold,0.57+0.18*cos(x*1.72)+0.23*bell(d+0.91,0.73));
            if(!back&&hypot(x,d-2.72)<3.53)c=tone(gold,0.81-0.1*(d-2.72)-0.11*x);
        }
    }
    if(npc===198){
        if(mat===118)c=light(tone(steel,(132-value)/12+weave),seam(v-61+0.031*x*x));
        if(mat===134)c=tone(linen,(147-value)/10.33+weave);
        if(mat===16)c=tone(cobalt,(30-value)/8.6+weave);
    }
    if(!turned&&r<14&&v>40&&v<53-0.027*x*x&&npc!==195){
        const edge=v-53+0.027*x*x;
        c=tone(m.trim,0.28+0.36*bell(edge+3.03,2.49)+weave);
        if(npc===194&&abs(edge+1)<1.14)c=tone(gold,0.58+0.18*cos(x*1.65));
    }
    if(npc===168||npc===170)return medallion(c,u,v,mat,back,turned);
    return c;
}

// Horffe's original frame has different wing roots and a larger head
// than the councillors. The second step lowers his face by one pixel.
const garnet=[0x300613,0xab1023,0xff5444];
function horffe(source,n,palette){
    return figure(source,274,n,palette,{
        dye(a,b,k){return k===15?118:k},
        profile(a,b,covered){
            if(covered<0.6)return;
            if(n<7||n===11||n===12){
                const x=a-(n===12?60:56),y=b-(n===12?57:41),r=abs(x);
                const arc=y+7.5+0.75*(r-11);
                if(r>8.5&&r<16.9&&abs(arc)<(17-r)*0.49)
                    return tone(gold,0.48-0.13*arc+0.058*cos(r*3.2));
                const dome=hypot(x,(y+0.43)*1.11);
                if(dome<14.3)return tone(garnet,0.26+0.62*bell(x+2,9.34)*bell(y+4.3,7.6)
                    +0.088*bell(r-2.9,1.31)-0.15*bell(y-7,2.84)+0.039*cos(0.6*y+0.79*x));
            }
            if(n<16||n>22)return;
            const x=a-56.6,y=b-(n===18?55.5:51.5),r=abs(x);
            if(y< -19||y>16.8-0.036*r*r||r>15.5-0.46*max(0,y-3.71))return;
            const horn=y+9.2+0.82*(r-9.6);
            if(r>8.1&&abs(horn)<(16-r)*0.55)
                return tone(gold,0.55-0.11*horn+0.087*cos(r*3.14));
            if(y< -6.4+0.012*r*r)
                return tone(garnet,0.31+0.65*bell(x+2,8.22)*bell(y+13,4.99)-0.18*bell(r-11,2.1)
                    +0.13*bell(y+7.3+0.45*r,1.33));
            const eye=y-0.33+0.41*(r-7);
            const iris=hypot((r-6.85)/4.36,eye/2.45);
            if(iris<1.14){
                if(iris>0.78||abs(r-6.9)<0.59)return 0x220911;
                return light(0x84b627,15*eye+91*bell(r-7.8,0.68)*bell(eye+0.41,0.78));
            }
            const mouth=y-9.3-0.024*r*r;
            if(abs(r-6.1)<1.06-0.23*mouth&&mouth>0&&mouth<3.41)return light(0xe9ad71,-20*mouth);
            if(abs(mouth)<0.96&&r<7.28)return 0x440817;
            if(r>3.1&&r<6&&abs(y-4.72+0.51*(r-4.3))<0.66)return 0x4e0913;
            const plane=0.26+0.29*bell(r-10,3.65)*bell(eye-4,2.38)+0.36*bell(x,1.99)
                +0.26*bell(eye+3.8,1.36)+0.21*bell(y-13,2.31)*bell(x,5.64);
            return light(tone(garnet,plane),seam(eye+3.11)-66*bell(r-2.43,0.98)*bell(y-5.1,1.3));
        },
        costume(a,b,mat,c,value,weight){
            const lean=a-0.55*b;
            const front=n>=16&&n<=22,back=n<7||n===11;
            const u=front?a-101:a-13,v=front?b-(n===18?29:25):b-41;
            const wing=front?u>2&&v>0&&v<1.25*u+30:back&&u<43&&u>-10&&v>0;
            const fan=u-(front?0.36:0.19)*v;
            const rays=min(abs(fan+0.26*v+1.1),abs(fan-0.085*v-0.8),abs(fan-0.34*v-2.1));
            const rib=bell(rays,1.05+0.004*v);
            const membrane=bell(lean-(n<16?-18:82),28);
            if(mat===16){
                const strut=cos(0.29*lean+1.27*sin(b*0.057));
                const shade=(30.9-value)/11.55+0.12*strut*membrane+0.07*sin(0.98*lean+0.36*b)*membrane;
                c=light(tone(garnet,shade),14*bell(value-22.7,1.03)-17*bell(value-27,1.13));
                if(wing)c=light(c,37*min(1,v/14)*rib-21*bell(rays-1.65,0.72)+6*sin(fan*1.91-v*0.27));
                else c=light(c,12*bell(value-24,0.54)+4.1*cos(a*1.83)*cos(1.31*b));
            }else if(mat===0&&wing&&weight>1.43){
                c=tone([0x130910,0x541224,0x8f142e],0.23+0.36*rib+0.07*cos(fan*0.96));
            }else if(mat===118||mat===148){
                const line=b-88+0.032*(a-76)**2;
                const trim=front&&a>55&&a<95&&abs(line)<1.42;
                c=tone(trim?gold:steel,(mat===118?133-value:162-value)/13.7);
                if(front&&a>54&&a<96)c=light(c,seam(line)+seam(line+3.6)+18*bell(a-74,4.02));
            }
            else if(mat===1||mat===31)c=tone(gold,0.48+0.22*cos(0.64*b));
            return light(c,3.8*cos(a*1.56)*sin(b*1.92)-26*max(0,1.53-weight));
        }
    });
}

export function pawsHoldArt(source,npc,n,palette){
    const id=pawsHold.get(npc);
    if(id===274)return horffe(source,n,palette);
    const art=civilianArt(id,n,{
        npc,townPose:true,walkShoulders:true,longHair:[452,454,456].includes(id),
        portrait:(u,v,back)=>profile(npc,u,v,back),
        dyeMap:(u,v,k,back)=>{
            if(id===464&&v<52&&abs(u)<16&&k<16)return 127;
            if(id===471&&v<42&&abs(u)<12&&k>=134&&k<=145)return 11;
            return townDye(id,u,v,k,back);
        },
        dress:(...args)=>clothing(npc,id,...args)
    });
    if(id===464&&n===16){
        const cloth=art.costume;
        art.costume=(a,b,mat,...rest)=>gauntlet(a,b,mat,cloth(a,b,mat,...rest));
    }
    if(id===449&&(n===27||n===28)){
        // Both crutches cross the old head's bounding box in the two
        // falling poses. The outer shafts must continue past the cheek.
        const original=art.profile;
        art.profile=(a,b,w)=>{
            const ink=original(a,b,w);
            if(ink>=0)return ink;
            if(n===27&&(b>53||a<16&&b>39)||n===28&&(a<43||b>59))return;
            return ink;
        };
    }
    if(id===450&&(n===30||n===31||n===23||n===24)){
        const original=art.profile,{x,y}=projection(id,n);
        art.profile=(a,b,w)=>{
            const ink=original(a,b,w);
            if(ink>=0)return ink;
            if(n>=30&&a+b<x+y+19)return -1;
            if((n===23||n===24)&&b>=33&&a<x-4)return;
            return ink;
        };
    }
    if(id===464&&n===1){
        const original=art.profile;
        art.profile=(a,b,w)=>a>40&&b<29?undefined:original(a,b,w);
    }
    if(id===471){
        // A child's upper arm begins closer to the crown.
        const previous=art.profile,{x,y,s,c,turned}=projection(id,n);
        art.profile=(a,b,covered)=>{
            const ink=previous(a,b,covered);
            if(ink>=0)return ink;
            if(n===1&&a>29&&b<29||n===29&&a>38&&b>52)return;
            if(turned)return ink;
            const u=(a-x)*c-(b-y)*s,v=(a-x)*s+(b-y)*c+26;
            if(v>=36.5+0.026*min(u*u,121))return;
            return ink;
        };
    }
    return figure(source,id,n,palette,art);
}
