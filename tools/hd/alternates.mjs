// SPDX-License-License-Identifier: GPL-2.0-or-later
// Black Gate shared actor variants. These keep their own source bounds,
// palette and pose keys, even when a named actor uses the same drawing.
import {figure} from './figures.mjs';
import {civilianArt,profileFor,projection} from './residents.mjs';
import {light,mix,steel} from './portraits.mjs';
import {human,outfit} from './cove-minoc.mjs';
import {medallion} from './fellowship.mjs';
import {crest,terfinVesperArt} from './terfin-vesper.mjs';
import {relief} from './relief.mjs';

// Missing slots in these banks are empty. Exult reflects the other two
// directions at runtime. Only the blue guard includes the herald poses.
const both=poses=>[...poses,...poses.map(k=>k+16)];
const walk=both([0,1,2,3,7,8,9,10,11,12,13]);
const combat=both([0,1,2,3,4,5,6,7,8,9,10,11,12,13]);
const all=Array.from({length:32},(_,k)=>k);
export const alternateFrames=new Map([
    [154,both([0,1,2,3,7,8,9,10,11,12,13,14,15])],
    [226,both([0,1,2,3,7,8,9,13])],[227,walk],[230,both([0,1,2,7,8,9])],
    [247,combat],[259,combat],[394,all],[401,combat],[447,all],
    [480,both([0,1,2,3,4,5,6,7,8,9,11,12,13])],[617,[16]],
    [806,combat],[883,combat],[884,walk],[929,walk],[946,combat],[952,walk],[965,walk]
]);

const {abs,cos,exp,hypot,max,min,sin}=Math;
const bell=(d,r)=>exp(-((d/r)**2));
const tone=([lo,mid,hi],v)=>v<.5?mix(lo,mid,2*v):mix(mid,hi,2*v-1);
const bronze=[0x441808,0xc07418,0xffed86],silver=[0x181822,0x79808e,0xfff8e9];
const fair=[0x5e2417,0xc57b54,0xffdbad],tan=[0x3b150e,0x9a4827,0xf3aa70];
const auburn=[0x270e0a,0x7b3715,0xcf7d3f],brown=[0x180e0e,0x593316,0xb37539];
const grey=[0x25202a,0x8b827c,0xebe8da],red=[0x31051a,0xb61426,0xff653c];
const common={skin:fair,hair:brown,width:1.04,height:1,trim:silver};
const wingless={skin:red,eye:0xffab38,horn:.42,size:.43,fang:1.15};
const models=new Map([
    [154,[445,{...common,hair:grey,long:true,beard:true,age:true,wave:.61}]],
    [247,[464,common]],[259,[462,{...common,hair:auburn,strong:true}]],
    [394,[720,common]],[401,[458,{...common,skin:tan,beard:true}]],
    [806,[720,common]],[883,[475,wingless]],[884,[319,{...common,trim:bronze}]],
    [929,[452,{...common,hair:[0x270910,0x7b1720,0xe44a2b],long:true,lip:0x96202e,part:3}]],
    [946,[720,common]],[965,[471,{...common,height:.92,short:true,smile:true}]]
]);

function portrait(id,model,u,v,back){
    if(id===883)return crest(null,model,u/.79,(v-27.6)/.8,back,true);
    if(id===965)return human(null,u/.74,26+(v-26)/.74,back,model);
    if(id===247||id===394||id===806||id===946){
        const helm=steel(u,v,back);
        if(helm>=0)return helm;
        // The paladin has a closed, slotted visor.
        if(id===247&&!back&&v>24&&v<40-.035*(u+6)**2&&u>-14&&u<4){
            if(abs(v-29-.11*u)<1.22||v>31&&v<36&&u< -4&&cos(u*2.6)>.13)return 0x17141b;
            return tone(silver,.2+.44*bell(u+8,4)+.21*bell(v-31,1.2));
        }
    }
    if(id===401){
        // Knot and tails of the red kerchief sit behind the ear.
        const x=back?-u:u,y=v-24-.15*x;
        if(x>9&&x<16&&y>0&&y<16-abs(x-13)*2)return tone(red,.33+.24*cos(2*x-.2*y));
        if(hypot(u,(v-26)*.96)<14.6&&y<2.8)
            return tone(red,.24+.47*bell(u+4,9)*bell(v-17,8)+.12*bell(y,1.5)-.19*bell(y+2,1));
    }
    return human(null,u,v,back,model);
}

