// SPDX-License-Identifier: GPL-2.0-or-later
// Black Gate, Britain. The troupe and the musicians share two bodies.
// Keep the head, sleeves and collar together in the actor's own axes.
import {outline,mix,light} from './portraits.mjs';
import {civilianArt} from './residents.mjs';
import {townCloth,townDye} from './townsfolk.mjs';

export const britain=new Map([
    [27,468],[28,468],[29,468],[30,469],[44,265], // Raymundo, Jesse, Stuart, Amber, Carrocio
    [39,468],[40,469],[37,454],[47,452],[46,265], // Neno, Judith, Lucy, Jeanette, James
    [35,445],[36,462],[38,455],[42,456],[237,318] // Csil, Zella, Greg, Cynthia, Kessler
]);
const {abs,cos,sin,exp,min,hypot,tanh}=Math;
const bell=(x,r)=>exp(-((x/r)**2));
const ramp=([a,b,c],t)=>t<0.5?mix(a,b,t*2):mix(b,c,t*2-1);
const dark=[0x120e16,0x382626,0x86675a],gold=[0x622f0a,0xd1951e,0xffea84];
const ivory=[0x443940,0xbaafa3,0xfffbee],rust=[0x451609,0x9d4220,0xf19854];
const walnut=[0x291409,0x76441d,0xd19755],silver=[0x261d22,0x827975,0xe9ded2];
const sea=[0x101d2e,0x32588c,0x96c7e8],pine=[0x112318,0x3c713f,0x90b950];
const wine=[0x360f29,0x83286b,0xe580b2],saffron=[0x612408,0xd7690d,0xffc645];
const fair=[0x6c3224,0xc5815b,0xffdebc],tan=[0x512219,0xb36942,0xffcb98];
const copper=[0x41160d,0xb45b2d,0xffb379],umber=[0x35100d,0x8e4024,0xf0a26e];
const auburn=[0x260c0c,0x823119,0xe07a36],honey=[0x3c1c0a,0x965626,0xe4a76c];
// Hair, skin, trim and shape of the visible cheek, from FACES.VGA.
// Width and height scale the cheek about the bridge of the nose.
const models=new Map([
    [27,{hair:walnut,skin:fair,trim:pine,width:1.02,height:1.03,part:0,beard:true}],
    [28,{hair:honey,skin:tan,trim:silver,width:1.02,height:1.10,bald:true,age:true}],
    [29,{hair:dark,skin:fair,trim:sea,width:1.04,height:0.97,part:2,wave:1,smile:1}],
    [30,{hair:dark,skin:umber,trim:ivory,width:0.96,height:1,part:-3,lip:0xaf1960,smile:1}],
    [44,{hair:honey,skin:tan,trim:gold,width:1.09,height:0.97,age:true}],
    [39,{hair:dark,skin:fair,trim:rust,width:0.94,height:1.04,part:-4,wave:1.4}],
    [40,{hair:gold,skin:fair,trim:silver,width:1,height:1,part:-5,lip:0xa5382a,smile:1}],
    [37,{hair:walnut,skin:tan,trim:ivory,width:1.12,height:0.96,part:-6,wave:1.6,lip:0x963d26,smile:1}],
    [47,{hair:[0x592119,0xca7045,0xffc08c],skin:fair,trim:ivory,width:0.94,height:1.03,part:-4,wave:1.1,lip:0xa82c27,smile:1}],
    [46,{hair:[0x4e200a,0xb26819,0xf1bd4b],skin:tan,trim:sea,width:1.05,height:1.03,part:1,beard:true}],
    [35,{hair:silver,skin:tan,trim:saffron,width:1.04,height:1.01,part:-1,age:true}],
    [36,{hair:auburn,skin:copper,trim:silver,width:0.96,height:1.06,part:-6}],
    [38,{hair:walnut,skin:fair,trim:wine,width:0.99,height:1.03,smile:1}],
    [42,{hair:auburn,skin:tan,trim:gold,width:1.05,height:1.02,part:-4,lip:0xa82756}],
    [237,{hair:silver,skin:fair,trim:pine,width:0.98,height:1.08,age:true,bald:true,beard:true}]
]);
const cheek=outline(-12,26, -10,17,-1,17, 12,17,11,28, 10,34,7,36,
    5,39,-3,42, -9,44,-10.9,40, -11.5,38.5,-11.4,36.5,
    -14.7,36.1,-13.1,34.1, -11.7,32.5,-11.8,30.8, -12.8,28.1,-12,26);
