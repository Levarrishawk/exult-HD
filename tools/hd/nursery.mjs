// SPDX-License-Identifier: GPL-2.0-or-later
// The three nursery children and Coop have short, separately drawn
// bodies. Keep their crop, including the repeated running poses on 864.
import {light,mix} from './portraits.mjs';
import {surface,oval,noise,clamp} from './husbandry.mjs';
import {human} from './cove-minoc.mjs';

const {abs,sin,cos,hypot,exp,min,max}=Math;
const bell=(x,w)=>exp(-((x/w)**2));
const tone=([a,b,c],t)=>t<0.5?mix(a,b,t*2):mix(b,c,2*t-1);
const fair=[0x502014,0xd48a58,0xffe2b8],peach=[0x5e281e,0xe39770,0xffe7cb];
const flax=[0x734016,0xe3a02a,0xfff3a8],brown=[0x2d1b19,0x715341,0xd6af7c];
const blue=[0x0b1231,0x2638a3,0x829dff],linen=[0x52464d,0xbebdcd,0xfff9e8];
const coop={skin:fair,hair:flax,smile:true,short:true,width:1.01,height:0.99,wave:0.43,part:3};
const poses=new Map([[9,[18.5,30.5]],[11,[23.5,16.5,0,1]],[12,[24.5,16.5,0,1]],
    [13,[30.5,15.5,-0.3,0.954]],[27,[17.5,32.5,0.8,-0.6]],
    [28,[22.5,36.5,0.37,-0.929]],[29,[24.5,70.5,0,-1]]]);

export function youngPose(npc,n){
    const teen=npc===54;
    const [x,y,s=Math.SQRT1_2,c=Math.SQRT1_2]=teen?poses.get(n)??[18.5,18.5]:
        n===13?[24.5,14.5,-0.38,0.925]:n===29?[17.5,53.5,0.36,-0.933]:
        [n===18||n===24||n===27?20.5:16.5,15.5];
    return {x,y,s,c,back:n<16||(teen?n>26:n===29),teen};
}

function toddler(npc,u,v,back){
    const r=abs(u),kristy=npc===31,maxBoy=npc===32;
    const round=hypot((u+0.6)/10.42,(v+0.04)/10.63);
    const curl=sin(1.82*u+0.73*v)+0.57*sin(2.19*v-0.42*u);
    const crown=round+(npc===33?0.01:0.026)*curl;
    const cheek=hypot((u+2.16+0.057*v)/8.58,(v-3.08)/8.24);
    const nose=hypot((u+10.35)/1.44,(v-5.19)/1.51);
    const ear=hypot((u-5.34)/2.13,(v-3.98)/3.19);
    const limit=back?round:min(round,cheek,nose,ear);
    if(limit>1&&crown>1)return limit<1.084?0x442629:-1;
    const part=abs(u+3.4);
    const fringe=maxBoy?-1.4-3.2*bell(part,2)+0.37*part: -6.85+0.076*(u+2.1)**2;
    const hair=back?v<6.8+0.049*u*u:v<fringe+0.34*curl||u>4.31+0.33*v;
    if(npc!==33&&crown<=1.01&&hair&&ear>0.95){
        const strand=u-1.51*sin(0.26*v+0.12*u)+0.38*curl;
        return tone(kristy||npc===null?flax:brown,0.14+0.57*oval(u+2,v+5,9.7,5.9)
            +0.18*bell(u-6,3.67)+0.13*cos(1.77*strand)+0.07*sin(3.4*strand)
            -0.18*bell(part,1.04)*bell(v+5,4.45));
    }
    if(limit>1)return 0x442629;
    let c=tone(kristy?peach:fair,0.29+0.56*oval(u+3.1,v+3,9.4,7.2)
        +0.16*oval(u+5,v+6.35,3.4,1.83)-0.13*round);
    if(back)return light(c,-11*bell(v-9,2.3));
    if(ear<1.02)return light(c,-41*bell(ear-0.43,0.28)+49*bell(ear-0.83,0.17));
    const spot=(x,y,w,h)=>oval(u-x,v-y,w,h);
    c=light(c,51*spot(-3,5.4,4,2.9)+38*spot(-6.6,9.24,2.75,1.6)
        +63*spot(-9.47,4.71,1.63,1.04)-47*spot(-9.23,5.88,1.66,0.63));
    c=mix(c,0xe97355,0.29*spot(-2.12,5.12,2.81,1.55));
    const lid=v-2.22+(kristy?0.16:0.038)*(u+3.51),gaze=u+(maxBoy?3.25:3.71);
    c=mix(c,npc===32?brown[1]:0x9a5026,0.82*bell(lid+1.83,0.58)*bell(u+3.13,2.45));
    c=mix(c,0xfff1dc,spot(-3.43,2.23,1.98,0.91));
    c=mix(c,kristy?0x253762:0x352029,1.54*bell(lid,1.17)*bell(gaze,1.05)+1.13*spot(-8.82,2.24,0.74,0.94));
    c=light(c,148*bell(gaze+0.31,0.48)*bell(lid+0.45,0.41));
    const lip=v-7.58+(kristy?-0.037:maxBoy?0.15:0.093)*(u+6.27)**2;
    return mix(c,0x72271d,1.52*bell(lip,maxBoy?0.84:0.59)*bell(u+6.33,2.26));
}