function person(source,id,n,palette){
    const [body,m]=models.get(id);
    const art=civilianArt(body,n,{
        npc:'alternate'+id,townPose:true,walkShoulders:true,longHair:m.long,
        portrait:(u,v,back)=>portrait(id,m,u,v,back),
        dyeMap(u,v,k){
            // The fighter substitutes 253 for 143 in the leather ramp.
            // This shape is opaque. The same marks on 462 are all 143.
            if(id===259&&k===253)return 143;
            if(id===883&&k>=9&&k<=15&&v<63)return 22;
            return k;
        },
        dress(u,v,mat,c,value,back,turned,weight){
            if(body===475)return outfit(null,m,body,u,v,mat,c,value,back,turned,weight);
            if(mat===118){
                const band=v+.31*u;
                c=mix(c,tone(silver,(133-value)/14),.54);
                c=light(c,19*bell(value-123,1.35)+8*sin(band*.39)-14*bell(value-128,1.2));
            }
            if(mat===1&&id===247)c=tone(bronze,(15-value)/13);
            if(mat===74&&body===720)c=tone([0x070d35,0x182ea8,0x789cff],(87-value)/10);
            if(mat!==0&&mat!==178&&mat!==118){
                const fold=u+1.5*sin(.12*v+.37*u);
                c=light(c,6.6*cos(fold*.48)+3.5*sin(fold+.16*v));
            }
            return c;
        }
    });
    if(id===929||id===884)fitMember(art,id,n,m,body);
    if(id===965){
        const {x,y,c,s,turned}=projection(body,n),draw=art.profile;
        art.profile=(a,b,coverage)=>{
            const ink=draw(a,b,coverage);
            if(ink>=0)return ink;
            const u=(a-x)*c-(b-y)*s,v=(a-x)*s+(b-y)*c+26;
            if(!turned&&v>36+.026*min(u*u,121))return;
            return ink;
        };
    }
    return figure(source,body,n,palette,art);
}

// The Fellowship variants move the head and pendant relative to the
// common bodies. Preserve the forearm in front of the blouse and put
// the chain on the garment, even where its original dots float free.
function fitMember(art,id,n,m,body){
    const woman=id===929;
    let {x,y,c,s,turned}=projection(body,n);
    if(n===29){
        x=woman?19:36;y=woman?118:110;c=-.92;s=.392;
    }
    if(woman&&n===18)x+=10;
    const back=n<16||turned;
    const draw=profileFor('alternate'+id,back,(u,v,b)=>portrait(id,m,u,v,b));
    const cloth=art.costume;
    art.profile=(a,b,coverage)=>{
        const u=(a-x)*c-(b-y)*s,v=(a-x)*s+(b-y)*c+26;
        const ink=draw(u,v);
        if(ink>=0)return ink;
        if(coverage<.575)return;
        if(woman&&n===13&&b<33)return -1;
        if(woman&&n===29&&a>34&&b>115)return;
        if(!woman&&n===13&&a<35&&b<14)return -1;
        const reach=[1,3,7,8,9,13,17,19,23,24,25].includes(n);
        const r=abs(u);
        if(v<35+min(9,.014*u*u)&&r<(reach?19:turned?22:26))return -1;
        if(woman&&n!==13&&r<32&&v<36+.013*u*u&&
            !(u>0&&[1,3,7,8,9,24].includes(n)))return -1;
        if(woman&&n===12&&a>56&&b<47)return -1;
    };
    art.dye=(a,b,k)=>{
        if(woman&&n===18&&a<21&&b>44)return 255;
        if(k===15||k===80||k===129){
            if(n===24&&b<15||n===27&&b>50||n===8&&b<15||n===29&&b>100)return 255;
            return woman?152:139;
        }
        const u=(a-x)*c-(b-y)*s,v=(a-x)*s+(b-y)*c+26;
        if(woman&&n===13&&b<44&&a>79)return 255;
        if(woman&&v<64&&(k>=16&&k<=30||abs(u)<27&&k>=186&&k<=191))return 154;
        if(woman&&n===29&&b>115&&a>34)return k;
        if(woman&&v<61&&abs(u)<17&&(k>=178&&k<=191||k===0||k===135||k===143))return 153;
        if(!woman&&turned&&v<46&&abs(u)<21&&k>=178&&k<=191)return 141;
        if(!woman&&k>0&&k<15)return 132+k;
        return k;
    };
    art.costume=(a,b,mat,base,value,weight)=>{
        const u=(a-x)*c-(b-y)*s,v=(a-x)*s+(b-y)*c+26;
        if(woman&&v<61&&mat===178&&back&&abs(u)<23)base=0x82746c;
        if(woman&&mat===102&&v>55)base=mix(base,0xdbc8b2,.22);
        return medallion(cloth(a,b,mat,base,value,weight),u,v,mat,back,turned);
    };
}