const neck=outline(-5,34, 4,30,9,30, 8,37,10,42, 3,46,-4,44, -6,40,-5,34);
const beard=outline(-11.7,38, -10,41,-6,40, -0.8,39,2.2,32, 3,37,7,36,
    6.9,39,0.3,43, -5.2,48,-10.5,45.3, -12.3,43,-11.7,38);
const whiskers=outline(-8.8,36, -6.5,34.8,-3.5,37.2, 0.7,40.2,2.6,35.8,
    3.6,40.2,-1,41.2, -4.3,42,-8.6,38.4, -15,42.7,-16.5,37, -14,39.4,-12,37.2, -11,35,-8.8,36);

export function features(npc,m,x,y) {
    // Change the length of the bridge and the sweep of the jaw without
    // shifting the ear, the outline of the crown or the moving neck.
    const short=m.short||npc===29||npc===40||npc===30||npc===47||npc===38;
    const strong=m.strong||npc===39||npc===28||npc===36||npc===237;
    const jaw=m.jaw??(npc===37||npc===28||npc===44?1.18:short?-0.73:0);
    const b=30+(y-30)/m.height+(short?0.7:strong?-0.4:0)*bell(y-35,2.78);
    const a=x/m.width+(short?-1.51:strong&&npc!==237?0.56:npc===37?-0.6:0)*bell(b-34.7,1.88)*bell(x+13,4.55)
        +jaw*bell(b-40,2.9)*bell(x+10,4.43);
    const spot=(u,v,w,h)=>bell(a-u,w)*bell(b-v,h);
    if(npc===44&&whiskers(a,b)){
        const curl=b-38.3+0.083*(a+3.6)**2;
        return ramp(honey,0.63-0.17*(b-38)+0.14*cos(curl*3.9)+0.18*spot(-4,38,4,1));
    }
    const chin=b+(npc===46?-1.17:npc===237?1.14:0.25)+0.33*sin(a*2.31);
    if(m.beard&&beard(a,chin)){
        const brush=sin(0.83*a+0.71*b)+0.38*cos(3.31*a+1.39*b);
        const line=a+0.41*(b-39)+0.7*brush;
        return ramp(npc===46?walnut:m.hair,0.19+0.47*spot(-6,42,7,3.3)
            +0.089*cos(line*2.2)+0.07*sin(line*3.7)+0.18*spot(2,38,2,4)+0.05*brush);
    }
    if(!cheek(a,b)){
        if(neck(x,y))return ramp(m.skin,0.10+0.29*spot(5,39,4,5));
        return -1;
    }
    const eyebrow=m.brow??(m.smile?0.015:npc===36||npc===46?0.26:0.09);
    const eye=m.gaze??(npc===39?-0.64:npc===44||npc===29?0.5:0);
    const lid=b-(npc===44?29.76:npc===36?30.46:30.18)+(strong?0.15:0.028)*(a+4);
    const gaze=a+4.76-eye;
    const brow=b-(m.age?27.5:27.92)+eyebrow*(a+4)-0.072*(a+3.6)**2;
    const smile=m.curve??(m.smile?0.087:npc===46||npc===28?-0.047:0.022);
    const mouth=b-(short?37.48:38.12)+smile*(a+8.2)**2+(npc===39?0.19:0.04)*(a+8.2);
    let c=ramp(m.skin,0.16+0.68*spot(-5.3,24,9,8.6)+0.54*spot(-3,33,8.6,4.6)
        +0.39*spot(-6,39.8,6.6,3.6)+0.35*spot(-12,34.8,3.4,3.7));
    c=light(c,39*spot(-4,23.1,4,3.2)-39*spot(3,28,3.4,4)-33*spot(-4.3,29.2,3.6,1.5)
        -32*spot(-10.8,29.2,1.7,1.8)+36*spot(-2.8,33.3,4.4,1.35)-24*spot(0,36.7,3.9,1.55));
    if(m.age)c=light(c,-26*bell(b-25.4+0.027*(a+6)**2,0.48)*bell(a+6,4.9)
        -33*bell(lid-1.7,0.58)*bell(a+3.9,3.1)-31*spot(-3.2,37,0.89,2.3));
    const shadow=npc===42?0x675533:mix(m.hair[1],0x401e17,m.age?0.58:0.72);
    c=mix(c,shadow,1.26*bell(brow,m.age||npc===46?1.05:0.69)*bell(a+4.1,3.36)+1.07*spot(-10.8,28.4,1.85,0.75));
    c=mix(c,0xffecd6,1.2*bell(lid,m.smile?0.72:0.84)*bell(a+4,2.2)+0.77*spot(-10.7,30.1,1.38,0.83));
    c=mix(c,0x241820,1.6*bell(gaze,1.01)*bell(lid+0.04,m.smile?0.83:1.03)+1.27*spot(-10.69,30.3,0.89,0.96)
        +1.09*bell(lid+0.59,0.46)*bell(a+4,2.36));
    if(m.iris||npc===38||npc===44||npc===40)c=mix(c,m.iris??0x37547a,spot(-4.75+eye,30.49,0.88,0.71));
    const nose=a+7.98+0.58*(b-30);
    c=light(c,124*spot(-5.13+eye,29.9,0.49,0.43)+(short?35:50)*bell(nose,1.1)*bell(b-31,3.9)
        -41*bell(nose-1.5,1.1)*bell(b-32,2.4)+(short?35:53)*spot(short?-10.5:-11.28,34.1,1.78,1.12)
        -87*spot(-9.45,35.2,1.78,0.7)+37*spot(-7.8,34,1.42,0.87)-40*spot(-7.1,35.45,1.58,0.64)
        +46*spot(-6.8,40,3.51,1.18)-28*spot(-3.8,37.2,0.79,1.63));
    c=mix(c,0x571619,1.34*bell(mouth,m.smile?0.85:0.67)*bell(a+8,npc===42?2.28:3.25));
    if(m.smile)c=mix(c,0xffdfba,(npc===38?0.27:0.79)*bell(mouth+0.23,0.4)*bell(a+8,2.26));
    c=mix(c,m.lip??0xc56549,1.23*bell(mouth-0.87,m.lip?0.68:0.49)*bell(a+8.2,2.6));
    if(m.beard){
        const d=b-36.49-(npc===46?0.12:0.071)*(a+8.75)**2;
        c=mix(c,ramp(m.hair,0.48+0.12*sin(2.78*a)-0.16*d),1.65*bell(d,npc===46?1.55:1.17)*bell(a+8.5,4.68));
    }
    if(npc===37||npc===47||npc===40||npc===44)c=mix(c,0xd35d40,0.37*spot(-2.5,33.4,3.96,1.68));
    if(npc===36)c=light(c,-34*spot(-0.5,35.78,4.6,1.9)+24*spot(-1,33.72,3.66,1.6));
    if(npc===35||npc===28){
        // Csil's broad, reflective spectacles and Jesse's finer wire frames.
        const rim=min(hypot((a+4.1)*0.87,b-30.6),hypot((a+11)*1.29,b-30.5))-2.61;
        if(rim<0)c=mix(c,0xcce0ee,(npc===35?0.32:0.045)+0.31*bell(a+5.5+0.6*(b-31),0.8));
        if(abs(rim)<(npc===35?0.54:0.29)||abs(b-30.2)<0.52&&((a>-8.9&&a<-6.9)||a>-1.1&&a<5))
            c=light(npc===35?0xa48559:0x87593c,30*(30.4-b));
    }
    return c;
}