// Trace the ten original poses at display scale. Each row gives the hip
// center, then knee/ankle and elbow/wrist pairs. Reused slots have the
// same source fingerprint and must give the same pixels.
const play=[
    [[33,36],[35,47,40,55],[47,45,52,54],[18,33,22,38],[39,25,42,30]],
    [[36,34],[42,49,52,59],[52,30,59,36],[27,28,36,8],[40,25,47,30]],
    [[35,34],[46,46,50,63],[40,42,46,52],[15,33,10,41],[41,23,49,18]],
    [[35,34],[42,48,49,59],[49,30,55,35],[18,30,18,34],[42,23,42,11]],
    [[23,42],[9,55,10,69],[27,56,33,70],[10,28,5,23],[36,31,39,39]],
    [[33,36],[36,47,42,55],[47,45,54,54],[19,33,22,40],[40,28,44,35]],
    [[37,34],[43,49,50,63],[46,38,48,48],[18,33,14,42],[42,24,49,19]],
    [[37,35],[40,50,48,63],[51,37,55,31],[14,24,6,30],[41,29,45,35]],
    [[35,34],[34,45,49,63],[44,42,51,55],[17,33,14,39],[37,28,42,34]],
    [[34,28],[30,16,24,6],[47,21,54,7],[11,41,6,38],[35,43,37,51]]
];
const run=[0,1,2,3,,,,1,2,3,0,2,3,4];
function limb(x,y,a,b,r,t){
    const dx=b[0]-a[0],dy=b[1]-a[1];
    const f=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1));
    return hypot(x-a[0]-f*dx,y-a[1]-f*dy)/(r+(t-r)*f);
}

function playClothes(npc,n,{x,y,s,c,back}){
    const [hip,...joints]=play[run[n%16]+(n>=16?5:0)];
    const legs=joints.map(([a,b,d,e],k)=>{
        const side=(k%2?1:-1)*(n===29?-1:1);
        const start=k<2?[hip[0]+3.53*side,hip[1]-1.8*side]:
            [x+10*s+side*c*6.96,y+10*c-side*s*6.96];
        const toe=[d+(n===29?2.6:-2.4),e+(n===29?-0.24:0.56)];
        return [start,[a,b],[d,e],toe];
    });
    const neck=[x+6*s,y+6*c],trim=npc===null?0xb99768:npc===31?0x6378da:npc===32?0x464662:0x869b49;
    return (a,b,u,v)=>{
        let color=-1;
        for(const k of [1,0,3,2]){
            const [start,bend,end,toe]=legs[k],arm=k>1;
            const fromTip=hypot(a-end[0],b-end[1]);
            const d=min(limb(a,b,start,bend,arm?3.94:5.65,arm?2.83:3.86),
                limb(a,b,bend,end,arm?3.18:4.41,arm?1.69:2.42),
                arm?hypot((a-end[0])/3.01,(b-end[1])/2.67):limb(a,b,end,toe,3.18,2.94));
            if(d>1.14)continue;
            const tint=0.77-0.51*d*d+0.095*cos(0.46*a+0.33*b)-(k%2?0.16:0);
            let limbColor=tone(npc===31?peach:fair,tint-0.18*bell(fromTip-3.49,0.81));
            if(arm&&hypot(a-start[0],b-start[1])<5.6)limbColor=mix(tone(linen,tint),trim,0.28);
            if(!arm)limbColor=light(limbColor,-18*bell(fromTip-2.04,0.51)*bell(b-toe[1],1.83));
            color=d>1?0x37202a:limbColor;
        }
        const body=limb(a,b,neck,hip,7.65,9.71);
        if(body>1.1)return color;
        if(body>1.02)return 0x49384a;
        const collar=v-12.6+0.047*u*u,waist=v-23.7+0.028*u*u;
        const fold=0.068*sin(0.94*u+0.38*v)-0.19*bell(waist+2.33,0.87);
        const cloth=tone(linen,0.83+fold-0.41*body**2-0.22*bell(v-8,4.14));
        const piping=bell(collar,1.08)+0.53*bell(waist,1.01);
        return mix(cloth,light(trim,90*fold-22*body),piping+0.36*bell(collar+1.4,4.25));
    };
}