// Keep the mouthpiece, moving gauntlets, bell and hanging banner on
// their original layers. The last two poses occupy the bottom of a
// 72-row cel, with a few isolated archive marks above the actor.
const horns=new Map([
    [14,[29,21,.7071,.7071]],[15,[7.5,2,0,-1]],
    [30,[21.6,67,.7071,.7071]],[31,[4.1,70.6,-.1,.995]]
]);
function herald(source,n,palette){
    const [cx,cy,dx,dy]=horns.get(n);
    const back=n<16,headX=back?14:22,headY=back?(n===14?38:86):(n===30?166:158);
    const draw=profileFor('alternate394',back,(u,v,b)=>portrait(394,common,u,v,b));
    return figure(source,720,n,palette,{
        dye:(a,b,k)=>k===15?118:k,
        profile(a,b){
            if(n===30&&b<32*4)return -1;
            // The raised gauntlet comes up to the mouth in the last cel.
            if(n===31&&b>178&&a<29)return;
            const x=a-headX,y=b-headY;
            const u=back?.8*x-.6*y:.88*x-.475*y;
            const v=back?.6*x+.8*y:.475*x+.88*y;
            if(v>(back?19:24))return;
            const ink=draw(u,22+v/1.06);
            if(ink>=0)return ink;
        },
        costume(a,b,mat,c,value){
            const x=a/4-cx,y=b/4-cy;
            const u=(dy*x-dx*y)*4,v=(dx*x+dy*y)*4;
            if(mat===88)return light(tone([0x280623,0x921f78,0xf37ab4],(102-value)/13),
                18*cos(u*.45+v*.13));
            if(mat===74)return tone([0x070d35,0x182ea8,0x789cff],(87-value)/10);
            if(mat===118&&v< -10){
                const t=b-headY-.51*(a-headX);
                return light(mix(c,tone(silver,(133-value)/14),.6),
                    18*bell(value-123,1.4)+15*bell(t-6,1.15)-22*bell(t-8,1.4));
            }
            if((mat!==1&&mat!==31&&mat!==118)||abs(u)>14)return c;
            const rim=hypot(u,v*2.75);
            if(v> -5&&rim<11.1){
                if(rim>8.15)return tone(bronze,.55+.36*cos(.78*rim-1)-.025*u);
                return tone([0x240d0a,0x743108,0xf7991a],.055+rim*.064+v*.13);
            }
            const flare=1+2.65*bell(v+1,8),r=u/flare;
            if(abs(r)>5.2)return c;
            return tone(bronze,.23+.48*bell(r+1,1.68)+.21*bell(r-2.5,.77)
                +.21*bell(v+14,1.4)-.23*bell(v+16,1.1)+.12*cos(r*.83));
        }
    });
}