const backHair=outline(-12,22, -9,13,-2,13, 11,12,13,23, 15,31,10,37,
    8,36,7,36, 7,40,2,40, 3,39,2,38, -2,41,-6,39, -12,38,-12,22);
const crown=outline(-12,28, -14,20,-8,16, -1,11,6,15, 14,18,13,29,
    13,36,9,38, 10,36,8,35, 7,37,6,36, 7,30,4,30,
    2,30,2,33, 0,32,0,27, -2,22,-5,22, -10,22,-12,28);
const bob=outline(-12,27, -14,22,-10,17, -6,13,-2,14, 3,11,10,17,
    14,20,14,30, 13,36,16,39, 13,40,11,38, 12,42,8,43,
    5,42,5,37, 7,32,4,29, 3,31,2,32, 1,25,-4,22, -9,23,-12,27);
const cascade=outline(6,23, 15,25,14,34, 15,42,18,44, 13,44,11,42,
    14,47,9,50, 10,47,7,45, 5,50,0,50, 3,47,3,42, 7,39,6,23);
const fall=outline(-12,24, -1,11,13,25, 13,39,16,45, 14,46,12,44,
    12,49,7,51, 7,48,6,47, 3,52,-2,51, 0,50,-1,48,
    -5,52,-10,50, -9,48,-10,45, -12,47,-15,45, -12,39,-12,24);