export function youngResident(src,npc,n){
    const {x,y,s,c,back,teen}=youngPose(npc,n);
    // Remap the blond belt on shape 472 separately from the blond hair.
    const body=teen?null:playClothes(npc,n,{x,y,s,c,back});
    const sample=surface(src,(k,t)=>k===0?1:k===15||k>=118&&k<=133?2:k>=73&&k<=85?3:
        k>=178||k===142?4:teen&&s*(4*(t%src.w)+2-x)+c*(4*Math.floor(t/src.w)+2-y)>19?6:5,
        k=>k===15?118:k===142?185:k);
    return (i,j)=>{
        const a=(i+0.5)/2,b=(j+0.5)/2;
        if(a<0.5||b<0.5||a>src.w*4-0.5||b>src.h*4-0.5)return -1;
        const u=c*(a-x)-s*(b-y),v=s*(a-x)+c*(b-y),r=abs(u);
        if(r<16&&v<18){
            const face=teen?human(npc,u/0.82,26+v/0.81,back,coop):toddler(npc,u,v,back);
            if(face>=0)return face;
        }
        if(body)return body(a,b,u,v);
        const p=sample(i,j);
        if(!p||p.cover<0.58||p.mat===5&&v<15)return -1;
        const reach=n%16!==0&&n%16!==10;
        const nearSleeve=(n===19||n===23||n===28)&&u< -8;
        if(!reach&&v<10.5+0.016*u*u&&v<24)return -1;
        if(v<10.6+min(4,0.018*u*u)&&r<15.5&&n!==13&&n!==29&&!nearSleeve)return -1;
        if(n===28&&nearSleeve&&v<0&&r<25)return -1;
        if(v<2.4&&p.mat===1&&r<21)return -1;
        if(p.mat===1&&p.cover<0.75)return -1;
        if(p.mat===1&&p.cover<0.95||p.cover<0.63)return 0x21161d;
        const ripple=0.081*sin(u*0.78+1.26*sin(v*0.22))+0.049*(noise(u,v)-0.5);
        const shade=ripple-0.12*p.slope-0.19*p.boundary;
        const collar=v-19.4+0.038*u*u;
        if(p.mat===6||p.mat===5)return tone([0x211214,0x643915,0xe0aa53],0.44+shade+0.24*bell(u,2.34));
        if(p.mat===1)return v>40?0x453944:0x171436;
        if(p.mat===4)return tone(fair,0.12+(185.6-p.shade)/8.19+shade);
        if(p.mat===2){
            const split=bell(u-1.6,0.87)*clamp((v-48)/10);
            const shoe=clamp((v-67)/2.65);
            const trousers=tone(linen,(132.4-p.shade)/16+shade-0.4*split);
            return mix(trousers,light(0x645355,68*shade),shoe);
        }
        let garment=tone(blue,(85.77-p.shade)/11.25+shade);
        if(abs(collar)<1.34&&r<12)garment=tone([0x252019,0x657235,0xb9b957],0.53-0.17*collar+shade);
        return light(garment,-18*bell(v-32+u*0.14,1.18)+16*bell(v-33.1,0.77));
    };
}