// In these robes the shadow of the cowl is part of the design. Use
// the original points of light rather than painting an exposed face.
function robed(source,id,n,palette){
    const sample=relief(source,palette),eyes=[];
    if(id===952)source.pixels.forEach((k,p)=>{
        if(k===25)eyes.push([4*(p%source.w)+2,4*Math.floor(p/source.w)+2]);
    });
    const face=n>=16&&n<=26;
    const dx=eyes.length?eyes[0][0]-14:0,dy=eyes.length?eyes[0][1]-26:0;
    const hood=id===952?[0x10101a,0x464754,0xa4a6a9]:
        id===617?[0x26191a,0xad9280,0xffe4ca]:[0x250d0b,0x883912,0xea9c60];
    const cloth=id===952?[0x0e0c15,0x45444e,0x9b9ca0]:
        id===617?[0x201318,0x987f6a,0xffe8cd]:[0x180e0d,0x74402a,0xe6a47d];
    return (i,j)=>{
        const s=sample(i,j);
        if(!s)return -1;
        const x=(i+.5)/2,y=(j+.5)/2;
        const u=(x-y)*.7071,v=(x+y)*.7071;
        const fold=u+.065*v+1.43*sin(.46*u+.064*v)+1.67*sin(.04*v);
        const t=s.lum/(id===952?155:207);
        let c=mix(s.color,tone(cloth,t),id===952?.67:.36);
        c=light(c,.41*s.slope+(16*cos(.55*fold)+5*cos(1.12*fold)+3*sin(u*2.2))*min(t*2,1)-s.edge*26);
        if(n%16<11&&v>47&&v<96&&abs(u)<14){
            const cord=v-74+.016*u*u;
            c=light(c,17*bell(cord,1.21)-23*bell(cord-2,1.32)+7*sin(2.47*u)*bell(cord,1));
        }
        if(face){
            const a=(x-dx-y+dy)*.7071,b=(x-dx+y-dy)*.7071;
            const z=a+5-.14*(b-31);
            const d=hypot(z*(1.16-.021*(b-31)),(b-32)*.8)+.14*abs(z)-.32*(b-32);
            const seam=b-45+.023*a*a;
            if(b<50&&abs(a)<21){
                const top=bell(a+4,12.5)*bell(b-13,6.8);
                const rim=bell(d-11.4,1.52);
                const color=tone(hood,.18+.62*top+.21*rim+.23*bell(a-12,4)*bell(b-31,10)
                    -.16*bell(d-14,1.34)+.075*cos(.53*a+.08*b));
                const fade=min(1,(21-abs(a))*.21,(50-b)*.18);
                c=mix(c,color,fade*.85);
                if(d<10.1){
                    const deep=id===952?0x19151e:id===617?0x7f5138:0x713119;
                    c=mix(0x0c070c,deep,.58*bell(z,6)*bell(b-38,5)+.24*bell(d-9,1));
                    if(id!==952&&b>31){
                        c=light(c,24*bell(z+1.4,1.15)*bell(b-34,2.61)
                            -26*bell(z,3.2)*bell(b-37,.75)+15*bell(z,2.8)*bell(b-39,1.22));
                    }
                }
                c=light(c,23*bell(seam+1.3,1.4)-29*bell(seam-1.1,1.65)-s.edge*23);
            }
        }
        for(const [a,b] of eyes){
            const r=hypot(x-a,(y-b-.36*(x-a))*1.48);
            c=mix(c,0x1c040a,bell(r,5));
            c=mix(c,0xe42c20,1.5*bell(r,2.18));
            c=mix(c,0xffca67,bell(r,.97));
        }
        return c;
    };
}

// The injured actor is upright, with a complete sequence of its own.
// Register the head to the hairline as he shifts his weight. The hand
// comes in front of the bandage, then returns to the hip.
function wounded(source,n,palette){
    const cx=4*([10,14,18].includes(n)?13:n>=15&&n<=17?12.5:
        [1,3,4,5,7,9,20,22,23].includes(n)?9:10);
    const raised=n>=15&&n<=17;
    const linen=[0x65524a,0xd5caba,0xfff8e8];
    return figure(source,447,n,palette,{
        dye:(a,b,k)=>k===15?148:k,
        profile(a,b,coverage){
            if(coverage<.58||b>33)return;
            const x=a-cx,r=abs(x),y=b-17;
            if(raised&&x< -4&&b< -x*.87+4)return;
            if(y>13.8-.031*x*x&&b>19&&r<13){
                if(r>10&&b<31)return -1;
                return light(0x9c5134,10*(y-15)+13*bell(x+1,6));
            }
            if(r>14.5||y>14-.036*x*x)return;
            if(y>3&&r>13.44-.32*(y-3))return -1;
            if(y< -8-.17*x)return tone(brown,.14+.4*bell(x+3,8)+.07*cos(1.48*x+.3*y+.55*sin(y)));
            if(y< -1.65-.28*x){
                const v=y+.28*x;
                return tone(linen,.41+.38*bell(x+3,10)+.16*bell(v+6,1.14)-.25*bell(v+4,1));
            }
            const u=x+2.25;
            const eye=abs(u)-5.1;
            let c=tone(fair,.27+.27*bell(x+3,10)+.2*bell(y-5,2.6)*bell(eye,3.7));
            c=light(c,-63*bell(y+.2*x+.9,1.17)-37*bell(eye,4.14)*bell(y-1.7,2.7)
                -52*bell(u+2,1)*bell(y-4,2.55)+36*bell(u,1.21)*bell(y-4,3));
            const squint=y-2.3+.095*eye;
            c=mix(c,0x582315,bell(y-.36+.28*eye,1.01)*bell(eye,3.31));
            c=mix(c,0xffdfbb,1.27*bell(squint,1.34)*bell(eye,3.15));
            c=mix(c,0x2e1310,1.45*bell(squint,1.31)*bell(eye,1.22)+1.1*bell(squint+1,.73)*bell(eye,2.8));
            c=mix(c,0x57191b,1.19*bell(.94*y-8.6-.009*u*u,.75)*bell(u,3.69));
            return light(c,-35*bell(y-13+.036*x*x,1.1)+16*bell(y-11,1.3)*bell(u,3.7)
                -33*bell(y-6.2,.9)*bell(u+.9,2.4));
        },
        costume(a,b,mat,c,value){
            if(mat===148){
                const x=a-cx;
                const v=b+(b<53?-.74*x:b>112?-.23*x:.22*x);
                const seam=cos(v*1.04+.53*sin(x*.37));
                return tone(linen,.21+.59*(160-value)/12+.13*sin(v*1.04+.53*sin(x*.37))-.32*max(0,seam)**9+.019*sin(x*2.6));
            }
            if(mat===102)return light(c,8*cos(.51*(a-cx)+.06*b)+4*sin(a*.32-.35*b));
            if(mat===178&&b>33){
                const x=a-cx;
                c=light(c,12*bell(b-43,4)-21*bell(b-48+.021*(x-9)**2,1.8)
                    -17*bell(b-41-.27*x,1.6)*bell(x-21,6)-18*bell(x-5,1.5)*bell(b-46,5));
            }
            return c;
        }
    });
}