const beret=outline(-16,27, -18,19,-7,15, -2,12,6,14, 15,16,14,23,
    14,26,11,29, 3,21,-5,22, -10,25,-16,27);
const feather=outline(2,18, 7,10,13,15, 7,15,4,19, 3,18,2,18);
const hood=outline(-15,31, -16,21,-8,16, 2,10,11,17, 17,22,16,34,
    14,40,17,46, 8,50,0,46, 5,43,6,40, 3,36,5,31, 4,24,-2,21,
    -12,20,-12,31, -12,36,-14,39, -16,37,-15,31);
function headdress(npc,x,y,back){
    if(npc===35||npc===30){
        const cloth=npc===35?saffron:ivory;
        const rim=hypot(x+0.7,(y-30)*0.92)-12.8;
        if(back?y>13.65&&y<48-0.024*x*x&&rim<4.7:hood(x,y)){
            const fold=back?y-40+0.036*x*x:rim+1.56+0.08*(y-27);
            const pleat=sin(x*0.97+y*0.12)*bell(y-41,7);
            return ramp(cloth,0.23+0.58*bell(y-19-0.034*x*x,6)+0.15*pleat+0.046*cos(x*1.12+y*0.69)
                +0.24*bell(fold,1.18)-0.19*bell(fold-1.8,1.18)+0.21*bell(x+11,3));
        }
    }
    if(npc===44||npc===38){
        const u=npc===44?-x:x,v=y+(npc===44?0.18*u:-0.09*u);
        if(npc===38){
            if(hypot(x-4,y-19)<1.8)return light(0xf4ba41,43*(19-y));
            if(feather(x,y))return light(0xeaad47,34*cos(y*2.5)-9*(y-15));
        }
        if(beret(u,v)){
            const band=v-21.9-0.024*(u+3)**2;
            return ramp(npc===44?rust:wine,0.23+0.63*bell(v-16.4+0.08*u,3.48)
                -0.22*bell(band+0.7,0.83)+0.13*bell(band+2,0.81)+0.043*cos(0.81*u+0.45*v));
        }
    }
    return -1;
}

// Two plaits emerge from the sides of Judith's centre part. Alternate
// overlapping locks, narrowing to a tie at the bottom of each braid.
function braid(x,y,back){
    if(y<29||y>51)return -1;
    const side=back?abs(x)-8.4:x-8.2;
    const t=y-31,d=side-2.14*sin(0.19*t)-0.43*sin(1.63*t);
    if(abs(d)>3.34-0.05*t+0.43*cos(1.73*t))return -1;
    if(y>46.5&&y<48.6)return light(0x954235,25*(47-y)-12*d);
    const loop=cos(1.78*t-0.98*abs(d)+(d<0?Math.PI:0));
    return ramp(gold,0.58+0.18*loop-0.18*bell(d,0.57)-0.039*d*d-0.055*d);
}

function head(npc,x,y,back){
    const m=models.get(npc);
    const fabric=headdress(npc,x,y,back);
    if(fabric>=0)return fabric;
    if(npc===40){
        const plait=braid(x,y,back);
        if(plait>=0)return plait;
    }
    const long=npc===37||npc===47,full=long||npc===42||npc===40;
    const r=abs(x),wave=m.wave??0,part=m.part??0;
    const u=x/(npc===37?1.10:npc===46?0.94:npc===39?1.09:1)+0.33*wave*sin(0.88*y+0.12*x);
    const v=y+(npc===46?1.02:npc===39?-0.8:0)+wave*0.44*cos(x*0.89);
    const dx=u-(back?-part:part);
    const top=full?bob:crown;
    const lift=npc===46||npc===27?2.55*bell(y-24,4.2)*bell(x+4,7):0;
    const hairline=back?backHair(u,v):top(u,v+lift);
    const ends=long&&(back?fall:cascade)(u,v+(npc===37?4:0));
    const fringe=!back&&x>-11.87&&x<3&&y>=19&&y<(
        npc===29?24.79+0.64*cos(x*0.86):npc===39?27.7-6*bell(dx,1.76)+1.04*cos(dx*0.85):
        npc===30?25.96+0.86*cos(1.94*x):npc===35?23.9+1.63*bell(x+4,2.7):
        npc===37?24.5+0.8*sin(x*1.37):npc===36?22.2+1.8*sin(x*0.45):npc===47?25-3.7*bell(dx,1.8):0);
    if(m.bald){
        const dome=hypot(x+0.1,(y-26.4)*1.04);
        const tufts=npc===28&&y>20&&y<35.2&&(back?r>8.8:x>6.5||x<-11.8&&y<28)&&r<14.1-0.041*(y-27)**2+0.48*sin(y*1.47);
        const scalp=back||y<24.4+0.021*x*x||x>6.4-0.08*(y-26);
        if(npc===28&&(tufts||dome<13.2&&(back?y>24+0.042*(-x*x):x>4.3+0.34*(y-22))))
            return ramp(honey,0.21+0.41*bell(y-24,7)+0.07*cos(x*1.82+y+sin(y))+0.06*sin(1.22*y+x)+0.083*cos(x+1.3*y));
        if(dome<12.92&&scalp){
            const skin=ramp(m.skin,0.23+0.61*bell(y-21,10)*bell(x+4,12)
                +0.19*bell(x+6,3.7)*bell(y-20,1.8)-0.17*bell(y-37,4.6));
            if(!back&&y>=20){
                const jaw=features(npc,m,x,y);
                if(jaw>=0)return mix(skin,jaw,min((y-20)/4.4,(9-x)/3.1));
            }
            return skin;
        }
    }else if(hairline||ends||fringe){
        const curve=dx-3.2*tanh(0.46*dx)*sin((v-17)*0.16)+0.61*sin(v*0.47+u*0.27);
        const lock=npc===46?v+0.04*u*u+0.45*sin(2.13*u):curve+wave*sin(0.92*v+u*0.66);
        const groove=0.103*cos(lock*1.58)+0.076*sin(lock*3.12)+0.044*cos(0.73*curve+v*0.1);
        const shine=bell(v-19.6-0.03*x*x+3*groove,4.6)*bell(x+2,12.5);
        const gloss=bell(back?x:x-10,back?13:4.5)*bell(y-35,11);
        const split=0.29*bell(dx,1.08)*bell(y-17,4.24);
        return ramp(m.hair,0.15+0.64*shine+0.43*gloss+groove-split+0.063*wave*cos(1.26*v-u));
    }
    if(!back&&npc===37&&abs(hypot(x-4.3,(y-36)*0.9)-1.45)<0.58)return light(0xe7b557,42*(36-y));
    if((back?r:x)>1.8){
        const d=hypot((back?r-11:x-4.4)*1.31,y-32.8);
        if(d<2.91)return ramp(m.skin,0.24+0.38*bell(d-2,0.83)-0.063*(y-33));
    }
    if(back)return y>29&&y<43-0.032*x*x&&r<9.6?ramp(m.skin,0.19+0.16*bell(y-40,1.9)):-1;
    return features(npc,m,x,y);
}