// In flight the wings close over the head and open out again. Derive
// the membrane relief from the moving struts in each original drawing.
function flying(source,palette){
    const sample=relief(source,palette);
    return (i,j)=>{
        const s=sample(i,j);
        if(!s)return -1;
        const x=i/2,y=j/2,r=s.color>>16,g=s.color>>8&255,b=s.color&255;
        const warmth=r-max(g,b);
        const membrane=tone([0x180611,0x930e22,0xff6351],(r+.27*s.slope)/261);
        const metal=tone(silver,(s.lum+.28*s.slope)/228);
        let c=mix(s.color,mix(metal,membrane,(warmth-5)/45),.62);
        const fibre=sin(.77*x+.16*y+1.7*sin(.19*y+.092*x));
        c=light(c,.46*s.slope+min(1,max(0,warmth/87))*fibre*8.6
            +23*bell(r-225,21)*bell(g-35,28)-s.edge*24);
        return c;
    };
}

function ethereal(source,palette){
    const sample=relief(source,palette),eyes=[];
    source.pixels.forEach((k,p)=>{
        if(k===16)eyes.push([4*(p%source.w)+2,4*Math.floor(p/source.w)+2]);
    });
    return (i,j)=>{
        const s=sample(i,j);
        if(!s)return -1;
        const x=(i+.5)/2,y=(j+.5)/2,r=s.color>>16,g=s.color>>8&255;
        // Raised spine and knuckles break up the softer lobes. The
        // brightest red ramp doubles as a pair of tiny points in the face.
        const t=(r+.86*g+.2*s.slope)/341;
        let c=tone([0x170414,0x950e2a,0xff6861],t);
        const glint=bell(s.lum-108,24)*bell(s.slope-23,30);
        const grain=sin(x*.95+.21*y)*cos(y*.75-.16*x)+.55*cos(1.27*y);
        c=light(mix(c,s.color,.32),.28*s.slope+3.5*grain+19*glint-25*s.edge);
        for(const [a,b] of eyes){
            const u=x-a,v=y-b+.23*Math.sign(a-eyes[0][0]-5)*u;
            c=mix(c,0x290419,1.4*bell(u,5.7)*bell(v,3.5));
            c=mix(c,0xff5129,1.38*bell(u,4.1)*bell(v,2.18));
            c=mix(c,0xffecc0,1.32*bell(u,2.38)*bell(v,1.63));
        }
        return c;
    };
}

export function alternateArt(source,id,n,palette){
    if(id===226)return flying(source,palette);
    if(id===227||id===617||id===952)return robed(source,id,n,palette);
    if(id===230)return ethereal(source,palette);
    if(id===394&&horns.has(n))return herald(source,n,palette);
    if(id===447)return wounded(source,n,palette);
    // Draxinusom has the same crown as his Terfin appearance, set
    // lower in the standing frame and higher in the attack sequence.
    if(id===480)return terfinVesperArt(source,180,n,palette,
        n===16?63:n===17?51:n>=18&&n<=22?47:n>=23&&n<=25?43:undefined);
    return person(source,id,n,palette);
}