function costume(npc,id,u,v,mat,base,value,back,turned,weight){
    const m=models.get(npc),x=u+(back?0:2.9),r=abs(x);
    const seam=v-51+0.025*x*x;
    const edge=d=>24*bell(d+0.92,0.71)-34*bell(d,0.8);
    let c=townCloth(id,u,v,mat,base,value,back,turned,weight);
    if(mat===178&&v>58&&v<99){
        // Shade the knuckle and the curve where the thumb meets the palm.
        const palm=bell(v-85,8.5)*bell(u-12,9);
        c=mix(c,ramp(m.skin,(190-value)/11.8),0.76);
        c=light(c,13*palm-23*palm*bell(v+0.67*u-92,0.92));
        if(id===452&&u>8&&u<25&&v<83)c=mix(c,ramp(ivory,0.53+0.22*cos(0.45*u)),min(1,(83-v)/1.75));
    }
    if(id===445||id===318){
        const flow=u+1.9*sin(0.094*v+u*0.36);
        const fold=0.11*cos(flow*0.58)+0.047*sin(1.04*u-0.09*v);
        const wool=npc===35?[0x221417,0x583023,0xae6435]:[0x161916,0x484a2c,0x827f4e];
        if(mat===102){
            c=ramp(wool,0.02+0.71*(118-value)/10.4+fold);
            if(!turned){
                const arm=r-15+0.1*(v-56);
                c=light(c,edge(arm)*bell(v-59,12)+edge(v-68)*bell(r-18,6)
                    +15*bell(flow-4,2.4)-22*bell(flow+2,1.57));
            }
        }
        if(!turned&&v>48&&v<75&&r<15&&mat!==178){
            const stole=r-9.1+0.36*(v-52);
            if(!back&&abs(stole)<1.85)c=ramp(npc===35?saffron:pine,0.62-0.11*stole+fold);
            if(abs(v-72)<1.59)c=light(0x663e27,edge(v-73)+13*cos(u*2.3));
        }
    }
    if(id===445&&mat===178&&v>99)c=mix(c,0x592e18,0.57);
    if(id===462&&mat===118){
        const row=sin(1.52*v);
        c=mix(c,sea[1],0.2);
        c=light(c,9*row*cos(1.64*u+1.38*row)+edge(v-54+0.024*u*u));
    }
    // Retain the original doublets and skirts. Pick up the portrait
    // colors in their neckbands, pleats and fasteners.
    if(id===468&&!turned&&mat===134&&v>51&&v<83&&abs(u)<16){
        const flap=x+0.17*(v-56);
        if(npc===28){
            c=mix(c,0x402b1d,0.18);
            c=light(c,edge(flap)+edge(flap-3)+9*cos(0.58*v));
        }
        if(npc===39||npc===27)c=light(c,edge(0.86*flap-3.8)*bell(v-63,8));
    }
    if(!turned&&r<18&&v>36&&(mat!==178||id===265||id===456&&r<10&&v<54)){
        const hem=seam+(id===468?1.38:id===265?-4.6:0);
        if(hem<0){
            const folds=sin(1.71*u+0.27*seam);
            const tint=id===265?rust:npc===28||npc===29||npc===40||npc===47?ivory:m.trim;
            c=ramp(hem<-2.4?tint:m.trim,0.53+0.22*bell(hem+4,3.2)+(npc===28||npc===29||npc===40?0.11:0.049)*folds
                -0.31*bell(v-41,4)-0.19*bell(hem,0.82));
        }
        if(!back&&r<12&&v<67&&hem>0){
            if(npc===27||npc===29||npc===39||npc===46||npc===42){
                const inset=r+0.48*hem;
                if(inset<7.1)c=mix(c,ramp(m.trim,0.72-0.041*inset+0.12*sin(1.38*u)),0.88);
                c=light(c,edge(inset-7));
            }
            if((npc===42||npc===40||npc===27||npc===30||npc===28)&&hypot(x,hem-1.3)<1.75)
                c=light(npc===28?silver[1]:0xe2ab57,34*(1.19-hem)-12*x);
        }
    }
    return c;
}

export function britainArt(npc,n){
    const id=britain.get(npc);
    const art=civilianArt(id,n,{
        npc,townPose:true,walkShoulders:true,longHair:id===469||id===452||id===454||id===456,
        portrait:(x,y,back)=>head(npc,x,y,back),
        dyeMap:(u,v,k,back)=>townDye(id,u,v,k,back),
        dress:(...args)=>costume(npc,id,...args)
    });
    if(id===468&&(n===16||n===17)){
        // Below the linen sleeve the original hand shares the buff
        // tunic's palette. Follow its shift on the outward stride.
        const dye=art.dye;
        art.dye=(a,b,k)=>{
            if(k>=178&&k<=182&&a+b>114&&a+b<138&&(n===16?a-b>4&&a-b<19:a-b>44))return k;
            return dye(a,b,k);
        };
    }
    return art;
}
